"use client";

import { useRef, useState } from "react";
import { inspectExternalUrl } from "@/lib/safe-external";
import { parsePcapFile, toReadableBytes, type PcapSummary } from "@/lib/pcap-reader";
import { useGalaxy } from "./galaxy-provider";
import { Icon } from "./icons";
import { SiteHeader } from "./site-header";

type Tool = "dns" | "url" | "pcap";

export function SecurityTools() {
  const { notify } = useGalaxy();
  const [tool, setTool] = useState<Tool>("dns");
  const [target, setTarget] = useState("example.com");
  const [type, setType] = useState("A");
  const [authorized, setAuthorized] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ data?: unknown; error?: string } | null>(null);
  const [pcap, setPcap] = useState<PcapSummary | null>(null);
  const [pcapError, setPcapError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const run = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setResult(null);
    try {
      if (tool === "url") {
        const parsed = inspectExternalUrl(target);
        if (!parsed.ok) throw new Error(parsed.reason);
      } else if (!authorized) {
        throw new Error("Confirm that you own or are authorized to test this target first.");
      }
      const url = `/api/network?tool=${tool}&type=${encodeURIComponent(type)}&target=${encodeURIComponent(target)}&authorized=${authorized ? "yes" : "no"}`;
      const res = await fetch(url, { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "The lookup failed.");
      setResult({ data });
    } catch (error) {
      setResult({ error: error instanceof Error ? error.message : "The lookup failed." });
    } finally {
      setLoading(false);
    }
  };

  const loadPcap = (file?: File) => {
    if (!file) return;
    setPcapError("");
    if (!/\.(pcap|pcapng)$/i.test(file.name)) { setPcapError("Choose a .pcap or .pcapng capture file."); return; }
    if (file.size > 80 * 1024 * 1024) { setPcapError("Capture files larger than 80 MB are not supported in the browser."); return; }
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const buffer = new Uint8Array(reader.result as ArrayBuffer);
        setPcap(parsePcapFile(file.name, buffer));
      } catch {
        setPcapError("We could not parse this capture. No packet data was read.");
      }
    };
    reader.onerror = () => setPcapError("The file could not be read from your device.");
    reader.readAsArrayBuffer(file);
  };

  return (
    <>
      <SiteHeader />
      <main className="page page-medium">
        <header className="compact-page-head">
          <div>
            <h1>Network &amp; Security Toolkit</h1>
            <p className="page-subtitle">
              DNS, domain, URL and packet-capture tools that run honestly inside a browser. Use only on systems you own or are authorized to test.
            </p>
          </div>
          <div className="filter-row" role="tablist" aria-label="Security tools">
            <button type="button" role="tab" aria-selected={tool === "dns"} className={`pill ${tool === "dns" ? "active" : ""}`} onClick={() => { setTool("dns"); setResult(null); }}>DNS Lookup</button>
            <button type="button" role="tab" aria-selected={tool === "url"} className={`pill ${tool === "url" ? "active" : ""}`} onClick={() => { setTool("url"); setResult(null); }}>URL / Headers</button>
            <button type="button" role="tab" aria-selected={tool === "pcap"} className={`pill ${tool === "pcap" ? "active" : ""}`} onClick={() => { setTool("pcap"); setResult(null); }}>Packet File Viewer</button>
          </div>
        </header>

        <div className="inline-note">
          <span>
            <strong>What a browser can do:</strong> DNS-over-HTTPS lookups, RDAP domain data, redirect &amp; response-header inspection, and local <code>.pcap</code> file analysis.
            <br />
            <strong>What it cannot:</strong> live packet capture, raw sockets, port scanning, host discovery, or reading a remote site&apos;s TLS certificate chain. Those require a desktop companion such as Wireshark, tcpdump, or Nmap.
          </span>
        </div>

        {tool !== "pcap" && (
          <form className="surface studio-panel" onSubmit={run}>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "end" }}>
              {tool === "dns" && (
                <label className="modal-field" style={{ minWidth: 150 }}>
                  <span>Record type</span>
                  <select className="text-input" value={type} onChange={(e) => setType(e.target.value)} aria-label="DNS record type">
                    {["A", "AAAA", "CNAME", "MX", "TXT", "NS", "PTR", "SOA", "SRV", "CAA", "DNSKEY"].map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </label>
              )}
              <label className="modal-field" style={{ flex: 1, minWidth: 220 }}>
                <span>{tool === "url" ? "Website URL" : "Domain name"}</span>
                <input className="text-input" value={target} onChange={(e) => setTarget(e.target.value)} placeholder={tool === "url" ? "https://example.com/path" : "example.com"} required />
              </label>
              <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 11, color: "var(--muted)", marginBottom: 6 }}>
                <input type="checkbox" checked={authorized} onChange={(e) => setAuthorized(e.target.checked)} aria-label="I have authorization to test this target" />
                I own or have permission to test this target
              </label>
              <button type="submit" className="btn primary" disabled={loading} style={{ minHeight: 38, marginBottom: 2 }}>
                {loading ? "Checking…" : "Run lookup"}
              </button>
            </div>
          </form>
        )}

        {tool === "pcap" && (
          <section className="surface studio-panel">
            <div className="studio-panel-head"><Icon name="database" size={16} /><h2>Packet Capture File Viewer</h2></div>
            <p className="page-subtitle" style={{ fontSize: 12, margin: "8px 0 14px" }}>
              Select a <code>.pcap</code> or <code>.pcapng</code> file exported from Wireshark or tcpdump. The file is parsed entirely inside this browser tab and is never uploaded to a server.
            </p>
            <label className="btn primary upload-label">
              <Icon name="upload" size={14} /> Choose capture file
              <input ref={fileRef} type="file" accept=".pcap,.pcapng,application/vnd.tcpdump.pcap" hidden onChange={(e) => loadPcap(e.target.files?.[0])} />
            </label>
            {pcapError && <p className="studio-error" role="alert">{pcapError}</p>}
            {pcap && (
              <div style={{ marginTop: 18 }}>
                <div className="info-rows">
                  <div className="info-row"><span>Format</span><span>{pcap.kind.toUpperCase()}</span></div>
                  <div className="info-row"><span>File</span><span>{pcap.fileName} · {toReadableBytes(pcap.fileSize)}</span></div>
                  <div className="info-row"><span>Packets parsed</span><span>{pcap.packetCount.toLocaleString()}</span></div>
                  <div className="info-row"><span>IP versions</span><span>IPv4 {pcap.ipVersion4} · IPv6 {pcap.ipVersion6} · ARP {pcap.arpCount}</span></div>
                  <div className="info-row"><span>Transport</span><span>TCP {pcap.tcpCount} · UDP {pcap.udpCount} · ICMP {pcap.icmpCount}</span></div>
                  <div className="info-row"><span>Top TCP/UDP ports</span><span>{pcap.topPorts.map((p) => `${p.transport} ${p.port} (${p.count})`).join(" · ") || "None recorded"}</span></div>
                  <div className="info-row"><span>Conversations</span><span>{pcap.conversations.map((c) => `${c.endpointA} ↔ ${c.endpointB} (${c.packets} pkt)`).slice(0, 3).join(" · ") || "None recorded"}</span></div>
                  <div className="info-row"><span>Timestamps</span><span>{pcap.timestampFirst ? new Date(pcap.timestampFirst).toISOString() : "Not present"} → {pcap.timestampLast ? new Date(pcap.timestampLast).toISOString() : "Not present"}</span></div>
                </div>
                {pcap.warnings.length > 0 && <p className="studio-fineprint">Parser notes: {pcap.warnings.join(" · ")}</p>}
                <p className="studio-fineprint">
                  This viewer reports only values present in your capture. It does not synthesize packets, scans, or vulnerability results.
                </p>
              </div>
            )}
          </section>
        )}

        {result && (
          <section className="surface studio-panel" style={{ marginTop: 16 }}>
            {result.error ? (
              <p className="studio-error" role="alert">{result.error}</p>
            ) : (
              <pre className="code-output" style={{ minHeight: 160, whiteSpace: "pre-wrap", wordBreak: "break-word" }}>{JSON.stringify(result.data, null, 2)}</pre>
            )}
          </section>
        )}

        <p className="studio-fineprint" style={{ marginTop: 18 }}>
          Diagnostics run from this server against the domain or URL you entered. No background scanning occurs and no results are fabricated. Keep capture files on your device unless you choose to share them yourself.
        </p>
      </main>
    </>
  );
}
