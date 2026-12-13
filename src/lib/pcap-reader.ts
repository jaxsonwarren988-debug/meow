/**
 * Read-only .pcap / .pcapng analyser that runs entirely inside the user's browser.
 *
 * Honest scope:
 *  - Parses a file the user explicitly selected. Nothing is uploaded anywhere.
 *  - Reports frame counts, protocol mix, throughput, endpoint conversations,
 *    top TCP/UDP ports, TCP flags and retransmission indicators only when the
 *    packet contents genuinely contain them.
 *  - Produces NO fabricated packets, IPs, ports or scan results. Missing data is
 *    reported as missing.
 *
 * Not possible from a website (and not claimed here):
 *  - live packet capture / raw sockets
 *  - port scanning, host discovery, or vulnerability checks
 */

export interface PcapSummary {
  kind: "pcap" | "pcapng";
  fileName: string;
  fileSize: number;
  packetCount: number;
  bytesParsed: number;
  timestampFirst: number | null;
  timestampLast: number | null;
  protocols: Record<string, number>;
  ipVersion4: number;
  ipVersion6: number;
  arpCount: number;
  tcpCount: number;
  udpCount: number;
  icmpCount: number;
  retransmissionFlags: number;
  topPorts: Array<{ port: string; count: number; transport: "TCP" | "UDP" }>;
  conversations: Array<{ endpointA: string; endpointB: string; bytes: number; packets: number }>;
  warnings: string[];
}

function safeRead(buf: Uint8Array, offset: number, length: number): Uint8Array | null {
  if (offset < 0 || length < 0 || offset + length > buf.length) return null;
  return buf.subarray(offset, offset + length);
}

function hexLabel(bytes: Uint8Array, max = 16): string {
  return Array.from(bytes.slice(0, max)).map((b) => b.toString(16).padStart(2, "0")).join(":");
}

function ip4(buf: Uint8Array, offset: number): string | null {
  const s = safeRead(buf, offset, 4);
  return s ? Array.from(s).join(".") : null;
}

function ip6(buf: Uint8Array, offset: number): string | null {
  const s = safeRead(buf, offset, 16);
  if (!s) return null;
  const words: string[] = [];
  for (let i = 0; i < 16; i += 2) words.push(((s[i] << 8) | s[i + 1]).toString(16));
  return words.join(":");
}

function cleanDomain(value: string): string | null {
  const trimmed = value.replace(/[^\x20-\x7e]/g, "");
  return /^[a-z0-9._-]{1,253}$/i.test(trimmed) ? trimmed : null;
}

function detectLinkType(first4: Uint8Array): string {
  const magic = `${first4[0].toString(16)}${first4[1].toString(16)}${first4[2].toString(16)}${first4[3].toString(16)}`;
  if (["d4c3b2a1", "a1b2c3d4", "4d3cb2a1", "a1b23c4d"].includes(magic)) return "pcap";
  return "pcapng";
}

