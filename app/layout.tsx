import type { Metadata } from "next";
import { Unbounded, Manrope, IBM_Plex_Sans_Arabic, Space_Mono } from "next/font/google";
import "./globals.css";
import Navbar from "./components/Navbar";
import KilnShell from "./components/KilnShell";
import { LanguageProvider } from "./lib/i18n";

const kilnDisplay = Unbounded({
  subsets: ["latin"],
  variable: "--font-kiln-display",
  display: "swap",
});

const kilnSans = Manrope({
  subsets: ["latin"],
  variable: "--font-kiln-sans",
  display: "swap",
});

const kilnArabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-kiln-arabic",
  display: "swap",
});

const kilnMono = Space_Mono({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-kiln-mono",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://www.megadevs.site"),
  title: "MEGA Devs — Engineering Studio",
  description: "Two-person dev shop. High-performance web apps, Android ROMs, backends, and AI systems. We ship fast, scale effortlessly.",
  alternates: {
    canonical: "/",
  },
  keywords: ["web development", "Android ROM", "Next.js", "React", "AI", "Cairo", "Egypt"],
  authors: [{ name: "MEGA Devs" }],
  openGraph: {
    title: "MEGA Devs — Engineering Studio",
    description: "Two-person dev shop. High-performance web apps, Android ROMs, backends, and AI systems.",
    url: "https://www.megadevs.site",
    siteName: "MEGA Devs",
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "MEGA Devs — Engineering Studio",
    description: "Two-person dev shop. High-performance web apps, Android ROMs, backends, and AI systems.",
  },
  robots: {
    index: true,
    follow: true,
  },
  verification: {
    google: "ybO9TJ7D0GASP_ggBaZxj6MAqAARyFpjQwMx81G8BZs",
  },
};

const NO_FLASH_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem("theme");var d=(t==="light"||t==="dark")?t:"dark";document.documentElement.setAttribute("data-theme",d);var l=localStorage.getItem("lang");if(l==="ar"||l==="en"){document.documentElement.setAttribute("lang",l);document.documentElement.setAttribute("dir",l==="ar"?"rtl":"ltr");}}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${kilnDisplay.variable} ${kilnSans.variable} ${kilnArabic.variable} ${kilnMono.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: NO_FLASH_INIT_SCRIPT }} />
      </head>
      <body>
        <LanguageProvider>
          <Navbar />
          <KilnShell>{children}</KilnShell>
        </LanguageProvider>
      </body>
    </html>
  );
}
