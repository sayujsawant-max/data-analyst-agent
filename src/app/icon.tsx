import { ImageResponse } from "next/og";

// App-Router file convention: this generates the favicon dynamically and
// Next.js injects the right <link rel="icon"> tag automatically.
export const size = { width: 32, height: 32 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(135deg, #6366F1 0%, #06B6D4 100%)",
          borderRadius: 8,
          color: "white",
          fontSize: 22,
          fontWeight: 700,
          letterSpacing: -1,
          fontFamily: "system-ui, -apple-system, sans-serif",
        }}
      >
        D
      </div>
    ),
    size,
  );
}
