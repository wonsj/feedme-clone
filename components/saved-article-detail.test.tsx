import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  SavedArticleDetail,
  SavedArticleNotFound,
} from "@/components/saved-article-detail";
import { Toaster } from "@/components/ui/toast";
import type { ConvertResult } from "@/lib/convert/types";

const nav = vi.hoisted(() => ({ push: vi.fn(), refresh: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => nav }));

const deleteSavedArticle = vi.hoisted(() => vi.fn());
vi.mock("@/app/saved/actions", () => ({ deleteSavedArticle }));

const ID = "0b6f1c3e-6a0f-4d7e-9a43-6f1f2d1c9a01";
const WIKI: ConvertResult = {
  url: "https://ko.wikipedia.org/wiki/%EB%A7%88%ED%81%AC%EB%8B%A4%EC%9A%B4",
  title: "마크다운",
  author: "",
  site: "위키백과",
  domain: "ko.wikipedia.org",
  published: "",
  markdown: "**마크다운**은 경량 마크업 언어다.",
};

function renderDetail() {
  return render(
    <Toaster>
      <SavedArticleDetail
        id={ID}
        result={WIKI}
        savedAt="2026-12-15T03:00:00+00:00"
      />
    </Toaster>
  );
}

const deleteButton = () => screen.getByRole("button", { name: "삭제" });

beforeEach(() => {
  Object.defineProperty(navigator, "clipboard", {
    value: { writeText: vi.fn(async () => {}) },
    configurable: true,
  });
});

afterEach(() => {
  deleteSavedArticle.mockReset();
  nav.push.mockReset();
});

describe("저장한 글 보기", () => {
  it("위쪽에 저장한 글로 돌아가는 링크와 삭제 버튼이 있다", () => {
    renderDetail();
    expect(screen.getByRole("link", { name: "저장한 글" })).toHaveAttribute(
      "href",
      "/saved"
    );
    expect(deleteButton()).toBeVisible();
  });

  it("카드 머리는 결과 카드와 같고 메타 줄 끝에 저장 날짜가 붙는다", () => {
    renderDetail();
    const article = screen.getByRole("article");
    expect(article).toHaveTextContent("위키백과 · ko.wikipedia.org");
    expect(
      within(article).getByRole("heading", { level: 2, name: "마크다운" })
    ).toBeVisible();
    const meta = within(article).getByTestId("doc-meta");
    expect(meta.lastElementChild).toHaveTextContent("2026. 12. 15. 저장");
    expect(meta.children).toHaveLength(2);
  });

  it("저장 버튼 없이 홈과 같은 내보내기를 쓰고, 프롬프트는 선택되지 않은 채 시작한다", async () => {
    renderDetail();
    expect(screen.queryByRole("button", { name: /^저장/ })).toBeNull();
    expect(screen.getByRole("button", { name: "요약해줘" })).toHaveAttribute(
      "aria-pressed",
      "false"
    );
    fireEvent.click(screen.getByRole("button", { name: "복사하기" }));
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith(
      `# 마크다운\n\n원문: ${WIKI.url}\n\n${WIKI.markdown}`
    );
    expect(await screen.findByText("Markdown을 복사했어요")).toBeVisible();
  });

  it("삭제를 누르면 제목과 함께 되돌릴 수 없다고 묻고, 처음 포커스는 취소에 있다", async () => {
    renderDetail();
    fireEvent.click(deleteButton());

    const dialog = await screen.findByRole("alertdialog");
    expect(dialog).toHaveTextContent("이 글을 삭제할까요?");
    expect(dialog).toHaveTextContent("‘마크다운’");
    expect(dialog).toHaveTextContent("되돌릴 수 없어요");
    await waitFor(() =>
      expect(within(dialog).getByRole("button", { name: "취소" })).toHaveFocus()
    );
  });

  it("취소하면 아무것도 지우지 않고 닫는다", async () => {
    renderDetail();
    fireEvent.click(deleteButton());
    const dialog = await screen.findByRole("alertdialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "취소" }));

    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(deleteSavedArticle).not.toHaveBeenCalled();
  });

  it("삭제하면 그 글을 지우고 목록으로 가서 삭제했어요를 알린다", async () => {
    deleteSavedArticle.mockResolvedValueOnce({ ok: true });
    renderDetail();
    fireEvent.click(deleteButton());
    const dialog = await screen.findByRole("alertdialog");
    await act(async () => {
      fireEvent.click(within(dialog).getByRole("button", { name: "삭제" }));
    });

    expect(deleteSavedArticle).toHaveBeenCalledWith(ID);
    expect(nav.push).toHaveBeenCalledWith("/saved");
    expect(await screen.findByText("삭제했어요")).toBeVisible();
  });

  it("삭제에 실패하면 오류를 알리고 이 화면에 남는다", async () => {
    deleteSavedArticle.mockResolvedValueOnce({ ok: false });
    renderDetail();
    fireEvent.click(deleteButton());
    const dialog = await screen.findByRole("alertdialog");
    await act(async () => {
      fireEvent.click(within(dialog).getByRole("button", { name: "삭제" }));
    });

    expect(await screen.findByText("삭제하지 못했어요")).toBeVisible();
    expect(nav.push).not.toHaveBeenCalled();
  });
});

describe("찾을 수 없는 저장한 글", () => {
  it("글을 찾을 수 없다고 알리고 저장한 글로 돌아가게 한다", () => {
    render(<SavedArticleNotFound />);
    expect(screen.getByText("글을 찾을 수 없어요")).toBeVisible();
    expect(screen.getByText("삭제했거나 주소가 잘못됐어요.")).toBeVisible();
    expect(
      screen.getByRole("link", { name: "저장한 글로 돌아가기" })
    ).toHaveAttribute("href", "/saved");
  });
});
