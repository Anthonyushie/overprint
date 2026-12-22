---
marp: true
theme: overprint
paginate: true
header: "OVERPRINT    /    PRINT STUDIO"
footer: "Synthetic benchmark    ·    1,200 jobs"
---

<!-- _class: lead night -->

# 110 ms faster.

Moving font loading out of the render loop reduced median proof time. Two long jobs still timed out.

---

## Proof time by build

| Build | Median | 95th percentile | Timeouts |
| :--- | ---: | ---: | ---: |
| Baseline | 420 ms | 1,090 ms | 2 |
| New cache | 356 ms | 921 ms | 4 |
| Preloaded fonts | **310 ms** | **817 ms** | **2** |

All three builds processed the same queue. Percentiles exclude timeouts.

---

<!-- _class: night -->

## Two jobs still timed out.

> Both files used the fallback font and exceeded 80 pages.

Repeat the run with those files first in the queue. Compare the cold start against the second proof of each file.
