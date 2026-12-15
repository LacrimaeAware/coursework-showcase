from math import log
from pathlib import Path
from random import Random

import matplotlib.pyplot as plt
import numpy as np
from matplotlib.backends.backend_pdf import PdfPages
from matplotlib.ticker import MaxNLocator

# Parameters
T_external = 2.5       # Fixed external TMG (micromolar)
alpha = 100
rho = 70               # Repression
beta = 0.123 * T_external**0.6
n_runs = 120
seed = 1130

# Initial levels and observation times
TMG0 = 1
LacY0 = 20
snapshot_times = [10, 30, 500]
late_start = 500
end_time = 600


def sample_lacy(clock, n_runs, alpha, rho, beta, TMG0, LacY0, seed, include_tmg=False):
    # Rows = runs, columns = clock times
    lacy = np.empty((n_runs, len(clock)), dtype=int)
    first_tmg = np.empty(len(clock), dtype=int)
    draw = Random(seed).random

    # Gillespie
    for run in range(n_runs):
        TMG, LacY = TMG0, LacY0
        time = 0
        j = 0
        while j < len(clock):
            v1 = beta * LacY                         # TMG uptake
            v2 = TMG                                 # TMG loss
            v3 = alpha * (1 + TMG**2) / (rho + TMG**2)  # LacY production
            v4 = LacY                                # LacY loss
            total = v1 + v2 + v3 + v4
            next_time = float("inf")
            if total > 0:
                wait = -log(1 - draw()) / total
                next_time = time + wait

            # The state holds until the next event.
            while j < len(clock) and clock[j] < next_time:
                lacy[run, j] = LacY
                if run == 0:
                    first_tmg[j] = TMG
                j += 1
            if j == len(clock):
                break

            event = draw() * total
            if event < v1:
                TMG += 1
            elif event < v1 + v2:
                TMG -= 1
            elif event < v1 + v2 + v3:
                LacY += 1
            else:
                LacY -= 1
            time = next_time

    if include_tmg:
        return lacy, first_tmg
    return lacy


def figure(rows, height, title, subtitle, caption, share_y=False):
    fig, axes = plt.subplots(rows, 1, figsize=(7.8, height), sharex=True,
                             sharey=share_y, squeeze=False)
    fig.subplots_adjust(left=0.13, right=0.96, top=1 - 1.06/height,
                        bottom=1.16/height, hspace=0.43)
    fig.text(0.055, 1 - 0.18/height, title, va="top", fontsize=16, fontweight="bold")
    fig.text(0.055, 1 - 0.55/height, subtitle, va="top", fontsize=10)
    fig.text(0.055, 0.16/height, caption, va="bottom", fontsize=10, linespacing=1.4)
    return fig, axes[:, 0]


