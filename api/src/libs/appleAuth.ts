import crypto from "crypto";
import fetch from "node-fetch";

interface AppleJwk {
  kty: string;
  kid: string;
  use?: string;
  alg?: string;
  n: string;
  e: string;
}

export interface VerifiedAppleToken {
  sub: string;
  email?: string;
}

const APPLE_KEYS_URL = "https://appleid.apple.com/auth/keys";
const CACHE_TTL_MS = 60 * 60 * 1000;

let cachedKeys: AppleJwk[] = [];
let cachedAt = 0;

function base64UrlToBuffer(input: string): Buffer {
  let b64 = input.replace(/-/g, "+").replace(/_/g, "/");
  while (b64.length % 4 !== 0) {
    b64 += "=";
  }
  return Buffer.from(b64, "base64");
}

function encodeDerLength(len: number): Buffer {
  if (len < 0x80) {
    return Buffer.from([len]);
  }
  const bytes: number[] = [];
  let temp = len;
  while (temp > 0) {
    bytes.unshift(temp & 0xff);
    temp >>= 8;
  }
  return Buffer.from([0x80 | bytes.length, ...bytes]);
}

function encodeDerSequence(chunks: Buffer[]): Buffer {
  const body = Buffer.concat(chunks);
  return Buffer.concat([Buffer.from([0x30]), encodeDerLength(body.length), body]);
}

function encodeDerInteger(raw: Buffer): Buffer {
  let start = 0;
  while (start < raw.length - 1 && raw[start] === 0) {
    start++;
  }
  let normalized = raw.slice(start);
  if ((normalized[0] & 0x80) !== 0) {
    normalized = Buffer.concat([Buffer.from([0x00]), normalized]);
  }
  return Buffer.concat([Buffer.from([0x02]), encodeDerLength(normalized.length), normalized]);
}

function encodeDerBitString(payload: Buffer): Buffer {
  const body = Buffer.concat([Buffer.from([0x00]), payload]);
  return Buffer.concat([Buffer.from([0x03]), encodeDerLength(body.length), body]);
}

function rsaJwkToPem(jwk: AppleJwk): string {
  const modulus = encodeDerInteger(base64UrlToBuffer(jwk.n));
  const exponent = encodeDerInteger(base64UrlToBuffer(jwk.e));
  const rsaPublicKey = encodeDerSequence([modulus, exponent]);
  // OID 1.2.840.113549.1.1.1 (rsaEncryption) + NULL
  const algorithmId = Buffer.from("300d06092a864886f70d0101010500", "hex");
  const spki = encodeDerSequence([algorithmId, encodeDerBitString(rsaPublicKey)]);
  const b64 = spki.toString("base64").replace(/(.{64})/g, "$1\n");
  return `-----BEGIN PUBLIC KEY-----\n${b64}\n-----END PUBLIC KEY-----\n`;
}

async function fetchAppleJwks(forceRefresh = false): Promise<AppleJwk[]> {
  if (!forceRefresh && cachedKeys.length && Date.now() - cachedAt < CACHE_TTL_MS) {
    return cachedKeys;
  }
  const resp = await fetch(APPLE_KEYS_URL);
  if (!resp.ok) {
    throw new Error(`Apple JWKS HTTP ${resp.status}`);
  }
  const data = (await resp.json()) as { keys?: AppleJwk[] };
  const keys = data && data.keys;
  cachedKeys = Array.isArray(keys) ? keys : [];
  cachedAt = Date.now();
  return cachedKeys;
}

function getAllowedAudiences(): string[] {
  const envVal = process.env.APPLE_CLIENT_IDS || "com.heroesandkillers.app,com.heroesandkillers.web";
  return envVal
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

export async function verifyAppleIdentityToken(
  identityToken: string,
  expectedNonce?: string
): Promise<VerifiedAppleToken> {
  if (!identityToken || typeof identityToken !== "string") {
    throw new Error("Missing identityToken");
  }
  const parts = identityToken.split(".");
  if (parts.length !== 3) {
    throw new Error("Invalid JWT format");
  }

  const header = JSON.parse(base64UrlToBuffer(parts[0]).toString("utf8"));
  const payload = JSON.parse(base64UrlToBuffer(parts[1]).toString("utf8"));
  if (header.alg !== "RS256" || !header.kid) {
    throw new Error("Unsupported Apple JWT header");
  }

  let keys = await fetchAppleJwks(false);
  let jwk = keys.find((item) => item.kid === header.kid && item.kty === "RSA");
  if (!jwk) {
    keys = await fetchAppleJwks(true);
    jwk = keys.find((item) => item.kid === header.kid && item.kty === "RSA");
  }
  if (!jwk) {
    throw new Error("Matching Apple public key not found");
  }

  const pem = rsaJwkToPem(jwk);
  const verifier = crypto.createVerify("RSA-SHA256");
  verifier.update(`${parts[0]}.${parts[1]}`);
  verifier.end();
  const validSig = verifier.verify(pem, base64UrlToBuffer(parts[2]));
  if (!validSig) {
    throw new Error("Invalid Apple token signature");
  }

  if (payload.iss !== "https://appleid.apple.com") {
    throw new Error("Invalid Apple issuer");
  }
  const allowedAudiences = getAllowedAudiences();
  const tokenAudiences = Array.isArray(payload.aud)
    ? payload.aud.map((a: any) => String(a))
    : payload.aud
      ? [String(payload.aud)]
      : [];
  if (!tokenAudiences.some((aud) => allowedAudiences.indexOf(aud) !== -1)) {
    throw new Error("Invalid Apple audience");
  }
  if (expectedNonce) {
    const tokenNonce = typeof payload.nonce === "string" ? payload.nonce : "";
    const hashedExpected = crypto.createHash("sha256").update(expectedNonce).digest("hex");
    if (tokenNonce !== expectedNonce && tokenNonce !== hashedExpected) {
      throw new Error("Invalid Apple nonce");
    }
  }
  if (!payload.exp || Number(payload.exp) * 1000 <= Date.now()) {
    throw new Error("Expired Apple token");
  }
  if (!payload.sub || typeof payload.sub !== "string") {
    throw new Error("Missing Apple subject");
  }

  return {
    sub: payload.sub,
    email: typeof payload.email === "string" ? payload.email : undefined,
  };
}
