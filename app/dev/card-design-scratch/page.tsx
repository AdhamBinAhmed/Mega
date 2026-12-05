"use client";
// TEMPORARY verification harness — delete before review.
import { useMemo, useState } from "react";
import CardDesignEditor from "@/app/components/pro-designs/CardDesignEditor";
import DesignPortfolio, { CardSessionContext } from "@/app/components/pro-designs/DesignPortfolio";
import type { StoredCardDesign } from "@/app/lib/pro-designs/config";
import type { Config } from "@/app/lib/pro-designs/schemas";

export default function Scratch() {
  const [cardDesign, setCardDesign] = useState<StoredCardDesign | null>(null);
  const [session, setSession] = useState<Config>({});
  const [replay, setReplay] = useState(0);
  const [preview, setPreview] = useState(false);
  const profile = useMemo(() => ({ name: "Test User", role: "Frontend developer & designer", subdomain: "testuser", photoUrl: "/developers/seif.jpg", gmail: "test@example.com", github: "https://github.com/x", telegram: "https://t.me/x", whatsapp: "+201000000000", themeColor: "rose", customLinks: [{ id: "1", title: "LinkedIn", url: "https://linkedin.com/in/x" }], cardDesign }), [cardDesign]);
  const identity = useMemo(() => ({ name: profile.name, role: profile.role, subdomain: profile.subdomain, photoUrl: profile.photoUrl }), [profile]);
  const ctx = useMemo(() => ({ session, replay }), [session, replay]);
  return (
    <div>
      <div data-pd-root style={{ position: "fixed", zIndex: 99, bottom: 0, left: 0, width: 360, maxHeight: 160, overflow: "auto", background: "#111", opacity: 0.02 }}>
        <button id="pv" onClick={() => setPreview((p) => !p)}>preview</button>
        <CardDesignEditor value={cardDesign} onChange={setCardDesign} identity={identity} session={session} onSessionChange={setSession} onReplay={() => setReplay((n) => n + 1)} uploader={async () => "/pro-designs/mega-pattern.svg"} />
      </div>
      <CardSessionContext.Provider value={ctx}>
        <div id="preview" style={preview ? { width: 560, height: 900, overflow: "auto", margin: "40px auto", border: "1px solid #333" } : undefined}>
          <DesignPortfolio profile={profile} preview={preview} />
        </div>
      </CardSessionContext.Provider>
    </div>
  );
}
