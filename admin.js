(function () {
  'use strict';

  var SKIP = { admin: 1, remote: 1 };
  var ENC_INLINE = 16 * 1024;
  var SAVE_LIMIT = 60 * 1024;
  var ORDER = ['title', 'home', 'logo', 'illust', 'menu', 'owner', 'works', 'oc', 'pair', 'log', 'guest',
               'calendar', 'music', 'colors', 'bgImage', 'mobileWidth'];
  var TAB_NAME = {
    title: '탭 제목', home: '메인 소개', logo: '로고', illust: '메인 일러스트', menu: '메뉴',
    works: 'Works', oc: 'Oc', pair: 'Pair', owner: 'Owner', guest: 'Guest 안내', log: 'Log',
    music: '음악', calendar: '캘린더', colors: '색상', bgImage: '바탕 이미지', mobileWidth: '모바일 기준'
  };
  var LABEL = {
    title: '제목', subtitle: '부제목', intro: '안내 글', text: '글', name: '이름', en: '영문 이름',
    desc: '설명', tag: '태그 글자', image: '이미지', thumb: '작은 이미지', cover: '커버 이미지',
    file: '파일', url: '주소', link: '링크', date: '날짜', status: '배지', tags: '꼬리표',
    items: '목록', categories: '분류', links: '링크 버튼', list: '목록', tabs: '탭', sections: '내용 덩어리',
    rows: '표', images: '이미지 목록', caption: '이미지 설명', columns: '한 줄에 몇 장', members: '멤버',
    portraits: '클로즈업', standing: '스탠딩', standings: '스탠딩 목록', standingSize: '스탠딩 크기',
    relation: '관계', color: '대표색', theme: '세부 색', about: '짧은 소개', hello: '인사말',
    tagline: '한 줄 소개', facts: '정보 표', icon: '아이콘', sort: '정렬', subTitle: '부제목',
    boardTitle: '방명록 제목', ownerName: '답글 이름', mode: '방식', profile: '프로필', banner: '배너',
    groups: '묶음', enable: '사용', autoplay: '자동 재생', volume: '볼륨', events: '기념일',
    counters: '함께한 날', artist: '아티스트', faction: '진영', badge: '배지 이미지', stats: '능력치',
    id: '아이디(영문)', size: '크기', frame: '액자', shadow: '그림자', position: '위치', point: '지정색'
  };
  var LONG_KEYS = { text: 1, desc: 1, intro: 1, about: 1, raw: 1, message: 1, tagline: 1 };
  var IMAGE_KEYS = { image: 1, thumb: 1, cover: 1, file: 1, standing: 1, portraits: 1, images: 1 };

  var S = window.SITE || {};
  var st = { admin: null, ready: false, draft: null, dirty: false, tab: null, root: null, view: 'site', busy: false,
             preview: window.innerWidth >= 1000, pvMobile: false, pvFrame: null, pvBody: null, pvRoute: '', pvTimer: null, pvN: 0 };
  var TAB_ROUTE = { home: '', logo: '', illust: '', menu: '', title: '', works: 'works', oc: 'oc', pair: 'pair',
                    owner: 'owner', guest: 'guest', log: 'log', calendar: 'calendar', __gb: 'guest' };

  function $(sel, el) { return (el || document).querySelector(sel); }
  function h(tag, attrs, kids) {
    var e = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === 'class') e.className = attrs[k];
      else if (k === 'text') e.textContent = attrs[k];
      else if (k.slice(0, 2) === 'on') e[k] = attrs[k];
      else if (attrs[k] != null) e.setAttribute(k, attrs[k]);
    });
    (kids || []).forEach(function (c) { if (c) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return e;
  }
  function clone(v) { return JSON.parse(JSON.stringify(v)); }
  function blank(v) {
    if (Array.isArray(v)) return [];
    if (v && typeof v === 'object') { var o = {}; Object.keys(v).forEach(function (k) { o[k] = blank(v[k]); }); return o; }
    if (typeof v === 'number') return 0;
    if (typeof v === 'boolean') return false;
    return '';
  }
  function toast(msg, bad) {
    var t = $('#oha-toast'); if (!t) return;
    t.textContent = msg; t.className = 'oha-toast is-on' + (bad ? ' is-bad' : '');
    clearTimeout(toast._t); toast._t = setTimeout(function () { t.className = 'oha-toast'; }, 3200);
  }
  function touch() {
    st.dirty = true;
    var b = $('#oha-save'); if (b) b.disabled = false;
    var d = $('#oha-dirty'); if (d) d.hidden = false;
    schedulePreview();
  }

  function pvReload() {
    try {
      var w = st.pvFrame.contentWindow, u = new URL(w.location.href);
      u.searchParams.set('r', String(++st.pvN));
      w.location.replace(u.toString());
    } catch (e) {}
  }
  function schedulePreview() {
    if (!st.preview || !st.pvFrame) return;
    clearTimeout(st.pvTimer);
    st.pvTimer = setTimeout(function () {
      pvReload();
    }, 900);
  }
  function setRoute(r) {
    st.pvRoute = r || '';
    var sel = $('#oha-route'); if (sel && sel.value !== st.pvRoute) sel.value = st.pvRoute;
    if (!st.pvFrame) return;
    try { st.pvFrame.contentWindow.location.hash = st.pvRoute ? '#' + st.pvRoute : '#'; } catch (e) {}
  }
  function layoutPreview() {
    if (!st.pvFrame || !st.pvBody) return;
    var w = st.pvMobile ? 390 : 1280;
    var pw = st.pvBody.clientWidth, ph = st.pvBody.clientHeight;
    if (!pw || !ph) return;
    var s = Math.min(pw / w, 1);
    st.pvFrame.style.width = w + 'px';
    st.pvFrame.style.height = (ph / s) + 'px';
    st.pvFrame.style.transform = 'scale(' + s + ')';
    st.pvFrame.style.marginLeft = Math.max(0, (pw - w * s) / 2) + 'px';
  }
  function previewPane() {
    var base = location.href.split('#')[0].split('?')[0];
    var pane = h('div', { class: 'oha-pv' });
    var routes = [['', '메인'], ['owner', 'Owner'], ['owner/playlist', 'Owner · Playlist'], ['works', 'Works'], ['oc', 'Oc 목록'], ['pair', 'Pair 목록'], ['log', 'Log 목록'], ['guest', 'Guest'], ['calendar', 'Calendar']];
    var oc = (st.draft.oc && st.draft.oc.list) || [], pr = (st.draft.pair && st.draft.pair.list) || [];
    oc.forEach(function (c) { if (c.id) routes.push(['oc/' + c.id, 'Oc · ' + (c.name || c.id)]); });
    pr.forEach(function (p) { if (p.id) routes.push(['pair/' + p.id, 'Pair · ' + (p.name || p.id)]); });
    ((st.draft.log && st.draft.log.list) || []).forEach(function (g) { if (g.id) routes.push(['log/' + g.id, 'Log · ' + (g.title || g.id)]); });
    var sel = h('select', { id: 'oha-route', class: 'oha-in', style: 'width:auto;flex:1;min-width:0' },
      routes.map(function (r) { return h('option', { value: r[0], text: r[1] }); }));
    sel.value = st.pvRoute;
    sel.onchange = function () { setRoute(sel.value); };
    var mob = h('button', { class: 'oha-btn', type: 'button', text: st.pvMobile ? 'PC 로 보기' : '모바일로 보기' });
    mob.onclick = function () { st.pvMobile = !st.pvMobile; mob.textContent = st.pvMobile ? 'PC 로 보기' : '모바일로 보기'; layoutPreview(); };
    var rf = h('button', { class: 'oha-btn', type: 'button', text: '새로고침' });
    rf.onclick = function () { pvReload(); };
    var bar = h('div', { class: 'oha-pvbar' }, [h('b', { text: '미리보기' }), sel, mob, rf]);
    var body = h('div', { class: 'oha-pvbody' });
    var fr = h('iframe', { title: '사이트 미리보기', src: base + '?preview=1' + (st.pvRoute ? '#' + st.pvRoute : '') });
    fr.onload = function () {
      try {
        var want = st.pvRoute ? '#' + st.pvRoute : '';
        if (want && fr.contentWindow.location.hash !== want) fr.contentWindow.location.hash = want;
      } catch (e) {}
    };
    body.appendChild(fr);
    pane.appendChild(bar); pane.appendChild(body);
    st.pvFrame = fr; st.pvBody = body;
    setTimeout(layoutPreview, 0);
    if (window.ResizeObserver) new ResizeObserver(layoutPreview).observe(body);
    return pane;
  }

  function naruClient() { return window.NARU(); }
  function isAdmin() { return !!st.admin; }

  function injectCss() {
    if ($('#oha-css')) return;
    var point = ((S.colors || {}).point) || '#2b2b2b';
    var css =
      '#oha{position:fixed;inset:0;z-index:100000;background:#f6f6f6;color:#222;font:14px/1.5 Pretendard,system-ui,sans-serif;overflow:auto}' +
      '#oha *{box-sizing:border-box}#oha[hidden]{display:none}' +
      '.oha-top{position:sticky;top:0;z-index:5;display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:12px 18px;background:#fff;border-bottom:1px solid #ddd}' +
      '.oha-top h1{font-size:16px;margin:0 8px 0 0}.oha-sp{flex:1}' +
      '.oha-btn{border:1px solid #ccc;background:#fff;border-radius:999px;padding:7px 14px;font:600 13px inherit;cursor:pointer;color:#222}' +
      '.oha-btn:hover{border-color:' + point + '}.oha-btn[disabled]{opacity:.45;cursor:default}' +
      '.oha-btn.is-main{background:' + point + ';border-color:' + point + ';color:#fff}' +
      '.oha-btn.is-bad{color:#b3261e;border-color:#e3b3af}' +
      '.oha-main{display:grid;grid-template-columns:200px 1fr;gap:18px;max-width:1200px;margin:18px auto;padding:0 18px}' +
      '.oha-nav{display:flex;flex-direction:column;gap:6px;position:sticky;top:70px;align-self:start}' +
      '.oha-nav button{text-align:left;border:1px solid #ddd;background:#fff;border-radius:10px;padding:9px 12px;font:600 13px inherit;cursor:pointer}' +
      '.oha-nav button.is-on{background:' + point + ';border-color:' + point + ';color:#fff}' +
      '.oha-panel{background:#fff;border:1px solid #ddd;border-radius:14px;padding:18px}' +
      '.oha-panel h2{margin:0 0 12px;font-size:18px}' +
      '.oha-row{display:grid;grid-template-columns:130px 1fr;gap:10px;margin:8px 0;align-items:start}' +
      '.oha-lab{font-weight:700;font-size:12px;color:#555;padding-top:8px;word-break:keep-all}' +
      '.oha-in,.oha-ta{width:100%;border:1px solid #ccc;border-radius:8px;padding:8px 10px;font:inherit;background:#fff}' +
      '.oha-ta{min-height:76px;resize:vertical}' +
      '.oha-img{display:flex;gap:8px;align-items:center}.oha-img img{width:38px;height:38px;object-fit:cover;border-radius:6px;border:1px solid #ddd;background:#eee}' +
      '.oha-box{border:1px solid #e2e2e2;border-radius:10px;padding:10px 12px;margin:8px 0;background:#fcfcfc}' +
      '.oha-box>summary{cursor:pointer;font-weight:700;display:flex;gap:8px;align-items:center}' +
      '.oha-box>summary .oha-sp{flex:1}.oha-mini{border:1px solid #ccc;background:#fff;border-radius:6px;padding:2px 8px;font-size:12px;cursor:pointer}' +
      '.oha-img .oha-btn,.oha-img .oha-mini{flex:none;white-space:nowrap}' +
      '.oha-shot{display:flex;flex-direction:column;gap:6px;padding:8px 0;border-bottom:1px dashed #ddd}' +
      '.oha-crumbs{display:flex;flex-wrap:wrap;gap:4px;align-items:center;margin:0 0 12px;font-size:13px}' +
      '.oha-crumb{border:0;background:none;padding:3px 6px;cursor:pointer;color:#777;font:inherit;border-radius:6px}' +
      '.oha-crumb:hover{background:#eee}.oha-crumb.is-here{color:#222;font-weight:700;cursor:default;background:none}' +
      '.oha-sep{color:#bbb}.oha-back{margin-right:6px;padding:5px 12px}' +
      '.oha-group{border:1px solid #e2e2e2;border-radius:10px;padding:10px 12px;margin:12px 0;background:#fcfcfc}' +
      '.oha-gt{font-weight:700;margin-bottom:6px}' +
      '.oha-card{display:flex;align-items:center;gap:10px;border:1px solid #ddd;background:#fff;border-radius:10px;padding:8px 10px;margin:6px 0;cursor:pointer}' +
      '.oha-card:hover,.oha-card:focus-visible{border-color:' + point + ';outline:none}' +
      '.oha-card img{width:44px;height:44px;border-radius:8px;object-fit:cover;background:#eee;flex:none}' +
      '.oha-card-t{flex:1;min-width:0}.oha-card-t b,.oha-card-t small{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
      '.oha-card-t small{color:#777}.oha-go{color:#999;font-weight:700;font-size:18px;padding:0 4px}' +
      '.oha-add{margin-top:6px}.oha-note{color:#777;font-size:12px;margin:4px 0}' +
      '.oha-nav{max-height:calc(100vh - 90px);overflow:auto}' +
      '#oha.is-split{display:flex;flex-direction:column;overflow:hidden}' +
      '#oha.is-split .oha-top{position:relative;flex:none}' +
      '.oha-split{display:flex;flex:1 1 auto;min-height:0}.oha-ed{flex:1 1 46%;min-width:380px;min-height:0;overflow:auto}' +
      '.oha-split .oha-main{grid-template-columns:140px 1fr;max-width:none;margin:12px;padding:0}' +
      '.oha-split .oha-nav{top:12px;max-height:calc(100vh - 150px);overflow:auto}' +
      '.oha-pv{flex:1 1 54%;min-width:0;display:flex;flex-direction:column;border-right:1px solid #ccc;background:#e4e4e4}' +
      '.oha-pvbar{display:flex;gap:8px;align-items:center;padding:8px 10px;background:#fff;border-bottom:1px solid #ddd}' +
      '.oha-pvbody{flex:1;position:relative;overflow:hidden}' +
      '.oha-pvbody iframe{position:absolute;left:0;top:0;border:0;background:#fff;transform-origin:0 0;box-shadow:0 0 0 1px #ccc}' +
      '@media(max-width:999px){#oha.is-split{display:block;overflow:auto}#oha.is-split .oha-top{position:sticky}' +
      '.oha-split{flex-direction:column;height:auto}.oha-pv{height:60vh}.oha-ed{overflow:visible}.oha-split .oha-nav{max-height:none}}' +
      '.oha-menu{display:flex;flex-direction:column;gap:4px;margin-top:6px;padding:8px;border:1px solid #ddd;border-radius:10px;background:#fff;box-shadow:0 8px 24px rgba(0,0,0,.08)}' +
      '.oha-menu[hidden]{display:none}.oha-menu-item{text-align:left;border:1px solid #e5e5e5;background:#fafafa;border-radius:8px;padding:8px 10px;cursor:pointer;font:inherit;display:flex;flex-direction:column;gap:2px}' +
      '.oha-menu-item:hover{border-color:' + point + ';background:#fff}.oha-menu-item small{color:#777}' +
      '.oha-toast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%) translateY(20px);background:#222;color:#fff;padding:10px 16px;border-radius:10px;opacity:0;pointer-events:none;transition:.25s;z-index:100001;max-width:90vw}' +
      '.oha-toast.is-on{opacity:1;transform:translateX(-50%)}.oha-toast.is-bad{background:#b3261e}' +
      '.oha-login{max-width:420px;margin:12vh auto;background:#fff;border:1px solid #ddd;border-radius:16px;padding:28px;text-align:center}' +
      '.oha-login p{color:#555}' +
      '.oha-gb{border:1px solid #e2e2e2;border-radius:10px;padding:10px 12px;margin:8px 0;background:#fff}' +
      '.oha-gb.is-secret{background:#fff7f5;border-color:#efc9c3}.oha-gb small{color:#777}' +
      '.oha-tag{display:inline-block;background:#b3261e;color:#fff;border-radius:999px;padding:1px 8px;font-size:11px;margin-left:6px}' +
      '@media(max-width:760px){.oha-main{grid-template-columns:1fr}.oha-nav{position:static;flex-direction:row;flex-wrap:wrap}.oha-row{grid-template-columns:1fr}}';
    document.head.appendChild(h('style', { id: 'oha-css', text: css }));
  }

  function upload(file) {
    if (file.size > 100 * 1024 * 1024) return Promise.reject(new Error('파일이 100MB 보다 커요.'));
    if (!st.admin) return Promise.reject(new Error('관리자 로그인이 필요해요.'));
    return st.admin.media.upload(file).then(function (r) { return r.url; });
  }

  function title(item, i) {
    if (item && typeof item === 'object') {
      var k = ['name', 'title', 'label', 'id', 'en', 'date', 'oc', 'role'].filter(function (x) { return item[x] && typeof item[x] === 'string'; })[0];
      if (k) return (i + 1) + '. ' + item[k];
    }
    return (i + 1) + '번';
  }

  function stringEd(val, set, key, pkey) {
    var wrap = h('div');
    var isImg = !!(IMAGE_KEYS[key] || IMAGE_KEYS[pkey]);
    var long = LONG_KEYS[key] || String(val).indexOf('\n') >= 0;
    var inp = long ? h('textarea', { class: 'oha-ta' }) : h('input', { class: 'oha-in', type: 'text' });
    inp.value = val;
    inp.oninput = function () { set(inp.value); touch(); if (prev) prev.src = inp.value; };
    var prev = null;
    if (isImg) {
      prev = h('img', { alt: '' }); prev.src = val || '';
      prev.onerror = function () { prev.style.visibility = 'hidden'; };
      prev.onload = function () { prev.style.visibility = 'visible'; };
      var file = h('input', { type: 'file', accept: 'image/*,audio/*', hidden: 'hidden' });
      var up = h('button', { class: 'oha-btn', type: 'button', text: '올리기' });
      up.onclick = function () { file.click(); };
      file.onchange = function () {
        var f = file.files[0]; if (!f) return;
        up.textContent = '올리는 중…'; up.disabled = true;
        upload(f).then(function (url) {
          inp.value = url; set(url); touch(); prev.src = url; toast('올렸어요.');
        }).catch(function (e) { toast('올리지 못했어요: ' + (e.message || e), true); })
          .then(function () { up.textContent = '올리기'; up.disabled = false; file.value = ''; });
      };
      var row = h('div', { class: 'oha-img' }, [prev, inp, up, file]);
      wrap.appendChild(row);
    } else wrap.appendChild(inp);
    return wrap;
  }

  function valueEd(val, set, key, pkey) {
    if (typeof val === 'boolean') {
      var c = h('input', { type: 'checkbox' }); c.checked = val;
      c.onchange = function () { set(c.checked); touch(); };
      return h('label', null, [c, ' 사용']);
    }
    if (typeof val === 'number') {
      var n = h('input', { class: 'oha-in', type: 'number', step: 'any' }); n.value = val;
      n.oninput = function () { set(n.value === '' ? 0 : Number(n.value)); touch(); };
      return n;
    }
    return stringEd(val == null ? '' : String(val), set, key, pkey);
  }

  function secBlock(title, en, extra) {
    var o = { title: title, en: en }; Object.keys(extra || {}).forEach(function (k) { o[k] = extra[k]; }); return o;
  }
  var LOG_TPL = {
    title: '시나리오 이름', date: '', system: 'CoC 7th', gm: '', players: '', desc: '', link: '', embed: '',
    speakers: { '캐릭터 이름': { image: '' }, 'GM': { image: '' } },
    raw: '# 1장. 시작\n캐릭터 이름: 대사가 들어갑니다.\n> 듣기 판정 (1D100<=50) → 32 성공\nGM: 안쪽에서 발소리가 들립니다.'
  };
  var T_PROFILE = { name: '프로필', sections: [
    secBlock('기본 정보', 'INFORMATION', { rows: [['나이', ''], ['키', ''], ['생일', ''], ['좋아하는 것', ''], ['싫어하는 것', '']] }),
    secBlock('성격', 'CHARACTER', { text: '' }), secBlock('배경', 'BACKGROUND', { text: '' })] };
  var T_GALLERY = { name: '갤러리', sections: [{ title: '', en: '', columns: 3, images: [{ image: '', caption: '' }] }] };
  var T_TIMELINE = { name: '타임라인', timelines: [{ name: '본편', desc: '', events: [
    { date: '', title: '첫 만남', text: '', size: 3 }, { date: '', title: '사건 이름', text: '', size: 2 }] }] };
  var T_LOG = { name: '로그', logs: [LOG_TPL] };

  function templatesFor(key) {
    var area = st.tab;
    if (key === 'standing') return [
      { name: '의상 / 표정 버전', desc: '이미지만 바꿔서 왼쪽 버튼으로 전환', value: { label: '의상', image: '', thumb: '' } },
      { name: 'AU 버전', desc: '다른 색 · 소개 · 탭까지 따로 적는 버전', value: {
        label: 'AU', image: '', thumb: '', color: '', tag: 'AU', subtitle: '', desc: '',
        badge: { image: '', title: 'AU 진영', sub: '', size: 160 },
        tabs: [{ name: 'AU 설정', sections: [secBlock('세계관', 'WORLD', { text: '' }), secBlock('성격', 'CHARACTER', { text: '' })] }] } },
      { name: '성장 버전', desc: '능력치와 본문 일부를 바꾼 버전', value: {
        label: '성장', image: '', thumb: '', tag: '성장 후', subtitle: '',
        stats: [{ name: '근력', value: 50 }, { name: '민첩', value: 50 }, { name: '지능', value: 50 }, { name: '매력', value: 50 }, { name: '운', value: 50 }],
        tabs: [clone(T_PROFILE)] } }
    ];
    if (key === 'standings') return [
      { name: '기본 스탠딩', desc: '', value: { label: '기본', image: '' } },
      { name: 'AU', desc: '뒤 필기체 글자와 색도 바꾸는 버전', value: { label: 'AU', image: '', script: 'AU Name', color: '' } },
      { name: '성장', desc: '크기를 다르게', value: { label: '성장', image: '', size: 900 } },
      { name: '표정 차분', desc: '', value: { label: '표정 차분', image: '' } }
    ];
    if (key === 'tabs') {
      var base = [
        { name: '프로필 탭', desc: '기본 정보 표 + 성격 + 배경', value: clone(T_PROFILE) },
        { name: '관계 탭 (자동)', desc: '페어 / 같은 진영을 자동으로 보여줘요', value: { name: '관계', auto: true, sections: [] } },
        { name: '비밀설정 탭', desc: '', value: { name: '비밀설정', sections: [secBlock('비밀설정', 'SECRET', { text: '' })] } },
        { name: '갤러리 탭', desc: '이미지 · 커미션 백업', value: clone(T_GALLERY) }
      ];
      if (area === 'pair') base.push(
        { name: '타임라인 탭', desc: '가로 타임라인 (본편 / AU 여러 개 가능)', value: clone(T_TIMELINE) },
        { name: 'TRPG 로그 탭', desc: '세션별 로그 백업 (말풍선)', value: clone(T_LOG) });
      return base;
    }
    if (key === 'timelines') return [
      { name: '본편 타임라인', desc: '', value: { name: '본편', desc: '', events: [{ date: '', title: '', text: '', size: 2 }] } },
      { name: 'AU 타임라인', desc: '', value: { name: 'AU', desc: '', events: [{ date: '', title: '', text: '', size: 2 }] } }
    ];
    if (key === 'logs') return [{ name: 'TRPG 로그 한 세션', desc: '말풍선 / 장면 / 판정을 붙여 넣는 형식', value: clone(LOG_TPL) }];
    if (key === 'stats') return [{ name: '능력치 막대', desc: '0 ~ 100', value: { name: '', value: 50 } }];
    if (key === 'members') {
      var ocs = (st.draft.oc && st.draft.oc.list) || [];
      var out = ocs.map(function (c) { return { name: '내 OC : ' + (c.name || c.id), desc: 'id = ' + c.id + ' (OC 와 자동 연동)', value: c.id }; });
      out.push({ name: '상대 오너 캐릭터', desc: '내 OC 목록에 없는 캐릭터', value: { name: '', en: '', thumb: '', link: '' } });
      return out;
    }
    if (key === 'list' && area === 'oc') return [{ name: '새 캐릭터', desc: '프로필 · 관계 · 갤러리 탭 포함', value: {
      id: '', name: '', en: '', tag: '', subtitle: '', desc: '', thumb: '', standingSize: 920, color: '',
      standing: [{ label: '기본', image: '', thumb: '' }], stats: [], faction: '',
      badge: { image: '', title: '', sub: '', size: 160 },
      tabs: [clone(T_PROFILE), { name: '관계', auto: true, sections: [] }, clone(T_GALLERY)] } }];
    if (key === 'list' && area === 'pair') return [{ name: '새 페어', desc: '멤버는 OC id 로 연결', value: {
      id: '', name: '', en: '', thumb: '', relation: '', color: '', members: [], portraits: [],
      standings: [{ label: '기본', image: '' }], script: '', desc: '',
      stamp: { title: '', text: '' }, date: { big: '', sub: '', small: '' }, tabs: [clone(T_GALLERY)] } }];
    if (key === 'list' && area === 'log') return [{ name: '새 로그', desc: '미리보기 카드 + 캐릭터 + 본문', value: {
      id: '', title: '', date: '', system: '', desc: '', image: '', tags: [],
      cast: [{ role: 'GM', name: '', player: '', image: '', oc: '' }, { role: 'PL', name: '', player: '', image: '', oc: '' }],
      raw: '' } }];
    if (key === 'list' && area === 'owner') return [{ name: '새 세션', desc: '룰 · 제목 · 유형 · 상태', value: {
      title: '', rule: '', role: 'PL', note: '', count: '', status: '완주', date: '', people: '', memo: '' } }];
    if (key === 'cast') {
      var mine =((st.draft.oc && st.draft.oc.list) || []).map(function (c) {
        return { name: '내 OC : ' + (c.name || c.id), desc: '굵은 테두리 + 누르면 OC 화면으로', value: { role: 'PL', name: '', player: '', image: '', oc: c.id } };
      });
      return mine.concat([
        { name: 'GM', desc: '', value: { role: 'GM', name: '', player: '', image: '', oc: '' } },
        { name: '다른 PL 캐릭터', desc: '', value: { role: 'PL', name: '', player: '', image: '', oc: '' } }]);
    }
    return [];
  }

  function lockPanel(obj, redraw) {
    var box = h('div', { class: 'oha-group' }, [h('div', { class: 'oha-gt', text: '로그 본문 잠금' })]);
    var pw = h('input', { class: 'oha-in', type: 'text', placeholder: '비밀번호', autocomplete: 'off', style: 'max-width:220px' });
    var bad = function (e) { toast(e && e.message ? e.message : '비밀번호가 올바르지 않아요.', true); };
    if (obj.enc || obj.encSrc) {
      box.appendChild(h('p', { class: 'oha-note', text: obj.enc
        ? '잠긴 로그예요 (약 ' + Math.ceil(obj.enc.data.length / 1024) + 'KB). 내용을 고치려면 비밀번호로 열어 주세요.'
        : '잠긴 로그예요 (본문은 별도 파일: ' + obj.encSrc + '). 내용을 고치려면 비밀번호로 열어 주세요.' }));
      var open = h('button', { class: 'oha-btn', type: 'button', text: '비밀번호로 열기' });
      open.onclick = function () {
        if (!pw.value) return toast('비밀번호를 적어 주세요.', true);
        var got = obj.enc ? Promise.resolve(obj.enc) : fetch(obj.encSrc).then(function (r) {
          if (!r.ok) throw new Error('로그 파일을 불러오지 못했어요.');
          return r.json();
        });
        got.then(function (enc) {
          return window.LOCK.decrypt(enc, pw.value).then(function (text) {
            var data = JSON.parse(text);
            obj.raw = data.raw || ''; if (data.html) obj.html = data.html;
            delete obj.enc; delete obj.encSrc; touch(); redraw();
            toast('열었어요. 고친 뒤 다시 잠가 주세요.');
          }, function () { bad(); });
        }, bad);
      };
      var drop = h('button', { class: 'oha-btn is-bad', type: 'button', text: '잠긴 내용 지우기' });
      drop.onclick = function () {
        if (!confirm('잠긴 로그 내용을 지울까요? 되돌릴 수 없어요.')) return;
        delete obj.enc; delete obj.encSrc; touch(); redraw();
      };
      box.appendChild(h('div', { class: 'oha-img' }, [pw, open, drop]));
      return box;
    }
    box.appendChild(h('p', { class: 'oha-note', text: '위의 "로그 글" 칸에 내용을 적거나 html 로그 파일을 불러온 뒤, 비밀번호를 정해 잠글 수 있어요. 비밀번호는 어디에도 저장되지 않으니 따로 기억해 두세요.' }));
    var file = h('input', { type: 'file', accept: '.html,.htm,.txt', hidden: 'hidden' });
    var pick = h('button', { class: 'oha-btn', type: 'button', text: obj.html ? 'html 로그 바꾸기' : 'html 로그 불러오기' });
    pick.onclick = function () { file.click(); };
    file.onchange = function () {
      var f = file.files[0]; if (!f) return;
      var rd = new FileReader();
      rd.onload = function () { obj.html = String(rd.result || ''); touch(); redraw(); toast('불러왔어요.'); };
      rd.readAsText(f);
    };
    var row = [pick, file];
    if (obj.html) {
      var clr = h('button', { class: 'oha-btn is-bad', type: 'button', text: 'html 로그 빼기' });
      clr.onclick = function () { delete obj.html; touch(); redraw(); };
      row.push(h('span', { class: 'oha-note', text: 'html 로그 약 ' + Math.ceil(obj.html.length / 1024) + 'KB' }), clr);
    }
    box.appendChild(h('div', { class: 'oha-img' }, row));
    var lock = h('button', { class: 'oha-btn is-main', type: 'button', text: '이 로그 잠그기' });
    lock.onclick = function () {
      if (!pw.value) return toast('비밀번호를 적어 주세요.', true);
      if (!obj.raw && !obj.html) return toast('잠글 내용이 없어요.', true);
      if (!window.LOCK || !window.crypto || !crypto.subtle) return toast('이 브라우저에서는 잠글 수 없어요.', true);
      lock.disabled = true;
      lock.textContent = '잠그는 중…';
      window.LOCK.encrypt(JSON.stringify({ raw: obj.raw || '', html: obj.html || '' }), pw.value).then(function (enc) {
        var body = JSON.stringify(enc);
        if (body.length <= ENC_INLINE) return { enc: enc };
        var name = 'log-' + (obj.id || 'entry') + '-' + Date.now() + '.txt';
        var file = new File([body], name, { type: 'text/plain' });
        return st.admin.media.upload(file, { keepOriginal: true }).then(function (r) { return { src: r.url }; });
      }).then(function (out) {
        delete obj.enc; delete obj.encSrc;
        if (out.enc) obj.enc = out.enc; else obj.encSrc = out.src;
        obj.raw = ''; delete obj.html; touch(); redraw();
        toast('잠갔어요. 비밀번호를 잊지 마세요.');
      }).catch(function (e) { lock.disabled = false; lock.textContent = '이 로그 잠그기'; bad(e); });
    };
    box.appendChild(h('div', { class: 'oha-img', style: 'margin-top:8px' }, [pw, lock]));
    return box;
  }

  var STAND_BADGE = { image: '', title: '', sub: '', size: 160 };
  var OPTIONAL = {
    standing: { tag: '', name: '', en: '', subtitle: '', desc: '', stats: [], badge: STAND_BADGE, tabs: [], color: '', theme: { background: '' }, standingSize: 920 },
    standings: { portraits: [], script: '', color: '', theme: { background: '' }, size: 860 },
    tabs: { auto: true, sections: [], timelines: [], logs: [] },
    logs: { embed: '', link: '', desc: '', speakers: { '캐릭터 이름': { image: '' } }, raw: '' },
    ocitem: { color: '', theme: { background: '' }, faction: '', badge: STAND_BADGE, stats: [], standingSize: 920, thumb: '', tags: [] },
    pairitem: { tags: [] },
    logitem: { image: '', tags: [], cast: [], embed: '', speakers: { '캐릭터 이름': { image: '' } } }
  };
  Object.assign(LABEL, { playlist: 'Playlist (플레이한 세션)', rule: '룰', note: '비고 (PC2 · 헌정 등)', count: '인원 (4인 · 타이만 등)',
    people: '참여자', memo: '메모', auto: '관계 자동 목록', timelines: '타임라인', logs: 'TRPG 로그', system: '룰', gm: 'GM',
    players: '참가자', embed: '로그 파일(html)', raw: '로그 글', speakers: '말하는 사람', side: '말풍선 위치',
    script: '뒤 필기체 글자', stamp: '도장', label: '버튼 이름', scriptFont: '필기체',
    listGrayscale: '목록 이미지 흑백', fadeTime: '나타나는 시간(초)', bgStanding: '뒤에 스탠딩 깔기',
    bgStandingOpacity: '뒤 스탠딩 진하기', coverTab: '커버 탭 이름', folded: '접어 두기', weekStart: '주 시작 (0 일 / 1 월)',
    upcoming: '다가오는 기념일 수', countFromOne: '시작일을 1일로', type: '까는 방식', patternSize: '무늬 크기',
    opacity: '진하기', blur: '흐림', grayscale: '흑백', fadeBottom: '아래쪽 흐리게', scroll: '흘러가기',
    shape: '사진 모양', namePlaceholder: '이름 칸 안내', messagePlaceholder: '내용 칸 안내', sendText: '보내기 버튼',
    emptyText: '글이 없을 때', download: '다운로드', value: '값', big: '큰 글자', sub: '작은 글자', small: '아주 작은 글자',
    background: '바탕색', backgroundTop: '위쪽 바탕색', logo: '로고', player: '뮤직 플레이어', pages: '화면별 색',
    all: '전체', oc: 'Oc', pair: 'Pair', owner: 'Owner', guest: 'Guest', accent: '강조색', accentText: '강조색 위 글자',
    card: '카드 바탕', line: '선', soft: '옅은 바탕', menuText: '메뉴 글자', menuHover: '메뉴 올렸을 때',
    menuNumber: '메뉴 번호', menuLine: '메뉴 점선', frameBackground: '액자 안쪽', frameBorder: '액자 테두리',
    frameShadow: '액자 그림자', placeholder: '자리 표시 상자', placeholderText: '자리 표시 글자', objectShadow: '오브젝트 그림자',
    cast: '캐릭터 (GM / PL)', role: '역할 (GM / PL)', player: '플레이어', google: '구글 캘린더', apiKey: 'API 키',
    calendarIds: '캘린더 ID' });

  function speakersEd(obj) {
    var box = h('div');
    function draw() {
      box.innerHTML = '';
      Object.keys(obj).forEach(function (name) {
        var v = obj[name] || (obj[name] = { image: '' });
        var nm = h('input', { class: 'oha-in', type: 'text', placeholder: '이름 (로그 글의 이름과 똑같이)' }); nm.value = name;
        nm.onchange = function () {
          var nn = nm.value.trim(); if (!nn || nn === name || obj[nn]) { nm.value = name; return; }
          var next = {}; Object.keys(obj).forEach(function (k) { next[k === name ? nn : k] = obj[k]; });
          Object.keys(obj).forEach(function (k) { delete obj[k]; }); Object.assign(obj, next); touch(); draw();
        };
        var rm = h('button', { class: 'oha-mini', type: 'button', text: '✕' });
        rm.onclick = function () { delete obj[name]; touch(); draw(); };
        var side = h('select', { class: 'oha-in', style: 'width:auto' }, [
          h('option', { value: '', text: '왼쪽' }), h('option', { value: 'right', text: '오른쪽' })]);
        side.value = v.side || '';
        side.onchange = function () { if (side.value) v.side = side.value; else delete v.side; touch(); };
        box.appendChild(h('div', { class: 'oha-box' }, [
          h('div', { class: 'oha-img' }, [nm, side, rm]),
          h('div', { class: 'oha-row' }, [h('div', { class: 'oha-lab', text: '프사 이미지' }), valueEd(v.image || '', function (nv) { v.image = nv; }, 'image', 'speakers')])
        ]));
      });
      var add = h('button', { class: 'oha-btn oha-add', type: 'button', text: '+ 말하는 사람 추가' });
      add.onclick = function () {
        var n = '새 인물', i = 1; while (obj[n]) n = '새 인물 ' + (++i);
        obj[n] = { image: '' }; touch(); draw();
      };
      box.appendChild(add);
    }
    draw();
    return box;
  }

  function isPrim(v) { return v == null || typeof v !== 'object'; }
  function isRow(v) { return Array.isArray(v) && v.every(isPrim); }
  function isFlat(v) {
    var ks = Object.keys(v);
    return ks.length <= 6 && ks.every(function (k) { return isPrim(v[k]); });
  }
  function nodeAt(path) {
    var n = st.draft[st.tab];
    path.forEach(function (k) { n = n == null ? n : n[k]; });
    return n;
  }
  function keyAt(path) {
    for (var i = path.length - 1; i >= 0; i--) if (typeof path[i] === 'string') return path[i];
    return st.tab;
  }
  function thumbOf(it) {
    var s = it.thumb || it.image || it.cover;
    if (!s && it.profile) s = it.profile.image;
    if (!s && Array.isArray(it.standing) && it.standing[0]) s = it.standing[0].image;
    if (!s && typeof it.standing === 'string') s = it.standing;
    if (!s && Array.isArray(it.standings) && it.standings[0]) s = it.standings[0].image;
    return typeof s === 'string' ? s : '';
  }
  function subOf(it) {
    var k = ['en', 'subtitle', 'relation', 'date', 'desc', 'url', 'link'].filter(function (x) { return it[x] && typeof it[x] === 'string'; })[0];
    return k ? it[k].split('\n')[0] : '';
  }
  function countOf(v) { return (Array.isArray(v) ? v.length : Object.keys(v).length) + '개'; }
  function routeFor() {
    var p = st.path || [], list = st.draft[st.tab] && st.draft[st.tab].list;
    if ((st.tab === 'oc' || st.tab === 'pair' || st.tab === 'log') && p[0] === 'list' && typeof p[1] === 'number' && list && list[p[1]] && list[p[1]].id)
      return st.tab + '/' + list[p[1]].id;
    if (st.tab === 'owner' && p[0] === 'playlist') return 'owner/playlist';
    return TAB_ROUTE[st.tab] || '';
  }
  function crumbList(path) {
    var out = [{ label: TAB_NAME[st.tab] || st.tab, path: [] }], n = st.draft[st.tab];
    path.forEach(function (k, i) {
      n = n == null ? n : n[k];
      if (typeof k === 'number') out.push({ label: title(n, k).replace(/^\d+\. /, ''), path: path.slice(0, i + 1) });
      else if (typeof path[i + 1] !== 'number') out.push({ label: LABEL[k] || k, path: path.slice(0, i + 1) });
    });
    return out;
  }
  function crumbs(path) {
    var list = crumbList(path), bar = h('div', { class: 'oha-crumbs' });
    if (list.length > 1) {
      var back = h('button', { class: 'oha-btn oha-back', type: 'button', text: '← 뒤로' });
      back.onclick = function () { st.go(list[list.length - 2].path); };
      bar.appendChild(back);
    }
    list.forEach(function (c, i) {
      var last = i === list.length - 1;
      if (i) bar.appendChild(h('span', { class: 'oha-sep', text: '›' }));
      var b = h('button', { class: 'oha-crumb' + (last ? ' is-here' : ''), type: 'button', text: c.label });
      if (!last) b.onclick = function () { st.go(c.path); };
      bar.appendChild(b);
    });
    return bar;
  }
  function enterRow(label, note, path) {
    var c = h('div', { class: 'oha-card', role: 'button', tabindex: '0' }, [
      h('div', { class: 'oha-card-t' }, [h('b', { text: label }), note ? h('small', { text: note }) : null]),
      h('span', { class: 'oha-go', text: '›' })]);
    c.onclick = function () { st.go(path); };
    c.onkeydown = function (e) { if (e.key === 'Enter') st.go(path); };
    return c;
  }

  function fieldsEd(obj, key, path) {
    var box = h('div');
    var optKey = key === 'list' ? ({ oc: 'ocitem', pair: 'pairitem', log: 'logitem' }[st.tab] || key) : key;
    var isLog = st.tab === 'log' && key === 'list' && path.length === 2;
    function draw() {
      box.innerHTML = '';
      Object.keys(obj).forEach(function (k) {
        var v = obj[k], lab = LABEL[k] || k, sub = path.concat([k]);
        if (isLog && (k === 'enc' || k === 'encSrc' || k === 'html')) return;
        if (key === 'cast' && k === 'oc') lab = '내 OC 아이디';
        if (isPrim(v)) {
          box.appendChild(h('div', { class: 'oha-row' }, [h('div', { class: 'oha-lab', text: lab }),
            valueEd(v, function (nv) { obj[k] = nv; }, k, key)]));
        } else if (k === 'speakers' && !Array.isArray(v)) {
          box.appendChild(enterRow(lab, Object.keys(v).length + '명', sub));
        } else if (Array.isArray(v)) {
          box.appendChild(h('div', { class: 'oha-group' }, [h('div', { class: 'oha-gt', text: lab }), listEd(v, k, sub)]));
        } else if (isFlat(v)) {
          box.appendChild(h('div', { class: 'oha-group' }, [h('div', { class: 'oha-gt', text: lab }), fieldsEd(v, k, sub)]));
        } else {
          box.appendChild(enterRow(lab, countOf(v), sub));
        }
      });
      if (isLog) box.appendChild(lockPanel(obj, draw));
      var opt = OPTIONAL[optKey];
      if (opt) {
        var missing = Object.keys(opt).filter(function (k) { return !(k in obj); });
        if (missing.length) {
          var sel = h('select', { class: 'oha-in', style: 'width:auto;display:inline-block' },
            [h('option', { value: '', text: '+ 항목 추가…' })].concat(missing.map(function (k) {
              return h('option', { value: k, text: LABEL[k] || k });
            })));
          sel.onchange = function () {
            if (!sel.value) return;
            obj[sel.value] = clone(opt[sel.value]); touch(); draw();
          };
          box.appendChild(h('div', { class: 'oha-add' }, [sel]));
        }
      }
    }
    draw();
    return box;
  }

  function listEd(arr, key, path) {
    var box = h('div');
    function draw() {
      box.innerHTML = '';
      arr.forEach(function (item, i) {
        var ctl = function () {
          var up = h('button', { class: 'oha-mini', type: 'button', text: '↑', title: '위로' });
          var dn = h('button', { class: 'oha-mini', type: 'button', text: '↓', title: '아래로' });
          var rm = h('button', { class: 'oha-mini', type: 'button', text: '✕', title: '지우기' });
          up.onclick = function (e) { e.stopPropagation(); if (i > 0) { arr.splice(i - 1, 0, arr.splice(i, 1)[0]); touch(); draw(); } };
          dn.onclick = function (e) { e.stopPropagation(); if (i < arr.length - 1) { arr.splice(i + 1, 0, arr.splice(i, 1)[0]); touch(); draw(); } };
          rm.onclick = function (e) { e.stopPropagation(); if (confirm('이 항목을 지울까요?')) { arr.splice(i, 1); touch(); draw(); } };
          return [up, dn, rm];
        };
        var isShot = key === 'images' && (typeof item === 'string' || (item && !Array.isArray(item) && typeof item.image === 'string'));
        if (isShot) {
          var shot = typeof item === 'string' ? { image: item, caption: '' } : item;
          var keep = function () {
            arr[i] = (typeof item === 'string' && !shot.caption) ? shot.image : shot;
          };
          var pic = stringEd(shot.image, function (nv) { shot.image = nv; keep(); }, 'image', 'images');
          var cap = h('input', { class: 'oha-in', type: 'text', placeholder: '이미지 내용 (커미션주 · 출처 등)' });
          cap.value = shot.caption || '';
          cap.oninput = function () { shot.caption = cap.value; keep(); touch(); };
          box.appendChild(h('div', { class: 'oha-shot' }, [
            h('div', { class: 'oha-img' }, [h('div', { style: 'flex:1;min-width:0' }, [pic])].concat(ctl())),
            cap]));
        } else if (isPrim(item)) {
          var ed = valueEd(item, function (nv) { arr[i] = nv; }, key, key);
          box.appendChild(h('div', { class: 'oha-img' }, [h('div', { style: 'flex:1' }, [ed])].concat(ctl())));
        } else if (isRow(item)) {
          var cells = item.map(function (c, j) {
            return h('div', { style: 'flex:1' }, [valueEd(c, function (nv) { item[j] = nv; }, key, key)]);
          });
          box.appendChild(h('div', { class: 'oha-img' }, cells.concat(ctl())));
        } else {
          var kids = [], src = Array.isArray(item) ? '' : thumbOf(item), note = Array.isArray(item) ? countOf(item) : subOf(item);
          if (src) {
            var im = h('img', { alt: '' }); im.src = src;
            im.onerror = function () { im.style.visibility = 'hidden'; };
            kids.push(im);
          }
          kids.push(h('div', { class: 'oha-card-t' }, [h('b', { text: title(item, i) }), note ? h('small', { text: note }) : null]));
          kids = kids.concat(ctl());
          kids.push(h('span', { class: 'oha-go', text: '›' }));
          var card = h('div', { class: 'oha-card', role: 'button', tabindex: '0' }, kids);
          card.onclick = function () { st.go(path.concat([i])); };
          card.onkeydown = function (e) { if (e.key === 'Enter' && e.target === card) st.go(path.concat([i])); };
          box.appendChild(card);
        }
      });
      var tpls = templatesFor(key);
      var add = h('button', { class: 'oha-btn oha-add', type: 'button', text: tpls.length ? '+ 추가 ▾' : '+ 추가' });
      var menu = h('div', { class: 'oha-menu' }); menu.hidden = true;
      function push(v) {
        arr.push(v); touch(); menu.hidden = true;
        if (isPrim(v) || isRow(v)) draw(); else st.go(path.concat([arr.length - 1]));
      }
      add.onclick = function () {
        if (!tpls.length) { push(arr.length ? blank(arr[arr.length - 1]) : ''); return; }
        if (!menu.hidden) { menu.hidden = true; return; }
        menu.innerHTML = '';
        tpls.forEach(function (t) {
          var b = h('button', { class: 'oha-menu-item', type: 'button' }, [h('b', { text: t.name }), t.desc ? h('small', { text: t.desc }) : null]);
          b.onclick = function () { push(clone(t.value)); };
          menu.appendChild(b);
        });
        if (arr.length && typeof arr[arr.length - 1] === 'object') {
          var bl = h('button', { class: 'oha-menu-item', type: 'button' }, [h('b', { text: '마지막 항목과 같은 빈 칸' })]);
          bl.onclick = function () { push(blank(arr[arr.length - 1])); };
          menu.appendChild(bl);
        }
        menu.hidden = false;
      };
      box.appendChild(add);
      box.appendChild(menu);
    }
    draw();
    return box;
  }

  function tabs() {
    var keys = Object.keys(st.draft).filter(function (k) { return !SKIP[k]; });
    keys.sort(function (a, b) {
      var ia = ORDER.indexOf(a), ib = ORDER.indexOf(b);
      return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
    });
    return keys;
  }

  function renderEditor(body) {
    var nav = h('div', { class: 'oha-nav' });
    var panel = h('div', { class: 'oha-panel' });
    var keys = tabs();
    if (!st.tab || keys.indexOf(st.tab) < 0) st.tab = keys[0];
    function show() {
      [].forEach.call(nav.children, function (b) { b.classList.toggle('is-on', b.dataset.k === st.tab); });
      panel.innerHTML = '';
      if (st.tab === '__gb') return renderGuestbook(panel);
      if (st.tab === '__img') return renderMigrate(panel);
      var path = st.path || (st.path = []);
      var node = nodeAt(path);
      if (path.length && isPrim(node)) { path = st.path = []; node = st.draft[st.tab]; }
      var list = crumbList(path), key = keyAt(path);
      panel.appendChild(crumbs(path));
      panel.appendChild(h('h2', { text: list[list.length - 1].label }));
      if (isPrim(node)) {
        panel.appendChild(h('div', { class: 'oha-row' }, [h('div', { class: 'oha-lab', text: TAB_NAME[st.tab] || st.tab }),
          valueEd(node, function (nv) { st.draft[st.tab] = nv; }, st.tab, '')]));
      } else if (Array.isArray(node)) panel.appendChild(listEd(node, key, path));
      else if (path[path.length - 1] === 'speakers') panel.appendChild(speakersEd(node));
      else panel.appendChild(fieldsEd(node, key, path));
    }
    st.go = function (p) {
      st.path = p; show();
      var sc = panel.closest('.oha-ed'); if (sc) sc.scrollTop = 0; else st.root.scrollTop = 0;
      if (st.preview) setRoute(routeFor());
    };
    var extra = ['__gb'];
    if (oldImages().length || st.imgMap) extra.push('__img');
    keys.concat(extra).forEach(function (k) {
      var b = h('button', { type: 'button', text: k === '__gb' ? '방명록 관리' : k === '__img' ? '이미지 이관' : (TAB_NAME[k] || k) });
      b.dataset.k = k; b.onclick = function () {
        st.tab = k; st.path = []; show();
        if (st.preview) setRoute(routeFor());
      };
      nav.appendChild(b);
    });
    body.appendChild(h('div', { class: 'oha-main' }, [nav, panel]));
    show();
  }

  var OLD_HOST = 'firebasestorage.googleapis.com';
  function oldImages() {
    var out = {};
    (function walk(v) {
      if (typeof v === 'string') { if (v.indexOf(OLD_HOST) >= 0) out[v] = 1; }
      else if (v && typeof v === 'object') Object.keys(v).forEach(function (k) { walk(v[k]); });
    })(st.draft);
    return Object.keys(out);
  }
  function oldName(u) {
    try { return decodeURIComponent(new URL(u).pathname.split('/o/')[1] || '').split('/').pop(); } catch (e) { return ''; }
  }
  function swapImages(map) {
    (function walk(o) {
      Object.keys(o).forEach(function (k) {
        var v = o[k];
        if (typeof v === 'string' && map[v]) o[k] = map[v];
        else if (v && typeof v === 'object') walk(v);
      });
    })(st.draft);
  }
  function downloadText(name, text) {
    var url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    var a = h('a', { href: url, download: name });
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 1000);
  }

  function renderMigrate(panel) {
    var left = oldImages();
    var byName = {};
    left.forEach(function (u) { byName[oldName(u)] = u; });
    panel.appendChild(h('h2', { text: '이미지 이관 (Firebase → 나루 미디어)' }));
    panel.appendChild(h('p', { class: 'oha-note', text: '남은 이전 이미지 ' + left.length + '장. 받아 둔 이미지 파일들을 한꺼번에 고르면, 파일 이름이 같은 이미지를 나루 미디어에 원본 그대로 올리고 주소를 바꿔 넣어요. 중간에 멈춰도 다시 고르면 남은 것만 올려요.' }));
    var file = h('input', { type: 'file', accept: 'image/*', multiple: 'multiple', hidden: 'hidden' });
    var pick = h('button', { class: 'oha-btn is-main', type: 'button', text: '이미지 파일 고르기' });
    var status = h('p', { class: 'oha-note' });
    pick.onclick = function () { file.click(); };
    file.onchange = function () {
      var files = [].filter.call(file.files, function (f) { return byName[f.name]; });
      if (!files.length) return toast('이름이 맞는 파일이 없어요.', true);
      pick.disabled = true;
      var map = st.imgMap || (st.imgMap = {}), done = 0;
      function finish(msg, bad) {
        swapImages(map); touch();
        pick.disabled = false;
        toast(msg, bad);
        panel.innerHTML = ''; renderMigrate(panel);
      }
      (function next(i) {
        if (i >= files.length) return finish(done + '장을 옮겼어요. 저장한 뒤, 주소 목록도 내려받아 주세요.');
        var f = files[i];
        status.textContent = (i + 1) + ' / ' + files.length + ' 올리는 중… ' + f.name;
        st.admin.media.upload(f, { keepOriginal: true }).then(function (r) {
          map[byName[f.name]] = r.url; done++;
          next(i + 1);
        }).catch(function (e) {
          finish(done + '장까지 옮기고 멈췄어요: ' + (e.message || e) + ' 잠시 뒤 다시 골라 주세요.', true);
        });
      })(0);
    };
    panel.appendChild(h('div', { class: 'oha-img' }, [pick, file]));
    panel.appendChild(status);
    if (st.imgMap && Object.keys(st.imgMap).length) {
      var dl = h('button', { class: 'oha-btn', type: 'button', text: '주소 목록 내려받기 (image-map.json)' });
      dl.onclick = function () { downloadText('image-map.json', JSON.stringify(st.imgMap, null, 2)); };
      panel.appendChild(h('p', { class: 'oha-note', text: '옮긴 주소 ' + Object.keys(st.imgMap).length + '개. 이 목록을 주시면 data.js 기본값에도 반영할 수 있어요.' }));
      panel.appendChild(dl);
    }
    if (left.length) {
      var ul = h('ul', { class: 'oha-note' });
      left.forEach(function (u) { ul.appendChild(h('li', { text: oldName(u) })); });
      panel.appendChild(ul);
    }
  }

  function renderGuestbook(panel) {
    panel.appendChild(h('h2', { text: '방명록 관리' }));
    panel.appendChild(h('p', { class: 'oha-note', text: '비밀글을 포함해 모든 글이 보여요. 답글을 쓰고 저장하면 방문자 화면에 표시돼요. 비밀글의 답글은 같은 비밀번호로 잠겨요.' }));
    var list = h('div', null, [h('p', { text: '불러오는 중…' })]);
    panel.appendChild(list);
    if (!st.admin) { list.innerHTML = ''; list.appendChild(h('p', { text: '관리자 로그인이 필요해요.' })); return; }
    st.admin.query('guestbook:all', { limit: 100 }).then(function (res) {
      list.innerHTML = '';
      var items = (res && res.items) || [];
      if (!items.length) { list.appendChild(h('p', { text: '아직 글이 없어요.' })); return; }
      items.forEach(function (v) {
        var when = v.created_at ? new Date(v.created_at).toLocaleString('ko-KR') : '';
        var tag = v.secret ? '비밀글' : '';
        var card = h('div', { class: 'oha-gb' + (tag ? ' is-secret' : '') });
        card.appendChild(h('div', null, [h('b', { text: v.name || '익명' }),
          tag ? h('span', { class: 'oha-tag', text: tag }) : null,
          h('small', { text: '  ' + when })]));
        card.appendChild(h('p', { text: v.message || '', style: 'white-space:pre-wrap;margin:6px 0' }));
        var rp = h('textarea', { class: 'oha-ta', placeholder: '답글 (비우고 저장하면 답글이 지워져요)' });
        rp.value = v.reply || '';
        var sv = h('button', { class: 'oha-btn', type: 'button', text: '답글 저장' });
        var rm = h('button', { class: 'oha-btn is-bad', type: 'button', text: '글 삭제' });
        sv.onclick = function () {
          sv.disabled = true;
          st.admin.mutate('guestbook:reply', { id: v.id, text: rp.value.trim() })
            .then(function () { toast('답글을 저장했어요.'); })
            .catch(function (e) { toast('저장하지 못했어요: ' + (e.message || e), true); })
            .then(function () { sv.disabled = false; });
        };
        rm.onclick = function () {
          if (!confirm('이 글을 지울까요? 되돌릴 수 없어요.')) return;
          st.admin.mutate('guestbook:remove', { id: v.id })
            .then(function () { card.remove(); toast('지웠어요.'); })
            .catch(function (e) { toast('지우지 못했어요: ' + (e.message || e), true); });
        };
        card.appendChild(rp);
        card.appendChild(h('div', { style: 'display:flex;gap:8px;margin-top:8px' }, [sv, rm]));
        list.appendChild(card);
      });
    }).catch(function (e) {
      list.innerHTML = '';
      list.appendChild(h('p', { text: '불러오지 못했어요: ' + (e.message || e) }));
    });
  }

  function save() {
    if (!isAdmin()) return toast('관리자만 저장할 수 있어요.', true);
    var btn = $('#oha-save'); btn.disabled = true; btn.textContent = '저장 중…';
    var data = clone(st.draft); Object.keys(SKIP).forEach(function (k) { delete data[k]; });
    var json = JSON.stringify(data);
    var size = new Blob([json]).size;
    if (size > SAVE_LIMIT) {
      var big = Object.keys(data).map(function (k) { return [k, new Blob([JSON.stringify(data[k])]).size]; })
        .sort(function (a, b) { return b[1] - a[1]; }).slice(0, 3)
        .map(function (x) { return (TAB_NAME[x[0]] || x[0]) + ' ' + Math.ceil(x[1] / 1024) + 'KB'; }).join(', ');
      btn.disabled = false; btn.textContent = '임시 저장';
      return toast('저장 용량(' + Math.ceil(size / 1024) + 'KB)이 나루 한도 60KB를 넘어요. 큰 곳: ' + big +
        '. 열어 둔 로그가 있으면 다시 잠근 뒤 저장해 주세요.', true);
    }
    var rev = Date.now();
    st.admin.collection('config').set('site', { json: json, rev: rev }).then(function () {
      try { localStorage.setItem('site-override-v1', JSON.stringify({ rev: rev, data: data })); } catch (e) {}
      st.dirty = false; $('#oha-dirty').hidden = true;
      toast('저장했어요! 사이트를 새로고침하면 반영돼요.');
    }).catch(function (e) { btn.disabled = false; toast('저장하지 못했어요: ' + (e.message || e), true); })
      .then(function () { btn.textContent = '임시 저장'; });
  }

  function reset() {
    if (!isAdmin()) return;
    if (!confirm('저장된 설정을 지우고 data.js 의 기본값으로 되돌릴까요?')) return;
    st.admin.collection('config').delete('site')
      .then(function () {
        try { localStorage.removeItem('site-override-v1'); } catch (e) {}
        toast('기본값으로 되돌렸어요. 새로고침해 주세요.');
      }).catch(function (e) { toast('되돌리지 못했어요: ' + (e.message || e), true); });
  }

  function exportDataJs() {
    if (!isAdmin()) return toast('관리자만 내보낼 수 있어요.', true);
    var full = {};
    if (S.admin) full.admin = clone(S.admin);
    Object.keys(SKIP).forEach(function (k) { if (k !== 'admin' && (k in S)) full[k] = clone(S[k]); });
    Object.keys(st.draft).forEach(function (k) { if (!SKIP[k]) full[k] = clone(st.draft[k]); });
    var text = 'window.SITE = ' + JSON.stringify(full, null, 2) + ';\n';
    try {
      var blob = new Blob([text], { type: 'text/javascript;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = h('a', { href: url, download: 'data.js' });
      document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 1000);
    } catch (e) { return toast('내보내지 못했어요: ' + (e.message || e), true); }
    try { if (navigator.clipboard) navigator.clipboard.writeText(text); } catch (e) {}
    if (S.remote === false) { st.dirty = false; var dn = $('#oha-dirty'); if (dn) dn.hidden = true; }
    toast('data.js 를 내려받았어요. GitHub 에 올리면(커밋) 반영돼요.');
  }

  function draw() {
    var root = st.root; root.innerHTML = '';
    var top = h('div', { class: 'oha-top' });
    top.appendChild(h('h1', { text: '사이트 편집기' }));
    var close = h('button', { class: 'oha-btn', type: 'button', text: '← 사이트로' });
    close.onclick = function () {
      if (st.dirty && !confirm('저장하지 않은 변경이 있어요. 나갈까요?')) return;
      location.hash = '#';
    };
    top.appendChild(close);
    top.appendChild(h('span', { class: 'oha-sp' }));
    if (st.admin) {
      top.appendChild(h('span', { class: 'oha-note', text: '관리자' }));
      var lo = h('button', { class: 'oha-btn', type: 'button', text: '로그아웃' });
      lo.onclick = function () { st.admin.signOut().then(function () { st.admin = null; draw(); }); };
      top.appendChild(lo);
    }
    if (isAdmin()) {
      var local = S.remote === false;
      var dn = h('span', { id: 'oha-dirty', class: 'oha-note', text: local ? '● 내보내지 않은 변경 있음' : '● 저장 안 됨' });
      dn.hidden = !st.dirty;
      top.appendChild(dn);
      var rs = h('button', { class: 'oha-btn is-bad', type: 'button', text: '기본값으로' }); rs.onclick = reset;
      var sv = h('button', { id: 'oha-save', class: 'oha-btn', type: 'button', text: '임시 저장', disabled: 'disabled' }); sv.onclick = save;
      var ex = h('button', { class: 'oha-btn is-main', type: 'button', text: 'data.js 내보내기' }); ex.onclick = exportDataJs;
      var pv = h('button', { class: 'oha-btn', type: 'button', text: st.preview ? '미리보기 끄기' : '미리보기 켜기' });
      pv.onclick = function () { st.preview = !st.preview; draw(); };
      sv.disabled = !st.dirty;
      top.appendChild(pv);
      if (!local) { top.appendChild(rs); top.appendChild(sv); }
      top.appendChild(ex);
    }
    root.appendChild(top);

    if (!st.ready) {
      root.appendChild(h('div', { class: 'oha-login' }, [h('h2', { text: '불러오는 중…' })]));
    } else if (!st.admin) {
      var go = h('button', { class: 'oha-btn is-main', type: 'button', text: '관리자 로그인' });
      go.onclick = function () {
        try { localStorage.setItem('oha-want-admin', '1'); } catch (e) {}
        naruClient().then(function (naru) { return naru.auth.signIn({ collections: ['config'] }); })
          .then(function () {
            try { localStorage.removeItem('oha-want-admin'); } catch (e) {}
            return naruClient().then(function (n) { return n.auth.session(); })
              .then(function (admin) { st.admin = admin; st.ready = true; draw(); });
          })
          .catch(function (e) {
            try { localStorage.removeItem('oha-want-admin'); } catch (e2) {}
            toast('로그인하지 못했어요: ' + (e.message || e), true);
          });
      };
      root.appendChild(h('div', { class: 'oha-login' }, [h('h2', { text: '관리자 로그인' }),
        h('p', { text: '나루 사이트 소유자 계정으로 로그인하면 사이트를 편집할 수 있어요.' }), go]));
    } else {
      if (!st.draft) {
        st.draft = clone(S);
        Object.keys(SKIP).forEach(function (k) { delete st.draft[k]; });
      }
      if (st.preview) {
        var ed = h('div', { class: 'oha-ed' });
        renderEditor(ed);
        var split = h('div', { class: 'oha-split' }, [previewPane(), ed]);
        root.appendChild(split);
      } else {
        st.pvFrame = null; st.pvBody = null;
        renderEditor(root);
      }
    }
    root.appendChild(h('div', { id: 'oha-toast', class: 'oha-toast' }));
    root.classList.toggle('is-split', !!(st.preview && isAdmin()));
  }

  function mount() {
    injectCss();
    if (!st.root) {
      st.root = h('div', { id: 'oha' });
      document.body.appendChild(st.root);
      window.addEventListener('hashchange', function () {
        st.root.hidden = !/^#\/?admin/.test(location.hash);
      });
      window.addEventListener('beforeunload', function (e) {
        if (st.dirty) { e.preventDefault(); e.returnValue = ''; }
      });
      naruClient().then(function (naru) { return naru.auth.session(); })
        .then(function (admin) { st.admin = admin; st.ready = true; draw(); })
        .catch(function () { st.ready = true; draw(); });
    }
    st.root.hidden = false;
    draw();
  }

  window.OHAdmin = { mount: mount, _state: st, _draw: draw };
})();
