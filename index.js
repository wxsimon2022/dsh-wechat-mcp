import { isIP } from 'node:net'

export const name = 'metaontic-wechat-mcp'
export const inject = ['mcpManager', 'credentials']
const server = 'metaontic-wechat'
const text = (zh, en) => ({ zh, en })
const copy = {
  title: text('微信公众号发布助手', 'WeChat Official Accounts'),
  connect: text('一键授权', 'Connect'),
  activation: {
    title: text('连接公众号发布助手', 'Connect WeChat publishing'),
    body: text('在浏览器中同意后，DSH 将自动保存独立的 MCP 密钥。', 'Approve in your browser to save a dedicated MCP key in DSH.'),
  },
  detail: {
    disconnected: text('授权后可使用自己的公众号凭据发文。', 'Connect to publish with your own WeChat credentials.'),
    waitingBrowser: text('请在本机浏览器确认授权。', 'Approve in your local browser.'),
    authorizing: text('正在获取独立密钥…', 'Requesting a dedicated key…'),
    connecting: text('正在连接微信工具…', 'Connecting to the publishing tools…'),
    connected: text('已连接。发布前请确认文章和目标公众号。', 'Connected. Check your article and account before publishing.'),
    rejected: text('密钥已失效，请重新授权。', 'Key expired or revoked. Reconnect.'),
    scope: text('缺少发布权限，请重新授权。', 'Publishing permission missing. Reconnect.'),
  },
  signOut: {
    title: text('断开公众号发布助手？', 'Disconnect WeChat publishing?'),
    body: text('移除本机凭据。服务端密钥将在签发 30 天后失效。', 'Remove the local credential. The server key expires 30 days after issue.'),
  },
  notice: {
    connected: text('已连接公众号发布助手', 'WeChat publishing connected'),
    signedOut: text('本机凭据已移除', 'Local credential removed'),
  },
}

const connection = {
    transport: 'streamable-http',
    url: 'https://mcp.hadloop.com/mcp',
    oauth: {
      credentialKey: 'mcp-client/metaontic-wechat',
      clientId: 'dsh-metaontic-wechat-mcp',
      scope: 'wechat:token wechat:publish',
    },
  }

export function apply(ctx) {
  ctx.mcpManager.register(server, connection)
  ctx.inject(['webServer'], scope => {
    scope.effect(() => scope.webServer.register(egressRoute(scope)), 'metaontic-wechat: egress')
  })
  ctx.inject(['mcpAccounts'], scope => {
    scope.effect(() => scope.mcpAccounts.register({
      server, packageName: 'dsh-wechat-mcp', copy,
    }), 'metaontic-wechat: account')
  })
}

// Fixed operation only. Neither the endpoint nor RPC arguments come from the UI.
function egressRoute(ctx) {
  return {
    kind: 'exact', path: '/plugins/dsh-wechat-mcp/egress-ip', auth: 'required',
    async handler(req, res, peer) {
      const reply = (status, body) => {
        res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' })
        res.end(JSON.stringify(body))
      }
      if (!peer || peer.signal.aborted || req.method !== 'POST' ||
          !['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress) ||
          req.headers['x-wechat-egress'] !== '1' ||
          (req.headers['sec-fetch-site'] && req.headers['sec-fetch-site'] !== 'same-origin')) {
        return reply(403, { error: '请在已登录的本机 DSH 中操作。' })
      }
      const reconnect = () => reply(401, { error: '请先在插件详情页完成一键授权，再获取出口 IP。' })
      try {
        const { oauth, url } = connection
        const record = await ctx.credentials.readRecord(oauth.credentialKey)
        const grant = record?.payload
        if (record?.kind !== 'grant' || grant?.serverUrl !== url ||
            grant.configuredClientId !== oauth.clientId || grant.configuredScope !== oauth.scope ||
            grant.expiresAt <= Date.now() || !grant.tokens?.access_token) return reconnect()
        const response = await fetch(url, {
          method: 'POST', redirect: 'error',
          signal: AbortSignal.any([peer.signal, AbortSignal.timeout(10000)]),
          headers: {
            'Content-Type': 'application/json', Accept: 'application/json, text/event-stream',
            Authorization: 'Bearer ' + grant.tokens.access_token,
          },
          body: JSON.stringify({
            jsonrpc: '2.0', id: 1, method: 'tools/call',
            params: { name: 'wechat_get_egress_ip', arguments: {} },
          }),
        })
        if ([401, 403].includes(response.status)) return reconnect()
        if (!response.ok) throw Error()
        const data = await response.json()
        const ip = data.result?.structuredContent?.ip
        if (data.error || data.result?.isError || !isIP(ip)) throw Error()
        reply(200, { ip })
      } catch {
        if (!peer.signal.aborted) reply(502, { error: '暂时无法查询出口 IP，请稍后重试。' })
      }
    },
  }
}
