"""Record real Miqyas API responses for this static demo build.

Starts the FastAPI app on a local uvicorn port, drives it over real HTTP through the
synthetic test rig, and writes every response the workbench consumes to
fixtures/*.json plus fixtures/manifest.json.

Usage:
    MIQYAS_REPO=/path/to/miqyas python tools/record_fixtures.py
"""

import json
import os
import subprocess
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

import threading
import time

import httpx
import uvicorn

REPO = Path(os.environ.get("MIQYAS_REPO", "/path/to/miqyas")).resolve()
sys.path.insert(0, str(REPO / "src"))
os.environ.setdefault("MIQYAS_DATABASE_URL", "sqlite:////tmp/miqyas_record.db")

from miqyas.api.app import create_app  # noqa: E402

OUT = Path(__file__).resolve().parents[1] / "fixtures"
OUT.mkdir(parents=True, exist_ok=True)

BRANCH = "br-pilot-01"
manifest = {"recorded_at": datetime.now(timezone.utc).isoformat(), "calls": []}


def headers(role="branch_manager", user="mgr-01"):
    return {
        "X-Miqyas-Role": role,
        "X-Miqyas-User": user,
        "X-Miqyas-Branch": BRANCH,
    }


app = create_app()
_server = uvicorn.Server(uvicorn.Config(app, host="127.0.0.1", port=8023, log_level="warning"))
_thread = threading.Thread(target=_server.run, daemon=True)
_thread.start()
while not _server.started:
    time.sleep(0.05)
client = httpx.Client(base_url="http://127.0.0.1:8023")


def record(name, method, url, *, role="branch_manager", user="mgr-01", body=None, params=None):
    r = client.request(method, url, headers=headers(role, user), json=body, params=params, timeout=600.0)
    try:
        payload = r.json()
    except Exception:
        payload = {"raw": r.text}
    (OUT / f"{name}.json").write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    manifest["calls"].append(
        {
            "fixture": f"{name}.json",
            "method": method,
            "url": url,
            "role": role,
            "user": user,
            "status": r.status_code,
            "bytes": len(json.dumps(payload)),
        }
    )
    print(f"{r.status_code}  {name:34s} {len(json.dumps(payload)):>9,d} bytes  {method} {url}")
    return payload, r.status_code


# ---- 1. Health -------------------------------------------------------------
record("health", "GET", "/api/v1/health")

# ---- 2. Offline synthetic pipeline (3 scenarios, with replay telemetry) ----
for scenario in ("normal", "peak", "fault_black_and_freeze"):
    record(
        f"synth-{scenario}",
        "POST",
        "/api/v1/offline/analyze-synthetic-sample",
        params={"scenario": scenario, "include_telemetry": "true"},
    )

# ---- 3. Counter-opening comparison (frozen slider inputs, both methods) ----
comp_base = {
    "window_label": "13:00-15:00",
    "baseline_counters": 2,
    "proposed_counters": 3,
    "arrival_rate_per_hour": 54,
    "service_rate_per_counter_per_hour": 30,
    "coverage_ratio": 0.88,
}
for method in ("erlang_c", "simulation"):
    record(
        f"comparison-{method}",
        "POST",
        f"/api/v1/branches/{BRANCH}/counter-comparison",
        body={**comp_base, "method": method},
    )

# ---- 4. Recommendation evidence gate (4 presets) ---------------------------
now = datetime.now(timezone.utc)
start = now - timedelta(days=14)


def rec_payload(preset):
    return {
        "daypart": "lunch_peak",
        "window_label": "13:00-15:00",
        "recommendation_type": "open_or_close_counter",
        "summary": (
            "Opening a third counter cuts waits by 40 percent."
            if preset == "causal"
            else "Days with a third counter open between 13:00 and 15:00 had a 25% to 45% shorter median wait."
        ),
        "data_window_start": start.isoformat(),
        "data_window_end": now.isoformat(),
        "coverage_ratio": 0.91,
        "sample_size": {"days": 6 if preset == "low_days" else 14, "customers": 420, "transactions": 390},
        "method": "erlang_c_queueing_model",
        "assumptions": ["Stationary arrivals within 13:00-15:00", "Equal service speed across counters"],
        "expected_effect": {"metric": "median_wait_reduction_pct", "low": 25, "high": 45, "unit": "%"},
        "what_would_change_it": "Higher basket complexity or card-terminal slowdown.",
        "constraints_touched": ["+2 labour hours/day", "Break compliance preserved"],
        "rollout_test_plan": "Staggered Mon/Wed/Fri rollout vs Tue/Thu matched control for 2 weeks.",
        "proposed_staff_on_floor": 1 if preset == "unsafe" else 3,
        "proposed_open_counters": 3,
    }


for preset in ("valid", "low_days", "causal", "unsafe"):
    record(
        f"recommendation-{preset}",
        "POST",
        f"/api/v1/branches/{BRANCH}/recommendations/evaluate",
        role="branch_manager",
        user="mgr-01",
        body=rec_payload(preset),
    )

