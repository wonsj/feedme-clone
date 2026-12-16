import type { Metadata } from "next";
import { Geist_Mono, Inter } from "next/font/google";
import "./globals.css";
import { InlineScript } from "@/components/inline-script";
import { SiteHeader } from "@/components/site-header";
import { THEME_INIT_SCRIPT } from "@/components/theme-toggle";
import { Toaster } from "@/components/ui/toast";
import { cn } from "@/lib/utils";

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" });

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "feedme — URL을 Markdown으로",
  description:
    "웹 페이지 본문을 Markdown으로 추출해 복사하거나 ChatGPT·Claude로 넘깁니다.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ko"
      // The init script sets the theme class before React hydrates.
      suppressHydrationWarning
      className={cn(
        "h-full",
        "antialiased",
        geistMono.variable,
        "font-sans",
        inter.variable
      )}
    >
      <head>
        <InlineScript html={THEME_INIT_SCRIPT} />
      </head>
      <body className="flex min-h-full flex-col break-keep">
        <Toaster>
          <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 pt-3 pb-10 sm:px-6">
            <SiteHeader />
            {children}
          </div>
        </Toaster>
      </body>
    </html>
  );
}
