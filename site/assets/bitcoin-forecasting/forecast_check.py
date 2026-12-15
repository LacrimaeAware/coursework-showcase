"""Count directions, compare paired absolute errors and resample consecutive dates.

Run python forecast_check.py with NumPy and forecast-errors.csv in this folder.
Optional: pass the original test_predictions.csv to regenerate the diagnostic CSV.
No prices, actual returns or forecast magnitudes are needed for the analysis.
"""

import csv
from pathlib import Path
import sys
import numpy as np


OUTPUT = Path(__file__).with_name("forecast-errors.csv")


def extract(source):
    with source.open(encoding="utf-8-sig") as data:
        rows = list(csv.DictReader(data))
    date = np.array([r["Date"] for r in rows], dtype="datetime64[D]")
    target = np.array([r["TargetDate"] for r in rows], dtype="datetime64[D]")
    assert len(rows) == 459 and np.all(np.diff(date) == np.timedelta64(1, "D"))
    assert np.all(target - date == np.timedelta64(7, "D"))
    y = np.array([float(r["ActualReturn"]) for r in rows])
    forecast = np.array([float(r["TCN_CNN_PredReturn"]) for r in rows])
    assert all(float(r["Baseline_PredReturn"]) == 0 for r in rows)
    assert np.all(np.isfinite(y * forecast)) and np.all(y * forecast != 0)
    gap = np.abs(y - forecast) - np.abs(y)
    assert np.all((gap < 0) == ((y * forecast > 0) & (np.abs(forecast) < 2 * np.abs(y))))
    with OUTPUT.open("w", newline="", encoding="utf-8") as out:
        writer = csv.writer(out, lineterminator="\n")
        writer.writerow(["date", "tcn_up", "actual_up", "tcn_minus_zero_absolute_error"])
        for date_i, y_i, f_i, gap_i in zip(date, y, forecast, gap):
            writer.writerow([str(date_i), int(f_i > 0), int(y_i > 0), f"{gap_i:.12f}"])


def resampled_means(gap, width, repeats=20000):
    """Circular moving-block bootstrap. Restart the seed at each block length."""
    rng = np.random.default_rng(123)
    n = len(gap)
    # Sum each block via the cumulative sum. Trim the last block to n dates.
    count, tail = divmod(n, width)
    partial = np.r_[0, np.cumsum(np.r_[gap, gap[:width]])]
    starts = rng.integers(n, size=(repeats, count + int(tail > 0)))
    full = starts[:, :count]
    sums = (partial[full + width] - partial[full]).sum(axis=1)
    if tail:
        last = starts[:, -1]
        sums += partial[last + tail] - partial[last]
    return sums / n


def report(path):
    with path.open(encoding="utf-8") as data:
        rows = list(csv.DictReader(data))
    dates = np.array([r["date"] for r in rows], dtype="datetime64[D]")
    assert len(dates) == 459 and np.all(np.diff(dates) == np.timedelta64(1, "D"))
    actual = np.array([int(r["actual_up"]) for r in rows])
    predicted = np.array([int(r["tcn_up"]) for r in rows])
    gap = np.array([float(r["tcn_minus_zero_absolute_error"]) for r in rows])
    assert np.isin([actual, predicted], [0, 1]).all()
    assert np.isfinite(gap).all() and not (gap == 0).any()
    correct = predicted == actual
    assert np.all(gap[~correct] > 0)
    print("Date count, predicted rises, actual rises:", len(rows), predicted.sum(), actual.sum())
    print("Correct signs, overshoots, lower errors:", correct.sum(),
          (correct & (gap > 0)).sum(), (gap < 0).sum())
    print("Rises and falls identified:", (correct & (actual == 1)).sum(),
          (correct & (actual == 0)).sum())
    # Hindsight diagnostic only. The outcome is unknown on the forecast date.
    for sign, label in [(1, "rises"), (0, "falls")]:
        part = gap[actual == sign]
        print(f"Mean TCN minus zero absolute error on {len(part)} {label}: {part.mean():+.7f}")
    print(f"Mean paired loss difference: {gap.mean():+.7f}")
    for width in (7, 14, 28):
        lo, hi = np.quantile(resampled_means(gap, width), [.025, .975])
        print(f"{width:2d} days, middle 95% of resampled means: {lo:+.6f} to {hi:+.6f}")


if __name__ == "__main__":
    if len(sys.argv) == 2:
        extract(Path(sys.argv[1]))
    report(OUTPUT)
