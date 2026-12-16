import { createPrivateKey, createPublicKey, sign, verify } from "node:crypto";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve("public/registry");
const raw = readFileSync(resolve(root, "providers.json"));
const envelopePath = resolve(root, "providers.signed.json");
const pubPath = resolve(root, "signing-public.pem");
const command = process.argv[2];
if (command === "sign") {
  const keyPath = process.argv[3];
  if (!keyPath) throw new Error("Supply the path to an owner-controlled EC private key outside the repository");
  const key = createPrivateKey(readFileSync(resolve(keyPath)));
  if (key.asymmetricKeyType !== "ec" || key.asymmetricKeyDetails?.namedCurve !== "prime256v1")
    throw new Error("Use a P-256 EC key");
  const publicKey = createPublicKey(key);
  const pem = publicKey.export({ type: "spki", format: "pem" });
  if (existsSync(pubPath) && !createPublicKey(readFileSync(pubPath)).export({type:"spki",format:"der"}).equals(publicKey.export({type:"spki",format:"der"})))
    throw new Error("Signing key differs from pinned public key; perform explicit key rotation");
  const payload = { algorithm: "ECDSA-P256-SHA256", payload: raw.toString("base64"), signature: sign("sha256", raw, key).toString("base64") };
  writeFileSync(pubPath, pem);
  writeFileSync(envelopePath, JSON.stringify(payload, null, 2) + "\n");
  console.log("Registry signed. Copy only the public key to the Android trust asset; keep the private key offline.");
} else if (command === "verify") {
  const hasPublic = existsSync(pubPath), hasEnvelope = existsSync(envelopePath);
  if (hasPublic !== hasEnvelope) throw new Error("Incomplete signed registry");
  if (!hasPublic) {
    console.log("Registry signature not provisioned; fixed HTTPS origin is the current trust boundary.");
  } else {
    const envelope = JSON.parse(readFileSync(envelopePath, "utf8"));
    const payload = Buffer.from(envelope.payload, "base64");
    const key = createPublicKey(readFileSync(pubPath));
    if (envelope.algorithm !== "ECDSA-P256-SHA256" || key.asymmetricKeyType !== "ec" ||
        key.asymmetricKeyDetails?.namedCurve !== "prime256v1" || !payload.equals(raw) ||
        !verify("sha256", payload, key, Buffer.from(envelope.signature, "base64")))
      throw new Error("Registry signature missing, invalid or stale");
    console.log("Registry signature verified");
  }
} else throw new Error("Use sign <private-key-path> or verify");
