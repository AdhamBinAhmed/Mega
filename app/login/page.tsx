// app/login/page.tsx
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signInWithPopup } from "firebase/auth";
import { auth, googleProvider } from "../../lib/firebase";
import { registerTranslations, useLang } from "../lib/i18n";
import {
  DataToken,
  KilnButton,
  KilnWordmark,
  MachinedSeam,
  SiteFooter,
} from "../components/kiln";
import { MagneticDetent } from "../components/motion";

registerTranslations("ar", {
  "Portal Access": "بوابة الدخول",
  "Return to studio": "العودة للاستوديو",
  "Google Workspace / Account": "حساب Google",
  "Login terminated for 20 minutes for security reasons.":
    "تم إيقاف تسجيل الدخول لمدة ٢٠ دقيقة لأسباب أمنية.",
  "Unable to verify login availability. Please try again shortly.":
    "تعذّر التحقق من توفّر تسجيل الدخول. يرجى المحاولة بعد قليل.",
});

function GoogleMark() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="shrink-0"
    >
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

export default function LoginPage() {
  const { t } = useLang();
  const [error, setError] = useState("");
  const [locked, setLocked] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const router = useRouter();

  // Redirect if already logged in
  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((user) => {
      if (user) {
        router.push("/dashboard");
      }
    });
    return () => unsubscribe();
  }, [router]);

  useEffect(() => {
    fetch("/api/login-gate", { cache: "no-store" })
      .then((res) => res.json())
      .then((gate: { allowed?: boolean }) => setLocked(gate.allowed === false))
      .catch(() =>
        setError("Unable to verify login availability. Please try again shortly.")
      );
  }, []);

  const handleGoogleSignIn = async () => {
    if (locked || signingIn) return;
    try {
      setError("");
      setSigningIn(true);
      const response = await fetch("/api/login-gate", {
        method: "POST",
        cache: "no-store",
      });
      const gate = (await response.json()) as { allowed?: boolean };
      if (!response.ok || gate.allowed === false) {
        setLocked(true);
        setError("Login terminated for 20 minutes for security reasons.");
        return;
      }
      await signInWithPopup(auth, googleProvider);
      router.push("/dashboard");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "";
      setError(
        msg || t("Failed to sign in. Make sure Google Auth is enabled in Firebase.")
      );
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div className="relative z-10 min-h-[100dvh] flex flex-col">
      <main className="flex-1 flex items-center justify-center px-4 pt-28 pb-20 sm:px-6">
        <div className="w-full max-w-[440px]">
          <section
            aria-labelledby="login-heading"
            className="plate-raised chamfer-lg border border-seam/70 overflow-hidden"
          >
            <div aria-hidden="true" className="h-[3px] w-full bg-volt" />

            <div className="p-7 sm:p-10 text-start">
              <div className="flex items-center justify-between gap-3">
                <KilnWordmark size="sm" showSub={false} />
                <DataToken>01</DataToken>
              </div>

              <MachinedSeam
                bench="01"
                label={t("Portal Access")}
                className="mt-6"
              />

              <h1
                id="login-heading"
                className="mt-6 text-kiln-l font-display font-bold text-ink leading-tight"
              >
                {t("Sign In")}
              </h1>

              <p className="mt-3 font-sans text-sm sm:text-base leading-relaxed text-ink-dim">
                {t(
                  "Authenticate to manage your developer profile and secure your subdomain."
                )}
              </p>

              <div className="mt-8">
                <MagneticDetent strength={6} className="w-full">
                  <KilnButton
                    type="button"
                    variant="primary"
                    size="lg"
                    className="w-full justify-center"
                    onClick={handleGoogleSignIn}
                    disabled={locked || signingIn}
                    loading={signingIn}
                    cursor="launch"
                  >
                    <GoogleMark />
                    <span>
                      {signingIn ? t("Signing in...") : t("Sign in with Google")}
                    </span>
                  </KilnButton>
                </MagneticDetent>
              </div>

              <p className="mt-4 font-sans text-xs text-ink-mute">
                {t("Google Workspace / Account")}
              </p>

              {(locked || error) && (
                <div
                  role="alert"
                  aria-live="polite"
                  className="mt-5 plate-recess chamfer-sm border border-status-err/60 px-4 py-3 font-sans text-xs sm:text-sm text-status-err text-start"
                >
                  {error ||
                    t("Login terminated for 20 minutes for security reasons.")}
                </div>
              )}

              <div className="mt-7 border-t border-seam/60 pt-5 flex items-center justify-between gap-3">
                <Link
                  href="/"
                  className="inline-flex min-h-[44px] items-center font-sans text-sm font-medium text-ink-dim transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-volt-ink focus-visible:outline-offset-2"
                >
                  {t("Return to studio")}
                </Link>
                <span className="kiln-data text-xs text-ink-mute">
                  megadevs.site
                </span>
              </div>
            </div>
          </section>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
