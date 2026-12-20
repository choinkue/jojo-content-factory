/* ==========================================================================
   조조 컨텐츠 공장 (Jojo Content Factory) — app.js
   - factory_data.json 단일 데이터 소스 렌더러
   - 5D starfield canvas / 카드 틸트·시머 / 파이프라인 펼침 / 검색·필터
   - PWA 설치(홈 화면 추가) · Service Worker 등록
   ========================================================================== */
(function () {
  "use strict";

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  var state = { cat: "all", q: "", open: Object.create(null) };
  var DATA = null;
  var REDUCE = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var FINE = window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  var LINK_ICON = { live: "↗", github: "⌘", drive: "⬇", dashboard: "◈" };
  var LINK_CLASS = { live: "btn-live", dashboard: "btn-dashboard", drive: "btn-drive", github: "btn-ghost" };

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function fmtShort(iso) {
    // 2026-12-20T16:40:00+09:00 -> "12-20 16:40"
    var m = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/.exec(iso || "");
    if (!m) return iso || "—";
    return m[4] ? m[2] + "-" + m[3] + " " + m[4] + ":" + m[5] : m[2] + "-" + m[3];
  }
  function fmtDate(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || "");
    return m ? m[2] + "-" + m[3] : (iso || "—");
  }

  function catMeta(id) {
    for (var i = 0; i < DATA.categories.length; i++) if (DATA.categories[i].id === id) return DATA.categories[i];
    return { id: id, label: id, icon: "•" };
  }

  /* ------------------------- KPI ------------------------- */
  function renderKpi() {
    var ps = DATA.projects;
    var live = ps.filter(function (p) { return p.status === "live"; }).length;
    var auto = ps.filter(function (p) { return p.status === "auto"; }).length;
    var repo = ps.filter(function (p) { return p.status === "repo"; }).length;
    var full = fmtShort(DATA.meta.updatedAt);
    var parts = full.split(" ");
    var tiles = [
      { label: "총 가동 자산", short: "총 자산", value: ps.length, unit: "개", tone: "var(--mint)", count: true },
      { label: "🟢 라이브 웹앱", short: "🟢 라이브", value: live, unit: "개", tone: "#35d07f", count: true },
      { label: "⚙️ 자동화 파이프라인", short: "⚙️ 자동화", value: auto, unit: "개", tone: "var(--gold)", count: true },
      { label: "🕒 마지막 업데이트", short: "🕒 업데이트", date: parts[0] || full, time: parts[1] || "", tone: "var(--violet)" }
    ];
    var el = $("#kpi");
    el.innerHTML = tiles.map(function (t) {
      var valHtml = t.date
        ? '<span class="t-date">' + esc(t.date) + '</span> <span class="t-time">' + esc(t.time) + '</span>'
        : esc(t.value) + (t.unit ? '<span class="kpi-unit">' + esc(t.unit) + '</span>' : '');
      return '<div class="kpi-tile" style="--tile:' + t.tone + '">' +
        '<p class="kpi-label"><span class="lbl-long">' + esc(t.label) + '</span><span class="lbl-short">' + esc(t.short || t.label) + '</span></p>' +
        '<p class="kpi-value' + (t.date ? " is-time" : "") + '"' + (t.count ? ' data-count="' + t.value + '"' : '') + '>' +
        valHtml + '</p>' +
        '</div>';
    }).join("");
    if (tiles[0].count) { /* fill note: repo count lives in result note */ }
    // count-up
    if (!REDUCE) {
      $$(".kpi-value[data-count]", el).forEach(function (node) {
        var target = parseInt(node.getAttribute("data-count"), 10) || 0;
        var unit = $(".kpi-unit", node) ? node.innerHTML.replace(/^.*?(<span class="kpi-unit">.*<\/span>)$/, "$1") : "";
        var start = null, dur = 900;
        node.textContent = "0";
        if (unit) node.insertAdjacentHTML("beforeend", unit);
        function tick(ts) {
          if (!start) start = ts;
          var p = Math.min(1, (ts - start) / dur);
          var e = 1 - Math.pow(1 - p, 3);
          node.innerHTML = Math.round(target * e) + (unit || "");
          if (p < 1) requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
      });
    }
    // header + footer meta
    var chip = $("#updated-chip");
    if (chip) chip.textContent = "🕒 " + fmtShort(DATA.meta.updatedAt);
    var fd = $("#foot-date"); if (fd) fd.textContent = DATA.meta.dataAsOf || "";
  }

  /* ------------------------- TABS ------------------------- */
  function renderTabs() {
    var tabs = $("#tabs");
    tabs.innerHTML = DATA.categories.map(function (c) {
      var n = c.id === "all" ? DATA.projects.length : DATA.projects.filter(function (p) { return p.category === c.id; }).length;
      return '<button class="tab-btn" role="tab" type="button" data-cat="' + esc(c.id) + '" aria-selected="' + (state.cat === c.id) + '">' +
        '<span aria-hidden="true">' + esc(c.icon) + '</span>' + esc(c.label) +
        '<span class="tab-count">' + n + '</span></button>';
    }).join("");
    tabs.addEventListener("click", function (e) {
      var b = e.target.closest(".tab-btn");
      if (!b) return;
      state.cat = b.getAttribute("data-cat");
      $$(".tab-btn", tabs).forEach(function (x) { x.setAttribute("aria-selected", x === b ? "true" : "false"); });
      renderGrid();
      if (FINE) b.blur();
    });
  }
  function setCat(cat) {
    state.cat = cat;
    $$(".tab-btn").forEach(function (b) { b.setAttribute("aria-selected", b.getAttribute("data-cat") === cat ? "true" : "false"); });
    renderGrid();
  }

  /* ------------------------- FILTER ------------------------- */
  function matches(p, q) {
    if (!q) return true;
    var hay = [
      p.name, p.summary, (p.tags || []).join(" "), catMeta(p.category).label,
      (DATA.statuses[p.status] || {}).label || "", (p.howTo || []).join(" "),
      (p.pipeline || []).map(function (s) { return s.label + " " + s.title + " " + s.desc; }).join(" "),
      (p.links || []).map(function (l) { return l.label; }).join(" ")
    ].join(" ").toLowerCase();
    return q.toLowerCase().split(/\s+/).every(function (w) { return !w || hay.indexOf(w) !== -1; });
  }
  function filtered() {
    return DATA.projects.filter(function (p) {
      return (state.cat === "all" || p.category === state.cat) && matches(p, state.q.trim());
    });
  }

  /* ------------------------- CARD ------------------------- */
  function linkBtn(l, small) {
    var cls = LINK_CLASS[l.kind] || "btn-ghost";
    var ico = LINK_ICON[l.kind] || "↗";
    var ext = l.kind === "github" ? " GitHub" : "";
    return '<a class="btn ' + cls + '" href="' + esc(l.url) + '" target="_blank" rel="noopener" data-link="' + esc(l.kind) + '">' +
      '<span aria-hidden="true">' + ico + '</span>' + esc(l.label) + '</a>';
  }

  function cardHtml(p, idx) {
    var st = DATA.statuses[p.status] || { emoji: "•", label: p.status, tone: "repo" };
    var cat = catMeta(p.category);
    var links = p.links || [];
    var primary = links[0];
    var github = links.filter(function (l) { return l.kind === "github"; })[0];
    var face = [];
    if (primary) face.push(primary);
    if (github && github !== primary) face.push(github);
    var isOpen = !!state.open[p.id];

    var pipeline = (p.pipeline || []).map(function (s, i, arr) {
      return '<div class="pipe-step" style="--s:' + i + '">' +
        '<span class="pipe-badge">' + esc(s.label) + '</span>' +
        '<strong>' + esc(s.title) + '</strong><p>' + esc(s.desc) + '</p></div>' +
        (i < arr.length - 1 ? '<span class="pipe-arrow" aria-hidden="true">→</span>' : "");
    }).join("");

    var howto = (p.howTo || []).map(function (h) { return '<li>' + esc(h) + '</li>'; }).join("");
    var allLinks = links.map(function (l) { return linkBtn(l); }).join("");

    return '<article class="card' + (isOpen ? " is-open" : "") + '" id="card-' + esc(p.id) + '" data-id="' + esc(p.id) + '" data-status="' + esc(p.status) + '" data-cat="' + esc(p.category) + '" style="--i:' + idx + '">' +
      '<div class="card-shine" aria-hidden="true"></div>' +
      '<button class="card-head" type="button" aria-expanded="' + isOpen + '" aria-controls="detail-' + esc(p.id) + '" data-action="toggle">' +
        '<div class="card-top">' +
          '<span class="card-emoji" aria-hidden="true">' + esc(p.emoji || cat.icon) + '</span>' +
          '<span class="status-pill tone-' + esc(st.tone) + '">' + esc(st.emoji + " " + st.label) + '</span>' +
          '<span class="card-upd" title="마지막 업데이트 ' + esc(p.updated || "") + '">' + esc(fmtDate(p.updated)) + '</span>' +
        '</div>' +
        '<h3 class="card-name">' + esc(p.name) + '</h3>' +
        '<p class="card-summary">' + esc(p.summary) + '</p>' +
        '<div class="card-tags">' + (p.tags || []).map(function (t) { return '<span class="tag">#' + esc(t) + '</span>'; }).join("") + '</div>' +
      '</button>' +
      '<div class="card-cta">' +
        face.map(function (l) { return linkBtn(l); }).join("") +
        '<button class="expand-btn" type="button" aria-expanded="' + isOpen + '" aria-controls="detail-' + esc(p.id) + '" data-action="toggle"><span class="lbl">' + (isOpen ? "접기" : "파이프라인") + '</span><span class="arrow" aria-hidden="true">▾</span></button>' +
      '</div>' +
      '<div class="detail-wrap" id="detail-' + esc(p.id) + '">' +
        '<div class="detail-clip"><div class="detail-inner">' +
          '<div class="detail-block pipe-block">' +
            '<p class="detail-label">AUTOMATION PIPELINE · 자동화 흐름</p>' +
            '<div class="pipeline">' + pipeline + '</div>' +
          '</div>' +
          '<div class="detail-block">' +
            '<p class="detail-label">실행·관리 방법</p>' +
            '<ol class="howto">' + howto + '</ol>' +
          '</div>' +
          '<div class="detail-block">' +
            '<p class="detail-label">연결 링크</p>' +
            '<div class="detail-links">' + allLinks + '</div>' +
          '</div>' +
        '</div></div>' +
      '</div>' +
    '</article>';
  }

  function renderGrid() {
    var list = filtered();
    var grid = $("#grid");
    grid.innerHTML = list.map(cardHtml).join("");
    var empty = $("#empty");
    if (empty) empty.hidden = list.length !== 0;

    var q = state.q.trim();
    var note = $("#result-note");
    var catLabel = state.cat === "all" ? "전체" : catMeta(state.cat).label;
    if (note) {
      if (q) {
        note.innerHTML = '<strong>' + esc(q) + '</strong> 검색 결과 <strong>' + list.length + '</strong>개 · ' + esc(catLabel);
      } else {
        var liveN = list.filter(function (p) { return p.status === "live"; }).length;
        var autoN = list.filter(function (p) { return p.status === "auto"; }).length;
        var repoN = list.filter(function (p) { return p.status === "repo"; }).length;
        note.innerHTML = esc(catLabel) + ' <strong>' + list.length + '</strong>개 자산 · 🟢 라이브 ' + liveN + ' · ⚙️ 자동화 ' + autoN + ' · 📦 저장소 ' + repoN;
      }
    }
    var opened = list.filter(function (p) { return state.open[p.id]; }).length;
    var ca = $("#collapse-all");
    if (ca) ca.hidden = opened === 0;

    $$(".card", grid).forEach(function (card) { bindCard(card); });
  }

  function toggleCard(card, forceOpen) {
    var id = card.getAttribute("data-id");
    var open = typeof forceOpen === "boolean" ? forceOpen : !state.open[id];
    if (open) state.open[id] = true; else delete state.open[id];
    card.classList.toggle("is-open", open);
    card.style.setProperty("--rx", "0deg");
    card.style.setProperty("--ry", "0deg");
    $$('[aria-expanded]', card).forEach(function (b) { b.setAttribute("aria-expanded", String(open)); });
    var lbl = $(".expand-btn .lbl", card);
    if (lbl) lbl.textContent = open ? "접기" : "파이프라인";
    var ca = $("#collapse-all");
    if (ca) {
      var any = Object.keys(state.open).length > 0;
      ca.hidden = !any;
    }
    if (open && window.innerWidth <= 640) {
      setTimeout(function () { card.scrollIntoView({ behavior: REDUCE ? "auto" : "smooth", block: "start" }); }, 120);
    }
    try {
      var url = location.pathname + location.search + (open ? "#p=" + encodeURIComponent(id) : "");
      history.replaceState(null, "", url);
    } catch (e) { /* noop */ }
  }

  function bindCard(card) {
    card.addEventListener("click", function (e) {
      if (e.target.closest("a")) return; // links navigate
      var t = e.target.closest('[data-action="toggle"]');
      if (t) { toggleCard(card); }
    });

    if (!FINE) {
      // touch: shimmer follows tap point
      card.addEventListener("pointerdown", function (e) {
        if (card.classList.contains("is-open")) return;
        var r = card.getBoundingClientRect();
        card.style.setProperty("--mx", ((e.clientX - r.left) / r.width * 100).toFixed(1) + "%");
        card.style.setProperty("--my", ((e.clientY - r.top) / r.height * 100).toFixed(1) + "%");
        card.classList.add("is-tilting");
      });
      ["pointerup", "pointercancel", "pointerleave"].forEach(function (ev) {
        card.addEventListener(ev, function () {
          setTimeout(function () { card.classList.remove("is-tilting"); }, 260);
        });
      });
      return;
    }

    // desktop: 3D tilt + shine
    var raf = 0, tx = 0, ty = 0;
    card.addEventListener("pointermove", function (e) {
      if (card.classList.contains("is-open")) return;
      var r = card.getBoundingClientRect();
      var px = (e.clientX - r.left) / r.width;
      var py = (e.clientY - r.top) / r.height;
      tx = (py - 0.5) * -7; // rotateX
      ty = (px - 0.5) * 9;  // rotateY
      card.style.setProperty("--mx", (px * 100).toFixed(1) + "%");
      card.style.setProperty("--my", (py * 100).toFixed(1) + "%");
      if (!raf) {
        raf = requestAnimationFrame(function () {
          raf = 0;
          card.classList.add("is-tilting");
          card.style.setProperty("--rx", tx.toFixed(2) + "deg");
          card.style.setProperty("--ry", ty.toFixed(2) + "deg");
        });
      }
    });
    card.addEventListener("pointerleave", function () {
      card.classList.remove("is-tilting");
      card.style.setProperty("--rx", "0deg");
      card.style.setProperty("--ry", "0deg");
    });
  }

  /* ------------------------- 5D STARFIELD CANVAS ------------------------- */
  function initSpace() {
    var canvas = $("#space");
    if (!canvas) return;
    var ctx = canvas.getContext("2d");
    if (!ctx) return;
    var W = 0, H = 0, DPR = 1, stars = [], orbs = [], t = 0;
    var ptr = { x: 0, y: 0, tx: 0, ty: 0 };
    var colors = ["#e9efff", "#2ee6c5", "#8a8cff", "#ffb84d", "#2b9bff"];
    var running = true, rafId = 0;

    function build() {
      var n = W < 640 ? 70 : W < 1024 ? 110 : 150;
      if (REDUCE) n = 40;
      stars = [];
      for (var i = 0; i < n; i++) {
        var z = Math.pow(Math.random(), 1.4) * 0.92 + 0.08; // 0.08 near .. 1 far
        stars.push({
          x: (Math.random() * 2 - 1),
          y: (Math.random() * 2 - 1),
          z: z,
          r: (1 - z) * 1.9 + 0.35,
          a: (1 - z) * 0.75 + 0.12,
          c: colors[(Math.random() * colors.length) | 0],
          ph: Math.random() * Math.PI * 2,
          sp: 0.4 + Math.random() * 1.2
        });
      }
      orbs = [];
      var oc = ["46,230,197", "255,184,77", "138,140,255", "43,155,255"];
      for (var j = 0; j < 7; j++) {
        orbs.push({
          x: Math.random(), y: Math.random(),
          vx: (Math.random() - 0.5) * 0.00022, vy: -(0.00012 + Math.random() * 0.00022),
          size: 60 + Math.random() * 110,
          c: oc[j % oc.length],
          a: 0.05 + Math.random() * 0.07
        });
      }
    }

    function resize() {
      DPR = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth; H = window.innerHeight;
      canvas.width = Math.floor(W * DPR);
      canvas.height = Math.floor(H * DPR);
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      build();
      if (REDUCE) draw(0);
    }

    function draw(dt) {
      ctx.clearRect(0, 0, W, H);
      var cx = W / 2, cy = Math.min(H * 0.42, 520);
      ptr.x += (ptr.tx - ptr.x) * 0.06;
      ptr.y += (ptr.ty - ptr.y) * 0.06;
      var rot = t * 0.00006;
      var cos = Math.cos(rot), sin = Math.sin(rot);

      // soft energy orbs drifting
      for (var o = 0; o < orbs.length; o++) {
        var ob = orbs[o];
        if (dt) {
          ob.x += ob.vx * dt; ob.y += ob.vy * dt;
          if (ob.y < -0.15) { ob.y = 1.15; ob.x = Math.random(); }
          if (ob.x < -0.15) ob.x = 1.15; else if (ob.x > 1.15) ob.x = -0.15;
        }
        var ox = ob.x * W + ptr.x * 18, oy = ob.y * H + ptr.y * 14;
        var og = ctx.createRadialGradient(ox, oy, 0, ox, oy, ob.size);
        og.addColorStop(0, "rgba(" + ob.c + "," + ob.a + ")");
        og.addColorStop(1, "rgba(" + ob.c + ",0)");
        ctx.fillStyle = og;
        ctx.beginPath(); ctx.arc(ox, oy, ob.size, 0, Math.PI * 2); ctx.fill();
      }

      // 3D star sphere
      for (var i = 0; i < stars.length; i++) {
        var s = stars[i];
        var rx = s.x * cos - s.y * sin;
        var ry = s.x * sin + s.y * cos;
        var k = 0.62 / s.z;
        var px = cx + rx * W * 0.5 * k + ptr.x * (1.15 - s.z) * 30;
        var py = cy + ry * H * 0.5 * k + ptr.y * (1.15 - s.z) * 24;
        if (px < -20 || px > W + 20 || py < -20 || py > H + 20) continue;
        var tw = 0.72 + 0.28 * Math.sin(t * 0.001 * s.sp + s.ph);
        ctx.globalAlpha = Math.max(0, Math.min(1, s.a * tw));
        ctx.fillStyle = s.c;
        ctx.beginPath();
        ctx.arc(px, py, s.r, 0, Math.PI * 2);
        ctx.fill();
        if (s.r > 1.35) {
          ctx.globalAlpha *= 0.35;
          ctx.beginPath(); ctx.arc(px, py, s.r * 2.6, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    }

    var last = 0;
    function loop(ts) {
      if (!running) return;
      var dt = last ? Math.min(50, ts - last) : 16;
      last = ts; t += dt;
      draw(dt);
      rafId = requestAnimationFrame(loop);
    }

    window.addEventListener("resize", function () {
      clearTimeout(resize._t);
      resize._t = setTimeout(resize, 120);
    });
    window.addEventListener("pointermove", function (e) {
      ptr.tx = (e.clientX / window.innerWidth - 0.5) * 2;
      ptr.ty = (e.clientY / window.innerHeight - 0.5) * 2;
    }, { passive: true });
    window.addEventListener("deviceorientation", function (e) {
      if (e.gamma == null) return;
      ptr.tx = Math.max(-1, Math.min(1, e.gamma / 30));
      ptr.ty = Math.max(-1, Math.min(1, (e.beta - 45) / 40));
    }, true);
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) { running = false; cancelAnimationFrame(rafId); }
      else if (!REDUCE && !running) { running = true; last = 0; rafId = requestAnimationFrame(loop); }
    });

    resize();
    if (!REDUCE) rafId = requestAnimationFrame(loop);
  }

  /* ------------------------- PWA ------------------------- */
  function isStandalone() {
    return (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) ||
      window.navigator.standalone === true;
  }
  function isIOS() {
    return /iphone|ipad|ipod/i.test(navigator.userAgent) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  }
  function initPWA() {
    if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
      window.addEventListener("load", function () {
        navigator.serviceWorker.register("sw.js").catch(function () { /* offline shell is optional */ });
      });
    }
    var btn = $("#install-btn");
    var tip = $("#tip-backdrop");
    if (!btn) return;
    function openTip() { if (tip) tip.hidden = false; }
    function closeTip() { if (tip) tip.hidden = true; }
    var deferred = null;

    window.addEventListener("beforeinstallprompt", function (e) {
      e.preventDefault();
      deferred = e;
      if (!isStandalone()) btn.hidden = false;
    });
    window.addEventListener("appinstalled", function () { btn.hidden = true; });

    if (isIOS() && !isStandalone()) {
      btn.hidden = false;
    }
    btn.addEventListener("click", function () {
      if (deferred) {
        deferred.prompt();
        deferred.userChoice && deferred.userChoice.finally(function () { deferred = null; btn.hidden = true; });
      } else {
        openTip();
      }
    });
    if (tip) {
      tip.addEventListener("click", function (e) { if (e.target === tip) closeTip(); });
      var c = $("#tip-close"); if (c) c.addEventListener("click", closeTip);
      var ok = $("#tip-ok"); if (ok) ok.addEventListener("click", closeTip);
      document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeTip(); });
    }
  }

  /* ------------------------- BOOT ------------------------- */
  function boot(data) {
    DATA = data;
    renderKpi();
    renderTabs();
    renderGrid();

    var repo = DATA.meta.repo;
    var rl = $("#repo-link"), fr = $("#foot-repo");
    if (rl) { rl.href = repo; rl.textContent = "GitHub ↗"; }
    if (fr) fr.href = repo;

    var input = $("#search");
    var clear = $("#search-clear");
    function onSearch() {
      state.q = input.value;
      if (clear) clear.hidden = !input.value;
      renderGrid();
    }
    input.addEventListener("input", onSearch);
    if (clear) clear.addEventListener("click", function () { input.value = ""; onSearch(); input.focus(); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "/" && document.activeElement !== input && !/input|textarea/i.test((document.activeElement || {}).tagName || "")) {
        e.preventDefault(); input.focus();
      }
    });

    var ca = $("#collapse-all");
    if (ca) ca.addEventListener("click", function () {
      state.open = Object.create(null);
      try { history.replaceState(null, "", location.pathname + location.search); } catch (e) { /* noop */ }
      renderGrid();
    });

    // hero quick category jumps
    $$("[data-jump]").forEach(function (a) {
      a.addEventListener("click", function (e) {
        e.preventDefault();
        var c = a.getAttribute("data-jump");
        setCat(c);
        var grid = $("#grid");
        if (grid) grid.scrollIntoView({ behavior: REDUCE ? "auto" : "smooth", block: "start" });
      });
    });

    // deep link #p=<id>
    function openFromHash() {
      var m = /[#&]p=([^&]+)/.exec(location.hash || "");
      if (!m) return;
      var id = decodeURIComponent(m[1]);
      var card = document.getElementById("card-" + id);
      if (!card) return;
      // make sure visible
      if (state.cat !== "all" && card.getAttribute("data-cat") !== state.cat) setCat("all");
      state.open[id] = true;
      card.classList.add("is-open");
      $$('[aria-expanded]', card).forEach(function (b) { b.setAttribute("aria-expanded", "true"); });
      var lbl = $(".expand-btn .lbl", card); if (lbl) lbl.textContent = "접기";
      setTimeout(function () { card.scrollIntoView({ behavior: "auto", block: "start" }); }, 60);
    }
    openFromHash();
    window.addEventListener("hashchange", openFromHash);

    initPWA();
  }

  initSpace();
  fetch("factory_data.json", { cache: "no-cache" })
    .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
    .then(boot)
    .catch(function (err) {
      var grid = $("#grid");
      if (grid) grid.innerHTML = '<div class="empty glass" style="grid-column:1/-1;padding:26px;border-radius:20px;color:#ff9db0">데이터(factory_data.json)를 불러오지 못했습니다: ' + esc(err.message) + '</div>';
    });
})();
