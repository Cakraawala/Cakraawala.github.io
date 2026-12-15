import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Tools & Games",
  description: "Kumpulan tools ringan dan mini-games yang jalan 100% di browser, tanpa backend.",
};

export default function ToolsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
