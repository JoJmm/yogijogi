/* =========================================================
   요기조기 - 공통 데이터
   검색, 지도, 퀴즈, 즐겨찾기, 플래너가 모두 이 데이터를 함께 씁니다.
   ========================================================= */
window.KTG = {
  /* 위도·경도를 지도(viewBox 524x631) 좌표로 바꾸기 : 서울·부산·제주 위치로 맞춘 값 */
  project: function (lat, lon) { return [93.5 * lon - 11719.6, 4457.97 - 115.3 * lat]; },
  /* 두 지점 사이 직선 거리 (km) */
  distance: function (a, b) {
    var R = 6371, r = Math.PI / 180, dLat = (b.lat - a.lat) * r, dLon = (b.lon - a.lon) * r;
    var h = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return 2 * R * Math.asin(Math.sqrt(h));
  },
  regions: {
    seoul:       { name: "서울·경기", desc: "600년 수도의 고궁과 현대 도시가 함께 있는 곳" },
    gangwon:     { name: "강원", desc: "산과 동해 바다를 한 번에" },
    chungcheong: { name: "충청", desc: "백제의 역사와 내륙의 절경" },
    jeolla:      { name: "전라", desc: "맛과 멋, 넓은 갯벌과 남해의 야경" },
    gyeongsang:  { name: "경상", desc: "천년 고도 경주와 항구 도시 부산" },
    jeju:        { name: "제주", desc: "화산이 만든 섬, 세계자연유산" }
  },

  /* tags : history 역사 · hanok 한옥 · nature 자연 · mountain 산 · sea 바다 · night 야경
            city 도시 · walk 산책 · photo 사진 · rest 휴식 · activity 체험 · food 먹거리 */
  places: [
    { id: "gyeongbokgung", lat: 37.5796, lon: 126.977, name: "경복궁", region: "seoul", area: "서울 종로구", img: "images/seoul-gyeongbokgung.jpg",
      tags: ["history", "city", "walk", "photo"], seasons: ["spring", "autumn"],
      desc: "1395년에 세워진 조선의 정궁. 한복을 입으면 무료로 입장할 수 있습니다." },
    { id: "bukchon", lat: 37.5826, lon: 126.9836, name: "북촌한옥마을", region: "seoul", area: "서울 종로구", img: "images/seoul-bukchon.jpg",
      tags: ["hanok", "history", "walk", "photo"], seasons: ["spring", "summer", "autumn", "winter"],
      desc: "경복궁과 창덕궁 사이의 한옥 주거지. 주민이 사는 곳이라 조용히 둘러봐야 합니다." },
    { id: "hwaseong", lat: 37.2871, lon: 127.0119, name: "수원 화성", region: "seoul", area: "경기 수원시", img: "images/gyeonggi-suwon-hwaseong.jpg",
      tags: ["history", "walk", "night"], seasons: ["spring", "autumn"],
      desc: "정조가 쌓은 성곽. 1997년 유네스코 세계유산에 등재되었습니다." },
    { id: "seoraksan", lat: 38.1195, lon: 128.4656, name: "설악산", region: "gangwon", area: "강원 속초시 일대", img: "images/gangwon-seoraksan.jpg",
      tags: ["nature", "mountain", "activity", "photo"], seasons: ["autumn", "summer"],
      desc: "가을 단풍 명소로 손꼽히는 국립공원. 케이블카로 권금성에 오를 수 있습니다." },
    { id: "gangneung", lat: 37.7956, lon: 128.9086, name: "강릉 경포·안목해변", region: "gangwon", area: "강원 강릉시", img: "images/gangwon-gangneung.jpg",
      tags: ["sea", "rest", "photo", "food"], seasons: ["summer", "spring"],
      desc: "경포호와 경포해변, 바다를 보며 커피를 마시는 안목해변 커피거리." },
    { id: "danyang", lat: 36.9926, lon: 128.3439, name: "단양 도담삼봉", region: "chungcheong", area: "충북 단양군", img: "images/chungcheong-danyang.jpg",
      tags: ["nature", "activity", "photo", "night"], seasons: ["spring", "summer", "autumn"],
      desc: "남한강 위에 솟은 세 봉우리. 단양팔경의 첫째로 꼽힙니다." },
    { id: "gongju", lat: 36.4636, lon: 127.1244, name: "공주 공산성", region: "chungcheong", area: "충남 공주시", img: "images/chungcheong-gongju.jpg",
      tags: ["history", "walk", "rest"], seasons: ["spring", "autumn"],
      desc: "백제 웅진 시기의 왕성. 2015년 백제역사유적지구로 세계유산에 올랐습니다." },
    { id: "jeonju", lat: 35.815, lon: 127.153, name: "전주 한옥마을", region: "jeolla", area: "전북 전주시", img: "images/jeolla-jeonju-hanok.jpg",
      tags: ["hanok", "food", "walk", "photo", "history"], seasons: ["spring", "summer", "autumn", "winter"],
      desc: "700여 채의 한옥이 모인 도심 속 마을. 경기전과 전동성당이 가깝습니다." },
    { id: "suncheon", lat: 34.886, lon: 127.509, name: "순천만 습지", region: "jeolla", area: "전남 순천시", img: "images/jeolla-suncheon-bay.jpg",
      tags: ["nature", "rest", "photo", "walk"], seasons: ["autumn"],
      desc: "끝없는 갈대밭과 S자 물길로 유명한 연안 습지. 갈대는 10~11월이 절정입니다." },
    { id: "yeosu", lat: 34.74, lon: 127.735, name: "여수 돌산대교", region: "jeolla", area: "전남 여수시", img: "images/jeolla-yeosu-dolsan.jpg",
      tags: ["night", "sea", "photo"], seasons: ["spring", "summer", "autumn", "winter"],
      desc: "여수 시내와 돌산도를 잇는 다리. 밤바다에 비친 조명이 여수 밤바다의 대표 풍경입니다." },
    { id: "haeundae", lat: 35.1587, lon: 129.1604, name: "부산 해운대", region: "gyeongsang", area: "부산 해운대구", img: "images/gyeongsang-busan-haeundae.jpg",
      tags: ["sea", "city", "night", "rest"], seasons: ["summer"],
      desc: "대한민국을 대표하는 해수욕장. 해변열차가 다니는 블루라인파크도 가깝습니다." },
    { id: "gamcheon", lat: 35.0975, lon: 129.0106, name: "부산 감천문화마을", region: "gyeongsang", area: "부산 사하구", img: "images/gyeongsang-busan-gamcheon.jpg",
      tags: ["photo", "walk", "city"], seasons: ["spring", "summer", "autumn", "winter"],
      desc: "산비탈을 따라 늘어선 알록달록한 집과 골목마다 숨은 벽화." },
    { id: "bulguksa", lat: 35.79, lon: 129.332, name: "경주 불국사", region: "gyeongsang", area: "경북 경주시", img: "images/gyeongsang-gyeongju-bulguksa.jpg",
      tags: ["history", "photo", "walk"], seasons: ["spring", "autumn"],
      desc: "석굴암과 함께 1995년 우리나라 최초의 유네스코 세계유산이 되었습니다." },
    { id: "seongsan", lat: 33.458, lon: 126.9425, name: "성산일출봉", region: "jeju", area: "제주 서귀포시", img: "images/jeju-seongsan.jpg",
      tags: ["nature", "sea", "photo"], seasons: ["spring", "summer", "autumn", "winter"],
      desc: "바다에서 솟아오른 화산체. 2007년 세계자연유산에 등재되었습니다." },
    { id: "hallasan", lat: 33.3617, lon: 126.5292, name: "한라산", region: "jeju", area: "제주", img: "images/jeju-hallasan.jpg",
      tags: ["mountain", "nature", "activity"], seasons: ["winter", "autumn", "spring"],
      desc: "남한에서 가장 높은 산(1,947m). 백록담까지 가는 코스는 사전 예약이 필요합니다." }
  ],

  /* cat : rice 밥·국물 · meat 고기·생선 · noodle 면 · snack 간식 */
  foods: [
    { id: "jeonju-bibimbap", lat: 35.815, lon: 127.153, name: "전주 비빔밥", region: "jeolla", area: "전북 전주", cat: "rice", img: "images/food-jeonju-bibimbap.jpg",
      desc: "놋그릇에 담은 밥 위에 콩나물, 육회, 황포묵 등 고명을 올려 비벼 먹습니다." },
    { id: "busan-dwaeji-gukbap", lat: 35.1578, lon: 129.06, name: "돼지국밥", region: "gyeongsang", area: "부산", cat: "rice", img: "images/food-busan-dwaeji-gukbap.jpg",
      desc: "돼지 뼈를 오래 고아 낸 뽀얀 국물에 수육과 밥을 말아 먹는 부산의 대표 음식." },
    { id: "gangneung-sundubu", lat: 37.7907, lon: 128.9147, name: "초당순두부", region: "gangwon", area: "강원 강릉", cat: "rice", img: "images/food-gangneung-sundubu.jpg",
      desc: "동해 바닷물을 간수로 써서 만든 부드럽고 고소한 순두부." },
    { id: "chuncheon-dakgalbi", lat: 37.8813, lon: 127.7298, name: "춘천 닭갈비", region: "gangwon", area: "강원 춘천", cat: "meat", img: "images/food-chuncheon-dakgalbi.jpg",
      desc: "양념한 닭고기를 채소, 떡과 함께 철판에 볶아 먹고 마지막엔 밥을 볶습니다." },
    { id: "andong-jjimdak", lat: 36.5665, lon: 128.7292, name: "안동찜닭", region: "gyeongsang", area: "경북 안동", cat: "meat", img: "images/food-andong-jjimdak.jpg",
      desc: "닭고기에 감자, 당면을 넣고 간장 양념으로 졸인 달고 짭짤한 요리." },
    { id: "jeju-heukdwaeji", lat: 33.4996, lon: 126.5312, name: "제주 흑돼지", region: "jeju", area: "제주", cat: "meat", img: "images/food-jeju-heukdwaeji.jpg",
      desc: "두툼한 흑돼지를 숯불에 구워 멸치젓(멜젓)에 찍어 먹습니다." },
    { id: "jeju-galchi-jorim", lat: 33.2541, lon: 126.56, name: "제주 갈치조림", region: "jeju", area: "제주", cat: "meat", img: "images/food-jeju-galchi-jorim.jpg",
      desc: "은갈치를 무, 감자와 함께 매콤한 양념에 졸인 요리. 통갈치조림도 인기입니다." },
    { id: "busan-milmyeon", lat: 35.135, lon: 129.065, name: "부산 밀면", region: "gyeongsang", area: "부산", cat: "noodle", img: "images/food-busan-milmyeon.jpg",
      desc: "한국전쟁 때 피란민들이 밀가루로 냉면을 만들어 먹은 데서 시작되었습니다." },
    { id: "jeju-gogi-guksu", lat: 33.51, lon: 126.52, name: "제주 고기국수", region: "jeju", area: "제주", cat: "noodle", img: "images/food-jeju-gogi-guksu.jpg",
      desc: "돼지 뼈 육수에 중면을 말고 두툼한 수육을 올린 국수." },
    { id: "chuncheon-makguksu", lat: 37.87, lon: 127.74, name: "춘천 막국수", region: "gangwon", area: "강원 춘천", cat: "noodle", img: "images/food-chuncheon-makguksu.jpg",
      desc: "메밀로 뽑은 면에 양념장과 동치미 국물을 곁들여 먹습니다." },
    { id: "busan-ssiat-hotteok", lat: 35.098, lon: 129.03, name: "씨앗호떡", region: "gyeongsang", area: "부산 남포동", cat: "snack", img: "images/food-busan-ssiat-hotteok.jpg",
      desc: "기름에 구운 호떡을 갈라 해바라기씨 같은 견과류를 가득 채웁니다." },
    { id: "gyeongju-hwangnam-ppang", lat: 35.838, lon: 129.21, name: "황남빵", region: "gyeongsang", area: "경북 경주", cat: "snack", img: "images/food-gyeongju-hwangnam-ppang.jpg",
      desc: "경주 황남동에서 시작된 팥빵. 얇은 껍질 안에 팥소가 가득합니다." },
    { id: "seoul-tteokbokki", lat: 37.565, lon: 127.015, name: "신당동 즉석떡볶이", region: "seoul", area: "서울 신당동", cat: "snack", img: "images/food-seoul-tteokbokki.jpg",
      desc: "떡, 어묵, 라면사리를 식탁에서 바로 끓여 먹는 떡볶이." }
  ],

  festivals: [
    { id: "jinhae",  name: "진해군항제", months: [3, 4], season: "spring", place: "경남 창원시 진해구", desc: "국내 최대 규모의 벚꽃 축제", spot: "여좌천 로망스다리, 경화역 벚꽃길" },
    { id: "hampyeong", name: "함평나비대축제", months: [4, 5], season: "spring", place: "전남 함평군", desc: "나비와 봄꽃을 주제로 한 생태 축제", spot: "함평엑스포공원" },
    { id: "boryeong", name: "보령머드축제", months: [7], season: "summer", place: "충남 보령시 대천해수욕장", desc: "머드를 이용한 체험과 놀이", spot: "대천해수욕장 머드 체험장" },
    { id: "busansea", name: "부산바다축제", months: [8], season: "summer", place: "부산 해수욕장 일대", desc: "해변 공연과 다양한 물놀이 행사", spot: "해운대·광안리 해수욕장" },
    { id: "biff",    name: "부산국제영화제", months: [9, 10], season: "autumn", place: "부산 영화의전당 일대", desc: "아시아를 대표하는 국제 영화제", spot: "영화의전당, 해운대 일대" },
    { id: "andong",  name: "안동국제탈춤페스티벌", months: [9, 10], season: "autumn", place: "경북 안동시", desc: "하회별신굿탈놀이와 세계 각국의 탈춤 공연", spot: "탈춤공원, 하회마을" },
    { id: "jinju",   name: "진주남강유등축제", months: [10], season: "autumn", place: "경남 진주시 남강 일대", desc: "강 위를 수놓는 수만 개의 등불", spot: "진주성과 남강 위 유등" },
    { id: "hwacheon", name: "화천산천어축제", months: [1], season: "winter", place: "강원 화천군", desc: "꽁꽁 언 강 위에서 즐기는 얼음낚시", spot: "화천천 얼음 광장" },
    { id: "taebaek", name: "태백산눈축제", months: [1, 2], season: "winter", place: "강원 태백시", desc: "대형 눈 조각과 겨울 산행", spot: "태백산국립공원, 황지연못" }
  ],

  seasonName: { spring: "봄", summer: "여름", autumn: "가을", winter: "겨울" },
  catName: { rice: "밥·국물", meat: "고기·생선", noodle: "면", snack: "간식" },
  tagName: {
    history: "역사", hanok: "한옥", nature: "자연", mountain: "산", sea: "바다", night: "야경",
    city: "도시", walk: "산책", photo: "사진", rest: "휴식", activity: "체험", food: "먹거리"
  },

  /* 통합 검색에 들어가는 페이지·팁 */
  pages: [
    { name: "지역별 여행지", url: "regions.html", sub: "6개 권역, 15곳" },
    { name: "지역 음식", url: "food.html", sub: "13가지 향토 음식" },
    { name: "계절·축제", url: "festival.html", sub: "사계절 여행과 대표 축제" },
    { name: "여행 팁", url: "tips.html", sub: "교통, 앱, 준비물, 자주 묻는 질문" },
    { name: "내 여행 플래너", url: "planner.html", sub: "즐겨찾기로 일정 짜기" },
    { name: "지도로 찾기", url: "index.html#map", sub: "권역별 여행지와 음식" },
    { name: "나랑 맞는 곳 찾기", url: "index.html#quiz", sub: "질문 4개로 여행지 추천" },
    { name: "1330 관광통역안내", url: "tips.html#help-1330", sub: "여행 중 도움이 필요할 때" },
    { name: "교통수단 비교", url: "tips.html#transport", sub: "KTX, 버스, 항공, 렌터카" },
    { name: "준비물 체크리스트", url: "tips.html#checklist", sub: "떠나기 전 확인" }
  ],

  monthToSeason: function (m) {
    if (m >= 3 && m <= 5) return "spring";
    if (m >= 6 && m <= 8) return "summer";
    if (m >= 9 && m <= 11) return "autumn";
    return "winter";
  }
};
