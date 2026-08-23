# backend/app/services/gradcam_service.py
#
# Real visual explainability, targeted precisely at the two models that
# actually lack spatial localization:
#
#   - EfficientNet-B3 (colour/print classifier): outputs only "good" or
#     "defective" with no location. Grad-CAM (Selvaraju et al., 2017)
#     is used here via a forward+backward hook on the last convolutional
#     block, producing a real gradient-weighted class activation heatmap.
#
#   - Autoencoder (anomaly detector): outputs only a single anomaly
#     score. Rather than Grad-CAM (which doesn't apply cleanly to an
#     autoencoder's reconstruction objective), this uses the per-pixel
#     reconstruction error map — |input - reconstruction| — which the
#     model already computes internally. This is a standard, well-
#     established technique for autoencoder-based anomaly localization
#     and requires no gradient hooks at all.
#
# YOLOv8 is deliberately NOT covered here: it already returns bounding
# boxes for every detection (see yolo_result.defects[].bbox), which is
# itself a real, direct visual localization — adding Grad-CAM on top
# would be redundant, not missing functionality.

import os
import uuid

import numpy as np
from PIL import Image

EFFICIENTNET_MODEL_PATH = "ai_models/efficientnet/best.pth"
AUTOENCODER_MODEL_PATH = "ai_models/autoencoder/best.pth"
HEATMAP_OUTPUT_DIR = "uploads/heatmaps"


# ══════════════════════════════════════════════════════════════
# EfficientNet Grad-CAM
# ══════════════════════════════════════════════════════════════
def _build_efficientnet():
    import torch.nn as nn
    from torchvision import models
    model = models.efficientnet_b3(weights=None)
    model.classifier[1] = nn.Linear(model.classifier[1].in_features, 2)
    return model


def generate_efficientnet_gradcam(image_path: str) -> dict:
    """
    Real Grad-CAM for the EfficientNet-B3 colour/print classifier.

    Returns:
        {
            "mode": "real" | "unavailable",
            "predicted_class": "good" | "defective",
            "heatmap_path": str | None,   # saved under uploads/heatmaps/, same convention as image_path
        }
    """
    from pathlib import Path
    if not Path(EFFICIENTNET_MODEL_PATH).exists():
        return {"mode": "unavailable", "predicted_class": None, "heatmap_path": None}

    import torch
    import torch.nn.functional as F
    from torchvision import transforms

    model = _build_efficientnet()
    model.load_state_dict(torch.load(EFFICIENTNET_MODEL_PATH, map_location="cpu"))
    model.eval()

    img = Image.open(image_path).convert("RGB")
    orig_size = img.size  # (W, H)
    transform = transforms.Compose([transforms.Resize((300, 300)), transforms.ToTensor()])
    tensor = transform(img).unsqueeze(0)
    tensor.requires_grad_(False)

    # Hook the last convolutional block (model.features[-1]) — the standard
    # Grad-CAM target layer: deep enough for semantic content, still spatial.
    activations = {}
    gradients = {}

    def forward_hook(module, inp, out):
        activations["value"] = out

    def backward_hook(module, grad_in, grad_out):
        gradients["value"] = grad_out[0]

    target_layer = model.features[-1]
    fh = target_layer.register_forward_hook(forward_hook)
    bh = target_layer.register_full_backward_hook(backward_hook)

    try:
        output = model(tensor)
        pred_class = torch.argmax(output, dim=1).item()  # 0=defective, 1=good (alphabetical ImageFolder order)

        model.zero_grad()
        class_score = output[0, pred_class]
        class_score.backward()

        acts = activations["value"][0]      # (C, H, W)
        grads = gradients["value"][0]        # (C, H, W)

        # Grad-CAM: global-average-pool the gradients to get per-channel
        # importance weights, then weight the activation maps and sum.
        weights = grads.mean(dim=(1, 2))     # (C,)
        cam = torch.zeros(acts.shape[1:], dtype=torch.float32)
        for c in range(acts.shape[0]):
            cam += weights[c] * acts[c]
        cam = F.relu(cam)  # only positive influence on the predicted class

        cam = cam - cam.min()
        if cam.max() > 0:
            cam = cam / cam.max()
        cam_np = cam.detach().numpy()
    finally:
        fh.remove()
        bh.remove()

    heatmap_path = _save_heatmap(cam_np, orig_size, prefix="efficientnet")

    return {
        "mode": "real",
        "predicted_class": "good" if pred_class == 1 else "defective",
        "heatmap_path": heatmap_path,
    }


