import type { Metadata } from "next";
import { JetBrains_Mono, Space_Grotesk } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import RouteProgress from "@/components/RouteProgress";

const sans = Space_Grotesk({ subsets: ["latin"], weight: ["400", "500", "700"], variable: "--font-sans" });
const mono = JetBrains_Mono({ subsets: ["latin"], weight: ["400", "500", "700"], variable: "--font-mono" });

export const metadata: Metadata = {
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
  },
  icons: {
    icon: "/favicon.ico",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id" className={`${sans.variable} ${mono.variable}`}>
      <body className="antialiased">
        <RouteProgress />
        <div className="frame">
          <Navbar />
          {children}
          <Footer />
        </div>
      </body>
    </html>
  );
}
