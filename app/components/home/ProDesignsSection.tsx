"use client";

import { FiArrowRight } from "react-icons/fi";
import { KilnButton, MachinedSeam } from "@/app/components/kiln";
import ProDesignsGrid, { ReactBitsCredit } from "@/app/components/pro-designs/ProDesignsGrid";
import { useLang } from "@/app/lib/i18n";

/** Homepage "Pro Designs" section: three live, editable component previews. */
export default function ProDesignsSection() {
  const { t } = useLang();
  return (
    <section id="pro-designs" aria-labelledby="pro-designs-heading" className="scroll-mt-24 py-12 sm:py-16">
      <div className="mx-auto max-w-[1360px] px-[clamp(16px,4vw,52px)]">
        <MachinedSeam label={t("Pro Designs")} accentTick />
        <div className="mb-8 mt-6 flex flex-wrap items-end justify-between gap-5">
          <div className="max-w-[62ch]">
            <h2 id="pro-designs-heading" className="text-kiln-l font-display font-bold text-ink text-start">
              {t("Pro Designs")}
            </h2>
            <p className="mt-3 font-sans text-[15.5px] leading-relaxed text-ink-dim">
              {t("Interactive cards you can customize live, then copy as code or share as a link.")}
            </p>
          </div>
          <KilnButton variant="ghost" size="md" href="/pro-designs">
            <span>{t("See all designs")}</span>
            <FiArrowRight aria-hidden="true" className="rtl:rotate-180" />
          </KilnButton>
        </div>
        <ProDesignsGrid />
        <div className="mt-6">
          <ReactBitsCredit />
        </div>
      </div>
    </section>
  );
}
