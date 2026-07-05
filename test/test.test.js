'use strict';

const { test } = require('node:test');
const assert = require('node:assert');
const parse = require('../');
const qs = require('querystringify');

test('exposes parse as a function', () => {
  assert.strictEqual(typeof parse, 'function');
});

test('exposes the querystring module', () => {
  assert.strictEqual(parse.qs, qs);
});

test('exposes the location function', () => {
  assert.strictEqual(typeof parse.location, 'function');
});

test('exposes the extractProtocol function', () => {
  assert.strictEqual(typeof parse.extractProtocol, 'function');
});

test('defaults to empty address to return valid URL instance', () => {
  const url = parse();

  assert.strictEqual(typeof url, 'object');
  assert.ok(url);
  assert.strictEqual(typeof url.pathname, 'string');
  assert.strictEqual(typeof url.host, 'string');
  assert.strictEqual(typeof url.hostname, 'string');
});

test('works when the global variable is not defined', () => {
  const globalVar = global;
  global = undefined;
  const url = parse('http://google.com/?foo=bar', true);

  assert.strictEqual(typeof url, 'object');
  assert.ok(url);
  assert.strictEqual(typeof url.pathname, 'string');
  assert.strictEqual(typeof url.host, 'string');
  assert.strictEqual(typeof url.hostname, 'string');

  global = globalVar;
});

test('trimLeft: is a function', () => {
  assert.strictEqual(typeof parse.trimLeft, 'function');
});

test('trimLeft: removes control characters on the left', () => {
  let i = 0;
  let prefix = '';

  for (; i < 33; i++) {
    prefix = String.fromCharCode(i);
    assert.strictEqual(parse.trimLeft(prefix + prefix + 'lol'), 'lol');
  }
});

test('trimLeft: calls toString on a given value', () => {
  const fake = {
    toString: function () {
      return 'wat';
    }
  };

  assert.strictEqual(parse.trimLeft(fake), 'wat');
});

test('extractProtocol: extracts the protocol data', () => {
  assert.deepStrictEqual(parse.extractProtocol('http://example.com'), {
    slashes: true,
    protocol: 'http:',
    rest: 'example.com',
    slashesCount: 2
  });
});

test('extractProtocol: extracts the protocol data for nothing', () => {
  assert.deepStrictEqual(parse.extractProtocol(''), {
    slashes: false,
    protocol: '',
    rest: '',
    slashesCount: 0
  });
});

test('extractProtocol: correctly resolves paths', () => {
  assert.deepStrictEqual(parse.extractProtocol('/foo'), {
    slashes: false,
    protocol: '',
    rest: '/foo',
    slashesCount: 1
  });

  assert.deepStrictEqual(parse.extractProtocol('//foo/bar'), {
    slashes: true,
    protocol: '',
    rest: '//foo/bar',
    slashesCount: 2
  });
});

test('extractProtocol: does not truncate the input string', () => {
  const input = 'foo\x0bbar\x0cbaz\u2028qux\u2029';

  assert.deepStrictEqual(parse.extractProtocol(input), {
    slashes: false,
    protocol: '',
    rest: input,
    slashesCount: 0
  });
});

test('extractProtocol: trimsLeft', () => {
  assert.deepStrictEqual(parse.extractProtocol('\x0b\x0c javascript://foo'), {
    slashes: true,
    protocol: 'javascript:',
    rest: 'foo',
    slashesCount: 2
  });
});

test('extractProtocol: removes CR, HT, and LF', () => {
  assert.deepStrictEqual(parse.extractProtocol('jav\n\rasc\nript\r:/\t/fo\no'), {
    slashes: true,
    protocol: 'javascript:',
    rest: 'foo',
    slashesCount: 2
  });
});

test('parses the query string into an object', () => {
  let url = 'http://google.com/?foo=bar';
  let data = parse(url, true);

  assert.strictEqual(typeof data.query, 'object');
  assert.strictEqual(data.query.foo, 'bar');

  url = 'http://google.com/';
  data = parse(url, true);

  assert.strictEqual(typeof data.query, 'object');
  assert.deepStrictEqual(data.query, {});
});

test('does not add question mark to href if query string is empty', () => {
  const url = 'http://google.com/';
  const data = parse(url, true);

  assert.strictEqual(data.href, url);
});

test('allows a custom function as parser', () => {
  const url = 'http://google.com/?foo=bar';
  const data = parse(url, function () { return '1337'; });

  assert.strictEqual(data.query, '1337');
});

test('allows a custom stringify function', () => {
  const url = 'http://google.com/?foo=bar';
  const data = parse(url, true);

  const str = data.toString(function () { return 'lolcakes'; });
  assert.strictEqual(str, 'http://google.com/?lolcakes');
});

test('allows a custom location object', () => {
  const url = '/foo?foo=bar';
  const data = parse(url, parse('http://google.com'));

  assert.strictEqual(data.href, 'http://google.com/foo?foo=bar');
});

test('is blob: location aware', () => {
  const blob = {
    'href': 'blob:https%3A//gist.github.com/3f272586-6dac-4e29-92d0-f674f2dde618',
    'pathname': 'https%3A//gist.github.com/3f272586-6dac-4e29-92d0-f674f2dde618',
    'origin': 'https://gist.github.com',
    'protocol': 'blob:',
    'hostname': '',
    'search': '',
    'hash': '',
    'host': '',
    'port': ''
  };

  const url = '/unshiftio/url-parse';
  const data = parse(url, blob);

  assert.strictEqual(data.href, 'https://gist.github.com/unshiftio/url-parse');
});

test('can parse complex urls multiple times without errors', () => {
  const url = 'https://www.mozilla.org/en-US/firefox/34.0/whatsnew/?oldversion=33.1';

  for (let i = 0; i < 100; i++) {
    parse(url);
  }
});

test('converts hostname to lowercase', () => {
  const url = 'HTTP://fOo.eXaMPle.com';

  assert.strictEqual(parse(url).hostname, 'foo.example.com');
});

test('does not lowercase the path', () => {
  const url = 'HTTP://X.COM/Y/Z';

  assert.strictEqual(parse(url).pathname, '/Y/Z');
});

test('removes default port numbers', () => {
  const url = 'http://example.com:80';
  const parsed = parse(url);

  assert.strictEqual(parsed.port, '');
  assert.strictEqual(parsed.pathname, '/');
  assert.strictEqual(parsed.host, 'example.com');
  assert.strictEqual(parsed.hostname, 'example.com');
  assert.strictEqual(parsed.href, 'http://example.com/');
});

