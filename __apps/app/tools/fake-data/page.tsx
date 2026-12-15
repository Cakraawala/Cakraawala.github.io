"use client";

import { useState, useCallback, useEffect } from "react";
import ToolLayout from "@/components/ToolLayout";
import { RefreshCw, Copy, Check, Download } from "lucide-react";
import { downloadText, toCSV } from "@/lib/format";

const rand = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
const randInt = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;

const FIRST_NAMES_M = ["Budi", "Agus", "Rizky", "Dedi", "Eko", "Fajar", "Hendra", "Ivan", "Joko", "Kevin", "Lutfi", "Muhammad", "Nanda", "Oscar", "Putra", "Rafli", "Sandi", "Teguh", "Ujang", "Wahyu", "Yusuf", "Zain", "Andika", "Bagas", "Cahyo", "Dimas", "Ferry", "Gilang", "Habib", "Ilham"];
const FIRST_NAMES_F = ["Sari", "Dewi", "Ayu", "Rina", "Nita", "Fitri", "Indah", "Laras", "Maya", "Novi", "Putri", "Ratna", "Sinta", "Tika", "Ulan", "Vina", "Wulan", "Yanti", "Zahra", "Aulia", "Bella", "Citra", "Dina", "Elva", "Fira", "Gita", "Hana", "Intan", "Jihan", "Karin"];
const LAST_NAMES = ["Santoso", "Wijaya", "Kusuma", "Setiawan", "Pratama", "Hartono", "Gunawan", "Saputra", "Hidayat", "Nugroho", "Purnama", "Andriani", "Susanto", "Rahayu", "Wibowo", "Firmansyah", "Kurniawan", "Maulana", "Permana", "Ramadan"];
const DOMAINS = ["gmail.com", "yahoo.com", "hotmail.com", "outlook.com", "proton.me", "icloud.com"];
const COMPANIES = ["PT Maju Jaya", "CV Berkah Abadi", "PT Nusantara Digital", "PT Sinar Mas", "CV Harapan Bangsa", "PT Teknologi Nusantara", "PT Karya Mandiri", "CV Sukses Bersama"];
/** City -> province + real kab/kota code (first 4 digits of NIK). */
const REGIONS = [
  { city: "Jakarta Pusat", prov: "DKI Jakarta", code: "3171" },
  { city: "Jakarta Selatan", prov: "DKI Jakarta", code: "3174" },
  { city: "Surabaya", prov: "Jawa Timur", code: "3578" },
  { city: "Malang", prov: "Jawa Timur", code: "3573" },
  { city: "Bandung", prov: "Jawa Barat", code: "3273" },
  { city: "Bogor", prov: "Jawa Barat", code: "3271" },
  { city: "Depok", prov: "Jawa Barat", code: "3276" },
  { city: "Bekasi", prov: "Jawa Barat", code: "3275" },
  { city: "Semarang", prov: "Jawa Tengah", code: "3374" },
  { city: "Surakarta", prov: "Jawa Tengah", code: "3372" },
  { city: "Yogyakarta", prov: "DI Yogyakarta", code: "3471" },
  { city: "Tangerang", prov: "Banten", code: "3671" },
  { city: "Medan", prov: "Sumatera Utara", code: "1275" },
  { city: "Palembang", prov: "Sumatera Selatan", code: "1671" },
  { city: "Makassar", prov: "Sulawesi Selatan", code: "7371" },
  { city: "Balikpapan", prov: "Kalimantan Timur", code: "6471" },
  { city: "Denpasar", prov: "Bali", code: "5171" },
];
/** Common operator prefixes (Telkomsel, Indosat, XL, Tri, Smartfren). */
const PHONE_PREFIX = ["0811", "0812", "0813", "0821", "0822", "0852", "0853", "0856", "0857", "0858", "0817", "0818", "0819", "0859", "0877", "0878", "0895", "0896", "0897", "0898", "0881", "0882", "0887", "0888"];
const STREETS = ["Jl. Merdeka", "Jl. Sudirman", "Jl. Gatot Subroto", "Jl. Ahmad Yani", "Jl. Diponegoro", "Jl. Pahlawan", "Jl. Kebon Jeruk", "Jl. Raya Bogor", "Jl. Pemuda", "Jl. Veteran"];
const JOBS = ["Software Engineer", "Data Analyst", "Desainer Grafis", "Manajer Pemasaran", "Akuntan", "Dokter Umum", "Guru", "Pengacara", "Arsitek", "Jurnalis", "HRD Manager", "Product Manager"];

