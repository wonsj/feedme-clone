import type { Metadata } from "next";
import { redirect } from "next/navigation";

import {
  SavedArticleDetail,
  SavedArticleNotFound,
} from "@/components/saved-article-detail";
import { isSavedArticleId } from "@/lib/saved-articles";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "저장한 글 — feedme" };

export default async function SavedArticlePage({
  params,
}: PageProps<"/saved/[id]">) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims?.sub) redirect(`/auth/login?next=/saved/${encodeURIComponent(id)}`);

  // RLS hides other users' rows, so theirs and missing ones look the same.
  const { data } = isSavedArticleId(id)
    ? await supabase
        .from("saved_articles")
        .select("url, title, author, site, domain, published, markdown, saved_at")
        .eq("id", id)
        .maybeSingle()
    : { data: null };

  if (!data) {
    return (
      <main>
        <SavedArticleNotFound />
      </main>
    );
  }

  const { saved_at, ...result } = data;
  return (
    <main>
      <SavedArticleDetail id={id} result={result} savedAt={saved_at} />
    </main>
  );
}
