import { describe, expect, it } from "vitest";
import { checkResolvedAddresses, checkScanTarget, isBlockedAddress, parseIpv6 } from "./ssrf";

describe("isBlockedAddress", () => {
  it.each([
    "127.0.0.1",
    "10.1.2.3",
    "172.16.0.1",
    "172.31.255.255",
    "192.168.1.10",
    "169.254.169.254",
    "100.64.0.1",
    "0.0.0.0",
    "224.0.0.1",
    "255.255.255.255",
    "198.18.0.1",
    "::1",
    "::",
    "fe80::1",
    "fd12:3456::1",
    "ff02::1",
    "::ffff:127.0.0.1",
    "::ffff:7f00:1",
    "64:ff9b::a9fe:a9fe",
    "2002:c0a8:0101::1",
    "2001:db8::1",
    "no-es-ip",
  ])("bloquea %s", (address) => {
    expect(isBlockedAddress(address)).toBe(true);
  });

  it.each(["8.8.8.8", "93.184.216.34", "172.32.0.1", "2a00:1450:4003:80b::200e", "2606:4700::6810:84e5"])(
    "permite %s",
    (address) => {
      expect(isBlockedAddress(address)).toBe(false);
    },
  );
});

describe("parseIpv6", () => {
  it("expande la notación abreviada", () => {
    expect(parseIpv6("2001:db8::1")).toEqual([0x2001, 0xdb8, 0, 0, 0, 0, 0, 1]);
  });
  it("rechaza formatos inválidos", () => {
    expect(parseIpv6("1::2::3")).toBeNull();
    expect(parseIpv6("12345::")).toBeNull();
  });
});

describe("checkScanTarget", () => {
  const check = (raw: string) => checkScanTarget(new URL(raw));

  it("acepta dominios públicos en puertos estándar", () => {
    expect(check("https://tuempresa.es/")).toEqual({ ok: true });
    expect(check("http://www.tuempresa.es:80/contacto")).toEqual({ ok: true });
  });

  it.each([
    "http://localhost/",
    "http://app.localhost/",
    "http://servidor.internal/",
    "http://nas.local/",
    "http://127.0.0.1/",
    "http://2130706433/",
    "http://[::1]/",
    "http://169.254.169.254/latest/meta-data",
    "https://tuempresa.es:8443/",
    "ftp://tuempresa.es/",
  ])("rechaza %s", (raw) => {
    expect(check(raw).ok).toBe(false);
  });

  it("pide un dominio en vez de una IP pública", () => {
    const result = check("http://8.8.8.8/");
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toMatch(/dominio/);
  });
});

describe("checkResolvedAddresses", () => {
  it("rechaza si cualquiera de las IP es interna", () => {
    expect(checkResolvedAddresses(["93.184.216.34", "10.0.0.5"]).ok).toBe(false);
  });
  it("rechaza dominios que no resuelven", () => {
    expect(checkResolvedAddresses([]).ok).toBe(false);
  });
  it("acepta IP públicas", () => {
    expect(checkResolvedAddresses(["93.184.216.34"])).toEqual({ ok: true });
  });
});
