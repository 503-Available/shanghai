/* =========================================================
   상하이 가족여행 2026 — 동작 로직 (삿포로 앱 구조 재사용)
   데이터(trip.json)를 읽어 화면을 그립니다.
   체크 상태는 각자 휴대폰(localStorage)에만 저장합니다. (D5)
   ========================================================= */
(function () {
  'use strict';

  // ---------- 1. 상태 ----------
  var trip = null;            // trip.json 내용
  var dataModified = '';      // trip.json 이 서버에 반영된 시각 (Last-Modified)
  var REPO = 'https://github.com/503-Available/shanghai';   // 관리자 메뉴용
  var placeById = {};
  var state = { tab: 'schedule', dayIndex: 0 };
  var view = document.getElementById('view');

  // ---------- 2. 휴대폰 저장소 (실패해도 앱은 동작) ----------
  var STORE_KEY = 'shanghai2026:';
  function load(key, fallback) {
    try {
      var v = localStorage.getItem(STORE_KEY + key);
      return v === null ? fallback : JSON.parse(v);
    } catch (e) { return fallback; }
  }
  function save(key, value) {
    try { localStorage.setItem(STORE_KEY + key, JSON.stringify(value)); } catch (e) { /* 저장 불가 환경 */ }
  }

  // ---------- 3. 선 아이콘 (직접 그린 SVG, 오프라인에서도 표시) ----------
  var ICON = {
    calendar: '<rect x="3" y="4.5" width="18" height="16" rx="3"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/>',
    utensils: '<path d="M6 3v6a3 3 0 0 0 6 0V3M9 3v18M18 21V3c-2.5 1.2-4 3.6-4 6.5V14h4"/>',
    camera: '<path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="3.5"/>',
    bag: '<path d="M5 7h14l-1 13a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1L5 7z"/><path d="M9 10V6a3 3 0 0 1 6 0v4"/>',
    ticket: '<path d="M4 6h16a1 1 0 0 1 1 1v3a2 2 0 0 0 0 4v3a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-3a2 2 0 0 0 0-4V7a1 1 0 0 1 1-1z"/><path d="M15 6v2M15 11v2M15 16v2"/>',
    train: '<rect x="5" y="3" width="14" height="14" rx="3"/><path d="M5 11h14M9 21l1.5-4M15 21l-1.5-4"/><circle cx="9" cy="14" r=".8"/><circle cx="15" cy="14" r=".8"/>',
    plane: '<path d="M21 3 3 10.5l7 3 3 7L21 3z"/><path d="M10 13.5 21 3"/>',
    bed: '<path d="M3 18V6M3 14h18v4M21 14v-2a3 3 0 0 0-3-3h-7v5"/><circle cx="7" cy="11" r="2"/>',
    bus: '<rect x="4" y="3" width="16" height="15" rx="3"/><path d="M4 11h16M8 21v-3M16 21v-3"/><circle cx="8" cy="14.5" r=".8"/><circle cx="16" cy="14.5" r=".8"/>',
    pin: '<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    ban: '<circle cx="12" cy="12" r="9"/><path d="m5.6 5.6 12.8 12.8"/>',
    yen: '<path d="M7 4l5 7 5-7M12 11v9M8 13h8M8 16.5h8"/>',
    phone: '<path d="M5 4h3.5l1.5 4-2 1.5a11 11 0 0 0 6.5 6.5l1.5-2 4 1.5V19a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
    nav: '<path d="M3 11 21 3l-8 18-2-8-8-2z"/>',
    chev: '<path d="m9 6 6 6-6 6"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16v4z"/>',
    pulse: '<path d="M3 12h4l3 8 4-16 3 8h4"/>',
    file: '<path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8l-5-5z"/><path d="M14 3v5h5"/>',
    refresh: '<path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"/>',
    external: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
    snow: '<path d="M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9 4l3 2 3-2M9 20l3-2 3 2"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    cloudSun: '<path d="M12 3v1.5M5.6 5.6l1 1M3 12h1.5M17.4 6.6l1-1"/><path d="M8.5 11a3.5 3.5 0 0 1 6.6-1.6"/><path d="M9 20h8a3.5 3.5 0 0 0 .4-7 5 5 0 0 0-9.6 1.4A2.8 2.8 0 0 0 9 20z"/>',
    cloud: '<path d="M7 18h10a4 4 0 0 0 .5-7.97A6 6 0 0 0 6.1 9.5 4.25 4.25 0 0 0 7 18z"/>',
    rain: '<path d="M7 15h10a4 4 0 0 0 .5-7.97A6 6 0 0 0 6.1 6.5 4.25 4.25 0 0 0 7 15z"/><path d="M8 18l-1 3M12 18l-1 3M16 18l-1 3"/>',
    fog: '<path d="M4 9h16M3 13h18M5 17h14"/>',
    car: '<path d="M5 17H3.5a.5.5 0 0 1-.5-.5V13l2.2-5.2A1.5 1.5 0 0 1 6.6 7h10.8a1.5 1.5 0 0 1 1.4.8L21 13v3.5a.5.5 0 0 1-.5.5H19"/><path d="M3 13h18M9 17h6"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/>',
    zoom: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4M8 11h6M11 8v6"/>',
    chat: '<path d="M21 12a8 8 0 0 1-8 8H4l2.2-3.3A8 8 0 1 1 21 12z"/><path d="M8.5 12h7M8.5 9h7"/>',
    volume: '<path d="M4 9.5v5h3.5l4.5 4v-13l-4.5 4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/>',
    list: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>'
  };
  function icon(name, cls) {
    return '<svg class="ico' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" aria-hidden="true">' + (ICON[name] || '') + '</svg>';
  }
  var TYPE_ICON = { flight: 'plane', move: 'train', hotel: 'bed', food: 'utensils', sight: 'camera', shop: 'bag', tour: 'bus', transport: 'plane' };
  function tile(type) { return '<span class="tile t-' + type + '">' + icon(TYPE_ICON[type] || 'pin') + '</span>'; }

  // ---------- 4. 유틸 ----------
  // 화면에는 이모지를 빼고 표시 (심플 디자인) + HTML 주입 방지
  var EMOJI = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{23E9}-\u{23FA}\u{FE0F}\u{200D}\u{20E3}]/gu;
  function esc(s) {
    return String(s == null ? '' : s).replace(EMOJI, '').replace(/\s{2,}/g, ' ').trim()
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  // 테스트용: ?date=2026-11-21&time=12:40 → 그 시각인 것처럼 동작
  var params = new URLSearchParams(location.search);
  var TEST_DATE = /^\d{4}-\d{2}-\d{2}$/.test(params.get('date') || '') ? params.get('date') : null;
  var TEST_TIME = /^\d{2}:\d{2}$/.test(params.get('time') || '') ? params.get('time') : null;

  // 휴대폰 시계가 한국 시간으로 남아 있어도 항상 상하이 시간(UTC+8, 서머타임 없음)으로 계산
  function shanghaiNow() { return new Date(Date.now() + 8 * 60 * 60 * 1000); }
  function todayStr() {
    if (TEST_DATE) return TEST_DATE;
    var d = shanghaiNow();
    return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate());
  }
  function nowHHMM() {
    if (TEST_TIME) return TEST_TIME;
    var d = shanghaiNow(); return pad(d.getUTCHours()) + ':' + pad(d.getUTCMinutes());
  }
  function dateLabel(iso) {
    var p = iso.split('-');
    var dow = ['일', '월', '화', '수', '목', '금', '토'][new Date(+p[0], +p[1] - 1, +p[2]).getDay()];
    return (+p[1]) + '/' + (+p[2]) + '(' + dow + ')';
  }
  function daysUntil(iso) {
    var p = iso.split('-'), q = todayStr().split('-');
    return Math.round((new Date(+p[0], +p[1] - 1, +p[2]) - new Date(+q[0], +q[1] - 1, +q[2])) / 86400000);
  }
  // 중국에서는 구글맵 대신 고덕지도(모든 휴대폰) + Apple 지도(아이폰만). 검색어는 중국어 가게 이름.
  function amapUrl(q) { return 'https://uri.amap.com/search?keyword=' + encodeURIComponent(q) + '&src=shanghai-trip&callnative=1'; }
  function appleMapUrl(q) { return 'https://maps.apple.com/?q=' + encodeURIComponent(q); }
  var IS_IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) || params.get('ios') === '1';
  function telUrl(tel) { return 'tel:+86' + tel.replace(/[^0-9]/g, '').replace(/^0/, ''); }

  var RESV_LABEL = { required: '예약 필수', recommended: '예약 권장', done: '예약 완료' };
  function badge(r) { return r ? '<span class="badge ' + esc(r) + '">' + RESV_LABEL[r] + '</span>' : ''; }

  // ---------- 4-1. 날씨 (Open-Meteo 무료 예보, 인증키 불필요) ----------
  // 예보는 휴대폰에 저장해 두고(오프라인용) 3시간마다 새로 받음. 예보가 없는 날은 평년 기온 표시.
  var WX_TTL = 3 * 60 * 60 * 1000;
  function wxKey(w) { return w.lat + ',' + w.lon; }
  function fetchWeather() {
    var cache = load('weather', null);
    if (cache && Date.now() - cache.fetchedAt < WX_TTL) return;
    var spots = {};
    trip.days.forEach(function (d) { if (d.weather) spots[wxKey(d.weather)] = d.weather; });
    var keys = Object.keys(spots);
    if (!keys.length) return;
    var url = 'https://api.open-meteo.com/v1/forecast?latitude=' +
      keys.map(function (k) { return spots[k].lat; }).join(',') +
      '&longitude=' + keys.map(function (k) { return spots[k].lon; }).join(',') +
      '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max' +
      '&timezone=Asia%2FShanghai&forecast_days=16';
    fetch(url).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (res) {
        var list = Array.isArray(res) ? res : [res];
        var byKey = {};
        keys.forEach(function (k, i) { if (list[i] && list[i].daily) byKey[k] = list[i].daily; });
        save('weather', { fetchedAt: Date.now(), byKey: byKey });
        if (state.tab === 'schedule') render();
      })
      .catch(function () { /* 오프라인 등 → 저장본 또는 평년값 사용 */ });
  }
  // WMO 날씨 코드 → [아이콘, 한국어]
  function wxLabel(code) {
    if (code === 0) return ['sun', '맑음'];
    if (code <= 2) return ['cloudSun', '구름 조금'];
    if (code === 3) return ['cloud', '흐림'];
    if (code === 45 || code === 48) return ['fog', '안개'];
    if (code >= 51 && code <= 57) return ['rain', '이슬비'];
    if (code >= 61 && code <= 67) return ['rain', '비'];
    if (code >= 71 && code <= 77) return ['snow', '눈'];
    if (code >= 80 && code <= 82) return ['rain', '소나기'];
    if (code === 85 || code === 86) return ['snow', '눈 소나기'];
    if (code >= 95) return ['rain', '뇌우'];
    return ['cloud', '흐림'];
  }
  // 상하이 12월: 영하는 드물지만 습하고 강바람이 차가움
  function wearTip(low) {
    if (low <= 0) return '두꺼운 패딩 · 장갑 · 목도리';
    if (low <= 5) return '패딩이나 코트 + 목도리 · 야경 볼 땐 더 따뜻하게';
    return '가벼운 패딩 · 겹쳐 입기';
  }
  function renderWeather(day) {
    var w = day.weather;
    if (!w) return '';
    var cache = load('weather', null), daily = cache && cache.byKey && cache.byKey[wxKey(w)];
    var i = daily ? daily.time.indexOf(day.date) : -1;
    var html;
    if (i >= 0 && daily.temperature_2m_max[i] != null) {
      var lb = wxLabel(daily.weather_code[i]);
      var hi = Math.round(daily.temperature_2m_max[i]), lo = Math.round(daily.temperature_2m_min[i]);
      var pop = daily.precipitation_probability_max[i];
      var at = new Date(cache.fetchedAt);
      html = '<span class="w-ico">' + icon(lb[0]) + '</span><div class="w-body">' +
        '<div class="w-main"><b>' + lb[1] + '</b><span class="w-temp">' + hi + '° / ' + lo + '°</span></div>' +
        '<div class="w-sub">' + esc(w.place) + (pop != null ? ' · 강수 ' + pop + '%' : '') + ' · ' + wearTip(lo) + '</div>' +
        '<div class="w-src">예보 ' + (at.getMonth() + 1) + '/' + at.getDate() + ' ' + pad(at.getHours()) + ':' + pad(at.getMinutes()) +
        ' 기준 · 날씨 정보 Open-Meteo</div></div>';
    } else {
      html = '<span class="w-ico normal">' + icon('cloudSun') + '</span><div class="w-body">' +
        '<div class="w-main"><b>평년 기온</b><span class="w-temp">' + w.normalHigh + '° / ' + w.normalLow + '°</span></div>' +
        '<div class="w-sub">' + esc(w.place) + ' · ' + wearTip(w.normalLow) + '</div>' +
        '<div class="w-src">예보는 여행 약 2주 전부터 표시돼요 · 날짜가 가까울수록 정확해요</div></div>';
    }
    return '<div class="card weather">' + html + '</div>';
  }

  // ---------- 5. 데이터 불러오기 ----------
  function init() {
    fetch('data/trip.json', { cache: 'no-cache' })
      .then(function (r) {
        if (!r.ok) throw new Error(r.status);
        dataModified = r.headers.get('last-modified') || '';
        return r.json();
      })
      .then(function (data) {
        trip = data;
        trip.places.forEach(function (p) { placeById[p.id] = p; });
        var t = todayStr();
        var idx = trip.days.findIndex(function (d) { return d.date === t; });
        state.dayIndex = idx >= 0 ? idx : load('dayIndex', 0);
        if (!trip.days[state.dayIndex]) state.dayIndex = 0;
        var hashTab = location.hash.slice(1);
        var TABS = ['schedule', 'food', 'sight', 'shop', 'reserve', 'subway'];
        state.tab = TABS.indexOf(hashTab) >= 0 ? hashTab : load('tab', 'schedule');
        renderHeader();
        render();
        if (params.get('place')) {
          openPlace(params.get('place'));
          if (params.get('zoom') === '1' && sheet.querySelector('[data-zoom]')) toggleZoom(sheet.querySelector('[data-zoom]'));  // 테스트용
        }
        if (params.get('admin') === '1') openAdmin();
        if (params.get('hotel') === '1') goHotel();                // 테스트용
        if (params.get('phrase')) openPhrase(params.get('phrase'));  // 테스트용
        // 테스트용: ?wxdemo=1 → 예보 화면 미리보기 (가짜 값)
        if (params.get('wxdemo') === '1') {
          var demo = { time: ['2026-12-11', '2026-12-12', '2026-12-13', '2026-12-14'],
            weather_code: [1, 3, 61, 2], temperature_2m_max: [12.4, 10.8, 9.6, 11.2],
            temperature_2m_min: [5.1, 4.3, 3.8, 4.6], precipitation_probability_max: [10, 20, 65, 15] };
          var bk = {};
          trip.days.forEach(function (d) { if (d.weather) bk[wxKey(d.weather)] = demo; });
          save('weather', { fetchedAt: Date.now(), byKey: bk });
          render();
        } else {
          fetchWeather();
        }
        window.addEventListener('online', fetchWeather);
        setInterval(function () { if (state.tab === 'schedule') render(); }, 60000);
      })
      .catch(function () {
        view.innerHTML = '<p class="loading">데이터를 불러오지 못했어요.<br>인터넷 연결 후 다시 열어 주세요.</p>';
      });
  }

  function renderHeader() {
    document.getElementById('app-title').textContent = trip.title;
    var s = trip.startDate.split('-'), e = trip.endDate.split('-');
    document.getElementById('app-subtitle').textContent =
      (+s[1]) + '.' + (+s[2]) + ' – ' + (+e[1]) + '.' + (+e[2]) + ' · ' + trip.subtitle;
    var d = daysUntil(trip.startDate);
    var dday = document.getElementById('dday');
    dday.textContent = d > 0 ? 'D-' + d : daysUntil(trip.endDate) >= 0 ? '여행 중' : '여행 끝';
    dday.hidden = false;
  }

  // ---------- 6. 화면 전환 ----------
  function render() {
    document.querySelectorAll('.tabbar button').forEach(function (b) {
      b.classList.toggle('active', b.dataset.tab === state.tab);
    });
    // 일정 탭은 커버 사진이 제목 역할 → 기본 헤더 숨김
    document.body.classList.toggle('hero-mode', state.tab === 'schedule');
    view.innerHTML = {
      schedule: renderSchedule, food: renderFood, sight: renderSight,
      shop: renderShop, reserve: renderReserve, subway: renderSubway
    }[state.tab]();
  }

  // 공통 목록 행
  function row(o) {
    return '<li class="row' + (o.cls ? ' ' + o.cls : '') + (o.place ? ' clickable" data-place="' + esc(o.place) + '" tabindex="0"' : '"') + '>' +
      (o.lead || '') +
      '<span class="body"><span class="t">' + o.title + '</span>' +
      (o.sub ? '<span class="n">' + o.sub + '</span>' : '') + (o.extra || '') + '</span>' +
      (o.place ? '<span class="chev">' + icon('chev', 'sm') + '</span>' : '') + '</li>';
  }

  // ---------- 7. 일정 (FR-01) ----------
  // 첫 화면 커버: 선택한 Day의 대표 사진 + 제목 + D-day
  function renderHero() {
    var c = trip.days[state.dayIndex].cover || {};
    var img = c.image, credit = c.credit;
    var s = trip.startDate.split('-'), e = trip.endDate.split('-');
    var d = daysUntil(trip.startDate);
    var dday = d > 0 ? 'D-' + d : daysUntil(trip.endDate) >= 0 ? '여행 중' : '여행 끝';
    return '<section class="hero"' + (img ? ' style="background-image:url(\'' + esc(img) + '\')"' : '') + '>' +
      '<div class="hero-inner">' +
        '<span class="hero-dday">' + esc(dday) + '</span>' +
        '<div class="hero-kicker">' + esc(c.label || 'SHANGHAI') + '</div>' +
        '<h2 class="hero-title" data-admin-tap>' + esc(trip.heroTitle || trip.title.replace(/\s*\d{4}$/, '')) + '</h2>' +
        '<div class="hero-meta">' + s[0] + '.' + (+s[1]) + '.' + (+s[2]) + ' – ' + (+e[1]) + '.' + (+e[2]) +
          ' · 3박 4일</div>' +
      '</div>' +
      (credit ? '<span class="hero-credit">Photo · ' + esc(credit) + '</span>' : '') +
      '</section>';
  }

  function renderSchedule() {
    var day = trip.days[state.dayIndex];
    var isToday = day.date === todayStr();
    var now = nowHHMM();

    var seg = '<div class="segment" role="tablist">' + trip.days.map(function (d, i) {
      return '<button role="tab" data-day="' + i + '" class="' + (i === state.dayIndex ? 'active' : '') + '">' +
        '<b>' + esc(d.label) + '</b><small>' + esc(dateLabel(d.date)) + '</small></button>';
    }).join('') + '</div>';

    var head = '<div class="day-head"><div class="date">' + esc(day.label) + ' · ' + esc(dateLabel(day.date)) + '</div>' +
      '<div class="theme">' + esc(day.theme) + '</div></div>';

    var curIdx = -1;
    if (isToday) day.items.forEach(function (it, i) { if (it.time <= now) curIdx = i; });

    var top = '';
    if (isToday) {
      var cur = day.items[curIdx], next = day.items[curIdx + 1];
      top = '<div class="now-card">' +
        '<div class="label"><span class="dot"></span>' + (cur ? '지금 · ' + esc(cur.time) : '오늘의 첫 일정') + '</div>' +
        (cur ? '<div class="title">' + esc(cur.title) + badge(cur.reservation) + '</div>' : '') +
        '<div class="next">' + (next ? '다음 ' + esc(next.time) + ' · ' + esc(next.title) : '오늘 일정 끝! 푹 쉬세요') + '</div>' +
        '</div>';
    } else if (state.dayIndex === 0 && daysUntil(trip.startDate) > 0) {
      top = '<div class="card countdown"><b>출발까지 ' + daysUntil(trip.startDate) + '일</b>' +
        '<span class="muted">' + esc(dateLabel(trip.startDate)) + ' 인천 ' + esc(day.items[0] ? day.items[0].time : '') + ' 출발</span></div>';
    }

    var list = '<ul class="list timeline">' + day.items.map(function (it, i) {
      var cls = [];
      if (isToday && i === curIdx) cls.push('is-now');
      if (isToday && i < curIdx) cls.push('is-past');
      // 둘 중 고르는 일정: 후보 가게를 각각 누를 수 있는 버튼으로 표시
      var choices = (it.choices || []).filter(function (c) { return placeById[c.placeId]; }).map(function (c) {
        return '<button class="choice" data-place="' + esc(c.placeId) + '">' + esc(c.label || placeById[c.placeId].name) + icon('chev', 'sm') + '</button>';
      }).join('');
      return row({
        cls: cls.join(' '), place: it.placeId,
        lead: '<span class="time">' + esc(it.time) + '</span>' + tile(it.type),
        title: esc(it.title), sub: it.note ? esc(it.note) : '',
        extra: badge(it.reservation) + (choices ? '<span class="choices">' + choices + '</span>' : '')
      });
    }).join('') + '</ul>';

    var rain = day.rain && day.rain.length ? '<h2 class="section-title">비 올 때</h2><div class="card"><ul class="tips-list">' +
      day.rain.map(function (t) { return '<li>' + icon('rain') + '<span>' + esc(t) + '</span></li>'; }).join('') + '</ul></div>' : '';

    var hotelBtn = placeById.hotel ? '<button class="btn primary hotel-btn" data-hotel>' + icon('car') + '호텔로</button>' : '';

    return renderHero() + seg + head + renderWeather(day) + top + list + rain + hotelBtn;
  }

  // ---------- 8. 맛집 (FR-04) ----------
  // 맛집 탭: 일정 순서대로 날짜별 맛집 목록 (가게 + 먹을 음식)
  function renderFood() {
    var seen = {};
    return trip.days.map(function (d) {
      // 일정 하나에 후보가 둘이면(choices) 두 가게 모두 목록에 표시
      var pairs = [];
      d.items.forEach(function (it) {
        var ids = it.choices ? it.choices.map(function (c) { return c.placeId; }) : [it.placeId];
        ids.forEach(function (id) { pairs.push({ it: it, id: id }); });
      });
      var rows = pairs.filter(function (x) {
        var p = placeById[x.id];
        return p && p.category === 'food' && !seen[p.id] && (seen[p.id] = true);
      }).map(function (x) {
        var it = x.it, p = placeById[x.id];
        var foods = trip.foodList.filter(function (f) { return (f.placeIds || []).indexOf(p.id) >= 0; })
          .map(function (f) { return f.name; });
        var what = p.signature ? '대표 메뉴 · ' + p.signature.map(function (s) { return s.name; }).join(', ') : foods.length ? foods.join(', ') : it.title.replace(/^[^:]*:\s*/, '');
        return row({
          place: p.id, lead: '<span class="time">' + esc(it.time) + '</span>' + tile('food'),
          title: esc(p.name), sub: esc(what + (p.price ? ' · ' + p.price : '')), extra: badge(p.reservation)
        });
      });
      return rows.length ? '<h2 class="section-title">' + esc(d.label) + ' · ' + esc(dateLabel(d.date)) + '</h2>' +
        '<ul class="list timeline">' + rows.join('') + '</ul>' : '';
    }).join('');
  }

  // ---------- 9. 관광 (FR-05) ----------
  function isTourStop(p) { return /투어/.test(p.area || ''); }
  function renderSight() {
    return '<h2 class="section-title">관광지</h2>' + placeList(function (p) { return p.category === 'sight' && !isTourStop(p); }) +
      '<h2 class="section-title">우전 투어 (Day 3)</h2>' + placeList(isTourStop);
  }
  function placeList(filter) {
    return '<ul class="list">' + trip.places.filter(filter).map(function (p) {
      return row({
        place: p.id, lead: tile(p.category), title: esc(p.name),
        sub: esc([p.area, p.hours].filter(Boolean).join(' · ')), extra: badge(p.reservation)
      });
    }).join('') + '</ul>';
  }

  // ---------- 10. 쇼핑 (FR-06): 쇼핑 장소 + 추천 기념품 ----------
  function renderShop() {
    var groups = {};
    trip.shoppingList.forEach(function (s) { (groups[s.category] = groups[s.category] || []).push(s); });
    var html = '<h2 class="section-title">쇼핑 장소</h2>' + placeList(function (p) { return p.category === 'shop'; });
    Object.keys(groups).forEach(function (cat) {
      html += '<h2 class="section-title">추천 · ' + esc(cat) + '</h2><ul class="list">' +
        groups[cat].map(function (s) {
          return row({ cls: 'no-tile', title: esc(s.name), sub: esc(s.where + (s.tip ? ' · ' + s.tip : '')) });
        }).join('') + '</ul>';
    });
    return html;
  }

  // ---------- 11. 예약 (FR-03) ----------
  function renderReserve() {
    var order = { required: 0, recommended: 1, done: 2 };
    var list = trip.reservations.slice().sort(function (a, b) { return order[a.status] - order[b.status]; });
    var todo = list.filter(function (r) { return r.status !== 'done'; }).length;
    return renderPrep() + renderTools() + '<h2 class="section-title">예약 현황</h2>' +
      '<div class="card"><b>' + (todo ? '예약할 곳 ' + todo + '곳 남았어요' : '모든 예약 완료!') + '</b>' +
      '<div class="muted">예약번호·바우처는 각자 휴대폰에 보관하세요.</div></div>' +
      '<ul class="list">' + list.map(function (r) {
        var p = placeById[r.placeId];
        return row({
          place: r.placeId, lead: tile(p ? p.category : 'transport'), title: esc(r.title),
          sub: esc(r.when + (r.how ? ' · ' + r.how : '')), extra: badge(r.status)
        });
      }).join('') + '</ul>';
  }

  // ---------- 11-1. 출발 전 준비 (예약 탭 맨 위, 접힌 카드) ----------
  var PREP_ICON = { 'p-visa': 'file', 'p-arrival': 'file', 'p-voice': 'volume', 'p-alipay': 'yen', 'p-didi': 'car', 'p-amap': 'nav', 'p-wifi': 'pulse', 'p-app': 'refresh', 'p-install': 'check', 'p-parents': 'bulb' };
  function renderPrep() {
    var prep = trip.prep || [];
    if (!prep.length) return '';
    return '<h2 class="section-title">출발 전 준비</h2>' +
      '<details class="card prep"' + (params.get('prep') === '1' ? ' open' : '') + '><summary><span class="tile t-flight">' + icon('list') + '</span>' +
      '<span class="prep-sum"><b>출발 전 준비 ' + prep.length + '가지</b>' +
      '<span class="muted">' + esc(prep.slice(0, 3).map(function (p) { return p.title.split(/\s*·\s*|\s/)[0]; }).join(' · ')) + ' …</span></span>' +
      '<span class="chev">' + icon('chev', 'sm') + '</span></summary><ul>' +
      prep.map(function (p) {
        return '<li><span class="tile t-flight">' + icon(PREP_ICON[p.id] || 'check') + '</span>' +
          '<span><b>' + esc(p.title) + '</b><span class="d">' + esc(p.detail) + '</span></span></li>';
      }).join('') + '</ul></details>';
  }

  // ---------- 11-2. 여행 중 도구: 중국어 카드 + 위안화 환산 ----------
  function renderTools() {
    var ph = trip.phrases || [], fx = trip.fx;
    var d = fx ? fx.asOf.split('-') : [];
    return '<h2 class="section-title">여행 중 도구</h2>' +
      '<details class="card tool"' + (params.get('prep') === '1' ? ' open' : '') + '><summary><span class="tile t-flight">' + icon('chat') + '</span>' +
      '<span class="prep-sum"><b>중국어 카드 ' + ph.length + '가지</b><span class="muted">누르면 크게 보여 줘요</span></span>' +
      '<span class="chev">' + icon('chev', 'sm') + '</span></summary><div class="phrases">' +
      ph.map(function (p) { return '<button class="phrase" data-phrase="' + esc(p.id) + '"><span>' + esc(p.ko) + '</span>' + icon('zoom', 'sm') + '</button>'; }).join('') +
      '</div></details>' + renderMapWords() +
      (fx ? '<div class="card"><b>위안화 환산</b>' +
        '<div class="fx-row"><input id="fx-input" type="number" inputmode="decimal" min="0" placeholder="금액 입력" aria-label="위안 금액"><span class="unit">위안</span></div>' +
        '<div class="fx-result" id="fx-result" aria-live="polite">0원</div>' +
        '<div class="muted">1위안 = 약 ' + esc(fx.rate) + '원 · ' + (+d[1]) + '/' + (+d[2]) + ' 환율 기준 어림값</div></div>' : '');
  }
  // 고덕지도 검색어: 앱에 나오는 장소의 현지 표기를 일정 순서대로 모아 누르면 복사
  function renderMapWords() {
    var seenWord = {}, seenId = { icn: true, pickup: true, didi: true, tour: true }, groups = [];   // 인천공항과 교통 수단 항목은 제외
    function add(list, id) {
      var p = placeById[id];
      if (!p || seenId[id] || !p.map || seenWord[p.map]) return;
      seenId[id] = seenWord[p.map] = true;
      list.push(p);
    }
    trip.days.forEach(function (d) {
      var list = [];
      d.items.forEach(function (it) {
        (it.choices ? it.choices.map(function (c) { return c.placeId; }) : [it.placeId]).forEach(function (id) { add(list, id); });
      });
      if (list.length) groups.push({ label: d.label + ' · ' + dateLabel(d.date), list: list });
    });
    var rest = [];
    trip.places.forEach(function (p) { add(rest, p.id); });
    if (rest.length) groups.push({ label: '쇼핑 · 기타', list: rest });
    var count = groups.reduce(function (n, g) { return n + g.list.length; }, 0);
    return '<details class="card tool"' + (params.get('prep') === '1' ? ' open' : '') + '><summary><span class="tile t-flight">' + icon('nav') + '</span>' +
      '<span class="prep-sum"><b>고덕지도 검색어 ' + count + '곳</b><span class="muted">누르면 복사 → 고덕지도 검색창에 붙여넣기</span></span>' +
      '<span class="chev">' + icon('chev', 'sm') + '</span></summary>' +
      groups.map(function (g) {
        return '<div class="cw-day">' + esc(g.label) + '</div><div class="phrases">' + g.list.map(function (p) {
          return '<button class="copyrow" data-copy="' + esc(p.map) + '"><span class="ck"><span class="ko">' + esc(p.name) + '</span>' +
            '<span class="zh" lang="zh-CN">' + esc(p.map) + '</span></span><span class="cp-state"></span>' + icon('copy', 'sm') + '</button>';
        }).join('') + '</div>';
      }).join('') + '</details>';
  }
  // 클립보드 복사 (지원하지 않는 브라우저는 예전 방식으로)
  function copyText(text, btn) {
    var st = btn.querySelector('.cp-state');
    function done(ok) {
      btn.classList.toggle('copied', ok);
      if (st) st.textContent = ok ? '복사됨' : '복사 안 됨';
      clearTimeout(btn._t);
      btn._t = setTimeout(function () { btn.classList.remove('copied'); if (st) st.textContent = ''; }, 1800);
    }
    function fallback() {
      try {
        var ta = document.createElement('textarea');
        ta.value = text; ta.setAttribute('readonly', '');
        ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select();
        var ok = document.execCommand('copy');
        document.body.removeChild(ta);
        done(ok);
      } catch (e) { done(false); }
    }
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(function () { done(true); }, fallback);
    else fallback();
  }
  function updateFx(input) {
    var v = parseFloat(input.value), out = document.getElementById('fx-result');
    out.textContent = v > 0 ? '약 ' + (Math.round(v * trip.fx.rate / 100) * 100).toLocaleString('ko-KR') + '원' : '0원';
  }

  // ---------- 12. 지하철 (여행 구간만 그린 간략 노선도) ----------
  function subwayMap() {
    var c = {};
    trip.subway.lines.forEach(function (l) { c[l.id] = l.color; });
    function line(d, color) { return '<path d="' + d + '" stroke="' + color + '" stroke-width="7" fill="none" stroke-linejoin="round" stroke-linecap="round"/>'; }
    function st(x, y, color) { return '<circle cx="' + x + '" cy="' + y + '" r="5" class="st" stroke="' + color + '"/>'; }
    function xf(x, y) { return '<circle cx="' + x + '" cy="' + y + '" r="7.5" class="st xfer"/>'; }
    function tx(x, y, s, anchor, cls) {
      return '<text x="' + x + '" y="' + y + '" text-anchor="' + (anchor || 'start') + '" class="' + (cls || '') + '">' + esc(s) + '</text>';
    }
    return '<svg class="subway-map" viewBox="0 0 340 322" role="img" aria-label="상하이 지하철 여행 구간 간략 노선도">' +
      line('M215 70 V220 Q215 250 185 250 H18', c['10']) +                       // 10호선
      line('M100 70 V220 Q100 250 120 250 L150 295', c['13']) +                 // 13호선
      line('M40 70 V180 H250 Q280 180 280 150 V70 L315 32', c['14']) +          // 14호선
      line('M30 70 H322', c['2']) +                                             // 2호선
      st(155, 70, c['2']) + st(100, 132, c['13']) + st(140, 180, c['14']) +
      st(170, 250, c['10']) + st(60, 250, c['10']) + st(150, 295, c['13']) +
      '<circle cx="315" cy="32" r="8" class="st" stroke="' + c['14'] + '" style="stroke-width:4"/>' +
      xf(40, 70) + xf(100, 70) + xf(215, 70) + xf(280, 70) + xf(215, 180) + xf(120, 250) +
      tx(40, 56, '징안쓰', 'middle') + tx(100, 56, '난징시루', 'middle') + tx(155, 56, '인민광장', 'middle') +
      tx(215, 56, '난징둥루', 'middle', 'big') + tx(288, 94, '루자쭈이', 'start', 'big') +
      tx(304, 22, '푸둥다다오 · 호텔', 'end', 'poi') +
      tx(205, 98, '와이탄 · 난징루 ●', 'end', 'poi') + tx(288, 110, '● 동방명주', 'start', 'poi') +
      tx(108, 136, '화이하이중루', 'start') + tx(140, 170, '황피난루', 'middle') +
      tx(225, 202, '위위안', 'start', 'big') + tx(225, 218, '● 예원', 'start', 'poi') +
      tx(112, 240, '신톈디', 'end', 'big') + tx(170, 270, '라오시먼', 'middle') + tx(60, 270, '산시난루', 'middle') +
      tx(160, 299, '마당루', 'start') + tx(160, 315, '● 임시정부 청사', 'start', 'poi') +
      tx(18, 292, '← 우캉루 방면', 'start', 'end') +
      '</svg>';
  }

  function renderSubway() {
    var s = trip.subway;
    var legend = '<div class="legend">' + s.lines.map(function (l) {
      return '<span><i style="background:' + esc(l.color) + '"></i>' + esc(l.name) + '</span>';
    }).join('') + '</div>';
    var routes = '<ul class="list">' + s.routes.map(function (r) {
      return '<li class="row route">' + tile('move') + '<span class="body">' +
        '<span class="t">' + esc(r.from) + icon('arrow') + esc(r.to) + '</span>' +
        '<span class="n" style="color:var(--text)">' + esc(r.how) + '</span>' +
        (r.alt ? '<span class="n">' + esc(r.alt) + '</span>' : '') + '</span></li>';
    }).join('') + '</ul>';
    var lists = s.lines.map(function (l) {
      return '<details class="card"><summary><span class="dot" style="background:' + esc(l.color) + '"></span>' +
        esc(l.name) + ' <span class="muted">주요 역 ' + l.stations.length + '곳</span>' +
        '<span class="chev">' + icon('chev', 'sm') + '</span></summary><ol class="stations">' +
        l.stations.map(function (name) {
          return '<li><span class="no" style="background:' + esc(l.color) + '"></span>' + esc(name) + '</li>';
        }).join('') + '</ol></details>';
    }).join('');

    return '<h2 class="section-title">상하이 지하철 · 여행 구간</h2>' + legend +
      '<div class="card map-card">' + subwayMap() + '</div>' +
      '<p class="muted" style="margin:0 4px">' + esc(s.fare) + '</p>' +
      '<h2 class="section-title">자주 쓰는 길</h2>' + routes +
      '<h2 class="section-title">노선별 주요 역 (여행 구간)</h2>' + lists +
      '<h2 class="section-title">알아두면 좋아요</h2><div class="card"><ul class="tips-list">' +
      s.tips.map(function (t) { return '<li>' + icon('check') + '<span>' + esc(t) + '</span></li>'; }).join('') + '</ul></div>' +
      '<a class="btn" href="' + esc(s.officialUrl) + '" target="_blank" rel="noopener">' + icon('external') + '공식 노선도 · 역 구내도</a>';
  }

  // ---------- 13. 장소 상세 창 (FR-02) ----------
  var sheet = document.getElementById('sheet');
  var backdrop = document.getElementById('sheet-backdrop');
  var lastFocus = null;

  function openPlace(id) {
    var p = placeById[id];
    if (!p) return;
    lastFocus = document.activeElement;
    var rows = [
      ['pin', p.address], ['clock', p.hours], ['ban', p.closed ? '휴무 ' + p.closed : ''],
      ['yen', p.price], ['phone', p.tel]
    ].filter(function (r) { return r[1]; });

    // 기사님께 보여 주기: 중국어 주소가 있는 곳만 노란 카드로 (택시·DiDi·식당 직원용)
    var card = p.addressZh ?
      '<div class="zhcard" id="zhcard"><div class="l">기사님께 보여 주세요 · 请带我去这里</div>' +
      '<div class="n" lang="zh-CN">' + esc(p.nameZh || '') + '</div>' +
      '<div class="a" lang="zh-CN">' + esc(p.addressZh) + '</div></div>' : '';
    var q = p.map || p.nameZh || p.name;
    // 대표 메뉴: 주문할 때 직원에게 보여 주도록 중국어 메뉴명을 함께 표시
    // 메뉴마다 한글 발음과 듣기 버튼
    var sig = p.signature ? '<div class="sig"><div class="l">대표 메뉴 · 주문할 때 직원에게 보여 주세요</div>' +
      p.signature.map(function (s) {
        return '<div class="m"><span class="mk"><span class="ko">' + esc(s.name) + '</span>' +
          (s.pron ? '<span class="pr">' + esc(s.pron) + '</span>' : '') + '</span>' +
          '<span class="zh" lang="zh-CN">' + esc(s.zh) + '</span>' +
          '<button class="say" data-speak="' + esc(s.zh) + '" aria-label="' + esc(s.name) + ' 중국어로 듣기">' + icon('volume') + '</button></div>';
      }).join('') + '</div><p class="speak-msg" role="status" hidden></p>' : '';

    sheet.innerHTML = '<div class="grabber"></div>' +
      '<div class="sheet-head">' + tile(p.category) + '<div><h2>' + esc(p.name) + '</h2>' +
      (p.nameZh && !card ? '<div class="ja">현지 표기 · <span lang="zh-CN">' + esc(p.nameZh) + '</span></div>' : '') + '</div></div>' +
      badge(p.reservation) + card + sig +
      '<ul class="info">' + rows.map(function (r) { return '<li>' + icon(r[0]) + '<span>' + esc(r[1]) + '</span></li>'; }).join('') + '</ul>' +
      // 관광지 이야기: 부모님께 설명해 드릴 역사와 최근 소식
      (p.story && p.story.length ? '<div class="story"><div class="l">' + icon('chat', 'sm') + '부모님께 들려드릴 이야기</div><ul>' +
        p.story.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ul></div>' : '') +
      (p.tip ? '<div class="tip">' + icon('bulb') + '<span>' + esc(p.tip) + '</span></div>' : '') +
      '<div class="actions">' +
        '<a class="btn primary' + (IS_IOS ? '' : ' full') + '" href="' + esc(amapUrl(q)) + '" target="_blank" rel="noopener">' + icon('nav') + '고덕지도</a>' +
        (IS_IOS ? '<a class="btn primary" href="' + esc(appleMapUrl(q)) + '" target="_blank" rel="noopener">' + icon('pin') + 'Apple 지도</a>' : '') +
        (card ? '<button class="btn full" data-zoom>' + icon('car') + '<span>기사님께 크게 보여 주기</span></button>' : '') +
        (p.tel ? '<a class="btn full" href="' + esc(telUrl(p.tel)) + '">' + icon('phone') + '전화</a>' : '') +
      '</div>' +
      '<button class="btn close" data-close>닫기</button>';
    showSheet();
  }
  // 노란 카드를 크게 키워 창 맨 위에 보여 줌 (한 번 더 누르면 원래대로)
  function toggleZoom(btn) {
    var c = document.getElementById('zhcard');
    if (!c) return;
    var big = c.classList.toggle('big');
    sheet.classList.toggle('zoomed', big);
    btn.querySelector('span').textContent = big ? '원래 크기로' : '기사님께 크게 보여 주기';
    sheet.scrollTop = 0;
  }
  function showSheet() {
    sheet.hidden = false; backdrop.hidden = false;
    document.body.style.overflow = 'hidden';
    // 닫기 버튼에 초점을 줘도 창이 아래로 내려가지 않게 하고, 항상 맨 위부터 보여 줌
    sheet.querySelector('[data-close]').focus({ preventScroll: true });
    sheet.scrollTop = 0;
  }
  // 중국어 카드를 크게 표시 (직원에게 그대로 보여 주는 용도)
  function openPhrase(id) {
    var p = (trip.phrases || []).filter(function (x) { return x.id === id; })[0];
    if (!p) return;
    lastFocus = document.activeElement;
    sheet.innerHTML = '<div class="grabber"></div>' +
      '<div class="zhcard phrase-card"><div class="l">직원에게 보여 주세요</div>' +
      '<div class="n" lang="zh-CN">' + esc(p.zh) + '</div></div>' +
      (p.pron ? '<div class="phrase-pron"><span class="l">한글 발음</span>' + esc(p.pron) + '</div>' : '') +
      '<p class="phrase-ko">' + esc(p.ko) + '</p>' +
      '<button class="btn primary phrase-speak" data-speak="' + esc(p.zh) + '">' + icon('volume') + '<span class="say-label">중국어로 듣기</span></button>' +
      '<p class="speak-msg" role="status" hidden></p>' +
      '<button class="btn close" data-close>닫기</button>';
    showSheet();
  }
  // ---------- 중국어 소리 내어 읽기 (휴대폰에 내장된 중국어 음성, Web Speech API) ----------
  var SPEECH_OK = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
  var speech = { id: 0, playing: false, btn: null, utterance: null, timer: null };
  if (SPEECH_OK) window.speechSynthesis.getVoices();   // 음성 목록을 미리 불러옴
  function isZhVoice(v) { return /^(zh|cmn)[-_]?(CN|Hans)?/i.test(v.lang) && !/(TW|HK|Hant)/i.test(v.lang); }
  function setPlaying(btn, on) {
    if (!btn) return;
    btn.classList.toggle('playing', on);
    var l = btn.querySelector('.say-label');
    if (l) l.textContent = on ? '재생 중… (누르면 중지)' : '중국어로 듣기';
  }
  function finishSpeech() {
    speech.playing = false;
    clearTimeout(speech.timer);
    setPlaying(speech.btn, false);
    speech.btn = null;
  }
  function stopSpeech() {
    speech.id++;                         // 진행 중이던 음성의 결과는 무시
    finishSpeech();
    if (SPEECH_OK) window.speechSynthesis.cancel();
  }
  // 재생 실패: 원인과 대신 할 방법을 보여 줌
  function speechFailed(code) {
    finishSpeech();
    var msg = sheet.querySelector('.speak-msg');
    if (!msg) return;
    var voices = SPEECH_OK ? window.speechSynthesis.getVoices() : [];
    var zh = voices.filter(isZhVoice).length;
    msg.textContent = (!SPEECH_OK ? '이 브라우저는 음성 기능을 지원하지 않아요.'
      : zh ? '소리를 내지 못했어요. 볼륨과 무음 모드를 확인해 주세요.'
      : '이 휴대폰에서 중국어 음성을 찾지 못했어요. 출발 전 준비의 "중국어 음성 받기"를 확인해 주세요.') +
      ' 그동안은 한글 발음을 읽거나 화면을 보여 주세요. (원인: ' + code + ' · 음성 ' + voices.length + '개 · 중국어 ' + zh + '개)';
    msg.hidden = false;
  }
  function startSpeech(text, btn) {
    var synth = window.speechSynthesis;
    var id = ++speech.id;
    var zh = synth.getVoices().filter(isZhVoice)[0];
    var u = new SpeechSynthesisUtterance(text);
    u.lang = 'zh-CN';
    u.rate = 0.85;                       // 알아듣기 쉽게 조금 천천히
    u.volume = 1;
    if (zh) u.voice = zh;
    var started = false;
    u.onstart = function () { if (id !== speech.id) return; started = true; clearTimeout(speech.timer); };
    u.onend = function () {
      if (id !== speech.id) return;
      if (started) finishSpeech(); else speechFailed('no-audio');
    };
    u.onerror = function (e) { if (id === speech.id) speechFailed(e.error || 'error'); };
    speech.utterance = u;                // 재생 중 메모리에서 지워지지 않게 보관
    speech.playing = true;
    speech.btn = btn;
    setPlaying(btn, true);
    speech.timer = setTimeout(function () {
      if (id === speech.id && !started) { synth.cancel(); speechFailed('no-start'); }
    }, 4000);
    if (synth.paused) synth.resume();
    synth.speak(u);
  }
  function speakZh(text, btn) {
    var msg = sheet.querySelector('.speak-msg');
    if (msg) msg.hidden = true;
    if (!SPEECH_OK) { speechFailed('unsupported'); return; }
    var synth = window.speechSynthesis;
    var same = speech.playing && speech.btn === btn;
    var busy = speech.playing || synth.speaking || synth.pending;
    if (speech.playing) stopSpeech();
    if (same) return;                    // 재생 중인 버튼을 다시 누르면 중지
    // speak 직전에 cancel 하면 새 음성까지 취소되는 브라우저가 있어, 이전 음성이 있을 때만 간격을 둠
    if (busy) { synth.cancel(); setTimeout(function () { startSpeech(text, btn); }, 150); }
    else startSpeech(text, btn);
  }
  function closeSheet() {
    stopSpeech();                        // 창을 닫으면 읽기도 멈춤
    sheet.classList.remove('zoomed');   // 크게 보기 상태가 다음 장소로 이어지지 않게
    sheet.hidden = true; backdrop.hidden = true;
    document.body.style.overflow = '';
    if (lastFocus) lastFocus.focus();
  }

  // ---------- 14. 숨은 관리자 메뉴 (제목 5번 탭) ----------
  // 수정은 GitHub 로그인이 필요하므로 링크가 보여도 다른 사람은 고칠 수 없습니다.
  function openAdmin() {
    lastFocus = document.activeElement;
    var when = '알 수 없음';
    if (dataModified) {
      var d = new Date(dataModified);
      if (!isNaN(d)) when = (d.getMonth() + 1) + '/' + d.getDate() + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
    }
    sheet.innerHTML = '<div class="grabber"></div>' +
      '<div class="sheet-head"><span class="tile t-move">' + icon('edit') + '</span><div><h2>관리자 메뉴</h2>' +
      '<div class="ja">아빠 전용 · 일정 데이터 수정</div></div></div>' +
      '<ul class="info"><li>' + icon('clock') + '<span>지금 보는 데이터: <b>' + esc(when) + '</b> 배포본</span></li></ul>' +
      '<div class="actions">' +
        '<a class="btn primary full" href="' + REPO + '/edit/main/data/trip.json" target="_blank" rel="noopener">' + icon('edit') + '일정 데이터 수정하기</a>' +
        '<a class="btn" href="' + REPO + '/actions" target="_blank" rel="noopener">' + icon('pulse') + '배포 상태</a>' +
        '<a class="btn" href="' + REPO + '/blob/main/data/trip.json" target="_blank" rel="noopener">' + icon('file') + '데이터 보기</a>' +
        '<button class="btn full" data-reload>' + icon('refresh') + '최신 버전으로 다시 열기</button>' +
      '</div>' +
      '<div class="tip">' + icon('bulb') + '<span><b>수정 요령</b><br>' +
        '· 글자만 바꾸고 따옴표(") · 쉼표(,) · 괄호는 지우지 마세요<br>' +
        '· 시간은 "09:30"처럼 두 자리:두 자리<br>' +
        '· 저장: 오른쪽 위 Commit changes → 다시 Commit changes<br>' +
        '· 1~2분 뒤 배포 상태가 초록 ✔이면 앱을 다시 여세요<br>' +
        '· 앱이 안 열리면 쉼표·따옴표 실수! 데이터 보기에서 확인<br>' +
        '· 중국에서는 GitHub가 열리지 않을 수 있어요 → 출발 전에 수정하거나, 한국에 있는 가족에게 부탁</span></div>' +
      '<button class="btn close" data-close>닫기</button>';
    showSheet();
  }

  // 제목(상단 제목 또는 커버 제목)을 2초 안에 5번 누르면 관리자 메뉴
  var titleTaps = [];
  function titleTap() {
    var now = Date.now();
    titleTaps = titleTaps.filter(function (t) { return now - t < 2000; });
    titleTaps.push(now);
    if (titleTaps.length >= 5) { titleTaps = []; if (trip) openAdmin(); }
  }
  document.getElementById('app-title').addEventListener('click', titleTap);
  view.addEventListener('click', function (e) { if (e.target.closest('[data-admin-tap]')) titleTap(); });

  // ---------- 15. 터치·클릭 처리 ----------
  document.querySelectorAll('.tabbar button').forEach(function (b) {
    b.insertAdjacentHTML('afterbegin', icon(b.dataset.icon));
  });
  document.querySelector('.tabbar').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-tab]');
    if (!b) return;
    state.tab = b.dataset.tab; save('tab', state.tab);
    render(); window.scrollTo(0, 0);
  });

  view.addEventListener('click', function (e) {
    var dayBtn = e.target.closest('[data-day]');
    if (dayBtn) { state.dayIndex = +dayBtn.dataset.day; save('dayIndex', state.dayIndex); render(); return; }
    if (e.target.closest('input, label')) return;
    if (e.target.closest('[data-hotel]')) { goHotel(); return; }
    var cp = e.target.closest('[data-copy]');
    if (cp) { copyText(cp.dataset.copy, cp); return; }
    var ph = e.target.closest('[data-phrase]');
    if (ph) { openPhrase(ph.dataset.phrase); return; }
    var pl = e.target.closest('[data-place]');
    if (pl) openPlace(pl.dataset.place);
  });
  view.addEventListener('keydown', function (e) {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-place][tabindex]')) {
      e.preventDefault(); openPlace(e.target.dataset.place);
    }
  });

  view.addEventListener('input', function (e) { if (e.target.id === 'fx-input') updateFx(e.target); });

  // 호텔로: Day별 일정 맨 아래 버튼. 호텔 중국어 주소를 크게 표시
  function goHotel() {
    openPlace('hotel');
    var z = sheet.querySelector('[data-zoom]');
    if (z) toggleZoom(z);
  }

  backdrop.addEventListener('click', closeSheet);
  sheet.addEventListener('click', function (e) {
    if (e.target.closest('[data-close]')) closeSheet();
    if (e.target.closest('[data-reload]')) location.reload();
    var sp = e.target.closest('[data-speak]');
    if (sp) speakZh(sp.dataset.speak, sp);
    var z = e.target.closest('[data-zoom]');
    if (z) toggleZoom(z);
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !sheet.hidden) closeSheet(); });

  // ---------- 16. 오프라인 지원 등록 (NFR-03) ----------
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('service-worker.js').catch(function () { /* 무시 */ });
    });
  }

  init();
})();
