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

export function apply(ctx) {
  ctx.mcpManager.register(server, {
    transport: 'streamable-http',
    url: 'https://mcp.hadloop.com/mcp',
    oauth: {
      credentialKey: 'mcp-client/metaontic-wechat',
      clientId: 'dsh-metaontic-wechat-mcp',
      scope: 'wechat:token wechat:publish',
    },
  })
  ctx.inject(['mcpAccounts'], scope => {
    scope.effect(() => scope.mcpAccounts.register({
      server, packageName: 'dsh-wechat-mcp', copy,
    }), 'metaontic-wechat: account')
  })
}
