"use client";
import { useEffect, useState } from "react";
import { FileImage, Files, Images, Scissors } from "lucide-react";
import ToolLayout from "@/components/ToolLayout";
import ToolTabs from "@/components/ToolTabs";
import ImagesToPdf from "./_parts/ImagesToPdf";
import Merge from "./_parts/Merge";
import Split from "./_parts/Split";
import ToImages from "./_parts/ToImages";

const TABS = [
  { key: "gambar", label: "Gambar ke PDF", icon: FileImage },
  { key: "gabung", label: "Gabung PDF", icon: Files },
  { key: "pisah", label: "Pisah & ambil halaman", icon: Scissors },
  { key: "ke-gambar", label: "PDF ke gambar", icon: Images },
] as const;
type Tab = (typeof TABS)[number]["key"];

export default function AlatPdfPage() {
  const [tab, setTab] = useState<Tab>("gambar");

  useEffect(() => {
    const h = window.location.hash.slice(1);
    if (TABS.some((t) => t.key === h)) setTab(h as Tab);
  }, []);
  const pick = (k: Tab) => {
    setTab(k);
    history.replaceState(null, "", `#${k}`);
  };

  return (
    <ToolLayout title="Alat PDF">
      <div className="space-y-6">
        <ToolTabs tabs={[...TABS]} value={tab} onChange={pick} label="Pilih alat" />
        {tab === "gambar" && <ImagesToPdf />}
        {tab === "gabung" && <Merge />}
        {tab === "pisah" && <Split />}
        {tab === "ke-gambar" && <ToImages />}
        <p className="text-xs text-muted">Dokumen diproses di browser kamu dan tidak dikirim ke server mana pun. Aman untuk KTP, ijazah, dan berkas pribadi lain.</p>
      </div>
    </ToolLayout>
  );
}
