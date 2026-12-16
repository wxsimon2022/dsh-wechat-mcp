import test from 'node:test'
import assert from 'node:assert/strict'
import { apply } from './index.js'

test('registers a public OAuth client and matching plugin account', () => {
  let entry, account, dispose, removed = false
  const context = {
    mcpManager: { register(name, config) { entry = { name, config } } },
    mcpAccounts: { register(value) { account = value; return () => { removed = true } } },
    inject(names, callback) { if (names.includes('mcpAccounts')) callback(this) },
    effect(start) { dispose = start() },
  }
  apply(context)
  assert.equal(entry.name, account.server)
  assert.equal(entry.config.oauth.clientId, 'dsh-metaontic-wechat-mcp')
  assert.equal(account.packageName, 'dsh-wechat-mcp')
  assert.equal(entry.config.oauth.credentialKey, 'mcp-client/metaontic-wechat')
  assert.equal(entry.config.url, 'https://mcp.hadloop.com/mcp')
  assert.equal(entry.config.headers, undefined)
  assert.equal(account.copy.connect.zh, '一键授权')
  dispose()
  assert.ok(removed)
})

test('only the fixed IP query uses the bound grant, never exposing it to the panel', async t => {
  let route, config, record, status, body
  const ctx = {
    credentials: { readRecord: async key => key === config.oauth.credentialKey ? record : undefined },
    mcpManager: { register(name, value) { config = value } },
    webServer: { register(value) { route = value } },
    inject(names, callback) { if (names.includes('webServer')) callback(this) },
    effect(start) { start() },
  }
  apply(ctx)
  const req = { method: 'POST', headers: { 'x-wechat-egress': '1' }, socket: { remoteAddress: '127.0.0.1' } }
  const res = { writeHead(code) { status = code }, end(data) { body = JSON.parse(data) } }
  const run = () => route.handler(req, res, new AbortController())
  assert.equal(route.auth, 'required')
  await run()
  assert.equal(status, 401)
  record = { kind: 'grant', payload: {
    serverUrl: config.url, configuredClientId: config.oauth.clientId,
    configuredScope: config.oauth.scope, tokens: { access_token: 'example' },
  } }
  t.mock.method(globalThis, 'fetch', async (url, opts) => {
    assert.equal(url, config.url)
    assert.equal(opts.headers.Authorization, 'Bearer example')
    assert.deepEqual(JSON.parse(opts.body).params, { name: 'wechat_get_egress_ip', arguments: {} })
    return Response.json({ result: { structuredContent: { ip: '8.8.8.8', extra: 'private' } } })
  })
  await run()
  assert.equal(status, 200)
  assert.deepEqual(body, { ip: '8.8.8.8' })
  req.headers['sec-fetch-site'] = 'cross-site'
  await run()
  assert.equal(status, 403)
})
