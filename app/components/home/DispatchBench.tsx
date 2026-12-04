// app/components/home/DispatchBench.tsx
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
  FiArrowRight,
  FiArrowUpRight,
  FiCheck,
  FiCopy,
  FiGithub,
  FiMail,
  FiPhone,
  FiSend,
} from "react-icons/fi";
import {
  CairoClock,
  KilnButton,
  MachinedSeam,
  SpecChip,
  StatusChip,
} from "@/app/components/kiln";
import {
  gsap,
  MagneticDetent,
  registerGsap,
  useGSAP,
} from "@/app/components/motion";
import { registerTranslations, useLang } from "@/app/lib/i18n";

registerTranslations("ar", {
  Telegram: "تيليجرام",
  Phone: "الهاتف",
  "Copy Phone": "نسخ الهاتف",
  "Studio Dispatch": "بيانات التواصل",
  "Direct dispatch channels": "قنوات التواصل المباشر",
  "Photo of Adham Ahmed": "صورة أدهم أحمد",
  "Photo of Seif El-Din Ismail": "صورة سيف الدين إسماعيل",
});

interface Engineer {
  id: string;
  name: string;
  tag: "Founder" | "CTO";
  role: string;
  image: string;
  telegram: string;
  github: string;
}

const ENGINEERS: readonly Engineer[] = [
  {
    id: "adham",
    name: "Adham Ahmed",
    tag: "Founder",
    role: "Frontend, ROM & Web Developer",
    image: "/developers/ahmed.jpg",
    telegram: "https://t.me/llxcd_EG",
    github: "https://github.com/AdhamBinAhmed",
  },
  {
    id: "seif",
    name: "Seif El-Din Ismail",
    tag: "CTO",
    role: "Full Stack & Root Developer",
    image: "/developers/seif.jpg",
    telegram: "https://t.me/X_oEG",
    github: "https://github.com/QOS3",
  },
];

interface DispatchChannel {
  id: "email" | "phone";
  label: string;
  display: string;
  copyValue: string;
  href: string;
  copyAriaLabel: string;
  icon: "mail" | "phone";
}

const DISPATCH_CHANNELS: readonly DispatchChannel[] = [
  {
    id: "email",
    label: "Email",
    display: "megatrondevs@gmail.com",
    copyValue: "megatrondevs@gmail.com",
    href: "mailto:megatrondevs@gmail.com",
    copyAriaLabel: "Copy Email",
    icon: "mail",
  },
  {
    id: "phone",
    label: "Phone",
    display: "+20 102 338 2444",
    copyValue: "+20 102 338 2444",
    href: "tel:+201023382444",
    copyAriaLabel: "Copy Phone",
    icon: "phone",
  },
];

