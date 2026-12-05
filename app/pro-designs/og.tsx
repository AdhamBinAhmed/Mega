import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

export const OG_SIZE = { width: 1200, height: 630 };

// Brand tokens, inlined: the OG renderer has no CSS variables.
const PAPER = "#0b0b0d";
const INK = "#f4f2ed";
const ACCENT = "#ef4444";
const INK_MUTE = "#8a8780";

export async function renderProDesignsOg(title: string, subtitle: string) {
  const font = await readFile(join(process.cwd(), "app/assets/SpaceGrotesk-Bold.ttf"));
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          background: PAPER,
          padding: "80px 90px",
          position: "relative",
        }}
      >
        <div
          style={{
            position: "absolute",
            top: -240,
            right: -140,
            width: 720,
            height: 720,
            borderRadius: 720,
            background: "radial-gradient(circle, rgba(239,68,68,0.22) 0%, rgba(239,68,68,0) 70%)",
            display: "flex",
          }}
        />
        <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 40 }}>
          <div style={{ width: 14, height: 14, background: ACCENT, display: "flex" }} />
          <div style={{ fontSize: 26, letterSpacing: 6, color: INK_MUTE, display: "flex" }}>MEGA DEVS · PRO DESIGNS</div>
        </div>
        <div style={{ fontSize: 96, lineHeight: 1.05, color: INK, letterSpacing: -3, display: "flex" }}>{title}</div>
        <div style={{ fontSize: 36, marginTop: 28, color: INK_MUTE, display: "flex", maxWidth: 900 }}>{subtitle}</div>
      </div>
    ),
    { ...OG_SIZE, fonts: [{ name: "Space Grotesk", data: font, weight: 700, style: "normal" }] }
  );
}
