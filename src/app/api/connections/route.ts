import { NextResponse } from "next/server";
import { access } from "node:fs/promises";
import { join } from "node:path";
import { sql } from "drizzle-orm";
import { db, hasDatabase } from "@/db";
export const dynamic = "force-dynamic";

export async function GET() {
  const services = await Promise.all([
    (async()=>{if(!hasDatabase)return{name:"Preference database",ok:true,detail:"Not configured — running in local-only mode (no data leaves this browser)"};try{await db.execute(sql`select 1`);return{name:"Preference database",ok:true,detail:"Connected to PostgreSQL"}}catch{return{name:"Preference database",ok:false,detail:"Database unreachable — local preferences remain available"}}})(),
    (async()=>{try{await access(join(process.cwd(),"public/audio/drift.mp3"));return{name:"Ripple native audio",ok:true,detail:"Original audio assets are available locally"}}catch{return{name:"Ripple native audio",ok:false,detail:"Audio file missing"}}})(),
    (async()=>{try{const r=await fetch("https://education.herbsbynorthdaysimage.ca/pyrite/api/search?q=interstellar&type=movies",{signal:AbortSignal.timeout(12000),cache:"no-store"});if(!r.ok)throw new Error();const data=await r.json();if(!Array.isArray(data.results))throw new Error();return{name:"Pyrite catalog",ok:true,detail:"Direct upstream connection responding"}}catch{return{name:"Pyrite catalog",ok:false,detail:"Original server is not responding. Retry shortly."}}})(),
    (async()=>{try{const r=await fetch("https://somafm.com/groovesalad.pls",{signal:AbortSignal.timeout(10000),cache:"no-store"});if(!r.ok||!(await r.text()).includes("File1="))throw new Error();return{name:"SomaFM radio directory",ok:true,detail:"Station playlist is available; stream availability may vary"}}catch{return{name:"SomaFM radio directory",ok:false,detail:"Radio directory unavailable. Local audio still works."}}})(),
  ]);
  return NextResponse.json({ services, checkedAt:new Date().toISOString() },{headers:{"Cache-Control":"no-store"}});
}
