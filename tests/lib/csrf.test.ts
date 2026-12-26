import { describe, expect, it } from "bun:test";
import { isSameOriginRequest } from "../../src/lib/csrf";

const hostUrl = "https://leaderboard.example";

describe("isSameOriginRequest", () => {
  it("accepts a matching Origin header", () => {
    expect(
      isSameOriginRequest({ origin: hostUrl, referer: null }, hostUrl),
    ).toBe(true);
  });

  it("accepts a matching Referer when Origin is absent", () => {
    expect(
      isSameOriginRequest(
        { origin: null, referer: `${hostUrl}/leaderboard` },
        hostUrl,
      ),
    ).toBe(true);
  });

  it("rejects a cross-site Origin", () => {
    expect(
      isSameOriginRequest(
        { origin: "https://attacker.example", referer: null },
        hostUrl,
      ),
    ).toBe(false);
  });

  it("rejects a cross-site Referer", () => {
    expect(
      isSameOriginRequest(
        { origin: null, referer: "https://attacker.example/leaderboard" },
        hostUrl,
      ),
    ).toBe(false);
  });

  it("rejects requests without Origin or Referer", () => {
    expect(isSameOriginRequest({ origin: null, referer: null }, hostUrl)).toBe(
      false,
    );
  });

  it("rejects an opaque Origin", () => {
    expect(
      isSameOriginRequest({ origin: "null", referer: null }, hostUrl),
    ).toBe(false);
  });

  it("requires every supplied origin header to match", () => {
    expect(
      isSameOriginRequest(
        { origin: hostUrl, referer: "https://attacker.example/" },
        hostUrl,
      ),
    ).toBe(false);
  });
});
