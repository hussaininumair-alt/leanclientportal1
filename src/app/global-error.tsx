"use client";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui", display: "grid", placeItems: "center", minHeight: "100dvh", margin: 0 }}>
        <div style={{ textAlign: "center" }}>
          <h1 style={{ fontSize: 18 }}>Lean Workspace is temporarily unavailable</h1>
          <button onClick={reset} style={{ marginTop: 12 }}>Try again</button>
        </div>
      </body>
    </html>
  );
}
