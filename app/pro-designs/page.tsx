import type { Metadata } from "next";
import ProDesignsIndex from "./ProDesignsIndex";

const description =
  "Three interactive cards from React Bits (a holographic profile card, a 3D physics lanyard and a reflective metal ID card) that you can customize live, copy as code or share as a link.";

export const metadata: Metadata = {
  title: "Pro Designs — MEGA Devs",
  description,
  alternates: { canonical: "/pro-designs" },
  openGraph: {
    title: "Pro Designs — MEGA Devs",
    description,
    url: "https://www.megadevs.site/pro-designs",
    siteName: "MEGA Devs",
    type: "website",
  },
  twitter: { card: "summary_large_image", title: "Pro Designs — MEGA Devs", description },
};

export default function ProDesignsPage() {
  return <ProDesignsIndex />;
}