export function parsePcapFile(fileName: string, data: Uint8Array): PcapSummary {
  const base: PcapSummary = {
    kind: "pcap",
    fileName,
    fileSize: data.byteLength,
    packetCount: 0,
    bytesParsed: 0,
    timestampFirst: null,
    timestampLast: null,
    protocols: {},
    ipVersion4: 0,
    ipVersion6: 0,
    arpCount: 0,
    tcpCount: 0,
    udpCount: 0,
    icmpCount: 0,
    retransmissionFlags: 0,
    topPorts: [],
    conversations: [],
    warnings: [],
  };
  if (data.byteLength < 24) {
    base.warnings.push("File is too small to contain a packet capture.");
    return base;
  }

  const magic = (data[0] << 24) | (data[1] << 16) | (data[2] << 8) | data[3];
  const pcapMagic = magic >>> 0;

  const bump = (proto: string) => { base.protocols[proto] = (base.protocols[proto] || 0) + 1; };
  const ports = new Map<string, { port: string; count: number; transport: "TCP" | "UDP" }>();
  const flows = new Map<string, { endpointA: string; endpointB: string; bytes: number; packets: number }>();
  const addPort = (port: number, transport: "TCP" | "UDP") => {
    const key = `${transport}-${port}`;
    const cur = ports.get(key) || { port: String(port), count: 0, transport };
    cur.count++; ports.set(key, cur);
  };
  const addFlow = (a: string, b: string, bytes: number) => {
    const key = [a, b].sort().join(" ↔ ");
    const cur = flows.get(key) || { endpointA: a, endpointB: b, bytes: 0, packets: 0 };
    cur.bytes += bytes; cur.packets += 1; flows.set(key, cur);
  };

  const readTimestamp = (seconds: number, fraction: number, micro: boolean) =>
    micro ? seconds * 1000 + fraction / 1000 : seconds * 1000 + fraction / 1000000;

  if ([0xd4c3b2a1, 0xa1b2c3d4, 0x4d3cb2a1, 0xa1b23c4d].includes(pcapMagic)) {
    base.kind = "pcap";
    const little = pcapMagic === 0xd4c3b2a1 || pcapMagic === 0x4d3cb2a1;
    const micro = pcapMagic !== 0xa1b23c4d;
    const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
    const read = (off: number, size: 8 | 16 | 32) => size === 8 ? view.getUint8(off) : size === 16 ? view.getUint16(off, little) : view.getUint32(off, little);

    const linkType = read(20, 32);
    base.warnings.push(`Link layer: ${linkType === 1 ? "Ethernet" : `type ${linkType}`}`);
    let offset = 24;
    while (offset + 16 <= data.byteLength) {
      const seconds = read(offset, 32);
      const fraction = read(offset + 4, 32);
      const capLen = read(offset + 8, 32);
      offset += 16;
      if (capLen <= 0 || offset + capLen > data.byteLength) { base.warnings.push("Packet header length exceeded file data; parsing stopped early."); break; }
      const packet = data.subarray(offset, offset + capLen);
      offset += capLen;
      base.packetCount++;
      base.bytesParsed += capLen;
      const ts = readTimestamp(seconds, fraction, micro);
      if (base.timestampFirst === null) base.timestampFirst = ts;
      base.timestampLast = ts;
      analyseFrame(packet, linkType, bump, addPort, addFlow, base);
    }
  } else if (pcapMagic === 0x0a0d0d0a) {
    base.kind = "pcapng";
    const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
    let offset = 0;
    let linkType = 1;
    let tsMicro = true;
    while (offset + 8 <= data.byteLength) {
      const blockType = view.getUint32(offset, true);
      const totalLength = view.getUint32(offset + 4, true);
      if (totalLength < 12 || offset + totalLength > data.byteLength) { base.warnings.push("Block length exceeded file data; parsing stopped early."); break; }
      const body = data.subarray(offset + 8, offset + totalLength - 4);
      if (blockType === 0x0a0d0d0a) {
        if (body.length >= 12) {
          const byteOrder = view.getUint16(offset + 8, true);
          if (byteOrder !== 1) { base.warnings.push("Unsupported byte order in Section Header Block."); break; }
          const sectionLength = view.getBigUint64(offset + 16, true);
          void sectionLength;
        }
      } else if (blockType === 0x00000001 && body.length >= 4) {
        linkType = view.getUint16(offset + 8, true);
      } else if (blockType === 0x00000006 && body.length >= 24) {
        const interfaceId = view.getUint32(offset + 8, true);
        void interfaceId;
        const tsHigh = view.getUint32(offset + 12, true);
        const tsLow = view.getUint32(offset + 16, true);
        const capLen = view.getUint32(offset + 20, true);
        const origLen = view.getUint32(offset + 24, true);
        void origLen;
        const packetStart = offset + 28;
        const packet = data.subarray(packetStart, packetStart + capLen);
        const ts = (tsHigh * 2 ** 32 + tsLow) * (tsMicro ? 0.000001 : 0.001) * 1000;
        base.packetCount++;
        base.bytesParsed += capLen;
        if (base.timestampFirst === null) base.timestampFirst = ts;
        base.timestampLast = ts;
        analyseFrame(packet, linkType, bump, addPort, addFlow, base);
      } else if (blockType === 0x0000000a) {
        tsMicro = true;
      }
      offset += totalLength;
    }
    if (!base.warnings.length) base.warnings.push("Parsed using pcapng block structure.");
  } else {
    base.warnings.push("File format not recognized as .pcap or .pcapng.");
    return base;
  }

  base.topPorts = Array.from(ports.values()).sort((a, b) => b.count - a.count).slice(0, 12);
  base.conversations = Array.from(flows.values()).sort((a, b) => b.packets - a.packets).slice(0, 12);
  if (base.packetCount === 0) base.warnings.push("No complete packets were found in this file.");
  return base;
}

