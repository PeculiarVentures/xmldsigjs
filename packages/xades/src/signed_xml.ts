import * as XmlCore from "xml-core";
import * as XmlDSigJs from "xmldsigjs";
import type { OptionsSign } from "xmldsigjs";
import * as XAdES from "./xml/index.js";

const XADES_REFERENCE_TYPE = "http://uri.etsi.org/01903#SignedProperties";
const SIGNED_PROPERTIES_TRANSFORMS = [XmlDSigJs.XmlDsigC14NTransform, XmlDSigJs.XmlDsigC14NWithCommentsTransform, XmlDSigJs.XmlDsigExcC14NTransform, XmlDSigJs.XmlDsigExcC14NWithCommentsTransform];

export interface OptionsSignerRole {
  claimed?: string[];
  certified?: string[];
}

export interface OptionsProductionPlace {
  city?: string;
  state?: string;
  code?: string;
  country?: string;
}

export interface OptionsNoticeReference {
  organization: string;
  noticeNumbers: number[];
}

export interface OptionsPolicyUserNotice {
  noticeRef?: OptionsNoticeReference;
  explicitText?: string;
}

export interface OptionsPolicyIdentifier {
  qualifier?: XAdES.IdentifierQualifier;
  value: string;
  description?: string;
  references?: string[];
}

export interface OptionsPolicyId {
  identifier: OptionsPolicyIdentifier;
  transforms?: XmlDSigJs.OptionsSignTransform[];
  hash: AlgorithmIdentifier;
  digestValue?: string;
  qualifiers?: (OptionsPolicyUserNotice | string)[];
}

export interface OptionsSigningTime {
  /**
   * Signing time value. Default value if now
   */
  value?: Date;

  /**
   * Format of the signing time. Default format is ISO
   */
  format?: string;
}

export interface OptionsSigningCertificate {
  certificate: string;
  digestAlgorithm?: AlgorithmIdentifier;
}

export interface OptionsSigningCertificateV2 {
  certificate: string;
  digestAlgorithm?: AlgorithmIdentifier;
}

/**
 * Canonicalization transforms allowed on the SignedProperties Reference
 */
export type OptionsSignedPropertiesTransform = "c14n" | "exc-c14n" | "c14n-com" | "exc-c14n-com";

export interface OptionsSignedPropertiesReference {
  /**
   * Id of Reference. Must be unique within the signature
   */
  id?: string;
  /**
   * Hash algorithm. Default is the hash algorithm of the signing key or sign algorithm, or SHA-256 if neither has one
   */
  hash?: AlgorithmIdentifier;
  /**
   * List of canonicalization transforms
   */
  transforms?: OptionsSignedPropertiesTransform[];
}

export interface OptionsXAdES extends OptionsSign {
  /**
   * Sets a certificate of signer for signature. Optional
   */
  signingCertificate?: string | OptionsSigningCertificate;

  /**
   * Sets a certificate of signer for signature. Optional
   */
  signingCertificateV2?: string | OptionsSigningCertificateV2;

  /**
   * Sets signing time options
   */
  signingTime?: OptionsSigningTime;

  policy?: OptionsPolicyId | boolean;
  productionPlace?: OptionsProductionPlace;
  signerRole?: OptionsSignerRole;

  /**
   * Sets options of the Reference to SignedProperties
   */
  signedPropertiesReference?: OptionsSignedPropertiesReference;
}

export class SignedXml extends XmlDSigJs.SignedXml {
  protected properties: XAdES.QualifyingProperties | null = null;

  get Properties(): XAdES.QualifyingProperties | null {
    return this.properties;
  }

  get SignedProperties(): XAdES.SignedProperties {
    if (!this.Properties) {
      throw new XmlCore.XmlError(XmlCore.XE.XML_EXCEPTION, "Properties is empty");
    }

    return this.Properties.SignedProperties;
  }

  get UnsignedProperties(): XAdES.UnsignedProperties {
    if (!this.Properties) {
      throw new XmlCore.XmlError(XmlCore.XE.XML_EXCEPTION, "Properties is empty");
    }

    return this.Properties.UnsignedProperties;
  }

