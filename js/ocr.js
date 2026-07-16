// ════════════════════════════════════════════════════════════════════════════
//  ocr.js — Optional Tesseract.js label text extraction
//  Lazy-loaded from CDN only when needed.
// ════════════════════════════════════════════════════════════════════════════

let _tesseractLoaded = false;
let _tesseractCreateWorker = null;

/** Lazy-load Tesseract.js from CDN. */
async function _loadTesseract() {
  if (_tesseractLoaded) return;
  try {
    const mod = await import('https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.esm.min.js');
    _tesseractCreateWorker = mod.createWorker;
    _tesseractLoaded = true;
  } catch (e) {
    console.warn('Failed to load Tesseract.js:', e);
    throw new Error('OCR library could not be loaded');
  }
}

/**
 * Run OCR on an image data URL.
 * Returns an array of text lines extracted from the image.
 */
async function runOcr(imageDataUrl) {
  await _loadTesseract();
  const worker = await _tesseractCreateWorker('eng', 1, {
    logger: m => { /* optional: console.log(m.status, m.progress); */ }
  });
  const { data: { text } } = await worker.recognize(imageDataUrl);
  await worker.terminate();

  // Split into lines, clean up, filter short/noise lines
  return text
    .split('\n')
    .map(l => l.trim())
    .filter(l => l.length >= 3)
    .filter(l => /[a-zA-Z]{2,}/.test(l)) // must contain at least 2 letters
    .slice(0, 20); // cap results
}

/**
 * Check if Tesseract.js is available (has been loaded successfully).
 */
function isOcrAvailable() {
  return _tesseractLoaded;
}
