import { convertUrl } from "@/lib/convert/convert";
import type { ConvertResponse } from "@/lib/convert/types";

export async function POST(request: Request) {
  const body: unknown = await request.json().catch(() => null);
  const url =
    body && typeof body === "object" && "url" in body ? body.url : undefined;
  if (typeof url !== "string") {
    return Response.json(
      { ok: false, error: "invalid" } satisfies ConvertResponse,
      { status: 400 }
    );
  }

  const response = await convertUrl(url);
  return Response.json(response, {
    status: !response.ok && response.error === "invalid" ? 400 : 200,
  });
}
