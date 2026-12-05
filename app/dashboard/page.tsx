"use client";

import { useState, useEffect, useDeferredValue, useMemo, useCallback } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  FiArrowUpRight,
  FiBox,
  FiCamera,
  FiCheck,
  FiChevronDown,
  FiCircle,
  FiCompass,
  FiCopy,
  FiDisc,
  FiImage,
  FiLayers,
  FiMaximize2,
  FiMonitor,
  FiPlus,
  FiRadio,
  FiRefreshCw,
  FiSmartphone,
  FiStar,
  FiSun,
  FiTrash2,
  FiWind,
  FiZap,
} from "react-icons/fi";
import { collection, doc, getDoc, query, where, getDocs, deleteField } from "firebase/firestore";
// Firebase storage imports removed for Cloudinary
import { onAuthStateChanged, signOut, User } from "firebase/auth";
import { db, auth } from "../../lib/firebase";
import { useRouter } from "next/navigation";
import PremiumProfileCard from "../components/PremiumProfileCard";
import ProProfile from "../components/ProProfile";
import CardDesignEditor from "../components/pro-designs/CardDesignEditor";
import DesignPortfolio, { CardSessionContext } from "../components/pro-designs/DesignPortfolio";
import { normalizeStored, serializeStored, type StoredCardDesign } from "../lib/pro-designs/config";
import { DESIGNS, DESIGN_BY_SLUG, type Config } from "../lib/pro-designs/schemas";
import { useLang } from "../lib/i18n";
import { cleanSlug, isReservedSlug } from "../lib/reserved";
import { addQuotaWrite, newBatch } from "../lib/rateLimit";
import "./dashboard.css";
import "../[subdomain]/subdomain-bg.css";

const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

// Mirror the per-field caps in firestore.rules (profileShapeOk). A value over
// a cap makes the whole save fail with "Missing or insufficient permissions".
const MAX_CUSTOM_LINKS = 20;
const FIELD_CAPS: Record<string, number> = {
  name: 120, role: 200, gmail: 254, telegram: 200, whatsapp: 40,
  instagram: 200, facebook: 200, github: 200, phone: 40,
};

const ACCENT_THEMES = [
  { id: "blue", label: "Electric Blue", swatch: "#38bdf8" },
  { id: "purple", label: "Deep Purple", swatch: "#a78bfa" },
  { id: "emerald", label: "Neon Emerald", swatch: "#34d399" },
  { id: "rose", label: "Cyber Rose", swatch: "#fb7185" },
  { id: "amber", label: "Solar Amber", swatch: "#fbbf24" },
  { id: "slate", label: "Monochrome Slate", swatch: "#94a3b8" },
] as const;

function normalizeExternalUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (/^(https?:\/\/|mailto:|tel:|\/)/i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

function CollapseBody({ open, children }: { open: boolean; children: React.ReactNode }) {
  return (
    <div
      className={`collapse-body ${open ? "is-open" : ""}`}
      aria-hidden={!open}
      inert={!open || undefined}
    >
      <div className="collapse-body-clip">
        <div className="form-section-body">{children}</div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { t } = useLang();
  const prefersReduced = useReducedMotion();
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    subdomain: "",
    name: "",
    role: "",
    photoUrl: "",
    customBgUrl: "",
    telegram: "",
    github: "",
    phone: "",
    instagram: "",
    facebook: "",
    whatsapp: "",
    gmail: "",
    backgroundStyle: "bg-grid", // default
    themeColor: "blue",
    proDesign: false,
    glassyEffect: true,
    cursorSpotlight: false,
    tiltEffect: false,
    particlesEffect: false,
    gradientBorder: false,
    holographicFoil: false,
    cyberGlitch: false,
    levitationFloat: false,
    neonPulse: false,
    sonarPulse: false,
    scanlineEffect: false,
    shineSweep: false,
    borderBeam: false,
    starfield: false,
    customLinks: [] as { id: string, title: string, url: string }[],
    cardDesign: null as StoredCardDesign | null,
  });
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [bgImageFile, setBgImageFile] = useState<File | null>(null);
  const [bgImagePreview, setBgImagePreview] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isDraggingBg, setIsDraggingBg] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");
  const [copiedLink, setCopiedLink] = useState(false);
  const [previewDevice, setPreviewDevice] = useState<"desktop" | "phone">("desktop");
  const [previewKey, setPreviewKey] = useState(0);
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    "01": true, "02": false, "03": false, "04": false, "05": false, "06": false,
  });
  // Card design: session-only props (webcam) and the "Replay intro" counter
  // live here and are never saved.
  const [cardSession, setCardSession] = useState<Config>({});
  const [cardReplay, setCardReplay] = useState(0);
  const toggleSection = (n: string) =>
    setOpenSections((s) => ({ ...s, [n]: !s[n] }));

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (!currentUser) {
        router.push("/login");
        return;
      }
      setUser(currentUser);

      try {
        const q = query(collection(db, "profiles"), where("uid", "==", currentUser.uid));
        const snapshot = await getDocs(q);
        if (!snapshot.empty) {
          const profileDoc = snapshot.docs[0];
          const data = profileDoc.data();
          setFormData({
            subdomain: profileDoc.id,
            name: data.name || "",
            role: data.role || "",
            photoUrl: data.photoUrl || "",
            customBgUrl: data.customBgUrl || "",
            telegram: data.telegram || "",
            github: data.github || "",
            phone: data.phone || "",
            instagram: data.instagram || "",
            facebook: data.facebook || "",
            whatsapp: data.whatsapp || "",
            gmail: data.gmail || "",
            backgroundStyle: data.backgroundStyle || "bg-grid",
            themeColor: data.themeColor || "blue",
            proDesign: data.proDesign || false,
            glassyEffect: data.glassyEffect !== undefined ? data.glassyEffect : true,
            cursorSpotlight: data.cursorSpotlight || false,
            tiltEffect: data.tiltEffect || false,
            particlesEffect: data.particlesEffect || false,
            gradientBorder: data.gradientBorder || false,
            holographicFoil: data.holographicFoil || false,
            cyberGlitch: data.cyberGlitch || false,
            levitationFloat: data.levitationFloat || false,
            neonPulse: data.neonPulse || false,
            sonarPulse: data.sonarPulse || false,
            scanlineEffect: data.scanlineEffect || false,
            shineSweep: data.shineSweep || false,
            borderBeam: data.borderBeam || false,
            starfield: data.starfield || false,
            customLinks: data.customLinks || [],
            cardDesign: normalizeStored(data.cardDesign),
          });
          if (data.photoUrl) setImagePreview(data.photoUrl);
          if (data.customBgUrl) setBgImagePreview(data.customBgUrl);
          setIsEditing(true);
        }
      } catch (err) {
        console.error("Error fetching profile", err);
      }
      setLoadingAuth(false);
    });

    return () => unsubscribe();
  }, [router]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const target = e.target;
    const value = target.type === "checkbox" ? (target as HTMLInputElement).checked : target.value;
    setFormData({ ...formData, [target.name]: value });
  };

  const handleCustomLinkChange = (index: number, field: "title" | "url", value: string) => {
    // Build a new row object instead of mutating the existing one in place,
    // so React reliably sees the change and the live preview updates.
    const newLinks = formData.customLinks.map((link, i) =>
      i === index ? { ...link, [field]: value } : link
    );
    setFormData({ ...formData, customLinks: newLinks });
  };

  const handleAddCustomLink = () => {
    if (formData.customLinks.length >= MAX_CUSTOM_LINKS) return;
    setFormData({
      ...formData,
      customLinks: [...formData.customLinks, { id: Date.now().toString(), title: "", url: "" }]
    });
  };

  const handleRemoveCustomLink = (index: number) => {
    const newLinks = [...formData.customLinks];
    newLinks.splice(index, 1);
    setFormData({ ...formData, customLinks: newLinks });
  };

  const handleCopyLink = async () => {
    if (!formData.subdomain) return;
    const url = `https://${formData.subdomain.toLowerCase()}.megadevs.site`;
    try {
      await navigator.clipboard?.writeText(url);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = url;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      textarea.remove();
    }
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess(false);

    const trimmedName = formData.name.trim();
    if (!formData.subdomain.trim() || !trimmedName) {
      setOpenSections((s) => ({ ...s, "01": true }));
      setError(t("Subdomain and Name are required."));
      return;
    }

    if (!user) {
      setError(t("You must be signed in to save."));
      return;
    }

    // Normalize + validate the subdomain.
    const cleanSubdomain = cleanSlug(formData.subdomain);
    if (!cleanSubdomain) {
      setOpenSections((s) => ({ ...s, "01": true }));
      setError(t("Please choose a valid subdomain (letters, numbers, hyphens)."));
      return;
    }
    if (!isEditing && isReservedSlug(cleanSubdomain)) {
      setOpenSections((s) => ({ ...s, "01": true }));
      setError(t(`"${cleanSubdomain}" is a reserved name. Please choose another.`));
      return;
    }

    const normalizedTelegram = normalizeExternalUrl(formData.telegram);
    const normalizedGithub = normalizeExternalUrl(formData.github);
    const normalizedInstagram = normalizeExternalUrl(formData.instagram);
    const normalizedFacebook = normalizeExternalUrl(formData.facebook);
    const normalizedCustomLinks = formData.customLinks.map((link) => ({
      ...link,
      title: link.title.trim(),
      url: normalizeExternalUrl(link.url),
    }));

    const outgoing: Record<string, string> = {
      name: trimmedName, role: formData.role.trim(), gmail: formData.gmail.trim(),
      telegram: normalizedTelegram, whatsapp: formData.whatsapp.trim(),
      instagram: normalizedInstagram, facebook: normalizedFacebook,
      github: normalizedGithub, phone: formData.phone.trim(),
    };
    const tooLong = Object.keys(FIELD_CAPS).find((k) => outgoing[k].length > FIELD_CAPS[k]);
    if (tooLong) {
      setError(`"${tooLong}" is too long (max ${FIELD_CAPS[tooLong]} characters).`);
      return;
    }
    if (normalizedCustomLinks.length > MAX_CUSTOM_LINKS) {
      setError(`You can add at most ${MAX_CUSTOM_LINKS} custom links.`);
      return;
    }

    setIsSubmitting(true);
    try {
      console.log("Starting Firebase write for:", cleanSubdomain);

      if (!process.env.NEXT_PUBLIC_FIREBASE_API_KEY) {
        throw new Error("Firebase API key is missing. Did you restart the server?");
      }

      if (!isEditing) {
        const existingDoc = await getDoc(doc(db, "profiles", cleanSubdomain));
        if (existingDoc.exists()) {
          throw new Error(`The subdomain "${cleanSubdomain}" is already taken by someone else.`);
        }
      }

      let finalPhotoUrl = formData.photoUrl;

      // Upload image to Cloudinary if provided
      if (imageFile) {
        const uploadData = new FormData();
        uploadData.append('file', imageFile);
        uploadData.append('upload_preset', process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET || 'my_preset');

        const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || 'my_cloud_name';
        const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
          method: 'POST',
          body: uploadData,
        });

        if (!res.ok) {
          throw new Error('Failed to upload image to Cloudinary. Make sure your upload preset is set to unsigned.');
        }
        const data = await res.json();
        finalPhotoUrl = data.secure_url;
      }

      let finalCustomBgUrl = formData.customBgUrl;

      // Upload background image to Cloudinary if provided
      if (bgImageFile) {
        const uploadData = new FormData();
        uploadData.append('file', bgImageFile);
        uploadData.append('upload_preset', process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET || 'my_preset');

        const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || 'my_cloud_name';
        const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
          method: 'POST',
          body: uploadData,
        });

        if (!res.ok) {
          throw new Error('Failed to upload background image to Cloudinary. Make sure your upload preset is set to unsigned.');
        }
        const data = await res.json();
        finalCustomBgUrl = data.secure_url;
      }

      // Write the profile and the rate-limit counter in one batch, so the
      // per-account 5/24h quota is enforced atomically by the security rules.
      const batch = newBatch();
      await addQuotaWrite(batch, user.uid);
      batch.set(doc(db, "profiles", cleanSubdomain), {
        uid: user.uid,
        name: trimmedName,
        role: formData.role.trim(),
        photoUrl: finalPhotoUrl,
        customBgUrl: finalCustomBgUrl,
        telegram: normalizedTelegram,
        github: normalizedGithub,
        phone: formData.phone.trim(),
        instagram: normalizedInstagram,
        facebook: normalizedFacebook,
        whatsapp: formData.whatsapp.trim(),
        backgroundStyle: formData.backgroundStyle,
        themeColor: formData.themeColor,
        proDesign: formData.proDesign,
        glassyEffect: formData.glassyEffect,
        cursorSpotlight: formData.cursorSpotlight,
        tiltEffect: formData.tiltEffect,
        particlesEffect: formData.particlesEffect,
        gradientBorder: formData.gradientBorder,
        holographicFoil: formData.holographicFoil,
        cyberGlitch: formData.cyberGlitch,
        levitationFloat: formData.levitationFloat,
        neonPulse: formData.neonPulse,
        sonarPulse: formData.sonarPulse,
        scanlineEffect: formData.scanlineEffect,
        shineSweep: formData.shineSweep,
        borderBeam: formData.borderBeam,
        starfield: formData.starfield,
        gmail: formData.gmail.trim(),
        customLinks: normalizedCustomLinks,
        // Saved as a validated JSON string: the security rules only cap its
        // size (a per-prop rule check exceeds Firestore's 1,000-expression
        // limit), and every read re-validates it with readStored(). With no
        // design the key is removed rather than set to null.
        cardDesign: serializeStored(formData.cardDesign) ?? deleteField(),
        updatedAt: new Date().toISOString(),
      }, { merge: true });

      // Add a 10-second timeout so it doesn't hang forever
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error("Firebase write timed out (10s). Database might not be created or rules are blocking it.")), 10000)
      );

      await Promise.race([batch.commit(), timeoutPromise]);

      console.log("Firebase write successful!");
      setFormData((f) => ({
        ...f,
        subdomain: cleanSubdomain,
        name: trimmedName,
        telegram: normalizedTelegram,
        github: normalizedGithub,
        instagram: normalizedInstagram,
        facebook: normalizedFacebook,
        customLinks: normalizedCustomLinks,
      }));
      setIsEditing(true);
      setSuccess(true);
    } catch (err: unknown) {
      console.error("Firebase Error:", err);
      const msg = err instanceof Error ? err.message : "";
      setError(msg || "Failed to create profile. Make sure your Firestore database is created and rules allow writes.");
    }
    setIsSubmitting(false);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
  };

  const handleFile = (file: File) => {
    if (!file.type.startsWith("image/")) {
      setError("Please upload an image file.");
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setError("Images must be 10 MB or smaller.");
      return;
    }
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const handleBgFile = (file: File) => {
    if (!file.type.startsWith("image/")) {
      setError("Please upload an image file.");
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setError("Images must be 10 MB or smaller.");
      return;
    }
    setBgImageFile(file);
    setBgImagePreview(URL.createObjectURL(file));
  };

  // Keep the expensive animated preview from competing with form input, while
  // preserving hook order during the initial authentication loading state.
  const previewProfile = { ...formData, photoUrl: imagePreview || formData.photoUrl };
  const deferredPreviewProfile = useDeferredValue(previewProfile);
  const cardIdentity = useMemo(
    () => ({
      name: deferredPreviewProfile.name,
      role: deferredPreviewProfile.role,
      subdomain: deferredPreviewProfile.subdomain,
      photoUrl: deferredPreviewProfile.photoUrl,
    }),
    [deferredPreviewProfile.name, deferredPreviewProfile.role, deferredPreviewProfile.subdomain, deferredPreviewProfile.photoUrl]
  );
  const onCardWebcamError = useCallback(
    (err: Error) => {
      setCardSession((prev) => ({ ...prev, webcam: false }));
      setError(`Camera unavailable${err?.message ? `: ${err.message}` : ""}`);
    },
    []
  );
  const cardSessionValue = useMemo(
    () => ({ session: cardSession, replay: cardReplay, onWebcamError: onCardWebcamError }),
    [cardSession, cardReplay, onCardWebcamError]
  );
  // Card design media goes to Cloudinary like the profile photo, so the saved
  // config holds a permanent https URL (never a tab-local blob: URL).
  const uploadCardMedia = useCallback(async (file: File, kind: "image" | "video") => {
    const uploadData = new FormData();
    uploadData.append("file", file);
    uploadData.append("upload_preset", process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET || "my_preset");
    const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || "my_cloud_name";
    const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/${kind}/upload`, {
      method: "POST",
      body: uploadData,
    });
    if (!res.ok) throw new Error("Upload failed");
    const data = await res.json();
    if (typeof data.secure_url !== "string") throw new Error("Upload failed");
    return data.secure_url as string;
  }, []);

  if (loadingAuth) {
    return <div style={{ height: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#050507", color: "white", fontFamily: "monospace" }}>{t("Loading Secure Dashboard...")}</div>;
  }

  const isLive = isEditing && !!formData.subdomain;
  const activeAccent =
    ACCENT_THEMES.find((item) => item.id === formData.themeColor) ?? ACCENT_THEMES[0];
  const displaySubdomain = (formData.subdomain || "yourname").toLowerCase();

  return (
    <div className="create-root">
      {/* CONTENT */}
      <div className="content">
        <motion.div
          initial={prefersReduced ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: prefersReduced ? 0 : 0.36, ease: [0.16, 1, 0.3, 1] }}
        >

          {/* DASH ACTIONS */}
          <div className="dash-actions">
            {isLive && (
              <a
                href={`/${formData.subdomain.toLowerCase()}`}
                target="_blank"
                rel="noopener noreferrer"
                className="back-btn"
                data-cursor="launch"
              >
                <FiArrowUpRight aria-hidden="true" className="rtl:-scale-x-100" />
                <span>{t("View Live Site")}</span>
              </a>
            )}
            <Link href="/builder" className="back-btn" data-cursor="launch">{t("Website Builder")}</Link>
            <button type="button" className="theme-btn" data-cursor="inspect" onClick={() => signOut(auth)}>{t("Sign Out")}</button>
          </div>

          {/* DASH HEADER */}
          <div className="dash-header">
            <div>
              <div className="dash-eyebrow">
                <span aria-hidden="true" className="dash-eyebrow-bar" />
                <span>{isEditing ? t("Editing Profile") : t("New Profile")}</span>
              </div>
              <h1 className="title">{isEditing ? t("Edit Your") : t("Create Your")} <em>{t("Profile")}</em></h1>
              <p className="sub">{isEditing ? t("Update your details below to keep your developer presence fresh.") : t("Launch your own personalized developer page on the Mega Devs network. Pick your custom subdomain and start shining.")}</p>
            </div>

            {isEditing && (
              <div className="status-card glass-card">
                <span className={`status-pill ${isLive ? "live" : "draft"}`}>
                  <span className="status-dot" /> {isLive ? t("Live") : t("Draft")}
                </span>
                <div className="status-url">{(formData.subdomain || "yourname").toLowerCase()}.megadevs.site</div>
                <button type="button" className="copy-btn" data-cursor="copy" onClick={handleCopyLink}>
                  {copiedLink ? <FiCheck aria-hidden="true" size={14} /> : <FiCopy aria-hidden="true" size={14} />}
                  <span>{copiedLink ? t("Copied ✓") : t("Copy Link")}</span>
                </button>
              </div>
            )}
          </div>

          {/* ── PRO DESIGN BANNER (always visible) ── */}
          <div className={`pro-banner ${formData.proDesign ? "is-on" : ""}`}>
            <div className="pro-banner-copy">
              <div className="pro-banner-title">
                {t("Pro Design")} {formData.proDesign ? t("· ON") : ""}
              </div>
              <div className="pro-banner-desc">
                {t("Replace your whole page with the cinematic portfolio layout — aurora background, parallax hero & tilt link grid. Uses your name, role, photo & links.")}
              </div>
            </div>
            <button
              type="button"
              className={`pro-toggle-btn ${formData.proDesign ? "is-on" : ""}`}
              data-cursor="build"
              // Pro Design and a portfolio design are alternative layouts.
              onClick={() => setFormData((f) => ({ ...f, proDesign: !f.proDesign, cardDesign: f.proDesign ? f.cardDesign : null }))}
            >
              {formData.proDesign ? t("✓ Enabled — Turn Off") : t("Enable Pro Design")}
            </button>
          </div>

          {/* ── PORTFOLIO DESIGN BANNERS: same on/off model as Pro Design ── */}
          {DESIGNS.map((design) => {
            const on = formData.cardDesign?.slug === design.slug;
            return (
              <div key={design.slug} className={`pro-banner ${on ? "is-on" : ""}`}>
                <div className="pro-banner-copy">
                  <div className="pro-banner-title">
                    {t(design.title)} {on ? t("· ON") : ""}
                  </div>
                  <div className="pro-banner-desc">{t(design.bannerDescription)}</div>
                </div>
                <button
                  type="button"
                  className={`pro-toggle-btn ${on ? "is-on" : ""}`}
                  data-cursor="build"
                  onClick={() => {
                    setCardSession({});
                    setFormData((f) => ({
                      ...f,
                      // One full-page layout at a time: turning a design on
                      // turns Pro Design and the other designs off.
                      cardDesign: on ? null : { slug: design.slug, config: {} },
                      proDesign: on ? f.proDesign : false,
                    }));
                    if (!on) setOpenSections((s) => ({ ...s, "06": true }));
                  }}
                >
                  {on ? t("✓ Enabled — Turn Off") : `${t("Enable")} ${t(design.title)}`}
                </button>
              </div>
            );
          })}

          {success && (
            <div className="success-box">
              <h3>{t("Profile Saved!")}</h3>
              <p style={{ marginTop: '8px' }}>
                Your site is live at: <strong><a href={`http://${formData.subdomain.toLowerCase()}.megadevs.site`} style={{ color: 'inherit' }}>{formData.subdomain.toLowerCase()}.megadevs.site</a></strong>
              </p>
              <p style={{ fontSize: '0.8rem', marginTop: '12px', opacity: 0.8 }}>
                (For local testing: go to <a href={`/${formData.subdomain.toLowerCase()}`} style={{ color: 'inherit' }}>/{formData.subdomain.toLowerCase()}</a> or setup host file)
              </p>
            </div>
          )}

          {error && <div className="error-box">{error}</div>}

          <div className="dashboard-layout">
            {/* ── FORM ── */}
            <form id="profile-form" className="form form-col" onSubmit={handleSubmit} noValidate>

              <div className={`form-section glass-card ${openSections["01"] ? "open" : ""}`}>
                <button type="button" className="form-section-head" onClick={() => toggleSection("01")}>
                  <span className="form-section-num">01</span>
                  <div>
                    <div className="form-section-title">{t("Basics")}</div>
                    <div className="form-section-desc">{t("Your identity on the network")}</div>
                  </div>
                  <FiChevronDown aria-hidden="true" className="form-section-chevron" size={18} />
                </button>
                <CollapseBody open={openSections["01"]}>

                <div className="form-group">
                  <label className="label">{t("Custom Subdomain")}</label>
                  <div className="subdomain-group">
                    <input
                      type="text" className="input" name="subdomain"
                      placeholder="e.g. adham" value={formData.subdomain} onChange={handleChange} required
                      disabled={isEditing}
                      style={isEditing ? { opacity: 0.5, cursor: "not-allowed" } : {}}
                    />
                    <div className="subdomain-suffix">.megadevs.site</div>
                  </div>
                </div>

                <div className="form-group">
                  <label className="label">{t("Full Name")}</label>
                  <input
                    type="text" className="input" name="name" maxLength={120}
                    placeholder="John Doe" value={formData.name} onChange={handleChange} required
                  />
                </div>

                <div className="form-group">
                  <label className="label">{t("Role / Tagline")}</label>
                  <input
                    type="text" className="input" name="role" maxLength={200}
                    placeholder="Frontend Developer" value={formData.role} onChange={handleChange}
                  />
                </div>

                <div className="form-group">
                  <label className="label">{t("Gmail Address")}</label>
                  <input
                    type="email" className="input" name="gmail" maxLength={254}
                    placeholder="your.email@gmail.com" value={formData.gmail} onChange={handleChange}
                  />
                </div>
                </CollapseBody>
              </div>

              <div className={`form-section glass-card ${openSections["02"] ? "open" : ""}`}>
                <button type="button" className="form-section-head" onClick={() => toggleSection("02")}>
                  <span className="form-section-num">02</span>
                  <div>
                    <div className="form-section-title">{t("Profile Photo")}</div>
                    <div className="form-section-desc">{t("Shown on your avatar ring")}</div>
                  </div>
                  <FiChevronDown aria-hidden="true" className="form-section-chevron" size={18} />
                </button>
                <CollapseBody open={openSections["02"]}>

                <div
                  role="button"
                  tabIndex={0}
                  data-cursor="build"
                  className={`dropzone ${isDragging ? "dragging" : ""}`}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  onClick={() => document.getElementById("fileInput")?.click()}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      document.getElementById("fileInput")?.click();
                    }
                  }}
                >
                  {imagePreview ? (
                    <>
                      <img src={imagePreview} alt="Preview" className="dropzone-img" />
                      <span style={{ fontSize: "0.85rem", color: "var(--text)" }}>{t("Click or drop to change")}</span>
                    </>
                  ) : (
                    <>
                      <FiCamera aria-hidden="true" size={28} style={{ color: "var(--volt-ink)", margin: "0 auto 8px", display: "block" }} />
                      <span style={{ fontSize: "0.9rem" }}>{t("Drag & drop an image, or click to browse")}</span>
                    </>
                  )}
                  <input
                    type="file"
                    id="fileInput"
                    accept="image/*"
                    style={{ display: "none" }}
                    onClick={(e) => e.stopPropagation()}
                    onChange={handleFileChange}
                  />
                </div>
                </CollapseBody>
              </div>

              <div className={`form-section glass-card ${openSections["03"] ? "open" : ""}`}>
                <button type="button" className="form-section-head" onClick={() => toggleSection("03")}>
                  <span className="form-section-num">03</span>
                  <div>
                    <div className="form-section-title">{t("Social Links")}</div>
                    <div className="form-section-desc">{t("Where people can reach you")}</div>
                  </div>
                  <FiChevronDown aria-hidden="true" className="form-section-chevron" size={18} />
                </button>
                <CollapseBody open={openSections["03"]}>

                <div className="grid-2-col">
                  <div className="form-group">
                    <label className="label">{t("Telegram Link")}</label>
                    <input
                      type="url" className="input" name="telegram" maxLength={200}
                      placeholder="https://t.me/username" value={formData.telegram} onChange={handleChange}
                    />
                  </div>
                  <div className="form-group">
                    <label className="label">{t("WhatsApp Link / Number")}</label>
                    <input
                      type="text" className="input" name="whatsapp" maxLength={40}
                      placeholder="https://wa.me/1234567890" value={formData.whatsapp} onChange={handleChange}
                    />
                  </div>
                </div>

                <div className="grid-2-col">
                  <div className="form-group">
                    <label className="label">{t("Instagram Link")}</label>
                    <input
                      type="url" className="input" name="instagram" maxLength={200}
                      placeholder="https://instagram.com/username" value={formData.instagram} onChange={handleChange}
                    />
                  </div>
                  <div className="form-group">
                    <label className="label">{t("Facebook Link")}</label>
                    <input
                      type="url" className="input" name="facebook" maxLength={200}
                      placeholder="https://facebook.com/username" value={formData.facebook} onChange={handleChange}
                    />
                  </div>
                </div>

                <div className="grid-2-col">
                  <div className="form-group">
                    <label className="label">{t("GitHub Link")}</label>
                    <input
                      type="url" className="input" name="github" maxLength={200}
                      placeholder="https://github.com/username" value={formData.github} onChange={handleChange}
                    />
                  </div>
                  <div className="form-group">
                    <label className="label">{t("Phone Number")}</label>
                    <input
                      type="tel" className="input" name="phone" maxLength={40}
                      placeholder="+1 234 567 8900" value={formData.phone} onChange={handleChange}
                    />
                  </div>
                </div>
                </CollapseBody>
              </div>

              <div className={`form-section glass-card ${openSections["04"] ? "open" : ""}`}>
                <button type="button" className="form-section-head" onClick={() => toggleSection("04")}>
                  <span className="form-section-num">04</span>
                  <div>
                    <div className="form-section-title">{t("Appearance")}</div>
                    <div className="form-section-desc">{t("Background, accent color & effects")}</div>
                  </div>
                  <FiChevronDown aria-hidden="true" className="form-section-chevron" size={18} />
                </button>
                <CollapseBody open={openSections["04"]}>

                <div className="grid-2-col" style={formData.proDesign ? { opacity: 0.4, pointerEvents: "none" } : undefined}>
                  <div className="form-group">
                    <label className="label">{t("Background Style")}</label>
                    <select className="select" name="backgroundStyle" value={formData.backgroundStyle} onChange={handleChange}>
                      <option value="bg-grid">Grid & Glow (Default)</option>
                      <option value="bg-aurora">Aurora Borealis</option>
                      <option value="bg-cyber">Cyberpunk Grid</option>
                      <option value="bg-stars">Starlight Space</option>
                      <option value="bg-holo">Holographic Scanlines</option>
                      <option value="bg-glass">Frosted Glass Orbs</option>
                      <option value="bg-mesh">Gradient Mesh</option>
                      <option value="bg-matrix">Digital Rain</option>
                      <option value="bg-vapor">Vaporwave Sunset</option>
                      <option value="bg-topo">Topographic Lines</option>
                      <option value="bg-bokeh">Floating Bokeh</option>
                      <option value="bg-liquid">Liquid Chrome</option>
                      <option value="bg-nebula">Cosmic Nebula (New)</option>
                      <option value="bg-plasma">Plasma Field (New)</option>
                      <option value="bg-circuit">Circuit Board (New)</option>
                      <option value="noise">Static Noise</option>
                      <option value="plain">Plain Dark</option>
                      <option value="custom">Custom Image</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="label">{t("Accent Color Theme")}</label>
                    <select className="select" name="themeColor" value={formData.themeColor} onChange={handleChange}>
                      {ACCENT_THEMES.map((theme) => (
                        <option key={theme.id} value={theme.id}>{theme.label}</option>
                      ))}
                    </select>
                    <div className="swatch-row" role="group" aria-label={t("Accent Color Theme")}>
                      {ACCENT_THEMES.map((theme) => (
                        <button
                          key={theme.id}
                          type="button"
                          className={`swatch-btn ${formData.themeColor === theme.id ? "active" : ""}`}
                          title={theme.label}
                          aria-label={theme.label}
                          aria-pressed={formData.themeColor === theme.id}
                          onClick={() => setFormData((f) => ({ ...f, themeColor: theme.id }))}
                        >
                          <span className="swatch-dot" style={{ background: theme.swatch }} />
                        </button>
                      ))}
                    </div>
                  </div>

                  {formData.backgroundStyle === "custom" && (
                    <div className="form-group" style={{ gridColumn: "1 / -1" }}>
                      <label className="label">{t("Custom Background Image")}</label>
                      <div
                        role="button"
                        tabIndex={0}
                        data-cursor="build"
                        className={`dropzone ${isDraggingBg ? "dragging" : ""}`}
                        onDragOver={(e) => { e.preventDefault(); setIsDraggingBg(true); }}
                        onDragLeave={() => setIsDraggingBg(false)}
                        onDrop={(e) => {
                          e.preventDefault();
                          setIsDraggingBg(false);
                          if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                            handleBgFile(e.dataTransfer.files[0]);
                          }
                        }}
                        onClick={() => document.getElementById("bgFileInput")?.click()}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            document.getElementById("bgFileInput")?.click();
                          }
                        }}
                      >
                        {bgImagePreview ? (
                          <>
                            <img src={bgImagePreview} alt="BG Preview" className="dropzone-img" style={{ borderRadius: '12px', width: '100%', height: '160px', objectFit: 'cover' }} />
                            <span style={{ fontSize: "0.85rem", color: "var(--text)" }}>{t("Click or drop to change background")}</span>
                          </>
                        ) : (
                          <>
                            <FiImage aria-hidden="true" size={28} style={{ color: "var(--volt-ink)", margin: "0 auto 8px", display: "block" }} />
                            <span style={{ fontSize: "0.9rem" }}>{t("Drag & drop a background image, or click to browse")}</span>
                          </>
                        )}
                        <input
                          type="file"
                          id="bgFileInput"
                          accept="image/*"
                          style={{ display: "none" }}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) => {
                            if (e.target.files && e.target.files[0]) {
                              handleBgFile(e.target.files[0]);
                            }
                          }}
                        />
                      </div>
                    </div>
                  )}
                </div>

                <div className="effects-grid" style={formData.proDesign || formData.cardDesign ? { opacity: 0.4, pointerEvents: "none" } : undefined}>
                <div className="toggle-row">
                  <input
                    type="checkbox"
                    name="glassyEffect"
                    id="glassyEffect"
                    checked={formData.glassyEffect}
                    onChange={handleChange}
                  />
                  <label htmlFor="glassyEffect">
                    <FiBox aria-hidden="true" className="toggle-icon" size={15} />
                    <span>Glassy Effect (Frosted translucent buttons)</span>
                  </label>
                </div>

                <div className="toggle-row">
                  <input
                    type="checkbox"
                    name="cursorSpotlight"
                    id="cursorSpotlight"
                    checked={formData.cursorSpotlight}
                    onChange={handleChange}
                  />
                  <label htmlFor="cursorSpotlight">
                    <FiCompass aria-hidden="true" className="toggle-icon" size={15} />
                    <span>Cursor Spotlight (Glow follows the mouse)</span>
                  </label>
                </div>

                <div className="toggle-row">
                  <input
                    type="checkbox"
                    name="tiltEffect"
                    id="tiltEffect"
                    checked={formData.tiltEffect}
                    onChange={handleChange}
                  />
                  <label htmlFor="tiltEffect">
                    <FiLayers aria-hidden="true" className="toggle-icon" size={15} />
                    <span>3D Tilt (Card tilts toward cursor)</span>
                  </label>
                </div>

                <div className="toggle-row">
                  <input
                    type="checkbox"
                    name="particlesEffect"
                    id="particlesEffect"
                    checked={formData.particlesEffect}
                    onChange={handleChange}
                  />
                  <label htmlFor="particlesEffect">
                    <FiCircle aria-hidden="true" className="toggle-icon" size={15} />
                    <span>Ambient Particles (Floating light specks)</span>
                  </label>
                </div>

                <div className="toggle-row">
                  <input
                    type="checkbox"
                    name="gradientBorder"
                    id="gradientBorder"
                    checked={formData.gradientBorder}
                    onChange={handleChange}
                  />
                  <label htmlFor="gradientBorder">
                    <FiDisc aria-hidden="true" className="toggle-icon" size={15} />
                    <span>Animated Gradient Border (Spinning ring)</span>
                  </label>
                </div>

                <div className="toggle-row">
                  <input
                    type="checkbox"
                    name="holographicFoil"
                    id="holographicFoil"
                    checked={formData.holographicFoil}
                    onChange={handleChange}
                  />
                  <label htmlFor="holographicFoil">
                    <FiLayers aria-hidden="true" className="toggle-icon" size={15} />
                    <span>Holographic Foil Sheen (Prism sweep)</span>
                  </label>
                </div>

                <div className="toggle-row">
                  <input
                    type="checkbox"
                    name="cyberGlitch"
                    id="cyberGlitch"
                    checked={formData.cyberGlitch}
                    onChange={handleChange}
                  />
                  <label htmlFor="cyberGlitch">
                    <FiZap aria-hidden="true" className="toggle-icon" size={15} />
                    <span>Cyberpunk Text Glitch (RGB channel split)</span>
                  </label>
                </div>

                <div className="toggle-row">
                  <input
                    type="checkbox"
                    name="levitationFloat"
                    id="levitationFloat"
                    checked={formData.levitationFloat}
                    onChange={handleChange}
                  />
                  <label htmlFor="levitationFloat">
                    <FiWind aria-hidden="true" className="toggle-icon" size={15} />
                    <span>3D Zero-Gravity Float (Smooth levitation)</span>
                  </label>
                </div>

                <div className="toggle-row">
                  <input
                    type="checkbox"
                    name="neonPulse"
                    id="neonPulse"
                    checked={formData.neonPulse}
                    onChange={handleChange}
                  />
                  <label htmlFor="neonPulse">
                    <FiDisc aria-hidden="true" className="toggle-icon" size={15} />
                    <span>Neon Outer Aura Pulse (Ambient glow)</span>
                  </label>
                </div>

                <div className="toggle-row">
                  <input
                    type="checkbox"
                    name="sonarPulse"
                    id="sonarPulse"
                    checked={formData.sonarPulse}
                    onChange={handleChange}
                  />
                  <label htmlFor="sonarPulse">
                    <FiRadio aria-hidden="true" className="toggle-icon" size={15} />
                    <span>Avatar Sonar Ripples (Radar pulse)</span>
                  </label>
                </div>

                <div className="toggle-row">
                  <input
                    type="checkbox"
                    name="scanlineEffect"
                    id="scanlineEffect"
                    checked={formData.scanlineEffect}
                    onChange={handleChange}
                  />
                  <label htmlFor="scanlineEffect">
                    <FiMonitor aria-hidden="true" className="toggle-icon" size={15} />
                    <span>CRT Matrix Scanlines (Retro display lines)</span>
                  </label>
                </div>

                <div className="toggle-row">
                  <input
                    type="checkbox"
                    name="shineSweep"
                    id="shineSweep"
                    checked={formData.shineSweep}
                    onChange={handleChange}
                  />
                  <label htmlFor="shineSweep">
                    <FiSun aria-hidden="true" className="toggle-icon" size={15} />
                    <span>Glint Shine Sweep (Diagonal light glide)</span>
                  </label>
                </div>

                <div className="toggle-row">
                  <input
                    type="checkbox"
                    name="borderBeam"
                    id="borderBeam"
                    checked={formData.borderBeam}
                    onChange={handleChange}
                  />
                  <label htmlFor="borderBeam">
                    <FiMaximize2 aria-hidden="true" className="toggle-icon" size={15} />
                    <span>Border Light Beam (Orbiting edge beam)</span>
                  </label>
                </div>

                <div className="toggle-row">
                  <input
                    type="checkbox"
                    name="starfield"
                    id="starfield"
                    checked={formData.starfield}
                    onChange={handleChange}
                  />
                  <label htmlFor="starfield">
                    <FiStar aria-hidden="true" className="toggle-icon" size={15} />
                    <span>Twinkling Starfield (Animated star layer)</span>
                  </label>
                </div>
                </div>
                </CollapseBody>
              </div>

              <div className={`form-section glass-card ${openSections["05"] ? "open" : ""}`}>
                <button type="button" className="form-section-head" onClick={() => toggleSection("05")}>
                  <span className="form-section-num">05</span>
                  <div>
                    <div className="form-section-title">{t("Custom Links")}</div>
                    <div className="form-section-desc">{t("Add anything — LinkedIn, portfolio, anything else")}</div>
                  </div>
                  <FiChevronDown aria-hidden="true" className="form-section-chevron" size={18} />
                </button>
                <CollapseBody open={openSections["05"]}>

                {formData.customLinks.map((link, index) => (
                  <div key={link.id} className="link-row">
                    <input
                      type="text"
                      className="input"
                      placeholder="Link Title (e.g. LinkedIn)"
                      value={link.title}
                      onChange={(e) => handleCustomLinkChange(index, "title", e.target.value)}
                      style={{ flex: 1 }}
                    />
                    <input
                      type="url"
                      className="input"
                      placeholder="URL (https://...)"
                      value={link.url}
                      onChange={(e) => handleCustomLinkChange(index, "url", e.target.value)}
                      style={{ flex: 2 }}
                    />
                    <button
                      type="button"
                      data-cursor="inspect"
                      onClick={() => handleRemoveCustomLink(index)}
                      className="link-remove-btn"
                      aria-label={t("Remove")}
                    >
                      <FiTrash2 aria-hidden="true" size={14} />
                      <span>{t("Remove")}</span>
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  data-cursor="build"
                  onClick={handleAddCustomLink}
                  className="link-add-btn"
                >
                  <FiPlus aria-hidden="true" size={15} />
                  <span>{t("Add Custom Link")}</span>
                </button>
                </CollapseBody>
              </div>

              {formData.cardDesign && (
              <div className={`form-section glass-card ${openSections["06"] ? "open" : ""}`}>
                <button type="button" className="form-section-head" onClick={() => toggleSection("06")}>
                  <span className="form-section-num">06</span>
                  <div>
                    <div className="form-section-title">{t("Design options")}</div>
                    <div className="form-section-desc">
                      {t(DESIGN_BY_SLUG[formData.cardDesign.slug].title)} · {t("colors, effects & motion")}
                    </div>
                  </div>
                  <FiChevronDown aria-hidden="true" className="form-section-chevron" size={18} />
                </button>
                <CollapseBody open={openSections["06"]}>
                  <CardDesignEditor
                    value={formData.cardDesign}
                    onChange={(next) => setFormData((f) => ({ ...f, cardDesign: next, proDesign: next ? false : f.proDesign }))}
                    identity={cardIdentity}
                    session={cardSession}
                    onSessionChange={setCardSession}
                    onReplay={() => setCardReplay((n) => n + 1)}
                    uploader={uploadCardMedia}
                  />
                </CollapseBody>
              </div>
              )}
            </form>

            {/* ── LIVE PREVIEW ── */}
            <div className="preview-col">
              <div className="preview-sticky">
                <div className="preview-bench glass-card">
                  <span aria-hidden="true" className="preview-bench-bar" />

                  <div className="preview-header">
                    <div className="preview-meta">
                      <div className="preview-label">
                        <span className="preview-label-dot" />
                        <span>{t("Live Preview")}</span>
                      </div>
                      <span className="preview-mode-pill">
                        <span
                          className="preview-mode-swatch"
                          style={{ background: formData.proDesign || formData.cardDesign ? "var(--volt)" : activeAccent.swatch }}
                        />
                        <span>{formData.cardDesign ? t("Portfolio design") : formData.proDesign ? t("Pro Design") : activeAccent.label}</span>
                      </span>
                    </div>

                    <div className="preview-controls" role="group" aria-label={t("Preview device")}>
                      <div className="preview-device-switch">
                        <button
                          type="button"
                          data-cursor="inspect"
                          className={previewDevice === "desktop" ? "active" : ""}
                          onClick={() => setPreviewDevice("desktop")}
                        >
                          <FiMonitor aria-hidden="true" size={13} />
                          <span>{t("Desktop")}</span>
                        </button>
                        <button
                          type="button"
                          data-cursor="inspect"
                          className={previewDevice === "phone" ? "active" : ""}
                          onClick={() => setPreviewDevice("phone")}
                        >
                          <FiSmartphone aria-hidden="true" size={13} />
                          <span>{t("Phone")}</span>
                        </button>
                      </div>
                      <button
                        type="button"
                        data-cursor="inspect"
                        className="preview-refresh"
                        onClick={() => setPreviewKey((key) => key + 1)}
                        title={t("Restart preview animations")}
                        aria-label={t("Restart preview animations")}
                      >
                        <FiRefreshCw aria-hidden="true" size={13} />
                      </button>
                    </div>
                  </div>

                  <div className="browser-chrome">
                    <div className="browser-dots"><span /><span /><span /></div>
                    <div className="browser-url">{displaySubdomain}.megadevs.site</div>
                    {isLive ? (
                      <a
                        className="preview-open"
                        data-cursor="launch"
                        href={`/${displaySubdomain}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={t("View Live Site")}
                        aria-label={t("View Live Site")}
                      >
                        <FiArrowUpRight aria-hidden="true" size={14} className="rtl:-scale-x-100" />
                      </a>
                    ) : (
                      <span className="browser-mode-tag">{formData.cardDesign ? "DESIGN" : formData.proDesign ? "PRO" : "CARD"}</span>
                    )}
                  </div>

                  <div className={`preview-stage preview-stage--${previewDevice}`}>
                    <CardSessionContext.Provider value={cardSessionValue}>
                    <div className={`preview-frame preview-frame--${previewDevice}`} data-theme="dark" key={previewKey}>
                      {formData.cardDesign ? (
                        <div className="preview-pro-wrap">
                          <DesignPortfolio profile={{ ...deferredPreviewProfile, customBgUrl: bgImagePreview || "" }} preview />
                        </div>
                      ) : formData.proDesign ? (
                        deferredPreviewProfile.name ? (
                          <div className="preview-pro-wrap">
                            <ProProfile profile={deferredPreviewProfile} preview />
                          </div>
                        ) : (
                          <div className="preview-empty">
                            <div className="preview-empty-card">
                              <div className="preview-empty-avatar" style={{ borderColor: "var(--volt)" }} />
                              <div className="preview-empty-line preview-empty-line--title" />
                              <div className="preview-empty-line preview-empty-line--sub" />
                              <div className="preview-empty-chips">
                                <span /><span /><span />
                              </div>
                            </div>
                            <p className="preview-empty-text">{t("Fill in your name to see a live preview")}</p>
                          </div>
                        )
                      ) : (
                        <>
                          {formData.backgroundStyle === "bg-grid" && <div className="bg-grid" />}
                          {(formData.backgroundStyle === "bg-grid" || formData.backgroundStyle === "bg-glow") && <div className="bg-glow" />}
                          {formData.backgroundStyle === "noise" && <div className="noise" />}
                          {formData.backgroundStyle === "bg-aurora" && <div className="bg-aurora" />}
                          {formData.backgroundStyle === "bg-cyber" && <div className="bg-cyber" />}
                          {formData.backgroundStyle === "bg-stars" && <div className="bg-stars" />}
                          {formData.backgroundStyle === "bg-holo" && <div className="bg-holo" />}
                          {formData.backgroundStyle === "bg-glass" && <div className="bg-glass-orbs" />}
                          {formData.backgroundStyle === "bg-mesh" && <div className="bg-mesh" />}
                          {formData.backgroundStyle === "bg-matrix" && <div className="bg-matrix" />}
                          {formData.backgroundStyle === "bg-vapor" && <div className="bg-vapor" />}
                          {formData.backgroundStyle === "bg-topo" && <div className="bg-topo" />}
                          {formData.backgroundStyle === "bg-bokeh" && <div className="bg-bokeh" />}
                          {formData.backgroundStyle === "bg-liquid" && <div className="bg-liquid" />}
                          {formData.backgroundStyle === "bg-nebula" && <div className="bg-nebula" />}
                          {formData.backgroundStyle === "bg-plasma" && <div className="bg-plasma" />}
                          {formData.backgroundStyle === "bg-circuit" && <div className="bg-circuit" />}
                          {formData.backgroundStyle === "custom" && bgImagePreview && (
                            <div style={{
                              position: "absolute", inset: 0, pointerEvents: "none",
                              backgroundImage: `url(${bgImagePreview})`, backgroundSize: "cover",
                              backgroundPosition: "center", opacity: 0.3,
                            }} />
                          )}
                          {deferredPreviewProfile.name ? (
                            <PremiumProfileCard profile={deferredPreviewProfile} bgStyle={formData.backgroundStyle} />
                          ) : (
                            <div className="preview-empty">
                              <div className="preview-empty-card">
                                <div className="preview-empty-avatar" style={{ borderColor: activeAccent.swatch }} />
                                <div className="preview-empty-line preview-empty-line--title" />
                                <div className="preview-empty-line preview-empty-line--sub" />
                                <div className="preview-empty-chips">
                                  <span /><span /><span />
                                </div>
                              </div>
                              <p className="preview-empty-text">{t("Fill in your name to see a live preview")}</p>
                            </div>
                          )}
                        </>
                      )}
                    </div>
                    </CardSessionContext.Provider>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* ── SAVE BAR ── */}
          <div className="save-bar glass-panel">
            <div className="save-bar-meta">
              <span className="save-bar-dot" />
              <div className="save-bar-info">
                <strong>{isSubmitting ? t("Saving changes...") : isEditing ? t("Editing existing profile") : t("Ready to launch")}</strong>
                <span className="save-bar-url">{displaySubdomain}.megadevs.site</span>
              </div>
            </div>
            <button type="submit" form="profile-form" className="submit-btn" data-cursor="launch" disabled={isSubmitting}>
              <span>{isSubmitting ? t("Saving...") : (isEditing ? t("Save Changes") : t("Launch Profile"))}</span>
              {!isSubmitting && !isEditing && (
                <FiArrowUpRight aria-hidden="true" className="rtl:-scale-x-100" />
              )}
            </button>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