test('understands an / as pathname', () => {
  const url = 'http://example.com:80/';
  const parsed = parse(url);

  assert.strictEqual(parsed.port, '');
  assert.strictEqual(parsed.username, '');
  assert.strictEqual(parsed.password, '');
  assert.strictEqual(parsed.pathname, '/');
  assert.strictEqual(parsed.host, 'example.com');
  assert.strictEqual(parsed.hostname, 'example.com');
  assert.strictEqual(parsed.href, 'http://example.com/');
});

test('correctly parses pathnames for relative paths', () => {
  let url = '/dataApi/PROD/ws';
  let parsed = parse(url, 'http://localhost:3000/PROD/trends');

  assert.strictEqual(parsed.pathname, '/dataApi/PROD/ws');

  url = '/sections/?project=default';
  parsed = parse(url, 'http://example.com/foo/bar');

  assert.strictEqual(parsed.pathname, '/sections/');
  assert.strictEqual(parsed.hostname, 'example.com');
  assert.strictEqual(parsed.href, 'http://example.com/sections/?project=default');
});

test('does not care about spaces', () => {
  const url = 'http://x.com/path?that\'s#all, folks';
  const parsed = parse(url);

  assert.strictEqual(parsed.port, '');
  assert.strictEqual(parsed.username, '');
  assert.strictEqual(parsed.password, '');
  assert.strictEqual(parsed.pathname, '/path');
  assert.strictEqual(parsed.hash, '#all, folks');
  assert.strictEqual(parsed.query, '?that\'s');
  assert.strictEqual(parsed.host, 'x.com');
  assert.strictEqual(parsed.hostname, 'x.com');
});

test('accepts + in the url', () => {
  const url = 'http://x.y.com+a/b/c';
  const parsed = parse(url);

  assert.strictEqual(parsed.protocol, 'http:');
  assert.strictEqual(parsed.host, 'x.y.com+a');
  assert.strictEqual(parsed.hostname, 'x.y.com+a');
  assert.strictEqual(parsed.pathname, '/b/c');
});

test('ignores \\ in pathnames', () => {
  const url = 'http://google.com:80\\@yahoo.com/#what\\is going on';
  let parsed = parse(url);

  assert.strictEqual(parsed.port, '');
  assert.strictEqual(parsed.username, '');
  assert.strictEqual(parsed.password, '');
  assert.strictEqual(parsed.hostname, 'google.com');
  assert.strictEqual(parsed.hash, '#what\\is going on');

  parsed = parse('http://yolo.com\\what-is-up.com');
  assert.strictEqual(parsed.pathname, '/what-is-up.com');
});

test('correctly ignores multiple slashes //', () => {
  let url = '////what-is-up.com';
  let parsed = parse(url, parse('http://google.com'));

  assert.strictEqual(parsed.host, 'what-is-up.com');
  assert.strictEqual(parsed.href, 'http://what-is-up.com/');

  url = '\\\\\\\\what-is-up.com';
  parsed = parse(url, parse('http://google.com'));

  assert.strictEqual(parsed.host, 'what-is-up.com');
  assert.strictEqual(parsed.href, 'http://what-is-up.com/');
});

test('ignores slashes after the protocol for special URLs', () => {
  let url = 'https:\\/github.com/foo/bar';
  let parsed = parse(url);

  assert.strictEqual(parsed.host, 'github.com');
  assert.strictEqual(parsed.hostname, 'github.com');
  assert.strictEqual(parsed.pathname, '/foo/bar');
  assert.strictEqual(parsed.slashes, true);
  assert.strictEqual(parsed.href, 'https://github.com/foo/bar');

  url = 'https:/\\/\\/\\github.com/foo/bar';
  parsed = parse(url);
  assert.strictEqual(parsed.host, 'github.com');
  assert.strictEqual(parsed.hostname, 'github.com');
  assert.strictEqual(parsed.pathname, '/foo/bar');
  assert.strictEqual(parsed.slashes, true);
  assert.strictEqual(parsed.href, 'https://github.com/foo/bar');

  url = 'https:/github.com/foo/bar';
  parsed = parse(url);
  assert.strictEqual(parsed.host, 'github.com');
  assert.strictEqual(parsed.pathname, '/foo/bar');
  assert.strictEqual(parsed.slashes, true);
  assert.strictEqual(parsed.href, 'https://github.com/foo/bar');

  url = 'https:\\github.com/foo/bar';
  parsed = parse(url);
  assert.strictEqual(parsed.host, 'github.com');
  assert.strictEqual(parsed.pathname, '/foo/bar');
  assert.strictEqual(parsed.slashes, true);
  assert.strictEqual(parsed.href, 'https://github.com/foo/bar');

  url = 'https:github.com/foo/bar';
  parsed = parse(url);
  assert.strictEqual(parsed.host, 'github.com');
  assert.strictEqual(parsed.pathname, '/foo/bar');
  assert.strictEqual(parsed.slashes, true);
  assert.strictEqual(parsed.href, 'https://github.com/foo/bar');

  url = 'https:github.com/foo/bar';
  parsed = parse(url);
  assert.strictEqual(parsed.host, 'github.com');
  assert.strictEqual(parsed.pathname, '/foo/bar');
  assert.strictEqual(parsed.slashes, true);
  assert.strictEqual(parsed.href, 'https://github.com/foo/bar');
});

