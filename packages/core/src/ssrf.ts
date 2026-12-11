// Comprobaciones puras (sin red) para no escanear destinos internos. La resolución DNS se hace en servidor y worker.

type Cidr4 = readonly [number, number];

const BLOCKED_V4: readonly Cidr4[] = [
  [ipv4ToInt("0.0.0.0"), 8],
  [ipv4ToInt("10.0.0.0"), 8],
  [ipv4ToInt("100.64.0.0"), 10],
  [ipv4ToInt("127.0.0.0"), 8],
  [ipv4ToInt("169.254.0.0"), 16],
  [ipv4ToInt("172.16.0.0"), 12],
  [ipv4ToInt("192.0.0.0"), 24],
  [ipv4ToInt("192.0.2.0"), 24],
  [ipv4ToInt("192.88.99.0"), 24],
  [ipv4ToInt("192.168.0.0"), 16],
  [ipv4ToInt("198.18.0.0"), 15],
  [ipv4ToInt("198.51.100.0"), 24],
  [ipv4ToInt("203.0.113.0"), 24],
  [ipv4ToInt("224.0.0.0"), 4],
  [ipv4ToInt("240.0.0.0"), 4],
];

const BLOCKED_HOST_SUFFIXES = [".localhost", ".local", ".internal", ".intranet", ".lan", ".home.arpa", ".corp"];
const BLOCKED_HOSTS = new Set(["localhost", "metadata.google.internal", "metadata"]);

function ipv4ToInt(ip: string): number {
  return ip.split(".").reduce((acc, part) => (acc << 8) + Number(part), 0) >>> 0;
}

export function parseIpv4(value: string): number | null {
  const parts = value.split(".");
  if (parts.length !== 4) return null;
  let result = 0;
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part)) return null;
    const n = Number(part);
    if (n > 255) return null;
    result = (result << 8) + n;
  }
  return result >>> 0;
}

/** Devuelve los 8 grupos de 16 bits o null si no es IPv6 válida. Acepta IPv4 incrustada al final. */
export function parseIpv6(value: string): number[] | null {
  let input = value.toLowerCase();
  if (input.startsWith("[") && input.endsWith("]")) input = input.slice(1, -1);
  const zone = input.indexOf("%");
  if (zone !== -1) input = input.slice(0, zone);
  if (!input.includes(":")) return null;

  let tail: number[] = [];
  const lastColon = input.lastIndexOf(":");
  const maybeV4 = input.slice(lastColon + 1);
  if (maybeV4.includes(".")) {
    const v4 = parseIpv4(maybeV4);
    if (v4 === null) return null;
    tail = [(v4 >>> 16) & 0xffff, v4 & 0xffff];
    input = `${input.slice(0, lastColon + 1)}0:0`;
  }

  const halves = input.split("::");
  if (halves.length > 2) return null;
  const parseGroups = (s: string) => (s === "" ? [] : s.split(":"));
  const head = parseGroups(halves[0] ?? "");
  const rest = halves.length === 2 ? parseGroups(halves[1] ?? "") : [];
  const missing = 8 - head.length - rest.length;
  if (halves.length === 1 ? head.length !== 8 : missing < 1) return null;

  const groups = [...head, ...Array<string>(halves.length === 2 ? missing : 0).fill("0"), ...rest];
  const numbers: number[] = [];
  for (const group of groups) {
    if (!/^[0-9a-f]{1,4}$/.test(group)) return null;
    numbers.push(parseInt(group, 16));
  }
  if (tail.length === 2) {
    numbers[6] = tail[0] ?? 0;
    numbers[7] = tail[1] ?? 0;
  }
  return numbers;
}

function isBlockedV4(ip: number): boolean {
  if (ip === 0xffffffff) return true;
  return BLOCKED_V4.some(([base, bits]) => {
    const mask = bits === 0 ? 0 : (~0 << (32 - bits)) >>> 0;
    return (ip & mask) === (base & mask);
  });
}

