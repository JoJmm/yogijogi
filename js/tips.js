/* =========================================================
   여행 팁
   1. 날씨 보고 짐 싸기 : Open-Meteo 날씨·대기질 API (열쇠 필요 없음)
      - 미세먼지(7일 안), 해 뜨는·지는 시각(직접 계산)
      - 16일 안 : 일기 예보 / 그보다 먼 날 : 작년 같은 날 실제 날씨
      - 날씨에 따라 체크리스트에 준비물을 자동으로 넣고 빼기
   2. 준비물 체크리스트 저장 · 진행률 · 내 항목 추가
   3. 지금 내 위치 좌표 보기 (위급할 때 신고용)
   4. 자주 묻는 질문 모두 펼치기
   ========================================================= */
(function () {
  "use strict";
  var D = window.KTG, U = window.KTGUtil, $ = U.$, $all = U.$all, el = U.el, esc = U.esc, S = window.KTGStore;
  var toast = window.KTGToast;
  var KEY = "ktg-checklist", WX_KEY = "ktg-weather";
  var list = $(".checklist ul"), box = $(".checklist");
  /* 저장소 값 검증 : 체크 ID와 내 준비물은 정해진 모양만 허용 */
  var ID_RE = /^(c[1-8]|cu\d{6,16}|w-[a-z]{2,12})$/;
  function loadState() {
    var raw = S.get(KEY, null), st = { checked: [], custom: [] };
    if (!raw || typeof raw !== "object") return st;
    if (Array.isArray(raw.checked)) st.checked = raw.checked.filter(function (c) { return typeof c === "string" && ID_RE.test(c); }).slice(0, 100);
    if (Array.isArray(raw.custom)) st.custom = raw.custom.filter(function (c) {
      return c && typeof c.id === "string" && /^cu\d{6,16}$/.test(c.id) && typeof c.text === "string";
    }).map(function (c) { return { id: c.id, text: c.text.slice(0, 30) }; }).slice(0, 30);
    return st;
  }
  var state = loadState();

  /* ---------- 체크리스트 ---------- */
  function bind(cb) {
    cb.checked = state.checked.indexOf(cb.id) > -1;
    cb.addEventListener("change", function () {
      state.checked = state.checked.filter(function (c) { return c !== cb.id; });
      if (cb.checked) state.checked.push(cb.id);
      save();
    });
  }
  function save() { S.set(KEY, state); progress(); }

  function addItem(text, id) {
    var li = el("li", { class: "custom" });
    li.innerHTML = '<input type="checkbox" id="' + id + '"><label for="' + id + '">' + esc(text) + '</label>' +
      '<button type="button" class="del" aria-label="' + esc(text) + ' 삭제">×</button>';
    list.appendChild(li);
    $(".del", li).addEventListener("click", function () {
      state.custom = state.custom.filter(function (c) { return c.id !== id; });
      state.checked = state.checked.filter(function (c) { return c !== id; });
      li.remove(); save();
    });
    bind($("input", li));
  }

  var prog = el("div", { class: "ck-progress" }, '<div class="ck-bar"><i></i></div><p></p>');
  $("h3", box).insertAdjacentElement("afterend", prog);
  /* 날씨 맞춤 준비물이 들어갈 자리 */
  var wxGroup = el("div", { class: "ck-weather", hidden: "" }, '<p class="ck-wx-head"></p><ul></ul>');
  prog.insertAdjacentElement("afterend", wxGroup);
  var baseHead = el("p", { class: "ck-base-head" }, "기본 준비물");
  wxGroup.insertAdjacentElement("afterend", baseHead);

  function allBoxes() { return $all("input[type=checkbox]", box); }
  function progress() {
    var all = allBoxes(), done = all.filter(function (c) { return c.checked; }).length;
    $("i", prog).style.width = (all.length ? done / all.length * 100 : 0) + "%";
    $("p", prog).innerHTML = done === all.length && all.length ? "<b>준비 끝!</b> 즐거운 여행 되세요." : "<b>" + done + " / " + all.length + "</b> 준비 완료";
  }

  $all("input[type=checkbox]", list).forEach(bind);
  state.custom.forEach(function (c) { addItem(c.text, c.id); });

  var form = el("form", { class: "ck-add" });
  form.innerHTML = '<label class="sr-only" for="ck-new">준비물 추가</label><input id="ck-new" type="text" maxlength="30" placeholder="내 준비물 추가 (예: 수영복)"><button type="submit" class="btn btn-primary">추가</button>' +
    '<button type="button" class="ck-reset">체크 모두 해제</button>';
  box.appendChild(form);
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var v = $("#ck-new").value.trim();
    if (!v) return;
    var id = "cu" + Date.now();
    state.custom.push({ id: id, text: v });
    addItem(v, id); $("#ck-new").value = ""; save();
  });
  $(".ck-reset", form).addEventListener("click", function () {
    state.checked = []; allBoxes().forEach(function (c) { c.checked = false; }); save();
  });

  /* 날씨 맞춤 준비물 그리기 (바뀌면 새로 생긴 항목이 반짝) */
  function renderWxItems(items, label, prevIds) {
    var ul = $("ul", wxGroup);
    if (!items.length) { wxGroup.hidden = true; baseHead.hidden = true; ul.innerHTML = ""; progress(); return; }
    wxGroup.hidden = false; baseHead.hidden = false;
    $(".ck-wx-head", wxGroup).innerHTML = '<span class="wx-chip">날씨 맞춤</span>' + esc(label);
    ul.innerHTML = items.map(function (it) {
      var fresh = prevIds && prevIds.indexOf(it.id) < 0;
      return '<li class="wx-item' + (fresh ? " fresh" : "") + '"><input type="checkbox" id="' + it.id + '"><label for="' + it.id + '">' + esc(it.text) +
        '<small>' + esc(it.why) + '</small></label></li>';
    }).join("");
    $all("input", ul).forEach(bind);
    progress();
  }

  /* ---------- 1. 날씨 ---------- */
  var WMO = {
    0: ["☀️", "맑음"], 1: ["🌤️", "대체로 맑음"], 2: ["⛅", "구름 조금"], 3: ["☁️", "흐림"],
    45: ["🌫️", "안개"], 48: ["🌫️", "안개"],
    51: ["🌦️", "이슬비"], 53: ["🌦️", "이슬비"], 55: ["🌦️", "이슬비"], 56: ["🌧️", "어는 비"], 57: ["🌧️", "어는 비"],
    61: ["🌧️", "약한 비"], 63: ["🌧️", "비"], 65: ["🌧️", "강한 비"], 66: ["🌧️", "어는 비"], 67: ["🌧️", "어는 비"],
    71: ["🌨️", "약한 눈"], 73: ["🌨️", "눈"], 75: ["❄️", "많은 눈"], 77: ["🌨️", "싸락눈"],
    80: ["🌦️", "소나기"], 81: ["🌧️", "소나기"], 82: ["⛈️", "강한 소나기"], 85: ["🌨️", "눈 소나기"], 86: ["❄️", "강한 눈 소나기"],
    95: ["⛈️", "뇌우"], 96: ["⛈️", "우박 뇌우"], 99: ["⛈️", "우박 뇌우"]
  };
  function wmo(c) { return WMO[c] || ["🌡️", "날씨"]; }
  var DAY = ["일", "월", "화", "수", "목", "금", "토"];
  function ymd(d) { return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function parse(s) { var p = s.split("-").map(Number); return new Date(p[0], p[1] - 1, p[2]); }
  function addDays(d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; }
  function md(d) { return (d.getMonth() + 1) + "/" + d.getDate(); }

  var placeSel = $("#wx-place"), startIn = $("#wx-start"), daysSel = $("#wx-days"), result = $(".wx-result");
  placeSel.innerHTML = Object.keys(D.regions).map(function (r) {
    return '<optgroup label="' + D.regions[r].name + '">' + D.places.filter(function (p) { return p.region === r; }).map(function (p) {
      return '<option value="' + p.id + '">' + esc(p.name) + ' (' + esc(p.area) + ')</option>';
    }).join("") + '</optgroup>';
  }).join("");
  var today = new Date(); today.setHours(0, 0, 0, 0);
  startIn.min = ymd(today);
  startIn.max = ymd(addDays(today, 365));
  var saved = (function (w) {
    if (!w || typeof w !== "object" || !w.q || typeof w.q !== "object") return null;
    var q = w.q, okPlace = D.places.some(function (p) { return p.id === q.place; });
    if (!okPlace || typeof q.start !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(q.start) || [1, 2, 3, 4, 5, 7].indexOf(+q.days) < 0) return null;
    var items = Array.isArray(w.items) ? w.items.filter(function (i) {
      return i && typeof i.id === "string" && /^w-[a-z]{2,12}$/.test(i.id) && typeof i.text === "string" && typeof i.why === "string";
    }).map(function (i) { return { id: i.id, text: i.text.slice(0, 40), why: i.why.slice(0, 60) }; }).slice(0, 20) : [];
    return { q: { place: q.place, start: q.start, days: +q.days, mode: q.mode === "past" ? "past" : "forecast" }, items: items, label: typeof w.label === "string" ? w.label.slice(0, 60) : "" };
  })(S.get(WX_KEY, null));
  startIn.value = ymd(addDays(today, 3));
  if (saved && saved.q) {
    placeSel.value = saved.q.place;
    if (parse(saved.q.start) >= today) startIn.value = saved.q.start;
    daysSel.value = String(saved.q.days);
  }

  /* 바깥 API 응답은 믿지 않고 숫자만 받기 (보안·안정성) */
  function num(v) { return typeof v === "number" && isFinite(v) ? v : null; }
  function arr(v, n) { return Array.isArray(v) ? v.slice(0, n) : []; }

  /* 해 뜨는·지는 시각 계산 (NOAA 근사식, 오차 1~2분) : API 없이 위도·경도·날짜로 계산 */
  function sunTimes(date, lat, lon) {
    var start = new Date(date.getFullYear(), 0, 0), n = Math.floor((date - start) / 86400000);
    var g = 2 * Math.PI / 365 * (n - 1);
    var eq = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
    var decl = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
    var r = Math.PI / 180, la = lat * r;
    var ha = Math.acos(Math.cos(90.833 * r) / (Math.cos(la) * Math.cos(decl)) - Math.tan(la) * Math.tan(decl)) / r;
    var rise = 720 - 4 * (lon + ha) - eq + 540, set = 720 - 4 * (lon - ha) - eq + 540;
    return { rise: rise, set: set };
  }
  function hm(min) { min = Math.round(min); return ("0" + Math.floor(min / 60)).slice(-2) + ":" + ("0" + (min % 60)).slice(-2); }

  /* 미세먼지 등급 (환경부 통합대기 기준, 하루 평균) */
  function pmGrade(pm10, pm25) {
    var g10 = pm10 == null ? 0 : pm10 <= 30 ? 1 : pm10 <= 80 ? 2 : pm10 <= 150 ? 3 : 4;
    var g25 = pm25 == null ? 0 : pm25 <= 15 ? 1 : pm25 <= 35 ? 2 : pm25 <= 75 ? 3 : 4;
    var g = Math.max(g10, g25);
    return { g: g, name: ["", "좋음", "보통", "나쁨", "매우 나쁨"][g] };
  }
  function airDaily(air, startStr, n) {
    if (!air || !air.hourly) return null;
    var t = arr(air.hourly.time, 24 * 8), p10 = arr(air.hourly.pm10, 24 * 8), p25 = arr(air.hourly.pm2_5, 24 * 8);
    var out = [];
    for (var i = 0; i < n; i++) {
      var day = ymd(addDays(parse(startStr), i)), a = [], b = [];
      t.forEach(function (ts, k) { if (typeof ts === "string" && ts.slice(0, 10) === day) { var x = num(p10[k]), y = num(p25[k]); if (x != null) a.push(x); if (y != null) b.push(y); } });
      var avg = function (v) { return v.length ? v.reduce(function (s, x) { return s + x; }, 0) / v.length : null; };
      var m10 = avg(a), m25 = avg(b);
      out.push(m10 == null && m25 == null ? null : { pm10: m10, pm25: m25, grade: pmGrade(m10, m25) });
    }
    return out;
  }

  /* 날씨 → 준비물 규칙 */
  function packing(days, place, isPast) {
    var out = [], add = function (id, text, why) { if (!out.some(function (o) { return o.id === id; })) out.push({ id: id, text: text, why: why }); };
    var maxT = Math.max.apply(null, days.map(function (d) { return d.tmax; }));
    var minT = Math.min.apply(null, days.map(function (d) { return d.tmin; }));
    var rainDays = days.filter(function (d) { return (d.pop != null ? d.pop >= 50 : false) || d.rain >= 1; });
    var heavy = days.filter(function (d) { return d.rain >= 20; });
    var snow = days.filter(function (d) { return d.snow > 0; });
    var windy = days.filter(function (d) { return d.wind >= 30; });
    var uv = days.filter(function (d) { return d.uv != null && d.uv >= 6; });
    var gap = Math.max.apply(null, days.map(function (d) { return d.tmax - d.tmin; }));
    var pre = isPast ? "작년 이맘때 " : "";
    if (rainDays.length) {
      var r = rainDays[0];
      add("w-umbrella", "우산 꼭 챙기기", pre + md(r.date) + (r.pop != null ? " 비 올 확률 " + r.pop + "%" : " 비 " + r.rain.toFixed(1) + "mm"));
      add("w-socks", "여벌 양말과 방수 신발", "비 오는 날 " + rainDays.length + "일");
    }
    if (heavy.length) add("w-raincoat", "우비 (양손이 자유로워요)", pre + md(heavy[0].date) + " 강한 비 " + heavy[0].rain.toFixed(0) + "mm");
    if (snow.length) add("w-snow", place.tags.indexOf("mountain") > -1 ? "아이젠 (눈 덮인 산길)" : "미끄럽지 않은 신발", pre + md(snow[0].date) + " 눈 소식");
    if (minT <= 0) {
      add("w-padding", "두꺼운 패딩", "가장 추운 날 " + Math.round(minT) + "°");
      add("w-gloves", "장갑과 목도리", "영하로 내려가요");
      add("w-hotpack", "핫팩", "밖에 오래 있는 일정이면 꼭");
    } else if (minT <= 8) {
      add("w-coat", "따뜻한 겉옷", "아침저녁 " + Math.round(minT) + "°까지 내려가요");
    }
    if (maxT >= 28) {
      add("w-cool", "얇고 바람 잘 통하는 옷", "가장 더운 날 " + Math.round(maxT) + "°");
      add("w-water", "물병 (자주 마시기)", "더위 먹지 않게");
    }
    if (uv.length || (maxT >= 25 && !rainDays.length)) add("w-sun", "선크림과 선글라스", uv.length ? "자외선 지수 " + Math.round(Math.max.apply(null, uv.map(function (d) { return d.uv; }))) + " (높음)" : "햇볕이 강해요");
    if (windy.length) add("w-wind", "바람막이", pre + md(windy[0].date) + " 바람 " + Math.round(windy[0].wind / 3.6) + "m/s");
    if (gap >= 10) add("w-layer", "걸쳐 입을 얇은 옷", "일교차 " + Math.round(gap) + "°");
    var dusty = days.filter(function (d) { return d.air && d.air.grade.g >= 3; });
    if (dusty.length) add("w-mask", "KF94 마스크", md(dusty[0].date) + " 미세먼지 " + dusty[0].air.grade.name);
    if (place.tags.indexOf("sea") > -1 && maxT >= 23) add("w-swim", "수영복과 여벌 옷", "바닷가 여행지");
    if (place.tags.indexOf("mountain") > -1) add("w-hike", "등산화와 간식", "산길을 걷는 여행지");
    return out;
  }

  function summary(days, isPast) {
    var maxT = Math.max.apply(null, days.map(function (d) { return d.tmax; }));
    var minT = Math.min.apply(null, days.map(function (d) { return d.tmin; }));
    var rain = days.filter(function (d) { return (d.pop != null && d.pop >= 50) || d.rain >= 1; }).length;
    var snow = days.filter(function (d) { return d.snow > 0; }).length;
    var mood = snow ? "눈 소식이 있어요" : rain ? "비 소식이 " + rain + "일 있어요" : maxT >= 28 ? "덥고 맑아요" : minT <= 0 ? "춥지만 맑아요" : "여행하기 좋은 날씨예요";
    return (isPast ? "작년 이맘때는 " : "") + mood;
  }

  function fetchJSON(url) {
    return fetch(url).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
  }

  var lastIds = (saved && saved.items) ? saved.items.map(function (i) { return i.id; }) : [];
  function show(data, q, place, air) {
    var d = data && data.daily, isPast = q.mode === "past";
    if (!d || !Array.isArray(d.time)) throw new Error("bad");
    var n = Math.min(d.time.length, 7);
    var A = air ? airDaily(air, q.start, n) : null;
    var days = [];
    for (var i = 0; i < n; i++) {
      var get = function (k) { return d[k] ? num(d[k][i]) : null; };
      var x = {
        date: addDays(parse(q.start), i), code: get("weather_code"), tmax: get("temperature_2m_max"), tmin: get("temperature_2m_min"),
        pop: get("precipitation_probability_max"), rain: get("precipitation_sum") || 0, snow: get("snowfall_sum") || 0,
        wind: get("wind_speed_10m_max") || 0, uv: get("uv_index_max"), air: A ? A[i] : null
      };
      x.sun = sunTimes(x.date, place.lat, place.lon);
      if (x.tmax != null && x.tmin != null) days.push(x);
    }
    if (!days.length) throw new Error("empty");
    var first = days[0], w = wmo(first.code);
    var end = days[days.length - 1].date;
    /* 야경 명소면 해 지는 시각, 바다면 해 뜨는 시각을 강조 */
    var sunLine = '<span>🌅 일출 ' + hm(first.sun.rise) + '</span><span>🌇 일몰 ' + hm(first.sun.set) + '</span>';
    var sunTip = "";
    if (place.tags.indexOf("night") > -1) sunTip = '야경은 해가 진 뒤 ' + hm(first.sun.set + 30) + '쯤부터가 가장 예뻐요.';
    else if (place.tags.indexOf("sea") > -1) sunTip = '바다 해돋이를 보려면 ' + hm(first.sun.rise - 20) + '까지 바닷가에 도착하세요.';
    else if (place.tags.indexOf("mountain") > -1) sunTip = '산은 해가 빨리 져요. ' + hm(first.sun.set - 120) + ' 전에는 내려오기 시작하세요.';
    var airChip = "";
    if (first.air) airChip = '<span class="wx-air g' + first.air.grade.g + '">미세먼지 ' + first.air.grade.name + '</span>';
    result.innerHTML =
      '<div class="wx-hero" data-bg="' + place.img + '">' +
        '<div class="wx-hero-in"><p class="wx-where">' + esc(place.name) + ' · ' + esc(place.area) + '</p>' +
        '<p class="wx-big"><span>' + w[0] + '</span>' + Math.round(first.tmax) + '°<small>/ ' + Math.round(first.tmin) + '°</small></p>' +
        '<p class="wx-sum">' + summary(days, isPast) + airChip + '</p>' +
        '<p class="wx-sun">' + sunLine + '</p>' +
        (sunTip ? '<p class="wx-suntip">' + sunTip + '</p>' : '') +
        '<p class="wx-range">' + md(days[0].date) + (days.length > 1 ? ' ~ ' + md(end) : '') + ' · ' + (isPast ? '작년 같은 날 실제 날씨' : '일기 예보') + '</p></div></div>' +
      '<ol class="wx-days">' + days.map(function (x) {
        var ww = wmo(x.code);
        return '<li><span class="wd-day">' + md(x.date) + ' <small>' + DAY[x.date.getDay()] + '</small></span>' +
          '<span class="wd-ico" title="' + ww[1] + '">' + ww[0] + '</span><span class="wd-txt">' + ww[1] +
          (x.air ? ' <em class="wd-air g' + x.air.grade.g + '" title="PM10 ' + Math.round(x.air.pm10 || 0) + ' · PM2.5 ' + Math.round(x.air.pm25 || 0) + '㎍/㎥">' + x.air.grade.name + '</em>' : '') + '</span>' +
          '<span class="wd-temp"><b>' + Math.round(x.tmax) + '°</b> ' + Math.round(x.tmin) + '°</span>' +
          '<span class="wd-rain">' + (x.pop != null ? '💧 ' + x.pop + '%' : (x.rain >= 0.1 ? '💧 ' + x.rain.toFixed(1) + 'mm' : '💧 0mm')) + '</span></li>';
      }).join("") + '</ol>' +
      (isPast ? '<p class="wx-note">출발일이 16일보다 멀어서 예보 대신 작년 같은 날의 실제 날씨를 보여 줘요. 날짜가 가까워지면 다시 확인해 보세요.</p>' : '') +
      (!A && !isPast ? '<p class="wx-note">미세먼지 예보는 오늘부터 7일 안의 날짜만 볼 수 있어요.</p>' : '');
    var items = packing(days, place, isPast);
    renderWxItems(items, place.name + " · " + md(days[0].date) + (days.length > 1 ? "~" + md(end) : ""), lastIds);
    lastIds = items.map(function (i) { return i.id; });
    S.set(WX_KEY, { q: q, items: items, label: place.name + " · " + md(days[0].date) + (days.length > 1 ? "~" + md(end) : "") });
    return items.length;
  }

  function lookup(silent) {
    var place = D.places.filter(function (p) { return p.id === placeSel.value; })[0];
    if (!startIn.value) { startIn.focus(); return; }
    var start = parse(startIn.value), n = +daysSel.value;
    if (start < today) { start = today; startIn.value = ymd(today); }
    var diff = Math.round((start - today) / 86400000);
    var endD = addDays(start, n - 1);
    var q = { place: place.id, start: ymd(start), days: n }, url;
    var common = "latitude=" + place.lat + "&longitude=" + place.lon + "&timezone=Asia%2FSeoul";
    if (diff + n - 1 <= 15) {
      q.mode = "forecast";
      url = "https://api.open-meteo.com/v1/forecast?" + common +
        "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,snowfall_sum,wind_speed_10m_max,uv_index_max" +
        "&start_date=" + ymd(start) + "&end_date=" + ymd(endD);
    } else {
      q.mode = "past";
      var ps = new Date(start), pe = new Date(endD);
      ps.setFullYear(start.getFullYear() - 1); pe.setFullYear(endD.getFullYear() - 1);
      url = "https://archive-api.open-meteo.com/v1/archive?" + common +
        "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,snowfall_sum,wind_speed_10m_max" +
        "&start_date=" + ymd(ps) + "&end_date=" + ymd(pe);
    }
    result.classList.add("loading");
    result.innerHTML = '<div class="wx-empty"><span class="wx-spin" aria-hidden="true"></span><b>' + esc(place.name) + ' 날씨를 불러오는 중…</b></div>';
    /* 미세먼지는 7일 안 예보만 있어서 그 안일 때만 같이 받고, 실패해도 날씨는 보여 주기 */
    var airP = Promise.resolve(null);
    if (q.mode === "forecast" && diff + n - 1 <= 6) {
      airP = fetchJSON("https://air-quality-api.open-meteo.com/v1/air-quality?" + common + "&hourly=pm10,pm2_5&start_date=" + ymd(start) + "&end_date=" + ymd(endD))
        .catch(function () { return null; });
    }
    Promise.all([fetchJSON(url), airP]).then(function (res) {
      var data = res[0], air = res[1];
      result.classList.remove("loading");
      var n2 = show(data, q, place, air);
      if (!silent) toast(n2 ? "날씨에 맞춰 준비물 " + n2 + "개를 체크리스트에 넣었어요." : "특별히 더 챙길 건 없어요. 기본 준비물만 확인하세요.", n2 ? { text: "보러 가기", onClick: function () { box.scrollIntoView({ behavior: "smooth", block: "start" }); } } : null);
    }).catch(function () {
      result.classList.remove("loading");
      result.innerHTML = '<div class="wx-empty error"><b>날씨를 불러오지 못했어요</b><p>인터넷 연결을 확인하고 다시 시도해 주세요. 체크리스트는 그대로 쓸 수 있어요.</p><button type="button" class="btn btn-line wx-retry">다시 시도</button></div>';
      $(".wx-retry", result).addEventListener("click", function () { lookup(); });
    });
  }
  $(".wx-form").addEventListener("submit", function (e) { e.preventDefault(); lookup(); });

  /* 저장해 둔 날씨 준비물은 바로 보여 주고, 날씨도 새로 불러오기 */
  if (saved && saved.items) renderWxItems(saved.items, saved.label || "", null);
  else { baseHead.hidden = true; }
  if (saved && saved.q) lookup(true);
  progress();

  /* ---------- 3. 지금 내 위치 좌표 ---------- */
  var locBtn = $("#sos-locate"), locOut = $(".sos-gps-out");
  if (locBtn) locBtn.addEventListener("click", function () {
    if (!navigator.geolocation) { locOut.textContent = "이 브라우저는 위치 확인을 지원하지 않아요."; return; }
    locOut.textContent = "위치를 확인하는 중…";
    navigator.geolocation.getCurrentPosition(function (pos) {
      var la = pos.coords.latitude.toFixed(5), lo = pos.coords.longitude.toFixed(5);
      locOut.innerHTML = '<b>위도 ' + la + ', 경도 ' + lo + '</b> (오차 약 ' + Math.round(pos.coords.accuracy) + 'm)<br>신고할 때 이 숫자를 불러 주세요. <button type="button" class="sos-copy">복사</button>';
      $(".sos-copy", locOut).addEventListener("click", function () {
        var t = "위도 " + la + ", 경도 " + lo;
        if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(t).then(function () { toast("좌표를 복사했어요."); });
        else window.prompt("아래 좌표를 복사하세요", t);
      });
    }, function (err) {
      locOut.textContent = err.code === 1 ? "위치 권한이 꺼져 있어요. 브라우저 설정에서 위치 사용을 허용해 주세요." : "위치를 찾지 못했어요. 주변 표지판 번호나 건물 이름을 알려 주세요.";
    }, { enableHighAccuracy: true, timeout: 10000 });
  });

  /* ---------- 4. 자주 묻는 질문 모두 펼치기 ---------- */
  var faq = $(".faq");
  if (faq) {
    var t = el("button", { type: "button", class: "faq-all" }, "모두 펼치기");
    faq.parentNode.insertBefore(t, faq);
    t.addEventListener("click", function () {
      var open = $all("details", faq).every(function (d) { return d.open; });
      $all("details", faq).forEach(function (d) { d.open = !open; });
      t.textContent = open ? "모두 펼치기" : "모두 접기";
    });
  }
})();
