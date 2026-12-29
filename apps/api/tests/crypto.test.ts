import { randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import { KeyringCipher, generateProjectApiKey, verifyApiKeyHash } from "../src/security/crypto.js";

describe("KeyringCipher", () => {
  it("encrypts and decrypts secrets across key rotation", () => {
    const keyV1 = randomBytes(32).toString("base64");
    const keyV2 = randomBytes(32).toString("base64");

    const cipherV1 = new KeyringCipher("v1", { v1: keyV1 });
    const encrypted = cipherV1.encrypt("sk-test-secret-value");

    expect(encrypted.keyVersion).toBe("v1");
    expect(encrypted.ciphertext).not.toContain("sk-test-secret-value");

    const cipherV2 = new KeyringCipher("v2", { v1: keyV1, v2: keyV2 });
    expect(cipherV2.decrypt(encrypted)).toBe("sk-test-secret-value");

    const encryptedV2 = cipherV2.encrypt("sk-rotated");
    expect(encryptedV2.keyVersion).toBe("v2");
    expect(cipherV2.decrypt(encryptedV2)).toBe("sk-rotated");
  });

  it("rejects malformed ciphertext", () => {
    const keyV1 = randomBytes(32).toString("base64");
    const cipher = new KeyringCipher("v1", { v1: keyV1 });
    expect(() => cipher.decrypt({ keyVersion: "v1", ciphertext: "not-valid" })).toThrow();
  });
});

describe("generateProjectApiKey", () => {
  it("generates hashed keys verified in constant time", () => {
    const generated = generateProjectApiKey();
    expect(generated.plaintextKey.startsWith(generated.keyPrefix)).toBe(true);
    expect(verifyApiKeyHash(generated.plaintextKey, generated.keyHash)).toBe(true);
    expect(verifyApiKeyHash("iui_pk_wrong", generated.keyHash)).toBe(false);
  });
});
