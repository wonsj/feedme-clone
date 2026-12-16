import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { LoginForm } from "@/components/login-form";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

describe("로그인 화면 설명", () => {
  it("저장하려다 들어오면 로그인하면 보던 글을 바로 저장한다고 알린다", () => {
    render(<LoginForm next="/?resume=save" />);
    expect(
      screen.getByText("로그인하면 보던 글을 바로 저장해요.")
    ).toBeVisible();
  });

  it("그 밖에는 이메일과 비밀번호를 입력하라고 안내한다", () => {
    render(<LoginForm next="/saved" />);
    expect(screen.getByText("이메일과 비밀번호를 입력하세요.")).toBeVisible();
    expect(screen.queryByText(/보던 글을/)).toBeNull();
  });
});
