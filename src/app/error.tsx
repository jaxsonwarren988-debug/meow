"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Icon } from "@/components/icons";

/** Route-level boundary so one broken page never strands the user. */
export default function PageError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("Page error:", error);
  }, [error]);

  return (
    <main className="page page-narrow" role="alert">
      <div className="empty-state surface" style={{ padding: 42 }}>
        <Icon name="info" size={30} />
        <h3>This page hit an unexpected problem.</h3>
        <p>Your data is safe. Try loading the page again, or go back to the desktop.</p>
        <div style={{ display: "flex", gap: 10, justifyContent: "center", marginTop: 18, flexWrap: "wrap" }}>
          <button type="button" className="btn primary" onClick={reset}><Icon name="reload" size={14} /> Try again</button>
          <Link className="btn" href="/os"><Icon name="monitor" size={14} /> Back to desktop</Link>
        </div>
      </div>
    </main>
  );
}
