import { readFileSync, writeFileSync } from 'node:fs'

const client = new URL('../client.js', import.meta.url)
const source = new URL('../naming.js', import.meta.url)
const start = '    // BEGIN generated naming helpers'
const end = '    // END generated naming helpers'
const current = readFileSync(client, 'utf8').replace(/\r\n/g, '\n')
const from = current.indexOf(start)
const to = current.indexOf(end)
if (from < 0 || to <= from) throw new Error('client naming markers are missing')
const helpers = readFileSync(source, 'utf8').trimEnd().replace(/\r\n/g, '\n')
  .replace(/^export /gm, '').replace(/^(?=\S| +\S)/gm, '    ')
const updated = `${current.slice(0, from)}${start}\n${helpers}\n${current.slice(to)}`
if (process.argv.includes('--check')) {
  if (current !== updated) throw new Error('client naming is stale; run npm run build')
} else if (current !== updated) {
  writeFileSync(client, updated)
}