type DataType = "nama" | "email" | "telepon" | "alamat" | "pekerjaan" | "perusahaan" | "nik" | "lengkap";

function generateOne(type: DataType): Record<string, string> {
  const isMale = Math.random() > 0.5;
  const firstName = rand(isMale ? FIRST_NAMES_M : FIRST_NAMES_F);
  const lastName = rand(LAST_NAMES);
  const fullName = `${firstName} ${lastName}`;
  const email = `${firstName.toLowerCase()}.${lastName.toLowerCase()}${randInt(1, 99)}@${rand(DOMAINS)}`;
  const phone = `${rand(PHONE_PREFIX)}${String(randInt(0, 99999999)).padStart(randInt(6, 8), "0").slice(-randInt(6, 8))}`;
  const region = rand(REGIONS);
  const city = region.city;
  const prov = region.prov;
  const street = `${rand(STREETS)} No.${randInt(1, 200)}, ${city}, ${prov}`;
  const birth = new Date(randInt(1970, 2005), randInt(0, 11), randInt(1, 28));
  const pad = (n: number) => String(n).padStart(2, "0");
  const birthStr = `${birth.getFullYear()}-${pad(birth.getMonth() + 1)}-${pad(birth.getDate())}`;
  const job = rand(JOBS);
  const company = rand(COMPANIES);

  // NIK (16 digit): kode kab/kota (4) + kecamatan (2) + tgl lahir DDMMYY (perempuan: DD + 40) + nomor urut (4)
  const nik = `${region.code}${pad(randInt(1, 20))}${pad(birth.getDate() + (isMale ? 0 : 40))}${pad(birth.getMonth() + 1)}${String(birth.getFullYear()).slice(-2)}${String(randInt(1, 9999)).padStart(4, "0")}`;

  switch (type) {
    case "nama": return { Nama: fullName };
    case "email": return { Nama: fullName, Email: email };
    case "telepon": return { Nama: fullName, Telepon: phone };
    case "alamat": return { Nama: fullName, Alamat: street };
    case "pekerjaan": return { Nama: fullName, Pekerjaan: job };
    case "perusahaan": return { Nama: fullName, Perusahaan: company };
    case "nik": return { Nama: fullName, NIK: nik, "Tgl Lahir": birthStr, Gender: isMale ? "L" : "P", Kota: city };
    case "lengkap":
    default:
      return { Nama: fullName, Gender: isMale ? "L" : "P", "Tgl Lahir": birthStr, Email: email, Telepon: phone, NIK: nik, Pekerjaan: job, Perusahaan: company, Kota: city, Provinsi: prov, Alamat: street };
  }
}

const DATA_TYPES: { value: DataType; label: string }[] = [
  { value: "lengkap", label: "Profil Lengkap" },
  { value: "nama", label: "Nama" },
  { value: "email", label: "Nama + Email" },
  { value: "telepon", label: "Nama + Telepon" },
  { value: "alamat", label: "Nama + Alamat" },
  { value: "pekerjaan", label: "Nama + Pekerjaan" },
  { value: "perusahaan", label: "Nama + Perusahaan" },
  { value: "nik", label: "Nama + NIK" },
];

