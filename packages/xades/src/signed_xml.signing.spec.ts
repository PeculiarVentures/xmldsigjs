import { describe, it, assert, beforeAll, expect } from "vitest";
import { Crypto } from "@peculiar/webcrypto";
import * as XmlCore from "xml-core";
import * as XmlDSigJs from "xmldsigjs";
import "../../core/test/config.js";
import * as XAdES from "./index.js";

describe("XAdES signing", () => {
  const cert =
    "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";

  let keys: Required<CryptoKeyPair>;
  const alg = {
    name: "RSASSA-PKCS1-v1_5",
    hash: "SHA-256",
    publicExponent: new Uint8Array([1, 0, 1]),
    modulusLength: 1024,
  };
  const xml = `<root><child>Test</child></root>`;

  beforeAll(async () => {
    const crypto = new Crypto();

    XAdES.Application.setEngine("NodeJS", crypto);

    keys = (await crypto.subtle.generateKey(alg, true, ["sign", "verify"])) as Required<CryptoKeyPair>;
  });

  it("Default signing (SigningTime, SignaturePolicyIdentifier)", async () => {
    const signature = new XAdES.SignedXml();
    await signature.Sign(alg, keys.privateKey, XAdES.Parse(xml), {
      keyValue: keys.publicKey,
      references: [
        {
          hash: "SHA-256",
          transforms: ["enveloped"],
        },
      ],
    });
    const sig = signature.toString();
    assert.equal(!!sig, true);
    const xades = new XAdES.SignedXml(XAdES.Parse(sig));
    const xmlSignature = signature.XmlSignature.GetXml();
    assert.ok(xmlSignature);
    xades.LoadXml(xmlSignature);
    assert.equal(!!xades.SignedProperties, true);
    assert.equal(!!xades.SignedProperties.SignedSignatureProperties.SigningTime, true);
    assert.equal(!!xades.SignedProperties.SignedSignatureProperties.SigningTime.Value, true);
    assert.equal(xades.SignedProperties.SignedSignatureProperties.SignaturePolicyIdentifier.IsEmpty(), true);
    assert.equal(xades.SignedProperties.SignedSignatureProperties.SignerRole.IsEmpty(), true);
    assert.equal(xades.SignedProperties.SignedSignatureProperties.SigningCertificate.IsEmpty(), true);
    assert.equal(xades.SignedProperties.SignedSignatureProperties.SignatureProductionPlace.IsEmpty(), true);
    const res = await xades.Verify();
    assert.equal(res, true, "XAdES signature is not valid");
  });

  describe("SignedProperties reference", () => {
    function getXadesReference(signedXml: XAdES.SignedXml) {
      const ref = signedXml.XmlSignature.SignedInfo.References.GetIterator().find((r) => r.Type === "http://uri.etsi.org/01903#SignedProperties");
      assert.ok(ref);
      return ref;
    }

    async function signAndLoad(options: XAdES.OptionsXAdES) {
      const signature = new XAdES.SignedXml();
      await signature.Sign(alg, keys.privateKey, XAdES.Parse(xml), {
        keyValue: keys.publicKey,
        references: [{ hash: "SHA-256", transforms: ["enveloped"] }],
        ...options,
      });
      const doc = XAdES.Parse(signature.toString());
      const signatureEl = doc.getElementsByTagNameNS("http://www.w3.org/2000/09/xmldsig#", "Signature")[0];
      const xades = new XAdES.SignedXml(doc);
      xades.LoadXml(signatureEl);
      return xades;
    }

    it("Default has no Id and no transforms", async () => {
      const xades = await signAndLoad({});
      const ref = getXadesReference(xades);
      assert.equal(ref.Id, "");
      assert.equal(ref.Transforms.Count, 0);
      assert.equal(ref.DigestMethod.Algorithm, "http://www.w3.org/2001/04/xmlenc#sha256");
      assert.isTrue(await xades.Verify());
    });

    it("Id, hash and transforms", async () => {
      const xades = await signAndLoad({
        signedPropertiesReference: {
          id: "SignedPropertiesRef",
          hash: "SHA-512",
          transforms: ["exc-c14n"],
        },
      });
      const ref = getXadesReference(xades);
      assert.equal(ref.Id, "SignedPropertiesRef");
      assert.equal(ref.DigestMethod.Algorithm, "http://www.w3.org/2001/04/xmlenc#sha512");
      assert.equal(ref.Transforms.Count, 1);
      assert.equal(ref.Transforms.Item(0)?.Algorithm, "http://www.w3.org/2001/10/xml-exc-c14n#");
      assert.isTrue(await xades.Verify());
    });

    it("Uses SHA-256 if the signing key has no hash", async () => {
      class Ed25519Signature extends XmlDSigJs.SignatureAlgorithm {
        public static fromAlgorithm(algorithm: Algorithm) {
          return algorithm.name === "Ed25519" ? new Ed25519Signature() : null;
        }

        public override algorithm = { name: "Ed25519" };
        public override namespaceURI = "http://www.w3.org/2021/04/xmldsig-more#eddsa-ed25519";
      }
      XmlDSigJs.CryptoConfig.RegisterSignatureAlgorithm(new Ed25519Signature().namespaceURI, Ed25519Signature);

      const edKeys = (await XAdES.Application.crypto.subtle.generateKey("Ed25519", false, ["sign", "verify"])) as CryptoKeyPair;
      const signature = new XAdES.SignedXml();
      await signature.Sign({ name: "Ed25519" }, edKeys.privateKey, XAdES.Parse(xml), {
        references: [{ hash: "SHA-512", transforms: ["enveloped"] }],
      });
      const ref = getXadesReference(signature);
      assert.equal(ref.DigestMethod.Algorithm, "http://www.w3.org/2001/04/xmlenc#sha256");

      const doc = XAdES.Parse(signature.toString());
      const xades = new XAdES.SignedXml(doc);
      xades.LoadXml(doc.getElementsByTagNameNS("http://www.w3.org/2000/09/xmldsig#", "Signature")[0]);
      assert.isTrue(await xades.Verify({ key: edKeys.publicKey }));
    });

    it("Rejects non-canonicalization transforms", async () => {
      await Promise.all(
        ["base64", "enveloped"].map((transform) =>
          expect(
            signAndLoad({
              signedPropertiesReference: { transforms: [transform as XAdES.OptionsSignedPropertiesTransform] },
            }),
          ).rejects.toThrow(/Unsupported transform/),
        ),
      );
    });

    it("Rejects an Id already used in the Signature", async () => {
      await expect(
        signAndLoad({
          id: "SigId",
          signedPropertiesReference: { id: "SigId" },
        }),
      ).rejects.toThrow(/already used/);
      await expect(
        signAndLoad({
          references: [{ id: "DataRef", hash: "SHA-256", transforms: ["enveloped"] }],
          signedPropertiesReference: { id: "DataRef" },
        }),
      ).rejects.toThrow(/already used/);
    });
  });

  it("Default signing with explicit policy (SigningTime, SigningCertificateV2, SignaturePolicyIdentifier)", async () => {
    const signature = new XAdES.SignedXml();
    const testDigest = "Q0copBCnj1b8G1iZw1k0NuYasMcx6QctleltspAgXlM="; // echo 'content' | openssl dgst -sha256 -binary | openssl base64 | tr -d '\n'
    const keyInfoId = "KeyInfoId001";

    signature.XmlSignature.KeyInfo.Id = keyInfoId;
    await signature.Sign(alg, keys.privateKey, XAdES.Parse(xml), {
      keyValue: keys.publicKey,
      references: [
        {
          hash: "SHA-256",
          transforms: ["enveloped"],
        },
        {
          hash: "SHA-256",
          uri: "#" + keyInfoId,
        },
      ],
      policy: {
        identifier: { value: "Identifier Value" },
        hash: { name: "SHA-256" },
        digestValue: testDigest,
      },
      signingCertificateV2: cert,
      x509: [cert],
    });
    const sig = signature.toString();
    assert.equal(!!sig, true);
    const xades = new XAdES.SignedXml(XAdES.Parse(sig));
    const xmlSignature = signature.XmlSignature.GetXml();
    assert.ok(xmlSignature);
    xades.LoadXml(xmlSignature);
    assert.equal(!!xades.SignedProperties, true);
    assert.equal(!!xades.SignedProperties.SignedSignatureProperties.SigningTime, true);
    assert.equal(!!xades.SignedProperties.SignedSignatureProperties.SigningTime.Value, true);
    assert.equal(xades.SignedProperties.SignedSignatureProperties.SignaturePolicyIdentifier.IsEmpty(), false);
    assert.equal(xades.SignedProperties.SignedSignatureProperties.SignerRole.IsEmpty(), true);
    assert.equal(xades.SignedProperties.SignedSignatureProperties.SigningCertificate.IsEmpty(), true);
    assert.equal(xades.SignedProperties.SignedSignatureProperties.SignatureProductionPlace.IsEmpty(), true);
    assert.equal(XmlCore.Convert.ToBase64(xades.SignedProperties.SignedSignatureProperties.SignaturePolicyIdentifier.SignaturePolicyId.SigPolicyHash.DigestValue), testDigest);
    const res = await xades.Verify();
    assert.equal(res, true, "XAdES signature is not valid");
  });

  it("SigningCertificate, SigningCertificateV2, SignatireProductionPlace, SignerRole", async () => {
    const signature = new XAdES.SignedXml();
    await signature.Sign(alg, keys.privateKey, XAdES.Parse(xml), {
      keyValue: keys.publicKey,
      references: [
        {
          hash: "SHA-256",
          transforms: ["enveloped"],
        },
      ],
      productionPlace: {
        country: "Country",
        state: "State",
        city: "City",
        code: "Code",
      },
      signerRole: { claimed: ["1", "2", "3"] },
      signingCertificate: cert,
      signingCertificateV2: cert,
    });
    const sig = signature.toString();
    assert.equal(!!sig, true);
    const xades = new XAdES.SignedXml(XAdES.Parse(sig));
    const xmlSignature = signature.XmlSignature.GetXml();
    assert.ok(xmlSignature);
    xades.LoadXml(xmlSignature);
    assert.equal(!!xades.SignedProperties, true);
    assert.equal(!!xades.SignedProperties.SignedSignatureProperties.SigningTime, true);
    assert.equal(!!xades.SignedProperties.SignedSignatureProperties.SigningTime.Value, true);
    assert.equal(xades.SignedProperties.SignedSignatureProperties.SignaturePolicyIdentifier.SignaturePolicyImplied, false);
    assert.equal(xades.SignedProperties.SignedSignatureProperties.SignerRole.ClaimedRoles.Count, 3);
    assert.equal(xades.SignedProperties.SignedSignatureProperties.SigningCertificate.Count, 1);
    assert.equal(xades.SignedProperties.SignedSignatureProperties.SigningCertificateV2.Count, 1);
    assert.equal(xades.SignedProperties.SignedSignatureProperties.SignatureProductionPlace.CountryName, "Country");
    assert.equal(xades.SignedProperties.SignedSignatureProperties.SignatureProductionPlace.City, "City");
    assert.equal(xades.SignedProperties.SignedSignatureProperties.SignatureProductionPlace.StateOrProvince, "State");
    assert.equal(xades.SignedProperties.SignedSignatureProperties.SignatureProductionPlace.PostalCode, "Code");
    const res = await xades.Verify();
    assert.equal(res, true, "XAdES signature is not valid");
  });
});
