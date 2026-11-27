import assert from "node:assert";
import { hashPassword, comparePassword } from "../utils/password.js";
import {
  generateAccessToken,
  verifyAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
} from "../utils/jwt.js";

async function runAuthTests() {
  console.log("Running Phase 2 Auth Tests...");

  // 1. Password hashing & verification
  const password = "Secur3P@ssw0rd2026";
  const hash = await hashPassword(password);
  assert.notStrictEqual(hash, password, "Password hash must not equal plaintext");
  assert.strictEqual(hash.startsWith("$2"), true, "Hash should be bcrypt format");

  const isMatch = await comparePassword(password, hash);
  assert.strictEqual(isMatch, true, "Valid password must compare to true");

  const isWrong = await comparePassword("WrongPassword123", hash);
  assert.strictEqual(isWrong, false, "Invalid password must compare to false");
  console.log("✓ Password hashing & comparison tests passed");

  // 2. JWT Access Token
  const accessPayload = { userId: "user-test-123", email: "alex@deskab.com" };
  const accessToken = generateAccessToken(accessPayload);
  const verifiedAccess = verifyAccessToken(accessToken);
  assert.strictEqual(verifiedAccess.userId, accessPayload.userId);
  assert.strictEqual(verifiedAccess.email, accessPayload.email);
  console.log("✓ Access token generation & verification passed");

  // 3. JWT Refresh Token
  const refreshPayload = { userId: "user-test-123", tokenVersion: 1 };
  const refreshToken = generateRefreshToken(refreshPayload, true);
  const verifiedRefresh = verifyRefreshToken(refreshToken);
  assert.strictEqual(verifiedRefresh.userId, refreshPayload.userId);
  assert.strictEqual(verifiedRefresh.tokenVersion, refreshPayload.tokenVersion);
  console.log("✓ Refresh token generation & verification passed");

  console.log("All Auth Unit Tests Passed Successfully!");
}

runAuthTests().catch((err) => {
  console.error("Auth test failed:", err);
  process.exit(1);
});
