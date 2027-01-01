import "server-only";
// Reads a web page someone typed in. Without this, a made-up address could
// point our own server at private machines on its network.

import { lookup } from "node:dns/promises";
import { BlockList, isIPv4 } from "node:net";

const MAX = 2_000_000;
const inside = new BlockList();
for (const [net, bits] of [["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16], ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15], ["224.0.0.0", 3]] as const) inside.addSubnet(net, bits, "ipv4");

/** Is this an address on the open internet? IPv6 is only the public 2000::/3 block, minus the ones that wrap an IPv4 address. */
function isPublic(ip: string): boolean {
  if (isIPv4(ip)) return !inside.check(ip, "ipv4");
  return /^[23][0-9a-f]{3}:/i.test(ip) && !/^(2002|2001:0{0,4}):/i.test(ip);
}

export async function fetchPage(raw: string, init: RequestInit = {}): Promise<string> {
  let url = new URL(raw);
  for (let hop = 0; hop < 4; hop++) {
    if (!/^https?:$/.test(url.protocol) || (url.port && url.port !== "80" && url.port !== "443") || url.username) throw new Error("Not a web address we can read");
    const found = await lookup(url.hostname.replace(/^\[|\]$/g, ""), { all: true });
    if (!found.length || !found.every((a) => isPublic(a.address))) throw new Error("Not a public web address");
    const res = await fetch(url, { ...init, redirect: "manual", signal: AbortSignal.timeout(10_000) });
    const next = res.status >= 300 && res.status < 400 ? res.headers.get("location") : null;
    if (next) {
      await res.body?.cancel();
      url = new URL(next, url);
      continue;
    }
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const parts: Uint8Array[] = [];
    let size = 0;
    const reader = res.body?.getReader();
    while (reader) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      parts.push(value);
      if (size > MAX) {
        await reader.cancel();
        break;
      }
    }
    return Buffer.concat(parts).toString("utf8");
  }
  throw new Error("Too many redirects");
}
