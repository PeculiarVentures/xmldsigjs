import { afterEach, describe, it, assert, vi } from "vitest";
import { Crypto } from "@peculiar/webcrypto";
import * as asn1js from "asn1js";
import * as pkijs from "pkijs";
import { Convert } from "xml-core";
// Not "../test/config.js": it calls setEngine, and the native cases cover the default engine
import "../../core/test/config.js";
import { restoreGlobalCryptoName } from "../test/global_crypto.js";
import * as xmldsig from "./index.js";

const native = globalThis.crypto;
const peculiar = new Crypto();
const algorithms = [
  { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256", publicExponent: new Uint8Array([1, 0, 1]), modulusLength: 2048 },
  { name: "ECDSA", hash: "SHA-256", namedCurve: "P-256" },
];

async function createCertificate(crypto: globalThis.Crypto, keys: CryptoKeyPair): Promise<Uint8Array<ArrayBuffer>> {
  const engine = new pkijs.CryptoEngine({ name: "certificate", crypto });
  const cert = new pkijs.Certificate();
  cert.version = 2;
  cert.serialNumber = new asn1js.Integer({ value: 1 });
  const name = new pkijs.AttributeTypeAndValue({ type: "2.5.4.3", value: new asn1js.Utf8String({ value: "Test" }) });
  cert.issuer.typesAndValues.push(name);
  cert.subject.typesAndValues.push(name);
  cert.notBefore.value = new Date(2020, 0, 1);
  cert.notAfter.value = new Date(2040, 0, 1);
  await cert.subjectPublicKeyInfo.importKey(keys.publicKey, engine);
  await cert.sign(keys.privateKey, "SHA-256", engine);
  return new Uint8Array(cert.toSchema(true).toBER(false));
}

describe("X509Data with different xmldsigjs and pkijs engines", () => {
  restoreGlobalCryptoName();

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  // This and the native cases use the default engine, so they must run before setEngine is called
  it("imports certificate keys if the global WebCrypto has a read-only name that isn't a string", async () => {
    const crypto = Object.defineProperty(new Crypto(), "name", { value: 42 });
    vi.stubGlobal("crypto", crypto);
    assert.strictEqual<globalThis.Crypto>(xmldsig.Application.crypto, crypto);

    for (const algorithm of algorithms) {
      const keys = (await crypto.subtle.generateKey(algorithm, true, ["sign", "verify"])) as CryptoKeyPair;
      const cert = new xmldsig.X509Certificate(await createCertificate(crypto, keys));

      assert.equal((await cert.exportKey(algorithm)).algorithm.name, algorithm.name);
      assert.equal((await cert.exportKey()).algorithm.name, algorithm.name);
    }
  });

  for (const [xmlName, xmlCrypto] of [["native", native] as const, ["peculiar", peculiar] as const]) {
    for (const [pkiName, pkiCrypto] of [["native", native] as const, ["peculiar", peculiar] as const]) {
      for (const algorithm of algorithms) {
        it(`xmldsigjs ${xmlName}, pkijs ${pkiName}, ${algorithm.name}`, async () => {
          if (xmlCrypto !== native) {
            xmldsig.Application.setEngine(xmlName, xmlCrypto);
          }
          assert.strictEqual(xmldsig.Application.crypto, xmlCrypto);
          pkijs.setEngine("custom", new pkijs.CryptoEngine({ name: "custom", crypto: pkiCrypto }));
          const pkiEngine = pkijs.getEngine();

          const keys = (await xmlCrypto.subtle.generateKey(algorithm, true, ["sign", "verify"])) as CryptoKeyPair;
          const raw = await createCertificate(xmlCrypto, keys);
          const signedXml = new xmldsig.SignedXml();
          await signedXml.Sign(algorithm, keys.privateKey, xmldsig.Parse("<root>test</root>"), {
            x509: [Convert.ToBase64(raw)],
            references: [{ hash: "SHA-256", transforms: ["enveloped"] }],
          });

          const doc = xmldsig.Parse(signedXml.toString());
          const parsed = new xmldsig.SignedXml(doc);
          parsed.LoadXml(doc.getElementsByTagNameNS("http://www.w3.org/2000/09/xmldsig#", "Signature")[0]);
          assert.isTrue(await parsed.Verify());

          // Without an algorithm, exportKey uses separate RSA and EC branches
          const key = await new xmldsig.X509Certificate(raw).exportKey();
          const spki = await xmlCrypto.subtle.exportKey("spki", key);
          assert.deepEqual(new Uint8Array(spki), new Uint8Array(await xmlCrypto.subtle.exportKey("spki", keys.publicKey)));

          assert.strictEqual(pkijs.getEngine(), pkiEngine);
          assert.equal(pkiEngine.name, "custom");
        });
      }
    }
  }
});
