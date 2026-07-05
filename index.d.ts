// Type definitions for @bybrave/url-parse2

declare namespace URLParse {
  interface URLPart {
    (): string;
  }

  interface QueryParser {
    (query: string): Record<string, string | undefined>;
  }

  interface StringifyQuery {
    (query: Record<string, unknown>): string;
  }

  interface Options {
    /**
     * Keep the port even if it is the default one for the protocol
     * (e.g. `:80` for `http:`). Defaults to `false`.
     */
    keepDefaultPort?: boolean;
  }
}

interface URLParse<Query = string | Record<string, string | undefined>> {
  protocol: string;
  slashes: boolean;
  auth: string;
  username: string;
  password: string;
  host: string;
  hostname: string;
  port: string;
  pathname: string;
  query: Query;
  hash: string;
  href: string;
  origin: string;

  /**
   * A live-read `URLSearchParams` view over the parsed query string, mirroring
   * `URL.searchParams`. Computed on access; mutating it does not write back to
   * the URL.
   */
  readonly searchParams: URLSearchParams;

  set(
    part: keyof URLParse<Query>,
    value: string | Record<string, unknown> | number | undefined,
    fn?: boolean | URLParse.QueryParser
  ): this;

  toString(stringify?: URLParse.StringifyQuery): string;
}

interface URLParseConstructor {
  new (
    address: string,
    location?: string | object,
    parser?: boolean | URLParse.QueryParser,
    options?: URLParse.Options
  ): URLParse<string>;
  new (
    address: string,
    parser: true | URLParse.QueryParser,
    ...rest: never[]
  ): URLParse<Record<string, string | undefined>>;

  (
    address: string,
    location?: string | object,
    parser?: boolean | URLParse.QueryParser,
    options?: URLParse.Options
  ): URLParse<string>;

  extractProtocol(
    address: string,
    location?: object
  ): {
    protocol: string;
    slashes: boolean;
    slashesCount: number;
    rest: string;
  };
  location(loc?: string | object): object;
  trimLeft(str?: string | object): string;
  qs: {
    parse(query: string): Record<string, string | undefined>;
    stringify(obj: Record<string, unknown>, prefix?: boolean | string): string;
  };
}

declare const URLParse: URLParseConstructor;

export = URLParse;
