import { afterEach } from "vitest";

/**
 * Restores `globalThis.crypto.name` after each test: the first `Application.crypto` access
 * and `Application.setEngine` with the global WebCrypto both set it.
 */
export function restoreGlobalCryptoName() {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis.crypto, "name");

  afterEach(() => {
    Reflect.deleteProperty(globalThis.crypto, "name");
    if (descriptor) {
      Object.defineProperty(globalThis.crypto, "name", descriptor);
    }
  });
}
