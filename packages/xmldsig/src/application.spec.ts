import { afterEach, beforeEach, describe, expect, expectTypeOf, it, vi } from "vitest";
import { Crypto } from "@peculiar/webcrypto";
import { restoreGlobalCryptoName } from "../test/global_crypto.js";

async function importApplication() {
  return (await import("./application.js")).Application;
}

describe("Application", () => {
  restoreGlobalCryptoName();

  // Import pkijs and Application after the same reset, so both use one pkijs instance
  beforeEach(() => {
    vi.resetModules();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("uses the global WebCrypto by default", async () => {
    const Application = await importApplication();

    expect(Application.crypto).toBe(globalThis.crypto);
    expect(Application.crypto.subtle).toBe(globalThis.crypto.subtle);
    expect(Application.crypto.name).toBe("W3 WebCrypto module");
    expectTypeOf(Application.crypto.name).toEqualTypeOf<string>();
  });

  it("names the global WebCrypto on first access, not on import", async () => {
    const Application = await importApplication();
    expect(globalThis.crypto).not.toHaveProperty("name");

    void Application.crypto;
    expect(globalThis.crypto).toHaveProperty("name", "W3 WebCrypto module");
  });

  it("keeps the name the global WebCrypto already has", async () => {
    Object.assign(globalThis.crypto, { name: "own" });
    const Application = await importApplication();

    expect(Application.crypto.name).toBe("own");
  });

  it.each([
    ["is frozen", Object.freeze(new Crypto())],
    ["has a read-only name", Object.defineProperty(new Crypto(), "name", { value: undefined })],
  ])("works without a name if the global WebCrypto %s", async (_, crypto) => {
    vi.stubGlobal("crypto", crypto);
    const Application = await importApplication();

    expect(Application.crypto).toBe(crypto);
    expect(Application.crypto.name).toBeUndefined();
  });

  it("doesn't change the pkijs engine on import or on first access", async () => {
    const pkijs = await import("pkijs");
    pkijs.setEngine("custom", new pkijs.CryptoEngine({ name: "custom", crypto: new Crypto() }));
    const engine = pkijs.getEngine();

    const Application = await importApplication();
    expect(pkijs.getEngine()).toBe(engine);

    expect(Application.crypto).toBe(globalThis.crypto);
    expect(pkijs.getEngine()).toBe(engine);
    expect(engine.name).toBe("custom");
  });

  it("uses the engine set by setEngine", async () => {
    const pkijs = await import("pkijs");
    const Application = await importApplication();
    const crypto = new Crypto();

    Application.setEngine("peculiar", crypto);

    expect(Application.crypto).toBe(crypto);
    expect(Application.crypto.name).toBe("peculiar");
    expect(pkijs.getEngine().name).toBe("peculiar");
  });
});
