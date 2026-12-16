import { describe, expect, it } from "vitest";

import { normalizeUrl } from "@/lib/url";

describe("normalizeUrl", () => {
  it("스킴 없이 넣은 주소에 https://를 붙인다", () => {
    expect(normalizeUrl("example.com/article")).toEqual({
      href: "https://example.com/article",
      display: "https://example.com/article",
    });
  });

  it("앞뒤 공백을 무시하고 http 주소는 그대로 둔다", () => {
    expect(normalizeUrl("  http://example.com/a  ")?.href).toBe(
      "http://example.com/a"
    );
  });

  it("포트가 붙은 스킴 없는 주소도 웹 주소로 본다", () => {
    expect(normalizeUrl("example.com:8080/a")?.href).toBe(
      "https://example.com:8080/a"
    );
  });

  it.each(["블로그 글", "블로그", "hello", "", "   "])(
    "웹 주소로 해석되지 않는 입력 %j은 거부한다",
    (raw) => {
      expect(normalizeUrl(raw)).toBeNull();
    }
  );

  it.each([
    "ftp://example.com/file",
    "file:///etc/passwd",
    "javascript:alert(1)",
    "mailto:someone@example.com",
    "data:text/html,hi",
  ])("http·https가 아닌 스킴 %j은 거부한다", (raw) => {
    expect(normalizeUrl(raw)).toBeNull();
  });

  it("내부망 주소도 형식이 맞으면 통과시켜 서버가 판단하게 한다", () => {
    expect(normalizeUrl("localhost:3000")?.href).toBe("https://localhost:3000/");
    expect(normalizeUrl("http://127.0.0.1/")?.href).toBe("http://127.0.0.1/");
  });

  it("한글 경로는 요청용으로 인코딩하고 화면용으로는 읽을 수 있게 둔다", () => {
    const result = normalizeUrl("ko.wikipedia.org/wiki/마크다운");
    expect(result?.href).toBe(
      "https://ko.wikipedia.org/wiki/%EB%A7%88%ED%81%AC%EB%8B%A4%EC%9A%B4"
    );
    expect(result?.display).toBe("https://ko.wikipedia.org/wiki/마크다운");
  });

  it("퍼센트 인코딩된 주소를 붙여넣으면 화면용은 사람이 읽을 수 있게 푼다", () => {
    const result = normalizeUrl(
      "https://ko.wikipedia.org/wiki/%EB%A7%88%ED%81%AC%EB%8B%A4%EC%9A%B4"
    );
    expect(result?.display).toBe("https://ko.wikipedia.org/wiki/마크다운");
  });

  it("한글 도메인은 화면용에서 입력한 모양 그대로 남긴다", () => {
    const result = normalizeUrl("한글.kr/글");
    expect(result?.href).toBe("https://xn--bj0bj06e.kr/%EA%B8%80");
    expect(result?.display).toBe("https://한글.kr/글");
  });
});
