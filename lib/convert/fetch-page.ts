import { lookup as dnsLookup, type LookupAddress } from "node:dns";
import { BlockList, isIP, type LookupFunction } from "node:net";
import { Agent, fetch } from "undici";

export class FetchPageError extends Error {
  constructor(
    message: string,
    readonly status?: number
  ) {
    super(message);
    this.name = "FetchPageError";
  }
}

export type FetchedPage = { url: string; html: string };

export type FetchPageOptions = {
  isAllowed?: (ip: string) => boolean;
  timeoutMs?: number;
  maxBytes?: number;
};

const DEFAULT_TIMEOUT_MS = 15_000;
const DEFAULT_MAX_BYTES = 5 * 1024 * 1024;
const MAX_REDIRECTS = 5;
const USER_AGENT = "Mozilla/5.0 (compatible; feedme/0.1)";

const blocked = new BlockList();
for (const [network, prefix] of [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.168.0.0", 16],
  ["198.18.0.0", 15],
  ["224.0.0.0", 4],
  ["240.0.0.0", 4],
] as const) {
  blocked.addSubnet(network, prefix, "ipv4");
}
for (const [network, prefix] of [
  ["::", 128],
  ["::1", 128],
  ["fc00::", 7],
  ["fe80::", 10],
  ["ff00::", 8],
] as const) {
  blocked.addSubnet(network, prefix, "ipv6");
}

/** False for loopback, private, link-local and other non-public addresses. */
export function isPublicAddress(ip: string): boolean {
  const family = isIP(ip);
  if (family === 0) return false;
  // BlockList matches IPv4-mapped IPv6 (::ffff:a.b.c.d) against IPv4 rules.
  return !blocked.check(ip, family === 6 ? "ipv6" : "ipv4");
}

/**
 * Resolves the host and refuses the connection when any resolved address is
 * not allowed. Checking here, at connect time, also covers DNS rebinding.
 */
function guardedLookup(isAllowed: (ip: string) => boolean): LookupFunction {
  return (hostname, options, callback) => {
    dnsLookup(hostname, { ...options, all: true }, (error, addresses) => {
      if (error) return callback(error, "", 0);
      const list = addresses as LookupAddress[];
      if (list.length === 0 || list.some((a) => !isAllowed(a.address))) {
        return callback(
          new FetchPageError(`Blocked address for ${hostname}`),
          "",
          0
        );
      }
      if (options.all) {
        (callback as unknown as (e: null, a: LookupAddress[]) => void)(
          null,
          list
        );
      } else {
        callback(null, list[0].address, list[0].family);
      }
    });
  };
}

function assertFetchable(url: URL, isAllowed: (ip: string) => boolean) {
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new FetchPageError(`Blocked scheme ${url.protocol}`);
  }
  // IP literals skip DNS lookup, so check them here.
  const host = url.hostname.replace(/^\[|\]$/g, "");
  if (isIP(host) && !isAllowed(host)) {
    throw new FetchPageError(`Blocked address ${host}`);
  }
}

function decode(bytes: Uint8Array, contentType: string): string {
  const charset = /charset=["']?([\w-]+)/i.exec(contentType)?.[1];
  try {
    return new TextDecoder(charset ?? "utf-8").decode(bytes);
  } catch {
    return new TextDecoder("utf-8").decode(bytes);
  }
}

async function readLimited(
  body: ReadableStream<Uint8Array>,
  maxBytes: number
): Promise<Uint8Array> {
  const reader = body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel();
      throw new FetchPageError("Response too large");
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return bytes;
}

export async function fetchPage(
  url: string,
  options: FetchPageOptions = {}
): Promise<FetchedPage> {
  const isAllowed = options.isAllowed ?? isPublicAddress;
  const maxBytes = options.maxBytes ?? DEFAULT_MAX_BYTES;
  const signal = AbortSignal.timeout(options.timeoutMs ?? DEFAULT_TIMEOUT_MS);
  const dispatcher = new Agent({
    connect: { lookup: guardedLookup(isAllowed) },
  });

  try {
    let current = new URL(url);
    for (let hop = 0; ; hop++) {
      assertFetchable(current, isAllowed);
      const response = await fetch(current, {
        dispatcher,
        signal,
        redirect: "manual",
        headers: {
          "user-agent": USER_AGENT,
          accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.1",
        },
      });

      const location = response.headers.get("location");
      if (response.status >= 300 && response.status < 400 && location) {
        await response.body?.cancel();
        if (hop >= MAX_REDIRECTS) throw new FetchPageError("Too many redirects");
        current = new URL(location, current);
        continue;
      }

      if (!response.ok) {
        await response.body?.cancel();
        throw new FetchPageError(`HTTP ${response.status}`, response.status);
      }

      const contentType = response.headers.get("content-type") ?? "";
      if (!/text\/html|application\/xhtml\+xml/i.test(contentType)) {
        await response.body?.cancel();
        throw new FetchPageError(`Not HTML: ${contentType || "unknown"}`);
      }

      const declared = Number(response.headers.get("content-length"));
      if (declared > maxBytes) {
        await response.body?.cancel();
        throw new FetchPageError("Response too large");
      }

      const bytes = response.body
        ? await readLimited(response.body as ReadableStream<Uint8Array>, maxBytes)
        : new Uint8Array();
      return { url: current.href, html: decode(bytes, contentType) };
    }
  } catch (error) {
    if (error instanceof FetchPageError) throw error;
    const cause = (error as { cause?: unknown }).cause;
    if (cause instanceof FetchPageError) throw cause;
    throw new FetchPageError(
      error instanceof Error ? error.message : "Fetch failed"
    );
  } finally {
    void dispatcher.close();
  }
}
