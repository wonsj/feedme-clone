import type { ConvertResult } from "@/lib/convert/types";
import { toSavedArticleRow } from "@/lib/saved-articles";

/**
 * A 변환 결과 waiting for sign-in to finish so it can be saved. It lives in
 * sessionStorage, so only the tab that pressed 저장 resumes it.
 */
const KEY = "feedme:pending-save";

/** Where sign-in returns to when a save is waiting. */
export const RESUME_SAVE_PATH = "/?resume=save";

export function stashPendingSave(result: ConvertResult) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(result));
  } catch {
    // Storage may be full or blocked; the save then simply does not resume.
  }
}

/** Return the waiting result once and forget it. */
export function takePendingSave(): ConvertResult | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    sessionStorage.removeItem(KEY);
    return raw ? toSavedArticleRow(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

export const isResumingSave = () =>
  new URLSearchParams(window.location.search).get("resume") === "save";
