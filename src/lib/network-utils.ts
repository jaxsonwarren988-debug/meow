const IPV4_MAX = BigInt(0xffffffff);

function ipv4ToBigInt(value: string): bigint | null {
  const parts = value.split(".");
  if (parts.length !== 4) return null;
  let result = BigInt(0);
  for (const part of parts) {
    if (!/^(0|[1-9]\d{0,2})$/.test(part)) return null;
    const octet = Number(part);
    if (octet > 255) return null;
    result = (result << BigInt(8)) | BigInt(octet);
  }
  return result;
}

function bigintToIpv4(value: bigint): string {
  return [24, 16, 8, 0].map((shift) => Number((value >> BigInt(shift)) & BigInt(255))).join(".");
}

export interface CidrResult {
  input: string;
  network: string;
  broadcast: string;
  netmask: string;
  wildcard: string;
  prefix: number;
  addressCount: bigint;
  firstHost: string;
  lastHost: string;
  usableHostCount: bigint;
}

export function calculateIpv4Cidr(input: string): CidrResult {
  const [address, rawPrefix, extra] = input.trim().split("/");
  if (!address || rawPrefix === undefined || extra !== undefined || !/^\d{1,2}$/.test(rawPrefix)) throw new Error("Enter IPv4 CIDR notation, for example 192.168.1.20/24.");
  const value = ipv4ToBigInt(address);
  if (value === null) throw new Error("Enter a valid IPv4 address with four decimal octets.");
  const prefix = Number(rawPrefix);
  if (prefix < 0 || prefix > 32) throw new Error("IPv4 prefix length must be between 0 and 32.");
  const hostBits = BigInt(32 - prefix);
  const blockSize = BigInt(1) << hostBits;
  const mask = IPV4_MAX ^ (blockSize - BigInt(1));
  const network = value & mask;
  const broadcast = network + blockSize - BigInt(1);
  const isPointToPoint = prefix === 31;
  const noHostBits = prefix === 32;
  const first = isPointToPoint || noHostBits ? network : network + BigInt(1);
  const last = isPointToPoint ? broadcast : noHostBits ? broadcast : broadcast - BigInt(1);
  const usableHostCount = noHostBits ? BigInt(1) : isPointToPoint ? BigInt(2) : blockSize - BigInt(2);
  return {
    input: `${bigintToIpv4(value)}/${prefix}`,
    network: bigintToIpv4(network),
    broadcast: bigintToIpv4(broadcast),
    netmask: bigintToIpv4(mask),
    wildcard: bigintToIpv4(IPV4_MAX ^ mask),
    prefix,
    addressCount: blockSize,
    firstHost: bigintToIpv4(first),
    lastHost: bigintToIpv4(last),
    usableHostCount,
  };
}

/** Parse a pasted HTTP status/header block without making any network request. */
export function parsePastedResponseHeaders(text: string): { statusLine: string; headers: Array<{ name: string; value: string }> } {
  if (text.length > 32_000) throw new Error("Paste no more than 32 KB of response headers.");
  const lines = text.replace(/\r\n?/g, "\n").split("\n");
  const statusLine = (lines.find((line) => /^HTTP\/\d(?:\.\d)?\s+\d{3}/i.test(line.trim())) || "").trim();
  const headers: Array<{ name: string; value: string }> = [];
  for (const line of lines) {
    if (!line.trim() || /^HTTP\/\d/i.test(line.trim())) continue;
    const colon = line.indexOf(":");
    if (colon <= 0) continue;
    const name = line.slice(0, colon).trim();
    const value = line.slice(colon + 1).trim();
    if (!/^[!#$%&'*+.^_`|~0-9A-Za-z-]{1,100}$/.test(name) || value.length > 4000) continue;
    headers.push({ name, value });
    if (headers.length >= 200) break;
  }
  return { statusLine, headers };
}