export default function FakeDataGeneratorPage() {
  const [type, setType] = useState<DataType>("lengkap");
  const [count, setCount] = useState("5");
  const [data, setData] = useState<Record<string, string>[]>([]);
  // client only: avoids shipping one fixed "random" dataset in the static HTML
  useEffect(() => setData(Array.from({ length: 5 }, () => generateOne("lengkap"))), []);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const [copiedAll, setCopiedAll] = useState(false);

  const generate = useCallback(() => {
    const n = Math.min(Math.max(parseInt(count) || 1, 1), 100);
    setData(Array.from({ length: n }, () => generateOne(type)));
  }, [type, count]);

  const copyRow = (row: Record<string, string>, idx: number) => {
    navigator.clipboard.writeText(Object.entries(row).map(([k, v]) => `${k}: ${v}`).join(" | "));
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 1500);
  };

  const copyAll = () => {
    const keys = Object.keys(data[0] || {});
    navigator.clipboard.writeText(toCSV([keys, ...data.map((row) => keys.map((k) => row[k] ?? ""))]));
    setCopiedAll(true);
    setTimeout(() => setCopiedAll(false), 1500);
  };

  const exportAs = (fmt: "csv" | "json" | "sql") => {
    const keys = Object.keys(data[0] || {});
    const col = (k: string) => k.toLowerCase().replace(/\s+/g, "_");
    const stamp = Date.now();
    if (fmt === "csv") downloadText(`fake-data-${stamp}.csv`, toCSV([keys, ...data.map((r) => keys.map((k) => r[k] ?? ""))]), "text/csv");
    if (fmt === "json")
      downloadText(`fake-data-${stamp}.json`, JSON.stringify(data.map((r) => Object.fromEntries(keys.map((k) => [col(k), r[k]]))), null, 2), "application/json");
    if (fmt === "sql") {
      const esc = (v: string) => `'${v.replace(/'/g, "''")}'`;
      const sql =
        `INSERT INTO users (${keys.map(col).join(", ")}) VALUES\n` +
        data.map((r) => `  (${keys.map((k) => esc(r[k] ?? "")).join(", ")})`).join(",\n") +
        ";\n";
      downloadText(`fake-data-${stamp}.sql`, sql, "application/sql");
    }
  };

  const keys = data.length > 0 ? Object.keys(data[0]) : [];

  return (
    <ToolLayout title="Fake Data Generator" description="Generate data dummy Indonesia untuk testing dan prototyping.">
      <div className="space-y-5">
        {/* Controls */}
        <div className="bg-surface rounded-xl p-5 border border-line flex flex-wrap gap-4 items-end">
          <div>
            <label className="text-xs text-muted mb-1 block">Tipe Data</label>
            <select
              className="bg-bg border border-line rounded-lg px-3 py-2.5 text-soft text-sm focus:outline-none focus:border-primary"
              value={type}
              onChange={(e) => setType(e.target.value as DataType)}
            >
              {DATA_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs text-muted mb-1 block">Jumlah</label>
            <input
              type="number"
              className="w-20 bg-bg border border-line rounded-lg px-3 py-2.5 text-soft text-sm focus:outline-none focus:border-primary"
              value={count}
              onChange={(e) => setCount(e.target.value)}
              min="1"
              max="100"
            />
          </div>

          <button
            onClick={generate}
            className="flex items-center gap-2 bg-primary text-white px-4 py-2.5 rounded-lg text-sm font-medium hover:opacity-90 transition-opacity"
          >
            <RefreshCw size={14} />
            Generate
          </button>
        </div>

        {/* Table */}
        {data.length > 0 && (
          <div className="bg-surface rounded-xl border border-line overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3 border-b border-line">
              <span className="text-sm font-semibold text-soft">{data.length} record</span>
              <div className="flex gap-3">
                <button
                  onClick={copyAll}
                  className="flex items-center gap-1.5 text-xs text-primary hover:opacity-80 transition-opacity"
                >
                  {copiedAll ? <Check size={13} /> : <Copy size={13} />}
                  Salin CSV
                </button>
                {(["csv", "json", "sql"] as const).map((f) => (
                  <button
                    key={f}
                    onClick={() => exportAs(f)}
                    className="flex items-center gap-1.5 text-xs text-muted hover:text-soft transition-colors uppercase font-mono"
                  >
                    <Download size={13} />
                    {f}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-auto max-h-[520px]">
              <table className="w-full text-xs min-w-max">
                <thead>
                  <tr className="border-b border-line bg-bg sticky top-0">
                    <th className="px-4 py-2.5 text-left text-muted font-medium w-10">#</th>
                    {keys.map((k) => (
                      <th key={k} className="px-4 py-2.5 text-left text-muted font-medium">
                        {k}
                      </th>
                    ))}
                    <th className="px-4 py-2.5 w-8" />
                  </tr>
                </thead>
                <tbody>
                  {data.map((row, idx) => (
                    <tr key={idx} className="border-b border-line/50 hover:bg-bg group">
                      <td className="px-4 py-2.5 text-muted">{idx + 1}</td>
                      {keys.map((k) => (
                        <td key={k} className="px-4 py-2.5 text-soft whitespace-nowrap">
                          {row[k]}
                        </td>
                      ))}
                      <td className="px-4 py-2.5">
                        <button
                          onClick={() => copyRow(row, idx)}
                          className="opacity-0 group-hover:opacity-100 text-muted hover:text-soft transition-all"
                        >
                          {copiedIdx === idx ? <Check size={13} className="text-green-400" /> : <Copy size={13} />}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <p className="text-xs text-muted text-center">
          Data fiktif untuk testing. NIK mengikuti format resmi (kode wilayah + tanggal lahir, perempuan +40) tapi nomornya acak; jangan dipakai untuk apa pun selain testing.
        </p>
      </div>
    </ToolLayout>
  );
}
