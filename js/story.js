/* =========================================================
   요기조기 - 일정을 이미지로 저장 (인스타그램 스토리 1080 x 1920)
   - canvas에 직접 그립니다. 외부 라이브러리나 서버가 필요 없습니다.
   - 사진, 지도 동선, Day별 일정, 이동 거리를 한 장에 담습니다.
   - 파일로 바로 연 경우(file://)에는 브라우저가 사진이 들어간 그림을 저장하지 못하게 막기 때문에
     사진 없이 다시 그려서 저장합니다.
   ========================================================= */
(function () {
  "use strict";
  var btn = document.getElementById("pl-story");
  if (!btn || !window.KTGGetPlan || !document.createElement("canvas").getContext) { if (btn) btn.hidden = true; return; }

  var D = window.KTG, Fav = window.KTGFav, toast = window.KTGToast || function () {};
  var W = 1080, H = 1920, PAD = 80;
  var C = { bg: "#214E34", bgDeep: "#173B29", ink: "#FFFFFF", sub: "rgba(255,255,255,0.72)", faint: "rgba(255,255,255,0.14)", almond: "#EFD0CA", oak: "#C1BCAC" };
  /* 짙은 초록 바탕에서도 잘 보이는 Day 색 */
  var DAY = ["#EFD0CA", "#F3C37A", "#9FD3B5", "#8FC3E8", "#E9A89B", "#C9B3E6", "#C1BCAC", "#F6E3A1", "#A8D8C8", "#F2B8A2"];
  var TITLE = '"Busan Dandi", "Pretendard Variable", sans-serif', BODY = '"Pretendard Variable", sans-serif';

  function loadImg(src) {
    return new Promise(function (res) {
      var im = new Image();
      im.onload = function () { res(im); };
      im.onerror = function () { res(null); };
      im.src = src;
    });
  }
  function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h); }
  function cover(ctx, im, x, y, w, h) {
    var s = Math.max(w / im.naturalWidth, h / im.naturalHeight), sw = w / s, sh = h / s;
    ctx.drawImage(im, (im.naturalWidth - sw) / 2, (im.naturalHeight - sh) / 2, sw, sh, x, y, w, h);
  }
  function fit(ctx, text, max) {
    if (ctx.measureText(text).width <= max) return text;
    while (text.length > 1 && ctx.measureText(text + "…").width > max) text = text.slice(0, -1);
    return text + "…";
  }
  function km(a, b) { return a && b && a.lat && b.lat ? D.distance(a, b) : 0; }
  function fmtKm(v) { return v < 10 ? v.toFixed(1) + "km" : Math.round(v) + "km"; }

  /* 일정 정리 : 장소가 있는 Day만 */
  function collect() {
    var plan = window.KTGGetPlan(), days = [], total = 0, count = 0;
    plan.days.forEach(function (d, di) {
      var items = d.items.map(function (k) { return Fav.find(k); }).filter(Boolean);
      if (!items.length) return;
      var dist = 0;
      for (var i = 1; i < items.length; i++) dist += km(items[i - 1], items[i]);
      total += dist; count += items.length;
      days.push({ n: di + 1, items: items, km: dist, color: DAY[di % DAY.length] });
    });
    return { title: (plan.title || "").trim() || "나의 한국 여행", days: days, km: total, count: count };
  }

  function drawMap(ctx, data, x, y, w, h) {
    ctx.save();
    rr(ctx, x, y, w, h, 36); ctx.fillStyle = "rgba(10, 28, 18, 0.55)"; ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.16)"; ctx.lineWidth = 2; ctx.stroke();
    var pad = 26, s = Math.min((w - pad * 2) / 524, (h - pad * 2) / 631);
    var ox = x + (w - 524 * s) / 2, oy = y + (h - 631 * s) / 2;
    ctx.translate(ox, oy); ctx.scale(s, s);
    if (window.KOREA_MAP) {
      ctx.fillStyle = "rgba(255,255,255,0.16)"; ctx.strokeStyle = "rgba(255,255,255,0.22)"; ctx.lineWidth = 1 / s;
      window.KOREA_MAP.areas.forEach(function (a) { var p = new Path2D(a.d); ctx.fill(p); ctx.stroke(p); });
    }
    data.days.forEach(function (d) {
      var pts = d.items.filter(function (it) { return it.lat; }).map(function (it) { var q = D.project(it.lat, it.lon); return { x: q[0], y: q[1] }; });
      if (pts.length > 1) {
        ctx.beginPath(); pts.forEach(function (p, i) { i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); });
        ctx.strokeStyle = d.color; ctx.lineWidth = 5 / s; ctx.lineJoin = ctx.lineCap = "round"; ctx.stroke();
      }
      pts.forEach(function (p) {
        ctx.beginPath(); ctx.arc(p.x, p.y, 9 / s, 0, Math.PI * 2);
        ctx.fillStyle = d.color; ctx.fill(); ctx.lineWidth = 3 / s; ctx.strokeStyle = C.bgDeep; ctx.stroke();
      });
    });
    ctx.restore();
  }

  async function render(withPhotos) {
    var data = collect();
    var cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    var ctx = cv.getContext("2d");
    if (document.fonts && document.fonts.load) {
      try { await Promise.all([document.fonts.load("700 80px " + TITLE), document.fonts.load("500 40px " + TITLE), document.fonts.load("600 36px " + BODY)]); } catch (e) { /* 기본 글꼴로 그림 */ }
    }
    var imgs = {};
    if (withPhotos) {
      var all = []; data.days.forEach(function (d) { d.items.forEach(function (it) { if (all.indexOf(it) < 0) all.push(it); }); });
      var loaded = await Promise.all(all.map(function (it) { return loadImg(it.img); }));
      all.forEach(function (it, i) { imgs[it.img] = loaded[i]; });
    }

    /* 바탕 */
    ctx.fillStyle = C.bg; ctx.fillRect(0, 0, W, H);
    var TOP = 720;
    var hero = withPhotos && data.days.length && imgs[data.days[0].items[0].img];
    if (hero) {
      cover(ctx, hero, 0, 0, W, TOP + 120);
      var g = ctx.createLinearGradient(0, 0, 0, TOP + 120);
      g.addColorStop(0, "rgba(23,59,41,0.45)"); g.addColorStop(0.45, "rgba(23,59,41,0.15)"); g.addColorStop(0.82, "rgba(33,78,52,0.92)"); g.addColorStop(1, C.bg);
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, TOP + 121);
    } else {
      ctx.fillStyle = C.bgDeep; ctx.beginPath(); ctx.arc(W - 40, 120, 420, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "rgba(239,208,202,0.07)"; ctx.beginPath(); ctx.arc(120, TOP - 60, 150, 0, Math.PI * 2); ctx.fill();
    }

    /* 로고 */
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = C.ink; ctx.font = "700 46px " + TITLE; ctx.fillText("요기조기", PAD, 128);
    var lw = ctx.measureText("요기조기").width;
    ctx.fillStyle = C.almond; ctx.beginPath(); ctx.arc(PAD + lw + 14, 122, 8, 0, Math.PI * 2); ctx.fill();

    /* 지도 카드 (오른쪽 위) */
    drawMap(ctx, data, W - PAD - 330, 180, 330, 400);

    /* 제목 · 요약 */
    ctx.fillStyle = C.almond; ctx.font = "600 34px " + BODY; ctx.fillText("MY TRIP PLAN", PAD, TOP - 150);
    ctx.fillStyle = C.ink; ctx.font = "700 86px " + TITLE;
    var title = data.title, maxT = W - PAD * 2;
    if (ctx.measureText(title).width > maxT) ctx.font = "700 66px " + TITLE;
    ctx.fillText(fit(ctx, title, maxT), PAD, TOP - 54);
    ctx.fillStyle = C.sub; ctx.font = "500 36px " + BODY;
    ctx.fillText(data.days.length + "일 · " + data.count + "곳" + (data.km > 0 ? " · 이동 약 " + fmtKm(data.km) : ""), PAD, TOP + 6);

    /* Day 목록 */
    var top = TOP + 70, bottom = H - 170, avail = bottom - top;
    var rows = data.count, heads = data.days.length;
    var HEAD = 78, GAP = 26;
    var row = Math.max(74, Math.min(140, (avail - heads * (HEAD + GAP)) / Math.max(rows, 1)));
    var cap = Math.floor((avail - heads * (HEAD + GAP)) / row);   /* 다 못 그리면 뒤에서부터 줄임 */
    var y = top, drawn = 0;
    data.days.forEach(function (d, di) {
      if (y + HEAD > bottom) return;
      /* Day 머리 */
      ctx.font = "700 32px " + TITLE;
      var label = "DAY " + d.n, pw = ctx.measureText(label).width + 44;
      rr(ctx, PAD, y, pw, 56, 28); ctx.fillStyle = d.color; ctx.fill();
      ctx.fillStyle = C.bgDeep; ctx.fillText(label, PAD + 22, y + 39);
      ctx.fillStyle = C.sub; ctx.font = "500 30px " + BODY;
      ctx.fillText(d.items.length + "곳" + (d.km > 0 ? " · " + fmtKm(d.km) : ""), PAD + pw + 20, y + 39);
      y += HEAD;
      var left = Math.max(1, cap - drawn - (data.days.length - di - 1)); /* 남은 Day도 한 줄씩은 보이게 */
      var show = d.items.length > left ? d.items.slice(0, Math.max(1, left - 1)) : d.items;
      var th = Math.round(row * 0.78), fs = Math.round(row * 0.36);
      show.forEach(function (it, i) {
        var cx = PAD, cy = y + (row - th) / 2;
        var im = imgs[it.img];
        if (im) {
          ctx.save(); rr(ctx, cx, cy, th, th, Math.round(th * 0.24)); ctx.clip(); cover(ctx, im, cx, cy, th, th); ctx.restore();
        } else {
          rr(ctx, cx, cy, th, th, Math.round(th * 0.24)); ctx.fillStyle = C.faint; ctx.fill();
          ctx.fillStyle = d.color; ctx.font = "700 " + Math.round(th * 0.42) + "px " + TITLE; ctx.textAlign = "center";
          ctx.fillText(it.name.replace(/^(서울|부산|제주|강릉|전주|경주|안동|춘천|여수|통영)\s/, "").charAt(0), cx + th / 2, cy + th * 0.64); ctx.textAlign = "left";
        }
        /* 순서 번호 */
        ctx.beginPath(); ctx.arc(cx + th - 4, cy + 6, Math.round(row * 0.17), 0, Math.PI * 2); ctx.fillStyle = d.color; ctx.fill();
        ctx.fillStyle = C.bgDeep; ctx.font = "700 " + Math.round(row * 0.2) + "px " + BODY; ctx.textAlign = "center";
        ctx.fillText(String(i + 1), cx + th - 4, cy + 6 + Math.round(row * 0.07)); ctx.textAlign = "left";
        var tx = cx + th + 34;
        ctx.fillStyle = C.ink; ctx.font = "600 " + fs + "px " + BODY;
        ctx.fillText(fit(ctx, it.name, W - PAD - tx), tx, y + row / 2 - 2);
        ctx.fillStyle = C.sub; ctx.font = "400 " + Math.round(fs * 0.72) + "px " + BODY;
        ctx.fillText(fit(ctx, it.area || "", W - PAD - tx), tx, y + row / 2 + fs * 0.95);
        y += row; drawn++;
      });
      if (show.length < d.items.length) {
        ctx.fillStyle = C.sub; ctx.font = "500 28px " + BODY;
        ctx.fillText("+ " + (d.items.length - show.length) + "곳 더", PAD + th + 34, y + 30); y += 48; drawn++;
      }
      y += GAP;
    });

    /* 아래 문구 */
    ctx.fillStyle = "rgba(255,255,255,0.14)"; ctx.fillRect(PAD, H - 140, W - PAD * 2, 2);
    ctx.fillStyle = C.sub; ctx.font = "500 30px " + BODY; ctx.fillText("요기조기에서 만든 여행 일정", PAD, H - 78);
    ctx.textAlign = "right"; ctx.fillStyle = C.almond; ctx.font = "600 30px " + BODY;
    ctx.fillText("jojmm.github.io/yogijogi", W - PAD, H - 78); ctx.textAlign = "left";
    return cv;
  }

  function toBlob(cv) {
    return new Promise(function (res, rej) {
      try { cv.toBlob(function (b) { b ? res(b) : rej(new Error("empty")); }, "image/png"); }
      catch (e) { rej(e); }  /* 사진 때문에 저장이 막힌 경우 (file://) */
    });
  }

  /* ---------- 미리보기 창 ---------- */
  var modal = null, url = null, file = null, lastFocus = null;
  function close() {
    if (!modal) return;
    modal.classList.remove("open");
    setTimeout(function () { if (modal) modal.hidden = true; }, 200);
    if (lastFocus) lastFocus.focus({ preventScroll: true });
  }
  function ensureModal() {
    if (modal) return modal;
    modal = document.createElement("div");
    modal.className = "story-modal"; modal.hidden = true;
    modal.setAttribute("role", "dialog"); modal.setAttribute("aria-modal", "true"); modal.setAttribute("aria-labelledby", "story-title");
    modal.innerHTML =
      '<div class="story-box"><div class="story-head"><h2 id="story-title">스토리 이미지</h2>' +
      '<button type="button" class="fp-close story-x" aria-label="닫기">' + (window.KTGIcon ? window.KTGIcon.close : "×") + '</button></div>' +
      '<img class="story-img" alt="내 여행 일정 이미지 미리보기">' +
      '<p class="story-note"></p>' +
      '<div class="story-btns"><button type="button" class="btn btn-primary story-save">이미지 저장</button>' +
      '<button type="button" class="btn btn-line story-share" hidden>바로 공유</button></div></div>';
    document.body.appendChild(modal);
    modal.addEventListener("click", function (e) {
      if (e.target === modal || e.target.closest(".story-x")) close();
      if (e.target.closest(".story-save")) download();
      if (e.target.closest(".story-share")) share();
    });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && modal && !modal.hidden) close(); });
    return modal;
  }
  function download() {
    var a = document.createElement("a");
    a.href = url; a.download = file.name;
    document.body.appendChild(a); a.click(); a.remove();
    toast("이미지를 저장했어요. 인스타그램 스토리에 올려 보세요.");
  }
  function share() {
    navigator.share({ files: [file], title: "요기조기 여행 일정" }).catch(function () { /* 사용자가 취소 */ });
  }

  btn.addEventListener("click", async function () {
    var data = collect();
    if (!data.count) { toast("일정에 장소를 넣으면 이미지로 저장할 수 있어요."); return; }
    lastFocus = document.activeElement;
    btn.disabled = true; btn.setAttribute("aria-busy", "true");
    var note = "";
    try {
      var blob;
      try { blob = await toBlob(await render(true)); }
      catch (e) { blob = await toBlob(await render(false)); note = "파일로 바로 열어서 사진은 빼고 만들었어요. 웹 주소로 열면 사진까지 들어가요."; }
      if (url) URL.revokeObjectURL(url);
      url = URL.createObjectURL(blob);
      var name = "yogijogi-" + (data.title.replace(/[^\w가-힣-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 30) || "plan") + ".png";
      file = new File([blob], name, { type: "image/png" });
      ensureModal();
      modal.querySelector(".story-img").src = url;
      modal.querySelector(".story-note").textContent = note || "1080 × 1920 크기라 인스타그램 스토리에 꽉 차게 들어가요.";
      modal.querySelector(".story-share").hidden = !(navigator.canShare && navigator.canShare({ files: [file] }));
      modal.hidden = false;
      requestAnimationFrame(function () { modal.classList.add("open"); modal.querySelector(".story-save").focus({ preventScroll: true }); });
    } catch (e) {
      toast("이미지를 만들지 못했어요. 다시 시도해 주세요.");
    } finally {
      btn.disabled = false; btn.removeAttribute("aria-busy");
    }
  });
})();