# ---- 5. Shift attribution --------------------------------------------------
shift_payload = {
    "shift_id": "shift-2026-12-23-pm",
    "shift_date": "2026-12-23",
    "shift_start": "2026-12-23T12:00:00+02:00",
    "shift_end": "2026-12-23T20:00:00+02:00",
    "employee_names": {"emp-01": "Nadia H.", "emp-02": "Omar S.", "emp-03": "Salma K."},
    "clock_events": [
        {"branch_id": BRANCH, "employee_id": "emp-01", "event_type": "clock_in", "occurred_at": "2026-12-23T12:00:00+02:00"},
        {"branch_id": BRANCH, "employee_id": "emp-01", "event_type": "clock_out", "occurred_at": "2026-12-23T20:00:00+02:00"},
        {"branch_id": BRANCH, "employee_id": "emp-02", "event_type": "clock_in", "occurred_at": "2026-12-23T12:00:00+02:00"},
        {"branch_id": BRANCH, "employee_id": "emp-02", "event_type": "clock_out", "occurred_at": "2026-12-23T20:00:00+02:00"},
    ],
    "pos_transactions": [
        {"transaction_id": "tx-1", "branch_id": BRANCH, "till_id": "till-1", "counter_id": "ctr-1", "started_at": "2026-12-23T13:01:00+02:00", "occurred_at": "2026-12-23T13:02:10+02:00", "staff_id": "emp-01"},
        {"transaction_id": "tx-2", "branch_id": BRANCH, "till_id": "till-1", "counter_id": "ctr-1", "started_at": "2026-12-23T13:05:00+02:00", "occurred_at": "2026-12-23T13:06:20+02:00", "staff_id": "emp-01"},
        {"transaction_id": "tx-3", "branch_id": BRANCH, "till_id": "till-2", "counter_id": "ctr-2", "started_at": "2026-12-23T13:10:00+02:00", "occurred_at": "2026-12-23T13:11:30+02:00", "staff_id": "emp-02"},
        {"transaction_id": "tx-4", "branch_id": BRANCH, "till_id": "till-2", "counter_id": "ctr-2", "occurred_at": "2026-12-23T13:15:00+02:00", "staff_id": "emp-03"},
        {"transaction_id": "tx-5", "branch_id": BRANCH, "till_id": "till-1", "counter_id": "ctr-1", "occurred_at": "2026-12-23T13:18:00+02:00", "staff_id": None},
    ],
    "peak_windows": [["2026-12-23T13:00:00+02:00", "2026-12-23T15:00:00+02:00"]],
    "coverage_ratio": 0.94,
}
shift, _ = record("shift-attribution", "POST", f"/api/v1/branches/{BRANCH}/attribution/compute", body=shift_payload)

# ---- 6. Employee self-view (own record, self, and cross-employee RBAC) -----
record("self-view-emp01-manager", "GET", "/api/v1/employees/emp-01/contributions", role="branch_manager", user="mgr-01")
record("self-view-emp01-self", "GET", "/api/v1/employees/emp-01/contributions", role="employee", user="emp-01")
record("self-view-emp02-cross", "GET", "/api/v1/employees/emp-02/contributions", role="employee", user="emp-01")

# ---- 7. Corrections: empty queue -> submit -> review -----------------------
record("corrections-empty", "GET", "/api/v1/corrections", role="shift_lead", user="lead-01")

emp01_rec = next((c for c in shift.get("contributions", []) if c.get("employee_id") == "emp-01"), {})
corr, _ = record(
    "correction-created",
    "POST",
    "/api/v1/corrections",
    role="employee",
    user="emp-01",
    body={
        "branch_id": BRANCH,
        "shift_id": shift.get("shift_id", "shift-2026-12-23-pm"),
        "record_id": emp01_rec.get("record_id", "rec-demo"),
        "line_field": "services_handled",
        "reason_code": "shared_till_login",
        "proposed_value": "3",
        "note": "Covered colleague till during peak rush.",
    },
)
record("corrections-open", "GET", "/api/v1/corrections", role="shift_lead", user="lead-01")
corr_id = corr.get("correction_id", "corr-demo")
record(
    "correction-reviewed",
    "POST",
    f"/api/v1/corrections/{corr_id}/review",
    role="shift_lead",
    user="lead-01",
    body={
        "decision": "accepted",
        "resolution_note": "Verified against shift roster log within 48h SLA.",
        "previous_value": "2",
        "applied_value": "3",
    },
)
record("corrections-reviewed", "GET", "/api/v1/corrections", role="shift_lead", user="lead-01")

# ---- 8. Hard-limit probes, live camera block, gates ------------------------
for probe in (
    "emotion_field",
    "cross_camera_track",
    "audio_capture",
    "employee_ranking",
    "raw_video_retention",
    "excluded_dataset",
):
    record(f"probe-{probe}", "POST", "/api/v1/policy/test-refusal", params={"probe": probe})

record("activate-live", "POST", f"/api/v1/branches/{BRANCH}/cameras/cam-entrance-01/activate-live", user="mgr-01")
record("gates", "GET", f"/api/v1/branches/{BRANCH}/gates", role="auditor", user="aud-01")

# ---- 9. Bench + failure drills, then final audit log -----------------------
record("bench", "POST", "/api/v1/bench/run-synthetic", role="auditor", user="aud-01")
record("audit", "GET", "/api/v1/audit", role="auditor", user="aud-01")

manifest["pipeline_version"] = json.loads((OUT / "health.json").read_text())["pipeline_version"]
try:
    manifest["source_commit"] = subprocess.check_output(
        ["git", "-C", str(REPO), "rev-parse", "HEAD"], text=True
    ).strip()
except Exception:
    pass
(OUT / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
print("\nfixtures:", len(list(OUT.glob('*.json'))), "files,", sum(p.stat().st_size for p in OUT.glob('*.json')), "bytes")
