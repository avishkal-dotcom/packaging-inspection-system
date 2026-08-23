# backend/app/models/ai/crnn_runner.py
#
# CRNN batch-code / expiry-date text reader. Falls back to Tesseract
# (documented in Chapter 2, Section 2.5.2 as the baseline OCR method)
# when the CRNN model file doesn't exist yet, or when the CRNN's own
# confidence is too low to trust — same fallback pattern used in
# lstm_runner.py for supplier risk.

import string
from pathlib import Path

import numpy as np
from PIL import Image

CRNN_MODEL_PATH = "ai_models/crnn/best.pth"
IMG_HEIGHT = 32
IMG_WIDTH = 160
MIN_CONFIDENCE_FOR_CRNN = 0.55  # below this, fall back to Tesseract

# Must match CHARSET in generate_crnn_dataset.py / train_crnn.py
CHARSET = string.digits + string.ascii_uppercase + " /-:."
BLANK_IDX = 0
CHAR_TO_IDX = {c: i + 1 for i, c in enumerate(CHARSET)}
IDX_TO_CHAR = {i + 1: c for i, c in enumerate(CHARSET)}
NUM_CLASSES = len(CHARSET) + 1

_cached_model = None


def _build_model():
    import torch.nn as nn

    class _CRNN(nn.Module):
        def __init__(self, num_classes, img_height=IMG_HEIGHT):
            super().__init__()
            self.cnn = nn.Sequential(
                nn.Conv2d(1, 32, 3, padding=1), nn.ReLU(), nn.MaxPool2d(2, 2),
                nn.Conv2d(32, 64, 3, padding=1), nn.ReLU(), nn.MaxPool2d(2, 2),
                nn.Conv2d(64, 128, 3, padding=1), nn.BatchNorm2d(128), nn.ReLU(),
                nn.Conv2d(128, 128, 3, padding=1), nn.ReLU(),
                nn.MaxPool2d((2, 1), (2, 1)),
                nn.Conv2d(128, 256, 3, padding=1), nn.BatchNorm2d(256), nn.ReLU(),
                nn.MaxPool2d((2, 1), (2, 1)),
                nn.Conv2d(256, 256, 2, padding=(0, 1)), nn.ReLU(),
            )
            self.rnn = nn.LSTM(256, 128, num_layers=2, bidirectional=True, batch_first=True)
            self.head = nn.Linear(128 * 2, num_classes)

        def forward(self, x):
            feat = self.cnn(x)
            b, c, h, w = feat.shape
            feat = feat.squeeze(2).permute(0, 2, 1)
            rnn_out, _ = self.rnn(feat)
            return self.head(rnn_out)

    return _CRNN(NUM_CLASSES)


def _get_model():
    global _cached_model
    if _cached_model is None:
        import torch
        model = _build_model()
        model.load_state_dict(torch.load(CRNN_MODEL_PATH, map_location="cpu"))
        model.eval()
        _cached_model = model
    return _cached_model


def _preprocess(image_path_or_crop):
    """Accepts either a file path or a PIL Image (e.g. a cropped
    region from a YOLO detection of the batch-code/expiry area)."""
    if isinstance(image_path_or_crop, Image.Image):
        img = image_path_or_crop.convert("L")
    else:
        img = Image.open(image_path_or_crop).convert("L")

    w, h = img.size
    new_w = max(1, int(w * (IMG_HEIGHT / h)))
    img = img.resize((new_w, IMG_HEIGHT))

    canvas = Image.new("L", (IMG_WIDTH, IMG_HEIGHT), color=255)
    paste_w = min(new_w, IMG_WIDTH)
    canvas.paste(img.crop((0, 0, paste_w, IMG_HEIGHT)), (0, 0))

    arr = np.array(canvas, dtype=np.float32) / 255.0
    return arr


def _decode_with_confidence(logits):
    """Greedy CTC decode plus a simple per-character confidence score
    (mean max-softmax probability over the collapsed sequence) used
    to decide whether to trust the CRNN output or fall back."""
    import torch
    probs = logits.softmax(dim=-1)          # (T, C)
    max_probs, preds = probs.max(dim=-1)    # (T,), (T,)

    chars, char_confidences = [], []
    prev = None
    for p, conf in zip(preds.tolist(), max_probs.tolist()):
        if p != prev and p != BLANK_IDX:
            chars.append(IDX_TO_CHAR.get(p, ""))
            char_confidences.append(conf)
        prev = p

    text = "".join(chars)
    confidence = float(np.mean(char_confidences)) if char_confidences else 0.0
    return text, confidence


def run_crnn(image_path_or_crop):
    """
    Reads batch-code/expiry-date style text from an image or crop.

    Returns:
        {
            "mode": "real" | "unavailable",
            "text": str,
            "confidence": float,
        }
    `mode` is "unavailable" when the model file doesn't exist yet —
    the caller (ocr_runner.py) should fall back to Tesseract in that
    case, same as run_lstm() falls back to the statistical baseline.
    """
    if not Path(CRNN_MODEL_PATH).exists():
        return {"mode": "unavailable", "text": "", "confidence": 0.0}

    import torch

    arr = _preprocess(image_path_or_crop)
    tensor = torch.from_numpy(arr).unsqueeze(0).unsqueeze(0)  # (1, 1, H, W)

    model = _get_model()
    with torch.no_grad():
        logits = model(tensor)[0]  # (W, C)

    text, confidence = _decode_with_confidence(logits)

    return {
        "mode": "real",
        "text": text,
        "confidence": round(confidence, 3),
    }


def run_crnn_with_fallback(image_path_or_crop, tesseract_fn):
    """
    Convenience wrapper: tries CRNN first, falls back to a supplied
    Tesseract function (image_path -> str) if the CRNN model is
    unavailable or its confidence is below MIN_CONFIDENCE_FOR_CRNN.

    Example (in ocr_runner.py):
        from app.models.ai.crnn_runner import run_crnn_with_fallback
        result = run_crnn_with_fallback(crop_or_path, tesseract_read_text)
    """
    crnn_result = run_crnn(image_path_or_crop)

    if crnn_result["mode"] == "real" and crnn_result["confidence"] >= MIN_CONFIDENCE_FOR_CRNN:
        return {
            "mode": "crnn",
            "text": crnn_result["text"],
            "confidence": crnn_result["confidence"],
        }

    fallback_text = tesseract_fn(image_path_or_crop) if callable(tesseract_fn) else ""
    return {
        "mode": "tesseract_fallback",
        "text": fallback_text,
        "confidence": crnn_result["confidence"],
    }