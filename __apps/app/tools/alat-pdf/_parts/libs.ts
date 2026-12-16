/** Lazy loaders: pdf-lib and pdf.js are only downloaded when a tab needs them. */

let pdfLib: Promise<typeof import("pdf-lib")> | null = null;
export const getPdfLib = () => (pdfLib ??= import("pdf-lib"));

let pdfjs: Promise<typeof import("pdfjs-dist")> | null = null;
export const getPdfjs = () =>
  (pdfjs ??= import("pdfjs-dist").then((m) => {
    m.GlobalWorkerOptions.workerPort = new Worker(new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url), { type: "module" });
    return m;
  }));

/** Friendly message for pdf-lib / pdf.js errors. */
export function pdfError(e: unknown, name = "File ini") {
  const msg = String((e as Error)?.message ?? e);
  if (/encrypt|password/i.test(msg) || (e as { name?: string })?.name === "PasswordException")
    return `${name} dikunci password. Buka kuncinya dulu di aplikasi PDF, lalu coba lagi.`;
  if (/invalid pdf|no pdf header|failed to parse/i.test(msg)) return `${name} bukan PDF yang valid atau rusak.`;
  return `${name} gagal diproses: ${msg}`;
}

/** Load a PDF with pdf-lib; throws a friendly Error. */
export async function loadPdf(bytes: Uint8Array, name: string) {
  const { PDFDocument } = await getPdfLib();
  try {
    return await PDFDocument.load(bytes, { updateMetadata: false });
  } catch (e) {
    throw new Error(pdfError(e, name));
  }
}

/** Render one page of a pdf.js document to a canvas at `scale` (1 = 72 dpi). */
export async function renderPage(doc: import("pdfjs-dist").PDFDocumentProxy, index: number, scale: number, white = true) {
  const page = await doc.getPage(index + 1);
  const vp = page.getViewport({ scale });
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.floor(vp.width));
  canvas.height = Math.max(1, Math.floor(vp.height));
  const ctx = canvas.getContext("2d")!;
  if (white) {
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  await page.render({ canvasContext: ctx, canvas, viewport: vp }).promise;
  page.cleanup();
  return canvas;
}

/** Open a PDF with pdf.js (copies the bytes: pdf.js transfers the buffer to its worker). */
export async function openPdfjs(bytes: Uint8Array, name: string) {
  const pdfjsLib = await getPdfjs();
  try {
    return await pdfjsLib.getDocument({ data: bytes.slice() }).promise;
  } catch (e) {
    throw new Error(pdfError(e, name));
  }
}
