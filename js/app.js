/* =========================================================
   요기조기 - 모든 페이지 공통 기능
   1. 저장소  2. 헤더 도구(검색·다크모드·플래너)  3. 모바일 메뉴
   4. 즐겨찾기  5. 알림(토스트)  6. 통합 검색  7. 사진 크게 보기
   8. 스크롤 효과  9. 음식 카드  10. 주소 #으로 이동한 곳 강조
   11. 웹앱(서비스 워커)
   ========================================================= */
(function () {
  "use strict";
  var D = window.KTG;
  var doc = document.documentElement;
  doc.classList.add("js");

  /* ---------- 1. 저장소 (사생활 보호 모드에서도 오류 없이) ---------- */
  var store = {
    get: function (k, def) {
      try { var v = localStorage.getItem(k); return v === null ? def : JSON.parse(v); } catch (e) { return def; }
    },
    set: function (k, v) {
      try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* 저장 불가 환경 */ }
    }
  };
  window.KTGStore = store;
  var VERSION = "2.2.1";  /* scripts/release.py가 바꿈 */
  window.KTG_VERSION = VERSION;
  var NOTES_URL = "https://github.com/JoJmm/yogijogi/tree/main/patch-notes";

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function el(tag, attrs, html) {
    var e = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    if (html != null) e.innerHTML = html;
    return e;
  }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  window.KTGUtil = { $: $, $all: $all, el: el, esc: esc };

  /* ---------- 보안 : 인라인 style 속성 없이 꾸미기 ----------
     콘텐츠 보안 정책(CSP)에서 style 속성을 막아 두었기 때문에,
     화면을 그릴 때는 data-* 값만 넣고 여기서 CSSOM으로 스타일을 적용합니다. */
  var SAFE_IMG = /^images\/[a-z0-9-]+\.(jpe?g|png|webp)$/;
  var SAFE_COLOR = /^#[0-9a-fA-F]{3,8}$/;
  function applyVars(root) {
    if (!root || !root.querySelectorAll) return;
    var list = Array.prototype.slice.call(root.querySelectorAll("[data-i],[data-dc],[data-w],[data-bg]"));
    if (root.matches && root.matches("[data-i],[data-dc],[data-w],[data-bg]")) list.push(root);
    list.forEach(function (n) {
      var v;
      if ((v = n.getAttribute("data-i")) !== null && /^\d{1,3}$/.test(v)) n.style.setProperty("--i", v);
      if ((v = n.getAttribute("data-dc")) !== null && SAFE_COLOR.test(v)) n.style.setProperty("--dc", v);
      if ((v = n.getAttribute("data-w")) !== null && /^\d{1,3}(\.\d+)?$/.test(v)) n.style.width = Math.min(100, +v) + "%";
      if ((v = n.getAttribute("data-bg")) !== null && SAFE_IMG.test(v)) n.style.backgroundImage = 'url("' + v + '")';
    });
  }
  applyVars(document.body);
  new MutationObserver(function (muts) {
    muts.forEach(function (m) { Array.prototype.forEach.call(m.addedNodes, function (n) { if (n.nodeType === 1) applyVars(n); }); });
  }).observe(document.body, { childList: true, subtree: true });
  window.KTGUtil.applyVars = applyVars;

  /* 다른 사이트가 이 페이지를 몰래 틀(iframe) 안에 넣는 것 막기 (클릭재킹 방지) */
  if (window.top !== window.self) {
    try { window.top.location.replace(window.self.location.href); } catch (e) { document.documentElement.classList.add("framed"); }
  }

  var ICON = {
    search: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>',
    moon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>',
    sun: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
    heart: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.5-9.1C1.2 8.6 3.4 5 7 5c2 0 3.3 1 5 3 1.7-2 3-3 5-3 3.6 0 5.8 3.6 4.5 6.9C19.5 16.4 12 21 12 21z"/></svg>',
    close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    view: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="4.6" r="1.9"/><path d="M4.5 8.6c2.6.8 5 1.2 7.5 1.2s4.9-.4 7.5-1.2M12 9.8v5.1M8.6 21.2 12 14.9l3.4 6.3"/></svg>',
    left: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
    right: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>'
  };
  window.KTGIcon = ICON;

  /* ---------- 2. 헤더 도구 ---------- */
  var header = $(".site-header .inner");
  var tools = el("div", { class: "tools" });
  tools.innerHTML =
    '<button type="button" class="tool-btn" id="btn-search" aria-label="검색 (Ctrl+K)" title="검색 (Ctrl+K)">' + ICON.search + '</button>' +
    '<button type="button" class="tool-btn" id="btn-view" aria-label="보기 설정 (글자 크기, 움직임 줄이기)" title="보기 설정" aria-haspopup="dialog" aria-controls="view-panel" aria-expanded="false">' + ICON.view + '</button>' +
    '<button type="button" class="tool-btn" id="btn-theme" aria-label="다크 모드 전환" title="다크 모드">' + ICON.moon + '</button>' +
    '<button type="button" class="tool-btn fav-tool" id="btn-fav" aria-label="즐겨찾기 목록" title="즐겨찾기" aria-haspopup="dialog" aria-controls="fav-panel" aria-expanded="false">' + ICON.heart + '<span class="badge" id="fav-count" hidden>0</span></button>' +
    '<a class="cta" href="planner.html">내 플래너</a>';
  var toggle = $(".nav-toggle");
  if (header && toggle) header.insertBefore(tools, toggle);

  /* 사진 위에서는 투명, 스크롤하면 흰 배경으로 바뀌는 헤더 */
  var siteHeader = $(".site-header");
  function headerState() { if (siteHeader) siteHeader.classList.toggle("scrolled", scrollY > 40); }
  addEventListener("scroll", headerState, { passive: true });
  headerState();

  /* 다크 모드 */
  var themeBtn = $("#btn-theme");
  function applyTheme(t) {
    doc.setAttribute("data-theme", t);
    if (themeBtn) {
      themeBtn.innerHTML = t === "dark" ? ICON.sun : ICON.moon;
      themeBtn.setAttribute("aria-pressed", t === "dark" ? "true" : "false");
    }
    var meta = $('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", t === "dark" ? "#13201A" : "#214E34");
    var sw = document.querySelector('#view-panel [data-k="dark"]');
    if (sw) sw.setAttribute("aria-checked", t === "dark" ? "true" : "false");
  }
  applyTheme(doc.getAttribute("data-theme") === "dark" ? "dark" : "light");
  if (themeBtn) themeBtn.addEventListener("click", function () {
    var next = doc.getAttribute("data-theme") === "dark" ? "light" : "dark";
    applyTheme(next);
    store.set("ktg-theme", next);
  });

  /* ---------- 보기 설정 (접근성) : 글자 크기, 움직임 줄이기, 다크 모드 ----------
     설정은 브라우저에 저장되고, theme.js가 다음 방문 때 화면이 그려지기 전에 먼저 적용합니다. */
  var A11Y_KEY = "ktg-a11y";
  function a11yGet() {
    var a = store.get(A11Y_KEY, {}) || {};
    return { font: a.font === "lg" || a.font === "xl" ? a.font : "md", motion: a.motion === true };
  }
  function a11yApply(a) {
    if (a.font === "md") doc.removeAttribute("data-font"); else doc.setAttribute("data-font", a.font);
    doc.removeAttribute("data-contrast");  /* 고대비 기능은 v2.1.2에서 빼고 홈 기본 화면에 반영 */
    if (a.motion) doc.setAttribute("data-motion", "reduce"); else doc.removeAttribute("data-motion");
    $all('#view-panel .vp-seg button').forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-font") === a.font ? "true" : "false"); });
    $all('#view-panel [role="switch"][data-k]').forEach(function (b) {
      var k = b.getAttribute("data-k");
      b.setAttribute("aria-checked", (k === "dark" ? doc.getAttribute("data-theme") === "dark" : !!a[k]) ? "true" : "false");
    });
    document.dispatchEvent(new CustomEvent("ktg:a11y", { detail: a }));
  }
  /* 다른 파일에서도 쓰는 움직임 줄이기 판단 (기기 설정 또는 사이트 설정) */
  window.KTGReduceMotion = function () {
    return doc.getAttribute("data-motion") === "reduce" || !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
  };
  var viewPanel = el("div", { class: "fav-panel view-panel", id: "view-panel", role: "dialog", "aria-labelledby": "vp-title", hidden: "" });
  viewPanel.innerHTML =
    '<div class="fp-head"><h2 id="vp-title">보기 설정</h2><button type="button" class="fp-close" aria-label="닫기">' + ICON.close + '</button></div>' +
    '<div class="vp-body">' +
    '<p class="vp-label" id="vp-font">글자 크기</p>' +
    '<div class="vp-seg" role="group" aria-labelledby="vp-font">' +
      '<button type="button" data-font="md" aria-pressed="true"><span class="s1">가</span>보통</button>' +
      '<button type="button" data-font="lg" aria-pressed="false"><span class="s2">가</span>크게</button>' +
      '<button type="button" data-font="xl" aria-pressed="false"><span class="s3">가</span>아주 크게</button></div>' +
    '<div class="vp-row"><span class="vp-txt" id="vp-m"><b>움직임 줄이기</b><small>자동 슬라이드와 애니메이션 멈춤</small></span>' +
      '<button type="button" class="vp-switch" role="switch" data-k="motion" aria-labelledby="vp-m" aria-checked="false"><i></i></button></div>' +
    '<div class="vp-row"><span class="vp-txt" id="vp-d"><b>다크 모드</b><small>어두운 화면으로 눈부심 줄이기</small></span>' +
      '<button type="button" class="vp-switch" role="switch" data-k="dark" aria-labelledby="vp-d" aria-checked="false"><i></i></button></div>' +
    '<button type="button" class="vp-reset">처음 설정으로</button>' +
    '<p class="vp-ver">요기조기 v' + VERSION + ' · <a href="' + NOTES_URL + '" target="_blank" rel="noopener noreferrer">패치노트</a></p>' +
    '</div>';
  document.body.appendChild(viewPanel);
  var viewLast = null, viewBtn = $("#btn-view");
  function openView() {
    if (window.KTGFavPanel) window.KTGFavPanel.close(true);
    viewLast = document.activeElement;
    a11yApply(a11yGet());
    viewPanel.hidden = false;
    if (viewBtn) viewBtn.setAttribute("aria-expanded", "true");
    requestAnimationFrame(function () { viewPanel.classList.add("open"); });
    setTimeout(function () { var f = $('[aria-pressed="true"]', viewPanel); if (f) f.focus({ preventScroll: true }); }, 60);
  }
  function closeView(noFocus) {
    if (viewPanel.hidden) return;
    viewPanel.classList.remove("open");
    if (viewBtn) viewBtn.setAttribute("aria-expanded", "false");
    setTimeout(function () { viewPanel.hidden = true; }, 220);
    if (!noFocus && viewLast) viewLast.focus({ preventScroll: true });
  }
  window.KTGViewPanel = { open: openView, close: closeView };
  if (viewBtn) viewBtn.addEventListener("click", function (e) { e.stopPropagation(); viewPanel.hidden ? openView() : closeView(); });
  viewPanel.addEventListener("click", function (e) {
    e.stopPropagation();
    var a = a11yGet(), f = e.target.closest(".vp-seg button"), sw = e.target.closest(".vp-switch");
    if (e.target.closest(".fp-close")) { closeView(); return; }
    if (f) a.font = f.getAttribute("data-font");
    else if (sw) {
      var k = sw.getAttribute("data-k");
      if (k === "dark") { if (themeBtn) themeBtn.click(); return; }
      a[k] = !a[k];
    } else if (e.target.closest(".vp-reset")) {
      a = { font: "md", motion: false };
    } else return;
    store.set(A11Y_KEY, a);
    a11yApply(a);
  });
  document.addEventListener("click", function (e) { if (!viewPanel.hidden && !e.target.closest("#btn-view")) closeView(true); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !viewPanel.hidden) closeView(); });
  a11yApply(a11yGet());

  /* 푸터에 현재 버전 (업데이트가 반영됐는지 바로 확인할 수 있게) */
  var fb = $(".footer-bottom");
  if (fb) fb.appendChild(el("p", { class: "ver" }, '요기조기 v' + VERSION + ' · <a href="' + NOTES_URL + '" target="_blank" rel="noopener noreferrer">패치노트</a>'));

  /* ---------- 3. 모바일 메뉴 (체크박스 방식에 접근성 보강) ---------- */
  var burger = $(".hamburger");
  if (toggle && burger) {
    burger.setAttribute("role", "button");
    burger.setAttribute("tabindex", "0");
    burger.setAttribute("aria-controls", "gnb");
    var gnb = $(".gnb"); if (gnb) gnb.id = "gnb";
    var sync = function () {
      burger.setAttribute("aria-expanded", toggle.checked ? "true" : "false");
      burger.setAttribute("aria-label", toggle.checked ? "메뉴 닫기" : "메뉴 열기");
    };
    toggle.addEventListener("change", sync); sync();
    burger.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle.checked = !toggle.checked; sync(); }
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && toggle.checked) { toggle.checked = false; sync(); burger.focus(); }
    });
    $all(".gnb a").forEach(function (a) { a.addEventListener("click", function () { toggle.checked = false; sync(); }); });
  }

  /* ---------- 4. 즐겨찾기 ---------- */
  var FAV_KEY = "ktg-fav", PLAN_KEY = "ktg-plan";
  function fire(key, on) { document.dispatchEvent(new CustomEvent("ktg:fav", { detail: { key: key, on: on } })); }
  /* 즐겨찾기에서 빼면 플래너 일정에서도 같이 빼기 */
  function stripPlan(key) {
    var plan = store.get(PLAN_KEY, null);
    if (plan && plan.days) {
      plan.days.forEach(function (d) { d.items = (d.items || []).filter(function (k) { return k !== key; }); });
      store.set(PLAN_KEY, plan);
    }
  }
  var Fav = {
    /* 저장소 값은 고칠 수 있으므로 모양을 검사하고 사이트에 있는 항목만 남김 */
    list: function () {
      var l = store.get(FAV_KEY, []), seen = {};
      if (!Array.isArray(l)) return [];
      return l.filter(function (k) {
        if (typeof k !== "string" || !/^(place|food):[a-z][a-z-]{1,40}$/.test(k) || seen[k] || !Fav.find(k)) return false;
        seen[k] = true; return true;
      }).slice(0, 100);
    },
    has: function (key) { return Fav.list().indexOf(key) > -1; },
    toggle: function (key) {
      var l = Fav.list(), i = l.indexOf(key);
      if (i > -1) { l.splice(i, 1); stripPlan(key); } else l.push(key);
      store.set(FAV_KEY, l);
      fire(key, i === -1);
      return i === -1;
    },
    /* 지우기 + 되돌리기 알림 */
    remove: function (key) {
      if (!Fav.has(key)) return;
      var item = Fav.find(key), prevF = Fav.list(), prevP = store.get(PLAN_KEY, null);
      Fav.toggle(key);
      toast((item ? item.name : "") + "을(를) 즐겨찾기에서 뺐어요.", {
        text: "되돌리기",
        onClick: function () { store.set(FAV_KEY, prevF); if (prevP) store.set(PLAN_KEY, prevP); fire(key, true); toast("되돌렸어요."); }
      });
    },
    find: function (key) {
      if (typeof key !== "string") return null;
      var p = key.split(":"), arr = p[0] === "place" ? D.places : p[0] === "food" ? D.foods : null;
      if (!arr) return null;
      for (var i = 0; i < arr.length; i++) if (arr[i].id === p[1]) return arr[i];
      return null;
    }
  };
  window.KTGFav = Fav;

  function favButton(key) {
    var item = Fav.find(key);
    var b = el("button", { type: "button", class: "fav-btn", "data-key": key });
    b.innerHTML = ICON.heart;
    var on = Fav.has(key);
    b.classList.toggle("on", on);
    b.setAttribute("aria-pressed", on ? "true" : "false");
    b.setAttribute("aria-label", (item ? item.name : "") + (on ? " 즐겨찾기 해제" : " 즐겨찾기 추가"));
    b.addEventListener("click", function (e) {
      e.preventDefault(); e.stopPropagation();
      if (Fav.has(key)) { Fav.remove(key); return; }
      Fav.toggle(key);
      toast(item.name + "을(를) 즐겨찾기에 담았어요.", { text: "목록 보기", onClick: function () { openFavPanel(); } });
    });
    return b;
  }
  function mountFavButtons(root) {
    $all("[data-fav]", root).forEach(function (host) {
      if (host.querySelector(".fav-btn")) return;
      var target = host.querySelector("figure") || host.querySelector(".flip-front") || host;
      target.appendChild(favButton(host.getAttribute("data-fav")));
    });
  }
  window.KTGMountFav = mountFavButtons;
  function refreshFav() {
    var n = Fav.list().length, badge = $("#fav-count");
    if (badge) { badge.textContent = n; badge.hidden = n === 0; }
    $all(".fav-btn").forEach(function (b) {
      var key = b.getAttribute("data-key"), on = Fav.has(key), item = Fav.find(key);
      b.classList.toggle("on", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
      if (item) b.setAttribute("aria-label", item.name + (on ? " 즐겨찾기 해제" : " 즐겨찾기 추가"));
    });
    renderFavPanel();
  }

  /* 즐겨찾기 목록 (헤더 하트를 누르면 열리는 창) */
  var favPanel = el("div", { class: "fav-panel", id: "fav-panel", role: "dialog", "aria-label": "즐겨찾기 목록", hidden: "" });
  favPanel.innerHTML =
    '<div class="fp-head"><h2>즐겨찾기 <small class="fp-count"></small></h2>' +
    '<button type="button" class="fp-close" aria-label="닫기">' + ICON.close + '</button></div>' +
    '<div class="fp-tabs" role="tablist"><button type="button" role="tab" data-t="all" aria-selected="true">전체</button>' +
    '<button type="button" role="tab" data-t="place" aria-selected="false">여행지</button>' +
    '<button type="button" role="tab" data-t="food" aria-selected="false">음식</button></div>' +
    '<ul class="fp-list"></ul>' +
    '<a class="fp-foot" href="planner.html">내 플래너에서 일정 짜기<span aria-hidden="true">→</span></a>';
  document.body.appendChild(favPanel);
  var favTab = "all", favLast = null;
  function renderFavPanel() {
    var keys = Fav.list().filter(function (k) { return !!Fav.find(k); });
    var counts = { all: keys.length, place: 0, food: 0 };
    keys.forEach(function (k) { counts[k.split(":")[0]]++; });
    $(".fp-count", favPanel).textContent = keys.length ? keys.length + "곳" : "";
    $all(".fp-tabs button", favPanel).forEach(function (b) {
      var t = b.getAttribute("data-t");
      b.innerHTML = { all: "전체", place: "여행지", food: "음식" }[t] + (counts[t] ? " <small>" + counts[t] + "</small>" : "");
      b.setAttribute("aria-selected", t === favTab ? "true" : "false");
    });
    var shown = keys.filter(function (k) { return favTab === "all" || k.indexOf(favTab + ":") === 0; }).reverse();
    var plan = store.get(PLAN_KEY, null), planned = [];
    if (plan && plan.days) plan.days.forEach(function (d, i) { (d.items || []).forEach(function (k) { planned[k] = i + 1; }); });
    $(".fp-list", favPanel).innerHTML = shown.length ? shown.map(function (k) {
      var it = Fav.find(k), isPlace = k.indexOf("place:") === 0;
      return '<li class="fp-item"><button type="button" class="fp-open" data-key="' + k + '">' +
        '<img src="' + it.img + '" alt="" loading="lazy">' +
        '<span class="fp-text"><span class="fp-meta"><i class="fp-dot ' + (isPlace ? "place" : "food") + '"></i>' + (isPlace ? "여행지" : "음식") + ' · ' + esc(D.regions[it.region].name) +
        (planned[k] ? '<em>Day ' + planned[k] + '</em>' : "") + '</span>' +
        '<b>' + esc(it.name) + '</b><small>' + esc(it.area) + '</small></span></button>' +
        '<button type="button" class="fp-del" data-key="' + k + '" aria-label="' + esc(it.name) + ' 즐겨찾기에서 빼기">' + ICON.close + '</button></li>';
    }).join("") : '<li class="fp-empty"><b>' + (keys.length ? "이 분류에는 아직 없어요" : "아직 즐겨찾기가 없어요") + '</b>여행지나 음식 사진의 하트를 누르면 여기에 모여요.</li>';
  }
  function openFavPanel() {
    if (window.KTGViewPanel) window.KTGViewPanel.close(true);
    favLast = document.activeElement;
    renderFavPanel();
    favPanel.hidden = false;
    var btn = $("#btn-fav"); if (btn) btn.setAttribute("aria-expanded", "true");
    requestAnimationFrame(function () { favPanel.classList.add("open"); });
    setTimeout(function () { var f = $(".fp-tabs button[aria-selected=true]", favPanel); if (f) f.focus({ preventScroll: true }); }, 60);
  }
  function closeFavPanel(noFocus) {
    if (favPanel.hidden) return;
    favPanel.classList.remove("open");
    var btn = $("#btn-fav"); if (btn) btn.setAttribute("aria-expanded", "false");
    setTimeout(function () { favPanel.hidden = true; }, 220);
    if (!noFocus && favLast) favLast.focus({ preventScroll: true });
  }
  window.KTGFavPanel = { open: openFavPanel, close: closeFavPanel };
  var favBtn = $("#btn-fav");
  if (favBtn) favBtn.addEventListener("click", function (e) { e.stopPropagation(); favPanel.hidden ? openFavPanel() : closeFavPanel(); });
  favPanel.addEventListener("click", function (e) {
    var del = e.target.closest(".fp-del"), open = e.target.closest(".fp-open"), tab = e.target.closest(".fp-tabs button");
    if (tab) { favTab = tab.getAttribute("data-t"); renderFavPanel(); }
    if (del) { Fav.remove(del.getAttribute("data-key")); }
    if (open) {
      var keys = $all(".fp-open", favPanel).map(function (b) { return b.getAttribute("data-key"); });
      var k = open.getAttribute("data-key");
      closeFavPanel(true);
      if (window.KTGOpenDetail) window.KTGOpenDetail(keys, keys.indexOf(k), $("img", open));
    }
    e.stopPropagation();
  });
  $(".fp-close", favPanel).addEventListener("click", function () { closeFavPanel(); });
  document.addEventListener("click", function (e) {
    if (favPanel.hidden || e.target.closest("#btn-fav") || e.target.closest(".toast")) return;
    closeFavPanel(true);
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !favPanel.hidden) closeFavPanel(); });

  document.addEventListener("ktg:fav", refreshFav);
  mountFavButtons(document);

  /* ---------- 5. 알림(토스트) ---------- */
  var toastBox = el("div", { class: "toast-box", role: "status", "aria-live": "polite" });
  document.body.appendChild(toastBox);
  var toastTimer;
  function toast(msg, action) {
    toastBox.innerHTML = "";
    var t = el("div", { class: "toast" });
    t.appendChild(el("span", null, esc(msg)));
    if (action) {
      var a = action.href ? el("a", { href: action.href }, esc(action.text)) : el("button", { type: "button" }, esc(action.text));
      if (action.onClick) a.addEventListener("click", function (e) { e.stopPropagation(); t.classList.remove("show"); action.onClick(); });
      t.appendChild(a);
    }
    toastBox.appendChild(t);
    requestAnimationFrame(function () { t.classList.add("show"); });
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove("show"); }, action && action.onClick ? 5000 : 3200);
  }
  window.KTGToast = toast;
  refreshFav();

  /* ---------- 6. 통합 검색 (초성 검색 지원) ---------- */
  var CHO = ["ㄱ","ㄲ","ㄴ","ㄷ","ㄸ","ㄹ","ㅁ","ㅂ","ㅃ","ㅅ","ㅆ","ㅇ","ㅈ","ㅉ","ㅊ","ㅋ","ㅌ","ㅍ","ㅎ"];
  function chosung(s) {
    var out = "";
    for (var i = 0; i < s.length; i++) {
      var c = s.charCodeAt(i) - 0xac00;
      out += (c >= 0 && c < 11172) ? CHO[Math.floor(c / 588)] : s[i];
    }
    return out;
  }
  function norm(s) { return String(s).toLowerCase().replace(/\s+/g, ""); }
  var index = [];
  D.places.forEach(function (p) {
    index.push({ type: "여행지", name: p.name, sub: p.area, url: "regions.html#place-" + p.id, img: p.img,
      hay: [p.name, p.area, D.regions[p.region].name, p.desc].concat(p.tags.map(function (t) { return D.tagName[t]; })).join(" ") });
  });
  D.foods.forEach(function (f) {
    index.push({ type: "음식", name: f.name, sub: f.area + " · " + D.catName[f.cat], url: "food.html#food-" + f.id, img: f.img,
      hay: [f.name, f.area, D.catName[f.cat], f.desc].join(" ") });
  });
  D.festivals.forEach(function (f) {
    index.push({ type: "축제", name: f.name, sub: f.place + " · " + f.months.join("·") + "월", url: "festival.html#fest-" + f.id,
      hay: [f.name, f.place, f.desc, D.seasonName[f.season], f.months.join("월 ") + "월"].join(" ") });
  });
  D.pages.forEach(function (p) { index.push({ type: "페이지", name: p.name, sub: p.sub, url: p.url, hay: p.name + " " + p.sub }); });
  index.forEach(function (it) { it.n = norm(it.hay); it.c = chosung(norm(it.hay)); it.nn = norm(it.name); });

  var overlay = el("div", { class: "search-overlay", hidden: "", role: "dialog", "aria-modal": "true", "aria-label": "통합 검색" });
  overlay.innerHTML =
    '<div class="search-panel">' +
      '<div class="search-row">' + ICON.search +
        '<input type="search" id="search-input" maxlength="40" placeholder="여행지, 음식, 축제 검색 (초성도 돼요: ㄱㅂㄱ)" autocomplete="off" aria-label="검색어" aria-controls="search-results">' +
        '<button type="button" class="tool-btn" id="search-close" aria-label="검색 닫기">' + ICON.close + '</button>' +
      '</div>' +
      '<ul class="search-results" id="search-results" role="listbox"></ul>' +
      '<p class="search-hint"><kbd>↑</kbd><kbd>↓</kbd> 이동 · <kbd>Enter</kbd> 열기 · <kbd>Esc</kbd> 닫기</p>' +
    '</div>';
  document.body.appendChild(overlay);
  var sInput = $("#search-input"), sList = $("#search-results"), sActive = -1, lastFocus = null;

  function renderSearch(q) {
    var nq = norm(q), list;
    if (!nq) {
      list = index.filter(function (it) { return it.type === "여행지"; }).slice(0, 6);
      sList.innerHTML = '<li class="search-head">추천 여행지</li>';
    } else {
      var isCho = /^[ㄱ-ㅎ]+$/.test(nq);
      list = index.map(function (it) {
        var score = 0;
        if (isCho) { if (it.c.indexOf(nq) > -1) score = chosung(it.nn).indexOf(nq) === 0 ? 3 : 1; }
        else {
          if (it.nn.indexOf(nq) === 0) score = 4;
          else if (it.nn.indexOf(nq) > -1) score = 3;
          else if (it.n.indexOf(nq) > -1) score = 1;
        }
        return { it: it, s: score };
      }).filter(function (x) { return x.s > 0; })
        .sort(function (a, b) { return b.s - a.s; })
        .slice(0, 12).map(function (x) { return x.it; });
      sList.innerHTML = list.length ? "" : '<li class="search-empty">' + esc(q) + '에 대한 결과가 없어요. 지역 이름이나 음식 이름으로 찾아보세요.</li>';
    }
    list.forEach(function (it, i) {
      var li = el("li", { role: "option", id: "sr-" + i });
      li.innerHTML = '<a href="' + it.url + '">' +
        (it.img ? '<img src="' + it.img + '" alt="" loading="lazy">' : '<span class="sr-ico">' + it.type.charAt(0) + '</span>') +
        '<span class="sr-text"><b>' + esc(it.name) + '</b><small>' + esc(it.sub) + '</small></span>' +
        '<span class="sr-type">' + it.type + '</span></a>';
      sList.appendChild(li);
    });
    sActive = -1;
  }
  function openSearch() {
    lastFocus = document.activeElement;
    overlay.hidden = false;
    document.body.classList.add("no-scroll");
    sInput.value = "";
    renderSearch("");
    setTimeout(function () { sInput.focus(); }, 30);
  }
  function closeSearch() {
    overlay.hidden = true;
    document.body.classList.remove("no-scroll");
    if (lastFocus) lastFocus.focus();
  }
  function moveActive(d) {
    var items = $all('li[role="option"]', sList);
    if (!items.length) return;
    sActive = (sActive + d + items.length) % items.length;
    items.forEach(function (li, i) { li.classList.toggle("active", i === sActive); });
    sInput.setAttribute("aria-activedescendant", items[sActive].id);
    items[sActive].scrollIntoView({ block: "nearest" });
  }
  $("#btn-search").addEventListener("click", openSearch);
  $("#search-close").addEventListener("click", closeSearch);
  overlay.addEventListener("click", function (e) { if (e.target === overlay) closeSearch(); });
  sInput.addEventListener("input", function () { renderSearch(sInput.value); });
  sInput.addEventListener("keydown", function (e) {
    if (e.key === "ArrowDown") { e.preventDefault(); moveActive(1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); moveActive(-1); }
    else if (e.key === "Enter") {
      var items = $all('li[role="option"] a', sList);
      var target = items[sActive > -1 ? sActive : 0];
      if (target) { e.preventDefault(); location.href = target.getAttribute("href"); closeSearch(); }
    }
  });
  sList.addEventListener("click", function (e) { if (e.target.closest("a")) closeSearch(); });
  document.addEventListener("keydown", function (e) {
    var typing = /INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || "");
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); overlay.hidden ? openSearch() : closeSearch(); }
    else if (e.key === "/" && !typing && overlay.hidden) { e.preventDefault(); openSearch(); }
    else if (e.key === "Escape" && !overlay.hidden) closeSearch();
  });

  /* ---------- 7. 사진 자세히 보기
     누른 사진이 그 자리에서 화면 가득 커지고, 설명이 한 줄씩 올라옵니다.
     닫으면 다시 원래 자리로 줄어듭니다.
     페이지의 카드 사진뿐 아니라 지도·즐겨찾기 목록에서도 같은 화면으로 열립니다. ---------- */
  var EASE = "cubic-bezier(.16,1,.3,1)";
  function reduceMotion() { return window.KTGReduceMotion(); }
  var vw = el("div", { class: "viewer", hidden: "", role: "dialog", "aria-modal": "true", "aria-label": "사진 자세히 보기" });
  vw.innerHTML =
    '<div class="vw-flyer"><img alt=""></div>' +
    '<div class="vw-shade"></div>' +
    '<div class="vw-top">' +
      '<button type="button" class="vw-back"><i></i>목록 보기</button>' +
      '<div class="vw-nav"><button type="button" class="vw-prev" aria-label="이전 사진">' + ICON.left + '</button>' +
      '<span class="vw-count"></span>' +
      '<button type="button" class="vw-next" aria-label="다음 사진">' + ICON.right + '</button></div>' +
    '</div>' +
    '<div class="vw-info" aria-live="polite"></div>';
  document.body.appendChild(vw);
  var flyer = $(".vw-flyer", vw), fImg = $("img", flyer), vInfo = $(".vw-info", vw);
  var vItems = [], vIdx = 0, vLast = null, vBusy = false;

  function pad2(n) { return (n < 10 ? "0" : "") + n; }

  /* 보여 줄 항목 하나 = { thumb: 화면에 있는 작은 사진, src, alt, card, key } */
  function entryFromImg(img) {
    var card = img.closest("[data-fav]") || img.closest("article") || img.closest("li") || img.parentNode;
    return { thumb: img, src: img.currentSrc || img.src, alt: img.alt, card: card, key: card.getAttribute("data-fav") };
  }
  function entryFromKey(key) {
    var it = Fav.find(key);
    return { thumb: null, src: it.img, alt: it.area, card: null, key: key };
  }

  function infoOf(en) {
    var card = en.card, key = en.key, item = key ? Fav.find(key) : null, isFood = key && key.indexOf("food:") === 0;
    var fid = card && card.getAttribute("data-fest");
    if (fid) {
      var F = D.festivals.filter(function (f) { return f.id === fid; })[0];
      var when = F.months.length > 1 ? F.months[0] + "~" + F.months[F.months.length - 1] + "월" : F.months[0] + "월";
      return '<p class="vw-eyebrow st">' + pad2(vIdx + 1) + ' — ' + D.seasonName[F.season] + ' 축제<span>' + when + '</span></p>' +
        '<h2 class="vw-title st">' + esc(F.name) + '</h2>' +
        '<p class="vw-sub st">' + esc(F.place) + '</p>' +
        '<p class="vw-desc st">' + esc(F.desc) + '</p>' +
        '<span class="vw-rule"></span><dl class="vw-specs">' +
        [["시기", when], ["장소", F.place], ["볼거리", F.spot || "-"], ["계절", D.seasonName[F.season]]].map(function (x) {
          return '<div class="st"><dt>' + x[0] + '</dt><dd>' + esc(x[1]) + '</dd></div>';
        }).join("") + '</dl>' +
        '<p class="vw-note st">개최 날짜는 해마다 조금씩 달라져요. 떠나기 전 공식 누리집에서 확인하세요.</p><div class="vw-actions st"></div>';
    }
    var h = card && card.querySelector("h3");
    var title = item ? item.name : (h ? h.childNodes[0].textContent.trim() : en.alt);
    var descEl = card && card.querySelector(".card-body > p, .season-body > p");
    var desc = item && item.desc ? item.desc : (descEl ? descEl.textContent : "");
    var labelEl = card && card.querySelector("figure .tag");
    var label = labelEl ? labelEl.textContent : (item ? (isFood ? D.catName[item.cat] : D.tagName[item.tags[0]]) : "");
    var specs = [];
    if (item) {
      specs.push(["지역", D.regions[item.region].name]);
      specs.push(["위치", item.area]);
      if (isFood) specs.push(["분류", D.catName[item.cat]]);
      if (item.seasons) specs.push(["좋은 계절", item.seasons.length === 4 ? "사계절" : item.seasons.map(function (s) { return D.seasonName[s]; }).join("·")]);
      if (item.tags) specs.push(["테마", item.tags.slice(0, 3).map(function (t) { return D.tagName[t]; }).join(", ")]);
    }
    if (card) $all(".card-meta li", card).forEach(function (li, i) { if (i > 0 || !item) specs.push(["참고", li.textContent]); });
    var where = card && card.querySelector(".flip-back .where");
    if (where) specs.push(["추천", where.textContent.replace(/^추천\s*:\s*/, "")]);
    var eyebrow = pad2(vIdx + 1) + " — " + (item ? D.regions[item.region].name : (label || "계절"));
    var link = "";
    if (item && !isFood && !/regions\.html/.test(location.pathname)) link = "regions.html#place-" + item.id;
    if (item && isFood && !/food\.html/.test(location.pathname)) link = "food.html#food-" + item.id;
    return '<p class="vw-eyebrow st">' + esc(eyebrow) + (label ? '<span>' + esc(label) + '</span>' : "") + '</p>' +
      '<h2 class="vw-title st">' + esc(title) + '</h2>' +
      '<p class="vw-sub st">' + esc(en.alt) + '</p>' +
      (desc ? '<p class="vw-desc st">' + esc(desc) + '</p>' : "") +
      (specs.length ? '<span class="vw-rule"></span><dl class="vw-specs">' + specs.slice(0, 5).map(function (s) {
        return '<div class="st"><dt>' + esc(s[0]) + '</dt><dd>' + esc(s[1]) + '</dd></div>';
      }).join("") + '</dl>' : "") +
      '<div class="vw-actions st">' + (link ? '<a class="vw-more" href="' + link + '">페이지에서 보기</a>' : "") + '</div>';
  }

  /* 설명 글을 한 줄씩 올리기 */
  function revealInfo(delay) {
    var parts = $all(".st", vInfo), rule = $(".vw-rule", vInfo);
    if (reduceMotion() || !vInfo.animate) { parts.forEach(function (p) { p.style.opacity = 1; }); if (rule) rule.style.transform = "none"; return; }
    parts.forEach(function (p, i) {
      p.animate([{ opacity: 0, transform: "translateY(36px)" }, { opacity: 1, transform: "none" }],
        { duration: 900, delay: delay + i * 70, easing: EASE, fill: "both" });
    });
    if (rule) rule.animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], { duration: 1000, delay: delay + 240, easing: EASE, fill: "both" });
  }
  function hideInfo(dur) {
    $all(".st, .vw-rule", vInfo).forEach(function (p) {
      p.getAnimations().forEach(function (a) { a.cancel(); });
      if (p.animate) p.animate([{ opacity: 1 }, { opacity: 0, transform: "translateY(-12px)" }], { duration: dur, easing: "ease-in", fill: "forwards" });
    });
  }

  function fill(i) {
    vIdx = (i + vItems.length) % vItems.length;
    var en = vItems[vIdx];
    fImg.src = en.src;
    fImg.alt = en.alt;
    vInfo.innerHTML = infoOf(en);
    var act = $(".vw-actions", vInfo);
    if (en.key && act) {
      var fb = favButton(en.key);
      fb.classList.add("vw-fav");
      fb.insertAdjacentHTML("beforeend", "<span>즐겨찾기</span>");
      act.insertBefore(fb, act.firstChild);
    }
    $(".vw-count", vw).textContent = pad2(vIdx + 1) + " / " + pad2(vItems.length);
    var one = vItems.length < 2;
    $(".vw-prev", vw).hidden = one; $(".vw-next", vw).hidden = one;
  }

  function rectOf(e) { var r = e.getBoundingClientRect(); return { left: r.left + "px", top: r.top + "px", width: r.width + "px", height: r.height + "px" }; }
  function radiusOf(e) { return getComputedStyle(e.closest("figure") || e).borderTopLeftRadius; }
  function onScreen(e) { if (!e) return false; var r = e.getBoundingClientRect(); return r.width > 0 && r.bottom > 0 && r.top < innerHeight; }

  function openViewer(entries, index) {
    if (vBusy || !entries.length) return;
    vItems = entries;
    vLast = document.activeElement;
    fill(index);
    vw.hidden = false;
    document.body.classList.add("no-scroll");
    var thumb = vItems[vIdx].thumb;
    if (reduceMotion() || !flyer.animate) { vw.classList.add("open"); revealInfo(0); $(".vw-back", vw).focus({ preventScroll: true }); return; }
    vBusy = true;
    var fly;
    if (onScreen(thumb)) {
      var from = rectOf(thumb);
      thumb.style.visibility = "hidden";
      fly = flyer.animate([
        { left: from.left, top: from.top, width: from.width, height: from.height, borderRadius: radiusOf(thumb) },
        { left: "0px", top: "0px", width: innerWidth + "px", height: innerHeight + "px", borderRadius: "0px" }
      ], { duration: 1000, easing: EASE, fill: "both" });
    } else {
      fly = flyer.animate([{ opacity: 0, transform: "scale(.92)" }, { opacity: 1, transform: "none" }], { duration: 800, easing: EASE, fill: "both" });
    }
    fImg.animate([{ transform: "scale(1.12)" }, { transform: "scale(1)" }], { duration: 1400, easing: EASE, fill: "both" });
    $(".vw-shade", vw).animate([{ opacity: 0 }, { opacity: 1 }], { duration: 700, delay: 350, easing: "ease", fill: "both" });
    $(".vw-top", vw).animate([{ opacity: 0, transform: "translateY(-14px)" }, { opacity: 1, transform: "none" }], { duration: 700, delay: 550, easing: EASE, fill: "both" });
    revealInfo(450);
    fly.onfinish = function () {
      vw.classList.add("open"); vBusy = false;
      if (thumb) thumb.style.visibility = "";
      $(".vw-back", vw).focus({ preventScroll: true });
    };
  }

  function closeViewer() {
    if (vBusy || vw.hidden) return;
    var thumb = vItems[vIdx].thumb;
    var done = function () {
      vw.hidden = true; vw.classList.remove("open"); vBusy = false;
      if (thumb) thumb.style.visibility = "";
      vw.getAnimations({ subtree: true }).forEach(function (a) { a.cancel(); });
      if (!$(".sheet.open")) document.body.classList.remove("no-scroll");
      if (vLast) vLast.focus({ preventScroll: true });
    };
    if (reduceMotion() || !flyer.animate) { done(); return; }
    vBusy = true;
    hideInfo(260);
    $(".vw-top", vw).animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250, fill: "forwards" });
    $(".vw-shade", vw).animate([{ opacity: 1 }, { opacity: 0 }], { duration: 450, delay: 100, fill: "forwards" });
    if (onScreen(thumb)) {
      thumb.style.visibility = "hidden";
      var to = rectOf(thumb);
      fImg.getAnimations().forEach(function (a) { a.cancel(); });
      flyer.getAnimations().forEach(function (a) { a.cancel(); });
      flyer.animate([
        { left: "0px", top: "0px", width: innerWidth + "px", height: innerHeight + "px", borderRadius: "0px" },
        { left: to.left, top: to.top, width: to.width, height: to.height, borderRadius: radiusOf(thumb) }
      ], { duration: 800, delay: 120, easing: EASE, fill: "both" }).onfinish = done;
    } else {
      flyer.getAnimations().forEach(function (a) { a.cancel(); });
      flyer.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "scale(.96)" }], { duration: 450, easing: "ease", fill: "both" }).onfinish = done;
    }
  }

  function step(d) {
    if (vBusy || vItems.length < 2) return;
    if (reduceMotion() || !flyer.animate) { fill(vIdx + d); revealInfo(0); return; }
    vBusy = true;
    hideInfo(220);
    var shift = d > 0 ? -60 : 60;
    fImg.getAnimations().forEach(function (a) { a.cancel(); });
    fImg.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateX(" + shift + "px) scale(1.03)" }],
      { duration: 320, easing: "ease-in", fill: "forwards" }).onfinish = function () {
      fill(vIdx + d);
      var show = function () {
        fImg.getAnimations().forEach(function (a) { a.cancel(); });
        fImg.animate([{ opacity: 0, transform: "translateX(" + (-shift) + "px) scale(1.08)" }, { opacity: 1, transform: "none" }],
          { duration: 1000, easing: EASE, fill: "both" });
        revealInfo(120);
        setTimeout(function () { vBusy = false; }, 450);
      };
      if (fImg.complete) show(); else fImg.onload = function () { fImg.onload = null; show(); };
    };
  }

  /* 다른 곳(지도, 즐겨찾기 목록)에서 부르는 입구 : 키 목록, 시작 번호, 눌린 사진 */
  window.KTGOpenDetail = function (keys, index, thumb) {
    var entries = keys.filter(function (k) { return !!Fav.find(k); }).map(entryFromKey);
    if (!entries.length) return;
    index = Math.max(0, Math.min(index, entries.length - 1));
    if (thumb) entries[index].thumb = thumb;
    openViewer(entries, index);
  };

  function bindZoom(img) {
    if (img.classList.contains("zoomable")) return;
    img.classList.add("zoomable");
    img.setAttribute("tabindex", "0");
    img.setAttribute("role", "button");
    img.setAttribute("aria-label", img.alt + " 자세히 보기");
    var open = function () {
      if (!img.classList.contains("zoomable")) return;
      var inFest = !!img.closest(".fest-grid");
      var list = $all(".zoomable").filter(function (x) { return (x.offsetParent !== null || x === img) && !!x.closest(".fest-grid") === inFest; });
      openViewer(list.map(entryFromImg), list.indexOf(img));
    };
    img.addEventListener("click", open);
    img.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } });
  }
  window.KTGBindZoom = bindZoom;
  $all(".card figure img, .season figure img, .flip-front img").forEach(bindZoom);
  $(".vw-back", vw).addEventListener("click", closeViewer);
  $(".vw-prev", vw).addEventListener("click", function () { step(-1); });
  $(".vw-next", vw).addEventListener("click", function () { step(1); });
  vInfo.addEventListener("click", function (e) { if (e.target.closest(".vw-more")) { vw.hidden = true; document.body.classList.remove("no-scroll"); } });
  document.addEventListener("keydown", function (e) {
    if (vw.hidden) return;
    if (e.key === "Escape") closeViewer();
    if (e.key === "ArrowLeft") step(-1);
    if (e.key === "ArrowRight") step(1);
  });
  addEventListener("resize", function () { if (!vw.hidden && !vBusy) flyer.getAnimations().forEach(function (a) { a.cancel(); }); });
  /* 휴대폰: 좌우로 밀어서 넘기기 */
  var tx = null;
  vw.addEventListener("touchstart", function (e) { tx = e.touches[0].clientX; }, { passive: true });
  vw.addEventListener("touchend", function (e) {
    if (tx === null) return;
    var dx = e.changedTouches[0].clientX - tx;
    if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1);
    tx = null;
  });

  /* ---------- 8. 스크롤 효과 ---------- */
  var reduce = window.KTGReduceMotion();

  /* 읽기 진행 바 + 맨 위로 버튼 */
  var bar = el("div", { class: "progress-bar", "aria-hidden": "true" });
  document.body.appendChild(bar);
  var toTop = $(".to-top");
  function onScroll() {
    var h = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = "scaleX(" + (h > 0 ? scrollY / h : 0) + ")";
    if (toTop) toTop.classList.toggle("show", scrollY > 500);
  }
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* 등장 효과 */
  var revealTargets = $all(".card, .intro-item, .season, .app, .timeline li, .data-table, .faq details, .cta-banner a, .flip, .section-head, .reveal");
  if ("IntersectionObserver" in window && !reduce) {
    revealTargets.forEach(function (t) { t.classList.add("reveal"); });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          var t = en.target;
          t.classList.add("in"); io.unobserve(t);
          /* 등장이 끝나면 지연값을 지워서 마우스 올림 반응이 늦지 않게 */
          setTimeout(function () { t.style.transitionDelay = ""; t.classList.add("done"); }, 900);
        }
      });
    }, { rootMargin: "0px 0px -8% 0px" });
    revealTargets.forEach(function (t, i) {
      t.style.transitionDelay = (i % 3) * 70 + "ms";
      io.observe(t);
    });
  }

  /* 숫자 카운트 */
  var counters = $all("[data-count]");
  function countUp(elm) {
    var end = parseFloat(elm.getAttribute("data-count")), start = null, dur = 1200;
    if (reduce) { elm.textContent = end; return; }
    function step(ts) {
      if (!start) start = ts;
      var p = Math.min((ts - start) / dur, 1);
      elm.textContent = Math.round(end * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  if ("IntersectionObserver" in window) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { countUp(en.target); cio.unobserve(en.target); } });
    }, { threshold: 0.6 });
    counters.forEach(function (c) { cio.observe(c); });
  }

  /* ---------- 9. 음식 카드 : 뒤집기 대신 사진 누르면 자세히 보기 ---------- */
  $all(".flip").forEach(function (card) { card.removeAttribute("tabindex"); card.classList.add("flat"); });

  /* ---------- 10. 주소 #으로 들어온 항목 강조 ---------- */
  function flashHash() {
    if (!/^#(place|food|fest)-[a-z-]+$/.test(location.hash)) return;
    var t;
    try { t = document.querySelector(decodeURIComponent(location.hash)); } catch (e) { return; }
    if (!t) return;
    var tab = t.closest(".tab-panel");
    var all = $("#tab-all");
    if (tab && all && !all.checked) all.checked = true;
    setTimeout(function () {
      t.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
      t.classList.remove("flash"); void t.offsetWidth; t.classList.add("flash");
    }, 120);
  }
  addEventListener("hashchange", flashHash);
  addEventListener("load", flashHash);

  /* ---------- 11. 웹앱 (웹 서버에서 열었을 때만) ---------- */
  if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) {
    /* updateViaCache none : sw.js를 브라우저 캐시 없이 매번 확인해서 새 버전을 바로 알아챔 */
    /* 새 서비스 워커가 들어왔는데 지금 화면이 예전 버전이면 새로고침을 권함 */
    var hadController = !!navigator.serviceWorker.controller, told = false;
    navigator.serviceWorker.addEventListener("message", function (e) {
      var v = e.data && e.data.version;
      if (told || typeof v !== "string" || !/^\d+\.\d+\.\d+$/.test(v) || v === VERSION) return;
      told = true;
      toast("새 버전이 나왔어요 (v" + v + ")", { text: "새로고침", onClick: function () { location.reload(); } });
    });
    navigator.serviceWorker.addEventListener("controllerchange", function () {
      if (!hadController) { hadController = true; return; }
      if (navigator.serviceWorker.controller) navigator.serviceWorker.controller.postMessage("version");
    });
    addEventListener("load", function () {
      navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).then(function (reg) { reg.update(); }).catch(function () {});
    });
  }
})();
