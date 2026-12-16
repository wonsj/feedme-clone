// @vitest-environment node
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import {
  FetchPageError,
  fetchPage,
  isPublicAddress,
} from "@/lib/convert/fetch-page";

// The test server listens on loopback, which the real policy blocks.
// These tests allow 127.0.0.1 only and keep the real policy for the rest.
const allowTestServer = (ip: string) =>
  ip === "127.0.0.1" || isPublicAddress(ip);

let server: Server;
let base: string;

beforeAll(async () => {
  server = createServer((req, res) => {
    const path = req.url ?? "/";
    if (path === "/article") {
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
      res.end("<html><body><p>안녕하세요</p></body></html>");
    } else if (path === "/euc-kr") {
      res.writeHead(200, { "content-type": "text/html; charset=euc-kr" });
      // "한글" in EUC-KR
      res.end(Buffer.from([0xc7, 0xd1, 0xb1, 0xdb]));
    } else if (path === "/forbidden") {
      res.writeHead(403, { "content-type": "text/html" });
      res.end("no");
    } else if (path === "/json") {
      res.writeHead(200, { "content-type": "application/json" });
      res.end("{}");
    } else if (path === "/slow") {
      res.writeHead(200, { "content-type": "text/html" });
      setTimeout(() => res.end("<p>late</p>"), 2_000);
    } else if (path === "/big") {
      res.writeHead(200, { "content-type": "text/html" });
      res.end("x".repeat(2_000));
    } else if (path === "/redirect-ok") {
      res.writeHead(302, { location: "/article" });
      res.end();
    } else if (path === "/redirect-private") {
      res.writeHead(302, { location: "http://10.0.0.1/secret" });
      res.end();
    } else if (path === "/redirect-file") {
      res.writeHead(302, { location: "file:///etc/passwd" });
      res.end();
    } else {
      res.writeHead(404);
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

async function failure(promise: Promise<unknown>) {
  try {
    await promise;
  } catch (error) {
    return error;
  }
  throw new Error("expected fetchPage to fail");
}

describe("isPublicAddress", () => {
  it.each([
    "127.0.0.1",
    "10.1.2.3",
    "172.16.0.1",
    "172.31.255.255",
    "192.168.0.10",
    "169.254.169.254",
    "100.64.0.1",
    "0.0.0.0",
    "::1",
    "::",
    "fe80::1",
    "fd12:3456::1",
    "::ffff:127.0.0.1",
    "::ffff:10.0.0.1",
  ])("내부망·루프백·링크 로컬 주소 %s는 막는다", (ip) => {
    expect(isPublicAddress(ip)).toBe(false);
  });

  it.each(["93.184.215.14", "172.32.0.1", "8.8.8.8", "2606:4700::1111"])(
    "공개 주소 %s는 허용한다",
    (ip) => {
      expect(isPublicAddress(ip)).toBe(true);
    }
  );
});

describe("fetchPage", () => {
  it("HTML 페이지를 받아 최종 URL과 함께 돌려준다", async () => {
    const page = await fetchPage(`${base}/article`, {
      isAllowed: allowTestServer,
    });
    expect(page.html).toContain("안녕하세요");
    expect(page.url).toBe(`${base}/article`);
  });

  it("응답 헤더의 charset으로 본문을 디코딩한다", async () => {
    const page = await fetchPage(`${base}/euc-kr`, {
      isAllowed: allowTestServer,
    });
    expect(page.html).toBe("한글");
  });

  it("같은 공개 범위 안의 리다이렉트는 따라간다", async () => {
    const page = await fetchPage(`${base}/redirect-ok`, {
      isAllowed: allowTestServer,
    });
    expect(page.url).toBe(`${base}/article`);
  });

  it("4xx 응답은 상태 코드를 담아 실패한다", async () => {
    const error = await failure(
      fetchPage(`${base}/forbidden`, { isAllowed: allowTestServer })
    );
    expect(error).toBeInstanceOf(FetchPageError);
    expect((error as FetchPageError).status).toBe(403);
  });

  it("HTML이 아닌 응답은 실패한다", async () => {
    const error = await failure(
      fetchPage(`${base}/json`, { isAllowed: allowTestServer })
    );
    expect(error).toBeInstanceOf(FetchPageError);
  });

  it("시간 한도를 넘기면 실패한다", async () => {
    const error = await failure(
      fetchPage(`${base}/slow`, { isAllowed: allowTestServer, timeoutMs: 200 })
    );
    expect(error).toBeInstanceOf(FetchPageError);
  });

  it("크기 한도를 넘는 응답은 실패한다", async () => {
    const error = await failure(
      fetchPage(`${base}/big`, { isAllowed: allowTestServer, maxBytes: 1_000 })
    );
    expect(error).toBeInstanceOf(FetchPageError);
  });

  it("응답이 없는 서버는 실패한다", async () => {
    const error = await failure(
      fetchPage("http://127.0.0.1:1/", { isAllowed: allowTestServer })
    );
    expect(error).toBeInstanceOf(FetchPageError);
  });

  it("기본 정책은 루프백 IP 주소를 가져오지 않는다", async () => {
    const error = await failure(fetchPage(`${base}/article`));
    expect(error).toBeInstanceOf(FetchPageError);
  });

  it("기본 정책은 루프백으로 해석되는 호스트명을 가져오지 않는다", async () => {
    const port = (server.address() as AddressInfo).port;
    const error = await failure(fetchPage(`http://localhost:${port}/article`));
    expect(error).toBeInstanceOf(FetchPageError);
  });

  it("리다이렉트로 내부망 주소에 가는 요청은 막는다", async () => {
    const error = await failure(
      fetchPage(`${base}/redirect-private`, { isAllowed: allowTestServer })
    );
    expect(error).toBeInstanceOf(FetchPageError);
    expect((error as FetchPageError).message).toMatch(/blocked/i);
  });

  it("http·https가 아닌 곳으로의 리다이렉트는 막는다", async () => {
    const error = await failure(
      fetchPage(`${base}/redirect-file`, { isAllowed: allowTestServer })
    );
    expect(error).toBeInstanceOf(FetchPageError);
  });
});