test('handles slashes after the protocol for non special URLs', () => {
  let url = 'foo:example.com';
  let parsed = parse(url);

  assert.strictEqual(parsed.hostname, '');
  assert.strictEqual(parsed.pathname, 'example.com');
  assert.strictEqual(parsed.href, 'foo:example.com');
  assert.strictEqual(parsed.slashes, false);

  url = 'foo:/example.com';
  parsed = parse(url);
  assert.strictEqual(parsed.hostname, '');
  assert.strictEqual(parsed.pathname, '/example.com');
  assert.strictEqual(parsed.href, 'foo:/example.com');
  assert.strictEqual(parsed.slashes, false);

  url = 'foo:\\example.com';
  parsed = parse(url);
  assert.strictEqual(parsed.hostname, '');
  assert.strictEqual(parsed.pathname, '\\example.com');
  assert.strictEqual(parsed.href, 'foo:\\example.com');
  assert.strictEqual(parsed.slashes, false);

  url = 'foo://example.com';
  parsed = parse(url);
  assert.strictEqual(parsed.hostname, 'example.com');
  assert.strictEqual(parsed.pathname, '');
  assert.strictEqual(parsed.href, 'foo://example.com');
  assert.strictEqual(parsed.slashes, true);

  url = 'foo:\\\\example.com';
  parsed = parse(url);
  assert.strictEqual(parsed.hostname, '');
  assert.strictEqual(parsed.pathname, '\\\\example.com');
  assert.strictEqual(parsed.href, 'foo:\\\\example.com');
  assert.strictEqual(parsed.slashes, false);

  url = 'foo:///example.com';
  parsed = parse(url);
  assert.strictEqual(parsed.hostname, '');
  assert.strictEqual(parsed.pathname, '/example.com');
  assert.strictEqual(parsed.href, 'foo:///example.com');
  assert.strictEqual(parsed.slashes, true);

  url = 'foo:\\\\\\example.com';
  parsed = parse(url);
  assert.strictEqual(parsed.hostname, '');
  assert.strictEqual(parsed.pathname, '\\\\\\example.com');
  assert.strictEqual(parsed.href, 'foo:\\\\\\example.com');
  assert.strictEqual(parsed.slashes, false);

  url = '\\\\example.com/foo/bar';
  parsed = parse(url, 'foo://bar.com');
  assert.strictEqual(parsed.hostname, 'bar.com');
  assert.strictEqual(parsed.pathname, '/\\\\example.com/foo/bar');
  assert.strictEqual(parsed.href, 'foo://bar.com/\\\\example.com/foo/bar');
  assert.strictEqual(parsed.slashes, true);
});

test('does not readd slashes to href if there is no protocol', () => {
  const parsed = parse('//example.com', {});

  assert.strictEqual(parsed.pathname, '//example.com');
  assert.strictEqual(parsed.href, '//example.com');
});

test('removes CR, HT, and LF', () => {
  let parsed = parse(
    'ht\ntp://a\rb:\tcd@exam\rple.com:80\t80/pat\thname?fo\no=b\rar#ba\tz'
  );

  assert.strictEqual(parsed.protocol, 'http:');
  assert.strictEqual(parsed.username, 'ab');
  assert.strictEqual(parsed.password, 'cd');
  assert.strictEqual(parsed.host, 'example.com:8080');
  assert.strictEqual(parsed.hostname, 'example.com');
  assert.strictEqual(parsed.port, '8080');
  assert.strictEqual(parsed.pathname, '/pathname');
  assert.strictEqual(parsed.query, '?foo=bar');
  assert.strictEqual(parsed.hash, '#baz');
  assert.strictEqual(parsed.href,
    'http://ab:cd@example.com:8080/pathname?foo=bar#baz'
  );

  parsed = parse('s\nip:al\rice@atl\tanta.com');

  assert.strictEqual(parsed.protocol, 'sip:');
  assert.strictEqual(parsed.pathname, 'alice@atlanta.com');
  assert.strictEqual(parsed.href, 'sip:alice@atlanta.com');
});

test('removes trailing control characters', () => {
  const parsed = parse('http://example.com/a\t\n\f\b\r ');

  assert.strictEqual(parsed.protocol, 'http:');
  assert.strictEqual(parsed.host, 'example.com');
  assert.strictEqual(parsed.pathname, '/a');
  assert.strictEqual(parsed.href, 'http://example.com/a');
});

test('handles the case where the port is specified but empty', () => {
  let parsed = parse('http://example.com:');

  assert.strictEqual(parsed.protocol, 'http:');
  assert.strictEqual(parsed.port, '');
  assert.strictEqual(parsed.host, 'example.com');
  assert.strictEqual(parsed.hostname, 'example.com');
  assert.strictEqual(parsed.pathname, '/');
  assert.strictEqual(parsed.origin, 'http://example.com');
  assert.strictEqual(parsed.href, 'http://example.com/');

  parsed = parse('http://example.com::');

  assert.strictEqual(parsed.protocol, 'http:');
  assert.strictEqual(parsed.port, '');
  assert.strictEqual(parsed.host, 'example.com:');
  assert.strictEqual(parsed.hostname, 'example.com:');
  assert.strictEqual(parsed.pathname, '/');
  assert.strictEqual(parsed.origin, 'http://example.com:');
  assert.strictEqual(parsed.href, 'http://example.com::/');

  parsed = parse('http://example.com:8080:');

  assert.strictEqual(parsed.protocol, 'http:');
  assert.strictEqual(parsed.port, '');
  assert.strictEqual(parsed.host, 'example.com:8080');
  assert.strictEqual(parsed.hostname, 'example.com:8080');
  assert.strictEqual(parsed.pathname, '/');
  assert.strictEqual(parsed.origin, 'http://example.com:8080');
  assert.strictEqual(parsed.href, 'http://example.com:8080:/');

  parsed = parse('http://example.com:8000:8080');

  assert.strictEqual(parsed.protocol, 'http:');
  assert.strictEqual(parsed.port, '8080');
  assert.strictEqual(parsed.host, 'example.com:8000:8080');
  assert.strictEqual(parsed.hostname, 'example.com:8000');
  assert.strictEqual(parsed.pathname, '/');
  assert.strictEqual(parsed.origin, 'http://example.com:8000:8080');
  assert.strictEqual(parsed.href, 'http://example.com:8000:8080/');
});

test('origin: generates an origin property', () => {
  const url = 'http://google.com:80/pathname';
  const parsed = parse(url);

  assert.strictEqual(parsed.origin, 'http://google.com');
});

test('origin: is lowercased', () => {
  const url = 'HTTP://gOogle.cOm:80/pathname';
  const parsed = parse(url);

  assert.strictEqual(parsed.origin, 'http://google.com');
});

test('origin: sets null if no hostname is specified', () => {
  const url = 'http://';
  const parsed = parse(url, {});

  assert.strictEqual(parsed.origin, 'null');
});

test('origin: is null for non special URLs', () => {
  const o = parse('foo://example.com/pathname');
  assert.strictEqual(o.hostname, 'example.com');
  assert.strictEqual(o.pathname, '/pathname');
  assert.strictEqual(o.origin, 'null');
});

test('origin: removes default ports for http', () => {
  let o = parse('http://google.com:80/pathname');
  assert.strictEqual(o.origin, 'http://google.com');

  o = parse('http://google.com:80');
  assert.strictEqual(o.origin, 'http://google.com');

  o = parse('http://google.com');
  assert.strictEqual(o.origin, 'http://google.com');

  o = parse('https://google.com:443/pathname');
  assert.strictEqual(o.origin, 'https://google.com');

  o = parse('http://google.com:443/pathname');
  assert.strictEqual(o.origin, 'http://google.com:443');

  o = parse('https://google.com:80/pathname');
  assert.strictEqual(o.origin, 'https://google.com:80');
});

