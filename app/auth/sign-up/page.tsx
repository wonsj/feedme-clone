import { SignUpForm } from "@/components/sign-up-form";

export default async function Page({
  searchParams,
}: PageProps<"/auth/sign-up">) {
  const { next } = await searchParams;

  return (
    <main className="flex flex-1 items-start justify-center pt-10 sm:pt-16">
      <div className="w-full max-w-sm">
        <SignUpForm next={typeof next === "string" ? next : undefined} />
      </div>
    </main>
  );
}
