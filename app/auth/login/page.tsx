import { LoginForm } from "@/components/login-form";

export default async function Page({ searchParams }: PageProps<"/auth/login">) {
  const { next } = await searchParams;

  return (
    <main className="flex flex-1 items-start justify-center pt-10 sm:pt-16">
      <div className="w-full max-w-sm">
        <LoginForm next={typeof next === "string" ? next : undefined} />
      </div>
    </main>
  );
}
