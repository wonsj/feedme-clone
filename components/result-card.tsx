import { ExternalLinkIcon } from "lucide-react";
import type { ReactNode } from "react";

import { MarkdownView } from "@/components/markdown-view";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import type { ConvertResult } from "@/lib/convert/types";
import { formatSavedDate } from "@/lib/saved-articles";

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

function formatPublished(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("ko-KR", {
    dateStyle: "long",
    // A bare date is UTC midnight; keep it on the same calendar day.
    timeZone: DATE_ONLY.test(value) ? "UTC" : undefined,
  }).format(date);
}

/** "사이트 · 도메인", or the domain alone when the site adds nothing. */
export const siteLabel = (site: string, domain: string) =>
  site && site !== domain ? `${site} · ${domain}` : domain;

export function ResultCard({
  result,
  exportSection,
  savedAt,
}: {
  result: ConvertResult;
  exportSection?: ReactNode;
  /** When the result is a 저장한 글, its save time ends the meta line. */
  savedAt?: string;
}) {
  const badge = (result.site || result.domain).charAt(0).toUpperCase();

  return (
    <Card role="article" className="gap-0 py-0">
      <CardHeader className="gap-2 py-5">
        <div className="flex min-w-0 items-center gap-2 text-[13px] text-muted-foreground">
          <span
            aria-hidden="true"
            className="grid size-4 shrink-0 place-items-center rounded-sm bg-muted text-[10px] font-semibold text-foreground"
          >
            {badge}
          </span>
          <span className="truncate">
            {siteLabel(result.site, result.domain)}
          </span>
          <a
            href={result.url}
            target="_blank"
            rel="noopener noreferrer"
            title={result.url}
            className="ml-auto inline-flex shrink-0 items-center gap-1 underline-offset-3 hover:text-foreground hover:underline"
          >
            원문
            <ExternalLinkIcon aria-hidden="true" className="size-3.5" />
          </a>
        </div>
        <h2 className="font-heading text-xl font-semibold tracking-tight text-balance wrap-anywhere sm:text-[22px]">
          {result.title}
        </h2>
        <div
          data-testid="doc-meta"
          className="flex flex-wrap gap-y-1 text-[13px] text-muted-foreground [&>span+span]:before:mx-2 [&>span+span]:before:opacity-70 [&>span+span]:before:content-['·']"
        >
          {result.author && (
            <span className="font-medium text-foreground">{result.author}</span>
          )}
          {result.published && (
            <span>{formatPublished(result.published)}</span>
          )}
          <span>{result.markdown.length.toLocaleString("ko-KR")}자</span>
          {savedAt && <span>{formatSavedDate(savedAt)} 저장</span>}
        </div>
      </CardHeader>
      {exportSection}
      <Separator />
      <CardContent className="py-6">
        <MarkdownView markdown={result.markdown} />
      </CardContent>
    </Card>
  );
}