test('origin: handles file:// based urls as null', () => {
  const o = parse('file://google.com/pathname');
  assert.strictEqual(o.origin, 'null');
});

test('origin: removes default ports for ws', () => {
  let o = parse('ws://google.com:80/pathname');
  assert.strictEqual(o.origin, 'ws://google.com');

  o = parse('wss://google.com:443/pathname');
  assert.strictEqual(o.origin, 'wss://google.com');

  o = parse('ws://google.com:443/pathname');
  assert.strictEqual(o.origin, 'ws://google.com:443');

  o = parse('wss://google.com:80/pathname');
  assert.strictEqual(o.origin, 'wss://google.com:80');
});

test('origin: maintains the port number for non-default port numbers', () => {
  const parsed = parse('http://google.com:8080/pathname');

  assert.strictEqual(parsed.host, 'google.com:8080');
  assert.strictEqual(parsed.href, 'http://google.com:8080/pathname');
});

test('protocol: extracts the right protocol from a url', () => {
  const testData = [
    {
      href: 'http://example.com/',
      protocol: 'http:',
      pathname: '/',
      slashes: true
    },
    {
      href: 'ws://example.com/',
      protocol: 'ws:',
      pathname: '/',
      slashes: true
    },
    {
      href: 'wss://example.com/',
      protocol: 'wss:',
      pathname: '/',
      slashes: true
    },
    {
      href: 'mailto:test@example.com',
      pathname: 'test@example.com',
      protocol: 'mailto:',
      slashes: false
    },
    {
      href: 'data:text/html,%3Ch1%3EHello%2C%20World!%3C%2Fh1%3E',
      pathname: 'text/html,%3Ch1%3EHello%2C%20World!%3C%2Fh1%3E',
      protocol: 'data:',
      slashes: false
    },
    {
      href: 'sip:alice@atlanta.com',
      pathname: 'alice@atlanta.com',
      protocol: 'sip:',
      slashes: false
    }
  ];

  let data, item;
  for (let i = 0, len = testData.length; i < len; ++i) {
    item = testData[i];
    data = parse(item.href);

    assert.strictEqual(data.protocol, item.protocol);
    assert.strictEqual(data.pathname, item.pathname);
    assert.strictEqual(data.slashes, item.slashes);
    assert.strictEqual(data.href, item.href);
  }
});

test('protocol: converts protocol to lowercase', () => {
  const url = 'HTTP://example.com';

  assert.strictEqual(parse(url).protocol, 'http:');
});

test('protocol: correctly adds ":" to protocol in final url string', () => {
  let data = parse('google.com/foo', {});
  data.set('protocol', 'https');
  data.set('hostname', 'google.com');
  data.set('pathname', '/foo');
  assert.strictEqual(data.href, 'https://google.com/foo');

  data = parse('https://google.com/foo');
  data.protocol = 'http';
  assert.strictEqual(data.toString(), 'http://google.com/foo');

  data = parse('http://google.com/foo');
  data.set('protocol', 'https:');
  assert.strictEqual(data.href, 'https://google.com/foo');
});

test('protocol: handles the file: protocol', () => {
  const slashesArr = ['', '/', '//', '///'];
  let data;
  let url;

  for (let i = 0; i < slashesArr.length; i++) {
    data = parse('file:' + slashesArr[i]);
    assert.strictEqual(data.protocol, 'file:');
    assert.strictEqual(data.pathname, '/');
    assert.strictEqual(data.href, 'file:///');
  }

  url = 'file:////';
  data = parse(url);
  assert.strictEqual(data.protocol, 'file:');
  assert.strictEqual(data.pathname, '//');
  assert.strictEqual(data.href, url);

  url = 'file://///';
  data = parse(url);
  assert.strictEqual(data.protocol, 'file:');
  assert.strictEqual(data.pathname, '///');
  assert.strictEqual(data.href, url);

  url = 'file:///Users/foo/BAR/baz.pdf';
  data = parse(url);
  assert.strictEqual(data.protocol, 'file:');
  assert.strictEqual(data.pathname, '/Users/foo/BAR/baz.pdf');
  assert.strictEqual(data.href, url);

  url = 'file:///foo/bar?baz=qux#hash';
  data = parse(url);
  assert.strictEqual(data.protocol, 'file:');
  assert.strictEqual(data.hash, '#hash');
  assert.strictEqual(data.query, '?baz=qux');
  assert.strictEqual(data.pathname, '/foo/bar');
  assert.strictEqual(data.href, url);

  data = parse('file://c:\\foo\\bar\\');
  assert.strictEqual(data.protocol, 'file:');
  assert.strictEqual(data.pathname, '/c:/foo/bar/');
  assert.strictEqual(data.href, 'file:///c:/foo/bar/');

  data = parse('file://host/file');
  assert.strictEqual(data.protocol, 'file:');
  assert.strictEqual(data.host, 'host');
  assert.strictEqual(data.hostname, 'host');
  assert.strictEqual(data.pathname, '/file');
  assert.strictEqual(data.href, 'file://host/file');

  data = parse('foo/bar', 'file:///baz');
  assert.strictEqual(data.protocol, 'file:');
  assert.strictEqual(data.pathname, '/foo/bar');
  assert.strictEqual(data.href, 'file:///foo/bar');

  data = parse('foo/bar', 'file:///baz/');
  assert.strictEqual(data.protocol, 'file:');
  assert.strictEqual(data.pathname, '/baz/foo/bar');
  assert.strictEqual(data.href, 'file:///baz/foo/bar');
});

test('ip: parses ipv6', () => {
  const url = 'http://[1080:0:0:0:8:800:200C:417A]:61616/foo/bar?q=z';
  const parsed = parse(url);

  assert.strictEqual(parsed.port, '61616');
  assert.strictEqual(parsed.query, '?q=z');
  assert.strictEqual(parsed.protocol, 'http:');
  assert.strictEqual(parsed.hostname, '[1080:0:0:0:8:800:200c:417a]');
  assert.strictEqual(parsed.pathname, '/foo/bar');
  assert.strictEqual(parsed.href, 'http://[1080:0:0:0:8:800:200c:417a]:61616/foo/bar?q=z');
});

