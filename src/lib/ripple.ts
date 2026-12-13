export interface RippleTrack {
  id: string; title: string; artist: string; kind: "ambient" | "radio" | "personal";
  image: string; description: string; url?: string; station?: string; localId?: string;
}
export const RIPPLE_TRACKS: RippleTrack[] = [
  { id: "drift", title: "Sakura Drift", artist: "Galaxy Studio", kind: "ambient", image: "/wallpapers/sakura-observatory-thumb.webp", description: "Warm, floating chords for a quieter mind.", url: "/audio/drift.mp3" },
  { id: "rain-room", title: "Rain Room", artist: "Galaxy Studio", kind: "ambient", image: "/wallpapers/neon-rain-thumb.webp", description: "Soft textures. Late-night focus.", url: "/audio/rain-room.mp3" },
  { id: "orbit", title: "Slow Orbit", artist: "Galaxy Studio", kind: "ambient", image: "/wallpapers/midnight-thumb.webp", description: "An ambient escape into deep space.", url: "/audio/orbit.mp3" },
  { id: "groovesalad", title: "Groove Salad", artist: "SomaFM", kind: "radio", image: "/wallpapers/cloud-sanctuary-thumb.webp", description: "A chilled plate of downtempo beats.", station: "groovesalad" },
  { id: "dronezone", title: "Drone Zone", artist: "SomaFM", kind: "radio", image: "/wallpapers/aurora-thumb.webp", description: "Atmospheric textures with minimal beats.", station: "dronezone" },
  { id: "deepspaceone", title: "Deep Space One", artist: "SomaFM", kind: "radio", image: "/wallpapers/midnight-thumb.webp", description: "Deep ambient, electronic, and space music.", station: "deepspaceone" },
];
