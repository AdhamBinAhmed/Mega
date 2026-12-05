// app/[subdomain]/layout.tsx
import { Geist, Geist_Mono, Sora } from "next/font/google";
import { HIDE_SITE_NAV } from "../lib/hideSiteNav";

const geistSans = Geist({
  subsets: ["latin"],
  variable: "--font-geist-sans",
  display: "swap",
});

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
  display: "swap",
});

const sora = Sora({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-logo",
  display: "swap",
});

export default function SubdomainLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className={`${geistSans.variable} ${geistMono.variable} ${sora.variable}`}>
      {/* Portfolios are the owner's page, not the MEGA Devs site: hide the
          global navbar from the very first paint. The Navbar's own client
          check can't do this on <name>.megadevs.site, because the server
          doesn't know the host and would render it until hydration. */}
      <style>{HIDE_SITE_NAV}</style>
      {children}
    </div>
  );
}
