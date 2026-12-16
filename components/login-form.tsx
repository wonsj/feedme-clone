"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { RESUME_SAVE_PATH } from "@/lib/pending-save";
import { safeNextPath } from "@/lib/safe-next-path";
import { createClient } from "@/lib/supabase/client";

export function LoginForm({ next }: { next?: string }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    try {
      const { error } = await createClient().auth.signInWithPassword({
        email,
        password,
      });
      if (error) throw error;
      router.push(safeNextPath(next, "/"));
      // The header lives in the root layout, which client navigation does
      // not re-render; refresh so it picks up the new session.
      router.refresh();
    } catch (error: unknown) {
      setError(error instanceof Error ? error.message : "로그인하지 못했어요.");
      setIsLoading(false);
    }
  };

  const signUpHref = next
    ? `/auth/sign-up?next=${encodeURIComponent(next)}`
    : "/auth/sign-up";

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">로그인</CardTitle>
        <CardDescription>
          {next === RESUME_SAVE_PATH
            ? "로그인하면 보던 글을 바로 저장해요."
            : "이메일과 비밀번호를 입력하세요."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleLogin}>
          <FieldGroup className="gap-5">
            <Field data-invalid={error ? true : undefined}>
              <FieldLabel htmlFor="email">이메일</FieldLabel>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="m@example.com"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </Field>
            <Field data-invalid={error ? true : undefined}>
              <FieldLabel htmlFor="password">비밀번호</FieldLabel>
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              {error && <FieldError>{error}</FieldError>}
            </Field>
            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? "로그인 중…" : "로그인"}
            </Button>
          </FieldGroup>
          <p className="mt-4 text-center text-sm text-muted-foreground">
            계정이 없나요?{" "}
            <Link
              href={signUpHref}
              className="text-foreground underline underline-offset-4"
            >
              가입하기
            </Link>
          </p>
        </form>
      </CardContent>
    </Card>
  );
}
