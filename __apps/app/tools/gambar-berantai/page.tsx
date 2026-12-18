"use client";
import { useState } from "react";
import { ArrowRight, Brush, Eye, PencilLine, RotateCcw, Shuffle, Users } from "lucide-react";
import ToolLayout from "@/components/ToolLayout";
import { pill } from "@/components/CalcParts";
import DrawCanvas, { DrawTools, type Stroke } from "@/components/DrawCanvas";
import { CountdownBar, PassScreen, PlayersField, useCountdown, usePlayers } from "@/components/Party";
import { GAMBAR_AWAL } from "@/data/games/party-gambar";
import { useLocalStorage } from "@/lib/useLocalStorage";

type Phase = "setup" | "pass" | "isi" | "buka";
interface Step {
  by: string;
  kind: "tulis" | "gambar";
  text?: string;
  strokes?: Stroke[];
}
const randomPrompt = () => GAMBAR_AWAL[Math.floor(Math.random() * GAMBAR_AWAL.length)];

export default function GambarBerantaiPage() {
  const { text, setText, players } = usePlayers(15);
  const [secs, setSecs] = useLocalStorage("gbr-secs", 60);
  const [phase, setPhase] = useState<Phase>("setup");
  const [steps, setSteps] = useState<Step[]>([]);
  const [draft, setDraft] = useState("");
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [color, setColor] = useState(0);
  const [size, setSize] = useState(1);
  const [shown, setShown] = useState(1);
  const i = steps.length;
  const who = players[i];
  const kind: Step["kind"] = i % 2 === 0 ? "tulis" : "gambar";
  const prev = steps[i - 1];

  const submit = () => {
    const step: Step = kind === "tulis" ? { by: who, kind, text: draft.trim() } : { by: who, kind, strokes };
    const all = [...steps, step];
    setSteps(all);
    setDraft("");
    setStrokes([]);
    timer.stop();
    if (all.length >= players.length) {
      setShown(1);
      setPhase("buka");
    } else setPhase("pass");
  };
  // callback dibaca ulang tiap render, jadi coretan terbaru ikut tersimpan saat waktu habis
  const timer = useCountdown(() => submit());

  const start = () => {
    setSteps([]);
    setDraft("");
    setStrokes([]);
    setPhase("pass");
  };
  const ready = () => {
    setPhase("isi");
    if (kind === "gambar" && secs) timer.start(secs);
  };

  const StepView = ({ s, n }: { s: Step; n: number }) => (
    <div className="space-y-2 rounded-xl border border-line bg-surface p-4">
      <p className="text-sm text-muted">
        {n + 1}. {s.by} {s.kind === "tulis" ? (n === 0 ? "menulis" : "menebak") : "menggambar"}
      </p>
      {s.kind === "tulis" ? <p className="text-xl font-semibold">{s.text || "(kosong)"}</p> : <DrawCanvas strokes={s.strokes ?? []} disabled />}
    </div>
  );

  return (
    <ToolLayout title="Gambar Berantai">
      <div className="mx-auto max-w-2xl space-y-5">
        {phase === "setup" && (
          <div className="space-y-5 rounded-xl border border-line bg-surface p-5">
            <PlayersField text={text} setText={setText} count={players.length} min={3} max={15} />
            <div className="space-y-2">
              <p className="text-sm font-medium">Waktu menggambar</p>
              <div className="flex flex-wrap gap-2">
                {[0, 45, 60, 90].map((n) => (
                  <button key={n} onClick={() => setSecs(n)} className={pill(secs === n)}>
                    {n ? `${n} detik` : "Bebas"}
                  </button>
                ))}
              </div>
            </div>
            <p className="rounded-lg border border-line bg-bg p-3 text-sm text-muted">
              Orang pertama menulis kalimat. Orang kedua hanya melihat kalimat itu lalu menggambarnya. Orang ketiga hanya melihat gambarnya lalu menebak kalimatnya, begitu seterusnya. Di akhir, seluruh rantai dibuka satu per satu.
            </p>
            <button onClick={start} disabled={players.length < 3} className="btn-tool-solid w-full py-3.5">
              <Users size={16} /> {players.length < 3 ? "Isi minimal 3 nama" : "Mulai"}
            </button>
          </div>
        )}

        {phase === "pass" && who && <PassScreen to={who} note={`Langkah ${i + 1} dari ${players.length}: ${kind === "tulis" ? (i === 0 ? "menulis kalimat" : "menebak gambar") : "menggambar"}`} onReady={ready} />}

        {phase === "isi" && who && kind === "tulis" && (
          <div className="space-y-4">
            {prev?.kind === "gambar" && (
              <>
                <p className="text-center font-medium">{who}, gambar ini maksudnya apa?</p>
                <DrawCanvas strokes={prev.strokes ?? []} disabled />
              </>
            )}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (draft.trim()) submit();
              }}
              className="space-y-3 rounded-xl border border-line bg-surface p-5"
            >
              <label className="block text-sm">
                <span className="font-medium">{i === 0 ? `${who}, tulis satu kalimat yang bisa digambar` : "Tebakanmu dalam satu kalimat"}</span>
                <input autoFocus value={draft} maxLength={90} onChange={(e) => setDraft(e.target.value)} className="mt-1 w-full rounded-md border border-line bg-bg p-2.5 text-lg focus:border-ink focus:outline-none" />
              </label>
              {i === 0 && (
                <button type="button" onClick={() => setDraft(randomPrompt())} className="btn-tool w-full">
                  <Shuffle size={15} /> Kalimat acak
                </button>
              )}
              <button type="submit" disabled={!draft.trim()} className="btn-tool-solid w-full py-3.5">
                <PencilLine size={16} /> Simpan dan oper
              </button>
            </form>
          </div>
        )}

        {phase === "isi" && who && kind === "gambar" && (
          <div className="space-y-3">
            <div className="rounded-xl border-2 border-ink bg-surface p-4 text-center">
              <p className="text-sm text-muted">{who}, gambarkan</p>
              <p className="text-xl font-semibold">{prev?.text}</p>
            </div>
            {timer.left !== null && <CountdownBar left={timer.left} total={secs} />}
            <DrawCanvas strokes={strokes} onStroke={(s) => setStrokes((x) => [...x, s])} color={color} size={size} />
            <DrawTools color={color} setColor={setColor} size={size} setSize={setSize} onUndo={() => setStrokes((x) => x.slice(0, -1))} onClear={() => setStrokes([])} />
            <button onClick={() => submit()} disabled={!strokes.length} className="btn-tool-solid w-full py-3.5">
              <Brush size={16} /> Selesai menggambar
            </button>
          </div>
        )}

        {phase === "buka" && (
          <div className="space-y-4">
            {steps.slice(0, shown).map((s, n) => (
              <StepView key={n} s={s} n={n} />
            ))}
            {shown < steps.length ? (
              <button onClick={() => setShown(shown + 1)} className="btn-tool-solid w-full py-3.5">
                <Eye size={16} /> Buka langkah berikutnya ({shown + 1}/{steps.length})
              </button>
            ) : (
              <button onClick={start} className="btn-tool-solid w-full py-3.5">
                Rantai baru <ArrowRight size={16} />
              </button>
            )}
          </div>
        )}

        {phase !== "setup" && (
          <button onClick={() => (timer.stop(), setPhase("setup"))} className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink">
            <RotateCcw size={14} /> Ubah pemain atau aturan
          </button>
        )}
      </div>
    </ToolLayout>
  );
}
