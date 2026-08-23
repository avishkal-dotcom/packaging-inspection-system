# backend/app/models/ai/efficientnet_runner.py
# Uses EfficientNet-B3, as specified in the project proposal

from pathlib import Path

EFFICIENTNET_MODEL_PATH = "ai_models/efficientnet/best.pth"
_cached_model = None


def _get_model():
    global _cached_model
    if _cached_model is None:
        import torch
        import torch.nn as nn
        from torchvision import models

        model = models.efficientnet_b3(weights=None)
        model.classifier[1] = nn.Linear(model.classifier[1].in_features, 2)
        model.load_state_dict(torch.load(EFFICIENTNET_MODEL_PATH, map_location="cpu"))
        model.eval()
        _cached_model = model
    return _cached_model


def run_efficientnet(image_path: str) -> dict:
    model_exists = Path(EFFICIENTNET_MODEL_PATH).exists()

    if not model_exists:
        return {
            "mode": "mock",
            "colour_score": 2.1,
            "colour_ok": True,
            "print_quality": "good",
            "print_ok": True
        }

    import torch
    from torchvision import transforms
    from PIL import Image

    model = _get_model()

    # Must match training resolution exactly — B3 uses 300x300
    transform = transforms.Compose([
        transforms.Resize((300, 300)),
        transforms.ToTensor(),
    ])

    img = Image.open(image_path).convert("RGB")
    tensor = transform(img).unsqueeze(0)

    with torch.no_grad():
        output = model(tensor)
        pred = torch.argmax(output, dim=1).item()

    # ImageFolder sorts classes alphabetically: 0=defective, 1=good
    is_good = (pred == 1)

    return {
        "mode": "real",
        "colour_score": None,
        "colour_ok": is_good,
        "print_quality": "good" if is_good else "defective",
        "print_ok": is_good
    }