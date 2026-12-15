import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Space_Grotesk } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import RouteProgress from "@/components/RouteProgress";
import PwaRegister from "@/components/PwaRegister";
import { THEME_INIT_SCRIPT } from "@/components/ThemeToggle";
import { SITE_URL } from "@/data/site";

const sans = Space_Grotesk({ subsets: ["latin"], weight: ["400", "500", "700"], variable: "--font-sans" });
const mono = JetBrains_Mono({ subsets: ["latin"], weight: ["400", "500", "700"], variable: "--font-mono" });

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F6F5F0" },
    { media: "(prefers-color-scheme: dark)", color: "#121210" },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  alternates: { canonical: "./" },
  title: {
    default: "CAKRA // DEV - Engineering Systems & Web Architecture",
    template: "%s // CAKRA DEV",
  },
  description: "Portfolio Cakra - full stack web developer. Laravel, React, Next.js, plus tools & minigames that run in your browser.",
  keywords: ["portfolio", "developer", "fullstack", "laravel", "nextjs", "tools"],
  openGraph: {
    title: "CAKRA // DEV",
    description: "Full stack web developer portfolio & browser tools",
    type: "website",
    images: [{ url: "/og/home.png", width: 1200, height: 630 }],
  },
  twitter: { card: "summary_large_image" },
  icons: {
    icon: "/favicon.ico",
    apple: "/icons/apple-touch-icon.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id" className={`${sans.variable} ${mono.variable}`} suppressHydrationWarning>
      <head>
        {/* sets the dark class before paint to avoid a light flash */}
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="antialiased">
        <RouteProgress />
        <PwaRegister />
        <div className="frame">
          <Navbar />
          {children}
          <Footer />
        </div>
      </body>
    </html>
  );
}