  /**
   * Creates an instance of SignedXml.
   *
   * @param {(Document | Element)} [node]
   * @param {Crypto} [crypto] Crypto provider. Default is from Application
   */
  constructor(node?: Document | Element, crypto?: Crypto) {
    super(node, crypto);

    this.CreateQualifyingProperties();
  }

  // #region Public methods

  public override LoadXml(value: Element | string) {
    super.LoadXml(value as string);

    let properties: XAdES.QualifyingProperties | null = null;

    this.XmlSignature.ObjectList.Some((item) => {
      if (item.Element) {
        // Looking for <QualifyingProperties>
        for (let i = 0; i < item.Element.childNodes.length; i++) {
          const node = item.Element.childNodes.item(i);

          if (node.nodeType === XmlCore.XmlNodeType.Element && (node as Element).localName === XAdES.XmlXades.ElementNames.QualifyingProperties) {
            properties = XAdES.QualifyingProperties.LoadXml(node as Element);

            return true;
          }
        }
      }

      return false;
    });

    this.properties = properties;
  }

  public override async Sign(algorithm: Algorithm, key: CryptoKey, data: Document | XmlDSigJs.DigestReferenceSource, options?: OptionsXAdES, crypto?: Crypto) {
    return super.Sign(algorithm, key, data, options, crypto);
  }

  // #endregion

  // #region Protected methods

  protected CreateQualifyingProperties() {
    if (this.Properties) {
      throw new XmlCore.XmlError(XmlCore.XE.XML_EXCEPTION, "Cannot create QualifyingProperties cause current signature has got one. You must create CounterSignature");
    }

    const rnd = XmlDSigJs.resolveCrypto(this.crypto).getRandomValues(new Uint8Array(6));
    const id = XmlCore.Convert.ToHex(rnd);

    this.XmlSignature.Id ||= `id-${id}`;
    const dataObject = new XAdES.DataObject();

    dataObject.QualifyingProperties.Target = `#${this.XmlSignature.Id}`;
    dataObject.QualifyingProperties.SignedProperties.Id ||= `xades-${this.XmlSignature.Id}`;

    this.properties = dataObject.QualifyingProperties;
    this.XmlSignature.ObjectList.Add(dataObject);
  }

  /**
   * Throws if the given Id is already used by the Signature or one of its child elements
   */
  protected AssertUniqueId(signature: XmlDSigJs.Signature, id: string) {
    const used: string[] = [signature.Id, signature.SignedInfo.Id, signature.KeyInfo.Id];
    if (this.Properties) {
      used.push(this.Properties.Id, this.Properties.SignedProperties.Id);
    }
    signature.SignedInfo.References.ForEach((ref) => {
      used.push(ref.Id);
    });
    signature.ObjectList.ForEach((obj) => {
      used.push(obj.Id);
    });
    if (used.includes(id)) {
      throw new XmlCore.XmlError(XmlCore.XE.XML_EXCEPTION, `Id '${id}' is already used in the Signature`);
    }
  }

