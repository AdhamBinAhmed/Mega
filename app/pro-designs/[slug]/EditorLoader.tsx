"use client";

import dynamic from "next/dynamic";
import type { DesignSlug } from "@/app/lib/pro-designs/schemas";
import { DesignSkeleton } from "@/app/components/pro-designs/DesignPreview";

// The editor reads the share link and localStorage while it initialises, so it
// renders on the client only (no server/client mismatch on restored values).
const ProDesignEditor = dynamic(() => import("@/app/components/pro-designs/ProDesignEditor"), {
  ssr: false,
  loading: () => (
    <div className="mx-auto h-[80vh] w-full max-w-[1480px] px-[clamp(12px,3vw,40px)] pt-28">
      <DesignSkeleton slug="profile-card" />
    </div>
  ),
});

export default function EditorLoader({ slug }: { slug: DesignSlug }) {
  return <ProDesignEditor slug={slug} />;
}
