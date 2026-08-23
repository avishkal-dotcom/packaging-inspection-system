# backend/app/models/ai/ocr_runner.py
#
# Barcode + text reading pipeline:
#   - pyzbar for barcodes/QR codes (unchanged, real, no training needed)
#   - CRNN for batch-code/expiry-date text (new — Section 2.5.2 upgrade
#     path over Tesseract-only OCR), falling back to Tesseract when the
#     CRNN model file doesn't exist yet or its confidence is too low
#     to trust — same fallback pattern used everywhere else in this
#     project (see lstm_runner.py).

import cv2
import numpy as np
import pytesseract

from app.models.ai.crnn_runner import run_crnn

# ── IMPORTANT: point this to where YOU installed Tesseract ──
# This is the default location on most Windows installs.
# If yours is different, update this path.
pytesseract.pytesseract.tesseract_cmd = r"C:\Program Files\Tesseract-OCR\tesseract.exe"

CRNN_MIN_CONFIDENCE = 0.55  # below this, fall back to Tesseract for that line
MIN_LINE_HEIGHT_PX = 8      # ignore segmented bands thinner than this (noise)
LINE_PADDING_PX = 4


def _decode_barcode_real(image_path: str) -> str | None:
    from pyzbar.pyzbar import decode

    img = cv2.imread(image_path)
    if img is None:
        return None

    decoded_objects = decode(img)
    if decoded_objects:
        return decoded_objects[0].data.decode("utf-8")

    return None


def _threshold_image(image_path: str):
    """Shared preprocessing for both Tesseract and CRNN — grayscale +
    Otsu threshold, which the project already found improves accuracy
    on printed packaging text."""
    img = cv2.imread(image_path)
    if img is None:
        return None

    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    _, thresh = cv2.threshold(gray, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
    return thresh


def _extract_text_tesseract(thresh_img) -> str | None:
    """Whole-image Tesseract read — the original baseline method,
    kept as the fallback."""
    if thresh_img is None:
        return None
    text = pytesseract.image_to_string(thresh_img).strip()
    return text if text else None


def _segment_text_lines(thresh_img):
    """
    Splits the thresholded image into horizontal text-line bands using
    a row-wise ink projection profile — a standard, lightweight line
    segmentation technique that lets the CRNN (trained on single-line
    crops) run on realistic multi-line packaging photos instead of a
    whole cluttered image.

    Falls back to treating the whole image as one band if no clear
    line structure is found (e.g. a pre-cropped single-line photo).
    """
    if thresh_img is None:
        return []

    # Ink = dark pixels on the (light) thresholded background
    ink = (thresh_img < 128).astype(np.uint8)
    row_sums = ink.sum(axis=1)

    h, w = thresh_img.shape
    active_rows = row_sums > (0.01 * w)  # rows with at least ~1% ink coverage

    bands = []
    start = None
    for y, active in enumerate(active_rows):
        if active and start is None:
            start = y
        elif not active and start is not None:
            if y - start >= MIN_LINE_HEIGHT_PX:
                bands.append((max(0, start - LINE_PADDING_PX), min(h, y + LINE_PADDING_PX)))
            start = None
    if start is not None and h - start >= MIN_LINE_HEIGHT_PX:
        bands.append((max(0, start - LINE_PADDING_PX), h))

    if not bands:
        bands = [(0, h)]  # whole image as a single band

    return [thresh_img[y1:y2, :] for y1, y2 in bands]


def _extract_text_crnn_or_fallback(thresh_img) -> tuple[str | None, str]:
    """
    Segments the image into candidate text lines, runs the CRNN on
    each, and keeps the highest-confidence read(s) above
    CRNN_MIN_CONFIDENCE. If the CRNN model isn't trained yet, or
    nothing clears the confidence bar, falls back to Tesseract on the
    whole image.

    Returns (text, method) where method is "crnn" or "tesseract_fallback".
    """
    from PIL import Image

    lines = _segment_text_lines(thresh_img)
    accepted = []

    for line_img in lines:
        pil_line = Image.fromarray(line_img)
        result = run_crnn(pil_line)
        if result["mode"] == "real" and result["confidence"] >= CRNN_MIN_CONFIDENCE and result["text"]:
            accepted.append(result["text"])

    if accepted:
        return " | ".join(accepted), "crnn"

    return _extract_text_tesseract(thresh_img), "tesseract_fallback"


def run_ocr(image_path: str, expected_barcode: str = None) -> dict:
    barcode_value = _decode_barcode_real(image_path)

    thresh_img = _threshold_image(image_path)
    text_extracted, text_extraction_method = _extract_text_crnn_or_fallback(thresh_img)

    barcode_match = None
    if expected_barcode is not None:
        if barcode_value is not None:
            barcode_match = (barcode_value.strip() == expected_barcode.strip())
        else:
            barcode_match = False

    return {
        "mode": "real",  # pyzbar + (CRNN or Tesseract) are always real inference, no mock path
        "barcode_value": barcode_value,
        "barcode_match": barcode_match,
        "text_extracted": text_extracted,
        "text_extraction_method": text_extraction_method,  # "crnn" | "tesseract_fallback" — new field
    }