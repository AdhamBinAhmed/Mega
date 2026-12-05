"use client";
// TEMPORARY verification harness — delete before review.
import { useMemo, useState } from "react";
import DesignPortfolio from "@/app/components/pro-designs/DesignPortfolio";
export default function Scratch() {
  const [cfg, setCfg] = useState<Record<string, unknown>>({});
  const profile = useMemo(() => ({ name: "Adham Ahmed", role: "Frontend, ROM & Web Developer", subdomain: "adham", photoUrl: "/developers/ahmed.jpg", gmail: "a@example.com", themeColor: "rose", cardDesign: JSON.stringify({ slug: "reflective-card", config: cfg }) }), [cfg]);
  return (<div><button id="light" onClick={() => setCfg({ theme: "light" })}>light</button><button id="off" onClick={() => setCfg({ showPhoto: false })}>off</button><DesignPortfolio profile={profile} preview /></div>);
}
