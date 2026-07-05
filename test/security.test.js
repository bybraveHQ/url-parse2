'use strict';

const { test } = require('node:test');
const assert = require('node:assert');
const parse = require('../');

//
// #241 — Unicode "confusable" full stop characters in the hostname must be
// normalized to an ASCII dot so `hostname` matches the platform `URL` and
// cannot be used to smuggle a different host past an allowlist (SSRF), see
// advisory GHSA-9pv6-g64m-xhrq.
//
const confusables = [
  ['U+3002 ideographic full stop', '。'],
  ['U+FF0E fullwidth full stop', '．'],
  ['U+FF61 halfwidth ideographic full stop', '｡']
];

test('#241: normalizes confusable dots in hostname to ASCII dot', () => {
  for (const [name, ch] of confusables) {
    const url = parse('http://evil' + ch + 'com/');
    assert.strictEqual(url.hostname, 'evil.com', name);
  }
});

test('#241: matches the platform URL hostname', () => {
  for (const [, ch] of confusables) {
    const input = 'http://a' + ch + 'b' + ch + 'com/';
    assert.strictEqual(parse(input).hostname, new URL(input).hostname);
  }
});

test('#241: host keeps the port after normalization', () => {
  const url = parse('http://evil。com:8080/path');
  assert.strictEqual(url.hostname, 'evil.com');
  assert.strictEqual(url.host, 'evil.com:8080');
});

test('#241: allowlist bypass is closed', () => {
  //
  // A validator that trusts a hostname suffix must see the real host.
  //
  const url = parse('http://trusted.com。evil.com/');
  assert.strictEqual(url.hostname, 'trusted.com.evil.com');
  assert.ok(!/^trusted\.com$/.test(url.hostname));
});

test('#241: mixed confusables in a single host', () => {
  const url = parse('http://a。b．c｡d/');
  assert.strictEqual(url.hostname, 'a.b.c.d');
});

test('#241: normalization survives href round-trip', () => {
  const url = parse('http://evil。com/x');
  assert.ok(url.href.includes('evil.com'));
  assert.ok(!url.href.includes('。'));
});

//
// #239 — parsing must never pollute Object.prototype through a crafted
// location object.
//
test('#239: __proto__ in location object does not pollute', () => {
  const malicious = JSON.parse('{"__proto__":{"polluted":"yes"}}');
  parse('/path', malicious);
  assert.strictEqual({}.polluted, undefined);
});

test('#239: constructor/prototype keys are ignored', () => {
  const malicious = JSON.parse(
    '{"constructor":{"x":1},"prototype":{"y":2}}'
  );
  const url = parse('/path', malicious);
  assert.strictEqual(url.x, undefined);
  assert.strictEqual(url.y, undefined);
});
