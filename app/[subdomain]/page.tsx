import { doc, getDoc } from "firebase/firestore";
import { db } from "../../lib/firebase";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import Image from "next/image";
import PremiumProfileCard from "../components/PremiumProfileCard";
import ProProfile from "../components/ProProfile";
import { safeBgUrl } from "../lib/sanitizeUrl";
import DesignPortfolio from "../components/pro-designs/DesignPortfolio";
import { normalizeStored } from "../lib/pro-designs/config";
import "./subdomain-bg.css";

export default async function SubdomainProfilePage({ params }: { params: { subdomain: string } }) {
  // Firestore's client SDK is not a Next fetch cache participant. Wait for a
  // real request so builds do not query Firebase with build-time credentials.
  await connection();
  const { subdomain } = await params;
  const docRef = doc(db, "profiles", subdomain);
  const docSnap = await getDoc(docRef);

  if (!docSnap.exists()) {
    notFound();
  }

  const raw = docSnap.data() as any;
  // Validate the card design on the server too: it is user-written data and
  // must be plain JSON before it crosses into a client component.
  const profile = { ...raw, subdomain, cardDesign: normalizeStored(raw.cardDesign) };

  // Portfolio design (Profile Card / Lanyard / Reflective Card): full takeover
  // built from the same profile info, styled by the saved design config.
  if (profile.cardDesign) {
    return <DesignPortfolio profile={profile} />;
  }

  // Pro Design: full takeover with the cinematic portfolio layout.
  if (profile.proDesign) {
    return <ProProfile profile={profile} />;
  }

  const theme = "dark"; // Defaulting profiles to dark theme for consistency
  const bgStyle = profile.backgroundStyle || "bg-grid";
  const customBg = safeBgUrl(profile.customBgUrl);

  return (
    <div className="min-h-screen relative overflow-x-hidden pt-12 pb-24 px-4 sm:px-6" data-theme={theme}>
      {/* Dynamic Background */}
      {bgStyle === "bg-grid" && <div className="bg-grid" />}
      {(bgStyle === "bg-grid" || bgStyle === "bg-glow") && <div className="bg-glow" />}
      {bgStyle === "noise" && <div className="noise" />}
      {bgStyle === "bg-aurora" && <div className="bg-aurora" />}
      {bgStyle === "bg-cyber" && <div className="bg-cyber" />}
      {bgStyle === "bg-stars" && <div className="bg-stars" />}
      {bgStyle === "bg-holo" && <div className="bg-holo" />}
      {bgStyle === "bg-glass" && <div className="bg-glass-orbs" />}
      {bgStyle === "bg-mesh" && <div className="bg-mesh" />}
      {bgStyle === "bg-matrix" && <div className="bg-matrix" />}
      {bgStyle === "bg-vapor" && <div className="bg-vapor" />}
      {bgStyle === "bg-topo" && <div className="bg-topo" />}
      {bgStyle === "bg-bokeh" && <div className="bg-bokeh" />}
      {bgStyle === "bg-liquid" && <div className="bg-liquid" />}
      {bgStyle === "bg-nebula" && <div className="bg-nebula" />}
      {bgStyle === "bg-plasma" && <div className="bg-plasma" />}
      {bgStyle === "bg-circuit" && <div className="bg-circuit" />}
      {bgStyle === "custom" && customBg && (
        <div style={{
          position: "absolute",
          inset: 0,
          zIndex: 0,
          pointerEvents: "none",
          backgroundImage: `url(${customBg})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
          backgroundAttachment: "fixed",
          opacity: 0.3
        }} />
      )}

      {/* Premium UI Component */}
      <PremiumProfileCard profile={profile} bgStyle={bgStyle} />

      {/* Footer */}
      <div className="fixed bottom-8 left-0 right-0 text-center font-mono text-[0.65rem] text-gray-500 tracking-[0.1em] z-10">
        POWERED BY <a href="https://megadevs.site" className="text-gray-300 hover:text-white transition-colors duration-300">MEGA DEVS</a>
      </div>
    </div>
  );
}
