"use client";

import { useEffect, useState } from "react";
import { SiteHeader } from "./site-header";
import { Icon } from "./icons";

export function TestDashboard() {
  const [health,setHealth]=useState("checking");
  const [online,setOnline]=useState(true);
  const [storage,setStorage]=useState("available");
  const [capabilities,setCapabilities]=useState({serviceWorker:"checking",fullscreen:"checking",pointer:"checking"});
  useEffect(()=>{
    const timer=setTimeout(()=>{
      setOnline(navigator.onLine);
      try{localStorage.setItem("__galaxy_test","1");localStorage.removeItem("__galaxy_test")}catch{setStorage("unavailable")}
      setCapabilities({serviceWorker:"serviceWorker" in navigator?"supported":"unsupported",fullscreen:document.fullscreenEnabled?"supported":"unsupported",pointer:"PointerEvent" in window?"supported":"unsupported"});
      fetch("/api/health").then(async r=>{const d=await r.json();setHealth(d.database||"unknown")}).catch(()=>setHealth("offline"));
    },0);
    return ()=>clearTimeout(timer);
  },[]);
  const items=[
    {label:"Database",value:health,icon:"database" as const},
    {label:"Network",value:online?"online":"offline",icon:"globe" as const},
    {label:"Local storage",value:storage,icon:"layers" as const},
    {label:"Service workers",value:capabilities.serviceWorker,icon:"shield" as const},
    {label:"Fullscreen",value:capabilities.fullscreen,icon:"fullscreen" as const},
    {label:"Pointer events",value:capabilities.pointer,icon:"monitor" as const},
  ];
  return <><SiteHeader/><main className="page page-narrow"><div className="tool-card"><div className="tool-header"><div><p className="eyebrow"><Icon name="code" size={13}/> Runtime check</p><h1>Test</h1><p>A quick dashboard for the services and browser capabilities Galaxy relies on.</p></div><a className="btn" href="/api/health" target="_blank" rel="noreferrer">Health JSON <Icon name="external" size={14}/></a></div><div className="diagnostic-grid">{items.map(item=><div className="diagnostic-item" key={item.label}><div className="diag-label"><Icon name={item.icon} size={14}/>{item.label}</div><strong style={{fontSize:15,textTransform:"capitalize"}}>{item.value}</strong></div>)}</div><div className="settings-group"><h3 style={{fontFamily:"var(--font-heading)",fontSize:18,margin:"0 0 12px"}}>Route manifest</h3><div className="chip-row">{["/","/os","/play","/ai","/chat","/shop","/weather","/plugins","/wallpapers","/terminal","/files","/tools","/ripple","/pyrite/","/apps","/books","/slate","/links","/settings","/changes","/changelog","/launch","/lethe","/contrast","/test"].map(route=><a className="chip" key={route} href={route}>{route}</a>)}</div></div></div></main></>;
}