  protected override async ApplySignOptions(signature: XmlDSigJs.Signature, algorithm: Algorithm, key: CryptoKey, options: OptionsXAdES, crypto?: Crypto) {
    await super.ApplySignOptions(signature, algorithm, key, options, crypto);
    if (this.Properties) {
      const sigProps = this.Properties.SignedProperties.SignedSignatureProperties;

      // #region Add SigningTime
      sigProps.SigningTime.Value = new Date();
      if (options.signingTime) {
        if (options.signingTime.value) {
          sigProps.SigningTime.Value = options.signingTime.value;
        }

        if (options.signingTime.format) {
          sigProps.SigningTime.Format = options.signingTime.format;
        }
      }
      // #endregion

      // Add reference for SignedProperties
      const refOptions = options.signedPropertiesReference ?? {};
      const signingAlg = XmlCore.assign({}, algorithm, key.algorithm);
      // Keys without a hash, such as Ed25519, use SHA-256 like other references
      const xadesRefHash = refOptions.hash ?? signingAlg.hash ?? "SHA-256";
      const xadesRef = new XmlDSigJs.Reference();

      if (refOptions.id) {
        this.AssertUniqueId(signature, refOptions.id);
        xadesRef.Id = refOptions.id;
      }
      xadesRef.Type = XADES_REFERENCE_TYPE;
      xadesRef.Uri = `#${this.Properties.SignedProperties.Id}`;
      xadesRef.DigestMethod.Algorithm = XmlDSigJs.CryptoConfig.GetHashAlgorithm(xadesRefHash).namespaceURI;
      if (refOptions.transforms && refOptions.transforms.length) {
        const transforms = new XmlDSigJs.Transforms();
        refOptions.transforms.forEach((transform) => {
          const resolved = this.ResolveTransform(transform);
          if (!SIGNED_PROPERTIES_TRANSFORMS.some((t) => resolved instanceof t)) {
            throw new XmlCore.XmlError(XmlCore.XE.XML_EXCEPTION, `Unsupported transform '${transform}' for SignedProperties Reference. Only canonicalization transforms are allowed`);
          }
          transforms.Add(resolved);
        });
        xadesRef.Transforms = transforms;
      }

      signature.SignedInfo.References.Add(xadesRef);

      await this.ApplySigningCertificate(options.signingCertificate, crypto);
      await this.ApplySigningCertificateV2(options.signingCertificateV2, crypto);
      await this.ApplySignaturePolicyIdentifier(options.policy, crypto);
      this.ApplySignatureProductionPlace(options.productionPlace);
      this.ApplySignerRoles(options.signerRole);
    }
  }

  protected async ApplySigningCertificate(value?: string | OptionsSigningCertificate, crypto?: Crypto) {
    if (this.Properties && value) {
      const options: OptionsSigningCertificate = typeof value === "string" ? { certificate: value } : value;

      if (!options.digestAlgorithm) {
        options.digestAlgorithm = "SHA-256"; // set default alg if required
      }

      const raw = XmlCore.Convert.FromBase64(options.certificate);
      const cert = new XmlDSigJs.X509Certificate(raw);

      const ssp = this.Properties.SignedProperties.SignedSignatureProperties;

      if (ssp.SigningCertificate.Count) {
        throw new XmlCore.XmlError(XmlCore.XE.XML_EXCEPTION, "Signature can contain only one SigningCertificate");
      }

      const signingCertificate = new XAdES.Cert();

      signingCertificate.IssuerSerial.X509IssuerName = cert.Issuer;
      signingCertificate.IssuerSerial.X509SerialNumber = cert.SerialNumber;

      const alg = XmlDSigJs.CryptoConfig.GetHashAlgorithm(options.digestAlgorithm);

      signingCertificate.CertDigest.DigestMethod.Algorithm = alg.namespaceURI;
      signingCertificate.CertDigest.DigestValue = new Uint8Array(await cert.Thumbprint(alg.algorithm.name, crypto));

      this.Properties.SignedProperties.SignedSignatureProperties.SigningCertificate.Add(signingCertificate);
    }
  }

  protected async ApplySigningCertificateV2(value?: string | OptionsSigningCertificateV2, crypto?: Crypto) {
    if (this.Properties && value) {
      const options: OptionsSigningCertificate = typeof value === "string" ? { certificate: value } : value;

      if (!options.digestAlgorithm) {
        options.digestAlgorithm = "SHA-256"; // set default alg if required
      }

      const raw = XmlCore.Convert.FromBase64(options.certificate);
      const cert = new XmlDSigJs.X509Certificate(raw);

      const ssp = this.Properties.SignedProperties.SignedSignatureProperties;

      if (ssp.SigningCertificateV2.Count) {
        throw new XmlCore.XmlError(XmlCore.XE.XML_EXCEPTION, "Signature can contain only one SigningCertificateV2");
      }

      const signingCertificate = new XAdES.CertV2();
      // TODO: base64 encoded DER of IssuerSerial as defined by IETF RFC 5035
      // signingCertificate.IssuerSerial

      const alg = XmlDSigJs.CryptoConfig.GetHashAlgorithm(options.digestAlgorithm);

      signingCertificate.CertDigest.DigestMethod.Algorithm = alg.namespaceURI;
      signingCertificate.CertDigest.DigestValue = new Uint8Array(await cert.Thumbprint(alg.algorithm.name, crypto));

      this.Properties.SignedProperties.SignedSignatureProperties.SigningCertificateV2.Add(signingCertificate);
    }
  }

