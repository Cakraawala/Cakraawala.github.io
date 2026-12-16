"use client";
import { useEffect, useState } from "react";
import { Binary, Crop as CropIcon, FileCode2, ImageDown, ScanSearch, Star } from "lucide-react";
import ToolLayout from "@/components/ToolLayout";
import ToolTabs from "@/components/ToolTabs";
import Compress from "./_parts/Compress";
import Crop from "./_parts/Crop";
import Base64 from "./_parts/Base64";
import Exif from "./_parts/Exif";
import SvgPng from "./_parts/SvgPng";
import Favicon from "./_parts/Favicon";

const TABS = [
  { key: "kompres", label: "Kompres & ubah format", icon: ImageDown },
  { key: "potong", label: "Potong & putar", icon: CropIcon },
  { key: "exif", label: "Cek & hapus EXIF", icon: ScanSearch },
  { key: "base64", label: "Base64", icon: Binary },
  { key: "svg", label: "SVG ke PNG", icon: FileCode2 },
  { key: "favicon", label: "Favicon", icon: Star },
] as const;
type Tab = (typeof TABS)[number]["key"];

export default function AlatGambarPage() {
  const [tab, setTab] = useState<Tab>("kompres");

  // deep link: /tools/alat-gambar/#exif
  useEffect(() => {
    const h = window.location.hash.slice(1);
    if (TABS.some((t) => t.key === h)) setTab(h as Tab);
  }, []);
  const pick = (k: Tab) => {
    setTab(k);
    history.replaceState(null, "", `#${k}`);
  };

  return (
    <ToolLayout title="Alat Gambar">
      <div className="space-y-6">
        <ToolTabs tabs={[...TABS]} value={tab} onChange={pick} label="Pilih alat" />
        {tab === "kompres" && <Compress />}
        {tab === "potong" && <Crop />}
        {tab === "exif" && <Exif />}
        {tab === "base64" && <Base64 />}
        {tab === "svg" && <SvgPng />}
        {tab === "favicon" && <Favicon />}
        <p className="text-xs text-muted">Gambar diproses di browser kamu dan tidak dikirim ke server mana pun. Tab ini tetap jalan walau internet putus setelah halaman terbuka.</p>
      </div>
    </ToolLayout>
  );
}
