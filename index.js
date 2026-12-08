/**
 * Gives each DSH session its own working directory inside the workspace, so
 * separate tasks in one workspace keep separate files.
 */
import { mkdir, readFile, realpath, rename, rm, stat } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { composeName, DEFAULT_MAX_NAME_CHARS, DEFAULT_SEPARATOR, DEFAULT_TIME_FORMAT, nameLimit, partsOf } from './naming.js'
import { below, createStore, directoryIdentity, directoryStatus, inspectPath, pathKey, samePath } from './store.js'

const PLUGIN = 'dsh-per-session-folders'
const LEGACY_INDEX = '.dsh-session-workspaces.json'
const STORE_FILE = `${PLUGIN}.json`
const PLACEMENT_SETTINGS = new Set(['enabled', 'scope', 'workspaces', 'root', 'creation'])
const workspaceKeyOf = record => record?.workspaceKey ?? (typeof record?.cwd === 'string' ? pathKey(record.cwd) : undefined)

export { composeName, formatTime, partsOf, safeSegment } from './naming.js'

let schema
try {
  schema = (await import('@deepseek-ai/schemastery')).default
} catch (error) {
  console.warn(`[${PLUGIN}] configuration UI unavailable: ${String(error)}`)
}

export const inject = ['workingDirectory', 'sessions']

export const Config = schema
  ? schema.object({
      enabled: schema
        .boolean()
        .default(true)
        .volatile()
        .description('为每个会话创建独立工作目录。'),
      scope: schema
        .union(['all', 'selected'])
        .default('all')
        .volatile()
        .description('all 对所有工作区生效；selected 只对下面选中的工作区生效。'),
      workspaces: schema
        .array(schema.string())
        .default([])
        .volatile()
        .description('scope 为 selected 时生效的工作区路径。'),
      root: schema
        .string()
        .default('')
        .volatile()
        .description('会话目录的根目录；留空表示放在会话所属工作区里。支持环境变量。'),
      parts: schema
        .array(schema.string())
        .default(['time', 'title'])
        .volatile()
        .description('目录名的组成元素，按数组顺序拼接，可用 time、id、title、number。'),
      separator: schema
        .string()
        .default(DEFAULT_SEPARATOR)
        .volatile()
        .description('拼接目录名时使用的分隔符。'),
      timeFormat: schema
        .string()
        .default(DEFAULT_TIME_FORMAT)
        .volatile()
        .description('时间格式，支持 YYYY、MM、DD、HH、mm、ss 占位符。'),
      creation: schema
        .union(['session', 'first-message'])
        .default('session')
        .volatile()
        .description('session 在会话创建时立即建目录；first-message 在发送第一条消息时创建。'),
      maxNameChars: schema
        .number()
        .min(12)
        .max(160)
        .default(DEFAULT_MAX_NAME_CHARS)
        .volatile()
        .description('目录名的最大字符数。'),
      syncTitleNumber: schema
        .boolean()
        .default(true)
        .volatile()
        .description('将会话编号加在对话标题前。'),
      deleteFolderOnSessionDelete: schema
        .boolean()
        .default(false)
        .volatile()
        .description('确认对话已永久删除后，同时删除插件创建的会话目录。'),
    })
  : undefined

function readField(value, fallback) {
  const raw = value && typeof value.get === 'function' ? value.get() : value
  return raw === undefined || raw === null ? fallback : raw
}

function expandEnvironment(raw) {
  const home = os.homedir()
  return raw
    .replace(/^~(?=$|[\\/])/, home)
    .replace(/%([^%]+)%/g, (match, name) => {
      const value = process.env[name]
      return value === undefined ? match : value
    })
}

function normalizePath(value) {
  if (typeof value !== 'string' || value.length === 0) return ''
  try {
    return path.resolve(expandEnvironment(value))
  } catch {
    return ''
  }
}

async function uniqueDirectory(parent, nameFor) {
  for (let attempt = 1; attempt <= 200; attempt += 1) {
    const candidate = path.join(parent, nameFor(attempt))
    try {
      await mkdir(candidate)
      return candidate
    } catch (error) {
      if (error?.code !== 'EEXIST') throw error
    }
  }
  throw new Error(`could not allocate a unique directory for ${nameFor(1)}`)
}

