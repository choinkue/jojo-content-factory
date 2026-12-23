/* 도구 허브 — data/tools_catalog.json 렌더러
   status 가 "live" 인 도구만 링크가 되고, 그 밖의 값은 모두 "준비 중"(링크 없음). */
(function () {
  "use strict";

  var SRC = "data/tools_catalog.json";

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }

  function card(t) {
    var live = t.status === "live" && /^https:\/\//.test(t.url || "");
    var li = el("li", "tool " + (live ? "is-live" : "is-pending"));
    li.setAttribute("data-id", t.id);
    var box = el(live ? "a" : "div", "tool-box");
    if (live) { box.href = t.url; box.target = "_blank"; box.rel = "noopener"; }
    var emoji = el("span", "tool-emoji", t.emoji);
    emoji.setAttribute("aria-hidden", "true");
    box.appendChild(emoji);
    box.appendChild(el("strong", "tool-name", t.name));
    box.appendChild(el("span", "tool-desc", t.desc));
    box.appendChild(el("span", "tool-state", live ? "바로 열기 ↗" : "⏳ 준비 중"));
    li.appendChild(box);
    return li;
  }

  function render(data) {
    var tools = (data && data.tools) || [];
    var section = document.getElementById("tools");
    var jump = document.getElementById("tools-jump");
    if (!section || !jump || !tools.length) return;
    var list = document.getElementById("tools-list");
    var live = tools.filter(function (t) { return t.status === "live"; });
    var rest = tools.filter(function (t) { return t.status !== "live"; });
    list.textContent = "";
    live.concat(rest).forEach(function (t) { list.appendChild(card(t)); });
    var count = "사용 가능 " + live.length + "개 · 준비 중 " + rest.length + "개";
    document.getElementById("tools-note").textContent = count;
    jump.textContent = "🧰 생활 도구 " + tools.length + "가지 보기 ↓";
    jump.setAttribute("aria-label", "생활 도구 허브로 이동 · " + count);
    jump.hidden = false;
    section.hidden = false;
    // 데이터가 늦게 도착해도 #tools 로 바로 들어온 방문자는 해당 위치로 보낸다
    if (location.hash === "#tools") section.scrollIntoView();
  }

  function load() {
    fetch(SRC, { cache: "no-cache" })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(render)
      .catch(function () { /* 카탈로그가 없으면 허브를 숨긴 채 둔다 — 본 화면에는 영향 없음 */ });
  }

  load();
  var refresh = document.getElementById("sig-refresh");
  if (refresh) refresh.addEventListener("click", load);
})();
