"use client";

import { RotateCwIcon } from "lucide-react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";

/** Re-render the current server page, e.g. after a failed load. */
export function RetryButton() {
  const router = useRouter();
  return (
    <Button
      variant="outline"
      onClick={() => router.refresh()}
      className="text-foreground"
    >
      <RotateCwIcon data-icon="inline-start" aria-hidden="true" />
      다시 시도
    </Button>
  );
}
