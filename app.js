/* Miqyas (مِقياس) Workbench Client — Reads computed facts from /api/v1 only. */

const I18N = {
  en: {
    dir: "ltr",
    langBtn: "العربية · RTL",
    brand_title: "Miqyas · مِقياس",
    brand_sub: "Privacy-First Queue Analytics & Non-Biometric Shift Records",
    role_label: "Active Role",
    user_label: "Actor ID",
    nav_vision: "01 · CV Pipeline & Offline Video",
    nav_decisions: "02 · Counter Decisions & Evidence Gate",
    nav_fairness: "03 · Shift Record, Self-View & Corrections",
    nav_governance: "04 · Hard Limits Lab, Gates & Bench",
    hero_heading: "Measured branch operations, without covert surveillance.",
    hero_desc:
      "Every figure below was computed by the Python pipeline in one recorded run against its synthetic video rig, and tagged with its exact measurement basis, coverage ratio, and confidence. Nothing here is live: no camera, no branch data, no server. Live branch cameras remain programmatically blocked until Phase 0 and Section 14 gates are signed.",
    cv_title: "Phase 1 — Deterministic Video Analysis & Derived-Only Replay",
    btn_run_rig: "Run Pipeline",
    btn_upload_clip: "Analyze Uploaded Clip (Purged Immediately)",
    partial_prefix: "PARTIAL COVERAGE:",
    kpi_queue_now: "Queue (Waiting)",
    kpi_entries_exits: "Entries / Exits",
    kpi_staff_excl: "Staff excluded",
    kpi_served_abandoned: "Served / Abandoned",
    kpi_stream_state: "Stream Health",
    event_stream_title: "Derived Event Stream (Section 8)",
    timeline_chart_title: "Queue Timeline & Data-Gap Coverage (10s Samples)",
    comp_title: 'Counter-Opening "What If" Comparison',
    rec_title: "Section 10 Evidence-Gated Recommendation Engine",
    shift_title: "Non-Biometric Shift Record (POS + Time Clock)",
    selfview_title: "Employee Self-View & Strict RBAC Isolation",
    corr_queue_title: "Correction Review Queue & Audit Trail",
    redteam_title: "Section 3 Hard-Limits Verification Lab",
    gates_title: "Phase 0 & Section 14 Gate Registry",
    bench_title: "Section 13 Bench & Section 15 Failure Drills",
  },
  ar: {
    dir: "rtl",
    langBtn: "English · LTR",
    brand_title: "مِقياس · Miqyas",
    brand_sub: "تحليلات الطوابير المحافظة على الخصوصية وسجل الوردية غير البيومتري",
    role_label: "الصلاحية",
    user_label: "معرّف المستخدم",
    nav_vision: "01 · خط الرؤية الحاسوبية والفيديو المسجل",
    nav_decisions: "02 · قرارات الكاونتر وبوابة الأدلة",
    nav_fairness: "03 · سجل الوردية وعرض الموظف والتصحيحات",
    nav_governance: "04 · مختبر الحدود الصلبة والبوابات والدقة",
    hero_heading: "تشغيل فروع مُقاس بالأدلة، بلا مراقبة متخفية.",
    hero_desc:
      "كل رقم معروض هنا نتج عن خط المعالجة في تشغيل واحد مسجَّل على منصة الفيديو الاصطناعية، مع إظهار مصدر القياس ونسبة التغطية والثقة. لا شيء هنا مباشر: لا كاميرا ولا بيانات فرع ولا خادم. تبقى الكاميرات الحية محجوبة برمجياً حتى توقيع بوابات المرحلة 0 والقسم 14.",
    cv_title: "المرحلة 1 — تحليل الفيديو المسجل وإعادة العرض بالبيانات المشتقة فقط",
    btn_run_rig: "تشغيل الخط التحليلي",
    btn_upload_clip: "تحليل فيديو مرفوع (يُحذف فورياً)",
    partial_prefix: "تغطية جزئية:",
    kpi_queue_now: "الطابور الآن",
    kpi_entries_exits: "الدخول / الخروج",
    kpi_staff_excl: "مع استبعاد الموظفين",
    kpi_served_abandoned: "تمت خدمتهم / غادروا",
    kpi_stream_state: "حالة البث",
    event_stream_title: "سجل الأحداث المشتقة (القسم 8)",
    timeline_chart_title: "الخط الزمني للطابور وفجوات البيانات (كل 10 ثوانٍ)",
    comp_title: "مقارنة قرار فتح كاونتر إضافي",
    rec_title: "محرك التوصيات المحكوم بالأدلة (القسم 10)",
    shift_title: "سجل الوردية غير البيومتري (نقاط البيع + البصمة الزمنية)",
    selfview_title: "العرض الشخصي للموظف وعزل الصلاحيات",
    corr_queue_title: "طلبات التصحيح وسجل المراجعة (مهلة 48 ساعة)",
    redteam_title: "مختبر التحقق من الحدود الصلبة (القسم 3)",
    gates_title: "سجل بوابات الخصوصية والقانون",
    bench_title: "معيار الدقة (القسم 13) وتدريبات الأعطال (القسم 15)",
  },
};

let lang = "en";
let currentReport = null;
let frameCursor = 0;
let isPlaying = true;
let playbackSpeed = 1.0;
let lastTickMs = 0;
let lastShiftData = null;

function actorHeaders(overrideRole = null, overrideUser = null) {
  return {
    "X-Miqyas-Role": overrideRole || document.getElementById("roleSelect").value,
    "X-Miqyas-User": overrideUser || document.getElementById("userInput").value || "mgr-01",
    "X-Miqyas-Branch": "br-pilot-01",
  };
}

function setLang(next) {
  lang = next;
  const d = I18N[lang];
  document.documentElement.lang = lang;
  document.documentElement.dir = d.dir;
  document.getElementById("langToggle").textContent = d.langBtn;
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.getAttribute("data-i18n");
    if (d[key]) el.textContent = d[key];
  });
}

document.getElementById("langToggle").addEventListener("click", () => {
  setLang(lang === "en" ? "ar" : "en");
});

