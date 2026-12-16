import { Converter } from "@/components/converter";

export default function Home() {
  return (
    <>
      <main>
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
    </>
  );
}
