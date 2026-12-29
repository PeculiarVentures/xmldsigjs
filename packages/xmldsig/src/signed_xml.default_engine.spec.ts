import { describe, it, assert, expect } from "vitest";
// Not "../test/config.js": it calls setEngine, and this spec covers the default engine
import "../../core/test/config.js";
import { restoreGlobalCryptoName } from "../test/global_crypto.js";
import * as xmldsig from "./index.js";

describe("SignedXml with the default engine", () => {
  restoreGlobalCryptoName();

  it("signs and verifies XML with the built-in WebCrypto", async () => {
    assert.strictEqual(xmldsig.Application.crypto, globalThis.crypto);

    const algorithm = { name: "ECDSA", namedCurve: "P-256", hash: "SHA-256" };
    const keys = await globalThis.crypto.subtle.generateKey(algorithm, false, ["sign", "verify"]);
    const signedXml = new xmldsig.SignedXml();
    await signedXml.Sign(algorithm, keys.privateKey, xmldsig.Parse("<root><data>Hello</data></root>"), {
      keyValue: keys.publicKey,
      references: [{ hash: "SHA-256", transforms: ["enveloped", "c14n"] }],
    });
    const xml = signedXml.toString();

    async function verify(text: string) {
      const doc = xmldsig.Parse(text);
      const parsed = new xmldsig.SignedXml(doc);
      parsed.LoadXml(doc.getElementsByTagNameNS("http://www.w3.org/2000/09/xmldsig#", "Signature")[0]);
      return parsed.Verify();
    }

    assert.isTrue(await verify(xml));
    await expect(verify(xml.replace("Hello", "Bye"))).rejects.toThrow("Invalid digest");
  });
});