test('ip: parses ipv6 with auth', () => {
  const url = 'http://user:password@[3ffe:2a00:100:7031::1]:8080/';
  const parsed = parse(url);

  assert.strictEqual(parsed.username, 'user');
  assert.strictEqual(parsed.password, 'password');
  assert.strictEqual(parsed.host, '[3ffe:2a00:100:7031::1]:8080');
  assert.strictEqual(parsed.hostname, '[3ffe:2a00:100:7031::1]');
  assert.strictEqual(parsed.pathname, '/');
  assert.strictEqual(parsed.href, url);
});

test('ip: parses ipv4', () => {
  const url = 'http://222.148.142.13:61616/foo/bar?q=z';
  const parsed = parse(url);

  assert.strictEqual(parsed.port, '61616');
  assert.strictEqual(parsed.query, '?q=z');
  assert.strictEqual(parsed.protocol, 'http:');
  assert.strictEqual(parsed.hostname, '222.148.142.13');
  assert.strictEqual(parsed.pathname, '/foo/bar');
  assert.strictEqual(parsed.href, url);
});

test('auth: does not lowercase the USER:PASS', () => {
  const url = 'HTTP://USER:PASS@EXAMPLE.COM';
  const parsed = parse(url);

  assert.strictEqual(parsed.username, 'USER');
  assert.strictEqual(parsed.password, 'PASS');
  assert.strictEqual(parsed.protocol, 'http:');
  assert.strictEqual(parsed.host, 'example.com');
  assert.strictEqual(parsed.hostname, 'example.com');
});

test('auth: accepts @ in pathnames', () => {
  const url = 'http://mt0.google.com/vt/lyrs=m@114&hl=en&src=api&x=2&y=2&z=3&s=';
  const parsed = parse(url);

  assert.strictEqual(parsed.pathname, '/vt/lyrs=m@114&hl=en&src=api&x=2&y=2&z=3&s=');
  assert.strictEqual(parsed.username, '');
  assert.strictEqual(parsed.password, '');
});

test('auth: does not require passwords for auth', () => {
  const url = 'http://user@www.example.com/';
  const parsed = parse(url);

  assert.strictEqual(parsed.password, '');
  assert.strictEqual(parsed.pathname, '/');
  assert.strictEqual(parsed.username, 'user');
  assert.strictEqual(parsed.protocol, 'http:');
  assert.strictEqual(parsed.hostname, 'www.example.com');
  assert.strictEqual(parsed.href, url);
});

test('auth: handles @ in username', () => {
  let url = 'http://user@@www.example.com/';
  let parsed = parse(url);

  assert.strictEqual(parsed.protocol, 'http:');
  assert.strictEqual(parsed.auth, 'user%40');
  assert.strictEqual(parsed.username, 'user%40');
  assert.strictEqual(parsed.password, '');
  assert.strictEqual(parsed.hostname, 'www.example.com');
  assert.strictEqual(parsed.pathname, '/');
  assert.strictEqual(parsed.href, 'http://user%40@www.example.com/');

  url = 'http://user%40@www.example.com/';
  parsed = parse(url);

  assert.strictEqual(parsed.protocol, 'http:');
  assert.strictEqual(parsed.auth, 'user%40');
  assert.strictEqual(parsed.username, 'user%40');
  assert.strictEqual(parsed.password, '');
  assert.strictEqual(parsed.hostname, 'www.example.com');
  assert.strictEqual(parsed.pathname, '/');
  assert.strictEqual(parsed.href, 'http://user%40@www.example.com/');
});

test('auth: handles @ in password', () => {
  let url = 'http://user@:pas:s@@www.example.com/';
  let parsed = parse(url);

  assert.strictEqual(parsed.protocol, 'http:');
  assert.strictEqual(parsed.auth, 'user%40:pas%3As%40');
  assert.strictEqual(parsed.username, 'user%40');
  assert.strictEqual(parsed.password, 'pas%3As%40');
  assert.strictEqual(parsed.hostname, 'www.example.com');
  assert.strictEqual(parsed.pathname, '/');
  assert.strictEqual(parsed.href, 'http://user%40:pas%3As%40@www.example.com/');

  url = 'http://user%40:pas%3As%40@www.example.com/';
  parsed = parse(url);

  assert.strictEqual(parsed.protocol, 'http:');
  assert.strictEqual(parsed.auth, 'user%40:pas%3As%40');
  assert.strictEqual(parsed.username, 'user%40');
  assert.strictEqual(parsed.password, 'pas%3As%40');
  assert.strictEqual(parsed.hostname, 'www.example.com');
  assert.strictEqual(parsed.pathname, '/');
  assert.strictEqual(parsed.href, 'http://user%40:pas%3As%40@www.example.com/');
});

test('auth: adds @ to href if auth and host are empty', () => {
  let parsed, i = 0;
  let urls = [
    'http:@/127.0.0.1',
    'http::@/127.0.0.1',
    'http:/@/127.0.0.1',
    'http:/:@/127.0.0.1',
    'http://@/127.0.0.1',
    'http://:@/127.0.0.1',
    'http:///@/127.0.0.1',
    'http:///:@/127.0.0.1'
  ];

  for (; i < urls.length; i++) {
    parsed = parse(urls[i]);

    assert.strictEqual(parsed.protocol, 'http:');
    assert.strictEqual(parsed.auth, '');
    assert.strictEqual(parsed.username, '');
    assert.strictEqual(parsed.password, '');
    assert.strictEqual(parsed.host, '');
    assert.strictEqual(parsed.hostname, '');
    assert.strictEqual(parsed.pathname, '/127.0.0.1');
    assert.strictEqual(parsed.origin, 'null');
    assert.strictEqual(parsed.href, 'http://@/127.0.0.1');
    assert.strictEqual(parsed.toString(), 'http://@/127.0.0.1');
  }

  urls = [
    'http:@/',
    'http:@',
    'http::@/',
    'http::@',
    'http:/@/',
    'http:/@',
    'http:/:@/',
    'http:/:@',
    'http://@/',
    'http://@',
    'http://:@/',
    'http://:@'
  ];

  for (i = 0; i < urls.length; i++) {
    parsed = parse(urls[i]);

    assert.strictEqual(parsed.protocol, 'http:');
    assert.strictEqual(parsed.auth, '');
    assert.strictEqual(parsed.username, '');
    assert.strictEqual(parsed.password, '');
    assert.strictEqual(parsed.host, '');
    assert.strictEqual(parsed.hostname, '');
    assert.strictEqual(parsed.pathname, '/');
    assert.strictEqual(parsed.origin, 'null');
    assert.strictEqual(parsed.href, 'http:///');
    assert.strictEqual(parsed.toString(), 'http:///');
  }
});