if __name__ == "__main__":
    clock = range(end_time + 1)
    lacy, first_tmg = sample_lacy(clock, n_runs, alpha, rho, beta, TMG0, LacY0, seed,
                                 include_tmg=True)
    folder = Path(__file__).resolve().parent
    bins = np.arange(0, max(100, lacy.max() + 10) + 1, 10)   # 0–9, 10–19, ...
    blue = "#245e72"
    settings = f"External TMG {T_external:g} µM   ·   Repression ρ = {rho:g}"
    plt.rcParams.update({
        "font.size": 11, "pdf.fonttype": 42, "axes.spines.top": False,
        "axes.spines.right": False, "axes.grid": True, "axes.grid.axis": "y",
        "axes.axisbelow": True, "grid.color": "#dce0e2", "grid.linewidth": 0.6,
    })

    # One run. Mark the observation times on the LacY trace.
    times_label = ", ".join(str(t) for t in snapshot_times)
    trace, (top, bottom) = figure(2, 5.25, "Figure 1. Internal TMG and LacY in one run",
        f"{settings}   ·   Initial internal TMG = {TMG0}, LacY = {LacY0}",
        f"Circles mark t = {times_label} (Fig. 2). Shading marks the late window (Fig. 3).\n"
        "Both lines connect observations taken one model time unit apart.")
    for ax in (top, bottom):
        ax.axvspan(late_start, end_time, color="#e1e6e8", zorder=0)
        ax.set_xlim(0, end_time)
    top.plot(clock, first_tmg, color="#854a28", lw=1.1)
    top.set_ylabel("Internal TMG\n(model units)")
    bottom.plot(clock, lacy[0], color=blue, lw=1.1)
    bottom.plot(snapshot_times, lacy[0, snapshot_times], "o", ms=6, mfc="white", mec="black",
                clip_on=False, zorder=3)
    bottom.set(ylabel="LacY level\n(model units)", xlabel="Time (model units)")
    for ax in (top, bottom):
        ax.set_ylim(bottom=0)

    # One reading per run. Both axes use the same scale in each row.
    t = snapshot_times[-1]
    value = lacy[0, t]
    lower = 10 * (value // 10)
    snapshots, axes = figure(len(snapshot_times), 2.1 + 1.43*len(snapshot_times),
        "Figure 2. LacY across runs at fixed times",
        f"{n_runs} independent runs   ·   {settings}   ·   Time in model units",
        f"At t = {t}, run 1 has LacY = {value} (Fig. 1). It contributes one count to the {lower}–{lower+9} bar.\n"
        f"Each row counts all {n_runs} runs. Each bar covers 10 LacY units.", share_y=True)
    for ax, t in zip(axes, snapshot_times):
        values = lacy[:, t]
        ax.hist(values, bins=bins, color=blue, edgecolor="white", linewidth=0.7)
        low = np.count_nonzero(values < 10)
        high = np.count_nonzero((values >= 60) & (values < 100))
        ax.set_title(f"t = {t}", loc="left", fontsize=11, fontweight="bold")
        ax.set_title(f"{low} runs at 0–9   ·   {high} runs at 60–99", loc="right", fontsize=10)
        ax.set(ylabel="Runs", xlim=(0, bins[-1]))
    axes[0].yaxis.set_major_locator(MaxNLocator(nbins=4, integer=True))
    axes[-1].set_xlabel("LacY level (model units)")

    # One reading per run at every whole time in the late window.
    late = lacy[:, late_start:]
    counts, _ = np.histogram(late, bins)
    percent = 100 * counts / late.size
    late_plot, ax = plt.subplots(figsize=(6.4, 4.8), layout="constrained")
    late_plot.get_layout_engine().set(w_pad=0.12, h_pad=0.12)
    ax.bar(bins[:-1], percent, width=10, align="edge", color=blue, edgecolor="white")
    ax.set_title("Figure 3. Late LacY levels", fontsize=13, fontweight="bold", pad=10)
    ax.set(xlabel="LacY level (model units)", ylabel="Readings (%)", xlim=(0, bins[-1]))
    ax.yaxis.set_major_locator(MaxNLocator(nbins=4))

    # Caption below the axes. The 60–99 range covers four bins.
    high_percent = sum(percent[6:10])
    late_plot.supxlabel(
        f"0–9: {percent[0]:.1f}%     60–99 (four bins): {high_percent:.1f}%\n"
        f"{n_runs} runs × {late.shape[1]} times = {late.size:,} readings\n"
        f"Model time {late_start}–{end_time} · TMG {T_external:g} µM · ρ = {rho:g}",
        fontsize=10, linespacing=1.45)

    # Print figures and individual images
    metadata = {"Title": "LacY in the stochastic TMG model", "CreationDate": None}
    with PdfPages(folder / "lac-histogram-figures.pdf", metadata=metadata) as pdf:
        for name, fig in [("trace", trace), ("snapshots", snapshots), ("late", late_plot)]:
            fig.savefig(folder / f"lac-histogram-{name}.png", dpi=300)
            pdf.savefig(fig)
    plt.show()
