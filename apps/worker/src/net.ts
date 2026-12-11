import { checkResolvedAddresses, checkScanTarget, isBlockedAddress, isBlockedHostname, isIpLiteral } from "@conforma/core";
import { lookup } from "node:dns/promises";
import { SCAN_ERRORS, ScanError } from "./errors";

export interface NetPolicy {
  /** Solo para tests contra servidores locales. */
  allowPrivate: boolean;
}

/** Valida la URL y todas sus IP resueltas. Lanza ScanError con mensaje para el usuario. */
export async function assertPublicTarget(url: URL, policy: NetPolicy): Promise<void> {
  if (policy.allowPrivate) return;
  const staticCheck = checkScanTarget(url);
  if (!staticCheck.ok) throw new ScanError(staticCheck.reason);

  let addresses: string[];
  try {
    addresses = (await lookup(url.hostname, { all: true, verbatim: true })).map((entry) => entry.address);
  } catch (cause) {
    throw new ScanError(SCAN_ERRORS.unreachable, { cause });
  }
  const resolved = checkResolvedAddresses(addresses);
  if (!resolved.ok) throw new ScanError(resolved.reason);
}

/**
 * Filtro para cada petición del navegador: bloquea destinos internos aunque los pida la propia web
 * (redirecciones, iframes, recursos), cacheando la resolución por host.
 */
export function createRequestGuard(policy: NetPolicy) {
  const cache = new Map<string, Promise<boolean>>();

  return function isAllowed(rawUrl: string): Promise<boolean> {
    if (policy.allowPrivate) return Promise.resolve(true);
    let url: URL;
    try {
      url = new URL(rawUrl);
    } catch {
      return Promise.resolve(false);
    }
    if (url.protocol === "data:" || url.protocol === "blob:") return Promise.resolve(true);
    if (url.protocol !== "http:" && url.protocol !== "https:") return Promise.resolve(false);

    const host = url.hostname.replace(/^\[|\]$/g, "");
    if (isIpLiteral(host)) return Promise.resolve(!isBlockedAddress(host));

    let verdict = cache.get(host);
    if (!verdict) {
      verdict = (async () => {
        if (isBlockedHostname(host)) return false;
        try {
          const entries = await lookup(host, { all: true, verbatim: true });
          return checkResolvedAddresses(entries.map((e) => e.address)).ok;
        } catch {
          return false;
        }
      })();
      cache.set(host, verdict);
    }
    return verdict;
  };
}
