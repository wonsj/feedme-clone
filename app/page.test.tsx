import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import Home from "@/app/page";
import { Toaster } from "@/components/ui/toast";
import type { ConvertResponse, ConvertResult } from "@/lib/convert/types";

const BLOG: ConvertResult = {
  url: "https://haneul.dev/posts/local-first-again",
  title: "로컬 우선 소프트웨어를 다시 생각하며",
  author: "김하늘",
  site: "하늘 노트",
  domain: "haneul.dev",
  published: "2026-11-28",
  markdown: [
    "지난달 쓰던 메모 앱이 서비스를 종료한다는 공지를 받았다.",
    "",
    "## 파일은 앱보다 오래 남는다",
    "",
    "- 열린 형식으로 저장되는가",
    "- 앱 없이도 읽을 수 있는가",
    "",
    "> 오래 남길 것을 만들고 싶다면",
    "",
    "```",
    'find notes -name "*.md"',
    "```",
    "",
    "| 표기 | 결과 |",
    "| --- | --- |",
    "| `*기울임*` | 기울임 |",
    "",
    "[CRDT 비교](https://example.com/crdt)",
  ].join("\n"),
};

const WIKI: ConvertResult = {
  url: "https://ko.wikipedia.org/wiki/%EB%A7%88%ED%81%AC%EB%8B%A4%EC%9A%B4",
  title: "마크다운",
  author: "",
  site: "",
  domain: "ko.wikipedia.org",
  published: "",
  markdown: "**마크다운**은 경량 마크업 언어다.",
};

let fetchMock: ReturnType<typeof vi.fn>;

function respondWith(...responses: ConvertResponse[]) {
  for (const body of responses) {
    fetchMock.mockImplementationOnce(async () => Response.json(body));
  }
}

function renderApp() {
  return render(
    <Toaster>
      <Home />
    </Toaster>
  );
}

const urlInput = () => screen.getByRole("textbox", { name: "웹 페이지 URL" });
const submitButton = () =>
  screen.getByRole("button", { name: /변환하기|변환 중…/ });

function typeUrl(value: string) {
  fireEvent.change(urlInput(), { target: { value } });
}

async function convert(value: string) {
  typeUrl(value);
  fireEvent.click(submitButton());
  await screen.findByRole("article");
}

function requestedUrls() {
  return fetchMock.mock.calls.map(
    ([, init]) => JSON.parse((init as RequestInit).body as string).url
  );
}

