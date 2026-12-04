// app/components/kiln/StudioTelemetryPlate.tsx
"use client";

import { FiArrowRight } from "react-icons/fi";
import { registerTranslations, useLang } from "@/app/lib/i18n";
import { CairoClock } from "./CairoClock";
import { KilnButton } from "./KilnButton";

registerTranslations("ar", {
  "Studio telemetry": "بيانات الاستوديو",
});

export interface StudioTelemetryPlateProps {
  className?: string;
}

export function StudioTelemetryPlate({
  className,
}: StudioTelemetryPlateProps = {}) {
  const { t } = useLang();

  return (
    <aside
      aria-label={t("Studio telemetry")}
      className={[
        "plate-raised chamfer-lg relative flex flex-col gap-5 overflow-hidden p-5 sm:p-6",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-0 start-0 h-1 w-28 bg-volt"
      />

      {/* Top calibration strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-seam/60 pb-4 pt-1">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            aria-hidden="true"
            className="h-2 w-2 shrink-0 bg-volt"
          />
          <span className="truncate font-sans text-[13.5px] font-semibold text-ink text-start">
            {t("Cairo · UTC+3")}
          </span>
        </div>
        <CairoClock />
      </div>

      {/* Middle studio spec row */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="flex items-center border-s-2 border-seam-strong ps-3">
          <span className="font-sans text-[14px] font-semibold text-ink text-start">
            {t("2 Engineers · Cairo")}
          </span>
        </div>
        <div className="flex items-center border-s-2 border-seam-strong ps-3">
          <span className="font-sans text-[14px] font-semibold text-ink text-start">
            {t("EN · AR Native")}
          </span>
        </div>
      </div>

      {/* Bottom recessed portfolio launch slot */}
      <div className="plate-recess chamfer-sm relative flex flex-col gap-4 overflow-hidden p-4 ps-5 sm:p-5 sm:ps-6">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 start-0 w-[3px] bg-volt"
        />
        <p className="font-sans text-[14.5px] font-medium leading-snug text-ink text-start">
          {t("Launch your free developer portfolio on megadevs.site")}
        </p>
        <KilnButton
          variant="primary"
          size="md"
          href="/login"
          cursor="build"
          className="w-full sm:w-auto sm:self-start"
        >
          <span>{t("Start free")}</span>
          <FiArrowRight aria-hidden="true" className="rtl:rotate-180" />
        </KilnButton>
      </div>
    </aside>
  );
}