  protected async ApplySignaturePolicyIdentifier(options?: OptionsPolicyId | boolean, crypto?: Crypto) {
    if (this.Properties) {
      const ssp = this.Properties.SignedProperties.SignedSignatureProperties;

      if (options && typeof options === "object") {
        const policyId = new XAdES.SignaturePolicyId();

        policyId.SigPolicyId = new XAdES.SigPolicyId();
        policyId.SigPolicyId.Identifier = new XAdES.Identifier();
        if (options.identifier.qualifier) {
          policyId.SigPolicyId.Identifier.Qualifier = options.identifier.qualifier;
        }

        policyId.SigPolicyId.Identifier.Value = options.identifier.value;
        if (options.identifier.description) {
          policyId.SigPolicyId.Description = options.identifier.description;
        }

        if (options.identifier.references) {
          policyId.SigPolicyId.DocumentationReferences = new XAdES.DocumentationReferences();
          options.identifier.references.forEach((referenceValue) => {
            const reference = new XAdES.DocumentationReference();

            reference.Uri = referenceValue;
            policyId.SigPolicyId.DocumentationReferences.Add(reference);
          });
        }

        if (options.transforms && options.transforms.length) {
          policyId.Transforms = new XmlDSigJs.Transforms();
          options.transforms.forEach((transform) => {
            policyId.Transforms.Add(this.ResolveTransform(transform));
          });
        }

        policyId.SigPolicyHash = new XAdES.SigPolicyHash();
        policyId.SigPolicyHash.DigestMethod = new XmlDSigJs.DigestMethod();
        const digestAlgorithm = XmlDSigJs.CryptoConfig.GetHashAlgorithm(options.hash);

        policyId.SigPolicyHash.DigestMethod.Algorithm = digestAlgorithm.namespaceURI;
        if (options.digestValue) {
          policyId.SigPolicyHash.DigestValue = XmlCore.Convert.FromBase64(options.digestValue);
        } else {
          const identifierDoc = policyId.SigPolicyId.Identifier.GetXml()?.cloneNode(true) as Element;

          this.CopyNamespaces(identifierDoc, identifierDoc, true);
          this.InjectNamespaces(this.GetSignatureNamespaces(), identifierDoc, true);
          let identifierContent: any = null;

          if (policyId.Transforms && policyId.Transforms.Count) {
            identifierContent = this.ApplyTransforms(policyId.Transforms, identifierDoc);
          } else {
            const c14n = new XmlDSigJs.XmlDsigC14NTransform();

            c14n.LoadInnerXml(identifierDoc);
            identifierContent = c14n.GetOutput();
          }

          policyId.SigPolicyHash.DigestValue = await digestAlgorithm.Digest(identifierContent, crypto);
        }

        if (options.qualifiers) {
          policyId.SigPolicyQualifiers = new XAdES.SigPolicyQualifiers();
          options.qualifiers.forEach((qualifierValue) => {
            const container = new XAdES.SigPolicyQualifier();

            if (typeof qualifierValue === "string") {
              const qualifier = new XAdES.SPURI();

              qualifier.Value = qualifierValue;
              container.Add(qualifier);
            } else {
              const qualifier = new XAdES.SPUserNotice();

              if (qualifierValue.explicitText) {
                qualifier.ExplicitText = qualifierValue.explicitText;
              }

              if (qualifierValue.noticeRef) {
                qualifier.NoticeRef = new XAdES.NoticeReference();
                qualifier.NoticeRef.Organization = qualifierValue.noticeRef.organization;
                qualifier.NoticeRef.NoticeNumbers = new XAdES.IntegerList();
                if (qualifierValue.noticeRef.noticeNumbers) {
                  qualifierValue.noticeRef.noticeNumbers.forEach((numberValue) => {
                    const noticeNumber = new XAdES.Integer();

                    noticeNumber.Value = numberValue;
                    qualifier.NoticeRef.NoticeNumbers.Add(noticeNumber);
                  });
                }
              }

              container.Add(qualifier);
            }

            policyId.SigPolicyQualifiers.Add(container);
          });
        }

        ssp.SignaturePolicyIdentifier.SignaturePolicyId = policyId;
        ssp.SignaturePolicyIdentifier.SignaturePolicyImplied = false;
      } else if (options) {
        ssp.SignaturePolicyIdentifier.SignaturePolicyImplied = true;
      }
    }
  }

