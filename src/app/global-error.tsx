"use client";

import { useEffect } from "react";
import { Icon } from "@/components/icons";

/** Last-resort shell boundary, rendered when the root layout itself fails. */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("Global error:", error);
  }, [error]);

  return (
    <html lang="en">
      <body style={{ margin: 0, minHeight: "100vh", display: "grid", placeItems: "center", background: "#070a14", color: "#edf2f7", font: "15px system-ui" }}>
        <div role="alert" style={{ textAlign: "center", padding: 24, maxWidth: 420 }}>
          <Icon name="info" size={32} />
          <h1 style={{ margin: "14px 0 8px", fontSize: 20 }}>Something went wrong</h1>
          <p style={{ color: "#a9b2c2", lineHeight: 1.6 }}>The desktop hit an unexpected error. Your saved data is safe and no settings were changed.</p>
          <button type="button" className="btn primary" onClick={reset} style={{ marginTop: 16 }}>Try again</button>
        </div>
      </body>
    </html>
  );
}
