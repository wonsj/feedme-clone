import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import Home from "@/app/page";
import type { SaveArticleResult } from "@/app/saved/actions";
import { ThemeToggle } from "@/components/theme-toggle";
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

const nav = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ ...nav, refresh: vi.fn() }),
}));

const saveArticle = vi.hoisted(() => vi.fn());
vi.mock("@/app/saved/actions", () => ({ saveArticle }));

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
  saveArticle.mockReset();
  nav.push.mockReset();
  nav.replace.mockReset();
  sessionStorage.clear();
  window.history.replaceState(null, "", "/");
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

describe("내보내기", () => {
  const BLOG_EXPORT = `# ${BLOG.title}\n\n원문: ${BLOG.url} · 저자: 김하늘\n\n${BLOG.markdown}`;
  // 2,000 Hangul syllables encode to 18,000 characters: always a 긴 문서.
  const LONG: ConvertResult = { ...WIKI, markdown: "가".repeat(2_000) };
  let writeText: ReturnType<typeof vi.fn>;
  let openWindow: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    writeText = vi.fn(async () => {});
    openWindow = vi.fn();
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });
    vi.stubGlobal("open", openWindow);
  });

  const presetChip = (name: string) => screen.getByRole("button", { name });
  const openButton = (name: "ChatGPT로 열기" | "Claude로 열기") =>
    screen.getByRole("button", { name });

  it("복사하기는 내보낼 Markdown을 클립보드에 넣고 토스트를 띄운다", async () => {
    respondWith({ ok: true, result: BLOG });
    renderApp();
    await convert(BLOG.url);

    fireEvent.click(screen.getByRole("button", { name: "복사하기" }));

    expect(writeText).toHaveBeenCalledWith(BLOG_EXPORT);
    expect(await screen.findByText("Markdown을 복사했어요")).toBeVisible();
  });

  it(".md 다운로드는 같은 내용을 <페이지 제목>.md로 내려받게 한다", async () => {
    const createObjectURL = vi.fn((blob: Blob) => {
      void blob;
      return "blob:export";
    });
    vi.stubGlobal("URL", Object.assign(URL, { createObjectURL, revokeObjectURL: vi.fn() }));
    const clicks: HTMLAnchorElement[] = [];
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(function (this: HTMLAnchorElement) {
        clicks.push(this);
      });

    respondWith({ ok: true, result: { ...BLOG, title: "a/b: 제목" } });
    renderApp();
    await convert(BLOG.url);
    fireEvent.click(screen.getByRole("button", { name: ".md 다운로드" }));

    expect(clicks).toHaveLength(1);
    expect(clicks[0].download).toBe("a_b_ 제목.md");
    const blob = createObjectURL.mock.calls[0][0] as Blob;
    expect(await blob.text()).toBe(
      `# a/b: 제목\n\n원문: ${BLOG.url} · 저자: 김하늘\n\n${BLOG.markdown}`
    );
    click.mockRestore();
  });

  it("프롬프트를 골라도 복사에는 프롬프트가 붙지 않는다", async () => {
    respondWith({ ok: true, result: BLOG });
    renderApp();
    await convert(BLOG.url);
    fireEvent.click(presetChip("요약해줘"));
    fireEvent.click(screen.getByRole("button", { name: "복사하기" }));
    expect(writeText).toHaveBeenCalledWith(BLOG_EXPORT);
  });

  it("프롬프트는 처음에 선택되지 않고, 최대 하나만 선택되며, 다시 누르면 풀린다", async () => {
    respondWith({ ok: true, result: BLOG });
    renderApp();
    await convert(BLOG.url);

    const chips = ["요약해줘", "한국어로 번역해줘", "쉽게 설명해줘", "직접 입력"];
    for (const name of chips) {
      expect(presetChip(name)).toHaveAttribute("aria-pressed", "false");
    }
    fireEvent.click(presetChip("요약해줘"));
    fireEvent.click(presetChip("쉽게 설명해줘"));
    expect(presetChip("요약해줘")).toHaveAttribute("aria-pressed", "false");
    expect(presetChip("쉽게 설명해줘")).toHaveAttribute("aria-pressed", "true");

    fireEvent.click(presetChip("쉽게 설명해줘"));
    expect(presetChip("쉽게 설명해줘")).toHaveAttribute("aria-pressed", "false");
  });

  it("직접 입력을 고르면 입력란이 나타나고 포커스가 간다", async () => {
    respondWith({ ok: true, result: BLOG });
    renderApp();
    await convert(BLOG.url);
    expect(screen.queryByRole("textbox", { name: "직접 입력한 프롬프트" })).toBeNull();

    fireEvent.click(presetChip("직접 입력"));
    expect(
      screen.getByRole("textbox", { name: "직접 입력한 프롬프트" })
    ).toHaveFocus();
  });

  it("짧은 문서는 프롬프트와 Markdown을 채팅 URL에 담아 새 탭으로 열고 토스트를 띄운다", async () => {
    respondWith({ ok: true, result: BLOG });
    renderApp();
    await convert(BLOG.url);
    fireEvent.click(presetChip("요약해줘"));
    fireEvent.click(openButton("ChatGPT로 열기"));

    expect(openWindow).toHaveBeenCalledWith(
      `https://chatgpt.com/?q=${encodeURIComponent(`요약해줘\n\n${BLOG_EXPORT}`)}`,
      "_blank",
      "noopener,noreferrer"
    );
    expect(writeText).not.toHaveBeenCalled();
    expect(await screen.findByText("ChatGPT를 새 탭에서 열었어요")).toBeVisible();
  });

  it("직접 입력 프롬프트를 채팅 입력 앞에 붙인다", async () => {
    respondWith({ ok: true, result: BLOG });
    renderApp();
    await convert(BLOG.url);
    fireEvent.click(presetChip("직접 입력"));
    fireEvent.change(
      screen.getByRole("textbox", { name: "직접 입력한 프롬프트" }),
      { target: { value: "핵심만 표로" } }
    );
    fireEvent.click(openButton("Claude로 열기"));

    expect(openWindow.mock.calls[0][0]).toBe(
      `https://claude.ai/new?q=${encodeURIComponent(`핵심만 표로\n\n${BLOG_EXPORT}`)}`
    );
    expect(await screen.findByText("Claude를 새 탭에서 열었어요")).toBeVisible();
  });

  it("직접 입력이 비어 있으면 프롬프트 없이 연다", async () => {
    respondWith({ ok: true, result: BLOG });
    renderApp();
    await convert(BLOG.url);
    fireEvent.click(presetChip("직접 입력"));
    fireEvent.click(openButton("ChatGPT로 열기"));

    expect(openWindow.mock.calls[0][0]).toBe(
      `https://chatgpt.com/?q=${encodeURIComponent(BLOG_EXPORT)}`
    );
  });

  it("긴 문서는 Markdown을 클립보드에 넣고 URL에는 프롬프트만 담아 연다", async () => {
    respondWith({ ok: true, result: LONG });
    renderApp();
    await convert("ko.wikipedia.org/wiki/마크다운");
    fireEvent.click(presetChip("요약해줘"));
    fireEvent.click(openButton("Claude로 열기"));

    expect(writeText).toHaveBeenCalledWith(
      `# 마크다운\n\n원문: ${LONG.url}\n\n${LONG.markdown}`
    );
    expect(openWindow.mock.calls[0][0]).toBe(
      `https://claude.ai/new?q=${encodeURIComponent("요약해줘")}`
    );
    expect(await screen.findByText("본문을 클립보드에 복사했어요")).toBeVisible();
    const description = screen.getByText(/새 탭의/);
    expect(description).toHaveTextContent("Claude");
    expect(description).toHaveTextContent("Ctrl");
    expect(description).toHaveTextContent("“요약해줘”는 이미 입력돼 있어요");
  });

  it("긴 문서에 프롬프트가 없으면 빈 새 채팅을 열고 프롬프트 안내는 빠진다", async () => {
    respondWith({ ok: true, result: LONG });
    renderApp();
    await convert("ko.wikipedia.org/wiki/마크다운");
    fireEvent.click(openButton("ChatGPT로 열기"));

    expect(openWindow.mock.calls[0][0]).toBe("https://chatgpt.com/");
    await screen.findByText("본문을 클립보드에 복사했어요");
    expect(screen.getByText(/새 탭의/)).not.toHaveTextContent("이미 입력돼");
  });

  it("긴 문서이면 처음부터 안내가 보이고, 프롬프트에 따라 안내가 바뀐다", async () => {
    // Fits in a chat URL alone, but not with a prompt in front.
    const nearLimit: ConvertResult = {
      ...WIKI,
      // Claude's prefix "https://claude.ai/new?q=" is 24 characters.
      markdown: "a".repeat(
        16_000 -
          24 -
          encodeURIComponent(`# 마크다운\n\n원문: ${WIKI.url}\n\n`).length
      ),
    };
    respondWith({ ok: true, result: { ...LONG } }, { ok: true, result: nearLimit });
    renderApp();
    await convert("ko.wikipedia.org/wiki/마크다운");
    expect(screen.getByText(/본문이 길어서 클립보드에 복사한 뒤 열어요/)).toBeVisible();

    typeUrl("ko.wikipedia.org/wiki/마크다운?near");
    fireEvent.click(submitButton());
    await screen.findByRole("article");
    expect(screen.queryByText(/본문이 길어서/)).toBeNull();
    fireEvent.click(presetChip("한국어로 번역해줘"));
    expect(screen.getByText(/본문이 길어서/)).toBeVisible();
    fireEvent.click(presetChip("한국어로 번역해줘"));
    expect(screen.queryByText(/본문이 길어서/)).toBeNull();
  });

  it("다른 URL로 다시 변환해도 프롬프트 선택은 유지된다", async () => {
    respondWith({ ok: true, result: BLOG }, { ok: true, result: WIKI });
    renderApp();
    await convert(BLOG.url);
    fireEvent.click(presetChip("직접 입력"));
    fireEvent.change(
      screen.getByRole("textbox", { name: "직접 입력한 프롬프트" }),
      { target: { value: "핵심만" } }
    );
    typeUrl("ko.wikipedia.org/wiki/마크다운");
    fireEvent.click(submitButton());
    await screen.findByRole("heading", { level: 2, name: "마크다운" });

    expect(presetChip("직접 입력")).toHaveAttribute("aria-pressed", "true");
    expect(
      screen.getByRole("textbox", { name: "직접 입력한 프롬프트" })
    ).toHaveValue("핵심만");
  });

  it("직접 입력이 선택된 채 다시 변환해도 포커스를 프롬프트 입력란으로 옮기지 않는다", async () => {
    respondWith({ ok: true, result: BLOG }, { ok: true, result: WIKI });
    renderApp();
    await convert(BLOG.url);
    fireEvent.click(presetChip("직접 입력"));
    urlInput().focus();
    typeUrl("ko.wikipedia.org/wiki/마크다운");
    fireEvent.submit(urlInput().closest("form")!);
    await screen.findByRole("heading", { level: 2, name: "마크다운" });

    expect(
      screen.getByRole("textbox", { name: "직접 입력한 프롬프트" })
    ).not.toHaveFocus();
  });

  it("지우기는 프롬프트 선택과 직접 입력 프롬프트도 초기 상태로 돌린다", async () => {
    respondWith({ ok: true, result: BLOG }, { ok: true, result: BLOG });
    renderApp();
    await convert(BLOG.url);
    fireEvent.click(presetChip("직접 입력"));
    fireEvent.change(
      screen.getByRole("textbox", { name: "직접 입력한 프롬프트" }),
      { target: { value: "핵심만" } }
    );
    fireEvent.click(screen.getByRole("button", { name: "지우기" }));
    await convert(BLOG.url);

    expect(presetChip("직접 입력")).toHaveAttribute("aria-pressed", "false");
    expect(screen.queryByRole("textbox", { name: "직접 입력한 프롬프트" })).toBeNull();
    fireEvent.click(presetChip("직접 입력"));
    expect(
      screen.getByRole("textbox", { name: "직접 입력한 프롬프트" })
    ).toHaveValue("");
  });
});