  protected ApplySignatureProductionPlace(options?: OptionsProductionPlace) {
    if (this.Properties && options) {
      const ssp = this.Properties.SignedProperties.SignedSignatureProperties;

      if (options.city) {
        ssp.SignatureProductionPlace.City = options.city;
      }

      if (options.code) {
        ssp.SignatureProductionPlace.PostalCode = options.code;
      }

      if (options.country) {
        ssp.SignatureProductionPlace.CountryName = options.country;
      }

      if (options.state) {
        ssp.SignatureProductionPlace.StateOrProvince = options.state;
      }
    }
  }

  protected ApplySignerRoles(options?: OptionsSignerRole) {
    if (this.Properties && options) {
      const ssp = this.Properties.SignedProperties.SignedSignatureProperties;

      if (options.claimed) {
        options.claimed.forEach((role) => {
          const claimedRole = new XAdES.ClaimedRole();

          claimedRole.Value = role;
          ssp.SignerRole.ClaimedRoles.Add(claimedRole);
        });
      }

      if (options.certified) {
        options.certified.forEach((role) => {
          const certifiedRole = new XAdES.CertifiedRole();

          certifiedRole.Encoding = "der";
          certifiedRole.Value = XmlCore.Convert.FromBase64(role);
          ssp.SignerRole.CertifiedRoles.Add(certifiedRole);
        });
      }
    }
  }

  protected async VerifySigningCertificate(crypto?: Crypto) {
    crypto ||= this.crypto;
    let x509: XmlDSigJs.X509Certificate | null = null;

    if (this.XmlSignature && this.Properties) {
      const ssp = this.Properties.SignedProperties.SignedSignatureProperties;

      if (ssp.SigningCertificate.Count !== 1) {
        throw new XmlCore.XmlError(XmlCore.XE.XML_EXCEPTION, "Signature has got wrong amount of SigningCertificate, MUST be one");
      }

      // find certificate by Thumbprint
      const alg = XmlDSigJs.CryptoConfig.GetHashAlgorithm("SHA-256");
      // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
      const signingCertificate = ssp.SigningCertificate.Item(0)!;
      const b64CertDigest = XmlCore.Convert.ToBase64(signingCertificate.CertDigest.DigestValue);
      const keyInfos = this.XmlSignature.KeyInfo;

      for (let i = 0; i < keyInfos.Count, !x509; i++) {
        const item = keyInfos.Item(i);

        if (item instanceof XmlDSigJs.KeyInfoX509Data) {
          const certs = item.Certificates;

          for (let j = 0; j < certs.length, !x509; j++) {
            const cert = certs[j];

            if (!cert) {
              continue;
            }

            const hash = new Uint8Array(await cert.Thumbprint(alg.algorithm as any, crypto));
            const b64Hash = XmlCore.Convert.ToBase64(hash);

            if (b64Hash === b64CertDigest) {
              x509 = cert;
            }
          }
        }
      }

      if (!(x509 && x509.Issuer === signingCertificate.IssuerSerial.X509IssuerName && x509.SerialNumber === signingCertificate.IssuerSerial.X509SerialNumber)) {
        throw new XmlCore.XmlError(XmlCore.XE.XML_EXCEPTION, "SigningCertificate not found");
      }
    }

    return x509;
  }

  // #endregion
}