// Sync sensible default Actor ID when switching roles
document.getElementById("roleSelect").addEventListener("change", (e) => {
  const defaults = {
    branch_manager: "mgr-01",
    shift_lead: "lead-01",
    employee: "emp-01",
    support_engineer: "sup-01",
    auditor: "aud-01",
  };
  document.getElementById("userInput").value = defaults[e.target.value] || "mgr-01";
});

// Navigation tabs
document.querySelectorAll(".nav-tab").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".nav-tab").forEach((b) => b.classList.remove("active"));
    document.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById(`panel-${btn.dataset.tab}`).classList.add("active");
    if (btn.dataset.tab === "decisions") runComparison();
    if (btn.dataset.tab === "governance") {
      loadGates();
      loadAudit();
    }
  });
});

/* ============================================================
   1. HTML5 CANVAS DERIVED CV REPLAY PLAYER
   ============================================================ */
function drawReplayFrame(report, idx) {
  const canvas = document.getElementById("cvCanvas");
  const ctx = canvas.getContext("2d");
  const W = report.frame_width || 640;
  const H = report.frame_height || 360;
  if (canvas.width !== W || canvas.height !== H) {
    canvas.width = W;
    canvas.height = H;
  }

  const frames = report.replay_frames || [];
  const f = frames[idx] || {
    t: 0,
    usable: true,
    fault: null,
    tracks: [],
    queue_length: 0,
    queue_length_metres: 0,
    open_counter_ids: [],
    entries: 0,
    exits: 0,
    served: 0,
    abandoned: 0,
    events: [],
  };

  // Floor canvas background (architectural drafting aesthetic)
  ctx.fillStyle = "#191d24";
  ctx.fillRect(0, 0, W, H);

  // Subtle architectural tile lines inside scene floor
  ctx.strokeStyle = "rgba(255,255,255,0.04)";
  ctx.lineWidth = 1;
  for (let x = 0; x <= W; x += 40) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
  }
  for (let y = 0; y <= H; y += 40) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
  }

  const zm = report.zone_map || { entrance_lines: [], zones: [], privacy_masks: [] };
  const showMask = document.getElementById("toggleMask").checked;
  const showHomog = document.getElementById("toggleHomography").checked;
  const showTracks = document.getElementById("toggleTracks").checked;

  // Draw Queue & Counter Polygons
  (zm.zones || []).forEach((z) => {
    const pts = z.points || [];
    if (pts.length < 3) return;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.closePath();

    const isCounter = z.kind === "counter";
    const isOpen = isCounter && (f.open_counter_ids || []).includes(z.counter_id || z.zone_id);
    if (z.kind === "queue_lane") {
      ctx.fillStyle = "rgba(56, 163, 184, 0.11)";
      ctx.strokeStyle = "rgba(56, 163, 184, 0.72)";
      ctx.lineWidth = 1.5;
      ctx.fill();
      ctx.stroke();

      // Optional Homography floor metre grid (6m x 4m)
      if (showHomog) {
        const xs = pts.map((p) => p.x);
        const ys = pts.map((p) => p.y);
        const minX = Math.min(...xs), maxX = Math.max(...xs);
        const minY = Math.min(...ys), maxY = Math.max(...ys);
        ctx.strokeStyle = "rgba(56, 163, 184, 0.22)";
        ctx.setLineDash([4, 4]);
        for (let m = 1; m < 6; m++) {
          const gx = minX + ((maxX - minX) * m) / 6;
          ctx.beginPath(); ctx.moveTo(gx, minY); ctx.lineTo(gx, maxY); ctx.stroke();
          ctx.fillStyle = "rgba(154, 219, 232, 0.75)";
          ctx.font = "10px 'IBM Plex Mono', monospace";
          ctx.fillText(`${m}m`, gx + 3, maxY - 6);
        }
        ctx.setLineDash([]);
      }
      ctx.fillStyle = "#9adbe8";
      ctx.font = "600 11px 'IBM Plex Mono', monospace";
      ctx.fillText(`QUEUE LANE (${z.zone_id})`, pts[0].x + 8, pts[0].y + 16);
    } else if (isCounter) {
      ctx.fillStyle = isOpen ? "rgba(45, 168, 126, 0.18)" : "rgba(255, 255, 255, 0.05)";
      ctx.strokeStyle = isOpen ? "#34d399" : "rgba(255, 255, 255, 0.28)";
      ctx.lineWidth = isOpen ? 2 : 1;
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = isOpen ? "#6ee7b7" : "#9aa5b1";
      ctx.font = "600 11px 'IBM Plex Mono', monospace";
      ctx.fillText(
        `${(z.counter_id || z.zone_id).toUpperCase()} · ${isOpen ? "OPEN" : "IDLE"}`,
        pts[0].x + 8,
        pts[0].y + 16
      );
    }
  });

  // Draw Entrance Counting Line (flashes on entry/exit)
  const flashedEnter = (f.events || []).includes("person_entered");
  const flashedExit = (f.events || []).includes("person_exited");
  (zm.entrance_lines || []).forEach((ln) => {
    ctx.beginPath();
    ctx.moveTo(ln.p1.x, ln.p1.y);
    ctx.lineTo(ln.p2.x, ln.p2.y);
    ctx.strokeStyle = flashedEnter ? "#34d399" : flashedExit ? "#f59e0b" : "#e2e8f0";
    ctx.lineWidth = flashedEnter || flashedExit ? 4 : 2;
    ctx.stroke();
    ctx.fillStyle = flashedEnter ? "#6ee7b7" : "#cbd5e1";
    ctx.font = "600 10px 'IBM Plex Mono', monospace";
    ctx.fillText("ENTRANCE LINE", Math.max(8, ln.p1.x - 42), Math.min(H - 10, ln.p2.y + 18));
  });

  // Draw Pre-Inference Privacy Masks (solid opaque black + clear label)
  if (showMask) {
    (zm.privacy_masks || []).forEach((pm) => {
      const pts = pm.points || [];
      if (pts.length < 3) return;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
      ctx.closePath();
      ctx.fillStyle = "#08090c";
      ctx.fill();
      ctx.strokeStyle = "#d97706";
      ctx.setLineDash([4, 3]);
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "#fbbf24";
      ctx.font = "600 9px 'IBM Plex Mono', monospace";
      ctx.fillText("PRIVACY", pts[0].x + 8, pts[0].y + 26);
      ctx.fillText("MASK", pts[0].x + 14, pts[0].y + 38);
      ctx.fillText("(PIN PAD)", pts[0].x + 6, pts[0].y + 52);
    });
  }

  // Draw Active Camera-Local Tracks (bounding boxes + state chips)
  if (f.usable) {
    (f.tracks || []).forEach((trk) => {
      const [x1, y1, x2, y2] = trk.bbox;
      const bw = Math.max(8, x2 - x1);
      const bh = Math.max(12, y2 - y1);
      let stroke = "#e2e8f0";
      let fill = "rgba(226, 232, 240, 0.14)";
      let tag = trk.state.toUpperCase();

      if (trk.is_staff) {
        stroke = "#60a5fa";
        fill = "rgba(96, 165, 250, 0.20)";
        tag = "STAFF · EXCLUDED";
      } else if (trk.state === "waiting" || trk.state === "joined_queue") {
        stroke = "#38bdf8";
        fill = "rgba(56, 189, 248, 0.20)";
        tag = trk.wait_s != null ? `WAIT ${trk.wait_s.toFixed(1)}s` : "QUEUE";
      } else if (trk.state === "being_served") {
        stroke = "#34d399";
        fill = "rgba(52, 211, 153, 0.22)";
        tag = "SERVING";
      } else if (trk.state === "abandoned") {
        stroke = "#f87171";
        fill = "rgba(248, 113, 113, 0.22)";
        tag = "ABANDONED";
      }

      ctx.fillStyle = fill;
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 2;
      ctx.fillRect(x1, y1, bw, bh);
      ctx.strokeRect(x1, y1, bw, bh);

      // Foot contact dot
      ctx.beginPath();
      ctx.arc(trk.foot_point[0], trk.foot_point[1], 3.2, 0, Math.PI * 2);
      ctx.fillStyle = stroke;
      ctx.fill();

      if (showTracks) {
        const shortId = trk.track_ref.split(":")[1] || trk.track_ref;
        const label = `#${shortId} ${tag}`;
        ctx.font = "600 10px 'IBM Plex Mono', monospace";
        const tw = ctx.measureText(label).width + 8;
        const lx = Math.max(4, Math.min(x1, W - tw - 4));
        const ly = Math.max(2, y1 - 17);
        ctx.fillStyle = "rgba(15, 18, 24, 0.88)";
        ctx.fillRect(lx, ly, tw, 15);
        ctx.fillStyle = stroke;
        ctx.fillText(label, lx + 4, ly + 11);
      }
    });
  } else {
    // Explicit DATA_GAP overlay (never silently interpolated!)
    ctx.fillStyle = "rgba(166, 38, 38, 0.28)";
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "rgba(18, 10, 10, 0.88)";
    ctx.fillRect(W / 2 - 190, H / 2 - 42, 380, 84);
    ctx.strokeStyle = "#f87171";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(W / 2 - 190, H / 2 - 42, 380, 84);
    ctx.fillStyle = "#fca5a5";
    ctx.font = "700 14px 'IBM Plex Mono', monospace";
    ctx.textAlign = "center";
    ctx.fillText(`DATA GAP · ${(f.fault || "FAULT").toUpperCase()}`, W / 2, H / 2 - 8);
    ctx.fillStyle = "#e5e7eb";
    ctx.font = "11px 'IBM Plex Mono', monospace";
    ctx.fillText("Frame rejected — subtracted from coverage (zero interpolation)", W / 2, H / 2 + 18);
    ctx.textAlign = "start";
  }

  // Top-left honest measurement stamp inside canvas
  ctx.fillStyle = "rgba(15, 18, 24, 0.78)";
  ctx.fillRect(10, 10, 260, 22);
  ctx.fillStyle = "#e2e8f0";
  ctx.font = "500 10px 'IBM Plex Mono', monospace";
  ctx.fillText(
    `DERIVED TELEMETRY · ${report.measurement_basis.toUpperCase()} · t=${f.t.toFixed(1)}s`,
    16,
    24
  );

  // Sync side telemetry readouts
  document.getElementById("transportClock").textContent = `${f.t.toFixed(1)}s / ${report.total_duration_seconds.toFixed(1)}s`;
  document.getElementById("frameScrubber").value = String(idx);
  document.getElementById("liveQueue").textContent = f.usable ? String(f.queue_length) : "GAP";
  document.getElementById("liveQueueMetres").textContent =
    f.queue_length_metres != null ? `${f.queue_length_metres.toFixed(2)} m floor span` : "No homography / gap";
  document.getElementById("liveEntriesExits").textContent = `${f.entries} / ${f.exits}`;
  document.getElementById("liveServedAband").textContent = `${f.served} / ${f.abandoned}`;
  document.getElementById("liveOpenCounters").textContent = `Open counters: ${(f.open_counter_ids || []).length}`;
  const stateEl = document.getElementById("liveStreamState");
  stateEl.textContent = f.usable ? "HEALTHY" : (f.fault || "GAP").toUpperCase();
  stateEl.style.color = f.usable ? "var(--ok)" : "var(--danger)";
}