function isBlockedV6(g: number[]): boolean {
  const [a = 0, b = 0, c = 0, d = 0, e = 0, f = 0, h = 0, i = 0] = g;
  const embeddedV4 = ((h << 16) | i) >>> 0;
  if (g.every((x) => x === 0)) return true;
  if (a === 0 && b === 0 && c === 0 && d === 0 && e === 0 && f === 0 && h === 0 && i === 1) return true;
  // ::ffff:a.b.c.d (mapeada) y ::a.b.c.d (compatible, obsoleta)
  if (a === 0 && b === 0 && c === 0 && d === 0 && e === 0 && (f === 0xffff || f === 0)) return isBlockedV4(embeddedV4);
  // 64:ff9b::/96 NAT64
  if (a === 0x64 && b === 0xff9b && c === 0 && d === 0 && e === 0 && f === 0) return isBlockedV4(embeddedV4);
  if ((a & 0xfe00) === 0xfc00) return true; // fc00::/7 ULA
  if ((a & 0xffc0) === 0xfe80) return true; // fe80::/10 enlace local
  if ((a & 0xffc0) === 0xfec0) return true; // fec0::/10 site-local
  if ((a & 0xff00) === 0xff00) return true; // multicast
  if (a === 0x2001 && b === 0x0db8) return true; // documentación
  if (a === 0x0100 && b === 0 && c === 0 && d === 0) return true; // 100::/64 descarte
  if (a === 0x2002) return isBlockedV4(((b << 16) | c) >>> 0); // 6to4
  return false;
}

/** true si la dirección IP (v4 o v6) apunta a un rango privado, local o reservado. */
export function isBlockedAddress(address: string): boolean {
  const v4 = parseIpv4(address);
  if (v4 !== null) return isBlockedV4(v4);
  const v6 = parseIpv6(address);
  if (v6 !== null) return isBlockedV6(v6);
  return true;
}

export function isIpLiteral(host: string): boolean {
  return parseIpv4(host) !== null || parseIpv6(host) !== null;
}

/** Nombres de host internos por convención (localhost, .local, .internal…). */
export function isBlockedHostname(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/\.$/, "");
  return BLOCKED_HOSTS.has(host) || BLOCKED_HOST_SUFFIXES.some((suffix) => host.endsWith(suffix));
}

export type UrlCheck = { ok: true } | { ok: false; reason: string };

const REASON_INTERNAL = "No se pueden analizar direcciones internas o privadas.";

/** Validación estática de la URL antes de resolver DNS. */
export function checkScanTarget(url: URL): UrlCheck {
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    return { ok: false, reason: "Solo se pueden analizar direcciones http o https." };
  }
  if (url.username || url.password) return { ok: false, reason: "La dirección no puede incluir usuario ni contraseña." };
  if (url.port && url.port !== "80" && url.port !== "443") {
    return { ok: false, reason: "Solo se analizan webs en los puertos estándar (80 y 443)." };
  }
  const host = url.hostname.toLowerCase().replace(/\.$/, "");
  if (isIpLiteral(host)) {
    return isBlockedAddress(host) ? { ok: false, reason: REASON_INTERNAL } : { ok: false, reason: "Introduce el dominio de la web, no una dirección IP." };
  }
  if (isBlockedHostname(host)) return { ok: false, reason: REASON_INTERNAL };
  if (!host.includes(".")) return { ok: false, reason: "Introduce un dominio completo, por ejemplo tuempresa.es." };
  return { ok: true };
}

/** Comprueba todas las IP resueltas: basta una interna para rechazar (evita DNS con respuestas mixtas). */
export function checkResolvedAddresses(addresses: readonly string[]): UrlCheck {
  if (addresses.length === 0) return { ok: false, reason: "No hemos encontrado esa web. Revisa que la dirección esté bien escrita." };
  return addresses.some(isBlockedAddress) ? { ok: false, reason: REASON_INTERNAL } : { ok: true };
}
