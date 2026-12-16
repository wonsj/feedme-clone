import type { ConvertResult } from "@/lib/convert/types";

/** One row of the 저장한 글 list. */
export type SavedArticleSummary = {
  id: string;
  title: string;
  site: string;
  domain: string;
  savedAt: string;
};

/** Columns the client writes when saving a 변환 결과. */
export type SavedArticleRow = ConvertResult;

const FIELDS = [
  "url",
  "title",
  "author",
  "site",
  "domain",
  "published",
  "markdown",
] as const satisfies readonly (keyof ConvertResult)[];

/**
 * Pick the 변환 결과 fields to save, or null when the input is not one.
 * Server Actions take any POSTed value, so the shape is checked here.
 */
export function toSavedArticleRow(input: unknown): SavedArticleRow | null {
  if (typeof input !== "object" || input === null) return null;
  const source = input as Record<string, unknown>;
  if (FIELDS.some((field) => typeof source[field] !== "string")) return null;

  const row = Object.fromEntries(
    FIELDS.map((field) => [field, source[field]])
  ) as SavedArticleRow;
  if (!/^https?:\/\//.test(row.url) || !row.title || !row.domain) return null;
  return row;
}

const SAVED_DATE = new Intl.DateTimeFormat("ko-KR", {
  dateStyle: "medium",
  timeZone: "Asia/Seoul",
});

/** "2026. 12. 15." in Korean time. */
export const formatSavedDate = (iso: string) =>
  SAVED_DATE.format(new Date(iso));

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Saved article ids are uuids; anything else cannot name one. */
export const isSavedArticleId = (id: unknown): id is string =>
  typeof id === "string" && UUID.test(id);