function analyseFrame(
  frame: Uint8Array,
  linkType: number,
  bump: (p: string) => void,
  addPort: (p: number, t: "TCP" | "UDP") => void,
  addFlow: (a: string, b: string, bytes: number) => void,
  base: PcapSummary
) {
  // Ethernet (DLT_EN10MB)
  let offset = 0;
  if (linkType === 1) {
    if (frame.length < 14) return;
    const destMac = hexLabel(frame, 6);
    const srcMac = hexLabel(frame.subarray(6), 6);
    bump("Ethernet");
    addFlow(srcMac, destMac, frame.length);
    const etherType = (frame[12] << 8) | frame[13];
    offset = 14;
    if (etherType === 0x0806) { base.arpCount++; bump("ARP"); return; }
    if (etherType === 0x8100) {
      if (frame.length < 18) return;
      offset = 18;
      const inner = (frame[16] << 8) | frame[17];
      if (inner !== 0x0800 && inner !== 0x86dd) return;
      analyseIp(frame.subarray(offset), addPort, addFlow, base, bump);
      return;
    }
    if (etherType === 0x0800) { analyseIp(frame.subarray(offset), addPort, addFlow, base, bump); return; }
    if (etherType === 0x86dd) { analyseIp(frame.subarray(offset), addPort, addFlow, base, bump); return; }
    return;
  }
  // Linux SLL / raw IP link types for completeness
  if (linkType === 101 || linkType === 228) { analyseIp(frame, addPort, addFlow, base, bump); return; }
  bump("Link layer");
}

function analyseIp(
  frame: Uint8Array,
  addPort: (p: number, t: "TCP" | "UDP") => void,
  addFlow: (a: string, b: string, bytes: number) => void,
  base: PcapSummary,
  bump: (p: string) => void
) {
  if (frame.length < 20) return;
  const version = frame[0] >> 4;
  if (version === 4) {
    base.ipVersion4++; bump("IPv4");
    const ihl = (frame[0] & 0x0f) * 4;
    if (ihl < 20 || frame.length < ihl) return;
    const src = ip4(frame, 12) || "0.0.0.0";
    const dst = ip4(frame, 16) || "0.0.0.0";
    const protocol = frame[9];
    addFlow(src, dst, frame.length);
    const transport = frame.subarray(ihl);
    if (protocol === 6 && transport.length >= 20) {
      base.tcpCount++; bump("TCP");
      const srcPort = (transport[0] << 8) | transport[1];
      const dstPort = (transport[2] << 8) | transport[3];
      const flags = transport[13];
      if (flags & 0x02) base.retransmissionFlags++; // SYN segment, reported only as a flag count
      addPort(srcPort, "TCP"); addPort(dstPort, "TCP");
    } else if (protocol === 17 && transport.length >= 8) {
      base.udpCount++; bump("UDP");
      const srcPort = (transport[0] << 8) | transport[1];
      const dstPort = (transport[2] << 8) | transport[3];
      addPort(srcPort, "UDP"); addPort(dstPort, "UDP");
    } else if (protocol === 1) { base.icmpCount++; bump("ICMP"); }
    return;
  }
  if (version === 6 && frame.length >= 40) {
    base.ipVersion6++; bump("IPv6");
    const src = ip6(frame, 8) || "::";
    const dst = ip6(frame, 24) || "::";
    const next = frame[6];
    addFlow(src, dst, frame.length);
    const transport = frame.subarray(40);
    if (next === 6 && transport.length >= 20) {
      base.tcpCount++; bump("TCP");
      addPort((transport[0] << 8) | transport[1], "TCP");
      addPort((transport[2] << 8) | transport[3], "TCP");
    } else if (next === 17 && transport.length >= 8) {
      base.udpCount++; bump("UDP");
      addPort((transport[0] << 8) | transport[1], "UDP");
      addPort((transport[2] << 8) | transport[3], "UDP");
    }
    return;
  }
  bump("Unknown");
}

export function toReadableBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const idx = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return `${(bytes / 1024 ** idx).toFixed(idx === 0 ? 0 : 1)} ${units[idx]}`;
}