test('accepts multiple ???', () => {
  const url = 'http://mt0.google.com/vt/lyrs=m@114???&hl=en&src=api&x=2&y=2&z=3&s=';
  assert.strictEqual(parse(url).query, '???&hl=en&src=api&x=2&y=2&z=3&s=');
});

test('accepts a string as source argument', () => {
  const data = parse('/foo', 'http://sub.example.com/bar?foo=bar#hash');

  assert.strictEqual(data.port, '');
  assert.strictEqual(data.host, 'sub.example.com');
  assert.strictEqual(data.href, 'http://sub.example.com/foo');
});

test('inheritance: does not inherit port numbers for non relative urls', () => {
  const data = parse('http://localhost', parse('http://sub.example.com:808/'));

  assert.strictEqual(data.port, '');
  assert.strictEqual(data.host, 'localhost');
  assert.strictEqual(data.href, 'http://localhost/');
});

test('inheritance: inherits port numbers for relative urls', () => {
  const data = parse('/foo', parse('http://sub.example.com:808/'));

  assert.strictEqual(data.port, '808');
  assert.strictEqual(data.hostname, 'sub.example.com');
  assert.strictEqual(data.host, 'sub.example.com:808');
  assert.strictEqual(data.href, 'http://sub.example.com:808/foo');
});

test('inheritance: inherits slashes for relative urls', () => {
  let data = parse('/foo', {
    hash: '',
    host: 'example.com',
    hostname: 'example.com',
    href: 'http://example.com/',
    origin: 'http://example.com',
    password: '',
    pathname: '/',
    port: '',
    protocol: 'http:',
    search: ''
  });

  assert.strictEqual(data.slashes, true);
  assert.strictEqual(data.href, 'http://example.com/foo');

  data = parse('/foo', {
    auth: null,
    hash: null,
    host: 'example.com',
    hostname: 'example.com',
    href: 'http://example.com/',
    path: '/',
    pathname: '/',
    port: null,
    protocol: 'http:',
    query: null,
    search: null,
    slashes: true
  });

  assert.strictEqual(data.slashes, true);
  assert.strictEqual(data.href, 'http://example.com/foo');
});

test('inheritance: inherits protocol for relative protocols', () => {
  const lolcation = parse('http://sub.example.com:808/');
  const data = parse('//foo.com/foo', lolcation);

  assert.strictEqual(data.port, '');
  assert.strictEqual(data.host, 'foo.com');
  assert.strictEqual(data.protocol, 'http:');
  assert.strictEqual(data.href, 'http://foo.com/foo');
});

test('inheritance: does not inherit pathname for non relative urls', () => {
  const data = parse('http://localhost', parse('http://foo:bar@sub.example.com/bar?foo=bar#hash'));

  assert.strictEqual(data.port, '');
  assert.strictEqual(data.host, 'localhost');
  assert.strictEqual(data.href, 'http://localhost/');
});

test('inheritance: resolves pathname for relative urls', () => {
  let data, i = 0;
  const tests = [
    ['', 'http://foo.com', '/'],
    ['', 'http://foo.com/', '/'],
    ['', 'http://foo.com/a', '/a'],
    ['a', 'http://foo.com', '/a'],
    ['a/', 'http://foo.com', '/a/'],
    ['b/c', 'http://foo.com/a', '/b/c'],
    ['b/c', 'http://foo.com/a/', '/a/b/c'],
    ['.', 'http://foo.com', '/'],
    ['./', 'http://foo.com', '/'],
    ['./.', 'http://foo.com', '/'],
    ['.', 'http://foo.com/a', '/'],
    ['.', 'http://foo.com/a/', '/a/'],
    ['./', 'http://foo.com/a/', '/a/'],
    ['./.', 'http://foo.com/a/', '/a/'],
    ['./b', 'http://foo.com/a/', '/a/b'],
    ['..', 'http://foo.com', '/'],
    ['../', 'http://foo.com', '/'],
    ['../..', 'http://foo.com', '/'],
    ['..', 'http://foo.com/a/b', '/'],
    ['..', 'http://foo.com/a/b/', '/a/'],
    ['../..', 'http://foo.com/a/b', '/'],
    ['../..', 'http://foo.com/a/b/', '/'],
    ['../../../../c', 'http://foo.com/a/b/', '/c'],
    ['./../d', 'http://foo.com/a/b/c', '/a/d'],
    ['d/e/f/./../../g', 'http://foo.com/a/b/c', '/a/b/d/g']
  ];

  for (; i < tests.length; i++) {
    data = parse(tests[i][0], tests[i][1]);
    assert.strictEqual(data.pathname, tests[i][2]);
  }
});

test('inheritance: does not inherit hashes and query strings from source object', () => {
  const data = parse('/foo', parse('http://sub.example.com/bar?foo=bar#hash'));

  assert.strictEqual(data.port, '');
  assert.strictEqual(data.host, 'sub.example.com');
  assert.strictEqual(data.href, 'http://sub.example.com/foo');
});

test('inheritance: does not inherit auth from source object', () => {
  const base = parse('http://foo:bar@sub.example.com');
  const data = parse('/foo', base);

  assert.strictEqual(data.port, '');
  assert.strictEqual(data.username, '');
  assert.strictEqual(data.password, '');
  assert.strictEqual(data.host, 'sub.example.com');
  assert.strictEqual(data.href, 'http://sub.example.com/foo');
});

test('#set: correctly updates the host when setting port', () => {
  const data = parse('http://google.com/foo');

  assert.strictEqual(data.set('port', 8080), data);

  assert.strictEqual(data.host, 'google.com:8080');
  assert.strictEqual(data.href, 'http://google.com:8080/foo');
});

test('#set: correctly updates the host when setting port (IPv6)', () => {
  const data = parse('http://[7886:3423::1233]/foo');

  assert.strictEqual(data.set('port', 8080), data);

  assert.strictEqual(data.host, '[7886:3423::1233]:8080');
  assert.strictEqual(data.href, 'http://[7886:3423::1233]:8080/foo');
});

test('#set: removes querystring and hash', () => {
  const data = parse('https://thisanurl.com/?swag=yolo#representing');

  data.set('query', '');
  data.set('hash', '');

  assert.strictEqual(data.href, 'https://thisanurl.com/');
});

