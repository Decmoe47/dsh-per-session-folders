export const DEFAULT_MAX_NAME_CHARS = 60
export const DEFAULT_SEPARATOR = '-'
export const DEFAULT_TIME_FORMAT = 'YYYY-MM-DDTHH-mm-ss'
export const NAMING_PARTS = ['time', 'id', 'title', 'number']
const DEFAULT_PARTS = ['time', 'title']
const ILLEGAL = /[<>:"/\\|?*\u0000-\u001f]/g
const RESERVED = /^(con|prn|aux|nul|com[1-9\u00b9\u00b2\u00b3]|lpt[1-9\u00b9\u00b2\u00b3]) *(?:\.|$)/i

export function nameLimit(value) {
  if (typeof value === 'string' && value.trim()) value = Number(value)
  return Number.isFinite(value) ? Math.min(160, Math.max(12, Math.trunc(value))) : DEFAULT_MAX_NAME_CHARS
}

export function safeSeparator(value) {
  return String(value ?? DEFAULT_SEPARATOR).replace(ILLEGAL, '').slice(0, 4).replace(/[\uD800-\uDBFF]$/, '')
}

function trimSegment(text) {
  return text.replace(/^[.\s]+|[.\s]+$/g, '')
}

function fitSegment(raw, max, keepEnd = false) {
  const fit = text => trimSegment(text.replace(/^[\uDC00-\uDFFF]|[\uD800-\uDBFF]$/g, ''))
  if (max <= 0) return ''
  const text = fit(raw.length <= max ? raw : keepEnd ? raw.slice(-max) : raw.slice(0, max))
  return RESERVED.test(text) ? fit(`_${text}`.slice(0, max)) : text
}

export function safeSegment(raw, max = DEFAULT_MAX_NAME_CHARS, fill = DEFAULT_SEPARATOR, keepEnd = false) {
  const text = trimSegment(String(raw ?? '').replace(ILLEGAL, ' ').split(/\s+/).filter(Boolean).join(fill))
  return fitSegment(text, max, keepEnd)
}

export function formatTime(date, pattern = DEFAULT_TIME_FORMAT) {
  const pad = value => String(value).padStart(2, '0')
  const values = {
    YYYY: String(date.getFullYear()), YY: pad(date.getFullYear() % 100),
    MM: pad(date.getMonth() + 1), DD: pad(date.getDate()), HH: pad(date.getHours()),
    mm: pad(date.getMinutes()), ss: pad(date.getSeconds()),
  }
  return String(pattern || DEFAULT_TIME_FORMAT).replace(/YYYY|YY|MM|DD|HH|mm|ss/g, token => values[token])
}

export function partsOf(rawParts) {
  if (!Array.isArray(rawParts)) return DEFAULT_PARTS.slice()
  return [...new Set(rawParts.map(part => typeof part === 'string' ? part.trim() : ''))]
    .filter(part => NAMING_PARTS.includes(part))
}

export function composeName(config, session, title, number, attempt = 1) {
  const suffix = attempt === 1 ? '' : `-${attempt}`
  const max = nameLimit(config.maxNameChars) - suffix.length
  const separator = safeSeparator(config.separator)
  const createdAt = Number.isFinite(session.header.createdAt) ? session.header.createdAt : Date.now()
  const values = {
    time: formatTime(new Date(createdAt), config.timeFormat),
    id: session.id,
    title,
    number: Number.isSafeInteger(number) && number > 0 ? `#${number}` : '',
  }
  const parts = partsOf(config.parts)
  const pieces = new Map()
  let remaining = max
  // Budget identifiers first, then emit the surviving parts in the user's order.
  for (const part of ['number', 'id', 'time', 'title']) {
    if (!parts.includes(part)) continue
    const gap = pieces.size ? separator.length : 0
    if (remaining <= gap) break
    const piece = safeSegment(values[part], remaining - gap, separator, part === 'id')
    if (!piece) continue
    pieces.set(part, piece)
    remaining -= gap + piece.length
  }
  const joined = fitSegment(parts.map(part => pieces.get(part)).filter(Boolean).join(separator), max)
  const prefix = max >= 12 ? 'session-' : 's-'
  const id = safeSegment(session.id.slice(-8), max - prefix.length, separator, true)
  const fallback = id ? `${prefix}${id}` : 'session'
  return `${joined || fallback}${suffix}`
}
