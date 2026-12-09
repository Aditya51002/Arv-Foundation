const {
  createResetToken,
  hashToken,
  isValidTokenFormat,
  safeCompareHashes,
} = require("../utils/resetToken");

describe("resetToken helper", () => {
  it("generates a 64-hex-character token, deterministic hash, and expiresAt ~ now + minutes", () => {
    const before = Date.now();
    const minutes = 30;
    const { token, tokenHash, expiresAt } = createResetToken(minutes);
    const after = Date.now();

    expect(token).toMatch(/^[a-f0-9]{64}$/);
    expect(isValidTokenFormat(token)).toBe(true);
    expect(tokenHash).not.toBe(token);
    expect(tokenHash).toMatch(/^[a-f0-9]{64}$/);
    expect(hashToken(token)).toBe(tokenHash);
    expect(hashToken(token)).toBe(hashToken(token));

    const expectedMin = before + minutes * 60 * 1000;
    const expectedMax = after + minutes * 60 * 1000;
    expect(expiresAt.getTime()).toBeGreaterThanOrEqual(expectedMin);
    expect(expiresAt.getTime()).toBeLessThanOrEqual(expectedMax);
  });

  it("rejects malformed tokens in isValidTokenFormat", () => {
    expect(isValidTokenFormat("")).toBe(false);
    expect(isValidTokenFormat("abc123")).toBe(false);
    expect(isValidTokenFormat("A".repeat(64))).toBe(false);
    expect(isValidTokenFormat("g".repeat(64))).toBe(false);
    expect(isValidTokenFormat(null)).toBe(false);
  });

  it("compares equal-length hashes in constant time", () => {
    const { tokenHash } = createResetToken(15);
    expect(safeCompareHashes(tokenHash, tokenHash)).toBe(true);
    expect(safeCompareHashes(tokenHash, "0".repeat(64))).toBe(false);
    expect(safeCompareHashes(tokenHash, "short")).toBe(false);
  });
});
