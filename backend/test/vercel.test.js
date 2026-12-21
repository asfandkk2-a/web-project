const { test } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const app = require('../server');
const { createVercelHandler } = require('../vercel');

async function withServer(handler, run) {
  const server = http.createServer(handler);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  try {
    await run('http://127.0.0.1:' + server.address().port);
  } finally {
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
  }
}

test('hosted API returns a clear 503 without trying local MongoDB when URI is missing', async () => {
  const handler = createVercelHandler({
    app: () => assert.fail('API should not start'),
    connect: () => assert.fail('No URI must not trigger a connection'),
    initialize: () => assert.fail('No URI must not trigger initialization'),
    isConnected: () => false,
    getUri: () => ''
  });
  await withServer(handler, async url => {
    const response = await fetch(url + '/api/health');
    assert.equal(response.status, 503);
    assert.equal(response.headers.get('cache-control'), 'no-store');
    assert.match((await response.json()).message, /MONGODB_URI/);
  });
});

test('hosted API shares one cold connection and keeps schedule protected', async () => {
  let connected = false;
  let connections = 0;
  let initializations = 0;
  const handler = createVercelHandler({
    app,
    connect: async () => { connections++; await new Promise(r => setTimeout(r, 20)); connected = true; },
    initialize: async () => { initializations++; },
    isConnected: () => connected,
    getUri: () => 'test-uri'
  });
  await withServer(handler, async url => {
    const results = await Promise.all(Array.from({ length: 4 }, () => fetch(url + '/api/sessions')));
    for (const response of results) {
      assert.equal(response.status, 401);
      assert.match((await response.json()).message, /sign in/i);
    }
    assert.equal((await fetch(url + '/api/sessions')).status, 401);
    assert.equal(connections, 1);
    assert.equal(initializations, 1);
  });
});

test('connection failures return sanitized JSON and a new request can retry', async () => {
  let connected = false;
  let attempts = 0;
  const handler = createVercelHandler({
    app: (req, res) => res.end('ok'),
    connect: async () => {
      if (++attempts === 1) throw new Error('private-credential');
      connected = true;
    },
    isConnected: () => connected,
    initialize: async () => {},
    getUri: () => 'test-uri'
  });
  await withServer(handler, async url => {
    const failed = await fetch(url + '/api/health');
    assert.equal(failed.status, 503);
    assert.doesNotMatch(await failed.text(), /private-credential/);
    const success = await fetch(url + '/api/health');
    assert.equal(success.status, 200);
    assert.equal(await success.text(), 'ok');
    assert.equal(attempts, 2);
  });
});
