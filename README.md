# Miqyas (مِقياس) — static recorded demo

Live page: **https://engadhamtamer.github.io/miqyas-demo/**

This is the Miqyas branch-operations workbench — normally a FastAPI service plus a browser UI —
rebuilt as a static site that runs with no Python, no backend and no API calls at runtime.
GitHub Pages cannot run Python, so the page loads JSON responses that the real pipeline produced
in one recorded run and replays them.

## Read this first: recorded run, not a live camera

- Every number, chart, event row, refusal and table on the page is output the Miqyas Python
  pipeline actually produced on **24 December 2026** (source commit `b5224fd`, pipeline `v0.1.0`).
- The video input was the project's own **synthetic test rig** — clips rendered by
  `miqyas.validation.synthetic_rig` with known ground truth (entries, exits, abandonment, staff
  present, injected outages). It is not a real branch camera and not real customer footage.
- No branch data, no personal data, no live stream. Live cameras are blocked in the product
  itself until Phase 0 / Section 14 gates are signed; that block is real and is visible on the
  Governance tab.
- The buttons replay the responses captured during that run. Nothing is sent anywhere, and
  nothing persists between visits.

Arabic / English and RTL switching work as they did in the live app.

## What works in the static build

| Area | Behaviour |
| --- | --- |
| 01 CV pipeline & offline video | Canvas replay of the derived telemetry (10 fps), play/pause, scrubber, speed, privacy-mask / homography / track-ID toggles, KPI strip, derived event stream, queue timeline with explicit `DATA_GAP` bars |
| Synthetic scenarios | All three recorded: `normal`, `peak`, `fault_black_and_freeze` (71.7% coverage, 12 s injected outage) |
| 02 Counter decisions | Erlang C and discrete-event simulation model bases (both recorded), evidence-gate recommendation presets: sufficient evidence, too few days, prohibited causal claim (HTTP 422), below safety floor |
| 03 Shift record & fairness | Non-biometric POS + time-clock attribution with an explicit unattributed transaction and a POS/clock conflict, employee self-view, RBAC 403 on cross-employee reads, correction request → shift-lead acceptance |
| 04 Governance | Six hard-limit probes (HTTP 403 each), unsigned live-camera activation block, gate registry, Section 13 bench + all five Section 15 failure drills, audit log |

## The fixtures

`fixtures/` holds one JSON file per API response; `fixtures/manifest.json` lists every call with
its method, URL, actor role, HTTP status and payload size.

| Fixture | Endpoint | Status | What it holds |
| --- | --- | --- | --- |
| `health.json` | `GET /api/v1/health` | 200 | pipeline version, active live cameras (0) |
| `synth-normal.json` | `POST /api/v1/offline/analyze-synthetic-sample?scenario=normal` | 200 | full report: 420 replay frames, events, KPIs, ground-truth summary |
| `synth-peak.json` | same, `scenario=peak` | 200 | peak-density run |
| `synth-fault_black_and_freeze.json` | same, `scenario=fault_black_and_freeze` | 200 | outage run, 71.7% coverage, 12 s gap |
| `comparison-erlang_c.json` | `POST /api/v1/branches/br-pilot-01/counter-comparison` | 200 | Erlang C wait ranges, assumptions, caveat |
| `comparison-simulation.json` | same, `method=simulation` | 200 | discrete-event simulation ranges |
| `recommendation-valid.json` | `POST …/recommendations/evaluate` | 200 | accepted recommendation with evidence basis |
| `recommendation-low_days.json` | same, 6-day sample | 200 | downgraded to observation |
| `recommendation-causal.json` | same, causal wording | 422 | Section 10 wording refusal |
| `recommendation-unsafe.json` | same, 1 staff on floor | 200 | `blocked_by_safety_floor` |
| `shift-attribution.json` | `POST …/attribution/compute` | 200 | per-employee contributions, conflicts, attribution sources |
| `self-view-emp01-manager.json` | `GET /api/v1/employees/emp-01/contributions` | 200 | self-view record |
| `self-view-emp02-cross.json` | `GET /api/v1/employees/emp-02/contributions` as `employee` | 403 | RBAC isolation refusal |
| `correction-created.json` | `POST /api/v1/corrections` | 201 | open correction request, 48 h SLA |
| `correction-reviewed.json` | `POST /api/v1/corrections/{id}/review` | 200 | accepted, with audit entries |
| `probe-*.json` (6) | `POST /api/v1/policy/test-refusal?probe=…` | 403 | hard-limit refusals |
| `activate-live.json` | `POST …/cameras/cam-entrance-01/activate-live` | 403 | unsigned live camera block |
| `gates.json` | `GET …/gates` | 200 | gate registry, 15 unsigned gates |
| `bench.json` | `POST /api/v1/bench/run-synthetic` | 200 | Section 13 metrics + 5 failure drills |
| `audit.json` | `GET /api/v1/audit` | 200 | audit log as of the end of the run |

`corrections-empty.json`, `corrections-open.json` and `corrections-reviewed.json` are kept as the
recorded snapshots of the correction queue; the page rebuilds that queue in the browser so the
submit → accept flow can be clicked through.

## What did not survive the static conversion

- **Clip upload** (`POST /api/v1/offline/analyze`) runs OpenCV on a server. The control is visible
  but disabled, with a note. The three recorded synthetic runs replace it.
- **The three rate sliders and the counter counts** are frozen at the recorded inputs
  (54 arrivals/hr, 30 services/hr per counter, 88% coverage, 2 → 3 counters). Recomputation needs
  the Python queueing model, so the page shows the recorded result for those inputs instead of
  inventing a curve. Both model bases are recorded separately and still switch.
- **WebSocket live events** (`/ws/v1/branches/{id}/live`), `Prometheus /metrics` and the
  `/docs` OpenAPI page need the server and are not part of the demo.
- **Persistence**: the SQLite store, audit appends and corrections are not written anywhere.
  The correction queue starts empty (as it did at the start of the recorded run) and lives in
  page memory.
- **The audit log** is the recorded snapshot from the end of the run, not a live tail.

## Reproduce the fixtures

```bash
git clone <miqyas source>            # private source repo
python -m venv .venv && . .venv/bin/activate
pip install fastapi "uvicorn[standard]" pydantic python-multipart numpy \
            opencv-python-headless scipy sqlalchemy pyyaml cryptography pillow httpx
MIQYAS_REPO=/path/to/miqyas python tools/record_fixtures.py   # writes fixtures/*.json + manifest
python build.py                                               # copies the UI and patches it for static hosting
python -m http.server 8031                                    # then open http://127.0.0.1:8031/
```

## Layout

```
index.html          workbench UI (relative asset paths, recorded-run banner)
styles.css          unchanged from the app
app.js              unchanged logic; hero copy and language strings adjusted for the recorded build
replay.js           fetch shim: maps /api/v1/* to fixtures/*.json, freezes recorded inputs
fixtures/           recorded API responses + manifest.json
tools/record_fixtures.py
```
