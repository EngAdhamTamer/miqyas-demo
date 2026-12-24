/* Static replay layer for the Miqyas workbench demo.
 *
 * Every /api/v1 response served below is a JSON file captured from the real
 * FastAPI app during one recorded run (fixtures/manifest.json lists each call
 * with its method, role, status and size). Nothing is generated in the browser
 * and nothing is sent anywhere: there is no backend behind this page.
 */
(function () {
  const nativeFetch = window.fetch.bind(window);
  const fixtureCache = new Map();

  function loadFixture(name) {
    if (!fixtureCache.has(name)) {
      fixtureCache.set(
        name,
        nativeFetch("fixtures/" + name + ".json", { cache: "no-store" }).then(function (r) {
          if (!r.ok) throw new Error("Missing recorded fixture: " + name);
          return r.json();
        })
      );
    }
    return fixtureCache.get(name);
  }

  function reply(status, body) {
    return {
      ok: status >= 200 && status < 300,
      status: status,
      statusText: "",
      headers: { get: function () { return null; } },
      json: function () { return Promise.resolve(body); },
      text: function () { return Promise.resolve(JSON.stringify(body)); },
    };
  }

  function headerValue(init, key) {
    const h = (init && init.headers) || {};
    if (typeof h.get === "function") return h.get(key);
    return h[key];
  }

  // The recorded run started with an empty correction queue, an employee filed one,
  // and a shift lead accepted it. The queue below replays that same order locally.
  const correctionQueue = [];

  window.fetch = function (input, init) {
    const rawUrl = typeof input === "string" ? input : (input && input.url) || "";
    const url = new URL(rawUrl, window.location.href);
    const apiIdx = url.pathname.indexOf("/api/v1/");
    if (apiIdx === -1) return nativeFetch(input, init);

    const path = url.pathname.slice(apiIdx);
    const method = ((init && init.method) || (input && input.method) || "GET").toUpperCase();
    let body = null;
    if (init && typeof init.body === "string") {
      try { body = JSON.parse(init.body); } catch (_) {}
    }

    if (path === "/api/v1/health") return loadFixture("health").then(function (b) { return reply(200, b); });

    if (path === "/api/v1/offline/analyze-synthetic-sample") {
      const scenario = url.searchParams.get("scenario") || "normal";
      return loadFixture("synth-" + scenario).then(function (b) { return reply(200, b); });
    }

    if (path === "/api/v1/offline/analyze") {
      return Promise.resolve(
        reply(501, {
          detail:
            "Clip upload runs the OpenCV pipeline on a server, so it is disabled in this recorded build. Use \"Run Pipeline\" to replay the recorded synthetic-rig analyses.",
        })
      );
    }

    if (/\/counter-comparison$/.test(path)) {
      const basis = body && body.method === "simulation" ? "simulation" : "erlang_c";
      return loadFixture("comparison-" + basis).then(function (b) { return reply(200, b); });
    }

    if (/\/recommendations\/evaluate$/.test(path)) {
      let preset = "valid";
      if (body) {
        if (body.proposed_staff_on_floor === 1) preset = "unsafe";
        else if (body.sample_size && body.sample_size.days === 6) preset = "low_days";
        else if (typeof body.summary === "string" && body.summary.indexOf("cuts waits") !== -1) preset = "causal";
      }
      return loadFixture("recommendation-" + preset).then(function (b) {
        return reply(preset === "causal" ? 422 : 200, b);
      });
    }

    if (/\/attribution\/compute$/.test(path)) {
      return loadFixture("shift-attribution").then(function (b) { return reply(200, b); });
    }

    const selfMatch = path.match(/^\/api\/v1\/employees\/([^/]+)\/contributions$/);
    if (selfMatch) {
      const role = headerValue(init, "X-Miqyas-Role") || "branch_manager";
      const target = decodeURIComponent(selfMatch[1]);
      if (role === "employee" && target !== "emp-01") {
        return loadFixture("self-view-emp02-cross").then(function (b) { return reply(403, b); });
      }
      return loadFixture("self-view-emp01-manager").then(function (b) { return reply(200, b); });
    }

    if (path === "/api/v1/corrections" && method === "GET") {
      return Promise.resolve(reply(200, { corrections: correctionQueue.slice() }));
    }
    if (path === "/api/v1/corrections" && method === "POST") {
      return loadFixture("correction-created").then(function (b) {
        const created = JSON.parse(JSON.stringify(b));
        correctionQueue.push(created);
        return reply(201, created);
      });
    }
    const reviewMatch = path.match(/^\/api\/v1\/corrections\/([^/]+)\/review$/);
    if (reviewMatch) {
      return loadFixture("correction-reviewed").then(function (b) {
        const idx = correctionQueue.findIndex(function (c) { return c.correction_id === b.correction_id; });
        if (idx >= 0) correctionQueue[idx] = JSON.parse(JSON.stringify(b));
        return reply(200, b);
      });
    }

    if (path === "/api/v1/policy/test-refusal") {
      const probe = url.searchParams.get("probe");
      return loadFixture("probe-" + probe).then(function (b) { return reply(403, b); });
    }

    if (/\/cameras\/[^/]+\/activate-live$/.test(path)) {
      return loadFixture("activate-live").then(function (b) { return reply(403, b); });
    }
    if (/\/gates$/.test(path)) return loadFixture("gates").then(function (b) { return reply(200, b); });
    if (path === "/api/v1/bench/run-synthetic") return loadFixture("bench").then(function (b) { return reply(200, b); });
    if (path === "/api/v1/audit") return loadFixture("audit").then(function (b) { return reply(200, b); });

    return Promise.resolve(reply(501, { detail: "Not part of the recorded run: " + method + " " + path }));
  };

  /* ---- Static-build adjustments -------------------------------------- */

  const NOTES = {
    en: {
      replayBannerTitle: "Recorded run · 24 December 2026 · synthetic test rig",
      replayBannerBody:
        "Every number, chart and refusal on this page is output the Miqyas Python pipeline produced in a single recorded run against its own synthetic video rig. There is no live camera, no branch data and no server behind this page: the buttons replay the responses captured during that run.",
      uploadNote:
        'Clip upload is disabled here: it needs the Python backend. "Run Pipeline" replays the recorded synthetic-rig analyses (normal flow, peak density, and black/frozen-frame faults).',
      compFrozenNote:
        "Recorded build: the rate sliders and counter counts are fixed at the run's inputs (54 arrivals/hr, 30 services/hr per counter, 88% coverage, 2 → 3 counters). Both model bases were recorded separately and still switch.",
    },
    ar: {
      replayBannerTitle: "تشغيل مسجَّل · ٢٤ ديسمبر ٢٠٢٦ · منصة الاختبار الاصطناعية",
      replayBannerBody:
        "كل رقم ورسم ورفض معروض في هذه الصفحة هو ناتج خط معالجة Miqyas في تشغيل واحد مسجَّل على منصة الفيديو الاصطناعية الخاصة به. لا توجد كاميرا حية ولا بيانات فرع ولا خادم خلف هذه الصفحة: الأزرار تعيد عرض الاستجابات التي جُمعت في ذلك التشغيل.",
      uploadNote:
        "تحميل مقطع الفيديو معطّل هنا لأنه يحتاج خادم Python. زر «تشغيل الخط التحليلي» يعيد عرض تحليلات المنصة الاصطناعية المسجلة (التدفق العادي، الذروة، وأعطال الإطار الأسود أو المتجمد).",
      compFrozenNote:
        "نسخة مسجّلة: شرائح المعدلات وعدد الكاونترات مثبتة على مدخلات التشغيل (٥٤ وصول/ساعة، ٣٠ خدمة/ساعة لكل كاونتر، تغطية ٨٨٪، ٢ ← ٣ كاونترات). أساسا النموذج مسجّلان بشكل مستقل ولا يزال التبديل بينهما يعمل.",
    },
  };

  function applyNotes() {
    const lang = document.documentElement.lang === "ar" ? "ar" : "en";
    const dict = NOTES[lang];
    Object.keys(dict).forEach(function (id) {
      const el = document.getElementById(id);
      if (el) el.textContent = dict[id];
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    applyNotes();

    const langToggle = document.getElementById("langToggle");
    if (langToggle) langToggle.addEventListener("click", function () { setTimeout(applyNotes, 0); });

    // Inputs that fed the Python computation are frozen at the recorded run's values.
    ["slArr", "slSvc", "slCov", "compBase", "compProp"].forEach(function (id) {
      const el = document.getElementById(id);
      if (el) {
        el.disabled = true;
        el.title = "Fixed at the recorded run's input value";
      }
    });

    // Clip upload needs the backend; keep the control visible but inert and honest.
    const fileInput = document.getElementById("videoFileInput");
    if (fileInput) fileInput.disabled = true;
    const uploadForm = document.getElementById("uploadForm");
    if (uploadForm) {
      // Capture on document so this runs before the workbench's own submit handler.
      document.addEventListener(
        "submit",
        function (e) {
          if (e.target !== uploadForm) return;
          e.preventDefault();
          e.stopPropagation();
          const note = document.getElementById("uploadNote");
          if (note) {
            note.textContent =
              document.documentElement.lang === "ar"
                ? NOTES.ar.uploadNote
                : 'Clip upload is disabled in this recorded build: the OpenCV pipeline needs a server. Use "Run Pipeline" to replay the recorded analyses.';
          }
        },
        true
      );
    }
  });
})();
