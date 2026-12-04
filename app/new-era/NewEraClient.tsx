"use client";

import { NeHero, NeChapters, NeCyber, NeTools, NeMegaOS, NeTeam, NeVision } from "./sections";
import ChapterIndex from "./ChapterIndex";
import { SiteFooter } from "../components/kiln";

export default function NewEraClient() {
  return (
    <div className="relative">
      <ChapterIndex />
      <NeHero />
      <NeChapters />
      <NeCyber />
      <NeTools />
      <NeMegaOS />
      <NeTeam />
      <NeVision />
      <SiteFooter />
    </div>
  );
}
