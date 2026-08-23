# backend/app/models/ai/lstm_runner.py
# LSTM supplier risk predictor. Falls back to the statistical
# baseline (documented in Chapter 2, Section 2.6.2) when the
# LSTM model file doesn't exist, or when a supplier has too few
# recorded inspections for a sequence to be meaningful.

from pathlib import Path

LSTM_MODEL_PATH = "ai_models/lstm/best.pth"
SEQUENCE_LENGTH = 20
MIN_HISTORY_FOR_LSTM = 3   # below this, fall back to statistical calc

_cached_model = None


class _RiskLSTM:
    """Placeholder so this name exists at module scope before torch loads."""
    pass


def _get_model():
    global _cached_model
    if _cached_model is None:
        import torch
        import torch.nn as nn

        class _Model(nn.Module):
            def __init__(self):
                super().__init__()
                self.lstm = nn.LSTM(input_size=1, hidden_size=16, num_layers=1, batch_first=True)
                self.head = nn.Sequential(nn.Linear(16, 1), nn.Sigmoid())

            def forward(self, x):
                _, (h_n, _) = self.lstm(x)
                return self.head(h_n[-1]) * 100.0

        model = _Model()
        model.load_state_dict(torch.load(LSTM_MODEL_PATH, map_location="cpu"))
        model.eval()
        _cached_model = model
    return _cached_model


def _statistical_fallback(fail_flags: list) -> float:
    """Simple weighted defect rate — used when history is too short for LSTM."""
    if not fail_flags:
        return 0.0
    rate = sum(fail_flags) / len(fail_flags)
    return round(min(rate * 200, 100.0), 1)


def run_lstm(fail_flags: list) -> dict:
    """
    fail_flags: list of 0/1 values, oldest to newest, one per past
    inspection for this supplier (1 = failed, 0 = passed).
    """
    model_exists = Path(LSTM_MODEL_PATH).exists()

    if not model_exists or len(fail_flags) < MIN_HISTORY_FOR_LSTM:
        return {
            "mode": "statistical_fallback",
            "risk_score": _statistical_fallback(fail_flags),
            "sequence_length": len(fail_flags),
        }

    import torch

    # Pad on the left with 0s (assume unknown history is "no failure")
    # up to the fixed sequence length the model was trained on
    padded = fail_flags[-SEQUENCE_LENGTH:]
    if len(padded) < SEQUENCE_LENGTH:
        padded = [0] * (SEQUENCE_LENGTH - len(padded)) + padded

    model = _get_model()
    x = torch.tensor([padded], dtype=torch.float32).unsqueeze(-1)

    with torch.no_grad():
        risk_score = model(x).item()

    return {
        "mode": "real",
        "risk_score": round(min(max(risk_score, 0), 100), 1),
        "sequence_length": len(fail_flags),
    }