"use client";
import Link from "next/link";
import { useEffect } from "react";

/** Merged into Unit Converter; old links open the matching tab. */
export default function Moved() {
  useEffect(() => {
    window.location.replace("/tools/unit-converter/#berat");
  }, []);
  return (
    <main className="min-h-[60vh] flex items-center justify-center px-5 text-center">
      <p className="text-muted">
        Sudah digabung ke{" "}
        <Link href="/tools/unit-converter/#berat" className="text-ink underline underline-offset-4">
          Unit Converter
        </Link>
        . Mengalihkan...
      </p>
    </main>
  );
}