function animateReplay(nowMs) {
  if (currentReport && isPlaying && (currentReport.replay_frames || []).length > 1) {
    const stepMs = 100 / playbackSpeed; // 10fps telemetry
    if (nowMs - lastTickMs >= stepMs) {
      lastTickMs = nowMs;
      frameCursor = (frameCursor + 1) % currentReport.replay_frames.length;
      drawReplayFrame(currentReport, frameCursor);
    }
  }
  requestAnimationFrame(animateReplay);
}
requestAnimationFrame(animateReplay);

document.getElementById("playPauseBtn").addEventListener("click", () => {
  isPlaying = !isPlaying;
  document.getElementById("playPauseBtn").textContent = isPlaying ? "Pause" : "Play";
});

document.getElementById("frameScrubber").addEventListener("input", (e) => {
  isPlaying = false;
  document.getElementById("playPauseBtn").textContent = "Play";
  frameCursor = Number(e.target.value);
  if (currentReport) drawReplayFrame(currentReport, frameCursor);
});

document.getElementById("speedSelect").addEventListener("change", (e) => {
  playbackSpeed = Number(e.target.value);
});

["toggleMask", "toggleHomography", "toggleTracks"].forEach((id) => {
  document.getElementById(id).addEventListener("change", () => {
    if (currentReport) drawReplayFrame(currentReport, frameCursor);
  });
});

