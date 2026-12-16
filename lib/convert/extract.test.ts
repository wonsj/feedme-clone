// @vitest-environment node
import { describe, expect, it } from "vitest";

import { extractContent } from "@/lib/convert/extract";

const ARTICLE = `<!doctype html>
<html lang="ko">
<head>
  <title>로컬 우선 소프트웨어를 다시 생각하며 | 하늘의 개발 노트</title>
  <meta property="og:title" content="로컬 우선 소프트웨어를 다시 생각하며">
  <meta property="og:site_name" content="하늘 노트">
  <meta name="author" content="김하늘">
  <meta property="article:published_time" content="2026-11-28T09:00:00+09:00">
</head>
<body>
  <nav><a href="/">홈</a><a href="/about">소개</a><a href="/tags">태그</a></nav>
  <article>
    <h1>로컬 우선 소프트웨어를 다시 생각하며</h1>
    <p>지난달 쓰던 메모 앱이 서비스를 종료한다는 공지를 받았다. 6년 동안 쌓은 노트 3,214개를 내보내는 데 꼬박 이틀이 걸렸고, 그중 일부는 끝내 원래 모양으로 돌아오지 않았다.</p>
    <h2>파일은 앱보다 오래 남는다</h2>
    <p>앱은 회사의 사정에 따라 사라지지만, 내 디스크에 있는 텍스트 파일은 내가 지우기 전까지 남는다. 그래서 요즘은 다음 세 가지를 먼저 확인한다.</p>
    <ul>
      <li>데이터가 <strong>열린 형식</strong>으로 저장되는가</li>
      <li>앱 없이도 다른 편집기로 열어 읽을 수 있는가</li>
    </ul>
    <pre><code>find notes -name "*.md"</code></pre>
  </article>
  <footer>© 2026 하늘</footer>
</body>
</html>`;

describe("extractContent", () => {
  it("본문을 Markdown으로, 메타데이터를 따로 돌려준다", async () => {
    const result = await extractContent(
      ARTICLE,
      "https://www.haneul.dev/posts/local-first-again"
    );

    expect(result).not.toBeNull();
    expect(result!.title).toBe("로컬 우선 소프트웨어를 다시 생각하며");
    expect(result!.author).toBe("김하늘");
    expect(result!.site).toBe("하늘 노트");
    expect(result!.domain).toBe("haneul.dev");
    expect(result!.published).toMatch(/^2026-11-2[78]/);
    expect(result!.url).toBe("https://www.haneul.dev/posts/local-first-again");
    expect(result!.markdown).toContain("## 파일은 앱보다 오래 남는다");
    expect(result!.markdown).toContain("**열린 형식**");
    expect(result!.markdown).toContain("```");
    expect(result!.markdown).not.toContain("소개");
  });

  it("저자나 게시일이 없으면 빈 문자열로 둔다", async () => {
    const html = ARTICLE.replace(/<meta name="author"[^>]*>/, "").replace(
      /<meta property="article:published_time"[^>]*>/,
      ""
    );
    const result = await extractContent(html, "https://haneul.dev/posts/a");
    expect(result!.author).toBe("");
    expect(result!.published).toBe("");
  });

  it("제목이 없으면 도메인을 제목으로 쓴다", async () => {
    const html = ARTICLE.replace(/<title>.*<\/title>/, "")
      .replace(/<meta property="og:title"[^>]*>/, "")
      .replace(/<h1>.*<\/h1>/, "");
    const result = await extractContent(html, "https://haneul.dev/posts/a");
    expect(result!.title).toBe("haneul.dev");
  });

  it("자바스크립트로만 그려지는 빈 페이지는 본문 없음(null)으로 본다", async () => {
    const html = `<!doctype html><html><head><title>App</title></head>
      <body><div id="root"></div><script src="/app.js"></script></body></html>`;
    expect(await extractContent(html, "https://app.example.io/")).toBeNull();
  });
});
