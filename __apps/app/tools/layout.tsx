import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Tools & Games",
  description: "Kumpulan tools ringan dan mini-games yang jalan 100% di browser, tanpa backend.",
  alternates: { canonical: "/tools/" },
  openGraph: { title: "Tools & Games // CAKRA DEV", images: [{ url: "/og/tools.png", width: 1200, height: 630 }] },
};

export default function ToolsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
