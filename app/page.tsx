import { Converter } from "@/components/converter";
import { ThemeToggle } from "@/components/theme-toggle";

export default function Home() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 pt-3 pb-10 sm:px-6">
      <header className="flex items-center justify-between border-b pt-2 pb-4">
        <div className="flex items-center gap-2 text-base font-semibold tracking-tight">
          <span
            aria-hidden="true"
            className="grid size-7 place-items-center rounded-md bg-primary font-mono text-[13px] text-primary-foreground"
          >
            md
          </span>
          feedme
        </div>
        <ThemeToggle />
      </header>

      <main className="flex-1">
        <div className="flex flex-col gap-2 pt-6 pb-4 sm:pt-10 sm:pb-5">
          <h1 className="font-heading text-[22px] leading-tight font-semibold tracking-tight text-balance sm:text-[28px]">
            웹 페이지를 LLM이 읽기 좋은 Markdown으로
          </h1>
          <p className="text-sm text-pretty text-muted-foreground sm:text-[15px]">
            URL을 붙여넣으면 본문만 추려 Markdown으로 바꿔요. 복사하거나
            ChatGPT·Claude로 바로 넘길 수 있어요.
          </p>
        </div>
        <Converter />
      </main>

      <footer className="mt-10 border-t pt-4 text-xs text-muted-foreground">
        로그인이 필요하거나 자바스크립트로만 그려지는 페이지는 본문을 가져오지 못할
        수 있어요.
      </footer>
    </div>
  );
}