describe("다크모드", () => {
  afterEach(() => {
    document.documentElement.classList.remove("dark");
    localStorage.clear();
  });

  it("토글로 라이트와 다크를 바꾸고, 접근성 이름이 다음 동작을 알려 준다", async () => {
    render(<ThemeToggle />);
    const toggle = screen.getByRole("button", { name: "다크 모드로 전환" });

    fireEvent.click(toggle);
    expect(document.documentElement).toHaveClass("dark");
    await waitFor(() => expect(toggle).toHaveAccessibleName("라이트 모드로 전환"));

    fireEvent.click(toggle);
    expect(document.documentElement).not.toHaveClass("dark");
    await waitFor(() => expect(toggle).toHaveAccessibleName("다크 모드로 전환"));
  });

  it("이미 다크로 시작했으면 라이트 모드로 전환을 알린다", () => {
    document.documentElement.classList.add("dark");
    render(<ThemeToggle />);
    expect(
      screen.getByRole("button", { name: "라이트 모드로 전환" })
    ).toBeVisible();
  });

  it("토글로 고른 값을 이 브라우저에 기억한다", async () => {
    render(<ThemeToggle />);
    fireEvent.click(screen.getByRole("button", { name: "다크 모드로 전환" }));
    expect(localStorage.getItem("theme")).toBe("dark");
    fireEvent.click(
      await screen.findByRole("button", { name: "라이트 모드로 전환" })
    );
    expect(localStorage.getItem("theme")).toBe("light");
  });
});

