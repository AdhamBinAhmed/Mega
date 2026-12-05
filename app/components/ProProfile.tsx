"use client";

import { useEffect, useMemo } from "react";
import Aurora from "./pro/Aurora";
import Nav from "./pro/Nav";
import Hero from "./pro/Hero";
import LinkCard from "./pro/LinkCard";
import { buildIdentity, buildLinks, type Profile } from "./pro/proData";
import CardDesignHero from "./pro-designs/CardDesignHero";
import { contactHrefFor } from "../lib/pro-designs/config";
import "../[subdomain]/pro-design.css";

export default function ProProfile({ profile, preview = false }: { profile: Profile; preview?: boolean }) {
  const identity = buildIdentity(profile);
  const links = buildLinks(profile);
  const cardIdentity = useMemo(
    () => ({ name: profile.name, role: profile.role, subdomain: profile.subdomain, photoUrl: profile.photoUrl }),
    [profile.name, profile.role, profile.subdomain, profile.photoUrl]
  );

  // Full takeover: hide the global MEGA navbar while this page is mounted.
  useEffect(() => {
    if (preview) return;
    const root = document.documentElement;
    root.classList.add("pro-active");
    return () => root.classList.remove("pro-active");
  }, [preview]);

  return (
    <div className={preview ? "pro-root pro-preview" : "pro-root"} data-theme="dark">
      <main className="relative min-h-screen">
        <Aurora />
        <Nav identity={identity} github={(profile.github || "").trim() || undefined} />
        <Hero identity={identity} preview={preview} />

        {/* Card design chosen in the dashboard (renders nothing when unset) */}
        <CardDesignHero
          compact={preview}
          cardDesign={profile.cardDesign}
          identity={cardIdentity}
          contactHref={contactHrefFor(profile.gmail, "#connect")}
        />

        {/* Connect */}
        <section id="connect" className="relative mx-auto max-w-5xl scroll-mt-8 px-4 sm:px-6 pb-24">
          <div className="mb-10 flex items-end justify-between gap-6">
            <div>
              <p className="font-mono text-xs tracking-[0.35em] uppercase text-[var(--violet)]">
                / connect
              </p>
              <h2 className="mt-3 text-3xl sm:text-4xl font-display font-bold tracking-tight text-[var(--text)]">
                Find me around
                <br className="hidden sm:block" /> the web.
              </h2>
            </div>
            <p className="hidden sm:block max-w-xs text-sm text-[var(--muted)] text-right">
              Building things at{" "}
              <span className="text-[var(--cyan)]">Mega Devs</span>. Always open to
              a good project or a chat.
            </p>
          </div>

          {links.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
              {links.map((node, i) => (
                <div
                  key={node.key}
                  className={i === 0 ? "sm:col-span-2" : undefined}
                >
                  <LinkCard node={node} index={i} featured={i === 0} />
                </div>
              ))}
            </div>
          ) : (
            <p className="text-[var(--muted)] text-sm font-mono">No links added yet.</p>
          )}

          <footer className="mt-20 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-[var(--border)] pt-8 text-sm text-[var(--dim)]">
            <span>
              © {new Date().getFullYear()}{" "}
              <a
                href="https://megadevs.site"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[var(--muted)] hover:text-[var(--text)] transition-colors"
              >
                Mega Devs
              </a>
              . All rights reserved.
            </span>
            <span className="font-mono text-[0.7rem] tracking-[0.2em] uppercase">
              Powered by{" "}
              <a
                href="https://megadevs.site"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[var(--muted)] hover:text-[var(--text)] transition-colors"
              >
                Mega Devs
              </a>
            </span>
          </footer>
        </section>
      </main>
    </div>
  );
}
