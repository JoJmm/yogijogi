/* =========================================================
   내 여행 플래너
   - 즐겨찾기(왼쪽)를 Day(오른쪽)로 끌어다 놓기, 순서 바꾸기
   - 화면 왼쪽·오른쪽 끝으로 끌어다 놓으면 휴지통 : 즐겨찾기에서 지우기
   - 휴대폰·키보드에서는 버튼으로 넣기 / 위·아래 / 빼기 / 지우기
   - Day별 메모, 인쇄, 링크로 공유
   ========================================================= */
(function () {
  "use strict";
  var D = window.KTG, U = window.KTGUtil, $ = U.$, $all = U.$all, el = U.el, esc = U.esc;
  var S = window.KTGStore, Fav = window.KTGFav, toast = window.KTGToast;
  var KEY = "ktg-plan";

  function blank() { return { title: "", days: [{ items: [], memo: "" }] }; }

  /* ---------- 보안 : 일정 데이터 검증 ----------
     공유 링크(#plan=...)와 브라우저 저장소는 누구나 고칠 수 있으므로 그대로 믿지 않습니다.
     정해진 모양(제목, Day 최대 10개, Day마다 장소 최대 30개, 메모 300자)만 새 객체로 다시 만들고
     나머지 값은 모두 버립니다. 장소는 사이트에 있는 것만 허용합니다. */
  var LIMIT = { days: 10, items: 30, title: 40, memo: 300, hash: 8000 };
  var KEY_RE = /^(place|food):[a-z][a-z-]{1,40}$/;
  function cleanText(v, max) { return typeof v === "string" ? v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").slice(0, max) : ""; }
  function sanitizePlan(p) {
    if (!p || typeof p !== "object" || !Array.isArray(p.days) || !p.days.length) return null;
    var seen = {}, out = { title: cleanText(p.title, LIMIT.title), days: [] };
    p.days.slice(0, LIMIT.days).forEach(function (d) {
      if (!d || typeof d !== "object") return;
      var items = (Array.isArray(d.items) ? d.items : []).filter(function (k) {
        if (typeof k !== "string" || !KEY_RE.test(k) || seen[k] || !Fav.find(k)) return false;
        seen[k] = true; return true;
      }).slice(0, LIMIT.items);
      out.days.push({ items: items, memo: cleanText(d.memo, LIMIT.memo) });
    });
    return out.days.length ? out : null;
  }
  window.KTGSanitizePlan = sanitizePlan;

  var plan = sanitizePlan(S.get(KEY, null)) || blank();
  var sharedMode = false;

  /* 공유 링크로 들어온 경우 */
  var m = location.hash.match(/^#plan=(.+)$/);
  if (m && m[1].length <= LIMIT.hash) {
    try {
      var shared = sanitizePlan(JSON.parse(decodeURIComponent(m[1])));
      if (shared) { plan = shared; sharedMode = true; }
    } catch (e) { /* 잘못된 링크는 무시 */ }
  }

  function save() { if (!sharedMode) S.set(KEY, plan); }
  window.KTGGetPlan = function () { return plan; };  /* story.js(이미지로 저장)에서 사용 */
  function placed() { var a = []; plan.days.forEach(function (d) { a = a.concat(d.items); }); return a; }
  function info(key) {
    var it = Fav.find(key), isPlace = key.indexOf("place:") === 0;
    return { it: it, type: isPlace ? "여행지" : "음식", sub: isPlace ? it.area : it.area + " · " + D.catName[it.cat],
      url: isPlace ? "regions.html#place-" + it.id : "food.html#food-" + it.id };
  }

  /* ---------- 그리기 ---------- */
  var poolList = $(".pool-list"), daysBox = $(".days");

  function itemHTML(key, where, di, ii) {
    var x = info(key);
    var ctrl = where === "pool"
      ? '<span class="pi-add"><label class="sr-only" for="sel-' + x.it.id + '">넣을 Day</label><select id="sel-' + x.it.id + '">' +
          plan.days.map(function (d, i) { return '<option value="' + i + '">Day ' + (i + 1) + '</option>'; }).join("") +
        '</select><button type="button" class="mini" data-act="add">넣기</button>' +
          '<button type="button" class="mini pi-del" data-act="unfav" aria-label="' + esc(x.it.name) + ' 즐겨찾기에서 지우기" title="즐겨찾기에서 지우기">×</button></span>'
      : '<span class="pi-ctrl"><button type="button" class="mini" data-act="up" aria-label="위로"' + (ii === 0 ? " disabled" : "") + '>↑</button>' +
        '<button type="button" class="mini" data-act="down" aria-label="아래로"' + (ii === plan.days[di].items.length - 1 ? " disabled" : "") + '>↓</button>' +
        '<button type="button" class="mini" data-act="remove" aria-label="' + esc(x.it.name) + ' 일정에서 빼기" title="일정에서 빼기">↩</button></span>';
    return '<li class="pi" draggable="true" data-key="' + key + '" data-where="' + where + '"' + (where === "day" ? ' data-day="' + di + '" data-idx="' + ii + '"' : "") + '>' +
      (where === "day" ? '<span class="pi-num">' + (ii + 1) + '</span>' : "") +
      '<img src="' + x.it.img + '" alt="" loading="lazy">' +
      '<span class="pi-text"><b><a href="' + x.url + '">' + esc(x.it.name) + '</a></b><small>' + x.type + ' · ' + esc(x.sub) + '</small>' +
      (where === "day" && ii > 0 ? legHTML(plan.days[di].items[ii - 1], key) : "") + '</span>' + ctrl + '</li>';
  }

  function render() {
    document.body.classList.remove("pl-dragging");
    $("#plan-title").value = plan.title || "";
    /* 왼쪽 : 즐겨찾기했지만 아직 일정에 없는 것 */
    var used = placed();
    var pool = Fav.list().filter(function (k) { return used.indexOf(k) === -1 && Fav.find(k); });
    $("#pool-count").textContent = pool.length ? pool.length + "개" : "";
    poolList.innerHTML = pool.length ? pool.map(function (k) { return itemHTML(k, "pool"); }).join("")
      : '<li class="pool-empty">' + (Fav.list().length ? "즐겨찾기를 모두 일정에 넣었어요." : "아직 즐겨찾기가 없어요. 여행지나 음식 사진의 하트를 눌러 보세요.") +
        '<br><a href="regions.html">여행지 보러 가기</a> · <a href="food.html">음식 보러 가기</a></li>';
    /* 오른쪽 : Day */
    daysBox.innerHTML = plan.days.map(function (d, di) {
      return '<section class="day" data-drop="' + di + '" aria-label="Day ' + (di + 1) + '">' +
        '<header><h3><i class="day-dot" data-dc="' + dayColor(di) + '"></i>Day ' + (di + 1) + '</h3><span class="day-count">' + d.items.length + '곳' + (d.items.length > 1 ? ' · ' + fmtKm(dayKm(d)) : "") + '</span>' +
        (plan.days.length > 1 ? '<button type="button" class="mini day-del" data-day="' + di + '" aria-label="Day ' + (di + 1) + ' 지우기">지우기</button>' : "") + '</header>' +
        '<ol class="day-list">' + (d.items.length ? d.items.map(function (k, ii) { return itemHTML(k, "day", di, ii); }).join("")
          : '<li class="drop-hint">여기에 끌어다 놓으세요</li>') + '</ol>' +
        '<label class="memo"><span>메모</span><textarea rows="2" maxlength="300" data-day="' + di + '" placeholder="이동 방법, 예약할 것 등">' + esc(d.memo || "") + '</textarea></label>' +
        '</section>';
    }).join("");
    bind();
    renderRoute();
  }

  /* ---------- 동선 : 거리 계산과 지도 ---------- */
  var DAY_COLORS = ["#214E34", "#C8604F", "#5C7457", "#B98A6E", "#3F7C8C", "#8A6BA8", "#979B8D", "#D9A37E", "#173B29", "#E28C7A"];
  function dayColor(i) { return DAY_COLORS[i % DAY_COLORS.length]; }
  function pt(key) { var it = Fav.find(key); return it && it.lat ? it : null; }
  function km(a, b) { var A = pt(a), B = pt(b); return A && B ? D.distance(A, B) : 0; }
  function isJeju(key) { var it = Fav.find(key); return it && it.region === "jeju"; }
  function crossSea(a, b) { return isJeju(a) !== isJeju(b); }
  function dayKm(d) { var t = 0; for (var i = 1; i < d.items.length; i++) t += km(d.items[i - 1], d.items[i]); return t; }
  function fmtKm(v) { return v < 10 ? v.toFixed(1) + "km" : Math.round(v) + "km"; }
  function legHTML(a, b) {
    var d = km(a, b);
    return '<em class="pi-leg' + (crossSea(a, b) ? " sea" : d > 150 ? " far" : "") + '">' + (crossSea(a, b) ? "✈ 바다 건너 " : "↑ 앞 장소에서 ") + fmtKm(d) + '</em>';
  }

  var routeSvg = $(".route-map"), routeList = $(".route-list");
  var NS = "http://www.w3.org/2000/svg";
  var mapBase = "";
  if (window.KOREA_MAP) mapBase = '<g class="rm-land">' + window.KOREA_MAP.areas.map(function (a) { return '<path d="' + a.d + '"/>'; }).join("") + '</g>';

  function renderRoute() {
    if (!routeSvg) return;
    var all = [], days = plan.days.map(function (d, di) {
      var pts = d.items.map(function (k) { var it = pt(k); if (!it) return null; var xy = D.project(it.lat, it.lon); var p = { key: k, it: it, x: xy[0], y: xy[1] }; all.push(p); return p; }).filter(Boolean);
      return { di: di, pts: pts, total: dayKm(d), d: d };
    });
    /* 보이는 범위 : 일정에 있는 곳만 꽉 차게 (너무 좁으면 조금 넓게) */
    var vb = [0, 0, 524, 631];
    if (all.length) {
      var minX = Math.min.apply(null, all.map(function (p) { return p.x; })), maxX = Math.max.apply(null, all.map(function (p) { return p.x; }));
      var minY = Math.min.apply(null, all.map(function (p) { return p.y; })), maxY = Math.max.apply(null, all.map(function (p) { return p.y; }));
      var w = Math.max(maxX - minX, 120), h = Math.max(maxY - minY, 140);
      var cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
      w *= 1.35; h *= 1.3;
      if (w / h > 0.83) h = w / 0.83; else w = h * 0.83;
      vb = [cx - w / 2, cy - h / 2, w, h];
    }
    var unit = vb[2] / 100;
    var g = "";
    days.forEach(function (day) {
      if (day.pts.length > 1) {
        for (var i = 1; i < day.pts.length; i++) {
          var a = day.pts[i - 1], b = day.pts[i], sea = crossSea(a.key, b.key);
          g += '<path class="rm-line' + (sea ? " sea" : "") + '" pathLength="1" d="M' + a.x.toFixed(1) + " " + a.y.toFixed(1) + " L" + b.x.toFixed(1) + " " + b.y.toFixed(1) + '" stroke="' + dayColor(day.di) + '" data-i="' + (day.di * 3 + i) + '"/>';
        }
      }
    });
    days.forEach(function (day) {
      day.pts.forEach(function (p, i) {
        g += '<g class="rm-pin" data-i="' + (day.di * 3 + i) + '"><title>Day ' + (day.di + 1) + ' · ' + (i + 1) + '. ' + esc(p.it.name) + '</title>' +
          '<circle cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="' + (2.6 * unit).toFixed(2) + '" fill="' + dayColor(day.di) + '"/>' +
          '<text x="' + p.x.toFixed(1) + '" y="' + (p.y + 0.15 * unit).toFixed(1) + '" font-size="' + (3 * unit).toFixed(2) + '">' + (i + 1) + '</text></g>';
      });
    });
    routeSvg.setAttribute("viewBox", vb.map(function (v) { return v.toFixed(1); }).join(" "));
    routeSvg.innerHTML = mapBase + g + (all.length ? "" : '<text class="rm-empty" x="262" y="300">일정에 여행지를 넣으면 여기에 동선이 그려져요</text>');
    /* 오른쪽 목록 */
    routeList.innerHTML = days.map(function (day) {
      var d = day.d, warn = [];
      for (var i = 1; i < d.items.length; i++) if (crossSea(d.items[i - 1], d.items[i])) { warn.push('<li class="w-sea">제주와 육지 사이는 비행기나 배로 이동해야 해요.</li>'); break; }
      if (day.total > 300) warn.push('<li class="w-far">하루 이동 거리가 300km를 넘어요. 일정을 이틀로 나누는 걸 추천해요.</li>');
      else if (day.total > 150) warn.push('<li class="w-mid">이동이 꽤 많아요. 이동 시간을 넉넉히 잡으세요.</li>');
      var legs = [];
      for (var j = 1; j < d.items.length; j++) {
        var A = Fav.find(d.items[j - 1]), B = Fav.find(d.items[j]);
        if (A && B) legs.push('<li><span>' + esc(A.name) + ' → ' + esc(B.name) + '</span><b>' + fmtKm(km(d.items[j - 1], d.items[j])) + '</b></li>');
      }
      return '<div class="rl-day"><p class="rl-title"><i data-dc="' + dayColor(day.di) + '"></i>Day ' + (day.di + 1) +
        '<span>' + (d.items.length ? d.items.length + '곳' + (d.items.length > 1 ? ' · 총 ' + fmtKm(day.total) : '') : '아직 비어 있어요') + '</span></p>' +
        (legs.length ? '<ul class="rl-legs">' + legs.join("") + '</ul>' : "") + (warn.length ? '<ul class="rl-warn">' + warn.join("") + '</ul>' : "") + '</div>';
    }).join("");
  }

  /* ---------- 동작 ---------- */
  function moveTo(key, day, idx) {
    plan.days.forEach(function (d) { var i = d.items.indexOf(key); if (i > -1) d.items.splice(i, 1); });
    if (day === "pool") { save(); render(); return; }
    var list = plan.days[day].items;
    if (idx == null || idx > list.length) idx = list.length;
    list.splice(idx, 0, key);
    save(); render();
  }

  function bind() {
    $all(".pi button[data-act]").forEach(function (b) {
      b.addEventListener("click", function () {
        var li = b.closest(".pi"), key = li.getAttribute("data-key"), act = b.getAttribute("data-act");
        if (act === "unfav") { Fav.remove(key); return; }
        if (act === "add") { var day = +li.querySelector("select").value; moveTo(key, day); toast(info(key).it.name + "을(를) Day " + (day + 1) + "에 넣었어요."); }
        else {
          var di = +li.getAttribute("data-day"), ii = +li.getAttribute("data-idx");
          if (act === "remove") moveTo(key, "pool");
          if (act === "up") moveTo(key, di, ii - 1);
          if (act === "down") moveTo(key, di, ii + 1);
          var again = $('.pi[data-key="' + key + '"] button[data-act="' + act + '"]');
          if (again && !again.disabled) again.focus();
        }
      });
    });
    $all(".day-del").forEach(function (b) {
      b.addEventListener("click", function () {
        plan.days.splice(+b.getAttribute("data-day"), 1); save(); render();
      });
    });
    $all(".memo textarea").forEach(function (t) {
      t.addEventListener("input", function () { plan.days[+t.getAttribute("data-day")].memo = t.value; save(); });
    });
    /* 끌어다 놓기 */
    $all(".pi").forEach(function (li) {
      li.addEventListener("dragstart", function (e) {
        e.dataTransfer.setData("text/plain", li.getAttribute("data-key"));
        e.dataTransfer.effectAllowed = "move";
        li.classList.add("dragging");
      });
      li.addEventListener("dragend", function () { li.classList.remove("dragging"); });
    });
    $all(".day[data-drop]").forEach(dropZone);
  }

  function dropZone(zone) {
      zone.addEventListener("dragover", function (e) { e.preventDefault(); zone.classList.add("over"); });
      zone.addEventListener("dragleave", function (e) { if (!zone.contains(e.relatedTarget)) zone.classList.remove("over"); });
      zone.addEventListener("drop", function (e) {
        e.preventDefault(); zone.classList.remove("over");
        var key = e.dataTransfer.getData("text/plain");
        if (!key || !Fav.find(key)) return;
        var target = zone.getAttribute("data-drop");
        if (target === "pool") { moveTo(key, "pool"); return; }
        var over = e.target.closest && e.target.closest(".pi[data-where='day']");
        var idx = null;
        if (over) {
          var r = over.getBoundingClientRect();
          idx = +over.getAttribute("data-idx") + (e.clientY > r.top + r.height / 2 ? 1 : 0);
          var from = plan.days[+target].items.indexOf(key);
          if (from > -1 && from < idx) idx--;
        }
        moveTo(key, +target, idx);
      });
  }
  dropZone(poolList);

  /* ---------- 위쪽 버튼 ---------- */
  $("#plan-title").addEventListener("input", function (e) { plan.title = e.target.value; save(); });
  $("#pl-add-day").addEventListener("click", function () {
    if (plan.days.length >= 10) { toast("Day는 10개까지 만들 수 있어요."); return; }
    plan.days.push({ items: [], memo: "" }); save(); render();
    toast("Day " + plan.days.length + "을(를) 추가했어요.");
  });
  $("#pl-print").addEventListener("click", function () { window.print(); });
  $("#pl-clear").addEventListener("click", function () {
    if (!window.confirm("일정을 모두 비울까요? 즐겨찾기는 그대로 남아요.")) return;
    plan = blank(); save(); render();
  });
  $("#pl-share").addEventListener("click", function () {
    var url = location.href.split("#")[0] + "#plan=" + encodeURIComponent(JSON.stringify(plan));
    var done = function () { toast("일정 링크를 복사했어요. 친구에게 보내 보세요."); };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(url).then(done, function () { window.prompt("아래 링크를 복사하세요", url); });
    else window.prompt("아래 링크를 복사하세요", url);
  });

  /* 공유받은 일정 안내 */
  if (sharedMode) {
    var bn = $(".shared-banner");
    bn.hidden = false;
    bn.innerHTML = '<p><b>공유받은 일정</b>을 보고 있어요. 저장하기 전까지는 내 일정이 바뀌지 않아요.</p>' +
      '<button type="button" class="btn btn-primary" id="sb-keep">내 플래너에 저장</button> <a class="btn btn-line" href="planner.html">내 일정 보기</a>';
    $("#sb-keep").addEventListener("click", function () {
      plan.days.forEach(function (d) { d.items.forEach(function (k) { if (!Fav.has(k)) Fav.toggle(k); }); });
      sharedMode = false; save(); bn.hidden = true;
      history.replaceState(null, "", "planner.html");
      render(); toast("공유받은 일정을 내 플래너에 저장했어요.");
    });
  }

  /* 즐겨찾기가 바뀌면(다른 곳에서 지우거나 되돌리면) 저장된 일정도 다시 읽기 */
  document.addEventListener("ktg:fav", function () {
    if (!sharedMode) { var p = sanitizePlan(S.get(KEY, null)); if (p) plan = p; }
    render();
  });

  /* ---------- 휴지통 : 화면 왼쪽·오른쪽 끝으로 끌어다 놓으면 즐겨찾기에서 지우기 ---------- */
  var TRASH = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/></svg>';
  ["left", "right"].forEach(function (side) {
    var z = el("div", { class: "trash-zone " + side, "data-drop": "trash", "aria-hidden": "true" },
      '<span class="tz-icon">' + TRASH + '</span><span class="tz-text">여기에 놓으면<br>즐겨찾기에서 지워요</span>');
    document.body.appendChild(z);
    z.addEventListener("dragenter", function (e) { e.preventDefault(); z.classList.add("over"); });
    z.addEventListener("dragover", function (e) { e.preventDefault(); e.dataTransfer.dropEffect = "move"; z.classList.add("over"); });
    z.addEventListener("dragleave", function () { z.classList.remove("over"); });
    z.addEventListener("drop", function (e) {
      e.preventDefault(); z.classList.remove("over");
      document.body.classList.remove("pl-dragging");
      var key = e.dataTransfer.getData("text/plain");
      if (key && Fav.find(key)) { z.classList.add("ate"); setTimeout(function () { z.classList.remove("ate"); }, 600); Fav.remove(key); }
    });
  });
  document.addEventListener("dragstart", function (e) { if (e.target.closest && e.target.closest(".pi")) document.body.classList.add("pl-dragging"); });
  /* 휴지통 숨기기 : 어디에 놓든(제자리 포함), 끌기를 취소해도 */
  function endDrag() { document.body.classList.remove("pl-dragging"); $all(".trash-zone").forEach(function (z) { z.classList.remove("over"); }); }
  document.addEventListener("dragend", endDrag, true);
  document.addEventListener("drop", endDrag, true);
  document.addEventListener("dragover", function (e) { if (document.body.classList.contains("pl-dragging")) e.preventDefault(); });
  window.addEventListener("blur", endDrag);
  render();
})();
