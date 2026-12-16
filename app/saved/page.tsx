import type { Metadata } from "next";
import { redirect } from "next/navigation";

import {
  SavedArticlesLoadError,
  SavedArticlesView,
} from "@/components/saved-articles-view";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "저장한 글 — feedme" };

export default async function SavedArticlesPage() {
  const supabase = await createClient();
  // proxy.ts already redirects signed-out visitors; authorization must not
  // depend on the proxy matcher alone.
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims?.sub) redirect("/auth/login?next=/saved");

  // RLS returns only the caller's own rows.
  const { data, error } = await supabase
    .from("saved_articles")
    .select("id, title, site, domain, saved_at")
    .order("saved_at", { ascending: false });

  return (
    <main>
      {error || !data ? (
        <SavedArticlesLoadError />
      ) : (
        <SavedArticlesView
          articles={data.map(({ saved_at, ...article }) => ({
            ...article,
            savedAt: saved_at,
          }))}
        />
      )}
    </main>
  );
}
