// @vitest-environment node
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { POST } from "@/app/api/convert/route";
import { convertUrl } from "@/lib/convert/convert";
import { isPublicAddress } from "@/lib/convert/fetch-page";

const allowTestServer = (ip: string) =>
  ip === "127.0.0.1" || isPublicAddress(ip);

let server: Server;
let base: string;

beforeAll(async () => {
  server = createServer((req, res) => {
    if (req.url === "/post") {
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
      res.end(`<html><head><title>테스트 글</title></head><body><article>
        <h1>테스트 글</h1><p>본문 첫 문단입니다. 충분히 긴 문장을 넣어서 본문으로 인식되게 합니다.</p>
        <p>두 번째 문단도 있습니다. 내용이 이어집니다.</p></article></body></html>`);
    } else if (req.url === "/spa") {
      res.writeHead(200, { "content-type": "text/html" });
      res.end(`<html><body><div id="root"></div></body></html>`);
    } else {
      res.writeHead(500);
      res.end();
    }
  });
  await new Promise<void>((resolve) =>
    server.listen(0, "127.0.0.1", () => resolve())
  );
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

afterAll(() => {
  server.closeAllConnections();
  server.close();
});

describe("convertUrl", () => {
  it("페이지를 가져와 변환 결과를 돌려준다", async () => {
    const response = await convertUrl(`${base}/post`, {
      isAllowed: allowTestServer,
    });
    expect(response.ok).toBe(true);
    if (!response.ok) return;
    expect(response.result.title).toBe("테스트 글");
    expect(response.result.markdown).toContain("본문 첫 문단입니다.");
  });

  it("본문이 비어 있으면 empty 오류를 돌려준다", async () => {
    expect(
      await convertUrl(`${base}/spa`, { isAllowed: allowTestServer })
    ).toEqual({ ok: false, error: "empty" });
  });

  it("5xx 응답은 상태 코드와 함께 fetch 오류를 돌려준다", async () => {
    expect(
      await convertUrl(`${base}/broken`, { isAllowed: allowTestServer })
    ).toEqual({ ok: false, error: "fetch", status: 500 });
  });

  it("웹 주소가 아니면 invalid 오류를 돌려준다", async () => {
    expect(await convertUrl("블로그 글")).toEqual({
      ok: false,
      error: "invalid",
    });
  });
});

describe("POST /api/convert", () => {
  const post = (body: unknown) =>
    POST(
      new Request("http://localhost/api/convert", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      })
    );

  it("내부망 주소는 가져오지 않고 fetch 오류로 처리한다", async () => {
    for (const url of [
      "http://localhost/",
      "http://127.0.0.1/",
      "http://10.0.0.1/",
      "http://192.168.0.1/",
      "http://169.254.169.254/latest/meta-data",
    ]) {
      const response = await post({ url });
      expect(await response.json()).toEqual({ ok: false, error: "fetch" });
    }
  });

  it("url이 없는 요청은 400 invalid로 답한다", async () => {
    const response = await post({});
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ ok: false, error: "invalid" });
  });
});
