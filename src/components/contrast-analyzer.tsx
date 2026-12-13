"use client";

import { useRef, useState } from "react";
import { SiteHeader } from "./site-header";
import { Icon } from "./icons";

function luminance(hex: string) {
  const value = hex.replace("#",""); const rgb = [0,2,4].map((i) => parseInt(value.slice(i,i+2),16)/255).map((c) => c <= .03928 ? c/12.92 : Math.pow((c+.055)/1.055,2.4));
  return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];
}
function ratio(a:string,b:string){const l1=luminance(a),l2=luminance(b);return (Math.max(l1,l2)+.05)/(Math.min(l1,l2)+.05)}

export function ContrastAnalyzer() {
  const [image,setImage] = useState("/backgrounds/dark-mountains.webp");
  const [text,setText] = useState("#ffffff");
  const [background,setBackground] = useState("#17191d");
  const [analyzing,setAnalyzing] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const contrast = ratio(text,background);
  const grade = contrast >= 7 ? "AAA" : contrast >= 4.5 ? "AA" : contrast >= 3 ? "AA Large" : "Fail";

  const analyze = (src:string) => {
    setAnalyzing(true); const img = new Image(); img.crossOrigin = "anonymous";
    img.onload = () => { try { const canvas = canvasRef.current; if (!canvas) return; const ctx = canvas.getContext("2d"); if (!ctx) return; canvas.width = 160; canvas.height = 100; ctx.drawImage(img,0,0,160,100); const data = ctx.getImageData(0,55,160,45).data; let r=0,g=0,b=0,n=0; for(let i=0;i<data.length;i+=16){r+=data[i];g+=data[i+1];b+=data[i+2];n++;} const hex = `#${[r,g,b].map((v)=>Math.round(v/n).toString(16).padStart(2,"0")).join("")}`; setBackground(hex); } catch {} finally { setAnalyzing(false); } };
    img.onerror = () => setAnalyzing(false); img.src = src;
  };
  const upload = (file?:File) => { if(!file)return; if(!file.type.startsWith("image/"))return; const reader=new FileReader();reader.onload=()=>{const src=String(reader.result);setImage(src);analyze(src)};reader.readAsDataURL(file); };

  return <><SiteHeader/><main className="page page-narrow"><div className="tool-card"><div className="tool-header"><div><p className="eyebrow"><Icon name="image" size={13}/> Accessibility lab</p><h1>Contrast</h1><p>Analyze an image palette and check WCAG contrast for your text.</p></div><label className="btn upload-label"><Icon name="upload" size={15}/> Upload image<input type="file" accept="image/*" hidden onChange={(e)=>upload(e.target.files?.[0])}/></label></div><div className="contrast-workspace"><div><div className="contrast-preview"><img src={image} alt="Contrast preview"/><div className="contrast-preview-text" style={{color:text,background:`${background}d9`}}><strong>Readable by design.</strong><span>Good contrast makes every word easier to see.</span></div></div><canvas ref={canvasRef} hidden/><button className="btn" style={{marginTop:12}} onClick={()=>analyze(image)} disabled={analyzing}><Icon name="sparkles" size={14}/>{analyzing?"Analyzing…":"Analyze picture palette"}</button></div><div className="contrast-controls"><div className="contrast-result"><div className="contrast-ratio">{contrast.toFixed(2)}<span style={{fontSize:18,opacity:.4}}>:1</span></div><div className="contrast-grade">{grade} · {contrast>=4.5?"Normal text passes":"Normal text needs work"}</div></div><label className="modal-field"><span>Text color</span><div className="color-input-row"><input type="color" value={text} onChange={(e)=>setText(e.target.value)}/><input className="textInput" value={text} onChange={(e)=>setText(e.target.value)}/></div></label><label className="modal-field"><span>Background color</span><div className="color-input-row"><input type="color" value={background} onChange={(e)=>setBackground(e.target.value)}/><input className="textInput" value={background} onChange={(e)=>setBackground(e.target.value)}/></div></label><div className="info-rows"><div className="info-row"><span>WCAG AA</span><span>4.5:1 normal · 3:1 large</span></div><div className="info-row"><span>WCAG AAA</span><span>7:1 normal · 4.5:1 large</span></div></div></div></div></div></main></>;
}