function renderQueueSvg(timeline) {
  const wrap = document.getElementById("queueSvgWrap");
  if (!timeline || !timeline.length) {
    wrap.innerHTML = `<p class="muted">No timeline samples recorded.</p>`;
    return;
  }
  const W = 760, H = 175, padL = 38, padR = 16, padT = 18, padB = 30;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const maxQ = Math.max(3, ...timeline.map((p) => p.queue_length || 0));
  const bw = Math.max(16, Math.min(72, plotW / timeline.length - 10));
  const step = plotW / timeline.length;

  let bars = "";
  timeline.forEach((pt, i) => {
    const x = padL + i * step + (step - bw) / 2;
    if (pt.in_data_gap) {
      bars += `<rect x="${x}" y="${padT}" width="${bw}" height="${plotH}" fill="url(#gapHatch)" stroke="#a62626" stroke-width="1" rx="3" />`;
      bars += `<text x="${x + bw / 2}" y="${padT + plotH / 2}" text-anchor="middle" fill="#a62626" font-family="IBM Plex Mono" font-size="10" font-weight="600">GAP</text>`;
    } else {
      const bh = Math.max(4, (pt.queue_length / maxQ) * plotH);
      const y = padT + plotH - bh;
      bars += `<rect x="${x}" y="${y}" width="${bw}" height="${bh}" fill="#0d4f5c" rx="3" />`;
      bars += `<text x="${x + bw / 2}" y="${y - 5}" text-anchor="middle" fill="#17191e" font-family="IBM Plex Mono" font-size="11" font-weight="600">${pt.queue_length}</text>`;
    }
    bars += `<text x="${x + bw / 2}" y="${H - 10}" text-anchor="middle" fill="#6c727e" font-family="IBM Plex Mono" font-size="10">${Math.round(pt.elapsed_s)}s</text>`;
  });

  wrap.innerHTML = `
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Queue timeline chart">
      <defs>
        <pattern id="gapHatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="8" height="8" fill="#fbeaea" />
          <line x1="0" y1="0" x2="0" y2="8" stroke="#d97a7a" stroke-width="2" />
        </pattern>
      </defs>
      <line x1="${padL}" y1="${padT + plotH}" x2="${W - padR}" y2="${padT + plotH}" stroke="#cbc3b5" stroke-width="1" />
      <text x="6" y="${padT + 8}" fill="#6c727e" font-family="IBM Plex Mono" font-size="10">${maxQ}</text>
      <text x="12" y="${padT + plotH}" fill="#6c727e" font-family="IBM Plex Mono" font-size="10">0</text>
      ${bars}
    </svg>
  `;
}

function renderOfflineReport(rep) {
  currentReport = rep;
  frameCursor = 0;
  isPlaying = true;
  document.getElementById("playPauseBtn").textContent = "Pause";

  const frames = rep.replay_frames || [];
  const scrubber = document.getElementById("frameScrubber");
  scrubber.max = String(Math.max(0, frames.length - 1));
  scrubber.value = "0";

  const basisTag = document.getElementById("basisTag");
  basisTag.textContent = `Basis: ${rep.measurement_basis}`;
  basisTag.className = "tag " + (rep.measurement_basis === "live" ? "ok" : "warn");

  const covPct = (rep.coverage_ratio * 100).toFixed(1);
  const covTag = document.getElementById("coverageTag");
  covTag.textContent = rep.is_partial_coverage ? `PARTIAL · ${covPct}%` : `FULL · ${covPct}%`;
  covTag.className = "tag " + (rep.is_partial_coverage ? "warn" : "ok");

  const banner = document.getElementById("partialCoverageBanner");
  if (rep.is_partial_coverage) {
    banner.classList.remove("hidden");
    document.getElementById("partialCoverageText").textContent =
      ` Measured ${rep.measured_seconds}s of ${rep.total_duration_seconds}s (${covPct}%). Subtracted ${rep.gap_seconds}s across ${rep.data_gap_count} explicit DATA_GAP event(s) — zero silent interpolation.`;
  } else {
    banner.classList.add("hidden");
  }

  document.getElementById("liveModelVer").textContent = rep.model_version;
  document.getElementById("eventCountTag").textContent = `${(rep.events || []).length} events`;

  const feed = document.getElementById("eventFeed");
  feed.innerHTML = (rep.events || [])
    .slice(0, 60)
    .map((ev) => {
      const isGap = ev.event_type === "data_gap" || ev.event_type === "camera_health";
      const detail = ev.track_ref || ev.meta.reason || ev.meta.counter_id || ev.zone_id || "—";
      const conf = ev.confidence != null ? `${Math.round(ev.confidence * 100)}%` : "";
      return `<div class="event-row ${isGap ? "gap" : ""}">
        <span>${ev.event_type}</span>
        <span>${detail} · ${conf}</span>
      </div>`;
    })
    .join("");

  const kpis = [
    ["Entries (Staff Excl.)", rep.entries_count, `Exits: ${rep.exits_count}`],
    ["Queue Mean / p90", `${rep.queue_length_mean} / ${rep.queue_length_p90}`, `Max: ${rep.queue_length_max} people`],
    ["Queue Span p90", rep.queue_length_metres_p90 != null ? `${rep.queue_length_metres_p90} m` : "N/A", "Floor homography"],
    ["Wait Time p50 / p90", `${rep.wait_time_p50_s ?? "—"}s / ${rep.wait_time_p90_s ?? "—"}s`, `Served: ${rep.served_customers_count}`],
    ["Abandonment Rate", `${(rep.abandonment_rate * 100).toFixed(1)}%`, `Abandoned: ${rep.abandoned_customers_count}`],
    ["Mean Confidence", `${(rep.mean_event_confidence * 100).toFixed(1)}%`, `Low-conf: ${rep.low_confidence_event_count}`],
  ];
  document.getElementById("reportKpiStrip").innerHTML = kpis
    .map(([l, v, s]) => `<div class="stat-cell"><div class="label">${l}</div><div class="val">${v}</div><div class="sub">${s}</div></div>`)
    .join("");

  renderQueueSvg(rep.queue_timeline || []);
  drawReplayFrame(rep, 0);
}

