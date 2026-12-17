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

test('egress panel coexists with native account config only on the WeChat bundle', async () => {
  const { readFile } = await import('node:fs/promises')
  const { runInNewContext } = await import('node:vm')
  const source = await readFile(new URL('./client.js', import.meta.url), 'utf8')
  let entry
  runInNewContext(source, { window: { __ModuleLoader__: { load(value) { entry = value } } } })
  const client = entry.factory(() => ({ createElement: component => component.name }))
  let render
  client.apply({
    effect: fn => fn(),
    slots: {
      inject(name, fn) {
        assert.equal(name, 'plugins.detail.section')
        return fn()
      },
      register(options, fn) {
        assert.equal(options.name, 'plugins.detail.section')
        assert.equal(options.id, 'dsh-wechat-mcp-egress')
        assert.equal(options.key, undefined)
        render = fn
      },
    },
  })
  const panel = (kind, name) => render({ subject: { kind, pkg: { name } } })
  assert.equal(panel('bundle', 'dsh-wechat-mcp'), 'EgressPanel')
  assert.equal(panel('row', 'dsh-wechat-mcp'), null)
  assert.equal(panel('bundle', 'other'), null)
})

test('release versions carry at patch 100 and minor 10', async () => {
  const { nextVersion } = await import('./next-version.mjs')
  assert.equal(nextVersion('0.1.1'), '0.1.2')
  assert.equal(nextVersion('0.1.98'), '0.1.99')
  assert.equal(nextVersion('0.1.99'), '0.2.0')
  assert.equal(nextVersion('12.9.99'), '13.0.0')
  for (const invalid of ['0.1.100', '1.10.0', '0.0.0-stage']) {
    assert.throws(() => nextVersion(invalid))
  }
})
