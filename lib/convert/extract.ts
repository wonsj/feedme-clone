import { Defuddle } from "defuddle/node";
import { parseHTML } from "linkedom";

import type { ConvertResult } from "@/lib/convert/types";

/** Runs defuddle on the page; returns null when no body text is found. */
export async function extractContent(
  html: string,
  url: string
): Promise<ConvertResult | null> {
  const { document } = parseHTML(html);
  const parsed = await Defuddle(document, url, {
    markdown: true,
    // Keep every outbound request on our guarded fetch path.
    useAsync: false,
  });

  const markdown = parsed.content.trim();
  if (!markdown) return null;

  const domain = new URL(url).hostname.replace(/^www\./, "");
  return {
    url,
    title: parsed.title.trim() || domain,
    author: parsed.author.trim(),
    site: parsed.site.trim(),
    domain,
    published: parsed.published.trim(),
    markdown,
  };
}
