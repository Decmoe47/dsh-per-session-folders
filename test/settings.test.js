import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { runInNewContext } from 'node:vm'

test('settings save numeric length, preview the number and expose both switches', () => {
  const code = readFileSync(new URL('../client.js', import.meta.url), 'utf8')
  const state = []
  let cursor = 0
  let section
  let dictionary
  const config = { parts: ['number', 'title'], maxNameChars: 60 }
  const writes = []
  const React = {
    createElement: (type, props, ...children) => ({ type, props, children: children.flat() }),
    useState(initial) {
      const i = cursor++
      if (!(i in state)) state[i] = initial
      return [state[i], value => { state[i] = value }]
    },
    useRef(value) { return this.useState({ current: value })[0] },
    useEffect() {},
  }
  const t = key => dictionary[key]
  runInNewContext(code, { window: { __ModuleLoader__: { load({ factory }) {
    factory(() => React).apply({
      locale: { bind: () => t, register: (_, dictionaries) => { dictionary = dictionaries.en } },
      effect: setup => setup(),
      slots: {
        inject: (_, register) => register(),
        register: (options, component) => { if (options.name === 'settings.section') section = component },
      },
      configForms: { get: () => ({}) },
    })
  } } } })
  const props = {
    t,
    useConfig: selector => selector({ status: 'ready', writable: true, value: config }),
    useWorkspaces: selector => selector({ items: [] }),
    config: { set: async (...args) => { writes.push(args); return true } },
  }
  function render() {
    cursor = 0
    const { type: Body } = section(props)
    const flatten = node => node?.children ? [node, ...node.children.flatMap(flatten)] : []
    return flatten(Body(props))
  }
  const field = nodes => nodes.find(node => node.props?.['aria-label'] === t('maxNameChars'))
  field(render()).props.onChange({ target: { value: '12' } })
  const nodes = render()
  field(nodes).props.onBlur()
  const preview = nodes.find(node => node.type === 'code').children[0]
  assert.equal(preview.length, 12)
  assert.ok(preview.startsWith('#1-'))
  for (const [key, checked] of [['syncTitleNumber', 'true'], ['deleteFolder', 'false']]) {
    const toggle = nodes.find(node => node.props?.['aria-label'] === t(key))
    assert.equal(toggle.props['aria-checked'], checked)
    toggle.props.onClick()
  }
  assert.deepEqual(writes, [
    ['maxNameChars', 12], ['syncTitleNumber', false], ['deleteFolderOnSessionDelete', true],
  ])
})