# ══════════════════════════════════════════════════════════════
# Autoencoder reconstruction-error heatmap
# ══════════════════════════════════════════════════════════════
def _build_autoencoder():
    import torch.nn as nn
    LATENT_DIM = 128

    class _ConvAutoencoder(nn.Module):
        def __init__(self, latent_dim=LATENT_DIM):
            super().__init__()
            self.encoder_conv = nn.Sequential(
                nn.Conv2d(3, 16, 4, stride=2, padding=1), nn.ReLU(),
                nn.Conv2d(16, 32, 4, stride=2, padding=1), nn.ReLU(),
                nn.Conv2d(32, 64, 4, stride=2, padding=1), nn.ReLU(),
            )
            self.flatten_dim = 64 * 16 * 16
            self.fc_enc = nn.Linear(self.flatten_dim, latent_dim)
            self.fc_dec = nn.Linear(latent_dim, self.flatten_dim)
            self.decoder_conv = nn.Sequential(
                nn.ConvTranspose2d(64, 32, 4, stride=2, padding=1), nn.ReLU(),
                nn.ConvTranspose2d(32, 16, 4, stride=2, padding=1), nn.ReLU(),
                nn.ConvTranspose2d(16, 3, 4, stride=2, padding=1), nn.Sigmoid(),
            )

        def forward(self, x):
            b = x.size(0)
            h = self.encoder_conv(x)
            h_flat = h.view(b, -1)
            z = self.fc_enc(h_flat)
            h_dec = self.fc_dec(z).view(b, 64, 16, 16)
            return self.decoder_conv(h_dec)

    return _ConvAutoencoder()


def generate_autoencoder_heatmap(image_path: str) -> dict:
    """
    Pixel-wise reconstruction error map for the autoencoder anomaly
    detector — shows WHERE the input differs most from what the model
    considers "normal", directly from tensors it already computes.

    Returns:
        {
            "mode": "real" | "unavailable",
            "heatmap_path": str | None,
        }
    """
    from pathlib import Path
    if not Path(AUTOENCODER_MODEL_PATH).exists():
        return {"mode": "unavailable", "heatmap_path": None}

    import torch
    from torchvision import transforms

    model = _build_autoencoder()
    model.load_state_dict(torch.load(AUTOENCODER_MODEL_PATH, map_location="cpu"))
    model.eval()

    img = Image.open(image_path).convert("RGB")
    orig_size = img.size
    transform = transforms.Compose([transforms.Resize((128, 128)), transforms.ToTensor()])
    tensor = transform(img).unsqueeze(0)

    with torch.no_grad():
        reconstructed = model(tensor)
        error_map = (reconstructed - tensor).abs().mean(dim=1)[0]  # (H, W), averaged over RGB channels

    error_np = error_map.numpy()
    error_np = error_np - error_np.min()
    if error_np.max() > 0:
        error_np = error_np / error_np.max()

    heatmap_path = _save_heatmap(error_np, orig_size, prefix="autoencoder")

    return {"mode": "real", "heatmap_path": heatmap_path}


# ══════════════════════════════════════════════════════════════
# Shared: turn a small float heatmap into a colour-overlay PNG,
# resized back to the original image dimensions, saved to disk
# under uploads/heatmaps/ — same convention as image_path elsewhere
# in this project.
# ══════════════════════════════════════════════════════════════
def _save_heatmap(heatmap_2d: np.ndarray, target_size, prefix: str) -> str:
    import cv2

    os.makedirs(HEATMAP_OUTPUT_DIR, exist_ok=True)

    heatmap_uint8 = np.uint8(255 * heatmap_2d)
    heatmap_colour = cv2.applyColorMap(heatmap_uint8, cv2.COLORMAP_JET)  # BGR
    heatmap_colour = cv2.cvtColor(heatmap_colour, cv2.COLOR_BGR2RGB)

    heatmap_img = Image.fromarray(heatmap_colour).resize(target_size, Image.BILINEAR)

    filename = f"{prefix}_{uuid.uuid4().hex}.png"
    save_path = os.path.join(HEATMAP_OUTPUT_DIR, filename)
    heatmap_img.save(save_path, format="PNG")
    return save_path
