/** 변환 결과: metadata plus body Markdown. Empty strings mean "not provided". */
export type ConvertResult = {
  url: string;
  title: string;
  author: string;
  site: string;
  domain: string;
  published: string;
  markdown: string;
};

export type ConvertError = "invalid" | "fetch" | "empty";

export type ConvertResponse =
  | { ok: true; result: ConvertResult }
  | { ok: false; error: ConvertError; status?: number };
