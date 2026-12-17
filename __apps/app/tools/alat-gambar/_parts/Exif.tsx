"use client";
import { useState } from "react";
import { Download, MapPin, ShieldCheck, X } from "lucide-react";
import FileDrop from "@/components/FileDrop";
import { readExif, renameExt, sniffImage, stripJpeg, type ExifInfo } from "@/lib/image";
import { downloadBlob, fmtBytes } from "@/lib/format";
import { encode, loadImage, render } from "./canvas";

interface Loaded {
  file: File;
  bytes: Uint8Array;
  mime: string | null;
  exif: ExifInfo | null;
  url: string;
}

export default function Exif() {
  const [cur, setCur] = useState<Loaded | null>(null);
  const [note, setNote] = useState("");

  const open = async (f: File) => {
    if (cur) URL.revokeObjectURL(cur.url);
    const bytes = new Uint8Array(await f.arrayBuffer());
    const mime = sniffImage(bytes);
    setNote("");
    setCur({ file: f, bytes, mime, exif: mime === "image/jpeg" ? readExif(bytes) : null, url: URL.createObjectURL(f) });
  };

  const clean = async () => {
    if (!cur) return;
    const { file, bytes, mime, exif } = cur;
    const rotated = exif?.orientation && exif.orientation !== 1;
    if (mime === "image/jpeg" && !rotated) {
      const { bytes: out, removed } = stripJpeg(bytes);
      downloadBlob(renameExt(file.name, "jpg", "-bersih"), out, "image/jpeg");
      setNote(`${fmtBytes(removed)} metadata dibuang. Gambarnya tidak dikompres ulang, jadi kualitasnya sama persis.`);
      return;
    }
    // re-encode: canvas output never carries metadata (and bakes in the rotation)
    try {
      const img = await loadImage(file);
      const type = mime === "image/png" ? "image/png" : mime === "image/webp" ? "image/webp" : "image/jpeg";
      const c = render(img, img.naturalWidth, img.naturalHeight, { fill: type === "image/jpeg" ? "white" : undefined });
      URL.revokeObjectURL(img.src);
      const blob = await encode(c, type, 0.95);
      downloadBlob(renameExt(file.name, type.split("/")[1].replace("jpeg", "jpg"), "-bersih"), blob);
      setNote(
        rotated
          ? "Foto ini diputar lewat EXIF, jadi gambarnya disimpan ulang (kualitas 95%) supaya posisinya tetap benar setelah metadata dibuang."
          : "File disimpan ulang lewat canvas, jadi semua metadata ikut hilang."
      );
    } catch (e) {
      setNote((e as Error).message);
    }
  };

  if (!cur)
    return (
      <FileDrop
        onFiles={(f) => open(f[0])}
        accept="image/*"
        title="Pilih foto untuk dicek"
        hint="Foto dari HP sering menyimpan lokasi, tanggal, dan tipe HP. Cek dulu sebelum dikirim ke orang lain."
      />
    );

  const { exif } = cur;
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[16rem_minmax(0,1fr)] lg:items-start">
      <div className="space-y-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={cur.url} alt="" className="w-full rounded-lg border border-line bg-bg object-contain" />
        <p className="break-all text-xs text-muted">
          {cur.file.name} · {fmtBytes(cur.file.size)}
        </p>
        <button
          className="btn-tool w-full"
          onClick={() => {
            URL.revokeObjectURL(cur.url);
            setCur(null);
          }}
        >
          <X size={15} /> Ganti foto
        </button>
      </div>

      <div className="space-y-4">
        {exif?.gps ? (
          <div className="flex gap-3 rounded-xl border-2 border-maroon bg-surface p-4 text-sm">
            <MapPin size={20} className="mt-0.5 flex-shrink-0 text-maroon" />
            <div>
              <p className="font-semibold">Foto ini menyimpan lokasi</p>
              <p className="text-muted">
                {exif.gps.lat}, {exif.gps.lon}
                {exif.gps.alt !== undefined && ` · ketinggian ${exif.gps.alt} m`}. Siapa pun yang menerima file aslinya bisa melihat titik ini.
              </p>
              <a href={`https://www.openstreetmap.org/?mlat=${exif.gps.lat}&mlon=${exif.gps.lon}#map=17/${exif.gps.lat}/${exif.gps.lon}`} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block underline hover:text-maroon">
                Lihat di peta
              </a>
            </div>
          </div>
        ) : (
          <div className="flex gap-3 rounded-xl border border-line bg-surface p-4 text-sm">
            <ShieldCheck size={20} className="mt-0.5 flex-shrink-0 text-term" />
            <p>{cur.mime === "image/jpeg" ? "Tidak ada data lokasi di foto ini." : "Info EXIF hanya dibaca dari file JPG. File ini tetap bisa dibersihkan di bawah."}</p>
          </div>
        )}

        <div className="rounded-xl border border-line bg-surface p-4 text-sm">
          <p className="mb-2 font-semibold">Metadata</p>
          {exif && exif.fields.length ? (
            <dl>
              {exif.fields.map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 border-b border-line/70 py-1.5 last:border-0">
                  <dt className="text-muted">{k}</dt>
                  <dd className="text-right font-medium break-all">{v}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="text-muted">Tidak ada data EXIF yang terbaca.</p>
          )}
        </div>

        <button className="btn-tool-solid" onClick={clean}>
          <Download size={16} /> Hapus metadata dan unduh
        </button>
        {note && <p className="text-sm text-muted">{note}</p>}
      </div>
    </div>
  );
}
