"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { safeResource, internalAppUrl, repairLegacyWorkers } from "@/lib/connections";
import { useGalaxy } from "./galaxy-provider";
import { Icon } from "./icons";
import { SiteHeader } from "./site-header";
export function LetheDiagnostics() {
  const router=useRouter();const{notify}=useGalaxy();
  const[checks,setChecks]=useState<{name:string;ok:boolean;detail:string}[]>([]);const[resource,setResource]=useState("");const[running,setRunning]=useState(false);const[error,setError]=useState("");
  const run=useCallback(async()=>{setRunning(true);setError("");try{const response=await fetch("/api/connections",{cache:"no-store"});if(!response.ok)throw new Error();const data=await response.json();setChecks(data.services)}catch{setError("Could not complete the connection check. Please retry.")}finally{setRunning(false)}},[]);
  useEffect(()=>{const timer=setTimeout(run,0);return()=>clearTimeout(timer)},[run]);
  const launch=(event:React.FormEvent)=>{event.preventDefault();const local=internalAppUrl(resource,location.origin);if(local){if(local.startsWith("/pyrite"))window.location.assign("/pyrite/");else router.push(local);return}const url=safeResource(resource);if(!url){notify("Enter a valid website address.");return}router.push(`/launch?resource=${encodeURIComponent(url)}`)};
  return <><SiteHeader/><main className="page page-narrow"><div className="tool-card"><div className="tool-header"><div><p className="eyebrow"><Icon name="zap" size={13}/>Connection health</p><h1>Lethe</h1><p>Real checks. Clear answers. No service-worker proxy required.</p></div><button className="btn" onClick={run} disabled={running}><Icon name="reload" size={15} className={running?"animate-spin":""}/>{running?"Checking…":"Check again"}</button></div>{error&&<p className="modal-error">{error}</p>}<div className="diagnostic-grid">{checks.map((check)=><div key={check.name} className="diagnostic-item"><div className="diag-label"><span className={`status-dot ${check.ok?"ok":""}`}/>{check.name}</div><strong style={{fontSize:15}}>{check.ok?"Available":"Unavailable"}</strong><p className="studio-fineprint">{check.detail}</p></div>)}</div><section className="settings-group"><h3 style={{margin:"0 0 15px",fontSize:16}}>Launch a destination</h3><form onSubmit={launch} style={{display:"flex",gap:10,flexWrap:"wrap"}}><input className="text-input" style={{flex:1,minWidth:200}} value={resource} onChange={(e)=>setResource(e.target.value)} placeholder="https://example.com" aria-label="Resource address"/><button className="btn primary">Launch <Icon name="external" size={14}/></button></form></section><button className="btn" onClick={async()=>{try{const count=await repairLegacyWorkers();notify(count?`${count} legacy worker removed. Reload old app tabs.`:"No legacy workers found. Direct connections are enabled.")}catch{notify("Unable to inspect this browser’s workers.")}}}><Icon name="shield" size={14}/>Repair legacy workers</button></div></main></>;
}
