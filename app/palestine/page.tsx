// app/palestine/page.tsx
"use client";

import { useEffect, useRef, useState } from "react";
import { FiCheck, FiCopy } from "react-icons/fi";
import {
  DataToken,
  KilnButton,
  KilnToast,
  MachinedSeam,
  PageHeader,
  SiteFooter,
  SpecChip,
} from "@/app/components/kiln";
import {
  MagneticDetent,
  ScrollTrigger,
  gsap,
  registerGsap,
  useGSAP,
} from "@/app/components/motion";
import { registerTranslations, useLang } from "@/app/lib/i18n";

registerGsap();

registerTranslations("ar", {
  "Palestinian flag": "علم فلسطين",
  "Copy solidarity tag": "نسخ وسم التضامن",
  "Copied #build_with_palestine": "تم نسخ #build_with_palestine",
  "Solidarity quote": "اقتباس تضامني",
});

interface ValueItem {
  index: string;
  title: string;
  body: string;
  barClass: string;
  borderClass: string;
}

const VALUES: readonly ValueItem[] = [
  {
    index: "01",
    title: "Humanity",
    body: "Every life carries dignity. We build with empathy and stand with those who endure hardship.",
    barClass: "bg-pal-red",
    borderClass: "border-pal-red",
  },
  {
    index: "02",
    title: "Justice",
    body: "We believe in equity and truth — that freedom and human rights belong to every single person.",
    barClass: "bg-ink",
    borderClass: "border-ink",
  },
  {
    index: "03",
    title: "Hope",
    body: "Through resilience, community, and creation, a future rooted in peace remains within reach.",
    barClass: "bg-pal-green",
    borderClass: "border-pal-green",
  },
];

