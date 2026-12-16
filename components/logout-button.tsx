"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";

export function LogoutButton() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

  const logout = async () => {
    setIsLoading(true);
    await createClient().auth.signOut();
    router.push("/");
    // Re-render the server layout so the header shows the signed-out state.
    router.refresh();
    setIsLoading(false);
  };

  return (
    <Button variant="ghost" size="sm" onClick={logout} disabled={isLoading}>
      로그아웃
    </Button>
  );
}
