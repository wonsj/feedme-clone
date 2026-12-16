"use client";

import { ChevronLeftIcon, CircleAlertIcon, Trash2Icon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

import { deleteSavedArticle } from "@/app/saved/actions";
import { ExportPanel, type PromptChoice } from "@/components/export-panel";
import { ResultCard } from "@/components/result-card";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { toast } from "@/components/ui/toast";
import type { ConvertResult } from "@/lib/convert/types";

function BackLink() {
  return (
    <Link
      href="/saved"
      className={buttonVariants({ variant: "ghost", size: "sm", className: "-ml-2" })}
    >
      <ChevronLeftIcon data-icon="inline-start" aria-hidden="true" />
      저장한 글
    </Link>
  );
}

function DeleteButton({ id, title }: { id: string; title: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const cancelRef = useRef<HTMLButtonElement>(null);

  async function confirm() {
    setDeleting(true);
    const { ok } = await deleteSavedArticle(id).catch(() => ({ ok: false }));
    setDeleting(false);
    if (!ok) {
      toast.add({
        title: "삭제하지 못했어요",
        description: "잠시 후 다시 시도해 주세요.",
        type: "error",
      });
      return;
    }
    setOpen(false);
    router.push("/saved");
    toast.add({ title: "삭제했어요", type: "success" });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button
            variant="ghost"
            size="sm"
            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
          />
        }
      >
        <Trash2Icon data-icon="inline-start" aria-hidden="true" />
        삭제
      </DialogTrigger>
      <DialogContent
        role="alertdialog"
        showCloseButton={false}
        initialFocus={cancelRef}
      >
        <DialogHeader>
          <DialogTitle>이 글을 삭제할까요?</DialogTitle>
          <DialogDescription className="wrap-anywhere">
            ‘{title}’을(를) 저장한 글에서 지워요. 되돌릴 수 없어요.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="flex-row justify-end">
          <DialogClose ref={cancelRef} render={<Button variant="outline" />}>
            취소
          </DialogClose>
          <Button variant="destructive" onClick={confirm} disabled={deleting}>
            삭제
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function SavedArticleDetail({
  id,
  result,
  savedAt,
}: {
  id: string;
  result: ConvertResult;
  savedAt: string;
}) {
  const [prompt, setPrompt] = useState<PromptChoice | null>(null);
  const [customPrompt, setCustomPrompt] = useState("");

  return (
    <>
      <div className="flex items-center justify-between pt-6 pb-3">
        <BackLink />
        <DeleteButton id={id} title={result.title} />
      </div>
      <ResultCard
        result={result}
        savedAt={savedAt}
        exportSection={
          <ExportPanel
            result={result}
            prompt={prompt}
            onPromptChange={setPrompt}
            customPrompt={customPrompt}
            onCustomPromptChange={setCustomPrompt}
          />
        }
      />
    </>
  );
}

export function SavedArticleNotFound() {
  return (
    <>
      <div className="pt-6 pb-3">
        <BackLink />
      </div>
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <CircleAlertIcon aria-hidden="true" />
          </EmptyMedia>
          <EmptyTitle>글을 찾을 수 없어요</EmptyTitle>
          <EmptyDescription>삭제했거나 주소가 잘못됐어요.</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Link href="/saved" className={buttonVariants({ variant: "outline" })}>
            저장한 글로 돌아가기
          </Link>
        </EmptyContent>
      </Empty>
    </>
  );
}
