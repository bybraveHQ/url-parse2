// Compile-only check of the bundled type declarations (tsc --noEmit --strict).
import Url = require('../');

const url = new Url('https://user:pass@example.com:8080/p?x=1#h');

const protocol: string = url.protocol;
const host: string = url.host;
const hostname: string = url.hostname;
const port: string = url.port;
const pathname: string = url.pathname;
const hash: string = url.hash;
const href: string = url.href;
const origin: string = url.origin;
const username: string = url.username;
const password: string = url.password;
const slashes: boolean = url.slashes;
const query: string = url.query;

// searchParams getter
const sp: URLSearchParams = url.searchParams;
const x: string | null = sp.get('x');

// set() chaining
url.set('pathname', '/other').set('hash', '#new');

// toString with optional stringify
const s: string = url.toString();

// keepDefaultPort option (4th arg)
const kept = new Url('http://a.com:80', null as unknown as object, false, {
  keepDefaultPort: true
});
const keptPort: string = kept.port;

// query parsed to object when parser is true
const parsed = new Url('http://a.com/?x=1', true);
const obj: Record<string, string | undefined> = parsed.query;

// static helpers
const ep = Url.extractProtocol('http://a.com');
const epProtocol: string = ep.protocol;
const loc: object = Url.location('http://a.com');
const trimmed: string = Url.trimLeft('  x');

// functional call form
const url2 = Url('http://a.com');
const url2host: string = url2.host;

// Reference the bindings so noUnusedLocals stays quiet.
void [
  protocol, host, hostname, port, pathname, hash, href, origin, username,
  password, slashes, query, sp, x, s, keptPort, obj, epProtocol, loc, trimmed,
  url2host
];
