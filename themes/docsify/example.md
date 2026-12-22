# How fast is a proof?

We rendered the same 1,200 print jobs three times. Each run changed how the renderer loaded fonts.

## Time per job

| Build | Median | 95th percentile |
| :--- | ---: | ---: |
| Baseline | 420 ms | 1,090 ms |
| Cached | 356 ms | 921 ms |
| Preloaded | **310 ms** | **817 ms** |

> Preloading saved 110 ms on the median job. Two long jobs still timed out.

## Read the results

Timers start when the renderer receives a job. The table excludes timeouts. Compare the [builds](#time-per-job) before picking a default.
