import assert from 'node:assert/strict'
import { lstat, mkdir, mkdtemp, readFile, realpath, rename, rm, symlink, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import test from 'node:test'
import { apply, composeName, safeSegment } from '../index.js'

const exists = async file => {
  try { await lstat(file); return true } catch (error) {
    if (error.code !== 'ENOENT') throw error
    return false
  }
}

async function eventually(check) {
  for (let i = 0; i < 150; i += 1) {
    if (await check()) return
    await delay(10)
  }
  assert.fail('expected session update did not arrive')
}

async function fixture(t, config = {}) {
  const home = await mkdtemp(path.join(os.tmpdir(), 'dsh-folders-test-'))
  const workspace = path.join(home, 'project')
  const otherWorkspace = path.join(home, 'other-project')
  const registered = new Map([['main', workspace], ['other', otherWorkspace]])
  const transcriptRoot = path.join(home, 'sessions')
  const transcript = id => path.join(transcriptRoot, id)
  await Promise.all([workspace, otherWorkspace, transcriptRoot].map(dir => mkdir(dir)))
  const index = path.join(home, 'storages', 'dsh-per-session-folders.json')
  const readIndex = async () => JSON.parse(await readFile(index, 'utf8'))
  const archived = new Set()
  const accounted = new Set()
  const agents = new Map()
  let stops = []
  let listeners = new Map()
  let userRenames = 0
  const event = (name, ...args) => listeners.get(name)?.(...args)
  const workingDirectory = { get: session => session.cwd, set: async (agent, dir) => { agent.session.cwd = dir } }
  const services = {
    sessions: { get: id => agents.get(id)?.session },
    agents: { get: id => agents.get(id), list: () => [...agents.values()] },
    dshHomePath: (...segments) => path.join(home, ...segments),
    sessionTitle: { rename(session, title) {
      userRenames += 1
      session.append('session/title', { title, source: { kind: 'user' }, messageSeqs: [] })
    } },
    sessionPersistence: {
      locate: ({ id }) => ({ kind: 'jsonl', path: path.join(transcript(id), 'session.jsonl') }),
      stat: async id => await exists(transcript(id)) ? {} : undefined,
    },
    workspaceRegistry: {
      list: () => [...registered].map(([id, path]) => ({ id, path, sessionIds: id === 'main' ? [...accounted] : [] })),
      get archivedSessionIds() { return [...archived] },
    },
  }
  const ctx = {
    workingDirectory,
    get: key => services[key],
    on: (name, handler) => listeners.set(name, handler),
    effect: setup => stops.push(setup()),
    inject: (_, setup) => setup({ ...ctx, workspaceRegistry: services.workspaceRegistry }),
  }
  async function stop() {
    await Promise.all(stops.map(dispose => dispose()))
    stops = []
    listeners = new Map()
  }
  apply(ctx, config)
  t.after(async () => { await stop(); await rm(home, { recursive: true, force: true }) })
  const newSession = async (id, cwd = workspace, { source = 'startup', existingDir = cwd, started = false } = {}) => {
    const events = started ? [{ type: 'turn/start', data: { turn: 1 } }] : []
    const session = {
      id, cwd: existingDir, header: { id, cwd, createdAt: new Date(2026, 0, 2, 3, 4, 5).getTime() },
      snapshotEvents: () => events.slice(),
      append(type, data) {
        const item = { type, data }
        events.push(item)
        event('session/event', session, item)
      },
    }
    const agent = { session }
    agents.set(id, agent)
    await mkdir(transcript(id), { recursive: true })
    await event('agent/created', { agent, source })
    return session
  }
  const detach = id => { agents.delete(id); event('api-session/removed', id) }
  const removeTranscript = id => rm(transcript(id), { recursive: true })
  const title = (session, value, kind = 'fallback') => session.append('session/title', {
    title: value, source: { kind, ...(kind === 'provider' ? { provider: 'model' } : {}) },
    messageSeqs: kind === 'user' ? [] : [4],
  })
  return {
    home, workspace, otherWorkspace, transcriptRoot, archived, accounted, registered, event, readIndex, newSession, title, detach,
    index,
    removeTranscript, userRenames: () => userRenames, services,
    step: (session, turn = 1) => {
      session.append('turn/start', { turn })
      return event('agent/pre-step', { agent: agents.get(session.id), turn, step: 1 }, () => 'continued')
    },
    restart: async () => { await stop(); agents.clear(); apply(ctx, config) },
    reload: async () => { await stop(); apply(ctx, config) },
  }
}

const latest = session => session.snapshotEvents().at(-1)?.data

test('all combinations and collision suffixes fit, with identifiers taking priority', () => {
  const session = { id: 'session-123456789abcdef', header: { createdAt: 0 } }
  const combinations = [['time'], ['id'], ['title'], ['number'], [], ['title', 'time', 'id', 'number'], ['number', 'title']]
  for (const parts of combinations) {
    for (const attempt of [1, 2, 99, 200]) {
      const name = composeName({ parts, maxNameChars: '12', separator: '.  -' }, session, 'Long title '.repeat(8), 17, attempt)
      assert.ok(name.length <= 12, name)
      if (parts.includes('number')) assert.ok(name.includes('#17'), name)
      if (attempt > 1) assert.ok(name.endsWith(`-${attempt}`), name)
    }
  }
  const config = { parts: ['title', 'id', 'number'], maxNameChars: 12 }
  assert.equal(composeName(config, session, 'Long title', 1), '789abcdef-#1')
  assert.equal(composeName({ ...config, parts: [] }, session, '', 1), 'session-cdef')
  assert.equal(safeSegment('CON. very long', 4), '_CON')
  assert.equal(safeSegment('hello \u{1f680}', 7), 'hello-')
})

test('numbers are allocated per workspace and persist across restart, root changes and deletion', async t => {
  const config = { parts: ['number'], deleteFolderOnSessionDelete: true }
  const f = await fixture(t, config)
  config.root = path.join(f.home, 'shared')
  const group = await Promise.all([f.newSession('first'), f.newSession('second'), f.newSession('other', f.otherWorkspace)])
  const state = await f.readIndex()
  assert.deepEqual([state.sessions.first.number, state.sessions.second.number].sort(), [1, 2])
  assert.equal(state.sessions.other.number, 1)
  assert.equal(new Set(group.map(session => session.cwd)).size, group.length)
  await f.restart()
  config.root = path.join(f.home, 'new-root')
  const reopened = await f.newSession('first', f.workspace, { source: 'resume' })
  assert.equal(reopened.cwd, group[0].cwd)
  f.detach('first')
  await f.removeTranscript('first')
  await f.event('session-manager/session-deleted', { sessionId: 'first' })
  assert.equal(await exists(reopened.cwd), false)
  const third = await f.newSession('third')
  assert.equal(path.basename(third.cwd), '#3')
  const after = await f.readIndex()
  assert.equal(after.sessions.first, undefined)
})

test('fallback, provider and manual titles keep one prefix without pinning automatic titles', async t => {
  const f = await fixture(t, { parts: ['number', 'title'] })
  const session = await f.newSession('titles')
  f.title(session, 'Initial title')
  await eventually(() => path.basename(session.cwd) === '#1-Initial-title')
  assert.deepEqual(latest(session), { title: '#1 Initial title', source: { kind: 'fallback' }, messageSeqs: [4] })
  f.title(session, 'Provider pick', 'provider')
  await eventually(() => path.basename(session.cwd) === '#1-Provider-pick')
  assert.equal(latest(session).source.kind, 'provider')
  assert.equal(f.userRenames(), 0)
  f.title(session, '#1 #1 My title', 'user')
  await eventually(() => path.basename(session.cwd) === '#1-My-title')
  assert.equal(latest(session).title, '#1 My title')
  assert.equal(f.userRenames(), 1)
  assert.equal(session.snapshotEvents().length, 6)
  f.title(session, '#1 My title', 'user')
  await f.restart()
  assert.equal(f.userRenames(), 1)
})

test('title sync can be disabled and changing the length limits creation and rename with collisions', async t => {
  let max = 18
  const f = await fixture(t, { parts: ['title', 'number'], syncTitleNumber: false, maxNameChars: { get: () => max } })
  const session = await f.newSession('collision')
  const text = 'Very long title needing truncation'
  f.title(session, text)
  await eventually(() => path.basename(session.cwd) === 'Very-long-title-#1')
  assert.equal(latest(session).title, text)
  max = 12
  const otherTitle = 'A different but still long title'
  const blocked = composeName({ parts: ['title', 'number'], maxNameChars: max }, session, otherTitle, 1)
  await writeFile(path.join(f.workspace, blocked), 'must not be overwritten')
  f.title(session, otherTitle)
  await eventually(() => path.basename(session.cwd).endsWith('-#1-2'))
  assert.ok(path.basename(session.cwd).length <= max)
  assert.equal(await readFile(path.join(f.workspace, blocked), 'utf8'), 'must not be overwritten')
})

test('first-message creation survives restart; old sessions and custom working directories are not migrated', async t => {
  const f = await fixture(t, { parts: ['number', 'title'], creation: 'first-message' })
  const waiting = await f.newSession('waiting')
  assert.equal(waiting.cwd, f.workspace)
  await f.restart()
  const reopened = await f.newSession('waiting', f.workspace, { source: 'resume' })
  assert.equal(reopened.cwd, f.workspace)
  assert.equal(await f.step(reopened), 'continued')
  assert.equal(path.basename(reopened.cwd), '#1')
  const historical = await f.newSession('historical', f.workspace, { source: 'resume', started: true })
  await f.step(historical, 2)
  assert.equal(historical.cwd, f.workspace)
  const manual = path.join(f.home, 'manual')
  await mkdir(manual)
  const custom = await f.newSession('custom', f.workspace, { existingDir: manual })
  await f.step(custom)
  assert.equal(custom.cwd, manual)
  assert.equal((await f.readIndex()).sessions.historical, undefined)
})

test('an already open blank session gets a folder when its workspace becomes eligible', async t => {
  const config = { parts: ['number'], scope: 'selected', workspaces: [] }
  const f = await fixture(t, config)
  config.workspaces = [f.workspace]
  const pending = await f.newSession('other-selected', f.otherWorkspace)
  assert.equal(pending.cwd, f.otherWorkspace)
  config.workspaces = [f.workspace, f.otherWorkspace]
  await f.event('loader/volatile-update', [['workspaces']])
  assert.equal(pending.cwd, path.join(f.otherWorkspace, '#1'))

  config.workspaces = [f.workspace]
  const another = await f.newSession('other-all', f.otherWorkspace)
  assert.equal(another.cwd, f.otherWorkspace)
  config.scope = 'all'
  await f.event('loader/volatile-update', [['scope']])
  assert.equal(another.cwd, path.join(f.otherWorkspace, '#2'))
})

test('changing creation time completes an open draft without allocating a second number', async t => {
  const config = { parts: ['number'], creation: 'first-message' }
  const f = await fixture(t, config)
  const draft = await f.newSession('draft', f.otherWorkspace)
  assert.equal(draft.cwd, f.otherWorkspace)
  assert.equal((await f.readIndex()).sessions.draft.number, 1)
  config.creation = 'session'
  await f.event('loader/volatile-update', [['creation']])
  assert.equal(draft.cwd, path.join(f.otherWorkspace, '#1'))
  assert.equal((await f.readIndex()).sessions.draft.number, 1)
})

test('reloading the plugin completes a pending draft without reopening its agent', async t => {
  const config = { parts: ['number'], creation: 'first-message' }
  const f = await fixture(t, config)
  const draft = await f.newSession('pending-reload', f.otherWorkspace)
  config.creation = 'session'
  await f.reload()
  await eventually(() => draft.cwd === path.join(f.otherWorkspace, '#1'))
  assert.equal((await f.readIndex()).sessions['pending-reload'].number, 1)
})

test('resumed blank sessions and an eligible first turn do not depend on a fresh agent event', async t => {
  const config = { parts: ['number'], scope: 'all' }
  const f = await fixture(t, config)
  const resumed = await f.newSession('resumed-draft', f.otherWorkspace, { source: 'resume' })
  assert.equal(resumed.cwd, path.join(f.otherWorkspace, '#1'))

  config.scope = 'selected'
  config.workspaces = [f.workspace]
  config.creation = 'first-message'
  const draft = await f.newSession('first-turn', f.otherWorkspace)
  const previous = await f.newSession('historical', f.otherWorkspace, { source: 'resume', started: true })
  config.scope = 'all'
  await f.step(draft)
  await f.step(previous, 2)
  assert.equal(draft.cwd, path.join(f.otherWorkspace, '#2'))
  assert.equal(previous.cwd, f.otherWorkspace)
})

test('legacy folder is reused without adopting its title, number or deletion ownership', async t => {
  const f = await fixture(t, { parts: ['number', 'title'], deleteFolderOnSessionDelete: true })
  const dir = path.join(f.workspace, 'legacy-title')
  await mkdir(dir)
  await writeFile(path.join(f.workspace, '.dsh-session-workspaces.json'), JSON.stringify({ version: 1, sessions: { legacy: { dir } } }))
  const session = await f.newSession('legacy', f.workspace, { source: 'resume' })
  assert.equal(session.cwd, dir)
  f.title(session, 'New title', 'user')
  f.detach('legacy')
  await f.removeTranscript('legacy')
  await f.event('session-manager/session-deleted', { sessionId: 'legacy' })
  assert.equal(latest(session).title, 'New title')
  assert.equal(await exists(dir), true)
})

test('generic removal is only a hint; physical deletion of a cold session is confirmed after restart', async t => {
  const f = await fixture(t, { parts: ['number'], deleteFolderOnSessionDelete: true })
  const archived = await f.newSession('archived')
  f.archived.add(archived.id)
  f.detach(archived.id)
  const deleted = await f.newSession('deleted')
  f.detach(deleted.id)
  await f.restart()
  f.event('api-session/removed', deleted.id)
  assert.equal(await exists(deleted.cwd), true)
  await f.removeTranscript(deleted.id)
  f.event('api-session/removed', deleted.id)
  await eventually(async () => (await f.readIndex()).sessions[deleted.id] === undefined)
  assert.equal(await exists(deleted.cwd), false)
  assert.ok((await f.readIndex()).sessions[archived.id])
  assert.equal(await exists(archived.cwd), true)
  assert.equal(await exists(path.join(f.transcriptRoot, archived.id)), true)
})

test('a detach notification can precede deletion without losing the cleanup', async t => {
  const f = await fixture(t, { parts: ['number'], deleteFolderOnSessionDelete: true })
  const session = await f.newSession('early')
  f.accounted.add(session.id)
  f.detach(session.id)
  await delay(30)
  assert.equal(await exists(session.cwd), true)
  await f.removeTranscript(session.id)
  f.accounted.delete(session.id)
  await eventually(async () => !await exists(session.cwd))
})

test('cleanup defaults to off and cannot remove a replacement folder or junction', async t => {
  const config = { parts: ['number'] }
  const f = await fixture(t, config)
  const kept = await f.newSession('kept')
  f.detach(kept.id)
  await f.removeTranscript(kept.id)
  await f.event('session-manager/session-deleted', { sessionId: kept.id })
  assert.equal(await exists(kept.cwd), true)
  config.deleteFolderOnSessionDelete = true
  for (const type of ['replacement', 'junction']) {
    const session = await f.newSession(type)
    const original = `${session.cwd}-original`
    await rename(session.cwd, original)
    if (type === 'junction') {
      await symlink(original, session.cwd, 'junction')
      assert.equal(await realpath(session.cwd), await realpath(original))
    }
    else await mkdir(session.cwd)
    f.detach(session.id)
    await f.removeTranscript(session.id)
    await f.event('session-manager/session-deleted', { sessionId: session.id })
    assert.equal(await exists(session.cwd), true)
    assert.equal(await exists(original), true)
    assert.equal((await f.readIndex()).sessions[session.id], undefined)
  }
})

test('permanent deletion removes the mapping independently of folder cleanup and plugin enablement', async t => {
  const config = { parts: ['number'] }
  const f = await fixture(t, config)
  const managed = await f.newSession('direct')
  const cold = await f.newSession('cold')
  config.enabled = false
  f.archived.add(managed.id)
  f.detach(managed.id)
  await f.removeTranscript(managed.id)
  await f.event('session-manager/session-deleted', { sessionId: managed.id })
  assert.equal((await f.readIndex()).sessions.direct, undefined)
  assert.equal(await exists(managed.cwd), true)
  f.detach(cold.id)
  await f.removeTranscript(cold.id)
  f.event('api-session/removed', cold.id)
  await eventually(async () => (await f.readIndex()).sessions.cold === undefined)
  assert.equal(await exists(cold.cwd), true)
  config.enabled = true
  const next = await f.newSession('third')
  assert.equal(path.basename(next.cwd), '#3')
})

test('workspace deletion prunes only its counters and mappings, never the folders', async t => {
  const config = { parts: ['number'], deleteFolderOnSessionDelete: true }
  const f = await fixture(t, config)
  config.root = path.join(f.home, 'shared-folders')
  const kept = await f.newSession('main-session')
  const removed = await f.newSession('other-session', f.otherWorkspace)
  f.archived.add(removed.id)
  f.registered.delete('other')
  await f.event('domain/changed', { domain: 'workspace', table: '', operation: 'put', value: { workspaceIds: ['main'] } })
  assert.ok((await f.readIndex()).sessions[removed.id])
  await f.event('domain/changed', { domain: 'workspace', table: 'workspaces', operation: 'deleted', key: 'other' })
  const data = await f.readIndex()
  assert.deepEqual(Object.values(data.counters), [1])
  assert.deepEqual(Object.keys(data.sessions), [kept.id])
  assert.equal(await exists(f.otherWorkspace), true)
  assert.equal(await exists(removed.cwd), true)
  assert.equal(await exists(kept.cwd), true)

  f.registered.set('new-id', f.otherWorkspace)
  await f.event('domain/changed', { domain: 'workspace', table: 'workspaces', operation: 'put', key: 'new-id', value: { path: f.otherWorkspace } })
  const readded = await f.newSession('new-session', f.otherWorkspace)
  const after = await f.readIndex()
  assert.equal(after.sessions[readded.id].number, 1)
  assert.equal(after.sessions[kept.id].number, 1)
})

test('upgrading prunes old deletion tombstones but preserves the high-water mark', async t => {
  const f = await fixture(t, { parts: ['number'] })
  const kept = await f.newSession('kept')
  const state = await f.readIndex()
  state.counters[Object.keys(state.counters)[0]] = 12
  state.sessions.old = { cwd: f.workspace, number: 12, deleted: true }
  await writeFile(f.index, JSON.stringify(state))
  await f.reload()
  await eventually(async () => (await f.readIndex()).sessions.old === undefined)
  const next = await f.newSession('next')
  assert.equal(path.basename(next.cwd), '#13')
  assert.ok((await f.readIndex()).sessions[kept.id])
})
