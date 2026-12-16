"use client";
import { useEffect, useState } from "react";
import { Barcode, QrCode, ScanLine } from "lucide-react";
import ToolLayout from "@/components/ToolLayout";
import ToolTabs from "@/components/ToolTabs";
import QrMaker from "./_parts/QrMaker";
import BarcodeMaker from "./_parts/BarcodeMaker";
import Scanner from "./_parts/Scanner";

const TABS = [
  { key: "buat", label: "Buat QR", icon: QrCode },
  { key: "barcode", label: "Barcode", icon: Barcode },
  { key: "scan", label: "Scan", icon: ScanLine },
] as const;
type Tab = (typeof TABS)[number]["key"];

export default function QrCodePage() {
  const [tab, setTab] = useState<Tab>("buat");

  useEffect(() => {
    const h = window.location.hash.slice(1);
    if (TABS.some((t) => t.key === h)) setTab(h as Tab);
  }, []);
  const pick = (k: Tab) => {
    setTab(k);
    history.replaceState(null, "", `#${k}`);
  };

  return (
    <ToolLayout title="QR Code & Barcode">
      <div className="space-y-6">
        <ToolTabs tabs={[...TABS]} value={tab} onChange={pick} label="Pilih alat" />
        {tab === "buat" && <QrMaker />}
        {tab === "barcode" && <BarcodeMaker />}
        {tab === "scan" && <Scanner />}
      </div>
    </ToolLayout>
  );
}
