"use client";

import { AlertCircleIcon, LinkIcon, RotateCwIcon, XIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";

import { saveArticle } from "@/app/saved/actions";
import { ExportPanel, type PromptChoice } from "@/components/export-panel";
import { ResultCard } from "@/components/result-card";
import { SaveButton, type SaveState } from "@/components/save-button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, FieldError } from "@/components/ui/field";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/components/ui/toast";
import type { ConvertResponse, ConvertResult } from "@/lib/convert/types";
import {
  isResumingSave,
  RESUME_SAVE_PATH,
  stashPendingSave,
  takePendingSave,
} from "@/lib/pending-save";
import { normalizeUrl } from "@/lib/url";

type ConvertState =
  | { kind: "idle" }
  | { kind: "invalid" }
  | { kind: "loading" }
  | { kind: "error"; error: "fetch" | "empty"; status?: number }
  | { kind: "result"; result: ConvertResult };

async function requestConversion(href: string): Promise<ConvertResponse> {
  try {
    const response = await fetch("/api/convert", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ url: href }),
    });
    return (await response.json()) as ConvertResponse;
  } catch {
    return { ok: false, error: "fetch" };
  }
}

export function Converter() {
  const [url, setUrl] = useState("");
  const [state, setState] = useState<ConvertState>({ kind: "idle" });
  const [lastHref, setLastHref] = useState("");
  const [prompt, setPrompt] = useState<PromptChoice | null>(null);
  const [customPrompt, setCustomPrompt] = useState("");
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const inputRef = useRef<HTMLInputElement>(null);
  // Bumped whenever the shown result changes, so a late save answer for an
  // earlier result does not mark the current one as saved.
  const saveGeneration = useRef(0);
  const router = useRouter();

  const loading = state.kind === "loading";
  const invalid = state.kind === "invalid";

  async function save(result: ConvertResult) {
    const generation = saveGeneration.current;
    setSaveState("saving");
    const { status } = await saveArticle(result).catch(() => ({
      status: "error" as const,
    }));
    if (generation !== saveGeneration.current) return;
    if (status === "unauthenticated") {
      // Sign-in leaves this page; keep the result so it can be saved after.
      stashPendingSave(result);
      router.push(`/auth/login?next=${encodeURIComponent(RESUME_SAVE_PATH)}`);
      return;
    }
    if (status === "error") {
      setSaveState("idle");
      toast.add({
        title: "저장하지 못했어요",
        description: "잠시 후 다시 시도해 주세요.",
        type: "error",
      });
      return;
    }
    setSaveState("saved");
    toast.add({
      title: status === "replaced" ? "최신 내용으로 바꿨어요" : "저장했어요",
      description:
        status === "replaced"
          ? "저장한 글 목록 맨 위로 옮겼어요."
          : "저장한 글에서 언제든 다시 볼 수 있어요.",
      type: "success",
      actionProps: {
        children: "목록 보기",
        onClick: () => router.push("/saved"),
      },
    });
  }

  // Back from sign-in with a result waiting: show it again and save it.
  useEffect(() => {
    if (!isResumingSave()) return;
    router.replace("/");
    const pending = takePendingSave();
    if (!pending) return;
    // sessionStorage exists only in the browser, so the restore cannot be
    // initial state; apply it right after mount instead.
    queueMicrotask(() => {
      setUrl(normalizeUrl(pending.url)?.display ?? pending.url);
      setLastHref(pending.url);
      setState({ kind: "result", result: pending });
      void save(pending);
    });
    // Runs once on arrival; save() only reads stable setters and the router.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function run(href: string) {
    setLastHref(href);
    saveGeneration.current++;
    setSaveState("idle");
    setState({ kind: "loading" });
    const response = await requestConversion(href);
    if (response.ok) {
      setState({ kind: "result", result: response.result });
    } else if (response.error === "invalid") {
      setState({ kind: "invalid" });
    } else {
      setState({
        kind: "error",
        error: response.error,
        status: response.status,
      });
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!url.trim() || loading) return;
    const normalized = normalizeUrl(url);
    if (!normalized) {
      setState({ kind: "invalid" });
      return;
    }
    setUrl(normalized.display);
    void run(normalized.href);
  }

  function handleChange(value: string) {
    setUrl(value);
    if (invalid) setState({ kind: "idle" });
  }

  function clear() {
    setUrl("");
    setState({ kind: "idle" });
    setLastHref("");
    setPrompt(null);
    setCustomPrompt("");
    saveGeneration.current++;
    setSaveState("idle");
    inputRef.current?.focus();
  }

  return (
    <>
      <form
        noValidate
        onSubmit={handleSubmit}
        className="flex flex-col gap-2 sm:flex-row sm:items-start"
      >
        <Field data-invalid={invalid || undefined} className="flex-1 gap-1.5">
          <InputGroup className="h-10">
            <InputGroupAddon>
              <LinkIcon aria-hidden="true" />
            </InputGroupAddon>
            <InputGroupInput
              ref={inputRef}
              type="url"
              inputMode="url"
              autoComplete="off"
              spellCheck={false}
              placeholder="https://example.com/article"
              aria-label="웹 페이지 URL"
              aria-invalid={invalid || undefined}
              aria-describedby={invalid ? "url-error" : undefined}
              value={url}
              disabled={loading}
              onChange={(event) => handleChange(event.target.value)}
              className="text-[15px]"
            />
            {url && !loading && (
              <InputGroupAddon align="inline-end">
                <InputGroupButton
                  size="icon-xs"
                  aria-label="지우기"
                  title="지우기"
                  onClick={clear}
                >
                  <XIcon aria-hidden="true" />
                </InputGroupButton>
              </InputGroupAddon>
            )}
          </InputGroup>
          {invalid && (
            <FieldError id="url-error">
              올바른 URL이 아니에요. 웹 페이지 주소를 붙여넣어 주세요.
            </FieldError>
          )}
        </Field>
        <Button type="submit" size="lg" disabled={!url.trim() || loading}>
          {loading && <Spinner data-icon="inline-start" aria-hidden="true" />}
          {loading ? "변환 중…" : "변환하기"}
        </Button>
      </form>

      <div className="mt-6 empty:hidden">
        {loading && <LoadingCard />}
        {state.kind === "error" && (
          <ErrorAlert
            error={state.error}
            status={state.status}
            onRetry={() => void run(lastHref)}
          />
        )}
        {state.kind === "result" && (
          <ResultCard
            result={state.result}
            exportSection={
              <ExportPanel
                result={state.result}
                prompt={prompt}
                onPromptChange={setPrompt}
                customPrompt={customPrompt}
                onCustomPromptChange={setCustomPrompt}
                fileActions={
                  <SaveButton
                    state={saveState}
                    onSave={() => void save(state.result)}
                  />
                }
              />
            }
          />
        )}
      </div>
    </>
  );
}

function LoadingCard() {
  return (
    <Card
      aria-busy="true"
      aria-label="본문을 추출하는 중"
      className="gap-0 divide-y py-0"
    >
      <div className="flex flex-col gap-2.5 p-5">
        <Skeleton className="h-3 w-2/5" />
        <Skeleton className="h-6 w-3/4" />
        <Skeleton className="h-3 w-1/3" />
      </div>
      <div className="flex flex-col gap-2.5 p-5">
        <Skeleton className="h-9" />
        <Skeleton className="h-9 w-3/5" />
      </div>
      <div className="flex flex-col gap-2.5 p-5">
        {Array.from({ length: 5 }, (_, i) => (
          <Skeleton key={i} className="h-3" />
        ))}
        <Skeleton className="h-3 w-1/2" />
      </div>
    </Card>
  );
}

function ErrorAlert({
  error,
  status,
  onRetry,
}: {
  error: "fetch" | "empty";
  status?: number;
  onRetry: () => void;
}) {
  if (error === "empty") {
    return (
      <Alert variant="destructive">
        <AlertCircleIcon aria-hidden="true" />
        <AlertTitle>본문을 찾지 못했어요</AlertTitle>
        <AlertDescription>
          로그인이 필요하거나 자바스크립트로만 내용을 그리는 페이지일 수 있어요.
        </AlertDescription>
      </Alert>
    );
  }
  return (
    <Alert variant="destructive">
      <AlertCircleIcon aria-hidden="true" />
      <AlertTitle>페이지를 가져오지 못했어요</AlertTitle>
      <AlertDescription>
        사이트가 응답하지 않거나 접근을 막고 있어요
        {status ? ` (HTTP ${status})` : ""}. 잠시 후 다시 시도하거나 다른 URL을
        넣어 주세요.
      </AlertDescription>
      <div className="col-start-2 mt-2">
        <Button variant="outline" onClick={onRetry} className="text-foreground">
          <RotateCwIcon data-icon="inline-start" aria-hidden="true" />
          다시 시도
        </Button>
      </div>
    </Alert>
  );
}