test('#set: only sets port when its not default', () => {
  const data = parse('http://google.com/foo');

  assert.strictEqual(data.set('port', 80), data);

  assert.strictEqual(data.host, 'google.com');
  assert.strictEqual(data.href, 'http://google.com/foo');

  assert.strictEqual(data.set('port', 443), data);
  assert.strictEqual(data.host, 'google.com:443');
  assert.strictEqual(data.href, 'http://google.com:443/foo');
});

test('#set: only sets port when its not default (IPv6)', () => {
  const data = parse('http://[7886:3423::1233]/foo');

  assert.strictEqual(data.set('port', 80), data);

  assert.strictEqual(data.host, '[7886:3423::1233]');
  assert.strictEqual(data.href, 'http://[7886:3423::1233]/foo');

  assert.strictEqual(data.set('port', 443), data);
  assert.strictEqual(data.host, '[7886:3423::1233]:443');
  assert.strictEqual(data.href, 'http://[7886:3423::1233]:443/foo');
});

test('#set: prepends / to pathname', () => {
  const url = parse();

  url
    .set('protocol', 'http')
    .set('host', 'example.com:80')
    .set('pathname', 'will/get/slash/prepended');

  assert.strictEqual(url.pathname, '/will/get/slash/prepended');
  assert.strictEqual(url.href, 'http://example.com:80/will/get/slash/prepended');

  url.set('pathname', '');

  assert.strictEqual(url.pathname, '');
  assert.strictEqual(url.href, 'http://example.com:80');

  url.set('pathname', '/has/slash');

  assert.strictEqual(url.pathname, '/has/slash');
  assert.strictEqual(url.href, 'http://example.com:80/has/slash');
});

test('#set: updates query with object', () => {
  const data = parse('http://google.com/?foo=bar');

  assert.strictEqual(data.set('query', { bar: 'foo' }), data);

  assert.strictEqual(data.query.foo, undefined);
  assert.strictEqual(data.query.bar, 'foo');

  assert.strictEqual(data.href, 'http://google.com/?bar=foo');
});

test('#set: updates query with a string', () => {
  const data = parse('http://google.com/?foo=bar');

  assert.strictEqual(data.set('query', 'bar=foo'), data);

  assert.strictEqual(data.query.foo, undefined);
  assert.strictEqual(data.query.bar, 'foo');

  assert.strictEqual(data.href, 'http://google.com/?bar=foo');

  assert.strictEqual(data.set('query', '?baz=foo'), data);

  assert.strictEqual(data.query.bar, undefined);
  assert.strictEqual(data.query.baz, 'foo');

  assert.strictEqual(data.href, 'http://google.com/?baz=foo');
});

test('#set: allows custom parser when updating query', () => {
  const data = parse('http://google.com/?foo=bar');

  assert.strictEqual(data.set('query', 'bar=foo', function () { return '1337'; }), data);

  assert.strictEqual(data.query, '1337');

  assert.strictEqual(data.href, 'http://google.com/?1337');
});

test('#set: throws error when updating query, if custom parser is not a function', () => {
  const data = parse('http://google.com/?foo=bar');

  assert.throws(function () {
    data.set('query', 'bar=foo', '1337');
  }, Error);

  assert.strictEqual(data.href, 'http://google.com/?foo=bar');
});

test('#set: prepends # to hash', () => {
  const data = parse('http://example.com');

  data.set('hash', 'usage');

  assert.strictEqual(data.hash, '#usage');
  assert.strictEqual(data.href, 'http://example.com/#usage');

  data.set('hash', '#license');

  assert.strictEqual(data.hash, '#license');
  assert.strictEqual(data.href, 'http://example.com/#license');
});

test('#set: updates the port when updating host', () => {
  const data = parse('http://google.com/?foo=bar');

  assert.strictEqual(data.set('host', 'yahoo.com:808'), data);

  assert.strictEqual(data.hostname, 'yahoo.com');
  assert.strictEqual(data.host, 'yahoo.com:808');
  assert.strictEqual(data.port, '808');

  assert.strictEqual(data.href, 'http://yahoo.com:808/?foo=bar');
});

test('#set: updates the port when updating host (IPv6)', () => {
  const data = parse('http://google.com/?foo=bar');

  assert.strictEqual(data.set('host', '[56h7::1]:808'), data);

  assert.strictEqual(data.hostname, '[56h7::1]');
  assert.strictEqual(data.host, '[56h7::1]:808');
  assert.strictEqual(data.port, '808');

  assert.strictEqual(data.href, 'http://[56h7::1]:808/?foo=bar');
});

test('#set: unsets the port when port is missing (IPv6)', () => {
  const data = parse('http://google.com/?foo=bar');

  assert.strictEqual(data.set('host', '[56h7::1]'), data);

  assert.strictEqual(data.hostname, '[56h7::1]');
  assert.strictEqual(data.host, '[56h7::1]');
  assert.strictEqual(data.port, '');

  assert.strictEqual(data.href, 'http://[56h7::1]/?foo=bar');
});

test('#set: unsets the port when the port is missing from host', () => {
  const data = parse('http://google.com:8000/?foo=bar');

  assert.strictEqual(data.set('host', 'yahoo.com'), data);

  assert.strictEqual(data.hostname, 'yahoo.com');
  assert.strictEqual(data.host, 'yahoo.com');
  assert.strictEqual(data.port, '');

  assert.strictEqual(data.href, 'http://yahoo.com/?foo=bar');
});

test('#set: updates the host when updating hostname', () => {
  const data = parse('http://google.com:808/?foo=bar');

  assert.strictEqual(data.set('hostname', 'yahoo.com'), data);

  assert.strictEqual(data.hostname, 'yahoo.com');
  assert.strictEqual(data.host, 'yahoo.com:808');
  assert.strictEqual(data.port, '808');

  assert.strictEqual(data.href, 'http://yahoo.com:808/?foo=bar');
});

test('#set: updates slashes when updating protocol', () => {
  const data = parse('sip:alice@atlanta.com');

  assert.strictEqual(data.set('protocol', 'https'), data);
  assert.strictEqual(data.set('username', 'alice'), data);
  assert.strictEqual(data.set('hostname', 'atlanta.com'), data);
  assert.strictEqual(data.set('pathname', ''), data);

  assert.strictEqual(data.href, 'https://alice@atlanta.com');

  assert.strictEqual(data.set('protocol', 'mailto', true), data);
  assert.strictEqual(data.set('username', ''), data);
  assert.strictEqual(data.set('hostname', ''), data);
  assert.strictEqual(data.set('pathname', 'alice@atlanta.com', true), data);

  assert.strictEqual(data.href, 'mailto:alice@atlanta.com');
});

