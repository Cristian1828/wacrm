import { afterEach, describe, expect, it, vi } from "vitest";
import { listMessageTemplates } from "./meta-api";

function jsonResponse(body: unknown, ok = true, status = 200): Response {
  return { ok, status, json: async () => body, text: async () => JSON.stringify(body) } as unknown as Response;
}

afterEach(() => vi.unstubAllGlobals());

describe("listMessageTemplates", () => {
  it("maps name, language, status and category, following paging", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        jsonResponse({
          data: [{ name: "renovar", language: "es", status: "APPROVED", category: "UTILITY" }],
          paging: { next: "https://graph.facebook.com/next-page" },
        }),
      )
      .mockResolvedValueOnce(
        jsonResponse({
          data: [{ name: "prueba", language: "es", status: "APPROVED", category: "MARKETING" }],
        }),
      );
    vi.stubGlobal("fetch", fetchMock);

    const out = await listMessageTemplates({ wabaId: "123", accessToken: "tok" });

    expect(out).toEqual([
      { name: "renovar", language: "es", status: "APPROVED", category: "UTILITY" },
      { name: "prueba", language: "es", status: "APPROVED", category: "MARKETING" },
    ]);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[0][0]).toContain("/123/message_templates?fields=name,language,status,category");
    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe("Bearer tok");
  });

  it("throws when Meta answers with an error", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(jsonResponse({ error: { message: "bad token" } }, false, 401)),
    );
    await expect(listMessageTemplates({ wabaId: "1", accessToken: "x" })).rejects.toThrow();
  });
});
