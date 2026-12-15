"use client";
import Link from "next/link";
import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** Retired: merged into "Di Balik Layar Judol". Old links redirect there. */
export default function Retired() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/tools/judol-exposed/");
  }, [router]);
  return (
    <main className="min-h-[60vh] flex items-center justify-center px-5 text-center">
      <p className="text-muted">
        Simulasi ini sudah digabung ke{" "}
        <Link href="/tools/judol-exposed/" className="text-ink underline underline-offset-4">
          Di Balik Layar Judol
        </Link>
        . Mengalihkan...
      </p>
    </main>
  );
}
