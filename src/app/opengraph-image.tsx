import { ImageResponse } from "next/og";

// 1200×630 OG image generated dynamically. This becomes the unfurl preview
// when someone shares the live URL on LinkedIn / Slack / iMessage / Twitter.
// All visuals are inline-styled (next/og doesn't run Tailwind or external CSS).
export const alt = "DataPilot AI — AI Data Analyst Agent";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: "#0A0A12",
          backgroundImage:
            "radial-gradient(circle at 15% 20%, rgba(99,102,241,0.35) 0%, transparent 50%), radial-gradient(circle at 85% 80%, rgba(6,182,212,0.28) 0%, transparent 50%)",
          color: "#F1F0EE",
          fontFamily: "system-ui, -apple-system, sans-serif",
        }}
      >
        {/* Brand row */}
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: 14,
              background: "linear-gradient(135deg, #6366F1 0%, #06B6D4 100%)",
              boxShadow: "0 0 36px -8px rgba(99,102,241,0.9)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "white",
              fontSize: 32,
              fontWeight: 800,
              letterSpacing: -1,
            }}
          >
            D
          </div>
          <span
            style={{
              fontSize: 32,
              fontWeight: 700,
              letterSpacing: -0.5,
            }}
          >
            DataPilot <span style={{ color: "#a5b4fc" }}>AI</span>
          </span>
        </div>

        {/* Headline */}
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div
            style={{
              fontSize: 84,
              fontWeight: 800,
              lineHeight: 1.05,
              letterSpacing: -2,
              maxWidth: 980,
              display: "flex",
              flexDirection: "column",
            }}
          >
            <span>Upload CSV. Ask questions.</span>
            <span style={{ color: "#a5b4fc" }}>Get insights.</span>
          </div>
          <div
            style={{
              fontSize: 28,
              color: "#B8B8C2",
              maxWidth: 980,
              lineHeight: 1.35,
            }}
          >
            An AI data analyst that runs Python in your browser — your CSV
            never leaves the tab.
          </div>
        </div>

        {/* Footer pills */}
        <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
          <Pill label="Claude" color="#a5b4fc" />
          <Pill label="Pyodide" color="#67e8f9" />
          <Pill label="Plotly" color="#fcd34d" />
          <Pill label="Next.js 16" color="#6ee7b7" />
        </div>
      </div>
    ),
    { ...size },
  );
}

function Pill({ label, color }: { label: string; color: string }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 8,
        padding: "10px 20px",
        borderRadius: 999,
        background: "rgba(255,255,255,0.05)",
        border: `1px solid ${color}40`,
        color,
        fontSize: 22,
        fontWeight: 600,
      }}
    >
      <span
        style={{
          width: 8,
          height: 8,
          borderRadius: 999,
          background: color,
        }}
      />
      {label}
    </div>
  );
}
