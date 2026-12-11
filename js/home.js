/* =========================================================
   홈 화면 : 사진 슬라이드쇼 · 지도 · 이번 달 추천 · 여행지 찾기 퀴즈
   ========================================================= */
(function () {
  "use strict";
  var D = window.KTG, U = window.KTGUtil, $ = U.$, $all = U.$all, el = U.el, esc = U.esc;
  function reduce() { return window.KTGReduceMotion ? window.KTGReduceMotion() : false; }

  function placeById(id) { for (var i = 0; i < D.places.length; i++) if (D.places[i].id === id) return D.places[i]; }

  /* ---------- 1. 사진 슬라이드쇼 : 지금 보이는 곳 이름만 왼쪽 아래에 ---------- */
  var SLIDES = [
    { img: "images/hero-seokchon.jpg", cap: "석촌호수 벚꽃길", sub: "서울 송파구", place: "" },
    { img: "images/hero-gyeongbokgung.jpg", cap: "경복궁 근정전", sub: "서울 종로구", place: "gyeongbokgung" },
    { img: "images/hero-haeundae.jpg", cap: "해운대 해수욕장", sub: "부산 해운대구", place: "haeundae" },
    { img: "images/hero-bulguksa.jpg", cap: "경주 불국사", sub: "경북 경주시", place: "bulguksa" }
  ];
  var wrap = $(".hero-slides"), cap = $(".hero-cap"), placeLink = $(".hero-place");
  if (wrap) {
    var cur = 0, timer = null;
    SLIDES.forEach(function (s, i) {
      var d = el("div", { class: "hero-slide" + (i === 0 ? " active" : "") });
      d.style.backgroundImage = "url('" + s.img + "')";
      wrap.appendChild(d);
    });
    var setCap = function () {
      var S = SLIDES[cur];
      cap.innerHTML = "<b>" + esc(S.cap) + "</b><small>" + esc(S.sub) + "</small>";
      placeLink.href = S.place ? "regions.html#place-" + S.place : "festival.html";
      placeLink.classList.remove("show"); void placeLink.offsetWidth; placeLink.classList.add("show");
    };
    var go = function (i) {
      var slides = $all(".hero-slide");
      slides[cur].classList.remove("active");
      cur = (i + SLIDES.length) % SLIDES.length;
      slides[cur].classList.add("active");
      setCap();
    };
    setCap();
    var restart = function () { clearInterval(timer); if (!reduce()) timer = setInterval(function () { go(cur + 1); }, 6500); };
    document.addEventListener("visibilitychange", function () { if (document.hidden) clearInterval(timer); else restart(); });
    restart();
    document.addEventListener("ktg:a11y", restart);  /* 보기 설정에서 움직임 줄이기를 바꾸면 바로 반영 */
  }

  /* ---------- 창 열기 (지도 · 퀴즈) ---------- */
  var openSheet = null, sheetLast = null;
  function showSheet(name) {
    var sh = $("#sheet-" + name);
    if (!sh || openSheet === sh) return;
    if (openSheet) hideSheet(true);
    sheetLast = document.activeElement;
    sh.classList.add("open"); sh.setAttribute("aria-hidden", "false");
    document.body.classList.add("no-scroll");
    openSheet = sh;
    setTimeout(function () { $(".sheet-close", sh).focus({ preventScroll: true }); }, 50);
    if (location.hash !== "#" + name) history.replaceState(null, "", "#" + name);
  }
  function hideSheet(keep) {
    if (!openSheet) return;
    openSheet.classList.remove("open"); openSheet.setAttribute("aria-hidden", "true");
    openSheet = null;
    if (!keep) {
      document.body.classList.remove("no-scroll");
      history.replaceState(null, "", location.pathname);
      if (sheetLast) sheetLast.focus({ preventScroll: true });
    }
  }
  $all("[data-sheet]").forEach(function (a) {
    a.addEventListener("click", function (e) { e.preventDefault(); showSheet(a.getAttribute("data-sheet")); });
  });
  $all(".sheet").forEach(function (sh) {
    $(".sheet-close", sh).addEventListener("click", function () { hideSheet(); });
    sh.addEventListener("click", function (e) { if (e.target === sh) hideSheet(); });
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && openSheet && $(".viewer").hidden) hideSheet(); });
  function fromHash() { var h = location.hash.slice(1); if (h === "map" || h === "quiz") showSheet(h); }
  addEventListener("hashchange", fromHash);
  window.KTGShowSheet = showSheet;

  /* ---------- 2. 지도 ---------- */
  var M = window.KOREA_MAP, svg = $(".korea-map");
  if (svg && M) {
    var NS = "http://www.w3.org/2000/svg", tip = $(".map-tip"), box = $(".map-box");
    svg.setAttribute("viewBox", M.viewBox);
    var groups = {};
    M.areas.forEach(function (a) {
      if (!groups[a.group]) {
        var g = document.createElementNS(NS, "g");
        g.setAttribute("class", "map-group g-" + a.group);
        g.setAttribute("tabindex", "0");
        g.setAttribute("role", "button");
        g.setAttribute("aria-label", D.regions[a.group].name + " 권역 보기");
        g.setAttribute("data-group", a.group);
        svg.appendChild(g);
        groups[a.group] = g;
      }
      var p = document.createElementNS(NS, "path");
      p.setAttribute("d", a.d);
      p.setAttribute("data-name", a.name);
      groups[a.group].appendChild(p);
    });
    /* 권역 이름표 : 육지 넓이의 무게중심에 (섬이나 울릉도 때문에 한쪽으로 쏠리지 않게, 미리 계산해 둔 값) */
    var LABEL = { seoul: [160, 133], gangwon: [276, 112], chungcheong: [182, 244], jeolla: [158, 402], gyeongsang: [306, 318], jeju: [111, 612] };
    Object.keys(groups).forEach(function (k) {
      var bb = groups[k].getBBox(), t = document.createElementNS(NS, "text"), pos = LABEL[k] || [bb.x + bb.width / 2, bb.y + bb.height / 2];
      t.setAttribute("x", pos[0]);
      t.setAttribute("y", pos[1]);
      t.setAttribute("class", "map-label");
      t.textContent = D.regions[k].name;
      svg.appendChild(t);
    });

    var legend = $(".map-legend");
    Object.keys(D.regions).forEach(function (k) {
      var n = D.places.filter(function (p) { return p.region === k; }).length;
      var b = el("button", { type: "button", class: "lg-" + k, "data-group": k, "aria-pressed": "false" },
        '<i></i>' + D.regions[k].name + ' <small>' + n + '곳</small>');
      b.addEventListener("click", function () { select(k); });
      legend.appendChild(b);
    });

    var select = function (k) {
      $all(".map-group").forEach(function (g) { g.classList.toggle("selected", g.getAttribute("data-group") === k); });
      $all(".map-legend button").forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-group") === k ? "true" : "false"); });
      var R = D.regions[k];
      var ps = D.places.filter(function (p) { return p.region === k; });
      var fs = D.foods.filter(function (f) { return f.region === k; });
      $(".map-detail").innerHTML =
        '<h3>' + esc(R.name) + '</h3><p class="md-desc">' + esc(R.desc) + '</p>' +
        '<ul class="md-places">' + ps.map(function (p) {
          return '<li><a href="regions.html#place-' + p.id + '" data-key="place:' + p.id + '"><img src="' + p.img + '" alt="" loading="lazy"><span><b>' + esc(p.name) + '</b><small>' + esc(p.area) + '</small></span></a></li>';
        }).join("") + '</ul>' +
        (fs.length ? '<p class="md-food"><b>이 지역 음식</b> ' + fs.map(function (f) { return '<a href="food.html#food-' + f.id + '" data-key="food:' + f.id + '">' + esc(f.name) + '</a>'; }).join("") + '</p>' : "") +
        '<a class="btn btn-primary md-more" href="regions.html#' + k + '">' + esc(R.name) + ' 여행지 자세히 보기</a>';
      /* 휴대폰은 설명이 지도 아래에 있어서, 누른 게 보이도록 설명까지 내려 줌 */
      if (scrollToDetail && innerWidth <= 760) {
        var d = $(".map-detail");
        if (d) d.scrollIntoView({ behavior: window.KTGReduceMotion && window.KTGReduceMotion() ? "auto" : "smooth", block: "start" });
      }
      scrollToDetail = false;
    };
    var scrollToDetail = false;

    $all(".map-group").forEach(function (g) {
      var k = g.getAttribute("data-group");
      g.addEventListener("click", function () { scrollToDetail = true; tip.hidden = true; select(k); });
      g.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); select(k); } });
    });
    svg.addEventListener("pointermove", function (e) {
      if (e.pointerType && e.pointerType !== "mouse") { tip.hidden = true; return; }
      var p = e.target.closest && e.target.closest("path");
      if (!p) { tip.hidden = true; return; }
      var g = p.parentNode.getAttribute("data-group"), r = box.getBoundingClientRect();
      tip.innerHTML = "<b>" + esc(p.getAttribute("data-name")) + "</b> " + esc(D.regions[g].name) + " 권역";
      tip.style.left = (e.clientX - r.left + 14) + "px";
      tip.style.top = (e.clientY - r.top + 14) + "px";
      tip.hidden = false;
    });
    svg.addEventListener("pointerleave", function () { tip.hidden = true; });
    /* 여행지·음식을 누르면 페이지 이동 대신 자세히 보기 화면으로 */
    $(".map-detail").addEventListener("click", function (e) {
      var a = e.target.closest("a[data-key]");
      if (!a || !window.KTGOpenDetail) return;
      e.preventDefault();
      var group = $all("a[data-key]", a.closest("ul, p")).map(function (x) { return x.getAttribute("data-key"); });
      window.KTGOpenDetail(group, group.indexOf(a.getAttribute("data-key")), $("img", a));
    });
    select("seoul");
    fromHash();
  }

  /* ---------- 3. 이번 달 추천 : 오른쪽 아래 카드 (누르면 자세히 보기) ---------- */
  var mchip = $(".hero-month");
  if (mchip) {
    var m = new Date().getMonth() + 1, season = D.monthToSeason(m);
    var picks = D.places.filter(function (p) { return p.seasons.indexOf(season) > -1 && p.seasons.length < 4; });
    if (picks.length < 3) picks = picks.concat(D.places.filter(function (p) { return p.seasons.indexOf(season) > -1 && picks.indexOf(p) < 0; }));
    picks = picks.slice(0, 3);
    var pick = picks[0];
    var fest = D.festivals.map(function (f) {
      return { f: f, d: Math.min.apply(null, f.months.map(function (x) { return (x - m + 12) % 12; })) };
    }).sort(function (a, b) { return a.d - b.d; })[0];
    var when = fest.d === 0 ? "이번 달" : fest.d + "개월 뒤";
    mchip.href = "regions.html#place-" + pick.id;
    mchip.setAttribute("aria-label", m + "월 추천 여행지 " + pick.name + " 자세히 보기");
    mchip.innerHTML =
      '<span class="hm-head"><span class="hm-bell" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20a2 2 0 0 0 4 0"/></svg><i></i></span>' +
      '<span class="hm-from">' + m + '월 추천</span><span class="hm-time">지금</span></span>' +
      '<span class="hm-main"><img src="' + pick.img + '" alt="">' +
      '<span class="hm-text"><small>' + D.seasonName[season] + '에 가기 좋은 곳</small><b>' + esc(pick.name) + '</b><em>' + esc(pick.area) + '</em></span>' +
      '<span class="hm-go" aria-hidden="true">→</span></span>' +
      '<span class="hm-more">' + picks.slice(1).map(function (p) { return '<img src="' + p.img + '" alt="">'; }).join("") +
      '<span>' + picks.slice(1).map(function (p) { return esc(p.name); }).join(" · ") + '도 좋아요</span></span>' +
      '<span class="hm-fest"><b>' + when + '</b> ' + esc(fest.f.name) + ' · ' + esc(fest.f.place) + '</span>';
    /* 알림이 온 것처럼 : 오른쪽에서 튕기며 들어오고, 가끔 종이 흔들림 */
    setInterval(function () {
      if (document.hidden || mchip.matches(":hover")) return;
      mchip.classList.remove("nudge"); void mchip.offsetWidth; mchip.classList.add("nudge");
    }, 12000);
    mchip.addEventListener("click", function (e) {
      if (!window.KTGOpenDetail) return;
      e.preventDefault();
      window.KTGOpenDetail(picks.map(function (p) { return "place:" + p.id; }), 0, $(".hm-main img", mchip));
    });
  }

  /* ---------- 4. 여행지 찾기 퀴즈 ---------- */
  var QS = [
    { q: "어떤 풍경이 가장 끌리나요?", a: [
      { t: "탁 트인 바다", tags: { sea: 3 } },
      { t: "산과 자연", tags: { nature: 2, mountain: 2 } },
      { t: "오래된 거리와 역사", tags: { history: 3, hanok: 2 } },
      { t: "도시와 야경", tags: { city: 2, night: 3 } } ] },
    { q: "여행 스타일은?", a: [
      { t: "느긋하게 쉬면서", tags: { rest: 3, photo: 1 } },
      { t: "많이 걷고 둘러보며", tags: { walk: 3, activity: 1 } } ] },
    { q: "가장 기대되는 건?", a: [
      { t: "인생 사진", tags: { photo: 3 } },
      { t: "지역 맛집", tags: { food: 3 }, food: true },
      { t: "체험과 활동", tags: { activity: 3 } },
      { t: "역사 공부", tags: { history: 3 } } ] },
    { q: "언제 떠나나요?", season: true, a: [
      { t: "봄", s: "spring" }, { t: "여름", s: "summer" }, { t: "가을", s: "autumn" }, { t: "겨울", s: "winter" } ] }
  ];
  var quiz = $(".quiz");
  if (quiz) {
    var step = 0, picks2 = [];
    var render = function () {
      if (step >= QS.length) return result();
      var Q = QS[step];
      quiz.innerHTML =
        '<div class="quiz-top"><span>질문 ' + (step + 1) + ' / ' + QS.length + '</span><div class="quiz-bar"><i data-w="' + Math.round(step / QS.length * 100) + '"></i></div></div>' +
        '<h3 class="quiz-q">' + esc(Q.q) + '</h3>' +
        '<div class="quiz-opts' + (Q.a.length === 2 ? " two" : "") + '">' + Q.a.map(function (o, i) {
          return '<button type="button" data-i="' + i + '">' + esc(o.t) + '</button>';
        }).join("") + '</div>' +
        (step > 0 ? '<button type="button" class="quiz-back">← 이전 질문</button>' : "");
      $all(".quiz-opts button", quiz).forEach(function (b) {
        b.addEventListener("click", function () { picks2[step] = QS[step].a[+b.getAttribute("data-i")]; step++; render(); });
      });
      var back = $(".quiz-back", quiz);
      if (back) back.addEventListener("click", function () { step--; render(); });
      var first = $(".quiz-opts button", quiz); if (first && step > 0) first.focus();
    };
    var result = function () {
      var want = {}, season = null, foodie = false;
      picks2.forEach(function (o) {
        if (o.s) season = o.s;
        if (o.food) foodie = true;
        if (o.tags) Object.keys(o.tags).forEach(function (t) { want[t] = (want[t] || 0) + o.tags[t]; });
      });
      var scored = D.places.map(function (p) {
        var s = 0, why = [];
        p.tags.forEach(function (t) { if (want[t]) { s += want[t]; why.push(D.tagName[t]); } });
        if (foodie) s += D.foods.filter(function (f) { return f.region === p.region; }).length * 0.5;
        if (season && p.seasons.indexOf(season) > -1) { s += 3; why.push(D.seasonName[season] + "에 좋아요"); }
        return { p: p, s: s, why: why };
      }).sort(function (a, b) { return b.s - a.s; }).slice(0, 3);
      quiz.innerHTML =
        '<div class="quiz-top"><span>결과</span><div class="quiz-bar"><i data-w="100"></i></div></div>' +
        '<h3 class="quiz-q">이런 여행지를 추천해요</h3>' +
        '<ol class="quiz-result">' + scored.map(function (x, i) {
          var pct = Math.round(60 + 38 * x.s / (scored[0].s || 1));
          return '<li class="card" data-fav="place:' + x.p.id + '"><figure><img src="' + x.p.img + '" alt="' + esc(x.p.name) + '"><span class="rank">' + (i + 1) + '</span></figure>' +
            '<div class="card-body"><h3>' + esc(x.p.name) + ' <small class="match">잘 맞아요 ' + pct + '%</small></h3><p>' + esc(x.p.desc) + '</p>' +
            '<p class="why">' + x.why.slice(0, 4).map(function (w) { return '<span class="tag tag-jade">' + esc(w) + '</span>'; }).join(" ") + '</p>' +
            '<a class="more" href="regions.html#place-' + x.p.id + '">자세히 보기 →</a></div></li>';
        }).join("") + '</ol>' +
        '<div class="quiz-actions"><button type="button" class="btn btn-line quiz-again">다시 해보기</button><a class="btn btn-primary" href="planner.html">즐겨찾기로 일정 짜기</a></div>';
      window.KTGMountFav(quiz);
      $(".quiz-again", quiz).addEventListener("click", function () { step = 0; picks2 = []; render(); });
      $(".quiz-q", quiz).setAttribute("tabindex", "-1");
      $(".quiz-q", quiz).focus();
    };
    render();
  }
})();
