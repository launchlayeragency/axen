import {
  createCipheriv,
  createDecipheriv,
  createHash,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";

function encryptionKey() {
  const secret = process.env.LICENSE_ENCRYPTION_KEY ?? process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) throw new Error("Account encryption requires a 32-character encryption key");
  return createHash("sha256").update(secret).digest();
}

export function encryptSecret(value: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const ciphertext = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  return `${iv.toString("base64")}.${cipher.getAuthTag().toString("base64")}.${ciphertext.toString("base64")}`;
}

export function decryptSecret(value: string) {
  const [encodedIv, encodedTag, encodedCiphertext] = value.split(".");
  if (!encodedIv || !encodedTag || !encodedCiphertext) throw new Error("Encrypted secret is malformed");
  const decipher = createDecipheriv("aes-256-gcm", encryptionKey(), Buffer.from(encodedIv, "base64"));
  decipher.setAuthTag(Buffer.from(encodedTag, "base64"));
  return Buffer.concat([
    decipher.update(Buffer.from(encodedCiphertext, "base64")),
    decipher.final(),
  ]).toString("utf8");
}

const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

export function createTotpSecret(length = 20) {
  const bytes = randomBytes(length);
  let bits = "";
  for (const byte of bytes) bits += byte.toString(2).padStart(8, "0");
  let secret = "";
  for (let index = 0; index + 5 <= bits.length; index += 5) {
    secret += alphabet[Number.parseInt(bits.slice(index, index + 5), 2)];
  }
  return secret;
}

function decodeBase32(value: string) {
  const cleaned = value.toUpperCase().replace(/[^A-Z2-7]/g, "");
  let bits = "";
  for (const character of cleaned) {
    bits += alphabet.indexOf(character).toString(2).padStart(5, "0");
  }
  const bytes: number[] = [];
  for (let index = 0; index + 8 <= bits.length; index += 8) {
    bytes.push(Number.parseInt(bits.slice(index, index + 8), 2));
  }
  return Buffer.from(bytes);
}

export function verifyTotp(secret: string, code: string, timestamp = Date.now()) {
  if (!/^\d{6}$/.test(code)) return false;
  const counter = Math.floor(timestamp / 30000);
  for (const offset of [-1, 0, 1]) {
    const buffer = Buffer.alloc(8);
    buffer.writeBigUInt64BE(BigInt(counter + offset));
    const digest = createHmac("sha1", decodeBase32(secret)).update(buffer).digest();
    const position = digest[digest.length - 1] & 15;
    const binary =
      ((digest[position] & 127) << 24) |
      ((digest[position + 1] & 255) << 16) |
      ((digest[position + 2] & 255) << 8) |
      (digest[position + 3] & 255);
    const candidate = (binary % 1000000).toString().padStart(6, "0");
    const candidateBuffer = Buffer.from(candidate);
    const codeBuffer = Buffer.from(code);
    if (candidateBuffer.length === codeBuffer.length && timingSafeEqual(candidateBuffer, codeBuffer)) return true;
  }
  return false;
}

export function totpOtpUri(secret: string, accountName: string) {
  const issuer = "AXENTRALAB";
  const label = encodeURIComponent(`${issuer}:${accountName}`);
  return `otpauth://totp/${label}?secret=${secret}&issuer=${encodeURIComponent(issuer)}&digits=6&period=30`;
}
