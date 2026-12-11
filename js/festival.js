/* =========================================================
   계절·축제
   - 지금 계절 강조, 월별 여행 달력의 이번 달 강조
   - 12개월 달력으로 축제 거르기 + 축제 사진 카드
   - 사진이 아직 없는 축제는 계절 색 카드로 대신 보여 주기
   ========================================================= */
(function () {
  "use strict";
  var D = window.KTG, U = window.KTGUtil, $ = U.$, $all = U.$all, el = U.el, esc = U.esc;
  var m = new Date().getMonth() + 1, season = D.monthToSeason(m);

  /* 지금 계절 카드 강조 */
  var sc = $(".season." + season);
  if (sc) { sc.classList.add("now"); $(".season-body", sc).insertAdjacentHTML("afterbegin", '<span class="now-badge">지금 계절</span>'); }

  /* 월별 여행 달력에서 이번 달 강조 */
  $all(".timeline li").forEach(function (li) {
    var t = li.querySelector("time").textContent;
    var nums = t.match(/\d+/g).map(Number), hit = false;
    if (nums.length === 1) hit = nums[0] === m;
    else if (nums[0] <= nums[1]) hit = m >= nums[0] && m <= nums[1];
    else hit = m >= nums[0] || m <= nums[1];
    if (hit) { li.classList.add("now"); li.querySelector("time").insertAdjacentHTML("afterend", ' <span class="now-badge">이번 달</span>'); }
  });

  function monthsText(f) { return f.months.length > 1 ? f.months[0] + "~" + f.months[f.months.length - 1] + "월" : f.months[0] + "월"; }
  function until(f) {
    var d = Math.min.apply(null, f.months.map(function (x) { return (x - m + 12) % 12; }));
    return d === 0 ? "이번 달" : d + "개월 뒤";
  }

  /* 축제 카드 */
  var grid = $(".fest-grid");
  grid.innerHTML = D.festivals.map(function (f, i) {
    return '<article class="fest-card s-' + f.season + '" data-fest="' + f.id + '" data-months="' + f.months.join(",") + '" data-i="' + i + '">' +
      '<div class="fc-photo"><img src="images/fest-' + f.id + '.jpg" alt="' + esc(f.name) + ' 모습" loading="lazy">' +
        '<span class="fc-fallback" aria-hidden="true"><b>' + monthsText(f) + '</b><small>' + esc(f.name) + '</small></span>' +
        '<span class="fc-when">' + until(f) + '</span></div>' +
      '<div class="fc-body"><p class="fc-meta"><i></i>' + D.seasonName[f.season] + ' · ' + monthsText(f) + '</p>' +
        '<h3>' + esc(f.name) + '</h3><p class="fc-desc">' + esc(f.desc) + '</p>' +
        '<p class="fc-place">' + esc(f.place) + '</p></div></article>';
  }).join("");
  /* 사진 파일이 없으면 계절 색 카드로 */
  $all(".fc-photo img", grid).forEach(function (img) {
    var miss = function () { img.closest(".fc-photo").classList.add("no-photo"); img.classList.remove("zoomable"); img.removeAttribute("tabindex"); img.removeAttribute("role"); };
    img.addEventListener("error", miss);
    if (img.complete && img.naturalWidth === 0) miss();
    else if (window.KTGBindZoom) window.KTGBindZoom(img);
  });

  /* 12개월 달력 */
  var cal = $(".year-cal");
  var html = '<button type="button" class="yc-all on" data-m="0" aria-pressed="true"><b>전체</b><small>' + D.festivals.length + '개</small></button>';
  for (var i = 1; i <= 12; i++) {
    var fs = D.festivals.filter(function (f) { return f.months.indexOf(i) > -1; });
    html += '<button type="button" class="yc-m s-' + D.monthToSeason(i) + (i === m ? " this" : "") + '" data-m="' + i + '" aria-pressed="false"' + (fs.length ? "" : " disabled") + '>' +
      '<b>' + i + '<span>월</span></b>' + (i === m ? '<em>이번 달</em>' : "") +
      '<small>' + (fs.length ? fs.map(function (f) { return esc(f.name.replace(/축제|페스티벌|대축제/g, "")); }).join("<br>") : "—") + '</small></button>';
  }
  cal.innerHTML = html;

  var info = $(".fest-info");
  function apply(mm) {
    var n = 0;
    $all(".fest-card", grid).forEach(function (c) {
      var ms = c.getAttribute("data-months").split(",").map(Number);
      c.hidden = mm !== 0 && ms.indexOf(mm) === -1;
      c.classList.toggle("now", ms.indexOf(m) > -1);
      if (!c.hidden) n++;
    });
    $all(".data-table tbody tr").forEach(function (tr) {
      var ms = tr.getAttribute("data-months").split(",").map(Number);
      tr.hidden = mm !== 0 && ms.indexOf(mm) === -1;
      tr.classList.toggle("now", ms.indexOf(m) > -1);
    });
    info.textContent = mm === 0 ? "대표 축제 " + n + "개 · 개최 시기는 매년 조금씩 달라져요." : mm + "월에 열리는 축제 " + n + "개";
    grid.classList.remove("swap"); void grid.offsetWidth; grid.classList.add("swap");
  }
  $all("button", cal).forEach(function (b) {
    b.addEventListener("click", function () {
      $all("button", cal).forEach(function (x) { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
      apply(+b.getAttribute("data-m"));
    });
  });
  apply(0);

  /* 주소 #fest-아이디 로 들어오면 그 카드 강조 */
  function focusFest() {
    var mt = location.hash.match(/^#fest-([a-z]+)$/);
    if (!mt) return;
    var c = $('.fest-card[data-fest="' + mt[1] + '"]');
    if (!c) return;
    setTimeout(function () { c.scrollIntoView({ behavior: "smooth", block: "center" }); c.classList.remove("flash"); void c.offsetWidth; c.classList.add("flash"); }, 150);
  }
  addEventListener("hashchange", focusFest);
  focusFest();
})();
