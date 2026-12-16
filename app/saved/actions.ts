"use server";

import type { ConvertResult } from "@/lib/convert/types";
import { isSavedArticleId, toSavedArticleRow } from "@/lib/saved-articles";
import { createClient } from "@/lib/supabase/server";

export type SaveArticleResult = {
  status: "saved" | "replaced" | "unauthenticated" | "error";
};

/** Save a 변환 결과 for the signed-in user, replacing an earlier save of its url. */
export async function saveArticle(
  result: ConvertResult
): Promise<SaveArticleResult> {
  const row = toSavedArticleRow(result);
  if (!row) return { status: "error" };

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims?.sub) return { status: "unauthenticated" };

  // user_id defaults to auth.uid(); RLS rejects any other owner.
  const { data, error } = await supabase
    .from("saved_articles")
    .upsert(row, { onConflict: "user_id,url" })
    .select("created_at, saved_at")
    .single();
  if (error || !data) return { status: "error" };

  // The update trigger moves saved_at past created_at only on a re-save.
  const replaced = Date.parse(data.saved_at) > Date.parse(data.created_at);
  return { status: replaced ? "replaced" : "saved" };
}

/** Delete one of the signed-in user's saved articles. */
export async function deleteSavedArticle(
  id: string
): Promise<{ ok: boolean }> {
  if (!isSavedArticleId(id)) return { ok: false };

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims?.sub) return { ok: false };

  // RLS limits the delete to the caller's own rows.
  const { error } = await supabase.from("saved_articles").delete().eq("id", id);
  return { ok: !error };
}
