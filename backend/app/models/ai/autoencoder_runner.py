# backend/app/models/ai/autoencoder_runner.py
#
# Anomaly detection via the ConvAutoencoder trained in
# dataset/VOC2007/train_autoencoder.py. Must match that script's
# architecture and scoring formula exactly, or the state_dict fails
# to load (as it did before this fix — see the "Missing/Unexpected
# key(s)" error, caused by this file still having the old 2-layer
# encoder/decoder from before the perceptual-scoring upgrade).

from pathlib import Path

AUTOENCODER_MODEL_PATH = "ai_models/autoencoder/best.pth"
LATENT_DIM = 128       # must match train_autoencoder.py
IMG_SIZE = 128          # must match train_autoencoder.py's transforms.Resize

# Optimal anomaly threshold (Youden's J) from the final training run —
# see autoencoder_evaluation_report.txt. UPDATE THIS if you retrain and
# get a new threshold; it's specific to the combined perceptual+pixel
# scoring scale, not an arbitrary 0-1 value.
ANOMALY_THRESHOLD = 0.02694

_cached_model = None
_cached_feature_extractor = None


def _build_model():
    import torch.nn as nn

    class _ConvAutoencoder(nn.Module):
        def __init__(self, latent_dim=LATENT_DIM):
            super().__init__()
            self.encoder_conv = nn.Sequential(
                nn.Conv2d(3, 16, 4, stride=2, padding=1), nn.ReLU(),   # 128 -> 64
                nn.Conv2d(16, 32, 4, stride=2, padding=1), nn.ReLU(),  # 64 -> 32
                nn.Conv2d(32, 64, 4, stride=2, padding=1), nn.ReLU(),  # 32 -> 16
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


def _get_model():
    global _cached_model
    if _cached_model is None:
        import torch
        model = _build_model()
        model.load_state_dict(torch.load(AUTOENCODER_MODEL_PATH, map_location="cpu"))
        model.eval()
        _cached_model = model
    return _cached_model


def _get_feature_extractor():
    """Frozen pretrained ResNet18 (up through layer2) used for
    perceptual scoring — identical to train_autoencoder.py's
    _feature_extractor, cached the same way as the autoencoder itself."""
    global _cached_feature_extractor
    if _cached_feature_extractor is None:
        import torch.nn as nn
        from torchvision import models

        extractor = models.resnet18(weights="IMAGENET1K_V1")
        extractor = nn.Sequential(*list(extractor.children())[:6])  # up through layer2
        extractor.eval()
        for p in extractor.parameters():
            p.requires_grad = False
        _cached_feature_extractor = extractor
    return _cached_feature_extractor


def _extract_features(images_0_to_1):
    import torch
    import torch.nn.functional as F

    imagenet_mean = torch.tensor([0.485, 0.456, 0.406]).view(1, 3, 1, 1)
    imagenet_std = torch.tensor([0.229, 0.224, 0.225]).view(1, 3, 1, 1)

    resized = F.interpolate(images_0_to_1, size=(224, 224), mode="bilinear", align_corners=False)
    normalized = (resized - imagenet_mean) / imagenet_std
    extractor = _get_feature_extractor()
    with torch.no_grad():
        return extractor(normalized)


def run_autoencoder(image_path: str) -> dict:
    model_exists = Path(AUTOENCODER_MODEL_PATH).exists()

    if not model_exists:
        return {"mode": "mock", "anomaly_score": 0.15, "is_anomaly": False}

    import torch
    from torchvision import transforms
    from PIL import Image

    model = _get_model()
    transform = transforms.Compose([
        transforms.Resize((IMG_SIZE, IMG_SIZE)),
        transforms.ToTensor(),
    ])

    img = Image.open(image_path).convert("RGB")
    tensor = transform(img).unsqueeze(0)

    with torch.no_grad():
        reconstructed = model(tensor)

        # ── Combined anomaly score — must match train_autoencoder.py's
        #    compute_combined_anomaly_scores() exactly, or the trained
        #    ANOMALY_THRESHOLD above is meaningless for this scale ──
        orig_features = _extract_features(tensor)
        recon_features = _extract_features(reconstructed)
        perceptual_diff = (orig_features - recon_features) ** 2
        perceptual_score = perceptual_diff.view(tensor.size(0), -1).mean(dim=1)

        pixel_diff = (reconstructed - tensor) ** 2
        pixel_score = pixel_diff.view(tensor.size(0), -1).mean(dim=1)

        combined = perceptual_score * 0.8 + pixel_score * 50 * 0.2
        anomaly_score = combined.item()

    is_anomaly = anomaly_score > ANOMALY_THRESHOLD

    return {
        "mode": "real",
        "anomaly_score": round(anomaly_score, 5),
        "is_anomaly": is_anomaly,
    }