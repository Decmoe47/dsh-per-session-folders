window.__ModuleLoader__.load({
  id: 'dsh-per-session-folders',
  factory: (require) => {
    const module = { exports: {} }
    const exports = module.exports
    Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' })

    const React = require('react')
    const h = React.createElement

    /** Settings namespace; also the Host plugin entry id. */
    const NS = 'session-workspaces'

    const zh = {
      nav: '会话目录',
      title: '会话独立工作目录',
      intro: '为每个会话在所属工作区里建立一个独立目录，并把会话的工作目录切换到那里，让同一工作区里的不同任务各管各的文件。',
      enabled: '启用',
      enabledHint: '关闭后不再创建目录、也不再切换工作目录；已经存在的目录保持原样。',
      scope: '生效范围',
      scopeAll: '所有工作区',
      scopeSelected: '仅指定工作区',
      workspaces: '选择工作区',
      workspacesHint: '会话所属工作区的路径与这里完全一致时才生效。',
      workspacesEmpty: '还没有可用的工作区。',
      root: '目录位置',
      rootHint: '留空表示放在会话所属工作区的根目录下。支持 ~ 与 %ENV% 环境变量。',
      pick: '选择目录…',
      check: '检查',
      reachable: '目录可访问',
      unreachable: '无法访问：',
      naming: '目录命名',
      namingHint: '按所选顺序拼接。超过最大长度时，优先保留会话编号和 ID。',
      partTime: '会话创建时间',
      partId: '会话 ID',
      partTitle: '会话标题',
      partNumber: '会话编号',
      syncTitleNumber: '同步编号至对话标题',
      syncTitleNumberHint: '选择「会话编号」后，新会话的标题也会加上编号，例如 #1 修复登录超时。',
      deleteFolder: '删除对话时同步删除会话文件夹',
      deleteFolderHint: '永久删除对话时，移除本插件创建并核实归属的目录及其中所有文件。归档不受影响。',
      addPart: '添加元素',
      moveUp: '上移',
      moveDown: '下移',
      remove: '删除',
      partsEmpty: '没有元素时，目录名改用「session-会话 ID 后缀」。',
      separator: '分隔符',
      separatorHint: '元素之间的连接符。',
      timeFormat: '时间格式',
      timeFormatHint: '可用占位符：YYYY、YY、MM、DD、HH、mm、ss。目录名中的 Windows 禁止字符 < > : " / \\ | ? * 会被替换为分隔符；ASCII 控制字符（U+0000–U+001F）也会清理。',
      maxNameChars: '目录名最大长度',
      namePreview: '效果预览',
      creation: '创建时机',
      creationSession: '会话创建时',
      creationFirstMessage: '发送第一条消息时',
      creationHint: '命名含「会话标题」时，会话首次拿到标题后目录会自动改名；不含标题则不受标题变化影响。',
      behavior: '行为说明',
      behaviorReuse: '重启 DSH 或恢复历史会话后继续使用原来的目录。',
      behaviorSubagent: '子 Agent 不单独建目录，跟随父会话。',
      behaviorConflict: '目录重名时自动追加 -2、-3 等后缀。',
      saveFailed: '保存失败，请重试。',
      loading: '正在读取配置…',
      unavailable: 'Host 侧的会话目录插件没有运行，无法编辑配置。',
      readonly: '当前配置只读。',
      previewTitle: '修复登录超时',
      previewId: 'session-1f4c9a2b',
      hoverDir: '会话实际目录',
      copied: '已复制',
      copy: '点击复制路径',
    }

    const en = {
      nav: 'Session folders',
      title: 'Per-session working folders',
      intro: 'Give each session its own folder inside its workspace and point that session at it, so separate tasks in one workspace keep separate files.',
      enabled: 'Enabled',
      enabledHint: 'Turning this off stops creating folders and switching directories; existing folders stay as they are.',
      scope: 'Applies to',
      scopeAll: 'All workspaces',
      scopeSelected: 'Selected workspaces',
      workspaces: 'Workspaces',
      workspacesHint: 'A session applies only when its workspace path matches one of these exactly.',
      workspacesEmpty: 'No workspaces yet.',
      root: 'Folder location',
      rootHint: 'Empty means inside the session workspace. Supports ~ and %ENV% variables.',
      pick: 'Choose folder…',
      check: 'Check',
      reachable: 'Folder is reachable',
      unreachable: 'Not reachable: ',
      naming: 'Folder name',
      namingHint: 'Parts appear in the selected order. Short names prioritize the session number and ID.',
      partTime: 'Creation time',
      partId: 'Session id',
      partTitle: 'Session title',
      partNumber: 'Session number',
      syncTitleNumber: 'Show the number in the conversation title',
      syncTitleNumberHint: 'When Session number is selected, new conversations get titles like #1 Fix login timeout.',
      deleteFolder: 'Delete the session folder when deleting a conversation',
      deleteFolderHint: 'Permanently removes the folder and all its files once the conversation is deleted and folder ownership is verified. Archiving does not delete files.',
      addPart: 'Add element',
      moveUp: 'Move up',
      moveDown: 'Move down',
      remove: 'Remove',
      partsEmpty: 'With no elements, folders are named session-<id suffix>.',
      separator: 'Separator',
      separatorHint: 'Joins the elements.',
      timeFormat: 'Time format',
      timeFormatHint: 'Placeholders: YYYY, YY, MM, DD, HH, mm, ss. Windows-forbidden characters < > : " / \\ | ? * are replaced with the configured separator; ASCII control characters (U+0000–U+001F) are removed.',
      maxNameChars: 'Maximum name length',
      namePreview: 'Preview',
      creation: 'Create when',
      creationSession: 'The session is created',
      creationFirstMessage: 'The first message is sent',
      creationHint: 'With the title element the folder follows later title changes; without it, titles never rename anything.',
      behavior: 'Notes',
      behaviorReuse: 'After a DSH restart or when resuming an old session, the original folder is reused.',
      behaviorSubagent: 'Subagent sessions do not get their own folder; they follow their parent.',
      behaviorConflict: 'Name conflicts get -2, -3, and so on.',
      saveFailed: 'Saving failed. Please try again.',
      loading: 'Reading configuration…',
      unavailable: 'The host session-folders plugin is not running, so configuration cannot be edited.',
      readonly: 'This configuration is read-only.',
      previewTitle: 'Fix login timeout',
      previewId: 'session-1f4c9a2b',
      hoverDir: 'Session folder',
      copied: 'Copied',
      copy: 'Click to copy the path',
    }

    const tokens = {
      label: 'var(--dsw-alias-label-primary)',
      tertiary: 'var(--dsw-alias-label-tertiary)',
      border: 'var(--dsw-alias-border-l2)',
      borderStrong: 'var(--dsw-alias-border-l4)',
      layer: 'var(--dsw-alias-bg-layer-2)',
      danger: 'var(--dsw-alias-state-error-primary)',
      success: 'var(--dsw-alias-state-success-primary)',
      accent: 'var(--dsw-alias-state-business-primary)',
      radius: 'var(--dsw-radius-md)',
    }

    // BEGIN generated naming helpers
    const DEFAULT_MAX_NAME_CHARS = 60
    const DEFAULT_SEPARATOR = '-'
    const DEFAULT_TIME_FORMAT = 'YYYY-MM-DDTHH-mm-ss'
    const NAMING_PARTS = ['time', 'id', 'title', 'number']
    const DEFAULT_PARTS = ['time', 'title']
    const ILLEGAL = /[<>:"/\\|?*\u0000-\u001f]/g
    const RESERVED = /^(con|prn|aux|nul|com[1-9\u00b9\u00b2\u00b3]|lpt[1-9\u00b9\u00b2\u00b3]) *(?:\.|$)/i

    function nameLimit(value) {
      if (typeof value === 'string' && value.trim()) value = Number(value)
      return Number.isFinite(value) ? Math.min(160, Math.max(12, Math.trunc(value))) : DEFAULT_MAX_NAME_CHARS
    }

    function safeSeparator(value) {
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

    function safeSegment(raw, max = DEFAULT_MAX_NAME_CHARS, fill = DEFAULT_SEPARATOR, keepEnd = false) {
      const text = trimSegment(String(raw ?? '').replace(ILLEGAL, ' ').split(/\s+/).filter(Boolean).join(fill))
      return fitSegment(text, max, keepEnd)
    }

    function formatTime(date, pattern = DEFAULT_TIME_FORMAT) {
      const pad = value => String(value).padStart(2, '0')
      const values = {
        YYYY: String(date.getFullYear()), YY: pad(date.getFullYear() % 100),
        MM: pad(date.getMonth() + 1), DD: pad(date.getDate()), HH: pad(date.getHours()),
        mm: pad(date.getMinutes()), ss: pad(date.getSeconds()),
      }
      return String(pattern || DEFAULT_TIME_FORMAT).replace(/YYYY|YY|MM|DD|HH|mm|ss/g, token => values[token])
    }

    function partsOf(rawParts) {
      if (!Array.isArray(rawParts)) return DEFAULT_PARTS.slice()
      return [...new Set(rawParts.map(part => typeof part === 'string' ? part.trim() : ''))]
        .filter(part => NAMING_PARTS.includes(part))
    }

    function composeName(config, session, title, number, attempt = 1) {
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
    // END generated naming helpers

    function samePath(a, b) {
      if (typeof a !== 'string' || typeof b !== 'string') return false
      return a.replace(/[\\/]+$/, '').toLowerCase() === b.replace(/[\\/]+$/, '').toLowerCase()
    }

    function basename(path) {
      const parts = String(path).split(/[\\/]/).filter(Boolean)
      return parts.length > 0 ? parts[parts.length - 1] : String(path)
    }

    function errorText(error) {
      const message = error && typeof error.message === 'string' ? error.message : String(error)
      return message.replace(/\s+/g, ' ').slice(0, 200)
    }

    function workingDirectoryOf(row) {
      if (!row) return undefined
      const projected = row.projectionValues && row.projectionValues.workingDirectory
      if (typeof projected === 'string' && projected.length > 0) return projected
      return typeof row.cwd === 'string' && row.cwd.length > 0 ? row.cwd : undefined
    }

    // ---- presentation helpers ----

    const inputStyle = {
      boxSizing: 'border-box',
      width: '100%',
      minWidth: 0,
      padding: '6px 10px',
      fontSize: '13px',
      lineHeight: '20px',
      color: tokens.label,
      background: tokens.layer,
      border: `0.5px solid ${tokens.border}`,
      borderRadius: tokens.radius,
      outline: 'none',
      font: 'inherit',
    }

    function useDraft(value, commit) {
      const [text, setText] = React.useState(value)
      const editing = React.useRef(false)
      React.useEffect(() => {
        if (!editing.current) setText(value)
      }, [value])
      return {
        value: text,
        onChange: event => {
          editing.current = true
          setText(event.target.value)
        },
        onBlur: () => {
          editing.current = false
          if (text !== value) commit(text)
        },
        onKeyDown: event => {
          if (event.key === 'Enter') event.currentTarget.blur()
        },
      }
    }

    function group(title, hint, children) {
      return h(
        'section',
        { style: { display: 'flex', flexDirection: 'column', gap: '8px' } },
        h(
          'div',
          { style: { display: 'flex', flexDirection: 'column', gap: '2px' } },
          h('div', { style: { fontSize: '13px', fontWeight: 600, color: tokens.label } }, title),
          hint ? h('div', { style: { fontSize: '12px', lineHeight: '18px', color: tokens.tertiary } }, hint) : null,
        ),
        children,
      )
    }

    function textField(props) {
      return h('input', {
        type: props.type ?? 'text',
        min: props.min,
        max: props.max,
        step: props.step,
        spellCheck: false,
        style: inputStyle,
        disabled: props.disabled,
        placeholder: props.placeholder,
        value: props.value,
        onChange: props.onChange,
        onBlur: props.onBlur,
        onKeyDown: props.onKeyDown,
        'aria-label': props.label,
      })
    }

    function button(label, onClick, options) {
      const opts = options || {}
      return h(
        'button',
        {
          type: 'button',
          title: opts.title,
          disabled: opts.disabled,
          onClick,
          style: {
            padding: '5px 11px',
            fontSize: '12px',
            lineHeight: '18px',
            borderRadius: tokens.radius,
            cursor: opts.disabled ? 'default' : 'pointer',
            opacity: opts.disabled ? 0.5 : 1,
            color: tokens.label,
            background: tokens.layer,
            border: `0.5px solid ${tokens.border}`,
            font: 'inherit',
            whiteSpace: 'nowrap',
          },
        },
        label,
      )
    }

    function radio(label, checked, onSelect, disabled) {
      return h(
        'label',
        {
          style: {
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            padding: '5px 10px',
            fontSize: '13px',
            color: tokens.label,
            background: checked ? tokens.layer : 'transparent',
            border: `0.5px solid ${checked ? tokens.borderStrong : tokens.border}`,
            borderRadius: tokens.radius,
            cursor: disabled ? 'default' : 'pointer',
          },
        },
        h('input', {
          type: 'radio',
          checked,
          disabled,
          onChange: onSelect,
          style: { margin: 0, accentColor: tokens.accent },
        }),
        label,
      )
    }

    function switchRow(label, hint, checked, onToggle, disabled) {
      return h(
        'div',
        { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px' } },
        h(
          'div',
          { style: { display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0 } },
          h('div', { style: { fontSize: '13px', fontWeight: 600, color: tokens.label } }, label),
          hint ? h('div', { style: { fontSize: '12px', lineHeight: '18px', color: tokens.tertiary } }, hint) : null,
        ),
        h(
          'button',
          {
            type: 'button',
            role: 'switch',
            'aria-label': label,
            'aria-checked': checked ? 'true' : 'false',
            disabled,
            onClick: () => onToggle(!checked),
            style: {
              flex: 'none',
              width: '40px',
              height: '22px',
              padding: 0,
              borderRadius: '11px',
              border: 'none',
              cursor: disabled ? 'default' : 'pointer',
              opacity: disabled ? 0.5 : 1,
              background: checked ? tokens.accent : tokens.borderStrong,
              position: 'relative',
              transition: 'background 120ms ease',
            },
          },
          h('span', {
            style: {
              position: 'absolute',
              top: '3px',
              left: checked ? '21px' : '3px',
              width: '16px',
              height: '16px',
              borderRadius: '50%',
              background: '#fff',
              transition: 'left 120ms ease',
            },
          }),
        ),
      )
    }

    function swap(list, from, to) {
      if (to < 0 || to >= list.length) return list
      const next = list.slice()
      const moved = next[from]
      next[from] = next[to]
      next[to] = moved
      return next
    }

    function partEditor(props) {
      const { t, parts, disabled, onChange } = props
      const labels = { time: t('partTime'), id: t('partId'), title: t('partTitle'), number: t('partNumber') }
      const missing = NAMING_PARTS.filter(part => !parts.includes(part))
      const rows = parts.map((part, index) =>
        h(
          'div',
          {
            key: `${part}-${index}`,
            style: {
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '4px 6px 4px 10px',
              background: tokens.layer,
              border: `0.5px solid ${tokens.border}`,
              borderRadius: tokens.radius,
            },
          },
          h('span', { style: { fontSize: '11px', color: tokens.tertiary, width: '16px' } }, String(index + 1)),
          h('span', { style: { flex: '1 1 auto', fontSize: '13px', color: tokens.label } }, labels[part] || part),
          button('↑', () => onChange(swap(parts, index, index - 1)), {
            disabled: disabled || index === 0,
            title: t('moveUp'),
          }),
          button('↓', () => onChange(swap(parts, index, index + 1)), {
            disabled: disabled || index === parts.length - 1,
            title: t('moveDown'),
          }),
          button('×', () => onChange(parts.filter((_, position) => position !== index)), {
            disabled,
            title: t('remove'),
          }),
        ),
      )
      return h(
        'div',
        { style: { display: 'flex', flexDirection: 'column', gap: '6px' } },
        rows.length > 0
          ? rows
          : h('div', { style: { fontSize: '12px', color: tokens.tertiary } }, t('partsEmpty')),
        missing.length > 0
          ? h(
              'div',
              { style: { display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' } },
              h('span', { style: { fontSize: '12px', color: tokens.tertiary } }, t('addPart')),
              missing.map(part =>
                button(`+ ${labels[part]}`, () => onChange(parts.concat(part)), { disabled }),
              ),
            )
          : null,
      )
    }

    function previewBox(label, value) {
      return h(
        'div',
        { style: { display: 'flex', flexDirection: 'column', gap: '3px' } },
        h('div', { style: { fontSize: '12px', color: tokens.tertiary } }, label),
        h(
          'code',
          {
            style: {
              display: 'block',
              padding: '6px 10px',
              fontSize: '12px',
              lineHeight: '18px',
              color: tokens.label,
              background: tokens.layer,
              border: `0.5px solid ${tokens.border}`,
              borderRadius: tokens.radius,
              overflowWrap: 'anywhere',
              fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
            },
          },
          value,
        ),
      )
    }

    // ---- settings section ----

    function SessionWorkspacesSection(props) {
      const snapshot = props.useConfig(value => value)
      const status = snapshot === undefined ? 'loading' : snapshot.status
      if (status === 'loading') {
        return h('div', { style: { fontSize: '13px', color: tokens.tertiary } }, props.t('loading'))
      }
      if (status === 'unavailable' || snapshot.value === undefined) {
        return h('div', { style: { fontSize: '13px', color: tokens.tertiary } }, props.t('unavailable'))
      }
      return h(SessionWorkspacesBody, props)
    }

    function SessionWorkspacesBody(props) {
      const t = props.t
      const snapshot = props.useConfig(value => value)
      const workspaceItems = props.useWorkspaces(value => value.items)
      const config = snapshot.value
      const writable = snapshot.writable === true
      const disabled = !writable
      const [notice, setNotice] = React.useState(undefined)

      const write = (field, value) => {
        void props.config.set(field, value).then(accepted => {
          if (!accepted) setNotice({ kind: 'error', text: t('saveFailed') })
        })
      }

      const parts = partsOf(config.parts)
      const knownPaths = (Array.isArray(config.workspaces) ? config.workspaces : []).map(entry => String(entry))
      const listed = Array.isArray(workspaceItems) ? workspaceItems : []
      const options = listed
        .map(item => ({ path: item.path, label: item.title || basename(item.path) }))
        .concat(
          knownPaths
            .filter(path => !listed.some(item => samePath(item.path, path)))
            .map(path => ({ path, label: basename(path) })),
        )

      const rootDraft = useDraft(config.root == null ? '' : config.root, value => {
        write('root', value.trim())
        void checkDirectory(value.trim())
      })
      const separatorDraft = useDraft(safeSeparator(config.separator), value =>
        write('separator', value.trim() === '' ? DEFAULT_SEPARATOR : value.trim()),
      )
      const timeDraft = useDraft(config.timeFormat || DEFAULT_TIME_FORMAT, value =>
        write('timeFormat', value.trim() === '' ? DEFAULT_TIME_FORMAT : value.trim()),
      )
      const maxDraft = useDraft(String(nameLimit(config.maxNameChars)), value => write('maxNameChars', nameLimit(value)))

      async function checkDirectory(path) {
        if (path === '') {
          setNotice(undefined)
          return
        }
        try {
          await props.listDirectory(path)
          setNotice({ kind: 'ok', text: t('reachable') })
        } catch (error) {
          setNotice({ kind: 'error', text: t('unreachable') + errorText(error) })
        }
      }

      const chooseRoot = async () => {
        try {
          const picked = await props.pickDirectory()
          if (typeof picked === 'string' && picked.length > 0) write('root', picked)
        } catch (error) {
          setNotice({ kind: 'error', text: errorText(error) })
        }
      }

      const toggleWorkspace = (path, next) => {
        write(
          'workspaces',
          next
            ? knownPaths.filter(entry => !samePath(entry, path)).concat(path)
            : knownPaths.filter(entry => !samePath(entry, path)),
        )
      }

      return h(
        'div',
        {
          style: {
            display: 'flex',
            flexDirection: 'column',
            gap: '20px',
            maxWidth: '760px',
            color: tokens.label,
          },
        },
        h(
          'div',
          { style: { display: 'flex', flexDirection: 'column', gap: '6px' } },
          h('h2', { style: { margin: 0, fontSize: '18px', fontWeight: 600 } }, t('title')),
          h('p', { style: { margin: 0, fontSize: '13px', lineHeight: '20px', color: tokens.tertiary } }, t('intro')),
        ),
        writable
          ? null
          : h(
              'div',
              {
                style: {
                  padding: '8px 12px',
                  fontSize: '12px',
                  color: tokens.tertiary,
                  background: tokens.layer,
                  borderRadius: tokens.radius,
                },
              },
              t('readonly'),
            ),
        switchRow(t('enabled'), t('enabledHint'), config.enabled !== false, next => write('enabled', next), !writable),
        group(
          t('scope'),
          null,
          h(
            'div',
            { style: { display: 'flex', gap: '8px', flexWrap: 'wrap' } },
            radio(t('scopeAll'), config.scope !== 'selected', () => write('scope', 'all'), disabled),
            radio(t('scopeSelected'), config.scope === 'selected', () => write('scope', 'selected'), disabled),
          ),
        ),
        config.scope === 'selected'
          ? group(
              t('workspaces'),
              t('workspacesHint'),
              options.length === 0
                ? h('div', { style: { fontSize: '12px', color: tokens.tertiary } }, t('workspacesEmpty'))
                : h(
                    'div',
                    { style: { display: 'flex', flexDirection: 'column', gap: '6px' } },
                    options.map(option =>
                      h(
                        'label',
                        {
                          key: option.path,
                          style: {
                            display: 'flex',
                            alignItems: 'flex-start',
                            gap: '8px',
                            padding: '6px 10px',
                            background: tokens.layer,
                            border: `0.5px solid ${tokens.border}`,
                            borderRadius: tokens.radius,
                            cursor: disabled ? 'default' : 'pointer',
                          },
                        },
                        h('input', {
                          type: 'checkbox',
                          checked: knownPaths.some(entry => samePath(entry, option.path)),
                          disabled,
                          onChange: event => toggleWorkspace(option.path, event.target.checked),
                          style: { margin: '2px 0 0', accentColor: tokens.accent },
                        }),
                        h(
                          'span',
                          { style: { display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0 } },
                          h('span', { style: { fontSize: '13px', color: tokens.label } }, option.label),
                          h(
                            'span',
                            {
                              style: {
                                fontSize: '11px',
                                color: tokens.tertiary,
                                overflowWrap: 'anywhere',
                                fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
                              },
                            },
                            option.path,
                          ),
                        ),
                      ),
                    ),
                  ),
            )
          : null,
        group(
          t('root'),
          t('rootHint'),
          h(
            'div',
            { style: { display: 'flex', flexDirection: 'column', gap: '6px' } },
            h(
              'div',
              { style: { display: 'flex', gap: '6px' } },
              textField({
                ...rootDraft,
                disabled,
                label: t('root'),
                placeholder: 'D:\\work\\sessions',
              }),
              button(t('pick'), () => void chooseRoot(), { disabled }),
              button(t('check'), () => void checkDirectory(rootDraft.value.trim()), { disabled }),
            ),
            notice
              ? h(
                  'div',
                  { style: { fontSize: '12px', color: notice.kind === 'ok' ? tokens.success : tokens.danger } },
                  notice.text,
                )
              : null,
          ),
        ),
        group(
          t('naming'),
          t('namingHint'),
          h(
            'div',
            { style: { display: 'flex', flexDirection: 'column', gap: '10px' } },
            partEditor({ t, parts, disabled, onChange: next => write('parts', next) }),
            h(
              'div',
              { style: { display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'flex-end' } },
              h(
                'label',
                { style: { display: 'flex', flexDirection: 'column', gap: '4px', width: '110px' } },
                h('span', { style: { fontSize: '12px', color: tokens.tertiary } }, t('separator')),
                textField({ ...separatorDraft, disabled, label: t('separator') }),
              ),
              h(
                'label',
                { style: { display: 'flex', flexDirection: 'column', gap: '4px', flex: '1 1 190px' } },
                h('span', { style: { fontSize: '12px', color: tokens.tertiary } }, t('timeFormat')),
                textField({ ...timeDraft, disabled, label: t('timeFormat') }),
              ),
              h(
                'label',
                { style: { display: 'flex', flexDirection: 'column', gap: '4px', width: '130px' } },
                h('span', { style: { fontSize: '12px', color: tokens.tertiary } }, t('maxNameChars')),
                textField({ ...maxDraft, disabled, label: t('maxNameChars'), type: 'number', min: 12, max: 160, step: 1 }),
              ),
            ),
            h('div', { style: { fontSize: '12px', color: tokens.tertiary } }, t('timeFormatHint')),
            previewBox(t('namePreview'), composeName(
              { ...config, maxNameChars: maxDraft.value },
              { id: t('previewId'), header: { createdAt: Date.now() } }, t('previewTitle'), 1,
            )),
            switchRow(t('syncTitleNumber'), t('syncTitleNumberHint'), config.syncTitleNumber !== false,
              next => write('syncTitleNumber', next), disabled),
          ),
        ),
        group(
          t('creation'),
          t('creationHint'),
          h(
            'div',
            { style: { display: 'flex', gap: '8px', flexWrap: 'wrap' } },
            radio(
              t('creationSession'),
              config.creation !== 'first-message',
              () => write('creation', 'session'),
              disabled,
            ),
            radio(
              t('creationFirstMessage'),
              config.creation === 'first-message',
              () => write('creation', 'first-message'),
              disabled,
            ),
          ),
        ),
        switchRow(t('deleteFolder'), t('deleteFolderHint'), config.deleteFolderOnSessionDelete === true,
          next => write('deleteFolderOnSessionDelete', next), disabled),
        group(
          t('behavior'),
          null,
          h(
            'ul',
            { style: { margin: 0, paddingLeft: '18px', fontSize: '12px', lineHeight: '19px', color: tokens.tertiary } },
            [t('behaviorReuse'), t('behaviorSubagent'), t('behaviorConflict')].map(text =>
              h('li', { key: text }, text),
            ),
          ),
        ),
      )
    }

    function SettingsIcon(props) {
      const size = typeof props.size === 'number' ? props.size : 16
      return h(
        'svg',
        {
          width: size,
          height: size,
          viewBox: '0 0 16 16',
          fill: 'none',
          'aria-hidden': 'true',
          style: { display: 'block' },
        },
        h('path', {
          d: 'M1.9 4.4c0-.6.5-1.1 1.1-1.1h3.2l1.3 1.5h5.4c.6 0 1.1.5 1.1 1.1v5.7c0 .6-.5 1.1-1.1 1.1H3c-.6 0-1.1-.5-1.1-1.1V4.4Z',
          fill: props.active ? 'currentColor' : 'none',
          fillOpacity: props.active ? 0.22 : 0,
          stroke: 'currentColor',
          strokeWidth: 1.2,
          strokeLinejoin: 'round',
        }),
        h('path', {
          d: 'M1.9 6.3h12.2',
          stroke: 'currentColor',
          strokeWidth: 1.2,
          strokeLinecap: 'round',
        }),
        h('circle', { cx: '5.1', cy: '9.6', r: '.8', fill: 'currentColor' }),
        h('circle', { cx: '8', cy: '9.6', r: '.8', fill: 'currentColor' }),
        h('circle', { cx: '10.9', cy: '9.6', r: '.8', fill: 'currentColor' }),
      )
    }

    // ---- session row hover ----

    function SessionDirectoryHover(props) {
      const t = props.t
      const row = props.useSessionRows(state => (state && state.byId ? state.byId[props.sessionId] : undefined))
      const [copied, setCopied] = React.useState(false)
      const directory = workingDirectoryOf(row)
      if (directory === undefined || directory === row.cwd) return null

      const copy = () => {
        try {
          void navigator.clipboard.writeText(directory)
          setCopied(true)
        } catch {}
      }

      return h(
        'div',
        {
          title: t('copy'),
          onClick: copy,
          style: {
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
            fontSize: '11px',
            lineHeight: '16px',
            color: tokens.tertiary,
            cursor: 'pointer',
            overflowWrap: 'anywhere',
          },
        },
        h('span', { style: { flex: 'none' } }, t('hoverDir')),
        h(
          'span',
          {
            style: {
              fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
              overflowWrap: 'anywhere',
            },
          },
          copied ? t('copied') : directory,
        ),
      )
    }

    // ---- session rows should show the directory the agent actually uses ----

    /**
     * The sidebar and Open In read `SessionSummary.cwd`, which stays at the
     * session's original project. Republish rows with the committed working
     * directory so hovering a session and opening its folder agree with the
     * agent.
     */
    function mirrorWorkingDirectories(ctx) {
      const list = ctx.sessions && ctx.sessions.list
      if (!list || typeof list.set !== 'function' || typeof list.subscribe !== 'function') return

      let disposed = false
      let scheduled = false
      let warned = false

      const reconcile = () => {
        if (disposed) return
        const snapshot = list.getSnapshot()
        if (!snapshot || !snapshot.byId) return
        let changed = false
        const byId = Object.assign({}, snapshot.byId)
        for (const sessionId of snapshot.ids || []) {
          const row = byId[sessionId]
          if (!row) continue
          const directory = workingDirectoryOf(row)
          if (directory === undefined || directory === row.cwd) continue
          byId[sessionId] = Object.assign({}, row, { cwd: directory })
          changed = true
        }
        if (!changed) return
        try {
          list.set(Object.assign({}, snapshot, { byId }))
        } catch (error) {
          if (!warned) {
            warned = true
            console.warn('[dsh-per-session-folders] session row update unavailable:', error)
          }
        }
      }

      const schedule = () => {
        if (disposed || scheduled) return
        scheduled = true
        queueMicrotask(() => {
          scheduled = false
          reconcile()
        })
      }

      let stop
      try {
        stop = list.subscribe(schedule)
      } catch (error) {
        console.warn('[dsh-per-session-folders] session row update unavailable:', error)
        return
      }
      schedule()
      ctx.effect(
        () => () => {
          disposed = true
          if (typeof stop === 'function') stop()
        },
        'dsh-per-session-folders: session rows',
      )
    }

    function apply(ctx) {
      const t = ctx.locale.bind(NS)
      ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'dsh-per-session-folders: dictionaries')

      const config = ctx.configForms.get(NS)
      const pickDirectory = () => ctx.uiWorkspace.pickDirectory()
      const listDirectory = path => ctx.uiWorkspace.listDirectory(path)

      ctx.effect(
        () =>
          ctx.slots.inject('settings.section', () =>
            ctx.slots.register(
              {
                name: 'settings.section',
                id: NS,
                order: 32,
                label: () => t('nav'),
                locale: NS,
                inject: () => ({ hooks: { config }, config, pickDirectory, listDirectory }),
              },
              SessionWorkspacesSection,
            ),
          ),
        'dsh-per-session-folders: settings section',
      )

      try {
        ctx.effect(
          () =>
            ctx.slots.inject('settings.section.icon', () =>
              ctx.slots.register({ name: 'settings.section.icon', id: NS }, SettingsIcon),
            ),
          'dsh-per-session-folders: settings icon',
        )
      } catch (error) {
        console.warn('[dsh-per-session-folders] settings icon unavailable:', error)
      }

      try {
        ctx.effect(
          () =>
            ctx.slots.inject('sidebar.session.row.hover', () =>
              ctx.slots.register(
                {
                  name: 'sidebar.session.row.hover',
                  id: NS,
                  locale: NS,
                  inject: () => ({ hooks: { sessionRows: ctx.sessions.list } }),
                },
                SessionDirectoryHover,
              ),
            ),
          'dsh-per-session-folders: session hover',
        )
      } catch (error) {
        console.warn('[dsh-per-session-folders] session hover unavailable:', error)
      }

      try {
        mirrorWorkingDirectories(ctx)
      } catch (error) {
        console.warn('[dsh-per-session-folders] session row update unavailable:', error)
      }
    }

    exports.apply = apply
    exports.inject = ['slots', 'locale', 'configForms', 'uiWorkspace', 'sessions']
    return module.exports
  },
})
