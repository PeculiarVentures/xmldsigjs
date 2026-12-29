import { XE, XmlError } from "xml-core";
import { type ISignatureAlgorithm, SignatureAlgorithm } from "../algorithm.js";
import { SHA1, SHA256, SHA384, SHA512 } from "./rsa_hash.js";

export const ECDSA = "ECDSA";

export const ECDSA_SHA1_NAMESPACE = "http://www.w3.org/2001/04/xmldsig-more#ecdsa-sha1";
export const ECDSA_SHA256_NAMESPACE = "http://www.w3.org/2001/04/xmldsig-more#ecdsa-sha256";
export const ECDSA_SHA384_NAMESPACE = "http://www.w3.org/2001/04/xmldsig-more#ecdsa-sha384";
export const ECDSA_SHA512_NAMESPACE = "http://www.w3.org/2001/04/xmldsig-more#ecdsa-sha512";

interface EcdsaHashedKeyAlgorithm extends Algorithm {
  hash: Algorithm;
}

function fromAlgorithm(alg: EcdsaHashedKeyAlgorithm): ISignatureAlgorithm | null {
  if (alg.name.toUpperCase() === ECDSA.toUpperCase()) {
    // Unlike RSA and HMAC keys, an ECDSA key has no hash
    if (!alg.hash) {
      throw new XmlError(XE.NULL_PARAM, ECDSA, "hash");
    }
    switch (alg.hash.name.toUpperCase()) {
      case SHA1:
        return new EcdsaSha1();
      case SHA256:
        return new EcdsaSha256();
      case SHA384:
        return new EcdsaSha384();
      case SHA512:
        return new EcdsaSha512();
    }
  }
  return null;
}

export class EcdsaSha1 extends SignatureAlgorithm {
  public static fromAlgorithm(alg: EcdsaHashedKeyAlgorithm): ISignatureAlgorithm | null {
    return fromAlgorithm(alg);
  }

  public override algorithm: any = {
    name: ECDSA,
    hash: {
      name: SHA1,
    },
  };

  public override namespaceURI = ECDSA_SHA1_NAMESPACE;
}

export class EcdsaSha256 extends SignatureAlgorithm {
  public static fromAlgorithm(alg: EcdsaHashedKeyAlgorithm): ISignatureAlgorithm | null {
    return fromAlgorithm(alg);
  }

  public override algorithm: any = {
    name: ECDSA,
    hash: {
      name: SHA256,
    },
  };

  public override namespaceURI = ECDSA_SHA256_NAMESPACE;
}

export class EcdsaSha384 extends SignatureAlgorithm {
  public static fromAlgorithm(alg: EcdsaHashedKeyAlgorithm): ISignatureAlgorithm | null {
    return fromAlgorithm(alg);
  }

  public override algorithm: any = {
    name: ECDSA,
    hash: {
      name: SHA384,
    },
  };

  public override namespaceURI = ECDSA_SHA384_NAMESPACE;
}

export class EcdsaSha512 extends SignatureAlgorithm {
  public static fromAlgorithm(alg: EcdsaHashedKeyAlgorithm): ISignatureAlgorithm | null {
    return fromAlgorithm(alg);
  }

  public override algorithm: any = {
    name: ECDSA,
    hash: {
      name: SHA512,
    },
  };

  public override namespaceURI = ECDSA_SHA512_NAMESPACE;
}
