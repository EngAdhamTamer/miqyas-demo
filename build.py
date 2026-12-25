"""Assemble the static demo build from the workbench UI in the Miqyas source repo.

Usage:
    MIQYAS_REPO=/path/to/miqyas python build.py
"""

import os
import shutil
from pathlib import Path

SRC = Path(os.environ.get("MIQYAS_REPO", "/path/to/miqyas")).resolve() / "src/miqyas/api/static"
OUT = Path(__file__).resolve().parent
OUT.mkdir(parents=True, exist_ok=True)

for name in ("styles.css", "app.js"):
    shutil.copyfile(SRC / name, OUT / name)

html = (SRC / "index.html").read_text(encoding="utf-8")
js = (SRC / "app.js").read_text(encoding="utf-8")


def sub(text, old, new, label):
    assert old in text, f"pattern not found: {label}"
    return text.replace(old, new, 1)


# ---------- index.html ----------
html = sub(
    html,
    """          Every figure below is computed live by the Python pipeline and tagged with its exact measurement basis, coverage ratio, and confidence. Live branch cameras remain programmatically blocked until Phase 0 and Section 14 gates are signed.""",
    """          Every figure below was computed by the Python pipeline in one recorded run against its synthetic video rig, and tagged with its exact measurement basis, coverage ratio, and confidence. Nothing here is live: no camera, no branch data, no server. Live branch cameras remain programmatically blocked until Phase 0 and Section 14 gates are signed.""",
    "hero paragraph",
)
html = sub(
    html,
    '<link rel="stylesheet" href="/static/styles.css" />',
    '<link rel="stylesheet" href="styles.css" />',
    "stylesheet path",
)
html = sub(
    html,
    '<script src="/static/app.js"></script>',
    '<script src="replay.js"></script>\n  <script src="app.js"></script>',
    "script paths",
)
html = sub(
    html,
    '<meta name="description" content="Miqyas (مِقياس) — privacy-respecting branch operations, live CV queue replay, evidence-gated counter decisions, and non-biometric shift contribution records." />',
    '<meta name="description" content="Miqyas (مِقياس) — a recorded demo of privacy-respecting branch operations: CV queue replay, evidence-gated counter decisions, and non-biometric shift contribution records, captured from a real run against a synthetic test rig." />',
    "meta description",
)

# ---------- link preview (og:image lives beside index.html) ----------
OG_BLOCK = """  <meta property="og:title" content="Miqyas — privacy-first queue analytics" />
  <meta property="og:description" content="Branch queue analytics that measure flow from video without identifying anyone: derived-only telemetry, counter decisions and non-biometric shift records, replayed from a recorded run." />
  <meta property="og:type" content="website" />
  <meta property="og:url" content="https://engadhamtamer.github.io/miqyas-demo/" />
  <meta property="og:image" content="https://engadhamtamer.github.io/miqyas-demo/miqyas-preview.png" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:image:alt" content="Miqyas workbench: queue lane, counters and live KPI tiles from a recorded run" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="Miqyas — privacy-first queue analytics" />
  <meta name="twitter:description" content="Branch queue analytics that measure flow from video without identifying anyone." />
  <meta name="twitter:image" content="https://engadhamtamer.github.io/miqyas-demo/miqyas-preview.png" />
"""
html = sub(
    html,
    '<link rel="stylesheet" href="styles.css" />',
    OG_BLOCK + '<link rel="stylesheet" href="styles.css" />',
    "og meta",
)

banner = """<body>
  <div class="replay-banner" role="note">
    <strong id="replayBannerTitle">Recorded run · 24 December 2026 · synthetic test rig</strong>
    <span id="replayBannerBody">Every number, chart and refusal on this page is output the Miqyas Python pipeline produced in a single recorded run against its own synthetic video rig. There is no live camera, no branch data and no server behind this page: the buttons replay the responses captured during that run.</span>
  </div>
  <style>
    .replay-banner { background: #12212b; color: #e6edf3; border-bottom: 3px solid #34d399; padding: 0.7rem 1.25rem; font-size: 0.82rem; line-height: 1.5; display: flex; flex-wrap: wrap; gap: 0.35rem 0.8rem; align-items: baseline; }
    .replay-banner strong { color: #6ee7b7; font-family: 'IBM Plex Mono', monospace; font-size: 0.78rem; letter-spacing: 0.02em; white-space: nowrap; }
    .replay-banner span { max-width: 92ch; }
    .frozen-note { margin: -0.2rem 0 0.9rem; font-size: 0.78rem; }
  </style>"""
html = sub(html, "<body>", banner, "banner insert")