describe("저장", () => {
  const saveButton = () =>
    screen.getByRole("button", { name: /^(저장|저장 중…|저장됨)$/ });

  function saveResolvesWith(...results: SaveArticleResult[]) {
    for (const result of results) saveArticle.mockResolvedValueOnce(result);
  }

  it("결과 카드 내보내기 행에 복사하기, .md 다운로드, 저장이 이 순서로 보인다", async () => {
    respondWith({ ok: true, result: BLOG });
    renderApp();
    await convert(BLOG.url);

    const row = screen.getByRole("button", { name: "복사하기" }).parentElement!;
    expect(
      within(row)
        .getAllByRole("button")
        .map((button) => button.textContent)
    ).toEqual(["복사하기", ".md 다운로드", "저장"]);
  });

  it("저장하면 저장 중…으로 바뀌어 누를 수 없고, 끝나면 저장됨이 되어 다시 누를 수 없다", async () => {
    let finish!: (result: SaveArticleResult) => void;
    saveArticle.mockImplementationOnce(
      () => new Promise<SaveArticleResult>((resolve) => (finish = resolve))
    );
    respondWith({ ok: true, result: BLOG });
    renderApp();
    await convert(BLOG.url);

    fireEvent.click(saveButton());
    expect(saveButton()).toHaveTextContent("저장 중…");
    expect(saveButton()).toBeDisabled();

    await act(async () => finish({ status: "saved" }));
    expect(saveButton()).toHaveTextContent("저장됨");
    expect(saveButton()).toBeDisabled();
    fireEvent.click(saveButton());
    expect(saveArticle).toHaveBeenCalledTimes(1);
  });

  it("처음 저장하면 저장했어요 토스트를 띄우고, 목록 보기는 저장한 글 목록으로 간다", async () => {
    saveResolvesWith({ status: "saved" });
    respondWith({ ok: true, result: BLOG });
    renderApp();
    await convert(BLOG.url);
    fireEvent.click(saveButton());

    expect(await screen.findByText("저장했어요")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "목록 보기" }));
    expect(nav.push).toHaveBeenCalledWith("/saved");
  });

  it("이미 저장한 URL이면 최신 내용으로 바꿨어요를 알린다", async () => {
    saveResolvesWith({ status: "replaced" });
    respondWith({ ok: true, result: WIKI });
    renderApp();
    await convert(WIKI.url);
    fireEvent.click(saveButton());

    expect(await screen.findByText("최신 내용으로 바꿨어요")).toBeVisible();
    expect(screen.getByRole("button", { name: "목록 보기" })).toBeVisible();
  });

  it("저장에 실패하면 오류 토스트를 띄우고 저장 버튼으로 돌아온다", async () => {
    saveResolvesWith({ status: "error" });
    respondWith({ ok: true, result: BLOG });
    renderApp();
    await convert(BLOG.url);
    fireEvent.click(saveButton());

    expect(await screen.findByText("저장하지 못했어요")).toBeVisible();
    expect(saveButton()).toHaveTextContent("저장");
    expect(saveButton()).toBeEnabled();
  });

  it("다른 URL로 다시 변환하거나 지우면 저장 버튼이 다시 저장에서 시작한다", async () => {
    saveResolvesWith({ status: "saved" }, { status: "saved" });
    respondWith(
      { ok: true, result: BLOG },
      { ok: true, result: WIKI },
      { ok: true, result: BLOG }
    );
    renderApp();
    await convert(BLOG.url);
    fireEvent.click(saveButton());
    await waitFor(() => expect(saveButton()).toHaveTextContent("저장됨"));

    typeUrl("ko.wikipedia.org/wiki/마크다운");
    fireEvent.click(submitButton());
    await screen.findByRole("heading", { level: 2, name: "마크다운" });
    expect(saveButton()).toHaveTextContent("저장");
    expect(saveButton()).toBeEnabled();

    fireEvent.click(saveButton());
    await waitFor(() => expect(saveButton()).toHaveTextContent("저장됨"));
    fireEvent.click(screen.getByRole("button", { name: "지우기" }));
    await convert(BLOG.url);
    expect(saveButton()).toHaveTextContent("저장");
  });

  it("저장이 끝나기 전에 다른 URL로 변환하면 새 결과는 저장됨이 되지 않는다", async () => {
    let finish!: (result: SaveArticleResult) => void;
    saveArticle.mockImplementationOnce(
      () => new Promise<SaveArticleResult>((resolve) => (finish = resolve))
    );
    respondWith({ ok: true, result: BLOG }, { ok: true, result: WIKI });
    renderApp();
    await convert(BLOG.url);
    fireEvent.click(saveButton());

    typeUrl("ko.wikipedia.org/wiki/마크다운");
    fireEvent.click(submitButton());
    await screen.findByRole("heading", { level: 2, name: "마크다운" });
    await act(async () => finish({ status: "saved" }));

    expect(saveButton()).toHaveTextContent(/^저장$/);
    expect(saveButton()).toBeEnabled();
    expect(screen.queryByText("저장했어요")).toBeNull();
  });

  it("프롬프트를 골라도 저장 내용에는 변환 결과만 담긴다", async () => {
    saveResolvesWith({ status: "saved" });
    respondWith({ ok: true, result: BLOG });
    renderApp();
    await convert(BLOG.url);
    fireEvent.click(screen.getByRole("button", { name: "직접 입력" }));
    fireEvent.change(
      screen.getByRole("textbox", { name: "직접 입력한 프롬프트" }),
      { target: { value: "핵심만" } }
    );
    fireEvent.click(saveButton());

    await screen.findByText("저장했어요");
    expect(saveArticle).toHaveBeenCalledWith(BLOG);
  });

  it("로그인되지 않았으면 결과를 이 탭에 맡기고 로그인 화면으로 보낸다", async () => {
    saveResolvesWith({ status: "unauthenticated" });
    respondWith({ ok: true, result: BLOG });
    renderApp();
    await convert(BLOG.url);
    fireEvent.click(saveButton());

    await waitFor(() =>
      expect(nav.push).toHaveBeenCalledWith(
        `/auth/login?next=${encodeURIComponent("/?resume=save")}`
      )
    );
    expect(screen.queryByText("저장하지 못했어요")).toBeNull();
  });

  it("로그인을 마치고 돌아오면 같은 결과를 되살리고 저장까지 끝낸다", async () => {
    saveResolvesWith({ status: "unauthenticated" }, { status: "saved" });
    respondWith({ ok: true, result: BLOG });
    const first = renderApp();
    await convert(BLOG.url);
    fireEvent.click(saveButton());
    await waitFor(() => expect(nav.push).toHaveBeenCalled());
    first.unmount();

    window.history.replaceState(null, "", "/?resume=save");
    renderApp();

    expect(
      await screen.findByRole("heading", { level: 2, name: BLOG.title })
    ).toBeVisible();
    expect(urlInput()).toHaveValue(BLOG.url);
    await waitFor(() => expect(saveButton()).toHaveTextContent("저장됨"));
    expect(await screen.findByText("저장했어요")).toBeVisible();
    expect(saveArticle).toHaveBeenLastCalledWith(BLOG);
    expect(nav.replace).toHaveBeenCalledWith("/");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("맡긴 결과 없이 돌아오면 아무것도 저장하지 않고 첫 화면을 보여 준다", async () => {
    window.history.replaceState(null, "", "/?resume=save");
    renderApp();

    await waitFor(() => expect(nav.replace).toHaveBeenCalledWith("/"));
    expect(saveArticle).not.toHaveBeenCalled();
    expect(screen.queryByRole("article")).toBeNull();
  });

  it("맡긴 결과는 한 번만 되살린다", async () => {
    saveResolvesWith({ status: "unauthenticated" }, { status: "saved" });
    respondWith({ ok: true, result: BLOG });
    const first = renderApp();
    await convert(BLOG.url);
    fireEvent.click(saveButton());
    await waitFor(() => expect(nav.push).toHaveBeenCalled());
    first.unmount();

    window.history.replaceState(null, "", "/?resume=save");
    const second = renderApp();
    await screen.findByText("저장했어요");
    second.unmount();

    window.history.replaceState(null, "", "/?resume=save");
    renderApp();
    await waitFor(() => expect(nav.replace).toHaveBeenCalledTimes(2));
    expect(saveArticle).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole("article")).toBeNull();
  });
});

