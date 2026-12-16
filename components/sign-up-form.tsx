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
import { safeNextPath } from "@/lib/safe-next-path";
import { createClient } from "@/lib/supabase/client";

export function SignUpForm({ next }: { next?: string }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [repeatPassword, setRepeatPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password !== repeatPassword) {
      setError("비밀번호가 서로 달라요.");
      return;
    }
    setIsLoading(true);
    try {
      const { data, error } = await createClient().auth.signUp({
        email,
        password,
      });
      if (error) throw error;
      // Email confirmation is off for this project, so sign-up returns a
      // session. Without one the project setting has changed.
      if (!data.session) {
        throw new Error(
          "가입은 되었지만 로그인되지 않았어요. 이메일 확인 설정을 확인하세요."
        );
      }
      router.push(safeNextPath(next, "/"));
      router.refresh();
    } catch (error: unknown) {
      setError(error instanceof Error ? error.message : "가입하지 못했어요.");
      setIsLoading(false);
    }
  };

  const loginHref = next
    ? `/auth/login?next=${encodeURIComponent(next)}`
    : "/auth/login";

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">가입하기</CardTitle>
        <CardDescription>새 계정을 만듭니다.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSignUp}>
          <FieldGroup className="gap-5">
            <Field>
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
            <Field>
              <FieldLabel htmlFor="password">비밀번호</FieldLabel>
              <Input
                id="password"
                type="password"
                autoComplete="new-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </Field>
            <Field data-invalid={error ? true : undefined}>
              <FieldLabel htmlFor="repeat-password">비밀번호 확인</FieldLabel>
              <Input
                id="repeat-password"
                type="password"
                autoComplete="new-password"
                required
                value={repeatPassword}
                onChange={(e) => setRepeatPassword(e.target.value)}
              />
              {error && <FieldError>{error}</FieldError>}
            </Field>
            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? "가입 중…" : "가입하기"}
            </Button>
          </FieldGroup>
          <p className="mt-4 text-center text-sm text-muted-foreground">
            이미 계정이 있나요?{" "}
            <Link
              href={loginHref}
              className="text-foreground underline underline-offset-4"
            >
              로그인
            </Link>
          </p>
        </form>
      </CardContent>
    </Card>
  );
}