async function runSyntheticClip(scenario) {
  const btn = document.getElementById("runSynthBtn");
  btn.disabled = true;
  btn.textContent = "Running…";
  try {
    const res = await fetch(`/api/v1/offline/analyze-synthetic-sample?scenario=${scenario}&include_telemetry=true`, {
      method: "POST",
      headers: actorHeaders(),
    });
    const data = await res.json();
    if (!res.ok) return alert(data.detail || "Pipeline error");
    renderOfflineReport(data);
  } finally {
    btn.disabled = false;
    btn.textContent = I18N[lang].btn_run_rig;
  }
}

document.getElementById("runSynthBtn").addEventListener("click", () => {
  runSyntheticClip(document.getElementById("scenarioSelect").value);
});

document.getElementById("uploadForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const file = document.getElementById("videoFileInput").files[0];
  if (!file) return alert("Select a recorded .mp4/.avi clip first.");
  const fd = new FormData();
  fd.append("file", file);
  fd.append("include_telemetry", "true");
  const res = await fetch("/api/v1/offline/analyze", { method: "POST", headers: actorHeaders(), body: fd });
  const data = await res.json();
  if (!res.ok) return alert(data.detail || "Upload analysis failed");
  renderOfflineReport(data);
});

/* ============================================================
   2. COUNTER COMPARISON & EVIDENCE GATE
   ============================================================ */
function syncSliderLabels() {
  document.getElementById("valArr").textContent = `${document.getElementById("slArr").value} / hr`;
  document.getElementById("valSvc").textContent = `${document.getElementById("slSvc").value} / hr`;
  document.getElementById("valCov").textContent = `${document.getElementById("slCov").value}%`;
}

["slArr", "slSvc", "slCov"].forEach((id) => {
  document.getElementById(id).addEventListener("input", syncSliderLabels);
  document.getElementById(id).addEventListener("change", runComparison);
});
["compMethod", "compBase", "compProp"].forEach((id) => {
  document.getElementById(id).addEventListener("change", runComparison);
});
document.getElementById("runCompBtn").addEventListener("click", runComparison);

