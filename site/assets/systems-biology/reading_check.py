"""Summarize low readings by independent run in the classroom histogram.

Run python reading_check.py with NumPy and late-readings.csv in this folder.
Optionally use --rebuild with lac_histograms.py and Matplotlib installed.
"""

import sys
from pathlib import Path
import numpy as np

FILE = Path(__file__).with_name("late-readings.csv")


def summarize(late, dest):
    low = late < 10
    high = late >= 60
    summary = np.column_stack([np.arange(1, len(late) + 1), np.full(len(late), late.shape[1]),
                               low.sum(axis=1), high.sum(axis=1)])
    np.savetxt(dest, summary, delimiter=",", fmt="%d", comments="",
               header="run,observations,below_10,at_least_60")


def rebuild():
    import lac_histograms as model
    levels = model.sample_lacy(range(model.end_time + 1), model.n_runs, model.alpha,
                               model.rho, model.beta, model.TMG0, model.LacY0, model.seed)
    summarize(levels[:, model.late_start:], FILE)


def check(path):
    run, n, low, high = np.loadtxt(path, skiprows=1, delimiter=",", dtype=int).T
    assert np.array_equal(run, np.arange(1, len(n) + 1))
    assert np.all(n == n[0]) and n[0] > 0
    assert np.all((low >= 0) & (high >= 0) & (low + high <= n))
    fraction = low / n
    p = fraction.mean()
    # For binary readings, the sample variance is N*p*(1-p)/(N-1).
    naive = np.sqrt(p * (1 - p) / (n.sum() - 1))
    across_runs = fraction.std(ddof=1) / np.sqrt(len(run))
    print(f"{low.sum()} of {n.sum()} readings were below 10 ({p:.2%}).")
    print(f"{((low > 0) & (high > 0)).sum()} of {len(run)} runs included both ranges.")
    print(f"SE treating readings as independent: {100 * naive:.3f} percentage points")
    print(f"SE using separate run fractions: {100 * across_runs:.3f} percentage points")


if __name__ == "__main__":
    if "--rebuild" in sys.argv:
        rebuild()
    check(FILE)
