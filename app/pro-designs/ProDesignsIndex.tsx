"use client";

import { MachinedSeam, SiteFooter } from "@/app/components/kiln";
import ProDesignsGrid, { ReactBitsCredit } from "@/app/components/pro-designs/ProDesignsGrid";
import { useLang } from "@/app/lib/i18n";

export default function ProDesignsIndex() {
  const { t } = useLang();
  return (
    <>
      <main className="mx-auto max-w-[1360px] px-[clamp(16px,4vw,52px)] pb-16 pt-28">
        <MachinedSeam label={t("Pro Designs")} accentTick />
        <h1 className="mt-6 text-kiln-xl font-display font-bold text-ink text-start">{t("Pro Designs")}</h1>
        <p className="mb-10 mt-3 max-w-[62ch] font-sans text-[15.5px] leading-relaxed text-ink-dim">
          {t("Interactive cards you can customize live, then copy as code or share as a link.")}
        </p>
        <ProDesignsGrid headingLevel={2} />
        <div className="mt-8">
          <ReactBitsCredit />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