async function runComparison() {
  const body = {
    window_label: "13:00-15:00",
    method: document.getElementById("compMethod").value,
    baseline_counters: Number(document.getElementById("compBase").value),
    proposed_counters: Number(document.getElementById("compProp").value),
    arrival_rate_per_hour: Number(document.getElementById("slArr").value),
    service_rate_per_counter_per_hour: Number(document.getElementById("slSvc").value),
    coverage_ratio: Number(document.getElementById("slCov").value) / 100,
  };
  const res = await fetch("/api/v1/branches/br-pilot-01/counter-comparison", {
    method: "POST",
    headers: { ...actorHeaders(), "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const c = await res.json();
  if (!res.ok) return;

  document.getElementById("compHeadline").textContent =
    `${c.baseline_counters} Counters → ${c.proposed_counters} Counters (${c.window_label})`;
  document.getElementById("compBasisLabel").textContent = c.basis_display_label;

  const badge = document.getElementById("compCovBadge");
  const covPct = (c.coverage_ratio * 100).toFixed(0);
  badge.textContent = c.is_partial_coverage ? `PARTIAL · ${covPct}%` : `FULL · ${covPct}%`;
  badge.className = "tag " + (c.is_partial_coverage ? "warn" : "ok");

  const warn = document.getElementById("compPartialWarn");
  if (c.coverage_ratio < 0.8) {
    warn.classList.remove("hidden");
    warn.innerHTML = `<strong>OBSERVATION ONLY (&lt; 80% coverage):</strong> Coverage is ${covPct}%. Section 10 blocks issuing an actionable staffing recommendation below 80% coverage.`;
  } else {
    warn.classList.add("hidden");
  }

  // Render SVG Comparison Chart showing Baseline vs Proposed Range Band [low, high]
  const maxVal = Math.max(60, c.baseline_wait_p90_s, c.proposed_wait_p90_range_s[1]) * 1.15;
  const W = 480, H = 160, x0 = 135, barMax = 290;
  const scale = (v) => Math.max(4, (v / maxVal) * barMax);

  const p50Lo = scale(c.proposed_wait_p50_range_s[0]);
  const p50Hi = scale(c.proposed_wait_p50_range_s[1]);
  const p90Lo = scale(c.proposed_wait_p90_range_s[0]);
  const p90Hi = scale(c.proposed_wait_p90_range_s[1]);

  document.getElementById("compSvgWrap").innerHTML = `
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Wait time range comparison">
      <text x="0" y="30" fill="#434852" font-size="11" font-weight="600">Baseline p50</text>
      <rect x="${x0}" y="18" width="${scale(c.baseline_wait_p50_s)}" height="16" fill="#6c727e" rx="3" />
      <text x="${x0 + scale(c.baseline_wait_p50_s) + 6}" y="30" fill="#17191e" font-family="IBM Plex Mono" font-size="11">${c.baseline_wait_p50_s}s</text>

      <text x="0" y="64" fill="#0d4f5c" font-size="11" font-weight="600">Proposed p50 Range</text>
      <rect x="${x0 + p50Lo}" y="52" width="${Math.max(8, p50Hi - p50Lo)}" height="16" fill="#0d4f5c" rx="3" />
      <line x1="${x0}" y1="60" x2="${x0 + p50Lo}" y2="60" stroke="#0d4f5c" stroke-dasharray="3 2" />
      <text x="${x0 + p50Hi + 6}" y="64" fill="#0d4f5c" font-family="IBM Plex Mono" font-size="11" font-weight="600">${c.proposed_wait_p50_range_s[0]}–${c.proposed_wait_p50_range_s[1]}s</text>

      <text x="0" y="106" fill="#434852" font-size="11" font-weight="600">Baseline p90</text>
      <rect x="${x0}" y="94" width="${scale(c.baseline_wait_p90_s)}" height="16" fill="#a65208" opacity="0.65" rx="3" />
      <text x="${x0 + scale(c.baseline_wait_p90_s) + 6}" y="106" fill="#17191e" font-family="IBM Plex Mono" font-size="11">${c.baseline_wait_p90_s}s</text>

      <text x="0" y="140" fill="#19644c" font-size="11" font-weight="600">Proposed p90 Range</text>
      <rect x="${x0 + p90Lo}" y="128" width="${Math.max(8, p90Hi - p90Lo)}" height="16" fill="#19644c" rx="3" />
      <line x1="${x0}" y1="136" x2="${x0 + p90Lo}" y2="136" stroke="#19644c" stroke-dasharray="3 2" />
      <text x="${x0 + p90Hi + 6}" y="140" fill="#19644c" font-family="IBM Plex Mono" font-size="11" font-weight="600">${c.proposed_wait_p90_range_s[0]}–${c.proposed_wait_p90_range_s[1]}s</text>
    </svg>
  `;
  document.getElementById("compAssumptions").innerHTML = c.assumptions.map((a) => `<li>${a}</li>`).join("");
  document.getElementById("compCaveat").textContent = c.caveat;
}

// Section 10 Recommendation Evidence Gate interactive presets
document.querySelectorAll("[data-rec-preset]").forEach((btn) => {
  btn.addEventListener("click", async () => {
    const preset = btn.dataset.recPreset;
    const now = new Date();
    const start = new Date(now.getTime() - 14 * 86400 * 1000);
    const payload = {
      daypart: "lunch_peak",
      window_label: "13:00-15:00",
      recommendation_type: "open_or_close_counter",
      summary:
        preset === "causal"
          ? "Opening a third counter cuts waits by 40 percent."
          : "Days with a third counter open between 13:00 and 15:00 had a 25% to 45% shorter median wait.",
      data_window_start: start.toISOString(),
      data_window_end: now.toISOString(),
      coverage_ratio: 0.91,
      sample_size: { days: preset === "low_days" ? 6 : 14, customers: 420, transactions: 390 },
      method: "erlang_c_queueing_model",
      assumptions: ["Stationary arrivals within 13:00-15:00", "Equal service speed across counters"],
      expected_effect: { metric: "median_wait_reduction_pct", low: 25, high: 45, unit: "%" },
      what_would_change_it: "Higher basket complexity or card-terminal slowdown.",
      constraints_touched: ["+2 labour hours/day", "Break compliance preserved"],
      rollout_test_plan: "Staggered Mon/Wed/Fri rollout vs Tue/Thu matched control for 2 weeks.",
      proposed_staff_on_floor: preset === "unsafe" ? 1 : 3,
      proposed_open_counters: 3,
    };
    const res = await fetch("/api/v1/branches/br-pilot-01/recommendations/evaluate", {
      method: "POST",
      headers: { ...actorHeaders("branch_manager", "mgr-01"), "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const out = await res.json();
    const el = document.getElementById("recOutput");
    el.textContent = `HTTP ${res.status}\n` + JSON.stringify(out, null, 2);
  });
});

/* ============================================================
   3. SHIFT RECORD, SELF-VIEW & CORRECTIONS
   ============================================================ */
async function computeSampleShift() {
  const payload = {
    shift_id: "shift-2026-12-23-pm",
    shift_date: "2026-12-23",
    shift_start: "2026-12-23T12:00:00+02:00",
    shift_end: "2026-12-23T20:00:00+02:00",
    employee_names: { "emp-01": "Nadia H.", "emp-02": "Omar S.", "emp-03": "Salma K." },
    clock_events: [
      { branch_id: "br-pilot-01", employee_id: "emp-01", event_type: "clock_in", occurred_at: "2026-12-23T12:00:00+02:00" },
      { branch_id: "br-pilot-01", employee_id: "emp-01", event_type: "clock_out", occurred_at: "2026-12-23T20:00:00+02:00" },
      { branch_id: "br-pilot-01", employee_id: "emp-02", event_type: "clock_in", occurred_at: "2026-12-23T12:00:00+02:00" },
      { branch_id: "br-pilot-01", employee_id: "emp-02", event_type: "clock_out", occurred_at: "2026-12-23T20:00:00+02:00" },
    ],
    pos_transactions: [
      { transaction_id: "tx-1", branch_id: "br-pilot-01", till_id: "till-1", counter_id: "ctr-1", started_at: "2026-12-23T13:01:00+02:00", occurred_at: "2026-12-23T13:02:10+02:00", staff_id: "emp-01" },
      { transaction_id: "tx-2", branch_id: "br-pilot-01", till_id: "till-1", counter_id: "ctr-1", started_at: "2026-12-23T13:05:00+02:00", occurred_at: "2026-12-23T13:06:20+02:00", staff_id: "emp-01" },
      { transaction_id: "tx-3", branch_id: "br-pilot-01", till_id: "till-2", counter_id: "ctr-2", started_at: "2026-12-23T13:10:00+02:00", occurred_at: "2026-12-23T13:11:30+02:00", staff_id: "emp-02" },
      { transaction_id: "tx-4", branch_id: "br-pilot-01", till_id: "till-2", counter_id: "ctr-2", occurred_at: "2026-12-23T13:15:00+02:00", staff_id: "emp-03" },
      { transaction_id: "tx-5", branch_id: "br-pilot-01", till_id: "till-1", counter_id: "ctr-1", occurred_at: "2026-12-23T13:18:00+02:00", staff_id: null },
    ],
    peak_windows: [["2026-12-23T13:00:00+02:00", "2026-12-23T15:00:00+02:00"]],
    coverage_ratio: 0.94,
  };
  const res = await fetch("/api/v1/branches/br-pilot-01/attribution/compute", {
    method: "POST",
    headers: { ...actorHeaders("branch_manager", "mgr-01"), "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const s = await res.json();
  if (!res.ok) return alert(s.detail || "Shift computation error");
  lastShiftData = s;

  document.getElementById("shiftSummaryArea").innerHTML = `
    <div class="control-row" style="margin-bottom:0.8rem;">
      <span class="tag ok">Attributed: ${s.attributed_transactions}/${s.total_transactions}</span>
      <span class="tag warn">Explicitly Unattributed: ${s.unattributed_transactions}</span>
      <span class="tag ${s.conflicts.length ? "danger" : "ok"}">POS / Clock Conflicts: ${s.conflicts.length}</span>
      <span class="tag">Sorted Alphabetically · No Ranking</span>
    </div>
    <div class="table-wrap">
      <table>
        <thead><tr><th>Employee</th><th>Station</th><th>Services (Attribution Source)</th><th>Median Handling</th><th>Peak Mins</th><th>Shift Length</th><th>Conflicts</th></tr></thead>
        <tbody>
          ${s.contributions
            .map(
              (c) => `<tr>
                <td><strong>${c.employee_display_name}</strong> <span class="mono muted">(${c.employee_id})</span></td>
                <td class="mono">${c.station}</td>
                <td><strong class="mono">${c.services_handled.value}</strong> <span class="muted">(${c.services_handled.attribution_source})</span></td>
                <td class="mono">${c.median_handling_time_s ? c.median_handling_time_s.value + "s" : "—"}</td>
                <td class="mono">${c.peak_counter_minutes.value}m</td>
                <td><span class="mono">${c.shift_length_minutes.value}m</span> <span class="muted">(${c.shift_length_minutes.attribution_source})</span></td>
                <td>${c.conflict_count ? `<span class="tag danger">${c.conflict_count} conflict</span>` : `<span class="tag ok">0</span>`}</td>
              </tr>`
            )
            .join("")}
        </tbody>
      </table>
    </div>
    ${
      s.conflicts.length
        ? `<div class="notice-bar danger"><strong>Explicit Conflict (Never Silently Resolved):</strong> ${s.conflicts[0].description}</div>`
        : ""
    }
  `;
  loadEmployeeSelf("emp-01");
  loadCorrections();
}

document.getElementById("computeShiftBtn").addEventListener("click", computeSampleShift);

async function loadEmployeeSelf(targetId, overrideRole = null, overrideUser = null) {
  const res = await fetch(`/api/v1/employees/${encodeURIComponent(targetId)}/contributions`, {
    headers: actorHeaders(overrideRole, overrideUser),
  });
  const d = await res.json();
  const el = document.getElementById("empSelfResult");
  if (!res.ok) {
    el.innerHTML = `<div class="notice-bar danger"><strong>HTTP ${res.status} · RBAC Isolation Enforced:</strong> ${d.detail}</div>`;
    return;
  }
  el.innerHTML =
    `<p class="muted">${d.notice}</p>` +
    (d.contributions.length
      ? `<div class="table-wrap"><table><thead><tr><th>Shift</th><th>Station</th><th>Services</th><th>Shift Length</th><th>Source</th></tr></thead><tbody>${d.contributions
          .map(
            (c) =>
              `<tr><td class="mono">${c.shift_date}</td><td class="mono">${c.station}</td><td class="mono">${c.services_handled.value}</td><td class="mono">${c.shift_length_minutes.value}m</td><td>${c.services_handled.attribution_source}</td></tr>`
          )
          .join("")}</tbody></table></div>`
      : `<p class="muted">No records yet — click "Compute Sample Shift Record" above.</p>`);
}

document.getElementById("loadEmpSelfBtn").addEventListener("click", () => {
  loadEmployeeSelf(document.getElementById("empTargetInput").value);
});

document.getElementById("testCrossEmpBtn").addEventListener("click", () => {
  loadEmployeeSelf("emp-02", "employee", "emp-01");
});

document.getElementById("corrForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!lastShiftData) await computeSampleShift();
  const rec = (lastShiftData?.contributions || []).find((c) => c.employee_id === "emp-01");
  const res = await fetch("/api/v1/corrections", {
    method: "POST",
    headers: { ...actorHeaders("employee", "emp-01"), "Content-Type": "application/json" },
    body: JSON.stringify({
      branch_id: "br-pilot-01",
      shift_id: lastShiftData?.shift_id || "shift-2026-12-23-pm",
      record_id: rec?.record_id || "rec-demo",
      line_field: document.getElementById("corrField").value,
      reason_code: document.getElementById("corrReason").value,
      proposed_value: document.getElementById("corrProposed").value || "3",
      note: document.getElementById("corrNote").value || "Covered colleague till during peak rush.",
    }),
  });
  if (res.ok) {
    document.getElementById("corrNote").value = "";
    loadCorrections();
  } else {
    const err = await res.json();
    alert(err.detail || "Could not submit correction");
  }
});

async function loadCorrections() {
  const res = await fetch("/api/v1/corrections", { headers: actorHeaders("shift_lead", "lead-01") });
  const d = await res.json();
  const el = document.getElementById("corrQueueArea");
  if (!res.ok) {
    el.innerHTML = `<div class="notice-bar danger">${d.detail}</div>`;
    return;
  }
  if (!d.corrections.length) {
    el.innerHTML = `<p class="muted">No correction requests yet. Submit one on the left as <code>emp-01</code> to test the 48h shift-lead review flow.</p>`;
    return;
  }
  el.innerHTML = `<div class="table-wrap"><table>
    <thead><tr><th>Employee</th><th>Field / Reason</th><th>Status</th><th>Action</th></tr></thead>
    <tbody>
      ${d.corrections
        .map(
          (c) => `<tr>
            <td class="mono">${c.employee_id}</td>
            <td><strong>${c.line_field}</strong><br/><span class="muted">${c.reason_code}${c.note ? " — " + c.note : ""}</span></td>
            <td><span class="tag ${c.status === "accepted" ? "ok" : c.status === "rejected" ? "danger" : "warn"}">${c.status}</span></td>
            <td>${
              c.status === "open"
                ? `<button class="btn btn-primary btn-sm" onclick="reviewCorr('${c.correction_id}','accepted','${c.proposed_value || "3"}')">Accept (Shift Lead)</button>`
                : `<span class="mono muted">${c.reviewed_by || "—"}</span>`
            }</td>
          </tr>`
        )
        .join("")}
    </tbody>
  </table></div>`;
}

window.reviewCorr = async function (id, decision, appliedVal) {
  const res = await fetch(`/api/v1/corrections/${id}/review`, {
    method: "POST",
    headers: { ...actorHeaders("shift_lead", "lead-01"), "Content-Type": "application/json" },
    body: JSON.stringify({
      decision,
      resolution_note: "Verified against shift roster log within 48h SLA.",
      previous_value: "2",
      applied_value: appliedVal,
    }),
  });
  if (res.ok) {
    loadCorrections();
    loadAudit();
  }
};

document.getElementById("refreshCorrBtn").addEventListener("click", loadCorrections);

/* ============================================================
   4. HARD LIMITS LAB, GATES, BENCH & AUDIT LOG
   ============================================================ */
document.querySelectorAll("[data-probe]").forEach((btn) => {
  btn.addEventListener("click", async () => {
    const probe = btn.dataset.probe;
    const res = await fetch(`/api/v1/policy/test-refusal?probe=${probe}`, {
      method: "POST",
      headers: actorHeaders(),
    });
    const d = await res.json();
    const box = document.getElementById("probeConsole");
    box.innerHTML = `<span class="refusal-line">HTTP ${res.status} REFUSED · HARD LIMIT ENFORCED</span>\n` + JSON.stringify(d, null, 2);
    loadAudit();
  });
});

document.getElementById("probeLiveCamBtn").addEventListener("click", async () => {
  const res = await fetch("/api/v1/branches/br-pilot-01/cameras/cam-entrance-01/activate-live", {
    method: "POST",
    headers: actorHeaders("branch_manager", "mgr-01"),
  });
  const d = await res.json();
  document.getElementById("probeConsole").innerHTML =
    `<span class="refusal-line">HTTP ${res.status} · PHASE 0 / SECTION 14 LIVE CAMERA BLOCK</span>\n` + JSON.stringify(d, null, 2);
  loadAudit();
});

async function loadGates() {
  const res = await fetch("/api/v1/branches/br-pilot-01/gates", { headers: actorHeaders("auditor", "aud-01") });
  const g = await res.json();
  if (!res.ok) return;
  document.getElementById("gatesArea").innerHTML = g.cameras
    .map(
      (cam) => `
      <div style="margin-bottom:0.85rem;">
        <div class="control-row" style="justify-content:space-between;margin-bottom:0.4rem;">
          <strong class="mono">${cam.camera_id}</strong>
          <span class="tag ${cam.allowed ? "ok" : "danger"}">${cam.allowed ? "LIVE AUTHORIZED" : `BLOCKED · ${cam.blockers.length} GATES UNSIGNED`}</span>
        </div>
        <ul class="assumptions-list">${cam.blockers.slice(0, 7).map((b) => `<li>${b}</li>`).join("")}</ul>
        ${cam.blockers.length > 7 ? `<p class="muted" style="margin:0.35rem 0 0;">+ ${cam.blockers.length - 7} additional camera/security gates pending sign-off.</p>` : ""}
      </div>`
    )
    .join("");
}

document.getElementById("reloadGatesBtn").addEventListener("click", loadGates);

document.getElementById("runBenchBtn").addEventListener("click", async () => {
  const area = document.getElementById("benchArea");
  area.innerHTML = `<p class="muted">Encoding 3 synthetic .mp4 clips, replaying through production pipeline, and running 5 failure drills…</p>`;
  const res = await fetch("/api/v1/bench/run-synthetic", { method: "POST", headers: actorHeaders("auditor", "aud-01") });
  const d = await res.json();
  if (!res.ok) return (area.innerHTML = `<div class="notice-bar danger">${d.detail}</div>`);

  area.innerHTML = `
    <div class="notice-bar"><strong>${d.bench.measurement_basis}:</strong> ${d.bench.disclaimer}</div>
    <div class="table-wrap">
      <table>
        <thead><tr><th>Section 13 Metric</th><th>Value</th><th>Target</th><th>n</th><th>Status</th></tr></thead>
        <tbody>
          ${d.bench.metrics
            .map(
              (m) => `<tr>
                <td class="mono">${m.name}</td>
                <td class="mono"><strong>${m.value}</strong></td>
                <td class="mono">${m.target_description}</td>
                <td class="mono">${m.sample_size}</td>
                <td><span class="tag ${m.passed ? "ok" : "danger"}">${m.passed ? "PASS" : "FAIL"}</span></td>
              </tr>`
            )
            .join("")}
        </tbody>
      </table>
    </div>
    <h4 style="margin:0.9rem 0 0.4rem;font-size:0.88rem;">Section 15 #6 Operational Failure Drills</h4>
    <div class="table-wrap">
      <table>
        <thead><tr><th>Drill</th><th>Data Gap</th><th>Status</th></tr></thead>
        <tbody>
          ${d.failure_drills
            .map(
              (dr) => `<tr>
                <td class="mono">${dr.drill_name}</td>
                <td class="mono">${dr.data_gap_emitted ? "EMITTED" : "N/A (Buffered)"}</td>
                <td><span class="tag ${dr.passed ? "ok" : "danger"}">${dr.passed ? "PASS" : "FAIL"}</span></td>
              </tr>`
            )
            .join("")}
        </tbody>
      </table>
    </div>
  `;
});

async function loadAudit() {
  const res = await fetch("/api/v1/audit", { headers: actorHeaders("auditor", "aud-01") });
  const d = await res.json();
  const el = document.getElementById("auditArea");
  if (!res.ok) return (el.innerHTML = `<div class="notice-bar danger">${d.detail}</div>`);
  if (!d.entries.length) {
    el.innerHTML = `<p class="muted">No audit entries yet.</p>`;
    return;
  }
  el.innerHTML = `<div class="table-wrap"><table>
    <thead><tr><th>Time (UTC)</th><th>Actor (Role)</th><th>Action</th><th>Target</th><th>Reason</th></tr></thead>
    <tbody>
      ${d.entries
        .slice(0, 12)
        .map(
          (e) => `<tr>
            <td class="mono">${e.occurred_at.slice(11, 19)}</td>
            <td class="mono">${e.actor_id} (${e.actor_role})</td>
            <td><span class="tag">${e.action}</span></td>
            <td class="mono">${e.target_id.slice(0, 18)}</td>
            <td>${e.reason}</td>
          </tr>`
        )
        .join("")}
    </tbody>
  </table></div>`;
}

document.getElementById("refreshAuditBtn").addEventListener("click", loadAudit);

// Boot live workbench immediately on load
async function initWorkbench() {
  try {
    const h = await (await fetch("/api/v1/health")).json();
    document.getElementById("hdrPipeline").textContent = `v${h.pipeline_version}`;
    document.getElementById("hdrCameras").textContent = `${h.live_cameras_active} (Gates Closed)`;
  } catch (_) {}
  syncSliderLabels();
  await runSyntheticClip("normal");
}

initWorkbench();