async function uniqueRenameTarget(current, nameFor) {
  const parent = path.dirname(current)
  for (let attempt = 1; attempt <= 200; attempt += 1) {
    const candidate = path.join(parent, nameFor(attempt))
    if (samePath(candidate, current)) return current
    if (!(await inspectPath(candidate))) return candidate
  }
  return current
}

function titleEventOf(session) {
  return session.snapshotEvents().findLast(event => event.type === 'session/title')
}

function plainTitle(title, number) {
  let text = title?.trim() ?? ''
  if (number) {
    const prefix = new RegExp(`^#${number}(?:\\s+|$)`)
    while (prefix.test(text)) text = text.replace(prefix, '')
  }
  return text
}

async function legacyDirectory(root, id) {
  try {
    const index = JSON.parse(await readFile(path.join(root, LEGACY_INDEX), 'utf8'))
    const dir = index.sessions?.[id]?.dir
    if (typeof dir === 'string' && samePath(path.dirname(dir), root) && (await stat(dir)).isDirectory()) return dir
  } catch (error) {
    if (error?.code !== 'ENOENT') throw error
  }
}

export function apply(ctx, rawConfig) {
  const config = rawConfig ?? {}
  const service = key => ctx.get(key)
  const homePath = service('dshHomePath')
  const home = normalizePath(process.env.DSH_HOME?.trim()) || path.join(os.homedir(), '.dsh')
  const store = createStore(typeof homePath === 'function'
    ? homePath('storages', STORE_FILE)
    : path.join(home, 'storages', STORE_FILE))
  const chains = new Map()
  const ready = new WeakSet()
  const writingTitles = new WeakSet()
  const retries = new Map()
  const removedWorkspaces = new Set()
  let disposed = false

  const resolveConfig = () => {
    const scope = readField(config.scope, 'all')
    const creation = readField(config.creation, 'session')
    return {
      enabled: readField(config.enabled, true) !== false,
      scope: scope === 'selected' ? 'selected' : 'all',
      workspaces: (Array.isArray(readField(config.workspaces, [])) ? readField(config.workspaces, []) : [])
        .map(normalizePath)
        .filter(Boolean),
      root: normalizePath(readField(config.root, '')),
      parts: partsOf(readField(config.parts, ['time', 'title'])),
      separator: readField(config.separator, DEFAULT_SEPARATOR),
      timeFormat: readField(config.timeFormat, DEFAULT_TIME_FORMAT),
      creation: creation === 'first-message' ? 'first-message' : 'session',
      maxNameChars: nameLimit(readField(config.maxNameChars, DEFAULT_MAX_NAME_CHARS)),
      syncTitleNumber: readField(config.syncTitleNumber, true) !== false,
      deleteFolderOnSessionDelete: readField(config.deleteFolderOnSessionDelete, false) === true,
    }
  }

  const workspacePaths = () => {
    try {
      const registry = ctx.get('workspaceRegistry')
      const list = typeof registry?.list === 'function' ? registry.list() : []
      return Array.isArray(list) ? list.map(entry => normalizePath(entry?.path)).filter(Boolean) : []
    } catch {
      return []
    }
  }

  const manages = (session, settings) => {
    if (!settings.enabled) return false
    const header = session?.header
    if (!header) return false
    if (header.origin === 'subagent' || header.parentSession) return false
    const cwd = normalizePath(header.cwd)
    if (!cwd || removedWorkspaces.has(pathKey(cwd))) return false
    if (settings.scope === 'selected') return settings.workspaces.some(entry => samePath(entry, cwd))
    const known = workspacePaths()
    return known.length === 0 || known.some(entry => samePath(entry, cwd))
  }

  const queue = (sessionId, action) => {
    const previous = chains.get(sessionId) ?? Promise.resolve()
    const next = previous
      .then(() => disposed ? undefined : action())
      .catch(error => {
        if (error?.name === 'AbortError') return
        const message = `[${PLUGIN}] ${sessionId}: ${String(error)}`
        if (typeof ctx.logger?.warn === 'function') ctx.logger.warn(message)
        else console.warn(message)
      })
      .finally(() => {
        if (chains.get(sessionId) === next) chains.delete(sessionId)
      })
    chains.set(sessionId, next)
    return next
  }

  const live = session => service('sessions').get(session.id) === session
  const isDraft = session => {
    const boundary = service('agents')?.turnBoundaryOf?.(session)
    if (boundary) return boundary.openTurnStartSeq === null && boundary.lastTurn === 0
    return !session.snapshotEvents().some(event => event.type === 'turn/start')
  }
  const transcriptDir = header => {
    const location = service('sessionPersistence')?.locate?.(header)
    return location?.kind === 'jsonl' && typeof location.path === 'string' && path.isAbsolute(location.path)
      ? path.dirname(location.path) : undefined
  }
  const lookup = (state, id) => Object.hasOwn(state.sessions, id) ? state.sessions[id] : undefined

  const enroll = async (session, settings) => {
    const cwd = normalizePath(session.header.cwd)
    const workspace = await realpath(cwd).catch(() => cwd)
    if (!live(session)) return
    const key = pathKey(workspace)
    const transcript = transcriptDir(session.header)
    const state = await store.update(data => {
      if (lookup(data, session.id) || removedWorkspaces.has(key)) return false
      let number
      if (settings.parts.includes('number')) {
        const last = data.counters[key] ?? 0
        if (!Number.isSafeInteger(last) || last < 0 || last >= Number.MAX_SAFE_INTEGER) {
          throw new Error('invalid workspace session counter')
        }
        number = data.counters[key] = last + 1
      }
      const workspaceKey = key !== pathKey(cwd) ? key : undefined
      data.sessions[session.id] = { cwd, workspaceKey, transcript, number, parts: settings.parts }
    })
    return lookup(state, session.id)
  }

  const place = async (agent, { firstMessage = false, firstTurn = false } = {}) => {
    const { session } = agent
    if (!live(session) || ready.has(agent) || isArchived(session.id)) return
    const settings = resolveConfig()
    if (!manages(session, settings)) return
    const cwd = normalizePath(session.header.cwd)
    const root = settings.root || cwd
    let record = lookup(await store.read(), session.id)
    const atWorkspace = () => live(session) && !removedWorkspaces.has(pathKey(cwd))
      && (!record || !removedWorkspaces.has(workspaceKeyOf(record))) && samePath(ctx.workingDirectory.get(session), cwd)
    if (!record) {
      const legacy = await legacyDirectory(root, session.id)
      if (legacy) {
        if (atWorkspace()) await ctx.workingDirectory.set(agent, legacy)
      } else if (atWorkspace() && (firstTurn || isDraft(session))) {
        record = await enroll(session, settings)
      }
    }
    if (record?.dir) {
      if (atWorkspace() && await directoryStatus(record) === 'owned' && atWorkspace()) {
        await ctx.workingDirectory.set(agent, record.dir)
      }
    } else if (record && !record.deleted && atWorkspace()) {
      if (settings.creation === 'first-message' && !firstMessage) return
      await mkdir(root, { recursive: true })
      const realRoot = await realpath(root)
      if (!atWorkspace() || isArchived(session.id)) return
      const title = plainTitle(titleEventOf(session)?.data.title, record.number)
      const dir = await uniqueDirectory(root, attempt => composeName({ ...settings, parts: record.parts }, session, title, record.number, attempt))
      const identity = directoryIdentity(await inspectPath(dir))
      const updated = await store.update(data => {
        if (!lookup(data, session.id) || removedWorkspaces.has(workspaceKeyOf(record))) return false
        data.sessions[session.id] = { ...record, root, realRoot, dir, identity }
      })
      if (lookup(updated, session.id)?.dir === dir && atWorkspace()) await ctx.workingDirectory.set(agent, dir)
    }
    ready.add(agent)
  }

  const syncTitle = async (session, renameDirectory = true) => {
    const settings = resolveConfig()
    if (!settings.enabled || !live(session)) return
    const record = lookup(await store.read(), session.id)
    if (!record || record.deleted || removedWorkspaces.has(workspaceKeyOf(record)) || !live(session)) return
    const event = titleEventOf(session)
    if (!event?.data.title) return
    const title = plainTitle(event.data.title, record.number)
    if (record.number && settings.syncTitleNumber) {
      const numbered = title ? `#${record.number} ${title}` : `#${record.number}`
      if (numbered !== event.data.title) {
        const titles = service('sessionTitle')
        writingTitles.add(session)
        try {
          if (event.data.source?.kind === 'user' && titles?.rename) titles.rename(session, numbered)
          // rename() pins a user title and cancels automatic generation. Keep the
          // original source and message sequence when decorating an automatic title.
          else session.append('session/title', { ...event.data, title: numbered })
        } finally {
          writingTitles.delete(session)
        }
      }
    }
    if (!renameDirectory || !record.dir || !record.parts.includes('title') || !title) return
    if (!samePath(ctx.workingDirectory.get(session), record.dir)) return
    if (await directoryStatus(record) !== 'owned') return
    const target = await uniqueRenameTarget(record.dir,
      attempt => composeName({ ...settings, parts: record.parts }, session, title, record.number, attempt))
    if (samePath(target, record.dir) || !live(session) || removedWorkspaces.has(workspaceKeyOf(record))) return
    await rename(record.dir, target)
    await store.update(data => {
      if (!lookup(data, session.id) || removedWorkspaces.has(workspaceKeyOf(record))) return false
      data.sessions[session.id] = { ...record, dir: target }
    })
    const agent = service('agents')?.get?.(session.id)
    if (agent && live(session) && samePath(ctx.workingDirectory.get(session), record.dir)) {
      await ctx.workingDirectory.set(agent, target)
    }
  }

  const isArchived = id => service('workspaceRegistry')?.archivedSessionIds?.includes(id) === true
  // DSH can reuse a live draft without announcing a new Agent.
  const reconcileDrafts = () => Promise.all((service('agents')?.list?.() ?? [])
    .filter(agent => !ready.has(agent) && isDraft(agent.session))
    .map(agent => queue(agent.session.id, () => place(agent))))
  const canRemoveFolder = () => {
    const settings = resolveConfig()
    return !disposed && settings.enabled && settings.deleteFolderOnSessionDelete
  }
  const stillRegistered = id => Boolean(service('sessions').get(id)) || isArchived(id)
  const absentFromWorkspaces = id => {
    const registry = service('workspaceRegistry')
    const workspaces = registry?.list?.()
    return Array.isArray(registry?.archivedSessionIds) && Array.isArray(workspaces)
      && !workspaces.some(workspace => workspace.sessionIds?.includes(id))
  }

  const confirmRemoved = async (id, record) => {
    if (stillRegistered(id) || !absentFromWorkspaces(id)) return false
    const persistence = service('sessionPersistence')
    if (typeof persistence?.stat !== 'function' || !record.transcript) return false
    const transcript = transcriptDir({ id, cwd: record.cwd })
    if (!samePath(transcript, record.transcript)) return false
    // A detached session or an unreadable transcript is not a deletion. Require
    // the whole transcript directory to be gone, with its storage still reachable.
    if (!(await inspectPath(path.dirname(transcript)))?.isDirectory() || await inspectPath(transcript)) return false
    if (await persistence.stat(id) !== undefined || stillRegistered(id) || !absentFromWorkspaces(id)) return false
    return !(await inspectPath(transcript))
  }

  const removeOwnedFolder = async (record, data, canFinish) => {
    const status = await directoryStatus(record)
    if (status === 'unsafe') throw new Error('folder cleanup skipped: directory no longer matches the original')
    if (status !== 'owned') return
    const protectedPaths = Object.values(data.sessions).filter(other => other !== record && other.dir).map(other => other.dir)
    protectedPaths.push(record.cwd, ...workspacePaths())
    const physicalDir = path.join(record.realRoot, path.basename(record.dir))
    for (const candidate of protectedPaths) {
      const physical = await realpath(candidate).catch(() => candidate)
      if ([candidate, physical].some(entry => samePath(physicalDir, entry) || below(physicalDir, entry))) {
        throw new Error('folder cleanup skipped: directory contains another workspace or session')
      }
    }
    if (!canRemoveFolder() || !canFinish() || await directoryStatus(record) !== 'owned') return
    await rm(record.dir, { recursive: true, force: false })
  }

  const clean = async (id, confirmed, retry = 0) => {
    const data = await store.read()
    const record = lookup(data, id)
    if (!record || record.deleted) return
    // The explicit completion notification can outlive a stale archive flag.
    const canFinish = () => confirmed ? !service('sessions').get(id) : !stillRegistered(id)
    if (confirmed ? !canFinish() : !(await confirmRemoved(id, record))) {
      // Some removals are published at detach, before the transcript is removed.
      const delays = [200, 800, 2000]
      if (!confirmed && !retries.has(id) && retry < delays.length && !disposed) {
        const timer = setTimeout(() => {
          retries.delete(id)
          void queue(id, () => clean(id, false, retry + 1))
        }, delays[retry])
        timer.unref()
        retries.set(id, timer)
      }
      return
    }
    clearTimeout(retries.get(id))
    retries.delete(id)
    try {
      if (record.dir && canRemoveFolder()) await removeOwnedFolder(record, data, canFinish)
    } finally {
      await store.update(state => {
        if (!lookup(state, id) || !canFinish()) return false
        delete state.sessions[id]
      })
    }
  }

  const pruneSessions = (state, matches) => {
    let changed = false
    for (const [id, record] of Object.entries(state.sessions)) {
      if (!matches(record)) continue
      delete state.sessions[id]
      changed = true
    }
    return changed
  }

  ctx.inject(['workspaceRegistry'], workspaceCtx => {
    const keysById = new Map()
    const rememberWorkspace = (id, cwd) => {
      if (typeof id !== 'string' || typeof cwd !== 'string' || !path.isAbsolute(cwd)) return
      const key = pathKey(path.normalize(cwd))
      keysById.set(id, key)
      removedWorkspaces.delete(key)
    }
    for (const workspace of workspaceCtx.workspaceRegistry.list()) rememberWorkspace(workspace.id, workspace.path)
    workspaceCtx.on('domain/changed', change => {
      if (change.domain !== 'workspace' || change.table !== 'workspaces') return
      if (change.operation === 'put') rememberWorkspace(change.key, change.value?.path)
      if (change.operation !== 'deleted') return
      const key = keysById.get(change.key)
      if (!key) return
      keysById.delete(change.key)
      removedWorkspaces.add(key)
      return queue(`workspace:${change.key}`, () => store.update(state => {
        const changed = Object.hasOwn(state.counters, key)
        delete state.counters[key]
        return pruneSessions(state, record => workspaceKeyOf(record) === key) || changed
      }))
    })
  })

  ctx.on('agent/created', ({ agent }) => {
    if (!agent?.session) return
    return queue(agent.session.id, async () => {
      await place(agent)
      if (titleEventOf(agent.session)) await syncTitle(agent.session, false)
    })
  }, { global: true })

  ctx.on('agent/pre-step', async ({ agent, turn, step }, next) => {
    if (agent?.session && !ready.has(agent)) {
      await queue(agent.session.id, () => place(agent, { firstMessage: true, firstTurn: turn === 1 && step === 1 }))
    }
    return next()
  }, { prepend: true, global: true })

  ctx.on('loader/volatile-update', paths => {
    if (paths.some(([field]) => PLACEMENT_SETTINGS.has(field))) return reconcileDrafts()
  })

  ctx.on('session/event', (session, event) => {
    if (event?.type === 'session/title' && !writingTitles.has(session)) void queue(session.id, () => syncTitle(session))
  }, { global: true })

  ctx.on('session-manager/session-deleted', ({ sessionId }) => {
    if (typeof sessionId === 'string') return queue(sessionId, () => clean(sessionId, true))
  }, { global: true })

  ctx.on('api-session/removed', id => {
    if (typeof id === 'string') void queue(id, () => clean(id, false))
  }, { global: true })

  ctx.effect(
    () => {
      void queue('index-maintenance', () => store.update(state => pruneSessions(state, record => record?.deleted === true)))
      void reconcileDrafts()
      return async () => {
        disposed = true
        for (const timer of retries.values()) clearTimeout(timer)
        retries.clear()
        await Promise.allSettled(chains.values())
      }
    },
    `${PLUGIN}: lifecycle`,
  )
}
