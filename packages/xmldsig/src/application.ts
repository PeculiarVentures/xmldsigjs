import { CryptoEngine, setEngine } from "pkijs";
import { XE, XmlError } from "xml-core";

export interface CryptoEx extends Crypto {
  /** Engine name passed to `Application.setEngine`, or the name of the default engine */
  name: string;
}

// Not exported from the package
export const DEFAULT_ENGINE_NAME = "W3 WebCrypto module";

let engineCrypto: CryptoEx | null = null;

export class Application {
  /**
   * Sets crypto engine for the current Application
   * @param  {string} name
   * @param  {Crypto} crypto
   * @returns void
   */
  public static setEngine(name: string, crypto: Crypto): void {
    engineCrypto = Object.assign(crypto, { name });
    setEngine(name, new CryptoEngine({ name, crypto }));
  }

  /**
   * Gets the crypto module from the Application.
   * Defaults to the global WebCrypto (the browser's one, or the built-in one in Node.js)
   * when no engine has been set. The first access sets the `name` of that global object
   * if it doesn't have one
   */
  public static get crypto(): CryptoEx {
    if (engineCrypto) {
      return engineCrypto;
    }

    // Don't call setEngine for the default: it would replace an engine the application has already set for pkijs
    const crypto = globalThis.crypto as CryptoEx | undefined;
    if (!crypto) {
      throw new XmlError(XE.CRYPTOGRAPHIC_NO_MODULE);
    }
    if (typeof crypto.name !== "string") {
      // Unlike an assignment, Reflect.set doesn't throw if the object is frozen or its name is read-only:
      // the engine still works, only without the name
      Reflect.set(crypto, "name", DEFAULT_ENGINE_NAME);
    }
    return crypto;
  }

  public static isNodePlugin(): boolean {
    return typeof self === "undefined" && typeof window === "undefined";
  }
}
