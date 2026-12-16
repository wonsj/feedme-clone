"use server";

import { revalidatePath } from "next/cache";

import { DISPLAY_NAME_MAX } from "@/lib/profile";
import { createClient } from "@/lib/supabase/server";

export type UpdateProfileState = {
  status: "idle" | "success" | "error";
  message?: string;
};

export async function updateDisplayName(
  _prev: UpdateProfileState,
  formData: FormData
): Promise<UpdateProfileState> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) {
    return { status: "error", message: "로그인이 필요해요." };
  }

  const raw = formData.get("display_name");
  const displayName = typeof raw === "string" ? raw.trim() : "";
  if (displayName.length > DISPLAY_NAME_MAX) {
    return {
      status: "error",
      message: `표시 이름은 ${DISPLAY_NAME_MAX}자까지 쓸 수 있어요.`,
    };
  }

  // RLS limits the update to the caller's own row; the filter just targets it.
  const { error } = await supabase
    .from("profiles")
    .update({ display_name: displayName || null })
    .eq("id", userId);
  if (error) {
    return { status: "error", message: "저장하지 못했어요. 다시 시도하세요." };
  }

  revalidatePath("/settings");
  return { status: "success", message: "저장했어요." };
}
