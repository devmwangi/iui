import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";

const ALGORITHM = "aes-256-gcm";
const IV_BYTES = 12;
const KEY_BYTES = 32;

export interface EncryptedPayload {
  ciphertext: string;
  keyVersion: string;
}

export class KeyringCipher {
  private readonly keys: Map<string, Buffer>;

  constructor(
    private readonly activeKeyVersion: string,
    keysByVersion: Record<string, string>,
  ) {
    this.keys = new Map();
    for (const [version, encoded] of Object.entries(keysByVersion)) {
      const key = Buffer.from(encoded, "base64");
      if (key.byteLength !== KEY_BYTES) {
        throw new Error(`Encryption key ${version} must decode to exactly ${KEY_BYTES} bytes`);
      }
      this.keys.set(version, key);
    }
    if (!this.keys.has(activeKeyVersion)) {
      throw new Error(`Active encryption key version "${activeKeyVersion}" is missing`);
    }
  }

  encrypt(plaintext: string): EncryptedPayload {
    const key = this.keys.get(this.activeKeyVersion)!;
    const iv = randomBytes(IV_BYTES);
    const cipher = createCipheriv(ALGORITHM, key, iv);
    const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
    const authTag = cipher.getAuthTag();

    return {
      keyVersion: this.activeKeyVersion,
      ciphertext: [
        iv.toString("base64"),
        authTag.toString("base64"),
        encrypted.toString("base64"),
      ].join("."),
    };
  }

  decrypt(payload: EncryptedPayload): string {
    const key = this.keys.get(payload.keyVersion);
    if (!key) {
      throw new Error(`Unknown encryption key version "${payload.keyVersion}"`);
    }
    const parts = payload.ciphertext.split(".");
    if (parts.length !== 3) {
      throw new Error("Malformed encrypted payload");
    }
    const [ivB64, tagB64, dataB64] = parts;
    const iv = Buffer.from(ivB64!, "base64");
    const authTag = Buffer.from(tagB64!, "base64");
    const data = Buffer.from(dataB64!, "base64");

    const decipher = createDecipheriv(ALGORITHM, key, iv);
    decipher.setAuthTag(authTag);
    return Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");
  }
}

export interface GeneratedApiKey {
  plaintextKey: string;
  keyPrefix: string;
  keyHash: string;
}

export function generateProjectApiKey(): GeneratedApiKey {
  const secret = randomBytes(24).toString("base64url");
  const prefix = `iui_pk_${secret.slice(0, 8)}`;
  const plaintextKey = `iui_pk_${secret}`;
  return {
    plaintextKey,
    keyPrefix: prefix,
    keyHash: hashApiKey(plaintextKey),
  };
}

export function hashApiKey(plaintextKey: string): string {
  return createHash("sha256").update(plaintextKey, "utf8").digest("hex");
}

export function verifyApiKeyHash(plaintextKey: string, expectedHash: string): boolean {
  const actual = Buffer.from(hashApiKey(plaintextKey), "hex");
  const expected = Buffer.from(expectedHash, "hex");
  if (actual.byteLength !== expected.byteLength) {
    return false;
  }
  return timingSafeEqual(actual, expected);
}
