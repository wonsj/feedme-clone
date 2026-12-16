export type NormalizedUrl = {
  /** Encoded URL to send to the server. */
  href: string;
  /** Human-readable form to keep in the input. */
  display: string;
};

const SCHEME_WITH_SLASHES = /^[a-z][a-z0-9+.-]*:\/\//i;
// "mailto:x", "javascript:x" — a scheme not followed by a port number.
const OPAQUE_SCHEME = /^[a-z][a-z0-9+.-]*:(?!\d)/i;

export function normalizeUrl(raw: string): NormalizedUrl | null {
  let input = raw.trim();
  if (!input) return null;

  if (!SCHEME_WITH_SLASHES.test(input)) {
    if (OPAQUE_SCHEME.test(input)) return null;
    input = `https://${input}`;
  }

  let url: URL;
  try {
    url = new URL(input);
  } catch {
    return null;
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") return null;
  const host = url.hostname;
  if (!host.includes(".") && !host.includes(":") && host !== "localhost") {
    return null;
  }

  return { href: url.href, display: safeDecodeUri(input) };
}

function safeDecodeUri(value: string): string {
  try {
    return decodeURI(value);
  } catch {
    return value;
  }
}
