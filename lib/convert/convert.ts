import { extractContent } from "@/lib/convert/extract";
import {
  FetchPageError,
  fetchPage,
  type FetchPageOptions,
} from "@/lib/convert/fetch-page";
import type { ConvertResponse } from "@/lib/convert/types";
import { normalizeUrl } from "@/lib/url";

export async function convertUrl(
  rawUrl: string,
  options: FetchPageOptions = {}
): Promise<ConvertResponse> {
  const normalized = normalizeUrl(rawUrl);
  if (!normalized) return { ok: false, error: "invalid" };

  let page;
  try {
    page = await fetchPage(normalized.href, options);
  } catch (error) {
    const status = error instanceof FetchPageError ? error.status : undefined;
    return status
      ? { ok: false, error: "fetch", status }
      : { ok: false, error: "fetch" };
  }

  const result = await extractContent(page.html, page.url);
  if (!result) return { ok: false, error: "empty" };
  // 원문 links to what the user entered, not where redirects ended.
  return { ok: true, result: { ...result, url: normalized.href } };
}
