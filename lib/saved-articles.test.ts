import { describe, expect, it } from "vitest";

import {
  formatSavedDate,
  isSavedArticleId,
  toSavedArticleRow,
} from "@/lib/saved-articles";

const RESULT = {
  url: "https://haneul.dev/posts/local-first-again",
  title: "로컬 우선 소프트웨어를 다시 생각하며",
  author: "김하늘",
  site: "하늘 노트",
  domain: "haneul.dev",
  published: "2026-11-28",
  markdown: "본문",
};

describe("toSavedArticleRow", () => {
  it("변환 결과의 일곱 필드만 저장할 행으로 옮긴다", () => {
    expect(toSavedArticleRow({ ...RESULT, user_id: "someone-else" })).toEqual(
      RESULT
    );
  });

  it("http·https가 아닌 원문 URL은 저장하지 않는다", () => {
    expect(
      toSavedArticleRow({ ...RESULT, url: "javascript:alert(1)" })
    ).toBeNull();
    expect(toSavedArticleRow({ ...RESULT, url: "ftp://haneul.dev/a" })).toBeNull();
  });

  it("문자열이 아닌 필드가 있으면 저장하지 않는다", () => {
    expect(toSavedArticleRow({ ...RESULT, markdown: 42 })).toBeNull();
    expect(toSavedArticleRow({ ...RESULT, author: undefined })).toBeNull();
    expect(toSavedArticleRow(null)).toBeNull();
  });

  it("제목이나 도메인이 비어 있으면 저장하지 않는다", () => {
    expect(toSavedArticleRow({ ...RESULT, title: "" })).toBeNull();
    expect(toSavedArticleRow({ ...RESULT, domain: "" })).toBeNull();
  });
});

describe("formatSavedDate", () => {
  it("저장 날짜를 한국 시간 기준 yyyy. m. d. 형식으로 보여 준다", () => {
    expect(formatSavedDate("2026-12-03T02:00:00+00:00")).toBe("2026. 12. 3.");
    // 15:30 UTC is already the next day in Seoul.
    expect(formatSavedDate("2026-12-15T15:30:00.123456+00:00")).toBe(
      "2026. 12. 16."
    );
  });
});

describe("isSavedArticleId", () => {
  it("uuid 형태만 저장한 글의 id로 받는다", () => {
    expect(isSavedArticleId("0b6f1c3e-6a0f-4d7e-9a43-6f1f2d1c9a01")).toBe(true);
    expect(isSavedArticleId("1 or 1=1")).toBe(false);
    expect(isSavedArticleId("")).toBe(false);
  });
});
