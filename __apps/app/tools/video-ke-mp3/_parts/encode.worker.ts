import { Mp3Encoder } from "@breezystack/lamejs";
import { encodeMp3 } from "@/lib/mp3";

// Jalan di Web Worker supaya halaman tidak macet saat encode.
interface Job {
  chans: Float32Array[];
  sampleRate: number;
  kbps: number;
}

const post = (msg: unknown, transfer: Transferable[] = []) => (self as unknown as { postMessage(m: unknown, t: Transferable[]): void }).postMessage(msg, transfer);

self.onmessage = (e: MessageEvent<Job>) => {
  try {
    const { chans, sampleRate, kbps } = e.data;
    const parts = encodeMp3(Mp3Encoder, chans, sampleRate, kbps, (p) => post({ type: "progress", p }));
    post({ type: "done", parts }, parts.map((p) => p.buffer));
  } catch (err) {
    post({ type: "error", message: String((err as Error)?.message ?? err) });
  }
};
