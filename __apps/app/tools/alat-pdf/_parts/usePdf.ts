"use client";
import { useEffect, useState } from "react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { openPdfjs, renderPage } from "./libs";

const MAX_THUMBS = 300;

/** Open a PDF with pdf.js and render small page thumbnails one by one. */
export function usePdf(file: File | null) {
  const [state, setState] = useState<{ bytes: Uint8Array | null; doc: PDFDocumentProxy | null; count: number; thumbs: string[]; error: string; loading: boolean }>({
    bytes: null,
    doc: null,
    count: 0,
    thumbs: [],
    error: "",
    loading: false,
  });

  useEffect(() => {
    if (!file) {
      setState({ bytes: null, doc: null, count: 0, thumbs: [], error: "", loading: false });
      return;
    }
    let alive = true;
    let doc: PDFDocumentProxy | null = null;
    setState((s) => ({ ...s, loading: true, error: "", thumbs: [] }));
    (async () => {
      try {
        const bytes = new Uint8Array(await file.arrayBuffer());
        doc = await openPdfjs(bytes, file.name);
        if (!alive) return;
        setState({ bytes, doc, count: doc.numPages, thumbs: [], error: "", loading: false });
        for (let i = 0; i < Math.min(doc.numPages, MAX_THUMBS); i++) {
          const page = await doc.getPage(i + 1);
          const scale = 140 / page.getViewport({ scale: 1 }).width;
          const c = await renderPage(doc, i, scale);
          if (!alive) return;
          const url = c.toDataURL("image/jpeg", 0.7);
          setState((s) => ({ ...s, thumbs: [...s.thumbs, url] }));
        }
      } catch (e) {
        if (alive) setState((s) => ({ ...s, loading: false, error: (e as Error).message }));
      }
    })();
    return () => {
      alive = false;
      doc?.loadingTask.destroy();
    };
  }, [file]);

  return state;
}
