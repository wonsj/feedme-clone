import Link from "next/link";

import { LogoutButton } from "@/components/logout-button";
import { ThemeToggle } from "@/components/theme-toggle";
import { buttonVariants } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";

// Keep link semantics: Button's render prop would expose these as buttons.
const navLink = buttonVariants({ variant: "ghost", size: "sm" });

export async function SiteHeader() {
  const supabase = await createClient();
  // getClaims() verifies the JWT, so the header never trusts a forged cookie.
  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims);

  return (
    <header className="flex items-center justify-between border-b pt-2 pb-4">
      <Link
        href="/"
        className="flex items-center gap-2 text-base font-semibold tracking-tight"
      >
        <span
          aria-hidden="true"
          className="grid size-7 place-items-center rounded-md bg-primary font-mono text-[13px] text-primary-foreground"
        >
          md
        </span>
        feedme
      </Link>
      <nav aria-label="계정" className="flex items-center gap-1">
        {signedIn ? (
          <>
            <Link href="/saved" className={navLink}>
              저장한 글
            </Link>
            <Link href="/settings" className={navLink}>
              설정
            </Link>
            <LogoutButton />
          </>
        ) : (
          <Link href="/auth/login" className={navLink}>
            로그인
          </Link>
        )}
        <ThemeToggle />
      </nav>
    </header>
  );
}
