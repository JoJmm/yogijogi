/* =========================================================
   지역 음식 : 오늘 뭐 먹지? 랜덤 뽑기
   ========================================================= */
(function () {
  "use strict";
  var D = window.KTG, U = window.KTGUtil, $ = U.$, $all = U.$all, el = U.el, esc = U.esc;
  function reduce() { return window.KTGReduceMotion ? window.KTGReduceMotion() : false; }

  var box = el("div", { class: "roulette" });
  box.innerHTML =
    '<div class="rl-text"><h2>오늘 뭐 먹지?</h2><p>고르기 어렵다면 13가지 지역 음식 중에서 하나를 뽑아 드려요.</p>' +
    '<label class="rl-filter">분류 <select id="rl-cat"><option value="">전체</option>' +
    Object.keys(D.catName).map(function (k) { return '<option value="' + k + '">' + D.catName[k] + '</option>'; }).join("") +
    '</select></label>' +
    '<button type="button" class="btn btn-primary" id="rl-go">뽑기</button></div>' +
    '<div class="rl-card" aria-live="polite"><img alt="" src="images/food-jeonju-bibimbap.jpg"><div class="rl-name"><b>?</b><small>버튼을 눌러 보세요</small></div></div>';
  var hint = $(".hint");
  hint.parentNode.insertBefore(box, hint);

  var img = $(".rl-card img"), name = $(".rl-name b"), sub = $(".rl-name small"), go = $("#rl-go"), spinning = false;
  function show(f) { img.src = f.img; img.alt = f.name; name.textContent = f.name; sub.textContent = f.area + " · " + D.catName[f.cat]; }
  go.addEventListener("click", function () {
    if (spinning) return;
    var cat = $("#rl-cat").value;
    var pool = D.foods.filter(function (f) { return !cat || f.cat === cat; });
    var pick = pool[Math.floor(Math.random() * pool.length)];
    var spins = reduce() ? 0 : 14, i = 0, delay = 60;
    spinning = true; go.disabled = true; box.classList.add("spinning");
    (function tick() {
      if (i < spins) {
        show(pool[i % pool.length]); i++; delay *= 1.12;
        setTimeout(tick, delay);
      } else {
        show(pick);
        spinning = false; go.disabled = false; box.classList.remove("spinning"); box.classList.add("done");
        sub.innerHTML = esc(pick.area) + ' · <a href="#food-' + pick.id + '">카드 보러 가기</a>';
        go.textContent = "다시 뽑기";
      }
    })();
  });
})();
