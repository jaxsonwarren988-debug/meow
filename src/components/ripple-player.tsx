"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { RIPPLE_TRACKS, type RippleTrack } from "@/lib/ripple";
import { getLocalMedia, listLocalMedia, saveLocalMedia, removeLocalMedia } from "@/lib/local-media";
import { useGalaxy } from "./galaxy-provider";
import { Icon } from "./icons";
import { SiteHeader } from "./site-header";

function PlayerIcon({ name, size = 20 }: { name: "play" | "pause" | "next" | "previous" | "volume" | "repeat"; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill={name === "play" || name === "pause" ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{name==="play"?<path d="m8 5 12 7-12 7Z"/>:name==="pause"?<><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></>:name==="next"?<><path d="m5 5 10 7L5 19Z"/><path d="M19 5v14"/></>:name==="previous"?<><path d="m19 5-10 7 10 7Z"/><path d="M5 5v14"/></>:name==="volume"?<><path d="M3 9h4l5-4v14l-5-4H3Z"/><path d="M16 8a6 6 0 0 1 0 8M19 5a10 10 0 0 1 0 14"/></>:<><path d="M20 8H7a4 4 0 0 0-4 4v1m17-5-3-3m3 3-3 3M4 16h13a4 4 0 0 0 4-4v-1M4 16l3 3m-3-3 3-3"/></>}</svg>;
}
const formatTime = (n: number) => Number.isFinite(n) ? `${Math.floor(n/60)}:${Math.floor(n%60).toString().padStart(2,"0")}` : "0:00";

export function RipplePlayer() {
  const { state, update, notify, logLaunch } = useGalaxy();
  const [tab,setTab] = useState("Discover"); const [query,setQuery] = useState("");
  const [personal,setPersonal] = useState<RippleTrack[]>([]);
  const [active,setActive] = useState<RippleTrack | null>(null);
  const [playing,setPlaying] = useState(false); const [loading,setLoading] = useState(false);
  const [error,setError] = useState(""); const [progress,setProgress] = useState(0); const [duration,setDuration] = useState(0);
  const [volume,setVolume] = useState(.65); const [repeat,setRepeat] = useState(true); const [uploading,setUploading] = useState(false);
  const audio = useRef<HTMLAudioElement>(null); const generation = useRef(0); const blobUrl = useRef<string | null>(null); const alternatives = useRef<string[]>([]);
  const all = useMemo(()=>[...RIPPLE_TRACKS,...personal],[personal]);
  const filtered=all.filter((track)=>(tab!=="Saved"||state.savedStations.includes(track.id))&&(tab!=="Your files"||track.kind==="personal")&&(!query||(track.title+track.artist+track.description).toLowerCase().includes(query.toLowerCase())));

  const refreshFiles = useCallback(async()=>{
    try { const files=await listLocalMedia("audio"); setPersonal(files.map((f)=>({id:`local-${f.id}`,localId:f.id,title:f.name.replace(/\.[^.]+$/,""),artist:"Your collection",kind:"personal",image:"/wallpapers/midnight-thumb.webp",description:"Saved on this device"}))); } catch {}
  },[]);
  useEffect(()=>{const timer=setTimeout(()=>{void refreshFiles()},0);return()=>{clearTimeout(timer);if(blobUrl.current)URL.revokeObjectURL(blobUrl.current)}},[refreshFiles]);
  useEffect(()=>{if(audio.current)audio.current.volume=volume},[volume]);
  const favorite=(id:string)=>update((s)=>({...s,savedStations:s.savedStations.includes(id)?s.savedStations.filter((v)=>v!==id):[...s.savedStations,id]}));

  const play = useCallback(async(track:RippleTrack)=>{
    const player=audio.current;if(!player)return;
    const token=++generation.current; player.pause();setActive(track);setLoading(true);setPlaying(false);setError("");setProgress(0);setDuration(0);alternatives.current=[];
    if(blobUrl.current){URL.revokeObjectURL(blobUrl.current);blobUrl.current=null}
    try {
      let source=track.url;
      if(track.kind==="radio"){
        const response=await fetch(`/api/radio?id=${encodeURIComponent(track.station!)}`);const data=await response.json();
        if(!response.ok||!data.streams?.length)throw new Error(data.error||"This station is unavailable.");
        source=data.streams[0];alternatives.current=data.streams.slice(1);
      } else if(track.localId){const stored=await getLocalMedia(track.localId);if(!stored)throw new Error("This file is no longer stored on this device.");source=URL.createObjectURL(stored.blob);blobUrl.current=source;}
      if(token!==generation.current)return;
      if(!source)throw new Error("No audio source available.");
      player.src=source;player.volume=volume;
      await player.play();if(token!==generation.current)return;
      setLoading(false);setPlaying(true);logLaunch("Ripple",track.station||track.title,"native-audio");
      if("mediaSession" in navigator&&typeof MediaMetadata!=="undefined")navigator.mediaSession.metadata=new MediaMetadata({title:track.title,artist:track.artist,album:"Ripple · Galaxy"});
    } catch(err){if(token===generation.current){setLoading(false);setError(err instanceof Error?err.message:"Unable to play this audio.");}}
  },[logLaunch,volume]);
  const toggle = () => {
    const player=audio.current;if(!player)return;
    if(!active){void play(RIPPLE_TRACKS[0]);return;}
    if(player.paused)void player.play().then(()=>setPlaying(true)).catch(()=>setError("Press play again to allow audio playback."));else player.pause();
  };
  const next = (step:number) => {const index=all.findIndex((t)=>t.id===active?.id);void play(all[(index+step+all.length)%all.length]);};
  const playbackError=()=>{
    const alternative=alternatives.current.shift();
    if(alternative&&audio.current){audio.current.src=alternative;void audio.current.play().catch(()=>{setLoading(false);setError("Station unavailable. Please try another track.")});return;}
    setLoading(false);setPlaying(false);setError("This audio could not be loaded. Try again, or choose an ambient track.");
  };
  const upload=async(files:FileList|null)=>{if(!files?.length)return;setUploading(true);try{for(const file of Array.from(files)){if(!file.type.startsWith("audio/"))continue;if(file.size>100*1024*1024)throw new Error("Audio files must be smaller than 100 MB.");await saveLocalMedia(file,"audio")}await refreshFiles();setTab("Your files");notify("Music saved on this device")}catch(err){notify(err instanceof Error?err.message:"Could not save music.")}finally{setUploading(false)}};
  const remove=async(track:RippleTrack)=>{if(!track.localId)return;if(active?.id===track.id){audio.current?.pause();setActive(null)}await removeLocalMedia(track.localId);await refreshFiles();notify("File removed")};

  return <><SiteHeader/><main className="ripple-page"><aside className="ripple-sidebar"><a className="ripple-brand" href="/ripple"><img src="/assets/icons/ripple.png" alt=""/><span>ripple<span className="ripple-brand-dot">.</span></span></a><p className="eyebrow">YOUR SOUND</p><nav>{[{name:"Discover",icon:"sparkles"},{name:"Saved",icon:"heart"},{name:"Your files",icon:"layers"}].map((item)=><button key={item.name} className={tab===item.name?"active":""} onClick={()=>setTab(item.name)}><Icon name={item.icon as "sparkles"|"heart"|"layers"} size={17}/>{item.name}{item.name==="Saved"&&<span>{state.savedStations.length}</span>}</button>)}</nav><div className="ripple-sidebar-bottom"><span className="connection-dot"/>Native audio connection<small>No proxy. Just press play.</small></div></aside><div className="ripple-main"><div className="ripple-top"><label className="search-box"><Icon name="search" size={16}/><input placeholder="Find your sound…" aria-label="Search music" value={query} onChange={(e)=>setQuery(e.target.value)}/></label><label className="btn upload-label"><Icon name="plus" size={15}/>{uploading?"Adding…":"Add music"}<input type="file" accept="audio/*" multiple hidden disabled={uploading} onChange={(e)=>{void upload(e.target.files);e.target.value=""}}/></label></div>
    {tab==="Discover"&&!query&&<section className="ripple-hero"><img src="/wallpapers/sakura-observatory-4k.webp" alt="A tranquil lake at dusk"/><div className="ripple-hero-copy"><p className="eyebrow">THE WORLD CAN WAIT</p><h1>Find your<br/>frequency.</h1><p>A soundtrack for slowing down.</p><button className="btn primary" onClick={()=>play(RIPPLE_TRACKS[0])}><PlayerIcon name="play" size={14}/>Start listening</button></div><span className="ripple-hero-label">GALAXY ORIGINALS · AMBIENT SESSIONS</span></section>}
    <div className="ripple-section-head"><div><h2>{tab==="Saved"?"Your saved sounds":tab==="Your files"?"Your personal collection":query?"Search results":"Made for your moment"}</h2><p>{tab==="Your files"?"Your music stays on this device.":"Original ambient loops and independent live radio."}</p></div><span>{filtered.length} sounds</span></div>
    <div className="ripple-track-grid">{filtered.map((track)=><article className={`ripple-track ${active?.id===track.id?"is-current":""}`} key={track.id}><button className="ripple-track-cover" onClick={()=>{if(active?.id===track.id)toggle();else void play(track)}} aria-label={`${active?.id===track.id&&playing?"Pause":"Play"} ${track.title}`}><img src={track.image} alt="" loading="lazy"/><span className="track-kind">{track.kind==="radio"?"LIVE RADIO":track.kind==="personal"?"YOUR FILE":"ORIGINAL"}</span><span className="track-play"><PlayerIcon name={active?.id===track.id&&playing?"pause":"play"} size={20}/></span></button><div className="ripple-track-title"><div><h3>{track.title}</h3><span>{track.artist}</span></div><button className={`track-save ${state.savedStations.includes(track.id)?"saved":""}`} aria-label={`Save ${track.title}`} aria-pressed={state.savedStations.includes(track.id)} onClick={()=>favorite(track.id)}><Icon name="heart" size={16} fill={state.savedStations.includes(track.id)?"currentColor":"none"}/></button></div><p>{track.description}</p>{track.kind==="personal"&&<button className="personal-track-remove" onClick={()=>remove(track)}><Icon name="trash" size={12}/>Remove file</button>}</article>)}</div>
    {!filtered.length&&<div className="empty-state"><Icon name={tab==="Saved"?"heart":"search"} size={30}/><h3>{tab==="Saved"?"Keep your favorites close.":tab==="Your files"?"Bring your own soundtrack.":"No sounds found."}</h3><p>{tab==="Saved"?"Tap a heart to save a sound here.":tab==="Your files"?"Use Add music to upload MP3, AAC, WAV, or other supported audio.":"Try a different search."}</p></div>}
    <footer className="ripple-credits">Ambient tracks by Galaxy Studio. Radio provided by <a href="https://somafm.com/" target="_blank" rel="noopener noreferrer">SomaFM</a> for personal listening. <a href="https://somafm.com/support/" target="_blank" rel="noopener noreferrer">Support independent radio <Icon name="external" size={11}/></a></footer>
  </div><div className="ripple-player-bar"><audio ref={audio} preload="none" loop={repeat&&active?.kind!=="radio"} onPlaying={()=>{setPlaying(true);setLoading(false);setError("")}} onPause={()=>setPlaying(false)} onWaiting={()=>setLoading(true)} onTimeUpdate={()=>setProgress(audio.current?.currentTime||0)} onLoadedMetadata={()=>setDuration(Number.isFinite(audio.current?.duration)?audio.current!.duration:0)} onError={playbackError} onEnded={()=>next(1)}/><div className="now-playing-art"><img src={active?.image||"/wallpapers/midnight-thumb.webp"} alt=""/><div><strong>{active?.title||"Let the day drift away."}</strong><span>{loading?"Connecting…":active?.artist||"Choose a sound to start."}</span></div>{playing&&<span className="equalizer"><i/><i/><i/><i/></span>}</div><div className="player-transport"><div className="player-buttons"><button title="Previous track" onClick={()=>next(-1)}><PlayerIcon name="previous" size={18}/></button><button className="main-play" title={playing?"Pause":"Play"} onClick={toggle} aria-label={playing?"Pause audio":"Play audio"}>{loading?<span className="player-loading"/>:<PlayerIcon name={playing?"pause":"play"} size={21}/>}</button><button title="Next track" onClick={()=>next(1)}><PlayerIcon name="next" size={18}/></button><button className={repeat?"repeat-active":""} title="Repeat" aria-pressed={repeat} onClick={()=>setRepeat(!repeat)}><PlayerIcon name="repeat" size={16}/></button></div><div className="player-seek"><span>{active?.kind==="radio"?"LIVE":formatTime(progress)}</span><input type="range" aria-label="Seek audio" min="0" max={duration||100} value={Math.min(progress,duration||100)} step="0.1" disabled={!duration||active?.kind==="radio"} onChange={(e)=>{if(audio.current){audio.current.currentTime=Number(e.target.value);setProgress(Number(e.target.value))}}}/><span>{active?.kind==="radio"?"ON AIR":formatTime(duration)}</span></div></div><div className="player-volume"><button title="Mute" onClick={()=>setVolume(volume?0:.65)}><PlayerIcon name="volume" size={18}/></button><input type="range" min="0" max="1" step="0.01" aria-label="Audio volume" value={volume} onChange={(e)=>setVolume(Number(e.target.value))}/></div></div>{error&&<div className="ripple-playback-error" role="alert"><Icon name="info" size={16}/><span>{error}</span>{active&&<button onClick={()=>play(active)}>Retry</button>}<button onClick={()=>setError("")} title="Dismiss"><Icon name="close" size={14}/></button></div>}</main></>;
}
