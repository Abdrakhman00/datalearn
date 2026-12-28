import { ImageResponse } from "next/og";
import { OG_IMAGE } from "@/lib/site";

// Social preview image (1200×630), used for every page unless a route adds
// its own. Rendered once at build time.
//
// Exception to the token rule: ImageResponse cannot read CSS variables, so the
// dark-theme token values from globals.css are copied here as hex.
const C = {
  bg: "#0b0d12", // --bg
  surface: "#12151c", // --surface
  border: "#232836", // --border
  borderStrong: "#343b4d", // --border-strong
  text: "#eceef3", // --text
  muted: "#8b93a7", // --text-muted
  accent: "#5b8cff", // --accent
  accentSoft: "rgba(91, 140, 255, 0.12)", // --accent-soft
};

export const alt = OG_IMAGE.alt;
export const size = { width: OG_IMAGE.width, height: OG_IMAGE.height };
export const contentType = OG_IMAGE.type;

const ROWS: [string, string, boolean][] = [
  ["Aigerim", "Laptop", true],
  ["Ben", "Mouse", true],
  ["Chen", "Keyboard", true],
  ["Dana", "—", false],
];

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          background: C.bg,
          backgroundImage: `radial-gradient(circle at 85% 20%, rgba(91, 140, 255, 0.22), transparent 55%)`,
          padding: 72,
          color: C.text,
          fontFamily: "sans-serif",
        }}
      >
        {/* Left: brand + message */}
        <div style={{ display: "flex", flexDirection: "column", flex: 1, justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <svg width="56" height="56" viewBox="0 0 28 28" fill="none">
              <rect x="2" y="4" width="15" height="13" rx="3" stroke={C.muted} strokeWidth="1.75" />
              <path d="M2 9h15M8 4v13" stroke={C.muted} strokeWidth="1.75" />
              <rect x="11" y="11" width="15" height="13" rx="3" fill={C.accentSoft} stroke={C.accent} strokeWidth="1.75" />
              <path d="M11 16h15M17 11v13" stroke={C.accent} strokeWidth="1.75" />
            </svg>
            <div style={{ fontSize: 40, fontWeight: 700, color: C.accent }}>DataLearn</div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
            <div style={{ display: "flex", flexDirection: "column", fontSize: 68, fontWeight: 700, lineHeight: 1.08, letterSpacing: -1.5 }}>
              <span>Learn SQL by</span>
              <span style={{ color: C.accent }}>watching it run.</span>
            </div>
            <div style={{ fontSize: 28, color: C.muted, lineHeight: 1.4, maxWidth: 560 }}>
              Free interactive course: SELECT, WHERE, JOINs — step-by-step visualizations and hands-on practice.
            </div>
          </div>
        </div>

        {/* Right: a small JOIN result table */}
        <div style={{ display: "flex", alignItems: "center", marginLeft: 48 }}>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              width: 380,
              background: C.surface,
              border: `2px solid ${C.border}`,
              borderRadius: 20,
              overflow: "hidden",
              fontFamily: "monospace",
              fontSize: 24,
            }}
          >
            <div style={{ display: "flex", padding: "18px 24px", color: C.accent, borderBottom: `2px solid ${C.border}` }}>
              LEFT JOIN orders
            </div>
            <div style={{ display: "flex", padding: "12px 24px", color: C.muted, fontSize: 20, borderBottom: `2px solid ${C.border}` }}>
              <span style={{ width: 160 }}>u.name</span>
              <span>o.product</span>
            </div>
            {ROWS.map(([name, product, matched]) => (
              <div
                key={name}
                style={{
                  display: "flex",
                  padding: "14px 24px",
                  background: matched ? C.accentSoft : "transparent",
                  borderTop: `1px solid ${C.border}`,
                  color: matched ? C.text : C.muted,
                }}
              >
                <span style={{ width: 160 }}>{name}</span>
                <span>{matched ? product : "NULL"}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
