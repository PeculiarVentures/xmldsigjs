import { beforeEach, describe, expect, expectTypeOf, it, vi } from "vitest";
import { Crypto } from "@peculiar/webcrypto";

async function importApplication() {
  return (await import("./application.js")).Application;
}

describe("Application", () => {
  // Import pkijs and Application after the same reset, so both use one pkijs instance
  beforeEach(() => {
    vi.resetModules();
  });

  it("uses the global WebCrypto by default", async () => {
    const Application = await importApplication();

    expect(Application.crypto).toBe(globalThis.crypto);
    expect(Application.crypto.subtle).toBe(globalThis.crypto.subtle);
    expect(Application.crypto.name).toBeUndefined();
    expectTypeOf(Application.crypto.name).toEqualTypeOf<string | undefined>();
  });

  it("doesn't change the global WebCrypto or the pkijs engine on import", async () => {
    const pkijs = await import("pkijs");
    const crypto = new Crypto();
    pkijs.setEngine("custom", new pkijs.CryptoEngine({ name: "custom", crypto }));

    await importApplication();

    expect(Object.keys(globalThis.crypto)).not.toContain("name");
    expect(pkijs.getEngine().name).toBe("custom");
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