test('#set: updates auth when updating username', () => {
  let data = parse('https://example.com');

  assert.strictEqual(data.set('username', 'foo'), data);
  assert.strictEqual(data.username, 'foo');
  assert.strictEqual(data.auth, 'foo');
  assert.strictEqual(data.href, 'https://foo@example.com/');

  data.set('username', '');

  assert.strictEqual(data.username, '');
  assert.strictEqual(data.auth, '');
  assert.strictEqual(data.href, 'https://example.com/');

  data.set('username', 'foo:');

  assert.strictEqual(data.username, 'foo%3A');
  assert.strictEqual(data.auth, 'foo%3A');
  assert.strictEqual(data.href, 'https://foo%3A@example.com/');

  data = parse('https://foo:bar@example.com');
  data.set('username', 'baz');

  assert.strictEqual(data.username, 'baz');
  assert.strictEqual(data.auth, 'baz:bar');
  assert.strictEqual(data.href, 'https://baz:bar@example.com/');
});

test('#set: updates auth when updating password', () => {
  let data = parse('https://example.com');

  assert.strictEqual(data.set('password', 'foo'), data);
  assert.strictEqual(data.password, 'foo');
  assert.strictEqual(data.auth, ':foo');
  assert.strictEqual(data.href, 'https://:foo@example.com/');

  data.set('password', '');

  assert.strictEqual(data.password, '');
  assert.strictEqual(data.auth, '');
  assert.strictEqual(data.href, 'https://example.com/');

  data.set('password', ':foo@');

  assert.strictEqual(data.password, '%3Afoo%40');
  assert.strictEqual(data.auth, ':%3Afoo%40');
  assert.strictEqual(data.href, 'https://:%3Afoo%40@example.com/');

  data = parse('https://foo:bar@example.com');
  data.set('password', 'baz');

  assert.strictEqual(data.password, 'baz');
  assert.strictEqual(data.auth, 'foo:baz');
  assert.strictEqual(data.href, 'https://foo:baz@example.com/');
});

test('#set: updates username and password when updating auth', () => {
  const data = parse('https://example.com');

  assert.strictEqual(data.set('auth', 'foo:bar'), data);
  assert.strictEqual(data.username, 'foo');
  assert.strictEqual(data.password, 'bar');
  assert.strictEqual(data.href, 'https://foo:bar@example.com/');

  assert.strictEqual(data.set('auth', 'baz:'), data);
  assert.strictEqual(data.username, 'baz');
  assert.strictEqual(data.password, '');
  assert.strictEqual(data.href, 'https://baz@example.com/');

  assert.strictEqual(data.set('auth', 'qux'), data);
  assert.strictEqual(data.username, 'qux');
  assert.strictEqual(data.password, '');
  assert.strictEqual(data.href, 'https://qux@example.com/');

  assert.strictEqual(data.set('auth', ':quux'), data);
  assert.strictEqual(data.username, '');
  assert.strictEqual(data.password, 'quux');
  assert.strictEqual(data.href, 'https://:quux@example.com/');

  assert.strictEqual(data.set('auth', 'user@:pass@'), data);
  assert.strictEqual(data.username, 'user%40');
  assert.strictEqual(data.password, 'pass%40');
  assert.strictEqual(data.href, 'https://user%40:pass%40@example.com/');

  assert.strictEqual(data.set('auth', 'user%40:pass%40'), data);
  assert.strictEqual(data.username, 'user%40');
  assert.strictEqual(data.password, 'pass%40');
  assert.strictEqual(data.href, 'https://user%40:pass%40@example.com/');

  assert.strictEqual(data.set('auth', 'user:pass:word'), data);
  assert.strictEqual(data.username, 'user');
  assert.strictEqual(data.password, 'pass%3Aword');
  assert.strictEqual(data.href, 'https://user:pass%3Aword@example.com/');

  assert.strictEqual(data.set('auth', 'user:pass%3Aword'), data);
  assert.strictEqual(data.username, 'user');
  assert.strictEqual(data.password, 'pass%3Aword');
  assert.strictEqual(data.href, 'https://user:pass%3Aword@example.com/');
});

test('#set: updates other values', () => {
  const data = parse('http://google.com/?foo=bar');

  assert.strictEqual(data.set('protocol', 'https:'), data);
  assert.strictEqual(data.protocol, 'https:');
  assert.strictEqual(data.href, 'https://google.com/?foo=bar');

  data.set('username', 'foo');

  assert.strictEqual(data.username, 'foo');
  assert.strictEqual(data.href, 'https://foo@google.com/?foo=bar');
});

test('#set: lowercases the required values', () => {
  const data = parse('http://google.com/?foo=bar');

  data.set('protocol', 'HTTPS:');
  assert.strictEqual(data.protocol, 'https:');
  assert.strictEqual(data.href, 'https://google.com/?foo=bar');

  data.set('host', 'GOOGLE.LOL');
  assert.strictEqual(data.host, 'google.lol');
  assert.strictEqual(data.href, 'https://google.lol/?foo=bar');

  data.set('hostname', 'YAhOo.COm');
  assert.strictEqual(data.hostname, 'yahoo.com');
  assert.strictEqual(data.href, 'https://yahoo.com/?foo=bar');
});

test('#set: correctly updates the origin when host/protocol/port changes', () => {
  const data = parse('http://google.com/?foo=bar');

  data.set('protocol', 'HTTPS:');
  assert.strictEqual(data.protocol, 'https:');
  assert.strictEqual(data.origin, 'https://google.com');

  data.set('port', '1337');
  assert.strictEqual(data.port, '1337');
  assert.strictEqual(data.origin, 'https://google.com:1337');

  data.set('protocol', 'file:');
  assert.strictEqual(data.protocol, 'file:');
  assert.strictEqual(data.origin, 'null');
});

const fuzz = require('./fuzzy');
const times = 10;

for (let i = 0; i < times; i++) {
  (function (spec) {
    test('fuzzy: parses: ' + spec.href, () => {
      const url = parse(spec.href);

      for (const prop in spec) {
        assert.strictEqual(url[prop], spec[prop]);
      }
    });
  })(fuzz());
}
