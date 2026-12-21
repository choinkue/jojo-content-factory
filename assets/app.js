/* ==========================================================================
   조조 컨텐츠 공장 (Jojo Content Factory) — app.js  v2.0
   - factory_data.json 단일 데이터 소스 렌더러 (카테고리·팀 자동 분류)
   - 실시간 신호등 상태 배너 · 최근 반영 타임라인
   - 카드: 링크 복사(토스트) · 오프라인 QR 모달 · 📌 고정(localStorage)
   - 5D starfield canvas / 카드 틸트·시머 / 파이프라인 펼침 / 검색·필터
   - PWA 설치(홈 화면 추가) · Service Worker 등록
   ========================================================================== */
(function () {
  "use strict";

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  var state = { cat: "all", team: "all", q: "", open: Object.create(null), pinnedOnly: false };
  var DATA = null;
  var REDUCE = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var FINE = window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  var LINK_ICON = { live: "↗", github: "⌘", drive: "⬇", dashboard: "◈" };
  var LINK_CLASS = { live: "btn-live", dashboard: "btn-dashboard", drive: "btn-drive", github: "btn-ghost" };
  var STATE_GLYPH = { green: "🟢", yellow: "🟡", red: "🔴" };
  var STATE_LABEL = { green: "정상", yellow: "대기", red: "점검 필요" };
  var PIN_KEY = "jojo-factory-pins";

  var pins = loadPins();

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function fmtShort(iso) {
    // 2026-12-21T21:00:00+09:00 -> "12-21 21:00"
    var m = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/.exec(iso || "");
    if (!m) return iso || "—";
    return m[4] ? m[2] + "-" + m[3] + " " + m[4] + ":" + m[5] : m[2] + "-" + m[3];
  }
  function fmtDate(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || "");
    return m ? m[2] + "-" + m[3] : (iso || "—");
  }
  function catMeta(id) {
    var cs = (DATA && DATA.categories) || [];
    for (var i = 0; i < cs.length; i++) if (cs[i].id === id) return cs[i];
    return { id: id, label: id, icon: "•" };
  }
  function teamList() { return (DATA && DATA.teams) || []; }
  function effTeam(p) { return p.team || (teamList()[0] ? teamList()[0].id : "sorage"); }
  function teamMeta(id) {
    var ts = teamList();
    for (var i = 0; i < ts.length; i++) if (ts[i].id === id) return ts[i];
    return { id: id, label: id, emoji: "•", desc: "" };
  }

  /* ------------------------- PINS (localStorage) ------------------------- */
  function loadPins() {
    try {
      var a = JSON.parse(localStorage.getItem(PIN_KEY) || "[]");
      return Array.isArray(a) ? a.filter(function (x) { return typeof x === "string"; }) : [];
    } catch (e) { return []; }
  }
  function isPinned(id) { return pins.indexOf(id) !== -1; }
  function savePins() { try { localStorage.setItem(PIN_KEY, JSON.stringify(pins)); } catch (e) { /* private mode */ } }

  /* ------------------------- TOAST ------------------------- */
  var toastTimer = 0;
  function showToast(msg, ok) {
    var t = $("#toast");
    if (!t) return;
    t.textContent = msg;
    t.hidden = false;
    t.className = "toast show " + (ok === false ? "is-err" : "is-ok");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove("show"); t.hidden = true; }, 2400);
  }

  /* ------------------------- COPY ------------------------- */
  function legacyCopy(text) {
    try {
      var ta = document.createElement("textarea");
      ta.value = text; ta.setAttribute("readonly", "");
      ta.style.position = "fixed"; ta.style.top = "0"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      var ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return ok;
    } catch (e) { return false; }
  }
  function copyText(text, okMsg) {
    if (!text) return;
    var shown = text.length > 52 ? text.slice(0, 50) + "…" : text;
    function done(ok) { showToast(ok ? "⧉ " + (okMsg || "복사했어요") + " · " + shown : "복사에 실패했어요. 링크를 길게 눌러 직접 복사해 주세요.", ok); }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(legacyCopy(text)); });
    } else {
      done(legacyCopy(text));
    }
  }

  /* ------------------------- SIGNALS (실시간 신호등) ------------------------- */
  function renderSignals() {
    var box = $("#signals"), el = $("#sig-scroll");
    if (!box || !el) return;
    var s = DATA.signals;
    if (!s || !s.items || !s.items.length) { box.hidden = true; return; }
    box.hidden = false;
    var timeEl = $("#sig-time");
    if (timeEl) timeEl.textContent = "갱신 " + fmtShort(s.updatedAt);
    box.setAttribute("data-note", s.note || "");
    el.innerHTML = s.items.map(function (it) {
      var st = STATE_GLYPH[it.state] ? it.state : "green";
      var ext = /^https?:/i.test(it.href || "");
      var attrs = 'class="sig-item sig-' + st + '" href="' + esc(it.href || "#grid") + '" role="listitem"';
      if (ext) attrs += ' target="_blank" rel="noopener"';
      if (it.jump) attrs += ' data-jump="' + esc(it.jump) + '"';
      var detail = it.detail || "";
      return '<a ' + attrs + ' title="' + esc(detail) + '">' +
        '<span class="sig-top"><span class="sig-label">' + esc((it.emoji || "") + " " + (it.label || "")) + '</span>' +
        '<span class="sig-state">' + STATE_GLYPH[st] + " " + esc(it.stateLabel || STATE_LABEL[st]) + '</span></span>' +
        '<strong class="sig-value">' + esc(it.value || "") + '</strong>' +
        '<span class="sig-detail">' + esc(detail) + '</span>' +
        '</a>';
    }).join("");
  }

  function renderChangelog() {
    var el = $("#changelog");
    if (!el) return;
    var items = (DATA.changelog || []).slice(0, 5);
    if (!items.length) { el.hidden = true; return; }
    el.hidden = false;
    el.innerHTML = '<span class="cl-label">최근 반영</span>' + items.map(function (c) {
      var inner = '<span class="cl-date">' + esc(fmtDate(c.date)) + '</span><span class="cl-text">' + esc(c.text || "") + '</span>';
      return c.id
        ? '<a class="cl-item" href="#p=' + encodeURIComponent(c.id) + '" data-cl-id="' + esc(c.id) + '">' + inner + '</a>'
        : '<span class="cl-item">' + inner + '</span>';
    }).join("");
  }

  /* ------------------------- KPI ------------------------- */
  function renderKpi() {
    var ps = DATA.projects;
    var live = ps.filter(function (p) { return p.status === "live"; }).length;
    var auto = ps.filter(function (p) { return p.status === "auto"; }).length;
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
    var chip = $("#updated-chip");
    if (chip) chip.textContent = "🕒 " + fmtShort(DATA.meta.updatedAt);
    var fd = $("#foot-date"); if (fd) fd.textContent = DATA.meta.dataAsOf || "";
  }

  /* ------------------------- TABS / TEAMS ------------------------- */
  function renderTabs() {
    var tabs = $("#tabs");
    if (!tabs) return;
    tabs.innerHTML = DATA.categories.map(function (c) {
      var n = c.id === "all" ? DATA.projects.length : DATA.projects.filter(function (p) { return p.category === c.id; }).length;
      return '<button class="tab-btn" role="tab" type="button" data-cat="' + esc(c.id) + '" aria-selected="' + (state.cat === c.id) + '">' +
        '<span aria-hidden="true">' + esc(c.icon) + '</span>' + esc(c.label) +
        '<span class="tab-count">' + n + '</span></button>';
    }).join("");
  }
  function setCat(cat) {
    state.cat = cat;
    $$(".tab-btn").forEach(function (b) { b.setAttribute("aria-selected", b.getAttribute("data-cat") === cat ? "true" : "false"); });
    renderGrid();
  }
  function renderTeams() {
    var el = $("#teams");
    if (!el) return;
    var html = '';
    var pinnedCount = DATA.projects.filter(function (p) { return isPinned(p.id); }).length;
    html += '<button class="team-btn" type="button" data-team="all" aria-pressed="' + (state.team === "all") + '">' +
      '<span aria-hidden="true">👥</span>전체 팀<span class="team-count">' + DATA.projects.length + '</span></button>';
    teamList().forEach(function (t) {
      var n = DATA.projects.filter(function (p) { return effTeam(p) === t.id; }).length;
      html += '<button class="team-btn" type="button" data-team="' + esc(t.id) + '" aria-pressed="' + (state.team === t.id) + '" title="' + esc(t.desc || "") + '">' +
        esc(t.emoji + " " + t.label) + '<span class="team-count">' + n + '</span></button>';
    });
    html += '<button class="team-btn pin-filter" type="button" data-pin-filter="1" aria-pressed="' + (state.pinnedOnly ? "true" : "false") + '">' +
      '📌 고정만<span class="team-count">' + pinnedCount + '</span></button>';
    el.innerHTML = html;
  }

  /* ------------------------- FILTER ------------------------- */
  function matches(p, q) {
    if (!q) return true;
    var hay = [
      p.name, p.summary, (p.tags || []).join(" "), catMeta(p.category).label,
      teamMeta(effTeam(p)).label + " " + teamMeta(effTeam(p)).emoji,
      (DATA.statuses[p.status] || {}).label || "", (p.howTo || []).join(" "),
      (p.pipeline || []).map(function (s) { return s.label + " " + s.title + " " + s.desc; }).join(" "),
      (p.links || []).map(function (l) { return l.label; }).join(" ")
    ].join(" ").toLowerCase();
    return q.toLowerCase().split(/\s+/).every(function (w) { return !w || hay.indexOf(w) !== -1; });
  }
  function filtered() {
    var q = state.q.trim();
    var list = DATA.projects.filter(function (p) {
      if (state.team !== "all" && effTeam(p) !== state.team) return false;
      if (state.pinnedOnly && !isPinned(p.id)) return false;
      return (state.cat === "all" || p.category === state.cat) && matches(p, q);
    });
    if (!q) {
      list = list.slice().sort(function (a, b) { return (isPinned(b.id) ? 1 : 0) - (isPinned(a.id) ? 1 : 0); });
    }
    return list;
  }

  /* ------------------------- CARD ------------------------- */
  function linkBtn(l) {
    var cls = LINK_CLASS[l.kind] || "btn-ghost";
    var ico = LINK_ICON[l.kind] || "↗";
    return '<a class="btn ' + cls + '" href="' + esc(l.url) + '" target="_blank" rel="noopener" data-link="' + esc(l.kind) + '">' +
      '<span aria-hidden="true">' + ico + '</span>' + esc(l.label) + '</a>';
  }

  function cardHtml(p, idx) {
    var st = DATA.statuses[p.status] || { emoji: "•", label: p.status, tone: "repo" };
    var cat = catMeta(p.category);
    var tm = teamMeta(effTeam(p));
    var links = p.links || [];
    var primary = links[0];
    var github = links.filter(function (l) { return l.kind === "github"; })[0];
    var face = [];
    if (primary) face.push(primary);
    if (github && github !== primary) face.push(github);
    var isOpen = !!state.open[p.id];
    var pinned = isPinned(p.id);
    var pUrl = primary ? primary.url : "";

    var pipeline = (p.pipeline || []).map(function (s, i, arr) {
      return '<div class="pipe-step" style="--s:' + i + '">' +
        '<span class="pipe-badge">' + esc(s.label) + '</span>' +
        '<strong>' + esc(s.title) + '</strong><p>' + esc(s.desc) + '</p></div>' +
        (i < arr.length - 1 ? '<span class="pipe-arrow" aria-hidden="true">→</span>' : "");
    }).join("");

    var howto = (p.howTo || []).map(function (h) { return '<li>' + esc(h) + '</li>'; }).join("");
    var allLinks = links.map(function (l) { return linkBtn(l); }).join("");

    return '<article class="card' + (isOpen ? " is-open" : "") + (pinned ? " is-pinned" : "") + '" id="card-' + esc(p.id) + '" data-id="' + esc(p.id) + '" data-status="' + esc(p.status) + '" data-cat="' + esc(p.category) + '" data-team="' + esc(effTeam(p)) + '" style="--i:' + idx + '">' +
      '<div class="card-shine" aria-hidden="true"></div>' +
      '<button class="card-head" type="button" aria-expanded="' + isOpen + '" aria-controls="detail-' + esc(p.id) + '" data-action="toggle">' +
        '<div class="card-top">' +
          '<span class="card-emoji" aria-hidden="true">' + esc(p.emoji || cat.icon) + '</span>' +
          '<span class="status-pill tone-' + esc(st.tone) + '">' + esc(st.emoji + " " + st.label) + '</span>' +
          '<span class="team-badge team-' + esc(effTeam(p)) + '" title="담당: ' + esc(tm.label + " — " + (tm.desc || "")) + '">' + esc(tm.emoji + " " + tm.label) + '</span>' +
          '<span class="card-upd" title="마지막 업데이트 ' + esc(p.updated || "") + '">' + esc(fmtDate(p.updated)) + '</span>' +
          '<span class="pin-btn' + (pinned ? " is-on" : "") + '" role="button" tabindex="0" data-action="pin" aria-pressed="' + pinned + '" aria-label="' + (pinned ? "고정 해제" : "카드 고정") + '" title="' + (pinned ? "📌 고정 해제" : "📌 고정(맨 앞에 배치)") + '">📌</span>' +
        '</div>' +
        '<h3 class="card-name">' + esc(p.name) + '</h3>' +
        '<p class="card-summary">' + esc(p.summary) + '</p>' +
        '<div class="card-tags">' + (p.tags || []).map(function (t) { return '<span class="tag">#' + esc(t) + '</span>'; }).join("") + '</div>' +
      '</button>' +
      '<div class="card-cta">' +
        face.map(function (l) { return linkBtn(l); }).join("") +
        '<button class="icon-btn copy-btn" type="button" data-action="copy" data-url="' + esc(pUrl) + '" aria-label="링크 복사" title="링크 복사"><span aria-hidden="true">⧉</span><span class="ib-lbl">복사</span></button>' +
        '<button class="icon-btn qr-btn" type="button" data-action="qr" data-url="' + esc(pUrl) + '" data-title="' + esc(p.name) + '" aria-label="QR 코드 보기" title="QR 코드 보기"><span aria-hidden="true">▦</span><span class="ib-lbl">QR</span></button>' +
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
    if (!DATA) return;
    var list = filtered();
    var grid = $("#grid");
    if (!grid) return;
    grid.innerHTML = list.map(cardHtml).join("");
    var empty = $("#empty");
    if (empty) empty.hidden = list.length !== 0;

    var q = state.q.trim();
    var note = $("#result-note");
    var catLabel = state.cat === "all" ? "전체" : catMeta(state.cat).label;
    var bits = [];
    if (state.team !== "all") bits.push(teamMeta(state.team).emoji + " " + teamMeta(state.team).label + " 팀");
    if (state.pinnedOnly) bits.push("📌 고정");
    var scoped = bits.length ? " · " + bits.join(" · ") : "";
    if (note) {
      if (q) {
        note.innerHTML = '<strong>' + esc(q) + '</strong> 검색 결과 <strong>' + list.length + '</strong>개 · ' + esc(catLabel + scoped);
      } else {
        var liveN = list.filter(function (p) { return p.status === "live"; }).length;
        var autoN = list.filter(function (p) { return p.status === "auto"; }).length;
        var repoN = list.filter(function (p) { return p.status === "repo"; }).length;
        note.innerHTML = esc(catLabel + scoped) + ' <strong>' + list.length + '</strong>개 자산 · 🟢 라이브 ' + liveN + ' · ⚙️ 자동화 ' + autoN + ' · 📦 저장소 ' + repoN;
      }
    }
    var opened = list.filter(function (p) { return state.open[p.id]; }).length;
    var ca = $("#collapse-all");
    if (ca) ca.hidden = opened === 0;

    $$(".card", grid).forEach(function (card) { bindCard(card); });
  }

  function setOpen(card, open) {
    var id = card.getAttribute("data-id");
    if (open) state.open[id] = true; else delete state.open[id];
    card.classList.toggle("is-open", open);
    card.style.setProperty("--rx", "0deg");
    card.style.setProperty("--ry", "0deg");
    $$('[aria-expanded]', card).forEach(function (b) { b.setAttribute("aria-expanded", String(open)); });
    var lbl = $(".expand-btn .lbl", card);
    if (lbl) lbl.textContent = open ? "접기" : "파이프라인";
    var ca = $("#collapse-all");
    if (ca) ca.hidden = Object.keys(state.open).length === 0;
  }

  function toggleCard(card) {
    var id = card.getAttribute("data-id");
    var open = !state.open[id];
    setOpen(card, open);
    if (open && window.innerWidth <= 640) {
      setTimeout(function () { card.scrollIntoView({ behavior: REDUCE ? "auto" : "smooth", block: "start" }); }, 120);
    }
    try {
      var url = location.pathname + location.search + (open ? "#p=" + encodeURIComponent(id) : "");
      history.replaceState(null, "", url);
    } catch (e) { /* noop */ }
  }

  function focusCard(id) {
    if (!DATA || !DATA.projects.some(function (p) { return p.id === id; })) return;
    state.cat = "all"; state.team = "all"; state.pinnedOnly = false; state.q = "";
    var input = $("#search"); if (input) input.value = "";
    var clear = $("#search-clear"); if (clear) clear.hidden = true;
    renderTabs(); renderTeams(); renderGrid();
    var card = document.getElementById("card-" + id);
    if (!card) return;
    setOpen(card, true);
    try { history.replaceState(null, "", location.pathname + location.search + "#p=" + encodeURIComponent(id)); } catch (e) { /* noop */ }
    setTimeout(function () { card.scrollIntoView({ behavior: REDUCE ? "auto" : "smooth", block: "start" }); }, 80);
  }

  function togglePin(id) {
    var i = pins.indexOf(id);
    if (i === -1) { pins.push(id); showToast("📌 고정했어요 · 고정 카드는 맨 앞에 배치됩니다", true); }
    else { pins.splice(i, 1); showToast("📌 고정을 풀었어요", true); }
    savePins();
    renderTeams();
    renderGrid();
  }

  function bindCard(card) {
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
      tx = (py - 0.5) * -7;
      ty = (px - 0.5) * 9;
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

  /* ------------------------- QR MODAL ------------------------- */
  var lastFocus = null;
  function openQr(url, title) {
    if (!url) return;
    var backdrop = $("#qr-backdrop");
    if (!backdrop) return;
    var stage = $("#qr-stage");
    try {
      stage.innerHTML = (window.JOJO_QR && window.JOJO_QR.svg) ? window.JOJO_QR.svg(url, { px: 260, border: 4 }) : "";
    } catch (e) {
      stage.textContent = "QR을 만들지 못했어요: " + e.message;
    }
    var tt = $("#qr-title");
    if (tt) tt.textContent = title ? title + " · QR 코드" : "QR 코드로 폰에서 바로 열기";
    var u = $("#qr-url"); if (u) u.textContent = url;
    var open = $("#qr-open"); if (open) open.href = url;
    var cp = $("#qr-copy"); if (cp) cp.setAttribute("data-url", url);
    lastFocus = document.activeElement;
    backdrop.hidden = false;
    document.body.classList.add("modal-open");
    setTimeout(function () { var c = $("#qr-close"); if (c) c.focus(); }, 30);
  }
  function closeQr() {
    var backdrop = $("#qr-backdrop");
    if (!backdrop || backdrop.hidden) return;
    backdrop.hidden = true;
    document.body.classList.remove("modal-open");
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus(); } catch (e) { /* noop */ } }
  }
  function openPortalQr() {
    var url = (DATA && DATA.meta && DATA.meta.pagesUrl) ? DATA.meta.pagesUrl : (location.origin + location.pathname);
    openQr(url, "조조 컨텐츠 공장 포털");
  }

  /* ------------------------- REFRESH ------------------------- */
  function refreshData(btn) {
    var old = btn ? btn.textContent : "";
    if (btn) { btn.disabled = true; btn.textContent = "↻ 갱신 중…"; }
    fetch("factory_data.json", { cache: "no-store" })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (d) { DATA = d; renderAll(); showToast("↻ 최신 데이터로 갱신했어요 · " + fmtShort(d.meta.updatedAt), true); })
      .catch(function (err) { showToast("새로고침 실패: " + err.message + " — 마지막으로 불러온 데이터를 유지합니다", false); })
      .then(function () { if (btn) { btn.disabled = false; btn.textContent = old || "↻ 새로고침"; } });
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
        var z = Math.pow(Math.random(), 1.4) * 0.92 + 0.08;
        stars.push({
          x: (Math.random() * 2 - 1), y: (Math.random() * 2 - 1), z: z,
          r: (1 - z) * 1.9 + 0.35, a: (1 - z) * 0.75 + 0.12,
          c: colors[(Math.random() * colors.length) | 0],
          ph: Math.random() * Math.PI * 2, sp: 0.4 + Math.random() * 1.2
        });
      }
      orbs = [];
      var oc = ["46,230,197", "255,184,77", "138,140,255", "43,155,255"];
      for (var j = 0; j < 7; j++) {
        orbs.push({
          x: Math.random(), y: Math.random(),
          vx: (Math.random() - 0.5) * 0.00022, vy: -(0.00012 + Math.random() * 0.00022),
          size: 60 + Math.random() * 110, c: oc[j % oc.length], a: 0.05 + Math.random() * 0.07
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
      var doReg = function () {
        navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).catch(function () { /* offline shell is optional */ });
      };
      if (document.readyState === "complete") doReg();
      else window.addEventListener("load", doReg);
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
    }
  }

  /* ------------------------- STATIC EVENTS (1회만) ------------------------- */
  var bound = false;
  function bindStatic() {
    if (bound) return;
    bound = true;

    var tabs = $("#tabs");
    if (tabs) tabs.addEventListener("click", function (e) {
      var b = e.target.closest(".tab-btn");
      if (!b) return;
      setCat(b.getAttribute("data-cat"));
      if (FINE) b.blur();
    });

    var teams = $("#teams");
    if (teams) teams.addEventListener("click", function (e) {
      var b = e.target.closest(".team-btn");
      if (!b) return;
      if (b.hasAttribute("data-pin-filter")) {
        state.pinnedOnly = !state.pinnedOnly;
      } else {
        state.team = b.getAttribute("data-team") || "all";
      }
      renderTeams();
      renderGrid();
      if (FINE) b.blur();
    });

    var grid = $("#grid");
    if (grid) grid.addEventListener("click", function (e) {
      if (e.target.closest("a")) return; // 링크 이동
      var act = e.target.closest("[data-action]");
      if (!act) return;
      var card = act.closest(".card");
      var id = card && card.getAttribute("data-id");
      var action = act.getAttribute("data-action");
      if (action === "toggle") { if (card) toggleCard(card); }
      else if (action === "copy") copyText(act.getAttribute("data-url"), "링크를 복사했어요");
      else if (action === "qr") openQr(act.getAttribute("data-url"), act.getAttribute("data-title"));
      else if (action === "pin") { if (id) togglePin(id); }
    });
    if (grid) grid.addEventListener("keydown", function (e) {
      if (e.key !== "Enter" && e.key !== " ") return;
      var act = e.target.closest('[data-action="pin"]');
      if (act) { e.preventDefault(); var c = act.closest(".card"); if (c) togglePin(c.getAttribute("data-id")); }
    });

    var sig = $("#sig-scroll");
    if (sig) sig.addEventListener("click", function (e) {
      var j = e.target.closest("[data-jump]");
      if (!j) return;
      e.preventDefault();
      setCat(j.getAttribute("data-jump"));
      var g = $("#grid");
      if (g) g.scrollIntoView({ behavior: REDUCE ? "auto" : "smooth", block: "start" });
    });

    var cl = $("#changelog");
    if (cl) cl.addEventListener("click", function (e) {
      var item = e.target.closest("[data-cl-id]");
      if (!item) return;
      e.preventDefault();
      focusCard(item.getAttribute("data-cl-id"));
    });

    var input = $("#search");
    var clear = $("#search-clear");
    if (input) {
      input.addEventListener("input", function () {
        state.q = input.value;
        if (clear) clear.hidden = !input.value;
        renderGrid();
      });
      if (clear) clear.addEventListener("click", function () { input.value = ""; state.q = ""; clear.hidden = true; renderGrid(); input.focus(); });
      document.addEventListener("keydown", function (e) {
        if (e.key === "/" && document.activeElement !== input && !/input|textarea/i.test((document.activeElement || {}).tagName || "")) {
          e.preventDefault(); input.focus();
        }
      });
    }

    var ca = $("#collapse-all");
    if (ca) {
      ca.addEventListener("click", function () {
        state.open = Object.create(null);
        try { history.replaceState(null, "", location.pathname + location.search); } catch (e) { /* noop */ }
        renderGrid();
      });
    }

    // hero quick category jumps
    $$("[data-jump]").forEach(function (a) {
      if (a.closest("#sig-scroll")) return;
      a.addEventListener("click", function (e) {
        e.preventDefault();
        setCat(a.getAttribute("data-jump"));
        var g = $("#grid");
        if (g) g.scrollIntoView({ behavior: REDUCE ? "auto" : "smooth", block: "start" });
      });
    });

    // 신호등 새로고침 · QR
    var refresh = $("#sig-refresh");
    if (refresh) refresh.addEventListener("click", function () { refreshData(refresh); });
    var sigQr = $("#sig-qr"); if (sigQr) sigQr.addEventListener("click", openPortalQr);
    var topQr = $("#qr-top-btn"); if (topQr) topQr.addEventListener("click", openPortalQr);

    // QR 모달
    var backdrop = $("#qr-backdrop");
    if (backdrop) {
      backdrop.addEventListener("click", function (e) { if (e.target === backdrop) closeQr(); });
      var qc = $("#qr-close"); if (qc) qc.addEventListener("click", closeQr);
      var qcp = $("#qr-copy"); if (qcp) qcp.addEventListener("click", function () { copyText(qcp.getAttribute("data-url"), "링크를 복사했어요"); });
    }
    // 팁 시트 닫기 + Esc
    var tip = $("#tip-backdrop");
    if (tip) tip.addEventListener("click", function (e) { if (e.target === tip) tip.hidden = true; });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        closeQr();
        if (tip) tip.hidden = true;
      }
    });
  }

  /* ------------------------- BOOT ------------------------- */
  function renderAll() {
    renderSignals();
    renderChangelog();
    renderKpi();
    renderTabs();
    renderTeams();
    renderGrid();
  }

  function openFromHash() {
    var m = /[#&]p=([^&]+)/.exec(location.hash || "");
    if (!m) return;
    focusCard(decodeURIComponent(m[1]));
  }

  function boot(data) {
    DATA = data;
    renderAll();
    var repo = DATA.meta.repo;
    var rl = $("#repo-link"), fr = $("#foot-repo");
    if (rl) { rl.href = repo; rl.textContent = "GitHub ↗"; }
    if (fr) fr.href = repo;
    if (!bound) {
      bindStatic();
      openFromHash();
      window.addEventListener("hashchange", openFromHash);
      initPWA();
    }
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