# Vision tab: honest note about clip upload + recorded replay
html = sub(
    html,
    '          <span id="coverageTag" class="tag">Coverage: —</span>\n        </form>',
    '          <span id="coverageTag" class="tag">Coverage: —</span>\n        </form>\n        <p class="muted frozen-note" id="uploadNote">Clip upload is disabled here: it needs the Python backend. "Run Pipeline" replays the recorded synthetic-rig analyses (normal flow, peak density, and black/frozen-frame faults).</p>',
    "upload note",
)

# Decisions tab: frozen inputs note
html = sub(
    html,
    '<div class="surface" id="compOutputCard">',
    '<p class="muted frozen-note" id="compFrozenNote">Recorded build: the rate sliders and counter counts are fixed at the run\'s inputs (54 arrivals/hr, 30 services/hr per counter, 88% coverage, 2 → 3 counters). Both model bases were recorded separately and still switch.</p>\n        <div class="surface" id="compOutputCard">',
    "frozen note",
)

# Text that claimed a live backend call
html = sub(
    html,
    'Click any probe above to execute a live hard-limit check against the FastAPI backend.',
    "Click any probe above to replay the HTTP 403 refusal the FastAPI backend returned during the recorded run.",
    "probe console text",
)
html = sub(
    html,
    'Select any evidence-gate test above to evaluate live against /api/v1/branches/br-pilot-01/recommendations/evaluate.',
    "Select any evidence-gate test above to see the response /api/v1/branches/br-pilot-01/recommendations/evaluate returned during the recorded run.",
    "rec output text",
)
html = sub(
    html,
    "<p>Execute real synthetic <code>.mp4</code> benchmarks and all 5 operational fault drills live.</p>",
    "<p>Replays the real synthetic <code>.mp4</code> benchmarks and all 5 operational fault drills from the recorded run.</p>",
    "bench subtitle",
)
html = sub(
    html,
    '<div id="benchArea"><p class="muted">Click "Run Live Bench &amp; Drills" to evaluate 3 synthetic clips and 5 failure drills live.</p></div>',
    '<div id="benchArea"><p class="muted">Click "Run Bench &amp; Drills" to load the recorded evaluation of 3 synthetic clips and 5 failure drills.</p></div>',
    "bench placeholder",
)
html = sub(
    html,
    'Run Live Bench &amp; Drills</button>',
    "Run Bench &amp; Drills (recorded)</button>",
    "bench button",
)
html = sub(
    html,
    "<p>Live status of branch legal, notice, DPIA, and per-camera authorization gates.</p>",
    "<p>Status of branch legal, notice, DPIA, and per-camera authorization gates at the time of the recorded run.</p>",
    "gates subtitle",
)

# Footer: /docs and /metrics do not exist in a static build
html = sub(
    html,
    '<span><a href="/docs" style="color:var(--accent);text-decoration:none;font-weight:600;">OpenAPI Docs (/docs)</a> · <a href="/metrics" style="color:var(--accent);text-decoration:none;font-weight:600;">Prometheus (/metrics)</a></span>',
    '<span>Static recorded build · <code>/docs</code> and <code>/metrics</code> need the FastAPI server and are not part of this demo</span>',
    "footer links",
)

(OUT / "index.html").write_text(html, encoding="utf-8")

# ---------- app.js ----------
js = sub(
    js,
    '''    hero_desc:
      "Every figure below is computed live by the Python pipeline and tagged with its exact measurement basis, coverage ratio, and confidence. Live branch cameras remain programmatically blocked until Phase 0 and Section 14 gates are signed.",''',
    '''    hero_desc:
      "Every figure below was computed by the Python pipeline in one recorded run against its synthetic video rig, and tagged with its exact measurement basis, coverage ratio, and confidence. Nothing here is live: no camera, no branch data, no server. Live branch cameras remain programmatically blocked until Phase 0 and Section 14 gates are signed.",''',
    "hero_desc en",
)
js = sub(
    js,
    '''    hero_desc:
      "كل رقم معروض هنا يُحسب مباشرةً من خط المعالجة مع إظهار مصدر القياس ونسبة التغطية والثقة. تبقى الكاميرات الحية محجوبة برمجياً حتى توقيع بوابات المرحلة 0 والقسم 14.",''',
    '''    hero_desc:
      "كل رقم معروض هنا نتج عن خط المعالجة في تشغيل واحد مسجَّل على منصة الفيديو الاصطناعية، مع إظهار مصدر القياس ونسبة التغطية والثقة. لا شيء هنا مباشر: لا كاميرا ولا بيانات فرع ولا خادم. تبقى الكاميرات الحية محجوبة برمجياً حتى توقيع بوابات المرحلة 0 والقسم 14.",''',
    "hero_desc ar",
)
(OUT / "app.js").write_text(js, encoding="utf-8")

print("wrote", OUT / "index.html", OUT / "app.js", OUT / "styles.css")