async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback for restricted contexts without navigator.clipboard access
    }
  }

  if (typeof document === "undefined") return false;
  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.top = "-9999px";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function DispatchBench() {
  const { t } = useLang();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const voltBandRef = useRef<HTMLElement | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (copyTimerRef.current !== null) {
        clearTimeout(copyTimerRef.current);
        copyTimerRef.current = null;
      }
    };
  }, []);

  const handleCopy = useCallback(async (id: string, value: string) => {
    const copied = await copyTextToClipboard(value);
    if (!copied || !isMountedRef.current) return;

    if (copyTimerRef.current !== null) {
      clearTimeout(copyTimerRef.current);
    }
    setCopiedId(id);
    copyTimerRef.current = setTimeout(() => {
      copyTimerRef.current = null;
      if (isMountedRef.current) {
        setCopiedId((prev) => (prev === id ? null : prev));
      }
    }, 1400);
  }, []);

  useGSAP(
    () => {
      registerGsap();
      const root = rootRef.current;
      if (!root) return;

      const mm = gsap.matchMedia();

      mm.add(
        {
          desktop:
            "(min-width: 1024px) and (prefers-reduced-motion: no-preference)",
          mobile:
            "(max-width: 1023.98px) and (prefers-reduced-motion: no-preference)",
        },
        (ctx) => {
          const { desktop } = ctx.conditions as { desktop: boolean };
          const devsSection = root.querySelector<HTMLElement>("#developers");
          const contactSection = root.querySelector<HTMLElement>("#contact");

          const devCards = devsSection
            ? gsap.utils.toArray<HTMLElement>("[data-reveal]", devsSection)
            : [];
          if (devsSection && devCards.length > 0) {
            gsap.from(devCards, {
              y: 16,
              scale: 0.99,
              duration: 0.44,
              stagger: 0.06,
              ease: "power3.out",
              force3D: true,
              willChange: "transform",
              clearProps: "transform,willChange",
              scrollTrigger: {
                trigger: devsSection,
                start: "top 88%",
                end: "max",
                once: true,
              },
            });
          }

          const contactCards = contactSection
            ? gsap.utils.toArray<HTMLElement>("[data-reveal]", contactSection)
            : [];
          if (contactSection && contactCards.length > 0) {
            gsap.from(contactCards, {
              y: 16,
              scale: 0.99,
              duration: 0.44,
              stagger: 0.05,
              ease: "power3.out",
              force3D: true,
              willChange: "transform",
              clearProps: "transform,willChange",
              scrollTrigger: {
                trigger: contactSection,
                start: "top 88%",
                end: "max",
                once: true,
              },
            });
          }

          if (desktop && voltBandRef.current) {
            gsap.from(voltBandRef.current, {
              y: 16,
              duration: 0.45,
              ease: "power3.out",
              force3D: true,
              willChange: "transform",
              clearProps: "transform,willChange",
              scrollTrigger: {
                trigger: voltBandRef.current,
                start: "top 90%",
                end: "max",
                once: true,
              },
            });
          }
        }
      );
    },
    { scope: rootRef }
  );

  return (
    <div ref={rootRef} data-bench="06" className="relative z-10">
      {/* 1. Team Chassis */}
      <section
        id="developers"
        aria-labelledby="developers-heading"
        className="bg-plate border-t border-seam/70 py-16 sm:py-24"
      >
        <div className="mx-auto max-w-[1360px] px-[clamp(16px,4vw,52px)]">
          <MachinedSeam bench="06" label={t("Dispatch")} accentTick />

          <div className="mt-8 space-y-4 text-start">
            <div className="inline-flex items-center gap-2.5 font-sans text-sm font-semibold text-ink-dim">
              <span
                aria-hidden="true"
                className="h-1.5 w-5 shrink-0 bg-volt-ink"
              />
              <span>{t("The Team")}</span>
            </div>

            <h2
              id="developers-heading"
              className="text-kiln-xl font-display font-bold text-ink text-start"
            >
              {t("Meet the ")}
              <span className="text-volt-ink">{t("engineers")}</span>
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 lg:mt-12 lg:grid-cols-[1.15fr_1fr] lg:items-start lg:gap-8 lg:pb-8">
            {ENGINEERS.map((dev, index) => (
              <div
                key={dev.id}
                className={index === 1 ? "lg:translate-y-8" : undefined}
              >
                <article
                  data-cursor="inspect"
                  data-reveal=""
                  className="plate-raised chamfer-lg group relative flex flex-col gap-6 overflow-hidden border border-seam/60 p-6 sm:p-8"
                >
                  <span
                    aria-hidden="true"
                    className={[
                      "pointer-events-none absolute top-0 start-0 h-1 w-24",
                      index === 0 ? "bg-volt" : "bg-seam-strong",
                    ].join(" ")}
                  />

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <SpecChip>{t(dev.tag)}</SpecChip>
                    <StatusChip status="live" label={t("Available")} />
                  </div>

                  <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
                    <div className="plate-recess chamfer-md w-fit shrink-0 p-1.5">
                      <Image
                        src={dev.image}
                        alt={t(`Photo of ${dev.name}`)}
                        width={88}
                        height={88}
                        sizes="88px"
                        loading="eager"
                        decoding="async"
                        className="chamfer-sm h-[88px] w-[88px] object-cover grayscale-[15%] contrast-[1.04] transition-[filter] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:grayscale-0 group-hover:contrast-100 motion-reduce:transition-none"
                      />
                    </div>

                    <div className="min-w-0 flex-1 space-y-1.5 text-start">
                      <h3 className="text-kiln-m font-display font-bold text-ink">
                        {dev.name}
                      </h3>
                      <p className="font-sans text-[15px] font-medium leading-snug text-ink-dim">
                        {t(dev.role)}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 border-t border-seam/60 pt-5">
                    <KilnButton
                      variant="recess"
                      size="sm"
                      href={dev.telegram}
                      target="_blank"
                      rel="noopener noreferrer"
                      cursor="launch"
                      className="before:absolute before:-inset-y-1.5 before:inset-x-0 before:content-['']"
                    >
                      <FiSend aria-hidden="true" />
                      <span>{t("Telegram")}</span>
                      <FiArrowUpRight
                        aria-hidden="true"
                        className="text-ink-mute rtl:-scale-x-100"
                      />
                    </KilnButton>

                    <KilnButton
                      variant="recess"
                      size="sm"
                      href={dev.github}
                      target="_blank"
                      rel="noopener noreferrer"
                      cursor="launch"
                      className="before:absolute before:-inset-y-1.5 before:inset-x-0 before:content-['']"
                    >
                      <FiGithub aria-hidden="true" />
                      <span>GitHub</span>
                      <FiArrowUpRight
                        aria-hidden="true"
                        className="text-ink-mute rtl:-scale-x-100"
                      />
                    </KilnButton>
                  </div>
                </article>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 2. Direct Dispatch Contact */}
      <section
        id="contact"
        aria-labelledby="contact-heading"
        className="bg-canvas border-t border-seam/70 py-16 sm:py-24"
      >
        <div className="mx-auto max-w-[1360px] px-[clamp(16px,4vw,52px)]">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start lg:gap-12">
            {/* Start 7 cols: Direct Contact Dispatch */}
            <div className="flex flex-col gap-8 lg:col-span-7">
              <div className="space-y-4 text-start">
                <div className="inline-flex items-center gap-2.5 font-sans text-sm font-semibold text-ink-dim">
                  <span
                    aria-hidden="true"
                    className="h-1.5 w-5 shrink-0 bg-volt-ink"
                  />
                  <span>{t("Get in Touch")}</span>
                </div>

                <h2
                  id="contact-heading"
                  className="text-kiln-xl font-display font-bold text-ink text-start"
                >
                  {t("Start the brief.")}
                </h2>

                <p className="max-w-[58ch] font-sans text-base leading-relaxed text-ink-dim sm:text-[17px] text-start">
                  {t(
                    "Have a project? We're two engineers ready to turn your idea into production-grade software — from first commit to live deploy."
                  )}
                </p>
              </div>

              <div
                role="group"
                aria-label={t("Direct dispatch channels")}
                className="flex flex-col gap-4"
              >
                {DISPATCH_CHANNELS.map((channel) => {
                  const isCopied = copiedId === channel.id;
                  return (
                    <div
                      key={channel.id}
                      data-reveal=""
                      className="plate chamfer-md relative flex flex-col gap-4 overflow-hidden border border-seam/60 p-4 ps-5 sm:flex-row sm:items-center sm:justify-between sm:p-5 sm:ps-6"
                    >
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-y-3 start-0 w-[3px] bg-volt-ink"
                      />

                      <a
                        href={channel.href}
                        data-cursor="launch"
                        className="group flex min-h-[44px] min-w-0 flex-1 items-center gap-3.5 text-start focus-visible:outline-2 focus-visible:outline-volt-ink focus-visible:outline-offset-2"
                      >
                        <span
                          aria-hidden="true"
                          className="plate-recess chamfer-sm flex h-11 w-11 shrink-0 items-center justify-center text-ink-dim transition-colors duration-150 group-hover:text-volt-ink"
                        >
                          {channel.icon === "mail" ? (
                            <FiMail className="size-[18px]" />
                          ) : (
                            <FiPhone className="size-[18px]" />
                          )}
                        </span>

                        <span className="min-w-0 flex-1">
                          <span className="block font-sans text-[13px] font-semibold text-ink-dim text-start">
                            {t(channel.label)}
                          </span>
                          <span className="mt-0.5 block truncate text-start">
                            <span className="kiln-data text-[15px] font-bold text-ink transition-colors duration-150 group-hover:text-volt-ink sm:text-[16px]">
                              {channel.display}
                            </span>
                          </span>
                        </span>

                        <FiArrowUpRight
                          aria-hidden="true"
                          className="size-4 shrink-0 text-ink-mute transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-volt-ink rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5"
                        />
                      </a>

                      <div className="flex shrink-0 items-center justify-end border-t border-seam/60 pt-3 sm:border-t-0 sm:border-s sm:border-seam/60 sm:ps-4 sm:pt-0">
                        <KilnButton
                          variant="recess"
                          size="sm"
                          cursor="copy"
                          aria-label={
                            isCopied ? t("Copied") : t(channel.copyAriaLabel)
                          }
                          onClick={() =>
                            handleCopy(channel.id, channel.copyValue)
                          }
                          className="before:absolute before:-inset-y-1.5 before:inset-x-0 before:content-['']"
                        >
                          {isCopied ? (
                            <>
                              <FiCheck
                                aria-hidden="true"
                                className="text-volt-ink"
                              />
                              <span className="text-volt-ink">
                                {t("Copied")}
                              </span>
                            </>
                          ) : (
                            <>
                              <FiCopy aria-hidden="true" />
                              <span>{t("Copy")}</span>
                            </>
                          )}
                        </KilnButton>
                      </div>
                    </div>
                  );
                })}
              </div>

              <span className="sr-only" aria-live="polite">
                {copiedId ? t("Copied") : ""}
              </span>
            </div>

            {/* End 5 cols: Studio Dispatch Spec Sheet */}
            <aside
              data-reveal=""
              aria-label={t("Studio Dispatch")}
              className="plate-raised chamfer-md relative overflow-hidden border border-seam/60 p-6 sm:p-8 lg:col-span-5"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-0 start-0 h-1 w-24 bg-volt"
              />

              <div className="flex items-center gap-2.5 border-b border-seam/60 pb-4 pt-1">
                <span aria-hidden="true" className="h-2 w-2 shrink-0 bg-volt" />
                <h3 className="font-sans text-sm font-semibold text-ink">
                  {t("Studio Dispatch")}
                </h3>
              </div>

              <dl className="divide-y divide-seam/60">
                <div className="flex items-center justify-between gap-4 py-4">
                  <dt className="font-sans text-sm font-medium text-ink-dim text-start">
                    {t("Timezone")}
                  </dt>
                  <dd className="font-sans text-sm font-semibold text-ink text-end">
                    {t("UTC+3 (Cairo)")}
                  </dd>
                </div>

                <div className="flex items-center justify-between gap-4 py-4">
                  <dt className="font-sans text-sm font-medium text-ink-dim text-start">
                    {t("Languages")}
                  </dt>
                  <dd className="font-sans text-sm font-semibold text-ink text-end">
                    {t("Arabic · English")}
                  </dd>
                </div>

                {/* [CONFIRM] */}
                <div className="flex items-center justify-between gap-4 py-4">
                  <dt className="font-sans text-sm font-medium text-ink-dim text-start">
                    {t("Response Time")}
                  </dt>
                  <dd className="text-end">
                    <span className="kiln-data text-sm font-bold text-ink">
                      <bdi dir="ltr">&lt; 24h</bdi>
                    </span>
                  </dd>
                </div>

                <div className="flex items-center justify-between gap-4 py-4">
                  <dt className="font-sans text-sm font-medium text-ink-dim text-start">
                    {t("Availability")}
                  </dt>
                  <dd className="text-end">
                    <StatusChip status="live" label={t("Available")} />
                  </dd>
                </div>

                <div className="flex items-center justify-between gap-4 pt-4">
                  <dt className="font-sans text-sm font-medium text-ink-dim text-start">
                    {t("Studio Time")}
                  </dt>
                  <dd className="text-end">
                    <CairoClock />
                  </dd>
                </div>
              </dl>
            </aside>
          </div>
        </div>
      </section>

      {/* 3. Full-bleed Kiln Volt Origin & Launch Band */}
      <section
        ref={voltBandRef}
        aria-labelledby="origin-heading"
        className="surface-volt relative overflow-hidden border-t border-seam py-16 [contain:layout_style] sm:py-24"
      >
        <div className="mx-auto max-w-[1360px] px-[clamp(16px,4vw,52px)]">
          <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-[44rem] space-y-4 text-start">
              <div className="inline-flex items-center gap-2.5 font-sans text-sm font-semibold text-ink-dim">
                <span aria-hidden="true" className="h-1.5 w-6 shrink-0 bg-ink" />
                <span>{t("The Origin Story")}</span>
              </div>

              <h2
                id="origin-heading"
                className="text-kiln-xl font-display font-bold text-ink text-start"
              >
                {t("Curious how ")}
                <bdi dir="ltr" className="font-light">
                  MEGA Devs
                </bdi>
                {t(" started?")}
              </h2>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-4">
              <MagneticDetent>
                <KilnButton
                  variant="primary"
                  size="lg"
                  href="/history"
                  cursor="inspect"
                >
                  <span>{t("Read our story")}</span>
                  <FiArrowRight aria-hidden="true" className="rtl:rotate-180" />
                </KilnButton>
              </MagneticDetent>

              <KilnButton
                variant="outline"
                size="lg"
                href="/login"
                cursor="build"
              >
                {t("Open portal")}
              </KilnButton>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

export default DispatchBench;
