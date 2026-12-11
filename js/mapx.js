/* =========================================================
   요기조기 - 지도 여행 (map.html)
   전국 지도 → 권역으로 확대 → 여행지 사진으로 들어가는 3단계 화면
   - 지도는 SVG 하나를 viewBox로 확대·이동해서 글자와 선이 끝까지 선명합니다.
   - 주소 뒤 #gangwon, #gangwon/seoraksan 으로 바로 들어갈 수 있고 뒤로 가기도 됩니다.
   ========================================================= */
(function () {
  "use strict";
  var D = window.KTG, MAP = window.KOREA_MAP, U = window.KTGUtil;
  var root = document.querySelector(".mapx");
  if (!root || !D || !MAP || !U) return;
  var $ = U.$, $all = U.$all, esc = U.esc;

  var stageEl = $(".mx-stage"), tilt = $(".mx-tilt"), svg = $(".mx-map"), card = $(".mx-card"),
      panel = $(".mx-panel"), hint = $(".mx-hint"), placeEl = $(".mx-place"), photo = $(".mx-photo img");
  var NS = "http://www.w3.org/2000/svg";
  var reduce = function () { return window.KTGReduceMotion ? window.KTGReduceMotion() : false; };

  /* ---------- 데이터 정리 ---------- */
  var ORDER = ["seoul", "gangwon", "chungcheong", "jeolla", "gyeongsang", "jeju"];
  var EN = { seoul: "SEOUL · GYEONGGI", gangwon: "GANGWON", chungcheong: "CHUNGCHEONG", jeolla: "JEOLLA", gyeongsang: "GYEONGSANG", jeju: "JEJU" };
  var PREFIX = { "서울": "seoul", "경기": "seoul", "인천": "seoul", "강원": "gangwon", "충북": "chungcheong", "충남": "chungcheong", "대전": "chungcheong", "세종": "chungcheong",
    "전북": "jeolla", "전남": "jeolla", "광주": "jeolla", "경북": "gyeongsang", "경남": "gyeongsang", "부산": "gyeongsang", "대구": "gyeongsang", "울산": "gyeongsang", "제주": "jeju" };
  function pt(o) { var p = D.project(o.lat, o.lon); return { x: p[0], y: p[1] }; }
  var R = Object.create(null);  /* #__proto__ 같은 주소로 들어와도 안전하게 */
  ORDER.forEach(function (k, i) {
    R[k] = { key: k, no: i + 1, name: D.regions[k].name, desc: D.regions[k].desc,
      places: D.places.filter(function (p) { return p.region === k; }),
      foods: D.foods.filter(function (f) { return f.region === k; }),
      fests: (D.festivals || []).filter(function (f) { return PREFIX[String(f.place || "").split(" ")[0]] === k; }) };
  });
  function placeById(id) { for (var i = 0; i < D.places.length; i++) if (D.places[i].id === id) return D.places[i]; return null; }

  /* ---------- 지도 그리기 ---------- */
  var land = "", depth = "", shore = "", anchors = "", lights = "";
  ORDER.forEach(function (k) {
    var areas = MAP.areas.filter(function (a) { return a.group === k; });
    var plain = areas.map(function (a) { return '<path d="' + a.d + '"/>'; }).join("");
    /* 권역마다 색 : 땅(lp) 위에 빛 그라데이션(sh)을 한 겹 덮어 입체감 */
    land += '<g class="mx-r" data-r="' + k + '" tabindex="0" role="button" aria-label="' + esc(R[k].name) + ' 권역 둘러보기">' +
      areas.map(function (a) { return '<path class="lp" d="' + a.d + '"/>'; }).join("") +
      areas.map(function (a) { return '<path class="sh" d="' + a.d + '"/>'; }).join("") + '</g>';
    depth += '<g data-r="' + k + '">' + plain + '</g>';
    shore += plain;
  });
  D.places.forEach(function (p) {
    var q = pt(p);
    anchors += '<circle class="mx-a" data-p="' + p.id + '" cx="' + q.x.toFixed(1) + '" cy="' + q.y.toFixed(1) + '" r="0.6"/>';
    lights += '<g class="mx-light"><circle class="halo" cx="' + q.x.toFixed(1) + '" cy="' + q.y.toFixed(1) + '" r="9"/><circle cx="' + q.x.toFixed(1) + '" cy="' + q.y.toFixed(1) + '" r="3.2"/></g>';
  });
  svg.innerHTML =
    /* 빛 : 왼쪽 위에서 비추는 느낌 (나라 전체에 하나로 이어지게 지도 좌표 기준) */
    '<defs><linearGradient id="mxShade" gradientUnits="userSpaceOnUse" x1="60" y1="40" x2="470" y2="640">' +
    '<stop offset="0" stop-color="#fff" stop-opacity="0.38"/><stop offset="0.45" stop-color="#fff" stop-opacity="0"/>' +
    '<stop offset="1" stop-color="#000" stop-opacity="0.16"/></linearGradient></defs>' +
    '<g class="mx-sea" aria-hidden="true"><text x="485" y="280">동해</text><text x="45" y="320">서해</text><text x="330" y="545">남해</text></g>' +
    /* 두께 : 같은 모양을 아래로 몇 겹 깔아서 지도가 떠 있는 판처럼 보이게 */
    /* 얕은 바다 : 해안을 따라 밝은 띠 */
    '<g class="mx-shore" aria-hidden="true">' + shore + '</g>' +
    '<g class="mx-depth" aria-hidden="true"><g class="d3">' + depth + '</g><g class="d2">' + depth + '</g><g class="d1">' + depth + '</g></g>' +
    '<g class="mx-land">' + land + '</g>' +
    '<g class="mx-lights" aria-hidden="true">' + lights + '</g>' +
    '<text class="mx-isle" x="521" y="119" aria-hidden="true">울릉도</text>' +
    '<g class="mx-anchors" aria-hidden="true">' + anchors + '</g>';

  /* 권역별 영역 (확대할 범위) : 권역 육지 전체 + 여유 (인천 먼 섬은 빼고 계산) */
  ORDER.forEach(function (k) {
    var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    $all('.mx-r[data-r="' + k + '"] path.lp', svg).forEach(function (path, i) {
      var area = MAP.areas.filter(function (a) { return a.group === k; })[i];
      if (area && area.id === "incheon") return;
      var b = path.getBBox();
      x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y); x1 = Math.max(x1, b.x + b.width); y1 = Math.max(y1, b.y + b.height);
    });
    var pad = Math.max(x1 - x0, y1 - y0) * 0.12;
    R[k].box = { x: x0 - pad, y: y0 - pad, w: x1 - x0 + pad * 2, h: y1 - y0 + pad * 2 };
    var xs = R[k].places.map(function (p) { return pt(p).x; }), ys = R[k].places.map(function (p) { return pt(p).y; });
    R[k].cx = xs.reduce(function (s, v) { return s + v; }, 0) / xs.length;
    R[k].cy = ys.reduce(function (s, v) { return s + v; }, 0) / ys.length;
  });
  /* 화면에 꽉 차게 맞출 때 쓸 윤곽 점 (권역마다 경계선을 따라 점을 찍어 둠) */
  var ALLPTS = [];
  ORDER.forEach(function (k) {
    var pts = [];
    $all('.mx-r[data-r="' + k + '"] path.lp', svg).forEach(function (path, i) {
      var area = MAP.areas.filter(function (a) { return a.group === k; })[i];
      var len = path.getTotalLength(), n = Math.max(12, Math.min(60, Math.round(len / 25)));
      for (var j = 0; j < n; j++) {
        var q = path.getPointAtLength(len * j / n);
        /* 인천 먼 섬과 울릉도는 권역 확대 범위에서 빼서 본토가 크게 보이게 */
        if (!(area && area.id === "incheon") && q.x < 480) pts.push({ x: q.x, y: q.y });
        ALLPTS.push({ x: q.x, y: q.y });
      }
    });
    R[k].pts = pts;
  });

  /* 권역 이름표를 붙일 기준점 */
  ORDER.forEach(function (k) {
    var c = document.createElementNS(NS, "circle");
    c.setAttribute("class", "mx-ra"); c.setAttribute("data-r", k);
    c.setAttribute("cx", R[k].cx.toFixed(1)); c.setAttribute("cy", R[k].cy.toFixed(1)); c.setAttribute("r", "0.6");
    svg.querySelector(".mx-anchors").appendChild(c);
  });

  /* 권역 이름표 (휴대폰 전국 화면 : 마우스를 올릴 수 없으니 이름을 보여 주고 한 번에 들어가게) */
  var NAMEPOS = { seoul: [160, 133], gangwon: [276, 112], chungcheong: [182, 244], jeolla: [158, 402], gyeongsang: [306, 318], jeju: [111, 612] };
  ORDER.forEach(function (k) {
    var c = document.createElementNS(NS, "circle");
    c.setAttribute("class", "mx-na"); c.setAttribute("data-r", k);
    c.setAttribute("cx", NAMEPOS[k][0]); c.setAttribute("cy", NAMEPOS[k][1]); c.setAttribute("r", "0.6");
    svg.querySelector(".mx-anchors").appendChild(c);
  });
  var nameBox = document.createElement("div");
  nameBox.className = "mx-names";
  nameBox.innerHTML = ORDER.map(function (k) { return '<button type="button" class="mx-name" data-r="' + k + '" tabindex="-1">' + esc(R[k].name) + '</button>'; }).join("");
  stageEl.appendChild(nameBox);
  function placeNames() {
    if (state.stage !== "nation" || !isNarrow()) return;
    $all(".mx-name", nameBox).forEach(function (b) {
      var q = screenOf('.mx-na[data-r="' + b.getAttribute("data-r") + '"]');
      if (q) { b.style.left = q.x + "px"; b.style.top = q.y + "px"; }
    });
  }
  nameBox.addEventListener("click", function (e) { var b = e.target.closest(".mx-name"); if (b) go("#" + b.getAttribute("data-r")); });

  /* 여행지 핀 (HTML 버튼 : 확대해도 크기가 그대로) */
  var pinBox = document.createElement("div");
  pinBox.className = "mx-pins";
  pinBox.innerHTML = D.places.map(function (p) {
    return '<button type="button" class="mx-pin" data-p="' + p.id + '" data-r="' + p.region + '" tabindex="-1"><i aria-hidden="true"></i><span>' + esc(p.name) + '</span></button>';
  }).join("");
  stageEl.appendChild(pinBox);

  /* ---------- 카메라 (viewBox) ---------- */
  var FULL = { x: -10, y: -10, w: 544, h: 651 };
  var vb = { x: 0, y: 0, w: 524, h: 631 }, anim = null;
  function size() { var r = stageEl.getBoundingClientRect(); return { w: r.width, h: r.height }; }
  function isNarrow() { return innerWidth <= 760; }
  function headerH() { var h = document.querySelector(".site-header"); return h ? h.getBoundingClientRect().height : 70; }
  /* 화면 중 지도가 보일 칸 (오른쪽 창, 아래 창, 위 헤더를 빼고) */
  function freeArea(withPanel) {
    var s = size(), top = headerH() + 14, left = 16, right = s.w - 16, bottom = s.h - (withPanel ? 20 : 58);
    if (withPanel) {
      if (isNarrow()) bottom = s.h * 0.5 - 6;
      else right = s.w - Math.min(400, s.w * 0.36) - 32;
    }
    return { x: left, y: top, w: right - left, h: bottom - top, sw: s.w, sh: s.h };
  }
  function fitRect(rect, area) {
    var s = Math.min(area.w / rect.w, area.h / rect.h);
    var cx = rect.x + rect.w / 2, cy = rect.y + rect.h / 2;
    return { x: cx - (area.x + area.w / 2) / s, y: cy - (area.y + area.h / 2) / s, w: area.sw / s, h: area.sh / s };
  }
  /* 지도 판 기울기 : 단계마다 (휴대폰은 덜 기울임) */
  function tiltFor(stage) {
    var m = isNarrow();
    var T = m ? { nation: [28, -6, 1], region: [16, -2, 1], place: [8, 0, 1.08] } : { nation: [40, -9, 1], region: [22, -3, 1], place: [8, 0, 1.1] };
    var t = T[stage] || T.nation;
    return { p: m ? 1100 : 1600, rx: t[0], rz: t[1], s: t[2] };
  }
  function applyTilt(stage) {
    var t = tiltFor(stage);
    tilt.style.transform = "perspective(" + t.p + "px) rotateX(" + t.rx + "deg) rotateZ(" + t.rz + "deg) scale(" + t.s + ")";
  }
  /* 지도 위 점이 기울인 뒤 화면 어디에 오는지 계산 (CSS 3D 변환과 같은 식) */
  function proj(u, v, t, S) {
    var sc = S.w / v.w, x = ((u.x - v.x) * sc - S.w / 2) * t.s, y = ((u.y - v.y) * sc - S.h / 2) * t.s;
    var rz = t.rz * Math.PI / 180, rx = t.rx * Math.PI / 180;
    var x1 = x * Math.cos(rz) - y * Math.sin(rz), y1 = x * Math.sin(rz) + y * Math.cos(rz);
    var y2 = y1 * Math.cos(rx), z2 = y1 * Math.sin(rx), f = t.p / (t.p - z2);
    return { x: S.w / 2 + x1 * f, y: S.h / 2 + y2 * f };
  }
  function projBox(pts, v, t, S) {
    var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    pts.forEach(function (u) { var q = proj(u, v, t, S); x0 = Math.min(x0, q.x); y0 = Math.min(y0, q.y); x1 = Math.max(x1, q.x); y1 = Math.max(y1, q.y); });
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  }
  /* 기울인 상태에서 점들이 정해진 칸에 꽉 차도록 viewBox를 찾음 (몇 번 고쳐 가며 맞춤) */
  function fit3D(pts, area, stage, fill, alignRight) {
    fill = fill || 1;
    var t = tiltFor(stage), S = { w: area.sw, h: area.sh };
    var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    pts.forEach(function (u) { x0 = Math.min(x0, u.x); y0 = Math.min(y0, u.y); x1 = Math.max(x1, u.x); y1 = Math.max(y1, u.y); });
    var v = fitRect({ x: x0, y: y0, w: Math.max(x1 - x0, 1), h: Math.max(y1 - y0, 1) }, area);
    var rz = t.rz * Math.PI / 180, rx = t.rx * Math.PI / 180;
    for (var i = 0; i < 8; i++) {
      var P = projBox(pts, v, t, S), k = Math.min(area.w * fill / P.w, area.h * fill / P.h);
      var cx = v.x + v.w / 2, cy = v.y + v.h / 2, w = v.w / k, h = v.h / k;
      v = { x: cx - w / 2, y: cy - h / 2, w: w, h: h };
      P = projBox(pts, v, t, S);
      var dx = area.x + area.w / 2 - (P.x + P.w / 2), dy = (area.y + area.h / 2 - (P.y + P.h / 2)) / Math.cos(rx), sc = S.w / v.w * t.s;
      v.x -= (dx * Math.cos(rz) + dy * Math.sin(rz)) / sc;
      v.y -= (-dx * Math.sin(rz) + dy * Math.cos(rz)) / sc;
    }
    /* 권역이 좁고 길쭉해서 옆이 남으면, 오른쪽 안내 창 쪽으로 붙여서 가운데가 비지 않게 */
    if (alignRight) {
      var Q = projBox(pts, v, t, S), gap = (area.x + area.w - 90) - (Q.x + Q.w), sc2 = S.w / v.w * t.s;
      if (gap > 0) { v.x -= gap * Math.cos(rz) / sc2; v.y += gap * Math.sin(rz) / sc2; }
    }
    return v;
  }
  function square(p, z) { var q = pt(p); return [{ x: q.x - z / 2, y: q.y - z / 2 }, { x: q.x + z / 2, y: q.y - z / 2 }, { x: q.x - z / 2, y: q.y + z / 2 }, { x: q.x + z / 2, y: q.y + z / 2 }]; }
  function target(stage) {
    if (stage === "nation") return fit3D(ALLPTS, freeArea(false), "nation", 0.96);
    if (stage === "region") return fit3D(R[state.region].pts, freeArea(true), "region", isNarrow() ? 0.7 : 0.6, !isNarrow());
    var p = placeById(state.place), r = R[p.region], z = Math.min(r.box.w, r.box.h) * 0.45;
    return fit3D(square(p, z), freeArea(true), "place");
  }

  function setVB(v) {
    vb = v;
    svg.setAttribute("viewBox", v.x.toFixed(2) + " " + v.y.toFixed(2) + " " + v.w.toFixed(2) + " " + v.h.toFixed(2));
    /* 가까이 갈수록 두께가 너무 두꺼워지지 않게 */
    svg.style.setProperty("--dz", Math.pow(v.w / 544, 0.65).toFixed(3));
    svg.style.setProperty("--fs", (v.w / Math.max(1, stageEl.clientWidth)).toFixed(4));
    placePins();
  }
  function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function fly(to, ms, done) {
    if (anim) cancelAnimationFrame(anim.raf);
    if (reduce() || !ms) { setVB(to); if (done) done(); return; }
    var from = vb, t0 = performance.now();
    anim = { raf: 0 };
    (function step(now) {
      var t = Math.min(1, (now - t0) / ms), e = ease(t);
      setVB({ x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e, w: from.w + (to.w - from.w) * e, h: from.h + (to.h - from.h) * e });
      if (t < 1) anim.raf = requestAnimationFrame(step); else { anim = null; if (done) done(); }
    })(t0);
  }
  /* 기울인 지도 위 점의 실제 화면 위치 */
  function screenOf(sel) {
    var n = svg.querySelector(sel); if (!n) return null;
    var r = n.getBoundingClientRect(), s = stageEl.getBoundingClientRect();
    return { x: r.left + r.width / 2 - s.left, y: r.top + r.height / 2 - s.top };
  }
  function placePins() {
    if (state.stage === "nation") { placeNames(); return; }
    var list = [], fa = freeArea(true), W = isNarrow() ? stageEl.clientWidth : fa.x + fa.w + 16;
    $all(".mx-pin", pinBox).forEach(function (b) {
      if (b.getAttribute("data-r") !== state.region) return;
      var q = screenOf('.mx-a[data-p="' + b.getAttribute("data-p") + '"]');
      if (!q) return;
      b.style.left = q.x + "px"; b.style.top = q.y + "px";
      var left = q.x > W - 190;
      b.classList.toggle("to-left", left);
      list.push({ b: b, q: q, left: left });
    });
    /* 이름표끼리 겹치면 아래쪽 것을 조금 내림 */
    list.sort(function (a, c) { return a.q.y - c.q.y; });
    var placed = [];
    list.forEach(function (o) {
      var sp = o.b.querySelector("span"), w = sp.offsetWidth, h = sp.offsetHeight;
      var x0 = o.left ? o.q.x - 17 - w : o.q.x + 17, x1 = x0 + w, y = o.q.y - h / 2, dy = 0;
      placed.forEach(function (p) { if (x0 < p.x1 && x1 > p.x0 && Math.abs(y + dy - p.y) < h + 4) dy = p.y + h + 4 - y; });
      sp.style.transform = dy ? "translateY(" + Math.round(dy) + "px)" : "";
      placed.push({ x0: x0, x1: x1, y: y + dy });
    });
  }

  /* ---------- 상태 ---------- */
  var state = { stage: "nation", region: null, place: null };
  var statusEl = document.getElementById("mx-status"), viaKey = false;
  function say(t) { if (statusEl) statusEl.textContent = t; }
  function setStage(s) {
    state.stage = s;
    stageEl.setAttribute("data-stage", s);
    document.body.setAttribute("data-mx", s);
    applyTilt(s);
    if (typeof trackPins === "function") trackPins(1400);
  }

  /* 1단계 : 전국 */
  function toNation(ms) {
    hideCard(); closePlace(true);
    setStage("nation");
    $all(".mx-r, .mx-depth [data-r]", svg).forEach(function (g) { g.classList.remove("on", "dim"); });
    $all(".mx-pin", pinBox).forEach(function (b) { b.classList.remove("show"); b.tabIndex = -1; });
    panel.classList.remove("open");
    setTimeout(function () { if (state.stage === "nation") panel.hidden = true; }, 400);
    hint.hidden = false;
    say("전국 지도. 권역을 골라 주세요");
    state.region = null; state.place = null;
    fly(target("nation"), ms == null ? 1100 : ms);
  }

  /* 2단계 : 권역 */
  function toRegion(k, ms) {
    if (ORDER.indexOf(k) < 0) return;
    var r = R[k];
    hideCard(); closePlace(state.stage === "place" && state.region === k ? false : true);
    var same = state.region === k && state.stage !== "nation";
    setStage("region"); state.region = k; state.place = null;
    $all(".mx-r, .mx-depth [data-r]", svg).forEach(function (g) {
      var on = g.getAttribute("data-r") === k;
      g.classList.toggle("on", on); g.classList.toggle("dim", !on);
    });
    $all(".mx-pin", pinBox).forEach(function (b) {
      var on = b.getAttribute("data-r") === k;
      b.classList.toggle("show", on); b.tabIndex = on ? 0 : -1;
    });
    hint.hidden = true;
    if (!same) renderPanel(r);
    panel.hidden = false;
    say(r.name + " 권역 지도. 여행지 " + r.places.length + "곳");
    if (viaKey) { viaKey = false; setTimeout(function () { var h = $(".mx-h", panel); if (h) h.focus({ preventScroll: true }); }, 700); }
    requestAnimationFrame(function () { panel.classList.add("open"); });
    fly(target("region"), ms == null ? 1200 : ms);
  }
  function renderPanel(r) {
    var foods = r.foods.map(function (f) {
      return '<button type="button" class="mx-food" data-f="' + f.id + '"><img src="' + f.img + '" alt="" loading="lazy"><span>' + esc(f.name) + '</span></button>';
    }).join("");
    var fests = r.fests.map(function (f) { return '<li><b>' + esc(f.name) + '</b><small>' + f.months.join("·") + '월 · ' + esc(f.place) + '</small></li>'; }).join("");
    panel.innerHTML =
      '<div class="mx-ph"><button type="button" class="mx-backbtn" data-act="nation" aria-label="전국 지도로 돌아가기">' +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>' +
      '<div class="mx-pt"><p class="mx-k">REGION 0' + r.no + ' · ' + EN[r.key] + '</p>' +
      '<h2 class="mx-h" id="mx-panel-title" tabindex="-1">' + esc(r.name) + '</h2></div></div>' +
      '<dl class="mx-stats"><div><dt>여행지</dt><dd>' + r.places.length + '</dd></div><div><dt>음식</dt><dd>' + r.foods.length + '</dd></div><div><dt>축제</dt><dd>' + r.fests.length + '</dd></div></dl>' +
      '<p class="mx-desc">' + esc(r.desc) + '</p>' +
      '<p class="mx-sub">가볼 곳</p>' +
      '<ul class="mx-list">' + r.places.map(function (p) {
        return '<li><button type="button" data-p="' + p.id + '"><i aria-hidden="true"></i><span><b>' + esc(p.name) + '</b><small>' + esc(p.area) + '</small></span><em aria-hidden="true">→</em></button></li>';
      }).join("") + '</ul>' +
      (foods ? '<p class="mx-sub">먹어 볼 것</p><div class="mx-foods">' + foods + '</div>' : "") +
      (fests ? '<p class="mx-sub">축제</p><ul class="mx-fests">' + fests + '</ul>' : "") +
      '<div class="mx-btns"><a class="mx-btn" href="regions.html#' + r.key + '">' + esc(r.name) + ' 여행지 자세히 보기</a></div>';
    panel.scrollTop = 0;
  }

  /* 3단계 : 여행지 사진 */
  var tabs = $(".mx-tabs"), acts = $(".mx-acts");
  function toPlace(id, ms) {
    var p = placeById(id); if (!p) return;
    if (state.stage !== "region" || state.region !== p.region) toRegion(p.region, state.stage === "nation" ? 0 : ms);
    var wasPlace = state.stage === "place";
    setStage("place"); state.place = id;
    var r = R[p.region];
    /* 핀 쪽으로 조금 더 다가감 */
    fly(target("place"), ms != null ? ms : wasPlace ? 0 : 900);
    fillPlace(p, wasPlace);
    if (!wasPlace) openPlace(p);
  }
  function fillPlace(p, swap) {
    var r = R[p.region];
    var set = function () {
      photo.src = p.img;
      photo.alt = p.name + " 사진";
      $(".mx-place-label").textContent = "REGION 0" + r.no + " · " + p.area;
      $(".mx-place-name").textContent = p.name;
      $(".mx-place-desc").textContent = p.desc || "";
      $(".mx-back").textContent = "← " + r.name + " 지도";
      tabs.innerHTML = r.places.map(function (o) {
        return '<button type="button" role="tab" data-p="' + o.id + '" aria-selected="' + (o.id === p.id) + '">' + esc(o.name) + '</button>';
      }).join("");
      acts.innerHTML = '<span class="mx-fav" data-fav="place:' + p.id + '"></span>' +
        '<button type="button" class="mx-more" data-p="' + p.id + '">자세히 보기</button>';
      if (window.KTGMountFav) window.KTGMountFav(acts);
      placeEl.classList.remove("kb"); void placeEl.offsetWidth; placeEl.classList.add("kb");
      say(p.name + " 사진. 왼쪽 오른쪽 화살표로 다른 여행지, Esc로 지도");
    };
    if (swap && !reduce()) {
      placeEl.classList.add("swap");
      setTimeout(function () { set(); placeEl.classList.remove("swap"); }, 320);
    } else set();
  }
  function revealFrom(p) {
    var s = screenOf('.mx-a[data-p="' + p.id + '"]') || { x: innerWidth / 2, y: innerHeight / 2 };
    placeEl.style.setProperty("--ox", Math.round(s.x) + "px");
    placeEl.style.setProperty("--oy", Math.round(s.y) + "px");
  }
  function openPlace(p) {
    placeEl.hidden = false;
    revealFrom(p);
    placeEl.classList.remove("open");
    void placeEl.offsetWidth;
    setTimeout(function () { placeEl.classList.add("open"); setTimeout(function () { var b = $(".mx-back"); if (b) b.focus({ preventScroll: true }); }, 500); }, reduce() ? 0 : 380);
  }
  function closePlace(instant) {
    if (placeEl.hidden) return;
    var p = placeById(state.place);
    if (p) revealFrom(p);
    placeEl.classList.remove("open");
    if (instant || reduce()) { placeEl.hidden = true; return; }
    setTimeout(function () { if (!placeEl.classList.contains("open")) placeEl.hidden = true; }, 700);
  }

  /* ---------- 권역 카드 (전국 화면에서 마우스를 올리면) ---------- */
  var cardFor = null;
  function showCard(k) {
    if (state.stage !== "nation") return;
    var r = R[k], s = screenOf('.mx-ra[data-r="' + k + '"]'); if (!s) return;
    cardFor = k;
    $all(".mx-r", svg).forEach(function (g) { g.classList.toggle("hover", g.getAttribute("data-r") === k); });
    card.innerHTML =
      '<p class="mx-ck">REGION 0' + r.no + '</p>' +
      '<div class="mx-cm"><b>' + r.places.length + '</b><span><strong>' + esc(r.name) + '</strong><small>여행지 ' + r.places.length + ' · 음식 ' + r.foods.length + ' · 축제 ' + r.fests.length + '</small></span></div>' +
      '<button type="button" class="mx-cgo" data-r="' + k + '">둘러보기 →</button>';
    card.hidden = false;
    var st = size(), w = card.offsetWidth, h = card.offsetHeight;
    var x = s.x + 26, y = s.y - h / 2;
    if (x + w > st.w - 12) x = s.x - w - 26;
    x = Math.max(12, x); y = Math.max(headerH() + 8, Math.min(st.h - h - 12, y));
    card.style.left = x + "px"; card.style.top = y + "px";
    card.style.setProperty("--dx", (s.x - x) + "px"); card.style.setProperty("--dy", (s.y - y) + "px");
    requestAnimationFrame(function () { card.classList.add("show"); });
  }
  function hideCard() {
    cardFor = null; card.classList.remove("show"); card.hidden = true;
    $all(".mx-r.hover", svg).forEach(function (g) { g.classList.remove("hover"); });
  }

  /* ---------- 주소(#) 와 화면 맞추기 ---------- */
  function go(hash) { if (location.hash !== hash) location.hash = hash; else route(); }
  function route(first) {
    var h = decodeURIComponent(location.hash.replace(/^#/, "")), parts = h.split("/");
    var k = ORDER.indexOf(parts[0]) > -1 ? parts[0] : null, p = k && parts[1] && placeById(parts[1]) && placeById(parts[1]).region === k ? parts[1] : null;
    var ms = first ? 0 : null;
    if (p) toPlace(p, ms);
    else if (k) toRegion(k, ms);
    else toNation(ms);
  }

  /* ---------- 이벤트 ---------- */
  var lastPointer = "mouse";
  svg.addEventListener("mousedown", function (e) { if (!e.target.closest(".mx-r")) e.preventDefault(); });
  svg.addEventListener("pointerdown", function (e) { lastPointer = e.pointerType || "mouse"; });
  svg.addEventListener("pointerover", function (e) {
    var g = e.target.closest(".mx-r"); if (!g || e.pointerType !== "mouse") return;
    if (state.stage === "nation") showCard(g.getAttribute("data-r"));
    else g.classList.add("hover");
  });
  svg.addEventListener("pointerout", function (e) {
    var g = e.target.closest(".mx-r"); if (!g || e.pointerType !== "mouse") return;
    if (e.relatedTarget && g.contains(e.relatedTarget)) return;
    if (state.stage !== "nation") { g.classList.remove("hover"); return; }
    if (e.relatedTarget && card.contains(e.relatedTarget)) return;
    hideCard();
  });
  svg.addEventListener("click", function (e) {
    var g = e.target.closest(".mx-r"); if (!g) return;
    var k = g.getAttribute("data-r");
    /* 터치는 한 번 누르면 카드, 한 번 더 누르면 들어가기 */
    if (state.stage === "nation" && lastPointer !== "mouse" && cardFor !== k) { showCard(k); return; }
    if (state.region !== k || state.stage !== "region") go("#" + k);
  });
  svg.addEventListener("keydown", function (e) {
    var g = e.target.closest(".mx-r"); if (!g) return;
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); viaKey = true; go("#" + g.getAttribute("data-r")); }
  });
  svg.addEventListener("focusin", function (e) { var g = e.target.closest(".mx-r"); if (g && state.stage === "nation") showCard(g.getAttribute("data-r")); });
  svg.addEventListener("focusout", function () { if (state.stage === "nation") hideCard(); });
  card.addEventListener("pointerleave", function (e) { if (!e.relatedTarget || !e.relatedTarget.closest || !e.relatedTarget.closest(".mx-r")) hideCard(); });
  card.addEventListener("click", function (e) { var b = e.target.closest(".mx-cgo"); if (b) go("#" + b.getAttribute("data-r")); });
  stageEl.addEventListener("click", function (e) {
    if (state.stage === "nation" && !e.target.closest(".mx-r") && !e.target.closest(".mx-card")) hideCard();
  });

  pinBox.addEventListener("click", function (e) { var b = e.target.closest(".mx-pin"); if (b) go("#" + b.getAttribute("data-r") + "/" + b.getAttribute("data-p")); });
  function hl(id, on) {
    var a = pinBox.querySelector('.mx-pin[data-p="' + id + '"]'), b = panel.querySelector('.mx-list [data-p="' + id + '"]');
    if (a) a.classList.toggle("hl", on); if (b) b.classList.toggle("hl", on);
  }
  [pinBox, panel].forEach(function (box) {
    box.addEventListener("pointerover", function (e) { var t = e.target.closest("[data-p]"); if (t) hl(t.getAttribute("data-p"), true); });
    box.addEventListener("pointerout", function (e) { var t = e.target.closest("[data-p]"); if (t) hl(t.getAttribute("data-p"), false); });
  });
  panel.addEventListener("click", function (e) {
    var p = e.target.closest(".mx-list [data-p]"), f = e.target.closest(".mx-food"), act = e.target.closest("[data-act]");
    if (p) go("#" + state.region + "/" + p.getAttribute("data-p"));
    if (f && window.KTGOpenDetail) {
      var keys = R[state.region].foods.map(function (x) { return "food:" + x.id; });
      window.KTGOpenDetail(keys, keys.indexOf("food:" + f.getAttribute("data-f")), $("img", f));
    }
    if (act && act.getAttribute("data-act") === "nation") go("#");
  });
  $(".mx-back").addEventListener("click", function () { go("#" + state.region); });
  tabs.addEventListener("click", function (e) { var b = e.target.closest("[data-p]"); if (b && b.getAttribute("data-p") !== state.place) go("#" + state.region + "/" + b.getAttribute("data-p")); });
  acts.addEventListener("click", function (e) {
    var m = e.target.closest(".mx-more");
    if (m && window.KTGOpenDetail) window.KTGOpenDetail(["place:" + m.getAttribute("data-p")], 0, photo);
  });
  document.addEventListener("keydown", function (e) {
    if (document.querySelector(".viewer:not([hidden]), .search-overlay:not([hidden]), .fav-panel:not([hidden])")) return;
    if (e.key === "Escape") {
      if (state.stage === "place") go("#" + state.region);
      else if (state.stage === "region") go("#");
    }
    if (state.stage === "place" && (e.key === "ArrowLeft" || e.key === "ArrowRight")) {
      var list = R[state.region].places, i = list.findIndex(function (p) { return p.id === state.place; });
      var n = list[(i + (e.key === "ArrowRight" ? 1 : list.length - 1)) % list.length];
      go("#" + state.region + "/" + n.id);
    }
  });
  addEventListener("hashchange", function () { route(false); });
  var rz;
  addEventListener("resize", function () {
    clearTimeout(rz);
    rz = setTimeout(function () {
      applyTilt(state.stage);
      fly(target(state.stage), 0);
      hideCard();
    }, 120);
  });
  /* 기울기가 바뀌는 동안(CSS 전환 1.2초) 핀 위치도 따라가게 */
  var trackUntil = 0;
  function trackPins(ms) {
    var start = !trackUntil || performance.now() > trackUntil;
    trackUntil = performance.now() + ms;
    if (!start) return;
    (function loop(now) { placePins(); if (now < trackUntil) requestAnimationFrame(loop); else trackUntil = 0; })(performance.now());
  }

  /* 다크 모드를 켜고 끌 때 헤더 모양도 맞춤 */
  var hdr = document.querySelector(".site-header");
  function syncHeader() { if (hdr) hdr.classList.toggle("scrolled", document.documentElement.getAttribute("data-theme") !== "dark"); }
  new MutationObserver(syncHeader).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  syncHeader();

  /* ---------- 시작 ---------- */
  applyTilt("nation");
  setVB(target("nation"));
  route(true);
  requestAnimationFrame(function () { root.classList.add("ready"); });
})();