export default function PalestinePage() {
  const { t, lang } = useLang();
  const rootRef = useRef<HTMLDivElement>(null);
  const copyTimerRef = useRef<number | null>(null);
  const [copied, setCopied] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  useGSAP(
    () => {
      const root = rootRef.current;
      if (!root) return;

      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const stripes = gsap.utils.toArray<HTMLElement>(
          "[data-flag-stripe]",
          root
        );
        const triangle = root.querySelector<HTMLElement>("[data-flag-triangle]");

        if (stripes.length > 0 || triangle) {
          const flagTl = gsap.timeline({
            defaults: { ease: "power3.out" },
          });

          if (stripes.length > 0) {
            flagTl.from(stripes, {
              scaleX: 0,
              duration: 0.7,
              stagger: 0.1,
              clearProps: "transform",
            });
          }

          if (triangle) {
            flagTl.from(
              triangle,
              {
                scaleX: 0,
                duration: 0.65,
                clearProps: "transform",
              },
              "-=0.45"
            );
          }
        }
      });
    },
    { scope: rootRef }
  );

  useGSAP(
    () => {
      const root = rootRef.current;
      if (!root) return;

      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const reveals = gsap.utils.toArray<HTMLElement>("[data-reveal]", root);
        if (reveals.length === 0) return;
        gsap.set(reveals, { y: 16, scale: 0.99, force3D: true });
        ScrollTrigger.batch(reveals, {
          start: "top 92%",
          end: "max",
          once: true,
          interval: 0.06,
          batchMax: 3,
          onEnter: (batch) => {
            gsap.to(batch, {
              y: 0,
              scale: 1,
              duration: 0.45,
              stagger: 0.05,
              ease: "power3.out",
              force3D: true,
              overwrite: true,
              clearProps: "transform",
            });
          },
        });
      });
    },
    { scope: rootRef }
  );

  const handleCopyTag = () => {
    const tag = "#build_with_palestine";
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(tag).catch(() => {});
    }
    setCopied(true);
    setToastMessage(t("Copied #build_with_palestine"));
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      setCopied(false);
      setToastMessage(null);
    }, 2200);
  };

  return (
    <div ref={rootRef} className="surface-canvas min-h-[100dvh] flex flex-col">
      <main className="flex-1 mx-auto w-full max-w-[1360px] px-[clamp(16px,4vw,52px)] pt-20 pb-16 sm:pt-24 sm:pb-24 lg:pt-28 lg:pb-28">
        {/* HERO HEADER */}
        <PageHeader
          breadcrumb={[
            { label: t("Home"), href: "/" },
            { label: t("Palestine") },
          ]}
          kicker={
            <span className="text-pal-red font-semibold">
              {t("Free Palestine")}
            </span>
          }
          title={
            <>
              <span className="block">{t("Resilience")}</span>
              <span className="block">
                <span className="text-pal-red font-medium">
                  {lang === "ar" ? "و" : "&"}
                </span>{" "}
                <span className="text-pal-green">{t("Solidarity")}</span>
              </span>
            </>
          }
          action={
            <div className="flex flex-wrap items-center gap-2">
              <SpecChip>{t("In Solidarity")}</SpecChip>
              <SpecChip>{t("Cairo · Egypt")}</SpecChip>
              <SpecChip>{t("Est. Always")}</SpecChip>
            </div>
          }
        />

        {/* MANIFESTO + FLAG SPECIMEN */}
        <section
          aria-label={t("In Solidarity")}
          className="mt-10 sm:mt-14 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-10 items-center"
        >
          <div className="lg:col-span-7 plate chamfer-md border border-seam/70 overflow-hidden">
            <div aria-hidden="true" className="flex h-[3px] w-full">
              <span className="w-[40%] bg-pal-red" />
              <span className="w-[20%] bg-ink" />
              <span className="w-[40%] bg-pal-green" />
            </div>

            <div className="p-6 sm:p-8 lg:p-10 text-start">
              <p className="font-sans text-base sm:text-lg lg:text-xl leading-relaxed text-ink-dim">
                {t(
                  "We stand with the people of Palestine. Beyond the code we write, we believe technology should serve "
                )}
                <strong className="font-semibold text-ink">
                  {t("humanity")}
                </strong>
                {t(
                  " — that every voice deserves to be heard, every story remembered, and every future built on justice and peace."
                )}
              </p>

              <div aria-hidden="true" className="my-6 h-px w-full bg-seam/60" />

              <div className="flex flex-wrap items-center gap-2.5">
                <SpecChip>{t("Stand for Humanity")}</SpecChip>
                <SpecChip>{t("Justice · Dignity · Hope")}</SpecChip>
                <SpecChip>{t("Technology in Service of People")}</SpecChip>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 plate-raised chamfer-lg border border-seam-strong/60 p-4 sm:p-5">
            <div className="mb-3 flex items-center justify-between gap-3 border-b border-seam/50 pb-3">
              <span className="font-sans text-[13px] font-semibold text-ink">
                {t("State of Palestine")}
              </span>
              <span
                lang="ar"
                dir="rtl"
                style={{
                  fontFamily: "var(--font-kiln-arabic), system-ui, sans-serif",
                }}
                className="text-[13px] font-medium text-ink-dim"
              >
                فلسطين
              </span>
            </div>

            <div
              role="img"
              aria-label={t("Palestinian flag")}
              dir="ltr"
              className="relative aspect-[5/3] w-full overflow-hidden chamfer-sm border border-seam-strong/70 bg-recess [contain:layout_style]"
            >
              <div className="absolute inset-0 flex flex-col">
                <span
                  data-flag-stripe
                  className="flex-1 origin-left bg-[#000000]"
                />
                <span
                  data-flag-stripe
                  className="flex-1 origin-left bg-[#FFFFFF]"
                />
                <span
                  data-flag-stripe
                  className="flex-1 origin-left bg-[#007A3D]"
                />
              </div>
              <div
                data-flag-triangle
                className="absolute inset-y-0 left-0 w-[40%] origin-left bg-[#CE1126]"
                style={{ clipPath: "polygon(0 0, 100% 50%, 0 100%)" }}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    "linear-gradient(135deg, rgba(255,255,255,0.12) 0%, transparent 46%, transparent 64%, rgba(0,0,0,0.08) 100%)",
                }}
              />
            </div>

            <div className="mt-3 flex items-center justify-between gap-3 border-t border-seam/50 pt-3">
              <span className="font-sans text-xs font-medium text-ink-dim">
                {t("We Will Not Look Away")}
              </span>
              <span aria-hidden="true" className="flex h-1.5 w-9 shrink-0">
                <span className="w-[40%] bg-pal-red" />
                <span className="w-[20%] bg-ink" />
                <span className="w-[40%] bg-pal-green" />
              </span>
            </div>
          </div>
        </section>

        {/* VALUES */}
        <MachinedSeam
          bench="01"
          label={t("What We Stand For")}
          className="mt-16 sm:mt-20"
        />

        <section
          aria-labelledby="values-heading"
          className="mt-10 sm:mt-14"
        >
          <div className="text-start">
            <div className="inline-flex items-center gap-2.5 font-sans text-sm font-semibold text-ink-dim">
              <span
                aria-hidden="true"
                className="h-1.5 w-5 shrink-0 bg-pal-red"
              />
              <span>{t("What We Stand For")}</span>
            </div>
            <h2
              id="values-heading"
              className="mt-3 text-kiln-l font-display font-bold text-ink"
            >
              {t("Three things we will never ")}
              <span className="text-pal-red">{t("compromise")}</span>
            </h2>
          </div>

          <div className="mt-8 sm:mt-10 grid grid-cols-1 gap-5 md:grid-cols-3 lg:gap-6">
            {VALUES.map((v) => (
              <article
                key={v.title}
                data-reveal
                className="plate chamfer-md border border-seam/70 p-6 sm:p-8 flex flex-col justify-between gap-6 transition-colors duration-200 hover:bg-recess/70 motion-reduce:transition-none"
              >
                <div>
                  <div className="flex items-center justify-between gap-4">
                    <DataToken>{v.index}</DataToken>
                    <span
                      aria-hidden="true"
                      className={`h-[3px] w-12 ${v.barClass}`}
                    />
                  </div>

                  <div
                    className={`mt-6 border-s-2 ${v.borderClass} ps-4 text-start`}
                  >
                    <h3 className="text-kiln-m font-display font-bold text-ink">
                      {t(v.title)}
                    </h3>
                    <p className="mt-3 font-sans text-[15.5px] leading-relaxed text-ink-dim">
                      {t(v.body)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-seam/40 pt-4">
                  <span
                    aria-hidden="true"
                    className="engraved-numeral text-3xl sm:text-4xl"
                  >
                    {v.index}
                  </span>
                  <span
                    aria-hidden="true"
                    className={`h-2 w-2 ${v.barClass}`}
                  />
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* QUOTE */}
        <section
          aria-label={t("Solidarity quote")}
          data-reveal
          className="mt-16 [contain:layout_style] sm:mt-20"
        >
          <figure className="plate-recess chamfer-lg border border-seam/60 overflow-hidden">
            <div aria-hidden="true" className="flex h-[3px] w-full">
              <span className="w-[40%] bg-pal-red" />
              <span className="w-[20%] bg-ink" />
              <span className="w-[40%] bg-pal-green" />
            </div>
            <div className="px-6 py-12 sm:px-12 sm:py-16 text-center">
              <blockquote className="mx-auto max-w-[26ch] text-kiln-l font-display font-medium text-ink">
                &ldquo;{t("To exist is to resist. We build so that every ")}
                <span className="font-bold text-pal-red">
                  {t("story is remembered")}
                </span>
                .&rdquo;
              </blockquote>
              <figcaption className="mt-5 font-sans text-sm font-semibold text-ink-dim">
                {t("— MEGA Devs · In Solidarity")}
              </figcaption>
            </div>
          </figure>
        </section>

        {/* TAKE ACTION */}
        <MachinedSeam
          bench="02"
          label={t("Take Action")}
          className="mt-16 sm:mt-20"
        />

        <section
          aria-labelledby="action-heading"
          className="mt-10 sm:mt-14"
        >
          <div className="text-start">
            <div className="inline-flex items-center gap-2.5 font-sans text-sm font-semibold text-ink-dim">
              <span
                aria-hidden="true"
                className="h-1.5 w-5 shrink-0 bg-pal-green"
              />
              <span>{t("Take Action")}</span>
            </div>
            <h2
              id="action-heading"
              className="mt-3 text-kiln-l font-display font-bold text-ink"
            >
              {t("Raise your voice. Build with ")}
              <span className="text-pal-green">{t("purpose")}</span>
            </h2>
          </div>

          <div
            data-reveal
            className="mt-8 plate-raised chamfer-lg border border-seam/70 overflow-hidden"
          >
            <div aria-hidden="true" className="flex h-[4px] w-full">
              <span className="w-[40%] bg-pal-red" />
              <span className="w-[20%] bg-ink" />
              <span className="w-[40%] bg-pal-green" />
            </div>

            <div className="p-5 sm:p-10 lg:p-12 flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
              <div className="max-w-[46ch] space-y-3 text-start">
                <h3 className="text-kiln-m font-display font-bold text-ink">
                  {t("Every voice counts")}
                </h3>
                <p className="font-sans text-base leading-relaxed text-ink-dim">
                  {t(
                    "Join the movement and share your solidarity. Amplify the stories that must not be forgotten."
                  )}
                </p>
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-3">
                <MagneticDetent strength={6}>
                  <KilnButton
                    variant="outline"
                    size="lg"
                    cursor="copy"
                    onClick={handleCopyTag}
                    aria-label={t("Copy solidarity tag")}
                    className="max-w-full px-4 sm:px-7 gap-2.5 sm:gap-3"
                  >
                    <span className="kiln-data font-bold text-[13.5px] sm:text-base">
                      #build_with_palestine
                    </span>
                    {copied ? (
                      <FiCheck aria-hidden="true" />
                    ) : (
                      <FiCopy aria-hidden="true" />
                    )}
                  </KilnButton>
                </MagneticDetent>
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
      <KilnToast message={toastMessage} />
    </div>
  );
}
