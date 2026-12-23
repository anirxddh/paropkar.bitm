// Shrinks a PDF in the browser by redrawing each page as a JPEG. Works well
// for scanned or photographed notes, which are most of what students share.
// Text stops being selectable, so the uploader always gets to choose.
//
// pdf.js parses the file in its own worker; drawing happens one page at a
// time with a pause between pages, so the page stays responsive on phones.

const MAX_SIDE_PX = 1600; // about 140 dpi on A4
const JPEG_QUALITY = 0.65;

// Let the page handle input between pages. Unlike setTimeout, a message isn't
// slowed to once a second when the student switches to another tab.
function yieldToBrowser() {
  return new Promise<void>((resolve) => {
    const ch = new MessageChannel();
    ch.port1.onmessage = () => resolve();
    ch.port2.postMessage(null);
  });
}

export async function compressPdf(
  data: ArrayBuffer,
  onProgress: (done: number, total: number) => void,
  signal: AbortSignal,
): Promise<Uint8Array> {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
  const { PDFDocument } = await import("pdf-lib");

  // pdf.js takes ownership of the buffer it's given, so hand it a copy.
  const task = pdfjs.getDocument({ data: new Uint8Array(data.slice(0)) });
  const src = await task.promise;
  const out = await PDFDocument.create();
  const canvas = document.createElement("canvas");

  try {
    for (let n = 1; n <= src.numPages; n++) {
      if (signal.aborted) throw new DOMException("Cancelled", "AbortError");

      const page = await src.getPage(n);
      const size = page.getViewport({ scale: 1 }); // PDF points
      const scale = Math.min(2, MAX_SIDE_PX / Math.max(size.width, size.height));
      const viewport = page.getViewport({ scale });
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);

      await page.render({ canvas, viewport, background: "#ffffff" }).promise;
      const blob = await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Couldn't draw page"))), "image/jpeg", JPEG_QUALITY),
      );

      const jpg = await out.embedJpg(await blob.arrayBuffer());
      out.addPage([size.width, size.height]).drawImage(jpg, { x: 0, y: 0, width: size.width, height: size.height });
      page.cleanup();
      onProgress(n, src.numPages);
      await yieldToBrowser();
    }
    return await out.save();
  } finally {
    canvas.width = canvas.height = 0;
    await task.destroy();
  }
}
