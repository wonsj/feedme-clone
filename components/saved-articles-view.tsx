import { AlertCircleIcon, BookmarkIcon } from "lucide-react";
import Link from "next/link";

import { siteLabel } from "@/components/result-card";
import { RetryButton } from "@/components/retry-button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Item, ItemTitle } from "@/components/ui/item";
import { formatSavedDate, type SavedArticleSummary } from "@/lib/saved-articles";

function Heading({ count }: { count?: number }) {
  return (
    <div className="flex items-baseline gap-2.5 pt-6 pb-4 sm:pt-10 sm:pb-5">
      <h1 className="font-heading text-[22px] leading-tight font-semibold tracking-tight sm:text-[28px]">
        저장한 글
      </h1>
      {count ? (
        <span className="text-sm text-muted-foreground">{count}개</span>
      ) : null}
    </div>
  );
}

export function SavedArticlesView({
  articles,
}: {
  articles: SavedArticleSummary[];
}) {
  if (articles.length === 0) {
    return (
      <>
        <Heading />
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <BookmarkIcon aria-hidden="true" />
            </EmptyMedia>
            <EmptyTitle>아직 저장한 글이 없어요</EmptyTitle>
            <EmptyDescription>
              변환한 글에서 저장을 누르면 여기에 모여요.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Link href="/" className={buttonVariants()}>
              글 변환하러 가기
            </Link>
          </EmptyContent>
        </Empty>
      </>
    );
  }

  return (
    <>
      <Heading count={articles.length} />
      <Card className="gap-0 py-0">
        <div role="list" className="divide-y">
          {articles.map((article) => (
            <div role="listitem" key={article.id}>
              <Item
                render={<Link href={`/saved/${article.id}`} />}
                className="flex-col items-stretch gap-1 rounded-none px-5 py-3.5"
              >
                <ItemTitle className="line-clamp-2 block w-auto text-[15px] leading-normal wrap-anywhere">
                  {article.title}
                </ItemTitle>
                <span className="flex min-w-0 items-center gap-2 text-[13px] text-muted-foreground">
                  <span
                    aria-hidden="true"
                    className="grid size-4 shrink-0 place-items-center rounded-sm bg-muted text-[10px] font-semibold text-foreground"
                  >
                    {(article.site || article.domain).charAt(0).toUpperCase()}
                  </span>
                  <span className="truncate">
                    {siteLabel(article.site, article.domain)}
                  </span>
                  <time
                    dateTime={article.savedAt}
                    className="ml-auto shrink-0 text-xs"
                  >
                    {formatSavedDate(article.savedAt)}
                  </time>
                </span>
              </Item>
            </div>
          ))}
        </div>
      </Card>
    </>
  );
}

export function SavedArticlesLoadError() {
  return (
    <>
      <Heading />
      <Alert variant="destructive">
        <AlertCircleIcon aria-hidden="true" />
        <AlertTitle>저장한 글을 불러오지 못했어요</AlertTitle>
        <AlertDescription>잠시 후 다시 시도해 주세요.</AlertDescription>
        <div className="col-start-2 mt-2">
          <RetryButton />
        </div>
      </Alert>
    </>
  );
}
