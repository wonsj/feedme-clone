"use client";

import {
  CopyIcon,
  DownloadIcon,
  ExternalLinkIcon,
  InfoIcon,
} from "lucide-react";
import { useRef, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Kbd, KbdGroup } from "@/components/ui/kbd";
import { Separator } from "@/components/ui/separator";
import { toast } from "@/components/ui/toast";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { ConvertResult } from "@/lib/convert/types";
import {
  buildExportMarkdown,
  isLongDocument,
  planLlmOpen,
  PROMPT_PRESETS,
  toMarkdownFileName,
  type LlmTarget,
} from "@/lib/export";

export type PromptChoice = keyof typeof PROMPT_PRESETS | "custom";

const CHOICES: { value: PromptChoice; label: string }[] = [
  ...Object.entries(PROMPT_PRESETS).map(([value, label]) => ({
    value: value as PromptChoice,
    label,
  })),
  { value: "custom", label: "직접 입력" },
];

function pasteKeys(): [string, string] {
  return /Mac|iPhone|iPad/.test(navigator.userAgent) ? ["⌘", "V"] : ["Ctrl", "V"];
}

function copyToClipboard(text: string): Promise<void> {
  return navigator.clipboard.writeText(text).catch(() => {
    toast.add({ title: "클립보드에 복사하지 못했어요", type: "error" });
    throw new Error("clipboard");
  });
}

export function ExportPanel({
  result,
  prompt,
  onPromptChange,
  customPrompt,
  onCustomPromptChange,
  fileActions,
}: {
  result: ConvertResult;
  prompt: PromptChoice | null;
  onPromptChange: (prompt: PromptChoice | null) => void;
  customPrompt: string;
  onCustomPromptChange: (value: string) => void;
  /** Extra buttons after 복사하기 and .md 다운로드, such as 저장. */
  fileActions?: ReactNode;
}) {
  const markdown = buildExportMarkdown(result);
  const promptText =
    prompt === "custom" ? customPrompt.trim() : prompt ? PROMPT_PRESETS[prompt] : "";
  const long = isLongDocument(promptText, markdown);
  // Focus the custom prompt only when the user picks it, not on every mount.
  const focusCustom = useRef(false);

  function copy() {
    copyToClipboard(markdown).then(
      () => toast.add({ title: "Markdown을 복사했어요", type: "success" }),
      () => {}
    );
  }

  function download() {
    const fileName = toMarkdownFileName(result.title);
    const href = URL.createObjectURL(
      new Blob([markdown], { type: "text/markdown;charset=utf-8" })
    );
    const link = document.createElement("a");
    link.href = href;
    link.download = fileName;
    link.click();
    URL.revokeObjectURL(href);
    toast.add({ title: `‘${fileName}’ 파일을 내려받았어요`, type: "success" });
  }

  function open(target: LlmTarget) {
    const plan = planLlmOpen(target, promptText, markdown);
    // Start the clipboard write while this click still has user activation.
    const copied = plan.viaClipboard ? copyToClipboard(markdown) : null;
    window.open(plan.url, "_blank", "noopener,noreferrer");

    if (!copied) {
      toast.add({
        title: `${target}를 새 탭에서 열었어요`,
        description: promptText
          ? `“${promptText}” + 본문을 함께 보냈어요.`
          : "본문을 입력창에 담아 보냈어요.",
        type: "success",
      });
      return;
    }
    const [modifier, key] = pasteKeys();
    copied.then(
      () =>
        toast.add({
          title: "본문을 클립보드에 복사했어요",
          type: "info",
          timeout: 8000,
          description: (
            <>
              새 탭의 {target} 입력창에 <KbdGroup>
                <Kbd>{modifier}</Kbd>
                <Kbd>{key}</Kbd>
              </KbdGroup>
              로
              붙여넣으세요.
              {promptText && ` 프롬프트 “${promptText}”는 이미 입력돼 있어요.`}
            </>
          ),
        }),
      () => {}
    );
  }

  return (
    <div className="flex flex-col gap-3.5 border-t bg-muted/45 px-6 py-4">
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={copy} className="max-sm:flex-1">
          <CopyIcon data-icon="inline-start" aria-hidden="true" />
          복사하기
        </Button>
        <Button variant="outline" onClick={download} className="max-sm:flex-1">
          <DownloadIcon data-icon="inline-start" aria-hidden="true" />
          .md 다운로드
        </Button>
        {fileActions}
      </div>

      <Separator />

      <div className="flex items-baseline gap-1.5 text-[13px] font-medium">
        ChatGPT·Claude로 열기
        <span className="text-xs font-normal text-muted-foreground">
          앞에 붙일 프롬프트 (선택)
        </span>
      </div>
      <ToggleGroup
        aria-label="프롬프트"
        variant="outline"
        size="sm"
        spacing={1.5}
        className="w-full flex-wrap"
        value={prompt ? [prompt] : []}
        onValueChange={(value) => {
          const next = (value[0] as PromptChoice | undefined) ?? null;
          focusCustom.current = next === "custom";
          onPromptChange(next);
        }}
      >
        {CHOICES.map((choice) => (
          <ToggleGroupItem
            key={choice.value}
            value={choice.value}
            className="bg-background text-[13px] aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground"
          >
            {choice.label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      {prompt === "custom" && (
        <Input
          ref={(input) => {
            if (input && focusCustom.current) {
              focusCustom.current = false;
              input.focus();
            }
          }}
          aria-label="직접 입력한 프롬프트"
          placeholder="예: 핵심 주장 3가지를 표로 정리해줘"
          value={customPrompt}
          onChange={(event) => onCustomPromptChange(event.target.value)}
        />
      )}

      <div className="grid grid-cols-2 gap-2">
        {(["ChatGPT", "Claude"] as const).map((target) => (
          <Button key={target} onClick={() => open(target)}>
            {target}로 열기
            <ExternalLinkIcon data-icon="inline-end" aria-hidden="true" />
          </Button>
        ))}
      </div>
      {long && (
        <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
          <InfoIcon aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
          본문이 길어서 클립보드에 복사한 뒤 열어요. 채팅 입력창에 붙여넣기만
          하면 돼요.
        </p>
      )}
    </div>
  );
}
