import { randomUUID } from 'node:crypto'
import { lstat, mkdir, readFile, realpath, rename, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'

export const pathKey = value => process.platform === 'win32' ? value.toLowerCase() : value
export const samePath = (a, b) => Boolean(a && b && pathKey(path.resolve(a)) === pathKey(path.resolve(b)))

export function below(parent, child) {
  if (!path.isAbsolute(parent) || !path.isAbsolute(child)) return false
  const relative = path.relative(pathKey(parent), pathKey(child))
  return Boolean(relative && relative !== '..' && !relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative))
}

export async function inspectPath(file) {
  try {
    return await lstat(file, { bigint: true })
  } catch (error) {
    if (error?.code === 'ENOENT') return undefined
    throw error
  }
}

export const directoryIdentity = stat => stat?.isDirectory() && stat.ino !== 0n
  ? [stat.dev, stat.ino, stat.birthtimeNs].map(String).join(':') : undefined

export async function directoryStatus(record) {
  if (!record.identity || !path.isAbsolute(record.dir) || !path.isAbsolute(record.root)) return 'unsafe'
  if (!below(record.root, record.dir) || !samePath(path.dirname(record.dir), record.root)) return 'unsafe'
  // Re-resolve the parent so a redirected root cannot send cleanup elsewhere.
  if (!samePath(await realpath(record.root), record.realRoot)) return 'unsafe'
  const info = await inspectPath(record.dir)
  if (!info) return 'missing'
  if (directoryIdentity(info) !== record.identity) return 'unsafe'
  const expected = path.join(record.realRoot, path.basename(record.dir))
  return samePath(await realpath(record.dir), expected) ? 'owned' : 'unsafe'
}

export function createStore(file) {
  let pending = Promise.resolve()

  async function read() {
    let text
    try {
      text = await readFile(file, 'utf8')
    } catch (error) {
      if (error?.code === 'ENOENT') return { version: 1, counters: Object.create(null), sessions: Object.create(null) }
      throw error
    }
    const state = JSON.parse(text)
    if (state?.version !== 1 || !object(state.counters) || !object(state.sessions)) {
      throw new Error('invalid session folder index')
    }
    state.sessions = Object.assign(Object.create(null), state.sessions)
    return state
  }

  const update = mutate => {
    const task = pending.then(async () => {
      const state = await read()
      if (mutate(state) === false) return state
      const temporary = `${file}.${randomUUID()}.tmp`
      await mkdir(path.dirname(file), { recursive: true })
      try {
        await writeFile(temporary, `${JSON.stringify(state, null, 2)}\n`, { flag: 'wx' })
        await rename(temporary, file)
      } catch (error) {
        await rm(temporary, { force: true }).catch(() => {})
        throw error
      }
      return state
    })
    pending = task.catch(() => {})
    return task
  }

  return { read: () => pending.then(read), update }
}

function object(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}
