import Link from "next/link";
import { Icon } from "@/components/icons";

export default function NotFound() {
  return <main className="not-found"><div><p className="not-found-code">404</p><h1>Lost in space</h1><p>That page doesn&apos;t exist — or maybe it never did.</p><Link className="btn primary" href="/os"><Icon name="monitor" size={15}/> Take me to the desktop</Link></div></main>;
}