beforeEach(() => {
  fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("입력과 지우기", () => {
  it("입력란이 비어 있으면 변환하기 버튼이 비활성화된다", () => {
    renderApp();
    expect(submitButton()).toBeDisabled();
    typeUrl("example.com");
    expect(submitButton()).toBeEnabled();
    typeUrl("   ");
    expect(submitButton()).toBeDisabled();
  });

  it("입력란에 내용이 있을 때만 지우기 버튼이 보인다", () => {
    renderApp();
    expect(screen.queryByRole("button", { name: "지우기" })).toBeNull();
    typeUrl("e");
    expect(screen.getByRole("button", { name: "지우기" })).toBeVisible();
  });

  it("지우기는 입력값과 변환 결과를 초기화하고 입력란에 포커스를 준다", async () => {
    respondWith({ ok: true, result: BLOG });
    renderApp();
    await convert(BLOG.url);

    fireEvent.click(screen.getByRole("button", { name: "지우기" }));

    expect(urlInput()).toHaveValue("");
    expect(urlInput()).toHaveFocus();
    expect(screen.queryByRole("article")).toBeNull();
  });

  it("지우기는 오류 표시도 없앤다", async () => {
    respondWith({ ok: false, error: "empty" });
    renderApp();
    typeUrl("app.example.io");
    fireEvent.click(submitButton());
    await screen.findByText("본문을 찾지 못했어요");

    fireEvent.click(screen.getByRole("button", { name: "지우기" }));
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("Enter 키로 변환을 시작한다", async () => {
    respondWith({ ok: true, result: BLOG });
    renderApp();
    typeUrl(BLOG.url);
    fireEvent.submit(urlInput().closest("form")!);
    expect(await screen.findByRole("article")).toHaveTextContent(
      BLOG.title
    );
  });

  it("스킴 없이 넣은 주소는 https://를 붙여 요청한다", async () => {
    respondWith({ ok: true, result: BLOG });
    renderApp();
    await convert("example.com/article");
    expect(requestedUrls()).toEqual(["https://example.com/article"]);
  });

  it("웹 주소가 아니면 서버에 요청하지 않고 입력란을 오류로 표시한다", () => {
    renderApp();
    typeUrl("블로그 글");
    fireEvent.click(submitButton());

    expect(fetchMock).not.toHaveBeenCalled();
    expect(urlInput()).toHaveAttribute("aria-invalid", "true");
    expect(
      screen.getByText("올바른 URL이 아니에요. 웹 페이지 주소를 붙여넣어 주세요.")
    ).toBeVisible();
  });

  it("http·https가 아닌 스킴도 서버에 요청하지 않는다", () => {
    renderApp();
    typeUrl("ftp://example.com/file");
    fireEvent.click(submitButton());
    expect(fetchMock).not.toHaveBeenCalled();
    expect(urlInput()).toHaveAttribute("aria-invalid", "true");
  });

  it("입력을 고치기 시작하면 오류 표시가 사라진다", () => {
    renderApp();
    typeUrl("블로그 글");
    fireEvent.click(submitButton());
    typeUrl("블로그 글.");

    expect(urlInput()).not.toHaveAttribute("aria-invalid", "true");
    expect(screen.queryByText(/올바른 URL이 아니에요/)).toBeNull();
  });

  it("한글이 들어간 URL은 읽을 수 있는 형태로 입력란에 남는다", async () => {
    respondWith({ ok: true, result: WIKI });
    renderApp();
    await convert(
      "https://ko.wikipedia.org/wiki/%EB%A7%88%ED%81%AC%EB%8B%A4%EC%9A%B4"
    );
    expect(urlInput()).toHaveValue("https://ko.wikipedia.org/wiki/마크다운");
  });
});

describe("변환", () => {
  it("변환 중에는 입력란과 버튼이 비활성화되고 로딩 골격이 보인다", async () => {
    let resolve!: (r: Response) => void;
    fetchMock.mockImplementationOnce(
      () => new Promise<Response>((r) => (resolve = r))
    );
    renderApp();
    typeUrl(BLOG.url);
    fireEvent.click(submitButton());

    expect(urlInput()).toBeDisabled();
    expect(submitButton()).toBeDisabled();
    expect(submitButton()).toHaveTextContent("변환 중…");
    expect(screen.getByLabelText("본문을 추출하는 중")).toHaveAttribute(
      "aria-busy",
      "true"
    );

    await act(async () => resolve(Response.json({ ok: true, result: BLOG })));
    expect(await screen.findByRole("article")).toBeVisible();
    expect(submitButton()).toHaveTextContent("변환하기");
  });

  it("다른 URL로 다시 변환하면 이전 결과를 새 결과로 바꾼다", async () => {
    respondWith({ ok: true, result: BLOG }, { ok: true, result: WIKI });
    renderApp();
    await convert(BLOG.url);
    typeUrl("https://ko.wikipedia.org/wiki/마크다운");
    fireEvent.click(submitButton());

    expect(
      await screen.findByRole("heading", { level: 2, name: "마크다운" })
    ).toBeVisible();
    expect(screen.queryByText(BLOG.title)).toBeNull();
  });

  it("페이지를 가져오지 못하면 오류와 다시 시도 버튼을 보여 주고, 다시 시도는 같은 URL로 요청한다", async () => {
    respondWith(
      { ok: false, error: "fetch", status: 403 },
      { ok: true, result: BLOG }
    );
    renderApp();
    typeUrl("example-news.co.kr/article/403");
    fireEvent.click(submitButton());

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("페이지를 가져오지 못했어요");
    expect(alert).toHaveTextContent("HTTP 403");

    fireEvent.click(within(alert).getByRole("button", { name: "다시 시도" }));
    await screen.findByRole("article");
    expect(requestedUrls()).toEqual([
      "https://example-news.co.kr/article/403",
      "https://example-news.co.kr/article/403",
    ]);
  });

  it("서버에 닿지 못해도 페이지를 가져오지 못했다고 알린다", async () => {
    fetchMock.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    renderApp();
    typeUrl("example.com");
    fireEvent.click(submitButton());
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "페이지를 가져오지 못했어요"
    );
  });

  it("본문이 비어 있으면 본문을 찾지 못했다는 오류를 다시 시도 없이 보여 준다", async () => {
    respondWith({ ok: false, error: "empty" });
    renderApp();
    typeUrl("app.example.io/dashboard");
    fireEvent.click(submitButton());

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("본문을 찾지 못했어요");
    expect(within(alert).queryByRole("button")).toBeNull();
  });
});

describe("결과 확인", () => {
  it("머리에 사이트·도메인, 원문 링크, 제목, 저자·게시일·글자 수가 순서대로 보인다", async () => {
    respondWith({ ok: true, result: BLOG });
    renderApp();
    await convert(BLOG.url);

    const article = screen.getByRole("article");
    const text = article.textContent ?? "";
    const order = [
      "하늘 노트 · haneul.dev",
      "원문",
      BLOG.title,
      "김하늘",
      "2026년 11월 28일",
      `${BLOG.markdown.length.toLocaleString("ko-KR")}자`,
    ].map((part) => text.indexOf(part));
    expect(order.every((i) => i >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);

    const source = within(article).getByRole("link", { name: /원문/ });
    expect(source).toHaveAttribute("href", BLOG.url);
    expect(source).toHaveAttribute("target", "_blank");
  });

  it("저자와 게시일이 없으면 그 항목만 빠지고 자리 표시가 없다", async () => {
    respondWith({ ok: true, result: WIKI });
    renderApp();
    await convert("ko.wikipedia.org/wiki/마크다운");

    const article = screen.getByRole("article");
    expect(article).toHaveTextContent("ko.wikipedia.org");
    expect(article).toHaveTextContent(
      `${WIKI.markdown.length.toLocaleString("ko-KR")}자`
    );
    expect(article).not.toHaveTextContent("알 수 없음");
    expect(within(article).getByTestId("doc-meta").children).toHaveLength(1);
  });

  it("본문 Markdown을 서식대로 렌더링한다", async () => {
    respondWith({ ok: true, result: BLOG });
    renderApp();
    await convert(BLOG.url);

    const article = screen.getByRole("article");
    expect(
      within(article).getByRole("heading", {
        level: 2,
        name: "파일은 앱보다 오래 남는다",
      })
    ).toBeVisible();
    expect(within(article).getAllByRole("listitem")).toHaveLength(2);
    expect(article.querySelector("blockquote")).toHaveTextContent(
      "오래 남길 것을 만들고 싶다면"
    );
    expect(article.querySelector("pre code")).toHaveTextContent("find notes");
    expect(within(article).getByRole("table")).toBeVisible();
    expect(
      within(article).getByRole("link", { name: "CRDT 비교" })
    ).toHaveAttribute("href", "https://example.com/crdt");
  });
});
