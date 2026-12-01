# Measured JMeter comparison

| Users | Samples | Average (ms) | Throughput (requests/s) | Error rate |
|---|---:|---:|---:|---:|
| 5 | 250 | 3.004 | 38.42 | 0.0% |
| 20 | 1000 | 3.131 | 146.499 | 0.0% |

Observed average response time changed by 0.127 ms; throughput changed by 108.079 requests/s.

Both measured runs use GET /, 50 loops per user, 2-second ramp-up, 100 ms pacing, the same timeouts and the same local Flask server. Warm-up samples are excluded. More users can increase simultaneous work and request throughput; contention can also increase latency and failures. These measurements alone cannot establish the cause of a change. The short local run and shared client/server machine do not establish production capacity.
