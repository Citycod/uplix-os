import { createCipheriv, createECDH, createHmac, createPrivateKey, randomBytes, sign as createSignature } from "node:crypto";

type SubscriptionKeys = { endpoint: string; p256dh: string; auth: string };

function decodeBase64Url(value: string): Buffer {
  return Buffer.from(value.replace(/-/g, "+").replace(/_/g, "/"), "base64");
}

function encodeBase64Url(value: Buffer): string {
  return value.toString("base64url");
}

function hkdf(salt: Buffer, inputKeyMaterial: Buffer, info: Buffer, length: number): Buffer {
  const pseudorandomKey = createHmac("sha256", salt).update(inputKeyMaterial).digest();
  const blocks: Buffer[] = [];
  let previous = Buffer.alloc(0);
  for (let counter = 1; Buffer.concat(blocks).length < length; counter += 1) {
    previous = createHmac("sha256", pseudorandomKey)
      .update(Buffer.concat([previous, info, Buffer.from([counter])])).digest();
    blocks.push(previous);
  }
  return Buffer.concat(blocks).subarray(0, length);
}

function vapidAuthorization(endpoint: string, publicKey: string, privateKey: string): string {
  const subject = process.env.WEB_PUSH_SUBJECT;
  if (!subject) throw new Error("WEB_PUSH_SUBJECT is not configured.");
  const privateBytes = decodeBase64Url(privateKey);
  const ecdh = createECDH("prime256v1");
  ecdh.setPrivateKey(privateBytes);
  const serverPublicKey = ecdh.getPublicKey(undefined, "uncompressed");
  const jwk = {
    kty: "EC",
    crv: "P-256",
    d: encodeBase64Url(privateBytes),
    x: encodeBase64Url(serverPublicKey.subarray(1, 33)),
    y: encodeBase64Url(serverPublicKey.subarray(33, 65)),
  };
  const key = createPrivateKey({ key: jwk, format: "jwk" });
  const audience = new URL(endpoint).origin;
  const header = encodeBase64Url(Buffer.from(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const claims = encodeBase64Url(Buffer.from(JSON.stringify({ aud: audience, exp: Math.floor(Date.now() / 1000) + 12 * 60 * 60, sub: subject })));
  const unsigned = `${header}.${claims}`;
  const signature = createSignature("sha256", Buffer.from(unsigned), { key, dsaEncoding: "ieee-p1363" });
  return `vapid t=${unsigned}.${encodeBase64Url(signature)}, k=${publicKey}`;
}

function encryptPayload(subscription: SubscriptionKeys, payload: string): Buffer {
  const userPublicKey = decodeBase64Url(subscription.p256dh);
  const authSecret = decodeBase64Url(subscription.auth);
  if (userPublicKey.length !== 65 || authSecret.length < 16) throw new Error("Invalid browser push keys.");
  const ecdh = createECDH("prime256v1");
  ecdh.generateKeys();
  const serverPublicKey = ecdh.getPublicKey(undefined, "uncompressed");
  const sharedSecret = ecdh.computeSecret(userPublicKey);
  const keyInfo = Buffer.concat([Buffer.from("WebPush: info\0"), userPublicKey, serverPublicKey]);
  const inputKeyMaterial = hkdf(authSecret, sharedSecret, keyInfo, 32);
  const salt = randomBytes(16);
  const contentKey = hkdf(salt, inputKeyMaterial, Buffer.from("Content-Encoding: aes128gcm\0"), 16);
  const nonce = hkdf(salt, inputKeyMaterial, Buffer.from("Content-Encoding: nonce\0"), 12);
  const plaintext = Buffer.concat([Buffer.from(payload), Buffer.from([2])]);
  const encryption = createCipheriv("aes-128-gcm", contentKey, nonce);
  const ciphertext = Buffer.concat([encryption.update(plaintext), encryption.final(), encryption.getAuthTag()]);
  const recordSize = Buffer.alloc(4);
  recordSize.writeUInt32BE(4096, 0);
  return Buffer.concat([salt, recordSize, Buffer.from([serverPublicKey.length]), serverPublicKey, ciphertext]);
}

export async function sendWebPush(subscription: SubscriptionKeys, payload: string): Promise<Response> {
  const publicKey = process.env.NEXT_PUBLIC_WEB_PUSH_PUBLIC_KEY;
  const privateKey = process.env.WEB_PUSH_PRIVATE_KEY;
  if (!publicKey || !privateKey) throw new Error("Web Push keys are not configured.");
  const body = encryptPayload(subscription, payload);
  const requestBody = new Uint8Array(body.length);
  requestBody.set(body);
  return fetch(subscription.endpoint, {
    method: "POST",
    headers: {
      Authorization: vapidAuthorization(subscription.endpoint, publicKey, privateKey),
      "Content-Encoding": "aes128gcm",
      "Content-Type": "application/octet-stream",
      TTL: "86400",
    },
    body: requestBody,
  });
}
