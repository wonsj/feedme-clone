import { describe, expect, it } from "vitest";

import type { ConvertResult } from "@/lib/convert/types";
import {
  buildExportMarkdown,
  isLongDocument,
  planLlmOpen,
  toMarkdownFileName,
} from "@/lib/export";

const RESULT: ConvertResult = {
  url: "https://haneul.dev/posts/a",
  title: "로컬 우선",
  author: "김하늘",
  site: "하늘 노트",
  domain: "haneul.dev",
  published: "",
  markdown: "본문입니다.",
};

describe("buildExportMarkdown", () => {
  it("제목, 원문 URL과 저자 한 줄, 본문 순서로 만든다", () => {
    expect(buildExportMarkdown(RESULT)).toBe(
      "# 로컬 우선\n\n원문: https://haneul.dev/posts/a · 저자: 김하늘\n\n본문입니다."
    );
  });

  it("저자가 없으면 원문 URL만 담는다", () => {
    expect(buildExportMarkdown({ ...RESULT, author: "" })).toBe(
      "# 로컬 우선\n\n원문: https://haneul.dev/posts/a\n\n본문입니다."
    );
  });
});

describe("toMarkdownFileName", () => {
  it("페이지 제목에 .md를 붙인다", () => {
    expect(toMarkdownFileName("로컬 우선 소프트웨어")).toBe(
      "로컬 우선 소프트웨어.md"
    );
  });

  it("파일 이름에 쓸 수 없는 문자를 안전한 문자로 바꾼다", () => {
    expect(toMarkdownFileName('a/b\\c:d*e?f"g<h>i|j')).toBe(
      "a_b_c_d_e_f_g_h_i_j.md"
    );
  });

  it("끝의 점과 공백을 없애고, 남는 게 없으면 기본 이름을 쓴다", () => {
    expect(toMarkdownFileName("제목. ")).toBe("제목.md");
    expect(toMarkdownFileName("  ")).toBe("document.md");
  });
});

describe("planLlmOpen", () => {
  // "https://chatgpt.com/?q=" is 23 characters.
  const CHATGPT_PREFIX = 23;

  it("짧은 문서는 프롬프트와 Markdown을 함께 채팅 URL에 담는다", () => {
    expect(planLlmOpen("ChatGPT", "요약해줘", "# 제목")).toEqual({
      url: "https://chatgpt.com/?q=%EC%9A%94%EC%95%BD%ED%95%B4%EC%A4%98%0A%0A%23%20%EC%A0%9C%EB%AA%A9",
      viaClipboard: false,
    });
  });

  it("Claude는 새 채팅 주소를 쓴다", () => {
    expect(planLlmOpen("Claude", "", "hi").url).toBe(
      "https://claude.ai/new?q=hi"
    );
  });

  it("URL 전체가 16,000자 이하이면 URL로 넘긴다", () => {
    const markdown = "a".repeat(16_000 - CHATGPT_PREFIX);
    expect(planLlmOpen("ChatGPT", "", markdown).viaClipboard).toBe(false);
  });

  it("16,000자를 넘으면 본문은 클립보드로, URL에는 프롬프트만 담는다", () => {
    const markdown = "a".repeat(16_000 - CHATGPT_PREFIX + 1);
    expect(planLlmOpen("ChatGPT", "요약해줘", markdown)).toEqual({
      url: "https://chatgpt.com/?q=%EC%9A%94%EC%95%BD%ED%95%B4%EC%A4%98",
      viaClipboard: true,
    });
  });

  it("긴 문서에 프롬프트가 없으면 빈 새 채팅을 연다", () => {
    const markdown = "a".repeat(20_000);
    expect(planLlmOpen("ChatGPT", "", markdown).url).toBe(
      "https://chatgpt.com/"
    );
    expect(planLlmOpen("Claude", "", markdown).url).toBe(
      "https://claude.ai/new"
    );
  });

  it("한글은 인코딩하면 글자당 9자라서 1,800자 정도면 긴 문서가 된다", () => {
    expect(planLlmOpen("ChatGPT", "", "가".repeat(1_700)).viaClipboard).toBe(
      false
    );
    expect(planLlmOpen("ChatGPT", "", "가".repeat(1_800)).viaClipboard).toBe(
      true
    );
  });
});

describe("isLongDocument", () => {
  it("프롬프트를 붙이면 기준을 넘는 문서는 프롬프트에 따라 긴 문서가 된다", () => {
    // Claude's prefix "https://claude.ai/new?q=" is 24 characters.
    const markdown = "a".repeat(16_000 - 24);
    expect(isLongDocument("", markdown)).toBe(false);
    expect(isLongDocument("요약해줘", markdown)).toBe(true);
  });
});
