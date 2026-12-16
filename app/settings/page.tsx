import type { Metadata } from "next";
import { redirect } from "next/navigation";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";

import { ProfileForm } from "./profile-form";

export const metadata: Metadata = { title: "설정 — feedme" };

const formatTime = (iso: string) =>
  new Intl.DateTimeFormat("ko-KR", {
    dateStyle: "medium",
    timeStyle: "medium",
    timeZone: "Asia/Seoul",
  }).format(new Date(iso));

export default async function SettingsPage() {
  const supabase = await createClient();
  // proxy.ts already redirects signed-out visitors; check again here because
  // authorization must not depend on the proxy matcher alone.
  const { data: auth } = await supabase.auth.getClaims();
  const userId = auth?.claims?.sub;
  if (!userId) redirect("/auth/login?next=/settings");

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("email, display_name, created_at, updated_at")
    .eq("id", userId)
    .single();

  return (
    <main className="flex flex-col gap-6 pt-6 sm:pt-10">
      <h1 className="font-heading text-[22px] leading-tight font-semibold tracking-tight sm:text-[28px]">
        설정
      </h1>
      <Card>
        <CardHeader>
          <CardTitle>프로필</CardTitle>
          <CardDescription>표시 이름만 바꿀 수 있어요.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-6">
          {error || !profile ? (
            <p role="alert" className="text-sm text-destructive">
              프로필을 불러오지 못했어요. 잠시 뒤 다시 시도하세요.
            </p>
          ) : (
            <>
              <ProfileForm
                email={profile.email}
                displayName={profile.display_name}
              />
              <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-xs text-muted-foreground">
                <dt>가입</dt>
                <dd>
                  <time dateTime={profile.created_at}>
                    {formatTime(profile.created_at)}
                  </time>
                </dd>
                <dt>마지막 수정</dt>
                <dd>
                  <time dateTime={profile.updated_at}>
                    {formatTime(profile.updated_at)}
                  </time>
                </dd>
              </dl>
            </>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
