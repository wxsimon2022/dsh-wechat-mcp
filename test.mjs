import test from 'node:test'
import assert from 'node:assert/strict'
import { apply } from './index.js'

test('registers a public OAuth client and matching plugin account', () => {
  let entry, account, dispose, removed = false
  const context = {
    mcpManager: { register(name, config) { entry = { name, config } } },
    mcpAccounts: { register(value) { account = value; return () => { removed = true } } },
    inject(names, callback) { assert.deepEqual(names, ['mcpAccounts']); callback(this) },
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
