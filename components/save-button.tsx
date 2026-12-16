"use client";

import { BookmarkCheckIcon, BookmarkIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

export type SaveState = "idle" | "saving" | "saved";

export function SaveButton({
  state,
  onSave,
}: {
  state: SaveState;
  onSave: () => void;
}) {
  if (state === "saved") {
    return (
      <Button
        variant="outline"
        disabled
        className="text-muted-foreground disabled:opacity-100 max-sm:flex-1"
      >
        <BookmarkCheckIcon data-icon="inline-start" aria-hidden="true" />
        저장됨
      </Button>
    );
  }
  const saving = state === "saving";
  return (
    <Button
      variant="outline"
      disabled={saving}
      onClick={onSave}
      className="max-sm:flex-1"
    >
      {saving ? (
        <Spinner data-icon="inline-start" aria-hidden="true" />
      ) : (
        <BookmarkIcon data-icon="inline-start" aria-hidden="true" />
      )}
      {saving ? "저장 중…" : "저장"}
    </Button>
  );
}
