import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { config, isTradingCredentialEncryptionConfigured } from "./config.js";

export type EncryptedTradingCredential = {
  algorithm: "aes-256-gcm";
  iv: string;
  auth_tag: string;
  ciphertext: string;
};

function getEncryptionKey() {
  if (!isTradingCredentialEncryptionConfigured()) {
    throw new Error("Trading credential encryption is not configured.");
  }
  return Buffer.from(config.tradingCredentialKey, "base64");
}

export function encryptTradingCredential(plaintext: string): EncryptedTradingCredential {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", getEncryptionKey(), iv);
  const ciphertext = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  return {
    algorithm: "aes-256-gcm",
    iv: iv.toString("base64"),
    auth_tag: cipher.getAuthTag().toString("base64"),
    ciphertext: ciphertext.toString("base64")
  };
}

export function decryptTradingCredential(credential: EncryptedTradingCredential) {
  const decipher = createDecipheriv(
    "aes-256-gcm",
    getEncryptionKey(),
    Buffer.from(credential.iv, "base64")
  );
  decipher.setAuthTag(Buffer.from(credential.auth_tag, "base64"));
  return Buffer.concat([
    decipher.update(Buffer.from(credential.ciphertext, "base64")),
    decipher.final()
  ]).toString("utf8");
}
