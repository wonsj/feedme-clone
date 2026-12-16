import type { ConvertResult } from "@/lib/convert/types";

export type LlmTarget = "ChatGPT" | "Claude";

export const PROMPT_PRESETS = {
  summary: "요약해줘",
  translate: "한국어로 번역해줘",
  explain: "쉽게 설명해줘",
} as const;

const CHAT_URLS: Record<LlmTarget, string> = {
  ChatGPT: "https://chatgpt.com/",
  Claude: "https://claude.ai/new",
};

/** Above this many characters, a chat URL counts as a 긴 문서 (spec assumption). */
const LONG_DOCUMENT_URL_LENGTH = 16_000;

/** 내보낼 Markdown: shared by copy, download, and LLM으로 열기. */
export function buildExportMarkdown(result: ConvertResult): string {
  const source = result.author
    ? `원문: ${result.url} · 저자: ${result.author}`
    : `원문: ${result.url}`;
  return `# ${result.title}\n\n${source}\n\n${result.markdown}`;
}

export function toMarkdownFileName(title: string): string {
  const safe = title
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, "_")
    .replace(/[. ]+$/, "")
    .trim()
    .slice(0, 120);
  return `${safe || "document"}.md`;
}

function chatUrl(target: LlmTarget, text: string): string {
  return text
    ? `${CHAT_URLS[target]}?q=${encodeURIComponent(text)}`
    : CHAT_URLS[target];
}

export function planLlmOpen(
  target: LlmTarget,
  prompt: string,
  markdown: string
): { url: string; viaClipboard: boolean } {
  const url = chatUrl(target, prompt ? `${prompt}\n\n${markdown}` : markdown);
  if (url.length <= LONG_DOCUMENT_URL_LENGTH) {
    return { url, viaClipboard: false };
  }
  return { url: chatUrl(target, prompt), viaClipboard: true };
}

export function isLongDocument(prompt: string, markdown: string): boolean {
  return (Object.keys(CHAT_URLS) as LlmTarget[]).some(
    (target) => planLlmOpen(target, prompt, markdown).viaClipboard
  );
}
