'use strict';

const { test } = require('node:test');
const assert = require('node:assert');
const parse = require('../');

//
// #38 — `origin` should not default to the truthy string "null" for an empty
// or purely relative URL. Opaque origins (a parsed non-special scheme) still
// serialize to "null" to match the platform URL.
//
test('#38: empty input yields empty origin', () => {
  assert.strictEqual(parse('').origin, '');
});

test('#38: relative path without base yields empty origin', () => {
  assert.strictEqual(parse('/just/a/path').origin, '');
});

test('#38: special scheme with host yields tuple origin', () => {
  assert.strictEqual(parse('http://a.com/x').origin, 'http://a.com');
  assert.strictEqual(parse('https://a.com:8080').origin, 'https://a.com:8080');
});

test('#38: non-special scheme with host is opaque "null"', () => {
  assert.strictEqual(parse('foo://bar').origin, 'null');
});

test('#38: file scheme is opaque "null"', () => {
  assert.strictEqual(parse('file:///etc/hosts').origin, 'null');
});

//
// #132 — `keepDefaultPort` option preserves a port even if it is the default
// for the protocol.
//
test('#132: default port stripped without option', () => {
  assert.strictEqual(parse('http://a.com:80').port, '');
  assert.strictEqual(parse('https://a.com:443').port, '');
  assert.strictEqual(parse('http://a.com:80').host, 'a.com');
});

test('#132: default port kept with option', () => {
  const url = parse('http://a.com:80', null, false, { keepDefaultPort: true });
  assert.strictEqual(url.port, '80');
  assert.strictEqual(url.host, 'a.com:80');
});

test('#132: https default port kept with option', () => {
  const url = parse('https://a.com:443', null, false, {
    keepDefaultPort: true
  });
  assert.strictEqual(url.port, '443');
  assert.strictEqual(url.host, 'a.com:443');
});

test('#132: non-default port always kept', () => {
  assert.strictEqual(parse('http://a.com:8080').port, '8080');
  assert.strictEqual(
    parse('http://a.com:8080', null, false, { keepDefaultPort: true }).port,
    '8080'
  );
});

test('#132: option is a non-enumerable property', () => {
  const url = parse('http://a.com', null, false, { keepDefaultPort: true });
  assert.ok(!Object.keys(url).includes('keepDefaultPort'));
  assert.strictEqual(url.keepDefaultPort, true);
});

test('#132: set() respects keepDefaultPort', () => {
  const url = parse('http://a.com:8080', null, false, {
    keepDefaultPort: true
  });
  url.set('port', '80');
  assert.strictEqual(url.port, '80');
  assert.strictEqual(url.host, 'a.com:80');
});

//
// #162 — `searchParams` exposes a URLSearchParams view over the query.
//
test('#162: searchParams is a URLSearchParams', () => {
  assert.ok(parse('http://a.com/?x=1').searchParams instanceof URLSearchParams);
});

test('#162: searchParams reads parsed values', () => {
  const sp = parse('http://a.com/?x=1&y=two&x=2').searchParams;
  assert.strictEqual(sp.get('x'), '1');
  assert.strictEqual(sp.get('y'), 'two');
  assert.deepStrictEqual(sp.getAll('x'), ['1', '2']);
});

test('#162: searchParams empty when no query', () => {
  assert.strictEqual([...parse('http://a.com/').searchParams].length, 0);
});

test('#162: searchParams works when query parsed to object', () => {
  const sp = parse('http://a.com/?x=1&y=2', true).searchParams;
  assert.strictEqual(sp.get('x'), '1');
  assert.strictEqual(sp.get('y'), '2');
});
