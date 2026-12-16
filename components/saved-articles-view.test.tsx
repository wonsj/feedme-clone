import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import {
  SavedArticlesLoadError,
  SavedArticlesView,
} from "@/components/saved-articles-view";
import type { SavedArticleSummary } from "@/lib/saved-articles";

const refresh = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh, push: vi.fn() }),
}));

const ARTICLES: SavedArticleSummary[] = [
  {
    id: "0b6f1c3e-6a0f-4d7e-9a43-6f1f2d1c9a01",
    title: "마크다운",
    site: "위키백과",
    domain: "ko.wikipedia.org",
    savedAt: "2026-12-15T03:00:00+00:00",
  },
  {
    id: "4c2d9e7a-1b3f-4a5e-8c6d-2e9f0a1b3c02",
    title: "PostgreSQL 인덱스, 언제 만들고 언제 지울까",
    site: "",
    domain: "news.hada.io",
    savedAt: "2026-11-20T09:00:00+00:00",
  },
];

describe("저장한 글 목록", () => {
  it("제목 옆에 저장한 글 개수를 보여 준다", () => {
    render(<SavedArticlesView articles={ARTICLES} />);
    expect(
      screen.getByRole("heading", { level: 1, name: "저장한 글" })
    ).toBeVisible();
    expect(screen.getByText("2개")).toBeVisible();
  });

  it("받은 순서대로 항목마다 제목, 사이트·도메인, 저장 날짜를 보여 주고 저장한 글 보기로 연결한다", () => {
    render(<SavedArticlesView articles={ARTICLES} />);
    const items = screen.getAllByRole("listitem");
    expect(items).toHaveLength(2);

    const first = within(items[0]).getByRole("link");
    expect(first).toHaveAttribute("href", `/saved/${ARTICLES[0].id}`);
    expect(first).toHaveTextContent("마크다운");
    expect(first).toHaveTextContent("위키백과 · ko.wikipedia.org");
    expect(first).toHaveTextContent("2026. 12. 15.");
    expect(within(items[1]).getByRole("link")).toHaveTextContent(
      "PostgreSQL 인덱스, 언제 만들고 언제 지울까"
    );
  });

  it("사이트 이름이 없거나 도메인과 같으면 도메인만 보여 준다", () => {
    render(
      <SavedArticlesView
        articles={[
          ARTICLES[1],
          { ...ARTICLES[0], id: "x", site: "ko.wikipedia.org" },
        ]}
      />
    );
    const [noSite, sameSite] = screen.getAllByRole("link");
    expect(noSite).toHaveTextContent("news.hada.io");
    expect(noSite).not.toHaveTextContent("·");
    expect(sameSite).not.toHaveTextContent("ko.wikipedia.org · ko.wikipedia.org");
  });

  it("저장한 글이 없으면 빈 상태와 홈으로 가는 글 변환하러 가기를 보여 준다", () => {
    render(<SavedArticlesView articles={[]} />);
    expect(screen.getByText("아직 저장한 글이 없어요")).toBeVisible();
    expect(
      screen.getByText("변환한 글에서 저장을 누르면 여기에 모여요.")
    ).toBeVisible();
    expect(
      screen.getByRole("link", { name: "글 변환하러 가기" })
    ).toHaveAttribute("href", "/");
    expect(screen.queryByText("0개")).toBeNull();
  });

  it("목록을 불러오지 못하면 경고와 다시 시도를 보여 주고, 다시 시도는 목록을 다시 읽는다", () => {
    render(<SavedArticlesLoadError />);
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("저장한 글을 불러오지 못했어요");
    fireEvent.click(within(alert).getByRole("button", { name: "다시 시도" }));
    expect(refresh).toHaveBeenCalled();
  });
});
