"use client";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body style={{ background: "#FBF3E6", color: "#2E2018", fontFamily: "system-ui, sans-serif" }}>
        <main style={{ maxWidth: 480, margin: "12vh auto", padding: 24, textAlign: "center" }}>
          <h1 style={{ fontSize: 24, marginBottom: 12 }}>Something went wrong</h1>
          <p style={{ fontSize: 14, lineHeight: 1.6, marginBottom: 24 }}>
            An unexpected error occurred. Please try again.
            <br />
            ያልተጠበቀ ስህተት ተፈጥሯል። እባክዎ እንደገና ይሞክሩ።
          </p>
          <button
            type="button"
            onClick={reset}
            style={{
              background: "#B5651D",
              color: "#fffdf7",
              border: 0,
              borderRadius: 8,
              padding: "10px 20px",
              cursor: "pointer",
              fontSize: 14,
            }}
          >
            Try again / እንደገና ይሞክሩ
          </button>
        </main>
      </body>
    </html>
  );
}
