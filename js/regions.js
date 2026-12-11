/* =========================================================
   지역별 여행지 : 테마 필터 + 이름 검색 + 카드 태그
   ========================================================= */
(function () {
  "use strict";
  var D = window.KTG, U = window.KTGUtil, $ = U.$, $all = U.$all, el = U.el, esc = U.esc;
  var byId = {};
  D.places.forEach(function (p) { byId[p.id] = p; });

  /* 카드마다 테마 태그 붙이기 */
  $all("article.card[id^='place-']").forEach(function (card) {
    var p = byId[card.id.replace("place-", "")];
    if (!p) return;
    card.setAttribute("data-tags", p.tags.join(" "));
    var row = el("p", { class: "card-tags" }, p.tags.map(function (t) { return "<span>#" + D.tagName[t] + "</span>"; }).join(""));
    $(".card-body", card).appendChild(row);
  });

  /* 필터 막대 */
  var THEMES = ["history", "hanok", "nature", "sea", "night", "walk", "photo", "activity"];
  var bar = el("div", { class: "filter-bar", role: "search" });
  bar.innerHTML =
    '<label class="fb-search"><span class="sr-only">여행지 이름 검색</span>' + window.KTGIcon.search +
    '<input type="search" maxlength="40" placeholder="여행지 이름, 지역으로 찾기" id="place-q" autocomplete="off"></label>' +
    '<div class="chips" role="group" aria-label="테마로 거르기"><button type="button" class="chip on" data-t="" aria-pressed="true">전체</button>' +
    THEMES.map(function (t) {
      var n = D.places.filter(function (p) { return p.tags.indexOf(t) > -1; }).length;
      return '<button type="button" class="chip" data-t="' + t + '" aria-pressed="false">' + D.tagName[t] + ' <small>' + n + '</small></button>';
    }).join("") + '</div>' +
    '<p class="fb-count" aria-live="polite"></p>';
  var nav = $(".region-nav");
  nav.parentNode.insertBefore(el("div", { class: "inner fb-wrap" }), nav.nextSibling).appendChild(bar);

  var theme = "", q = "";
  function norm(s) { return String(s).toLowerCase().replace(/\s+/g, ""); }
  function apply() {
    var shown = 0, nq = norm(q);
    $all("article.card[id^='place-']").forEach(function (card) {
      var p = byId[card.id.replace("place-", "")];
      var okT = !theme || p.tags.indexOf(theme) > -1;
      var okQ = !nq || norm(p.name + p.area + D.regions[p.region].name).indexOf(nq) > -1;
      card.hidden = !(okT && okQ);
      if (!card.hidden) shown++;
    });
    $all("section.region").forEach(function (sec) {
      var any = $all("article.card", sec).some(function (c) { return !c.hidden; });
      sec.hidden = !any;
      var tip = $(".tip-box", sec); if (tip) tip.hidden = !!(theme || nq);
    });
    $all(".region-nav a").forEach(function (a) {
      var sec = $(a.getAttribute("href"));
      a.classList.toggle("dim", !!(sec && sec.hidden));
    });
    $(".fb-count").innerHTML = (theme || nq)
      ? "<b>" + shown + "곳</b>을 찾았어요. <button type='button' class='fb-reset'>필터 지우기</button>"
      : "전체 <b>" + shown + "곳</b>";
    var r = $(".fb-reset"); if (r) r.addEventListener("click", reset);
  }
  function reset() {
    theme = ""; q = ""; $("#place-q").value = "";
    $all(".chip").forEach(function (c) { c.classList.toggle("on", c.getAttribute("data-t") === ""); c.setAttribute("aria-pressed", c.getAttribute("data-t") === "" ? "true" : "false"); });
    apply();
  }
  $all(".chip").forEach(function (c) {
    c.addEventListener("click", function () {
      theme = c.getAttribute("data-t");
      $all(".chip").forEach(function (x) { x.classList.toggle("on", x === c); x.setAttribute("aria-pressed", x === c ? "true" : "false"); });
      apply();
    });
  });
  $("#place-q").addEventListener("input", function (e) { q = e.target.value; apply(); });
  apply();
})();
