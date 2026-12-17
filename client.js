;(() => {
  const id = 'dsh-wechat-mcp'
  const slot = 'plugins.detail.section'
  window.__ModuleLoader__.load({
    id,
    factory(require) {
      const { createElement: h, useState, useEffect, useRef } = require('react')
      function EgressPanel() {
        const [ip, setIp] = useState('')
        const [busy, setBusy] = useState(false)
        const [notice, setNotice] = useState('')
        const pending = useRef(null)
        useEffect(() => () => pending.current?.abort(), [])
        async function lookup() {
          const controller = new AbortController()
          pending.current = controller
          setBusy(true)
          setNotice('')
          setIp('')
          try {
            const url = new URL('plugins/' + id + '/egress-ip', document.baseURI)
            const res = await fetch(url, {
              method: 'POST', mode: 'same-origin', redirect: 'error',
              headers: { 'X-WeChat-Egress': '1' }, signal: controller.signal,
            })
            const data = await res.json()
            if (res.ok && data.ip) setIp(data.ip)
            else setNotice(data.error || '查询失败，请重试。')
          } catch {
            if (!controller.signal.aborted) setNotice('无法连接插件，请重启 DSH 后重试。')
          } finally {
            if (!controller.signal.aborted) setBusy(false)
          }
        }
        async function copy() {
          try {
            await navigator.clipboard.writeText(ip)
            setNotice('已复制出口 IP')
          } catch {
            setNotice('请选中地址手动复制。')
          }
        }
        const button = {
          borderRadius: 8, padding: '8px 14px', border: '1px solid #899a944d',
          cursor: 'pointer', fontSize: 13, fontWeight: 600, color: 'inherit', background: 'transparent',
        }
        return h('section', { style: { padding: '16px 0', lineHeight: 1.6 } },
          h('strong', null, '公众号 IP 白名单'),
          h('p', { style: { fontSize: 13, opacity: .75, margin: '4px 0 12px' } },
            '授权后可查询 MCP 服务器的公网出口，无需填写微信密钥。多出口时以微信提示为准。'),
          h('div', { style: { display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' } },
            h('button', { type: 'button', disabled: busy, onClick: lookup,
              style: { ...button, color: '#fff', background: '#087559', opacity: busy ? .6 : 1 } },
            busy ? '查询中…' : '获取出口 IP'),
            ip && h('code', { style: { userSelect: 'all', fontSize: 15 } }, ip),
            ip && h('button', { type: 'button', style: button, onClick: copy }, '复制'),
            h('small', { role: 'status' }, notice)))
      }
      return {
        inject: ['slots'],
        apply(ctx) {
          ctx.effect(() => ctx.slots.inject(slot, () =>
            ctx.slots.register({ name: slot, id: id + '-egress' }, ({ subject }) =>
              subject.kind === 'bundle' && subject.pkg.name === id ? h(EgressPanel) : null)), id)
        },
      }
    },
  })
})()
