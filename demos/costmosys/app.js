(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const pad = (n) => String(n).padStart(2, '0');
  const fmt1 = (n) => (typeof n === 'number' && Number.isFinite(n)) ? n.toFixed(1) : '—';
  const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
  const DAYS = ['Minggu','Senin','Selasa','Rabu','Kamis','Jumat','Sabtu'];
  const MONTHS = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
  const fmtDateWib = (d) => `${DAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
  const fmtClock = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  const fmtDateTime = (d) => `${pad(d.getDate())}/${pad(d.getMonth()+1)}/${d.getFullYear()}, ${pad(d.getHours())}.${pad(d.getMinutes())}.${pad(d.getSeconds())} WIB`;
  const NUM_ID = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1 });
  const fmtStampWib = (ts) => {
    const d = new Date(ts + 7 * 3600e3);
    return `${pad(d.getUTCDate())}/${pad(d.getUTCMonth()+1)}/${d.getUTCFullYear()}, ${pad(d.getUTCHours())}.${pad(d.getUTCMinutes())}.${pad(d.getUTCSeconds())} WIB`;
  };
  const formatDuration = (seconds) => {
    const s = Math.round(seconds);
    if (s >= 3600) return `${Math.floor(s / 3600)} j ${Math.floor(s % 3600 / 60)} m`;
    if (s >= 60) return `${Math.floor(s / 60)} m ${s % 60} d`;
    return `${s} d`;
  };
  const formatAge = (ms) => ms < 0 ? 'waktu umpan lebih maju dari server' : ms < 90000 ? 'baru saja' : ms < 5400000 ? `${Math.round(ms / 60000)} menit lalu` : ms < 172800000 ? `${Math.round(ms / 3600000)} jam lalu` : `${Math.round(ms / 86400000)} hari lalu`;
  const formatShortStamp = (ts) => new Date(ts).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false }).replace(/\./g, ':') + ' WIB';
  const DEMO_HERD_NOW_MS = Date.UTC(2026, 10, 14, 14, 11, 18);
  const COW_ROSTER = Object.freeze([
    { id: 'S01', name: 'Lissa', label: 'Sapi 1', centroidX: 585, spatialOrder: 5 },
    { id: 'S02', name: 'Jisoo', label: 'Sapi 2', centroidX: 385, spatialOrder: 7 },
    { id: 'S03', name: 'Rosma', label: 'Sapi 3', centroidX: 257.5, spatialOrder: 8 },
    { id: 'S04', name: 'Venus', label: 'Sapi 4', centroidX: 220, spatialOrder: 9 },
    { id: 'S05', name: 'Mawar', label: 'Sapi 5', centroidX: 562.5, spatialOrder: 6 },
    { id: 'S06', name: 'Bulan', label: 'Sapi 6', centroidX: 765, spatialOrder: 4 },
    { id: 'S07', name: 'Eneng', label: 'Sapi 7', centroidX: 957.5, spatialOrder: 3 },
    { id: 'S08', name: 'Jenie', label: 'Sapi 8', centroidX: 1332.5, spatialOrder: 2 },
    { id: 'S09', name: 'Dinda', label: 'Sapi 9', centroidX: 1670, spatialOrder: 1 },
    { id: 'S10', name: 'Citra', label: 'Sapi 10', centroidX: 1860, spatialOrder: 0 }
  ].map((item, idx, arr) => {
    const pos = arr.length > 1 ? item.spatialOrder / (arr.length - 1) : 0;
    return Object.freeze({
      id: item.id,
      name: item.name,
      label: item.label,
      centroidX: item.centroidX,
      order: idx,
      spatialOrder: item.spatialOrder,
      pos,
      dsIdeal: pos * 5,
      dhtIdeal: pos * 3
    });
  }));
  const PAGE_TITLES = { dash: 'Overview', log: 'Riwayat sensor', event: 'Aktivitas sprinkler', herd: 'Aktivitas Sapi', admin: 'Dashboard Admin' };

  const DEFAULTS = {
    controlBasis: 'temperature',
    autoSrc: 'threshold',
    thresholdTemp: 30.0,
    thresholdThi: 78.0,
    maxDurMin: 10,
    cooldownMin: 120,
    maxCycles: 3,
  };

  const state = {
    view: 'dash',
    theme: localStorage.getItem('scs_theme') === 'dark' ? 'dark' : 'light',
    now: new Date(2026, 10, 14, 21, 11, 18),
    settings: { ...DEFAULTS },
    mode: 'auto',
    manualOn: false,
    autoSetup: null,
    cycle: { phase: 'idle', remainSec: 0, cooldownRemainSec: 0, today: 0 },
    ds: [28.6, 29.0, 29.2, 29.3, 29.5, 29.8],
    dht: [60.8, 63.2, 66.2, 68.2],
    history: [],
    events: [],
    accounts: [
      { id: 'a1', initials: 'A', name: 'Admin', email: 'admin@contoh.test', role: 'ADMIN', active: true },
      { id: 'u1', initials: 'CA', name: '', email: 'cadangan@contoh.test', role: 'USER', active: false },
      { id: 'u2', initials: 'OP', name: 'Operator', email: 'operator@contoh.test', role: 'USER', active: true },
      { id: 'u3', initials: 'VI', name: 'Viewer', email: 'viewer@contoh.test', role: 'USER', active: true },
    ],
    newRole: 'user',
    chartCleared: false,
    chartHours: 1,
    chartPlot: null,
    chartPointerX: null,
    selectedStallId: null,
  };

  function avg(arr) { const v = arr.filter(x => typeof x === 'number' && Number.isFinite(x)); return v.length ? v.reduce((a,b)=>a+b,0)/v.length : null; }
  function thiOf(t, rh) { if (t == null || rh == null) return null; return (1.8 * t + 32) - (0.55 - 0.0055 * rh) * (1.8 * t - 26); }
  function readings() {
    const ds = state.ds.slice();
    const dht = state.dht.slice();
    const avgDs = avg(ds), avgRh = avg(dht);
    return { ds, dht, avgDs, avgRh, thi: thiOf(avgDs, avgRh) };
  }
  function activeThreshold() { return state.settings.controlBasis === 'thi' ? state.settings.thresholdThi : state.settings.thresholdTemp; }
  function thresholdActive(basis) { return state.mode === 'auto' && state.settings.controlBasis === basis; }
  function activeMetric(r) { return state.settings.controlBasis === 'thi' ? r.thi : r.avgDs; }
  function statusFor(value, threshold, basis) {
    if (value == null) return { key: 'unknown', text: 'DATA BELUM TERSEDIA', cls: 'neutral', detail: 'Data belum tersedia.' };
    if (basis === 'thi') {
      if (value >= threshold) return { key: 'hot', text: 'THRESHOLD THI TERCAPAI', cls: 'waspada' };
      return { key: 'ok', text: 'DI BAWAH THRESHOLD THI', cls: 'normal' };
    }
    if (value >= threshold) return { key: 'hot', text: 'THRESHOLD SUHU TERCAPAI', cls: 'bahaya' };
    if (value >= threshold - 1) return { key: 'warn', text: 'MENDEKATI THRESHOLD', cls: 'waspada' };
    return { key: 'ok', text: 'DI BAWAH RENTANG PENDEKATAN', cls: 'normal' };
  }

  function seedHistory() {
    const base = new Date(state.now.getTime());
    const out = [];
    for (let i = 2879; i >= 0; i--) {
      const t = new Date(base.getTime() - i * 30000);
      const diurnal = dayCycle(t) - dayCycle(base);
      const drift = Math.sin(i / 9) * 0.25 + diurnal;
      const temp = clamp(29.1 + drift, 25.5, 33.5);
      const rh = clamp(64.6 + Math.cos(i / 8) * 1.8 - diurnal * 2.4, 52, 78);
      const ds = [temp-0.6,temp-0.2,temp,temp+0.1,temp+0.3,temp+0.6].map(v=>+v.toFixed(1));
      const dht = [rh-3.8,rh-1.2,rh+0.4,rh+1.6].map(v=>+v.toFixed(1));
      const avgDs = avg(ds), avgRh = avg(dht), thi = thiOf(avgDs, avgRh);
      out.push({ time: t, avgDs, avgRh, thi, sprinkler: 'OFF' });
    }
    state.history = out;
  }
  function dayCycle(t) { return 2.2 * Math.sin((t.getHours() + t.getMinutes() / 60 - 8) / 24 * 2 * Math.PI); }
  function seedEvents() {
    const base = new Date(state.now.getTime());
    state.events = [
      { t: new Date(base.getTime() - 49*60000), msg: 'Sprinkler berhenti: durasi maksimum tercapai' },
      { t: new Date(base.getTime() - 51*60000), msg: 'Sprinkler menyala otomatis: suhu mencapai threshold' },
      { t: new Date(base.getTime() - 58*60000), msg: 'Setting Suhu: threshold 30.0 °C, sepanjang waktu' },
    ];
  }

  const el = {};
  function cache() {
    ['connBadge','themeBtn','menuBtn','sideClose','sidebar','sideOverlay','pageBreadcrumb','clock','dateLine','greetingName',
     'sprinklerState','sprinklerText','sprinklerTimer','sprinklerReason','cyclePhase','cycleQuota','modeInfo',
     'btnAuto','btnManual','btnSprayOn','btnSprayOff',
     'avgTemp','avgStatus','zoneTemp','zoneLo','zoneHi','zoneOkText','zoneWarnText','zoneHotText','zoneNote','minTemp','maxTemp','thresholdLabel',
     'avgHumidity','humidityStatus','minHumidity','maxHumidity','rhSummary','rulerRh',
     'thiValue','thiStatus','thiThresholdLabel','thiSummary','rulerThi','thiInputTemp','thiInputRh',
     'condSynthetic','condLevelPill','condLevelValue','condLevelBounds','condLevelBehavior','condLevelPersonPill','condLevelPerson',
     'condHeatPill','condHeatDetail','condPosturePill','condPostureDetail','condPersonPill','condPersonDetail','condSprayPill','condSprayDetail',
     'chart','chartMetric','chartHours','btnChartHoursUp','btnChartHoursDown','chartRangeTag','chartHint','legend','chartEmpty','btnClearChart','thresholdKey',
     'chartTip','chartCursor','chartDot',
     'inThreshold','rangeThreshold','inMaxDur','inCooldown','inMaxCycles','btnSaveCfg','settingsStatus',
     'controlHint','btnAutoSetupCancel','autoSetupOverlay','autoSetupBox',
     'basisTemperature','basisThi','srcThreshold','srcSchedule','schedGroup','schedList','btnAddSched','scheduleTitle','schedHint','controlBasisHint','thresholdInputLabel',
     'logHead','logBody','logCount','btnLogNow','btnExport','btnClearLog','filterSensor',
     'eventList','btnClearEvents',
     'herdPill','herdMessage','herdMeta','herdDay','herdZones','herdSynthetic',
     'cowStallGrid','cowStallEmpty','cowStallPill','cowStallBadges','cowStallPersonNote','cowStallDetail',
     'adminStatus','createUserForm','newUserName','newUserEmail','newUserPassword','btnCreateUser','userList','userCount',
     'currentAccountAvatar','currentAccountName','currentAccountRole','currentAccountEmail','currentAccountState',
     'rightNode','leftNode'
    ].forEach(id => el[id] = $(id));
  }

  function setTheme(theme) {
    state.theme = theme;
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem('scs_theme', theme); } catch {}
    const light = theme === 'light';
    el.themeBtn.innerHTML = `<svg class="icon" aria-hidden="true"><use href="#i-${light ? 'moon' : 'sun'}"/></svg>`;
    el.themeBtn.title = light ? 'Gunakan tema gelap' : 'Gunakan tema terang';
    el.themeBtn.setAttribute('aria-label', el.themeBtn.title);
    drawChart();
  }

  function switchTheme(origin) {
    const theme = state.theme === 'dark' ? 'light' : 'dark', root = document.documentElement;
    if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) { setTheme(theme); return; }
    const r = origin.getBoundingClientRect();
    root.style.setProperty('--theme-x', `${r.left + r.width / 2}px`);
    root.style.setProperty('--theme-y', `${r.top + r.height / 2}px`);
    root.classList.add('theme-swap');
    document.startViewTransition(() => setTheme(theme)).finished.finally(() => root.classList.remove('theme-swap'));
  }

  function openSidebar() {
    el.sidebar.classList.add('open');
    el.sidebar.setAttribute('aria-hidden', 'false');
    el.sidebar.inert = false;
    el.sideOverlay.hidden = false;
    el.sideOverlay.classList.add('show');
    el.menuBtn.setAttribute('aria-expanded', 'true');
    document.getElementById('appShell').classList.add('sidebar-open');
  }
  function closeSidebar() {
    el.sidebar.classList.remove('open');
    el.sidebar.setAttribute('aria-hidden', 'true');
    el.sidebar.inert = true;
    el.sideOverlay.classList.remove('show');
    el.sideOverlay.hidden = true;
    el.menuBtn.setAttribute('aria-expanded', 'false');
    document.getElementById('appShell').classList.remove('sidebar-open');
  }

  function switchView(view) {
    state.view = view;
    $$('.side-link[data-page]').forEach(btn => {
      const on = btn.dataset.page === view;
      btn.classList.toggle('active', on);
      if (on) { if (!btn.querySelector('.nav-indicator')) { const s = document.createElement('span'); s.className='nav-indicator'; btn.appendChild(s); } }
      else { const ind = btn.querySelector('.nav-indicator'); if (ind) ind.remove(); }
    });
    $$('[data-page]').forEach(node => {
      if (node.classList.contains('side-link')) return;
      node.hidden = node.dataset.page !== view;
    });
    el.pageBreadcrumb.textContent = PAGE_TITLES[view] || view;
    closeSidebar();
    if (view === 'log') renderHistory();
    if (view === 'event') renderEvents();
    if (view === 'herd') renderHerd();
    if (view === 'admin') renderAdmin();
    if (view === 'dash') { renderOverview(); drawChart(); syncSettingsUI(); }
  }

  function fmtRemain(sec) {
    sec = Math.max(0, Math.floor(sec));
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    if (h > 0) return `${h}j ${m}m ${s}d`;
    return `${m}m ${s}d`;
  }

  function isSprinklerOn() { return state.mode === 'manual' ? !!state.manualOn : state.cycle.phase === 'spraying'; }

  function sprinklerPhase() {
    if (state.mode === 'manual' && state.manualOn) return { text: 'MENYALA', cls: 'on', reason: 'Mode manual · menyala sampai dimatikan.', phase: 'Manual aktif: sprinkler menyala.', timer: 'Manual · tanpa batas durasi otomatis' };
    if (state.cycle.phase === 'spraying') return { text: 'MENYALA', cls: 'on', reason: `Siklus otomatis berjalan. Sisa durasi semprot ${fmtRemain(state.cycle.remainSec)}.`, phase: `Menyemprot · sisa ${fmtRemain(state.cycle.remainSec)}.`, timer: `Sisa semprot ${fmtRemain(state.cycle.remainSec)}` };
    if (state.cycle.phase === 'cooldown') return { text: 'MATI', cls: 'off', reason: `Cooldown sejak berhenti aktual. Sisa cooldown ${fmtRemain(state.cycle.cooldownRemainSec)}.`, phase: `Cooldown · sisa ${fmtRemain(state.cycle.cooldownRemainSec)}.`, timer: `Cooldown ${fmtRemain(state.cycle.cooldownRemainSec)}` };
    if (state.mode === 'manual') return { text: 'MATI', cls: 'off', reason: 'Mode manual. Relay mati sampai perintah ON.', phase: 'Manual aktif: relay mati.', timer: '' };
    return { text: 'MATI', cls: 'off', reason: 'Siklus sedang tidak menyiram. Syarat mulai diperiksa perangkat.', phase: 'Status siklus: siap dievaluasi.', timer: '' };
  }

  function placeZones(avgDs) {
    const box = el.zoneTemp;
    const threshold = state.settings.thresholdTemp;
    const on = thresholdActive('temperature');
    const mark = box.querySelector('.ruler-mark');
    box.dataset.state = on ? 'on' : 'off';
    const zone = on && avgDs != null ? (avgDs >= threshold ? 'hot' : avgDs >= threshold - 1 ? 'warn' : 'ok') : '';
    box.dataset.zone = zone;
    const f = v => Number(v).toFixed(1);
    const low = threshold - 1;
    const lo = Math.floor(Math.min(24, low - 4));
    const hi = Math.ceil(Math.max(38, threshold + 4));
    const at = v => clamp((v - lo) / (hi - lo) * 100, 0, 100);
    const ok = box.querySelector('.zone-ok'), warn = box.querySelector('.zone-warn'), hot = box.querySelector('.zone-hot');
    if (on) {
      ok.style.width = at(low) + '%';
      warn.style.left = at(low) + '%'; warn.style.width = Math.max(0, at(threshold) - at(low)) + '%';
      hot.style.left = at(threshold) + '%'; hot.style.width = Math.max(0, 100 - at(threshold)) + '%';
      el.zoneOkText.textContent = `< ${f(low)} °C`;
      el.zoneWarnText.textContent = `${f(low)} ≤ T < ${f(threshold)} °C`;
      el.zoneHotText.textContent = `≥ ${f(threshold)} °C`;
    } else {
      ok.style.width = ''; warn.style.left = ''; warn.style.width = ''; hot.style.left = ''; hot.style.width = '';
    }
    el.zoneNote.textContent = on
      ? `Oranye menandai 1 °C sebelum threshold ${f(threshold)} °C, hanya untuk tampilan. Warna bukan diagnosis sapi, batas mati, atau status sprinkler. Threshold hanya memulai siklus; durasi, cooldown, kuota, sensor, dan jadwal dijalankan perangkat.`
      : state.mode === 'manual'
        ? 'Mode manual: threshold tidak dipakai dan sprinkler hanya mengikuti tombol. Pembacaan sensor tetap tersedia.'
        : 'Indikator threshold suhu belum aktif. Pilih dasar Suhu lalu simpan untuk melihat indikator. Pembacaan sensor tetap tersedia.';
    ['ok','warn','hot'].forEach(name => box.querySelector('.zone-legend .zone-' + name).classList.toggle('active', zone === name));
    mark.hidden = !(typeof avgDs === 'number' && Number.isFinite(avgDs));
    if (!mark.hidden) mark.style.left = at(avgDs) + '%';
    el.zoneLo.textContent = String(lo);
    el.zoneHi.textContent = String(hi);
  }

  function placeRuler(id, value, lo, hi, threshold) {
    const box = $(id);
    if (!box) return;
    const mark = box.querySelector('.ruler-mark');
    const thr = box.querySelector('.ruler-thr');
    const at = v => clamp((v - lo) / (hi - lo) * 100, 0, 100);
    mark.hidden = !(typeof value === 'number' && Number.isFinite(value));
    if (!mark.hidden) mark.style.left = at(value) + '%';
    if (thr) { thr.hidden = !(typeof threshold === 'number' && Number.isFinite(threshold)); if (!thr.hidden) thr.style.left = at(threshold) + '%'; }
  }

  function renderOverview() {
    const r = readings();
    const s = state.settings;
    const threshold = activeThreshold();
    const basis = s.controlBasis;
    const metric = activeMetric(r);
    const st = statusFor(metric, threshold, basis);
    const tempSt = r.avgDs == null
      ? { text: 'DATA BELUM TERSEDIA', cls: 'neutral' }
      : thresholdActive('temperature')
        ? statusFor(r.avgDs, s.thresholdTemp, 'temperature')
        : { text: 'TERPANTAU', cls: 'normal' };

    el.clock.textContent = fmtClock(state.now);
    el.dateLine.textContent = fmtDateWib(state.now);

    const validDs = r.ds.filter(x => typeof x === 'number' && Number.isFinite(x));
    el.avgTemp.textContent = r.avgDs == null ? '—' : fmt1(r.avgDs);
    el.avgTemp.parentElement.classList.toggle('no-data', r.avgDs == null);
    el.avgStatus.textContent = tempSt.text;
    el.avgStatus.className = `status-pill ${tempSt.cls}`;
    el.minTemp.textContent = validDs.length ? fmt1(Math.min(...validDs)) + ' °C' : '—';
    el.maxTemp.textContent = validDs.length ? fmt1(Math.max(...validDs)) + ' °C' : '—';
    el.thresholdLabel.textContent = fmt1(s.thresholdTemp) + ' °C';
    placeZones(r.avgDs);
    el.thresholdLabel.closest('[data-threshold-basis]').hidden = !thresholdActive('temperature');

    const validDht = r.dht.filter(x => typeof x === 'number' && Number.isFinite(x));
    el.avgHumidity.textContent = r.avgRh == null ? '—' : fmt1(r.avgRh);
    el.avgHumidity.parentElement.classList.toggle('no-data', r.avgRh == null);
    el.humidityStatus.textContent = r.avgRh == null ? 'DATA BELUM TERSEDIA' : 'TERPANTAU';
    el.humidityStatus.className = `status-pill ${r.avgRh == null ? 'neutral' : 'normal'}`;
    el.minHumidity.textContent = validDht.length ? fmt1(Math.min(...validDht)) + ' %RH' : '—';
    el.maxHumidity.textContent = validDht.length ? fmt1(Math.max(...validDht)) + ' %RH' : '—';
    if (el.rhSummary) el.rhSummary.textContent = 'input RH untuk THI';
    placeRuler('rulerRh', r.avgRh, 20, 100, null);
    const rhSpan = el.rulerRh.querySelector('.ruler-span');
    if (rhSpan) { rhSpan.hidden = !validDht.length; if (validDht.length) { const lo=20,hi=100,at=v=>clamp((v-lo)/(hi-lo)*100,0,100); rhSpan.style.left = at(Math.min(...validDht))+'%'; rhSpan.style.width = Math.max(1.5, at(Math.max(...validDht))-at(Math.min(...validDht)))+'%'; } }

    el.thiValue.textContent = r.thi == null ? '—' : fmt1(r.thi);
    el.thiValue.parentElement.classList.toggle('no-data', r.thi == null);
    const thiSt = r.thi == null
      ? { text: 'DATA BELUM TERSEDIA', cls: 'neutral' }
      : thresholdActive('thi')
        ? statusFor(r.thi, s.thresholdThi, 'thi')
        : { text: 'TERPANTAU', cls: 'normal' };
    el.thiStatus.textContent = thiSt.text;
    el.thiStatus.className = `status-pill ${thiSt.cls}`;
    el.thiThresholdLabel.textContent = fmt1(s.thresholdThi) + ' THI';
    el.thiThresholdLabel.closest('[data-threshold-basis]').hidden = !thresholdActive('thi');
    el.thiInputTemp.textContent = r.avgDs == null ? '—' : fmt1(r.avgDs) + ' °C';
    el.thiInputRh.textContent = r.avgRh == null ? '—' : fmt1(r.avgRh) + ' %RH';
    el.thiSummary.textContent = 'THI agregat, bukan per titik';
    placeRuler('rulerThi', r.thi, 60, 95, thresholdActive('thi') ? s.thresholdThi : null);

    const ph = sprinklerPhase();
    el.sprinklerState.className = `sprinkler ${ph.cls}`;
    el.sprinklerText.textContent = ph.text;
    el.sprinklerTimer.textContent = ph.timer;
    el.sprinklerReason.textContent = ph.reason;
    el.cyclePhase.textContent = ph.phase;
    el.cycleQuota.textContent = `${state.cycle.today}/${s.maxCycles} mulai otomatis hari ini · ${state.cycle.today >= s.maxCycles ? 'batas harian tercapai' : 'tersedia'}.`;
    el.modeInfo.textContent = state.mode === 'manual' ? 'Mode manual aktif: kendali langsung dari dashboard.' : 'Mode otomatis aktif: perangkat mengevaluasi threshold dan proteksi.';

    el.btnAuto.classList.toggle('active', state.mode === 'auto');
    el.btnManual.classList.toggle('active', state.mode === 'manual');
    el.btnSprayOn.disabled = state.mode !== 'manual' || isSprinklerOn();
    el.btnSprayOff.disabled = state.mode !== 'manual' || !isSprinklerOn();
    syncControlLock();

    renderConditions(r, ph);

    el.rightNode.textContent = 'ESP kanan · simulasi aktif';
    el.leftNode.textContent = 'ESP kiri · simulasi aktif';
    el.rightNode.classList.add('online');
    el.leftNode.classList.add('online');
  }

  function renderLegend(metric) {
    const style = getComputedStyle(document.documentElement);
    const label = metric === 'humidity' ? 'Kelembapan rata-rata' : metric === 'thi' ? 'THI agregat' : 'Suhu rata-rata';
    const color = metric === 'thi'
      ? (style.getPropertyValue('--green').trim() || '#328b70')
      : (style.getPropertyValue('--txt').trim() || '#1d2531');
    el.legend.innerHTML = `<span><i class="swatch" style="background:${color}"></i> ${label}</span>`;
  }

  function syncChartRange() {
    const h = state.chartHours;
    el.chartRangeTag.textContent = `${h} JAM`;
    el.chartHint.textContent = `${h} jam terakhir, waktu WIB. Celah pada garis berarti data tidak tersedia.`;
    el.chart.setAttribute('aria-label', `Grafik tren sensor ${h} jam terakhir, waktu WIB. Nilai terbaru tersedia di kartu sensor.`);
    el.btnChartHoursUp.disabled = h >= 24;
    el.btnChartHoursDown.disabled = h <= 1;
  }

  function setChartHours(h) {
    state.chartHours = clamp(Math.round(h), 1, 24);
    el.chartHours.value = state.chartHours;
    syncChartRange();
    drawChart();
  }

  function chartTickMinutes(spanMin, width) {
    const maxTicks = Math.max(2, Math.floor(width / 50));
    return [5, 10, 15, 30, 60, 120, 180, 240, 360].find(m => spanMin / m <= maxTicks) || 360;
  }

  function drawChart() {
    const canvas = el.chart;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const metric = el.chartMetric.value;
    const s = state.settings;
    const end = state.now.getTime();
    const start = end - state.chartHours * 3600000;
    const data = state.history.filter(r => r.time.getTime() >= start);
    const hasData = data.length > 0 && !state.chartCleared;
    el.chartEmpty.style.display = hasData ? 'none' : '';
    canvas.style.visibility = hasData ? 'visible' : 'hidden';
    renderLegend(metric);
    if (!hasData) { ctx.clearRect(0,0,canvas.width,canvas.height); state.chartPlot = null; showChartTip(); return; }

    const dpr = Math.max(1, window.devicePixelRatio || 1);
    const cssW = canvas.clientWidth || 900;
    const cssH = canvas.clientHeight || 280;
    canvas.width = Math.floor(cssW * dpr);
    canvas.height = Math.floor(cssH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssW, cssH);

    const padL = 52, padR = 16, padT = 16, padB = 32;
    const W = cssW - padL - padR;
    const H = cssH - padT - padB;
    const style = getComputedStyle(document.documentElement);
    const gridC = style.getPropertyValue('--line').trim() || '#cbd3de';
    const textC = style.getPropertyValue('--muted').trim() || '#565e6c';
    const txt = style.getPropertyValue('--txt').trim() || '#1d2531';

    let series, yMin, yMax, thresholdVal = null;
    if (metric === 'temperature') {
      series = [{ color: txt, values: data.map(r => r.avgDs), width: 2.5 }];
      yMin = 24; yMax = 38; thresholdVal = thresholdActive('temperature') ? s.thresholdTemp : null;
    } else if (metric === 'humidity') {
      series = [{ color: txt, values: data.map(r => r.avgRh), width: 2.5 }];
      yMin = 20; yMax = 100;
    } else {
      series = [{ color: style.getPropertyValue('--green').trim() || '#328b70', values: data.map(r => r.thi), width: 2.5 }];
      yMin = 60; yMax = 95; thresholdVal = thresholdActive('thi') ? s.thresholdThi : null;
    }
    const yFor = v => padT + H - ((v - yMin) / (yMax - yMin)) * H;
    const xFor = t => padL + ((t - start) / (end - start)) * W;

    ctx.strokeStyle = gridC; ctx.lineWidth = 1;
    for (let g = 0; g <= 4; g++) {
      const y = padT + (g / 4) * H;
      ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(padL + W, y); ctx.stroke();
      const val = yMax - (g / 4) * (yMax - yMin);
      ctx.fillStyle = textC; ctx.font = '12px "Segoe UI", system-ui, sans-serif'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      ctx.fillText(Number.isInteger(val) ? String(val) : val.toFixed(1), padL - 8, y);
    }

    if (thresholdVal != null && thresholdVal >= yMin && thresholdVal <= yMax) {
      const y = yFor(thresholdVal);
      ctx.save(); ctx.strokeStyle = style.getPropertyValue('--threshold-line').trim() || '#a55b16'; ctx.lineWidth = 1.5; ctx.setLineDash([6,4]);
      ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(padL + W, y); ctx.stroke(); ctx.restore();
    }

    series.forEach(ser => {
      ctx.save(); ctx.strokeStyle = ser.color; ctx.lineWidth = ser.width || 1.8; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      if (ser.dash) ctx.setLineDash(ser.dash);
      ctx.beginPath();
      let started = false, previous = null;
      ser.values.forEach((v, i) => {
        const t = data[i].time.getTime();
        if (previous !== null && t - previous > 90000) started = false;
        previous = t;
        if (v == null || Number.isNaN(v)) { started = false; return; }
        const x = xFor(t), y = yFor(clamp(v, yMin, yMax));
        if (!started) { ctx.moveTo(x, y); started = true; } else ctx.lineTo(x, y);
      });
      ctx.stroke(); ctx.restore();
    });

    ctx.fillStyle = textC; ctx.strokeStyle = gridC; ctx.lineWidth = 1;
    ctx.font = '12px "Segoe UI", system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    const stepMs = chartTickMinutes(state.chartHours * 60, W) * 60000;
    const midnight = new Date(end); midnight.setHours(0, 0, 0, 0);
    for (let tick = midnight.getTime() + Math.ceil((start - midnight.getTime()) / stepMs) * stepMs; tick <= end; tick += stepMs) {
      const x = xFor(tick);
      ctx.beginPath(); ctx.moveTo(x, padT + H); ctx.lineTo(x, padT + H + 4); ctx.stroke();
      if (x - padL < 18 || padL + W - x < 18) continue;
      const t = new Date(tick);
      ctx.fillText(`${pad(t.getHours())}:${pad(t.getMinutes())}`, x, padT + H + 8);
    }
    ctx.textAlign = 'right'; ctx.font = '600 11px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('WIB', padL - 8, padT + H + 9);
    const unit = metric === 'thi' ? '' : metric === 'humidity' ? ' %RH' : ' °C';
    state.chartPlot = {
      points: data.map((r, i) => ({ t: r.time.getTime(), value: series[0].values[i] })),
      xFor, yFor: v => yFor(clamp(v, yMin, yMax)), top: padT, bottom: padT + H, color: series[0].color,
      label: v => `${metric === 'thi' ? 'THI ' : ''}${v.toFixed(1)}${unit}`,
    };
    showChartTip();
  }

  function nearestChartPoint(x) {
    let best = null, gap = 28;
    state.chartPlot.points.forEach(p => {
      if (typeof p.value !== 'number' || !Number.isFinite(p.value)) return;
      const dx = Math.abs(state.chartPlot.xFor(p.t) - x);
      if (dx <= gap) { gap = dx; best = p; }
    });
    return best;
  }

  function showChartTip() {
    const plot = state.chartPlot;
    const point = plot && state.chartPointerX !== null ? nearestChartPoint(state.chartPointerX) : null;
    el.chartTip.hidden = el.chartCursor.hidden = el.chartDot.hidden = !point;
    if (!point) return;
    const c = el.chart, ox = c.offsetLeft + c.clientLeft, oy = c.offsetTop + c.clientTop;
    const x = plot.xFor(point.t), y = plot.yFor(point.value), t = new Date(point.t);
    el.chartTip.querySelector('b').textContent = plot.label(point.value);
    el.chartTip.querySelector('span').textContent = `${pad(t.getHours())}:${pad(t.getMinutes())} WIB`;
    Object.assign(el.chartCursor.style, { left: `${ox + x}px`, top: `${oy + plot.top}px`, height: `${plot.bottom - plot.top}px` });
    Object.assign(el.chartDot.style, { left: `${ox + x}px`, top: `${oy + y}px`, color: plot.color });
    const w = el.chartTip.offsetWidth, h = el.chartTip.offsetHeight;
    el.chartTip.style.left = `${ox + clamp(x - w / 2, 4, c.clientWidth - w - 4)}px`;
    el.chartTip.style.top = `${oy + (y - h - 14 >= 4 ? y - h - 14 : y + 14)}px`;
  }

  function trackChartPointer(e) {
    state.chartPointerX = e.clientX - el.chart.getBoundingClientRect().left - el.chart.clientLeft;
    showChartTip();
  }

  function hideChartTip() {
    state.chartPointerX = null;
    showChartTip();
  }

  function buildLogHead() {
    el.logHead.innerHTML = '<th>Waktu (WIB)</th><th>Suhu rata-rata °C</th><th>Kelembapan rata-rata %RH</th><th>THI</th><th>Status dasar terpilih</th><th>Sprinkler</th>';
  }

  function logBasisStatus(r) {
    const s = state.settings;
    const val = activeMetric(r);
    const label = s.controlBasis === 'thi' ? 'THI' : 'Suhu';
    if (typeof val !== 'number' || !Number.isFinite(val)) return `${label}: TIDAK VALID`;
    return `${label}: ${val >= activeThreshold() ? '≥ THRESHOLD' : '< THRESHOLD'}`;
  }

  function renderHistory() {
    const filter = el.filterSensor.value;
    const s = state.settings;
    let rows = state.history.slice().reverse();
    if (filter === 'panas') rows = rows.filter(r => statusFor(activeMetric(r), activeThreshold(), s.controlBasis).key === 'hot');
    if (filter === 'normal') rows = rows.filter(r => statusFor(activeMetric(r), activeThreshold(), s.controlBasis).key !== 'hot');
    const show = rows.slice(0, 120);
    el.logBody.innerHTML = show.map(r => {
      const st = statusFor(activeMetric(r), activeThreshold(), s.controlBasis);
      const cls = st.key === 'hot' ? 'hot' : st.key === 'ok' ? 'cold' : '';
      return `<tr>
        <td>${fmtDateTime(r.time)}</td>
        <td><strong>${fmt1(r.avgDs)}</strong></td>
        <td>${fmt1(r.avgRh)}</td>
        <td>${fmt1(r.thi)}</td>
        <td class="${cls}">${logBasisStatus(r)}</td>
        <td>${r.sprinkler}</td>
      </tr>`;
    }).join('') || '<tr><td colspan="6" class="empty">Belum ada riwayat sensor.</td></tr>';
    el.logCount.textContent = `${show.length}/${state.history.length} baris`;
  }

  function renderEvents() {
    const items = state.events.slice().sort((a,b)=>b.t-a.t).slice(0, 50);
    el.eventList.innerHTML = items.length ? items.map(it => `<li><div>${escapeHtml(it.msg)}</div><div class="t">${fmtDateTime(it.t)}</div></li>`).join('') : '<li class="hint">Belum ada aktivitas.</li>';
  }
  function escapeHtml(s) { return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }

  let cachedHerdDays = null;
  let cachedHerdView = null;
  function setPill(id, text, kind) {
    const node = el[id] || $(id);
    if (!node) return;
    node.textContent = text;
    node.className = 'status-pill ' + kind;
  }

  function buildSyntheticHerdDays() {
    if (cachedHerdDays) return cachedHerdDays;
    const windowS = 28800;
    const endTs = DEMO_HERD_NOW_MS - 15000;
    const startTs = endTs - windowS * 1000;
    const startLocal = new Date(startTs + 7 * 3600e3).toISOString().slice(0, 19) + '.000+07:00';
    const dayKey = '2026-11-14';
    const specs = [
      ['S01', 'Sapi 1', 25200, 11340, 13860, 'standing', 1000],
      ['S02', 'Sapi 2', 26400, 10560, 15840, 'lying', 1000],
      ['S03', 'Sapi 3', 24000, 12000, 12000, 'standing', 1000],
      ['S04', 'Sapi 4', 11520, 5184, 6336, 'unobserved', 120000],
      ['S05', 'Sapi 5', 27000, 10800, 16200, 'lying', 1000],
      ['S06', 'Sapi 6', 26000, 11180, 14820, 'lying', 1000],
      ['S07', 'Sapi 7', 24600, 11808, 12792, 'standing', 1000],
      ['S08', 'Sapi 8', 25800, 21930, 3870, 'standing', 1000],
      ['S09', 'Sapi 9', 27600, 11040, 16560, 'lying', 1000],
      ['S10', 'Sapi 10', 26800, 11256, 15544, 'lying', 1000]
    ];
    const stalls = {};
    for (const [id, label, observedS, standingS, lyingS, latestPosture, lagMs] of specs) {
      stalls[id] = {
        label,
        observedS,
        standingS,
        lyingS,
        unobservedS: Math.max(0, windowS - observedS),
        latestPosture,
        lastSeenTs: endTs - lagMs
      };
    }
    const baseZones = {
      Zona_Makan: { durationsS: { standing: 8520, lying: 2280, mixed: 1560, partial: 3240, unobserved: 13200, gap: 0 } },
      Zona_Istirahat: { durationsS: { standing: 3840, lying: 11280, mixed: 1320, partial: 2400, unobserved: 9960, gap: 0 } },
      Zona_Minum: { durationsS: { standing: 2880, lying: 1080, mixed: 720, partial: 1440, unobserved: 22680, gap: 0 } }
    };
    const seg = {
      schemaVersion: 1,
      video: 'sintetis.mp4',
      windowStartTs: startTs,
      windowEndTs: endTs,
      startLocal,
      tzOffsetH: 7,
      windowS,
      samples: 960,
      everyS: 30,
      maxGapS: 60,
      ts: endTs + 1000,
      boundary: 'exact',
      person: { presentS: null, framesWithPerson: 4, samplesTotal: 960 },
      countsVersion: 1,
      counts: {
        cow_standing: { mean: 5.2, max: 6 },
        cow_lying: { mean: 3.8, max: 4 },
        person: { mean: 0.3, max: 1 }
      },
      cowSeconds: { standing: 149760, lying: 109440 },
      personSeconds: 8640,
      zones: baseZones,
      stallVersion: 1,
      stalls
    };
    const days = { [dayKey]: { demo_01: seg } };
    const baselineShares = [0.43, 0.45, 0.44, 0.46, 0.42];
    const totalCowS = 259200;
    baselineShares.forEach((share, idx) => {
      const offsetMs = (idx + 1) * 86400 * 1000;
      const bStart = startTs - offsetMs;
      const bEnd = endTs - offsetMs;
      const bDate = new Date(bEnd + 7 * 3600e3).toISOString().slice(0, 10);
      const standing = Math.round(totalCowS * share);
      days[bDate] = {
        [`base_0${idx + 1}`]: {
          schemaVersion: 1,
          video: 'sintetis.mp4',
          windowStartTs: bStart,
          windowEndTs: bEnd,
          startLocal: new Date(bStart + 7 * 3600e3).toISOString().slice(0, 19) + '.000+07:00',
          tzOffsetH: 7,
          windowS,
          samples: 960,
          everyS: 30,
          maxGapS: 60,
          ts: bEnd + 1000,
          boundary: 'exact',
          person: { presentS: null, framesWithPerson: 2, samplesTotal: 960 },
          countsVersion: 1,
          counts: {
            cow_standing: { mean: 4.0, max: 5 },
            cow_lying: { mean: 5.0, max: 6 },
            person: { mean: 0.1, max: 1 }
          },
          cowSeconds: { standing, lying: totalCowS - standing },
          personSeconds: 2880,
          zones: baseZones
        }
      };
    });
    cachedHerdDays = days;
    return days;
  }

  function buildSyntheticHerdView() {
    if (!window.SCSHerd) return null;
    if (!cachedHerdView) cachedHerdView = window.SCSHerd.view(buildSyntheticHerdDays(), DEMO_HERD_NOW_MS);
    return cachedHerdView;
  }

  function renderConditions(r, ph) {
    if (el.condSynthetic) el.condSynthetic.hidden = false;
    if (!window.SCSHerd) return;
    const herdDays = buildSyntheticHerdDays();
    const hv = buildSyntheticHerdView();
    const day = hv.days.find(d => d.day === hv.latest?.day) || null;
    const thiThreshold = state.settings.thresholdThi;
    const stress = window.SCSHerd.evaluateCowStress({
      thi: r.thi,
      thiValid: r.thi != null,
      online: true,
      thiThreshold,
      herdDays,
      now: DEMO_HERD_NOW_MS
    });
    setPill('condLevelPill', stress.pill, stress.tone);
    if (el.condLevelValue) {
      el.condLevelValue.textContent = stress.label;
      el.condLevelValue.classList.toggle('no-data', stress.level === null);
    }
    const fmtThi = v => NUM_ID.format(Math.round(v * 10) / 10);
    if (el.condLevelBounds) {
      el.condLevelBounds.textContent = stress.level !== null
        ? `THI ${fmtThi(stress.thi)} · mendekati threshold ${fmtThi(stress.approachBound)} · threshold ${fmtThi(stress.thiThreshold)}`
        : 'THI belum tersedia (memerlukan minimal 1 DS dan 1 DHT terkini).';
    }
    const c = stress.confirmation, sc = window.SCSHerd.STRESS_CONFIG;
    const pct = v => `${NUM_ID.format(v * 100)}%`;
    if (el.condLevelBehavior) {
      el.condLevelBehavior.textContent = !c.available
        ? `Konfirmasi perilaku belum tersedia (${Math.round(c.currentObservedMin)}/${sc.minCurrentObservedMinutes} menit terkini · ${c.baselineDays}/${sc.minBaselineDays} hari baseline).`
        : c.confirmed
          ? `Berdiri meningkat (${pct(c.currentShare)} vs baseline ${pct(c.baselineShare)}, ${c.baselineDays} hari).`
          : `Postur masih dalam baseline (${pct(c.currentShare)} berdiri vs baseline ${pct(c.baselineShare)}, ${c.baselineDays} hari).`;
    }
    const lw = hv.latestWindow;
    if (!lw || lw.samples === 0 || !lw.countData || lw.ageMs > window.SCSHerd.PERSON_STALE_AFTER_MS || lw.ageMs < -600000) {
      setPill('condLevelPersonPill', lw && (lw.samples === 0 || !lw.countData) ? 'BELUM ADA HITUNGAN' : lw ? 'TIDAK TERBARU' : 'BELUM ADA UMPAN', 'neutral');
      if (el.condLevelPerson) el.condLevelPerson.textContent = 'Info orang belum tersedia atau >3 menit; tidak mengubah level.';
    } else if (lw.countData.personMax > 0) {
      setPill('condLevelPersonPill', 'ADA ORANG DI KANDANG', 'neutral');
      if (el.condLevelPerson) el.condLevelPerson.textContent = `${Math.round(lw.countData.personMax)} maks · ${formatAge(lw.ageMs)} · info konteks saja, tidak mengubah level.`;
    } else {
      setPill('condLevelPersonPill', 'TIDAK ADA DETEKSI', 'neutral');
      if (el.condLevelPerson) el.condLevelPerson.textContent = `${formatAge(lw.ageMs)} · tidak mengubah level.`;
    }
    const basis = state.settings.controlBasis;
    const threshold = activeThreshold();
    const value = activeMetric(r);
    const available = typeof value === 'number' && Number.isFinite(value);
    const parts = [];
    if (typeof r.avgDs === 'number' && Number.isFinite(r.avgDs)) parts.push(`Suhu rata-rata ${r.avgDs.toFixed(1)} °C`);
    if (typeof r.thi === 'number' && Number.isFinite(r.thi)) parts.push(`THI agregat ${r.thi.toFixed(1)}`);
    const reached = available && value >= threshold;
    const near = available && basis === 'temperature' && value >= threshold - 1 && value < threshold;
    if (state.mode === 'manual') setPill('condHeatPill', 'MODE MANUAL', 'neutral');
    else if (!available) setPill('condHeatPill', 'MENUNGGU DATA', 'neutral');
    else if (reached) setPill('condHeatPill', 'THRESHOLD TERCAPAI', 'bahaya');
    else if (near) setPill('condHeatPill', 'MENDEKATI THRESHOLD', 'waspada');
    else setPill('condHeatPill', 'DI BAWAH THRESHOLD', 'normal');
    const basisLabel = basis === 'thi' ? 'THI' : 'Suhu';
    const basisUnit = basis === 'thi' ? ' THI' : ' °C';
    const limit = state.mode === 'manual'
      ? ' Mode manual: threshold tidak dipakai.'
      : ` Threshold terapan ${basisLabel}: ${threshold.toFixed(1)}${basisUnit}.`;
    el.condHeatDetail.textContent = parts.join(' · ') + '.' + limit;
    setPill('condSprayPill', ph.text, isSprinklerOn() ? 'normal' : 'neutral');
    el.condSprayDetail.textContent = `${el.cyclePhase.textContent} ${el.cycleQuota.textContent}`;
    const names = day ? Object.keys(day.zones) : [];
    const coverage = names.map(n => day.zones[n].coveragePct);
    const age = hv.latest ? `terakhir diproses ${formatShortStamp(hv.latest.windowEndTs)} (${formatAge(hv.latest.ageMs)})` : '';
    setPill('condPosturePill', 'TERAMATI', 'neutral');
    el.condPostureDetail.textContent = names.length
      ? `${names.length} zona, cakupan pengamatan ${NUM_ID.format(Math.min(...coverage))}–${NUM_ID.format(Math.max(...coverage))}% dari ${formatDuration(day.windowS)} video yang diproses pada ${day.day}; ${age}.`
      : `Tidak ada zona valid pada ${hv.latest.day}; ${age}.`;
    const known = day && day.personFrames !== null && day.samples;
    setPill('condPersonPill', !known ? 'TIDAK DIKETAHUI' : day.personFrames > 0 ? 'ORANG TERDETEKSI' : 'TIDAK ADA DETEKSI', 'neutral');
    el.condPersonDetail.textContent = known
      ? `${day.personFrames} dari ${day.samples} sampel memuat orang pada ${day.day}. ${day.personFrames > 0 ? 'Aktivitas orang dapat memengaruhi postur yang terbaca.' : 'Hasil nol bukan bukti tidak ada orang.'}`
      : 'Jumlah sampel dengan orang tidak tersedia pada umpan ini.';
  }

  function renderCowStallDetail(cow, summary) {
    const detail = el.cowStallDetail;
    if (!detail) return;
    if (!cow) { detail.hidden = true; detail.replaceChildren(); return; }
    const postureText = cow.posture === 'standing' ? 'Berdiri'
      : cow.posture === 'lying' ? 'Berbaring'
      : cow.posture === 'stale' ? 'Data lama'
      : cow.posture === 'no_feed' ? 'Belum ada umpan'
      : 'Kurang terlihat';
    const sourceText = summary.postureSource === 'live' ? 'Kamera live'
      : summary.postureSource === 'history' ? `Rekaman ${summary.day}`
      : summary.postureSource === 'herd' ? 'Jendela pengamatan terbaru'
      : summary.postureSource === 'stale' ? 'Data pengamatan lama'
      : 'Belum ada umpan';
    detail.hidden = false;
    detail.replaceChildren();
    const head = document.createElement('div');
    head.className = 'cow-stall-detail-head';
    const titleWrap = document.createElement('div');
    titleWrap.className = 'cow-stall-detail-title';
    const h3 = document.createElement('h3');
    h3.textContent = `Rincian ${cow.displayName} (${cow.stallLabel} · ${cow.id})`;
    const pill = document.createElement('span');
    pill.className = 'status-pill ' + (cow.tone === 'ringan' ? 'waspada' : cow.tone);
    pill.textContent = cow.score !== null ? `${cow.score}% · ${cow.category.toUpperCase()}` : cow.category.toUpperCase();
    titleWrap.append(h3, pill);
    const actions = document.createElement('div');
    actions.className = 'cow-stall-detail-actions';
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'icon-button';
    closeBtn.setAttribute('aria-label', `Tutup rincian ${cow.displayName}`);
    closeBtn.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#i-close"/></svg>';
    closeBtn.addEventListener('click', () => {
      const returnId = cow.id;
      state.selectedStallId = null;
      renderCowStalls();
      document.querySelector(`.cow-stall-card[data-stall-id="${returnId}"]`)?.focus();
    });
    actions.append(closeBtn);
    head.append(titleWrap, actions);

    const grid = document.createElement('div');
    grid.className = 'cow-stall-detail-grid';
    const addItem = (label, value) => {
      const row = document.createElement('div');
      row.className = 'cow-stall-detail-item';
      const s = document.createElement('span');
      s.textContent = label;
      const b = document.createElement('b');
      b.textContent = value;
      row.append(s, b);
      grid.append(row);
    };
    addItem('Skor indikasi stres', cow.score !== null ? `${cow.score}% (${cow.category})` : cow.category);
    addItem('Postur (bobot 30%)', cow.posturePts !== null ? `${postureText} · ${cow.posturePts}/30 poin` : postureText);
    addItem('Suhu lokal', cow.tempC !== null ? `${NUM_ID.format(cow.tempC)} °C` : '—');
    addItem('Kelembapan lokal', cow.rhPct !== null ? `${NUM_ID.format(cow.rhPct)}%` : '—');
    addItem('Iklim lokal (bobot 70%)', cow.thi !== null ? `THI ${NUM_ID.format(cow.thi)} · ${cow.climatePts}/70 poin` : (cow.climateMode === 'temp_only' ? `Estimasi suhu tanpa RH · ${cow.climatePts}/70 poin` : '—'));
    addItem('Sumber postur', sourceText);
    addItem('Durasi hari ini (berdiri / berbaring)', `${NUM_ID.format(cow.standingHours)} jam / ${NUM_ID.format(cow.lyingHours)} jam`);
    addItem('Cakupan & terakhir terlihat', `${NUM_ID.format(cow.observedPct)}% · ${cow.lastSeenTs > 0 ? fmtStampWib(cow.lastSeenTs) : 'Belum terlihat'}`);
    detail.append(head, grid);

    if (cow.flagged) {
      const flagBanner = document.createElement('div');
      flagBanner.className = 'cow-stall-flag-banner';
      const tag = document.createElement('span');
      tag.className = 'cow-stall-flag-tag';
      tag.textContent = 'BERBARING RENDAH';
      const text = document.createElement('span');
      text.textContent = `Indikator sementara: proporsi berbaring ${cow.displayName} lebih rendah daripada median kandang.`;
      flagBanner.append(tag, text);
      detail.append(flagBanner);
    }
    if (summary.personPresent) {
      const personNote = document.createElement('p');
      personNote.className = 'cow-stall-detail-note';
      personNote.textContent = 'Catatan kehadiran orang: terdeteksi orang di kandang pada jendela ini sehingga postur berdiri dapat dipengaruhi aktivitas petugas.';
      detail.append(personNote);
    }
    const mapNote = document.createElement('p');
    mapNote.className = 'cow-stall-detail-note';
    mapNote.textContent = 'Pemetaan sensor mengikuti posisi kanan-ke-kiri kamera (ESP kiri di sisi kanan kamera, ESP kanan di sisi kiri kamera). Ini indikator risiko stres panas, bukan diagnosis kesehatan.';
    detail.append(mapNote);
  }

  function renderCowStalls() {
    const grid = el.cowStallGrid, empty = el.cowStallEmpty, badges = el.cowStallBadges, note = el.cowStallPersonNote;
    if (!grid || !empty || !window.SCSHerd) return;
    grid.replaceChildren();
    const r = readings();
    const herdView = buildSyntheticHerdView();
    const summary = window.SCSHerd.computeCowStalls({
      roster: COW_ROSTER,
      herdView,
      dayKey: '2026-11-14',
      liveStatus: null,
      telemetry: { online: true, s: r.ds, h: r.dht, ts: DEMO_HERD_NOW_MS },
      sensorLogs: [],
      nowMs: DEMO_HERD_NOW_MS
    });
    if (note) {
      note.hidden = !summary.personPresent;
      note.textContent = summary.personPresent ? 'Terdeteksi orang di kandang pada jendela ini — postur berdiri dapat dipengaruhi kehadiran petugas, bukan semata-mata beban panas.' : '';
    }
    const setStallBadges = (items) => {
      if (!badges) return;
      badges.replaceChildren();
      items.forEach(([text, kind], idx) => {
        const span = document.createElement('span');
        if (idx === 0) span.id = 'cowStallPill';
        span.className = 'status-pill ' + kind;
        span.textContent = text;
        badges.append(span);
      });
    };
    const beratCount = summary.cows.filter(c => c.category === 'Indikasi Berat').length;
    if (!summary.hasStallData) {
      setStallBadges([['MENUNGGU DATA PETAK', 'neutral']]);
      empty.textContent = 'Menunggu data petak dari PC kandang.';
      empty.hidden = false;
      renderCowStallDetail(null, summary);
      return;
    }
    if (summary.isStale) {
      setStallBadges([['DATA LAMA', 'neutral']]);
    } else if (summary.sensorStatus === 'waiting') {
      setStallBadges([['MENUNGGU SENSOR', 'neutral']]);
    } else if (summary.sensorStatus === 'no_sensor_data') {
      setStallBadges([['TANPA DATA SENSOR', 'neutral']]);
    } else if (beratCount > 0 || summary.flaggedCount > 0) {
      const items = [];
      if (beratCount > 0) items.push([`${beratCount} INDIKASI BERAT`, 'bahaya']);
      if (summary.flaggedCount > 0) items.push([`${summary.flaggedCount} BERBARING RENDAH`, 'waspada']);
      setStallBadges(items);
    } else if (summary.postureSource === 'live') {
      setStallBadges([['KAMERA LIVE', 'normal']]);
    } else {
      setStallBadges([[`${summary.cows.length} SAPI`, 'normal']]);
    }
    empty.hidden = true;
    const postureLabel = p => p === 'standing' ? 'Berdiri' : p === 'lying' ? 'Berbaring' : p === 'stale' ? 'Data lama' : p === 'no_feed' ? 'Belum Ada Umpan' : 'Kurang Terlihat';
    let selectedCow = null;
    for (const cow of summary.cows) {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'cow-stall-card';
      card.dataset.stallId = cow.id;
      card.dataset.tone = cow.tone;
      const isSelected = state.selectedStallId === cow.id;
      card.setAttribute('aria-pressed', String(isSelected));
      card.setAttribute('aria-controls', 'cowStallDetail');
      if (cow.flagged) card.dataset.flagged = 'true';
      card.setAttribute('aria-label', `${cow.displayName} (${cow.stallLabel}, ${cow.id}), ${cow.score !== null ? cow.score + '%, ' : ''}${cow.category}, ${postureLabel(cow.posture)}${cow.flagged ? ', berbaring rendah' : ''}`);
      if (isSelected) selectedCow = cow;

      const name = document.createElement('span');
      name.className = 'cow-stall-name';
      name.textContent = cow.displayName;
      const sub = document.createElement('span');
      sub.className = 'cow-stall-sub';
      sub.textContent = `${cow.stallLabel} · ${cow.id}`;
      const box = document.createElement('span');
      box.className = 'cow-stall-box';
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('class', 'cow-stall-svg');
      svg.setAttribute('aria-hidden', 'true');
      const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
      use.setAttribute('href', '#i-cow-topdown');
      svg.append(use);
      box.append(svg);

      const score = document.createElement('span');
      score.className = 'cow-stall-score';
      score.textContent = cow.score !== null ? `${cow.score}%` : '—';
      const cat = document.createElement('span');
      cat.className = 'cow-stall-cat';
      cat.textContent = cow.category;
      card.append(name, sub, box, score, cat);
      if (cow.posture === 'standing' || cow.posture === 'lying') {
        const pos = document.createElement('span');
        pos.className = 'cow-stall-posture';
        pos.textContent = postureLabel(cow.posture);
        card.append(pos);
      }
      card.addEventListener('click', () => {
        state.selectedStallId = state.selectedStallId === cow.id ? null : cow.id;
        renderCowStalls();
      });
      grid.append(card);
    }
    renderCowStallDetail(selectedCow, summary);
  }

  function renderHerd() {
    renderCowStalls();
    el.herdPill.textContent = 'DATA SINTETIS';
    el.herdPill.className = 'status-pill neutral';
    el.herdMessage.textContent = 'Durasi zona di bawah adalah data sintetis untuk demo portofolio. Klip kamera di atas adalah rekaman asli.';
    el.herdMeta.innerHTML = `<span>Rentang pengamatan: <b>08:00–16:00 WIB</b></span><span>Cakupan: <b>66%</b></span><span>Sampel: <b>960</b></span>`;
    el.herdDay.innerHTML = `<option value="2026-11-14">2026-11-14</option>`;
    const zones = [
      { name: 'Zona Makan', standing: 142, lying: 38, mixed: 26, partial: 54, unobserved: 220 },
      { name: 'Zona Istirahat', standing: 64, lying: 188, mixed: 22, partial: 40, unobserved: 166 },
      { name: 'Zona Minum', standing: 48, lying: 18, mixed: 12, partial: 24, unobserved: 378 },
    ];
    el.herdZones.innerHTML = zones.map(z => {
      const total = z.standing+z.lying+z.mixed+z.partial+z.unobserved;
      const cov = Math.round(((total - z.unobserved) / total) * 100);
      return `<article class="card zone-card"><h3>${z.name}</h3>
        <div class="coverage"><div class="coverage-bar"><i style="width:${cov}%"></i></div><p><b>${cov}%</b> teramati</p></div>
        <dl class="duration-list"><dt>Berdiri</dt><dd>${z.standing} mnt</dd><dt>Berbaring</dt><dd>${z.lying} mnt</dd><dt>Campuran</dt><dd>${z.mixed} mnt</dd><dt>Sebagian teramati</dt><dd>${z.partial} mnt</dd><dt>Tidak teramati</dt><dd>${z.unobserved} mnt</dd></dl>
        <p class="zone-reasons">Data sintetis. Bukan durasi postur satu sapi.</p>
      </article>`;
    }).join('');
  }

  function renderAdmin() {
    el.userCount.textContent = `${state.accounts.length} akun`;
    el.userList.innerHTML = state.accounts.map(a => {
      const initials = a.initials || (a.name || a.email).slice(0,2).toUpperCase();
      const display = a.name || a.email;
      const isAdmin = a.role === 'ADMIN';
      const stateCls = a.active ? 'is-active' : '';
      const stateTxt = a.active ? 'Aktif' : 'Nonaktif';
      const actions = isAdmin ? `<span class="admin-owner-note">Dikelola melalui Firebase Console.</span>` : `<div class="user-management"><p class="user-management-note">Akses simulasi lokal.</p><div class="user-actions"><label class="access-toggle"><input type="checkbox" ${a.active ? 'checked' : ''} data-toggle-account="${a.id}" /> ${a.active ? 'Aktif' : 'Nonaktif'}</label><div class="user-action-buttons"><button class="btn small red" type="button" data-delete-account="${a.id}">Hapus</button></div></div></div>`;
      return `<div class="user-row ${isAdmin ? 'user-row-admin' : ''}">
        <div class="user-heading"><span class="user-avatar" aria-hidden="true">${escapeHtml(initials)}</span><div class="user-identity"><div class="user-name"><b>${escapeHtml(display)}</b><span class="user-role">${a.role}</span></div><span class="user-email">${escapeHtml(a.email)}</span></div><span class="user-state ${stateCls}">${stateTxt}</span></div>
        ${actions}
      </div>`;
    }).join('');
  }

  function syncSettingsUI() {
    const s = state.settings;
    el.basisTemperature.checked = s.controlBasis === 'temperature';
    el.basisThi.checked = s.controlBasis === 'thi';
    el.srcThreshold.checked = s.autoSrc === 'threshold';
    el.srcSchedule.checked = s.autoSrc === 'schedule';
    const basis = s.controlBasis;
    const thresh = basis === 'thi' ? s.thresholdThi : s.thresholdTemp;
    el.thresholdInputLabel.textContent = basis === 'thi' ? 'Threshold semprot THI' : 'Threshold semprot suhu (°C)';
    el.inThreshold.value = thresh;
    el.rangeThreshold.value = thresh;
    el.inThreshold.min = basis === 'thi' ? 60 : 20;
    el.inThreshold.max = basis === 'thi' ? 95 : 40;
    el.rangeThreshold.min = basis === 'thi' ? 60 : 20;
    el.rangeThreshold.max = basis === 'thi' ? 95 : 40;
    el.inMaxDur.value = s.maxDurMin;
    el.inCooldown.value = s.cooldownMin;
    el.inMaxCycles.value = s.maxCycles;
    el.scheduleTitle.textContent = `Jendela jadwal ${basis === 'thi' ? 'THI' : 'Suhu'} (maks 6×)`;
    el.schedGroup.style.display = s.autoSrc === 'schedule' ? '' : 'none';
    el.controlBasisHint.textContent = 'Hanya profil terpilih yang mengendalikan relay. Suhu dan THI tersimpan terpisah.';
  }

  function syncControlLock() {
    const open = !!state.autoSetup;
    const locked = state.mode !== 'auto' && !open;
    document.querySelectorAll('.control-card input, .control-card button:not(#btnAutoSetupCancel)').forEach(n => { n.disabled = locked; });
    el.btnAutoSetupCancel.hidden = !open;
    el.btnSaveCfg.textContent = locked ? 'Pengaturan terkunci' : open ? 'Terapkan dan aktifkan otomatis' : 'Simpan pengaturan';
    el.controlHint.textContent = open ? 'Atur threshold dan jadwal dulu. Mode otomatis aktif setelah pengaturan diterapkan.' : locked ? 'Mode manual aktif. Memilih Otomatis membuka pengaturan ini untuk diatur dan diterapkan lebih dulu.' : 'Perubahan berlaku setelah disimpan.';
  }

  function openAutoSetup() {
    state.autoSetup = { settings: { ...state.settings }, returnFocus: document.activeElement };
    syncSettingsUI();
    el.settingsStatus.textContent = '';
    el.autoSetupBox.append(document.querySelector('.control-card'));
    el.autoSetupOverlay.hidden = false;
    syncControlLock();
    el.autoSetupBox.querySelector('input:checked')?.focus();
  }

  function closeAutoSetup(applied = false) {
    const setup = state.autoSetup;
    if (!setup) return;
    state.autoSetup = null;
    if (!applied) { state.settings = setup.settings; el.settingsStatus.textContent = ''; }
    el.autoSetupOverlay.hidden = true;
    document.querySelector('.settings-section').append(document.querySelector('.control-card'));
    syncSettingsUI();
    syncControlLock();
    if (setup.returnFocus?.isConnected) setup.returnFocus.focus();
  }

  function addEvent(msg) {
    state.events.push({ t: new Date(state.now.getTime()), msg });
    if (state.events.length > 50) state.events = state.events.slice(-50);
  }

  function addHistoryReading() {
    const r = readings();
    state.history.push({
      time: new Date(state.now.getTime()),
      avgDs: r.avgDs, avgRh: r.avgRh, thi: r.thi,
      sprinkler: isSprinklerOn() ? 'ON' : 'OFF',
    });
    if (state.history.length > 2880) state.history = state.history.slice(-2880);
  }

  function startSpray(reason) {
    const s = state.settings;
    state.cycle.phase = 'spraying';
    state.cycle.remainSec = Math.max(1, Math.round(s.maxDurMin * 60));
    state.cycle.cooldownRemainSec = 0;
    if (reason === 'auto') {
      state.cycle.today += 1;
      addEvent(`Sprinkler menyala otomatis: ${s.controlBasis === 'thi' ? 'THI' : 'suhu'} mencapai threshold`);
    } else {
      addEvent('Sprinkler dinyalakan manual');
    }
  }

  function stopSpray(reason) {
    const s = state.settings;
    if (state.cycle.phase === 'spraying') {
      state.cycle.phase = 'cooldown';
      state.cycle.cooldownRemainSec = Math.max(0, Math.round(s.cooldownMin * 60));
      state.cycle.remainSec = 0;
      if (reason === 'duration') addEvent('Sprinkler berhenti: durasi maksimum tercapai');
      else if (reason === 'manual') addEvent('Sprinkler berhenti: dimatikan manual saat siklus aktif');
      else addEvent('Sprinkler berhenti');
    }
  }

  function maybeAutoStart() {
    const s = state.settings;
    if (state.mode !== 'auto') return;
    if (state.cycle.phase === 'spraying' || state.cycle.phase === 'cooldown') return;
    if (state.cycle.today >= s.maxCycles) return;
    const r = readings();
    const val = activeMetric(r);
    if (val == null) return;
    if (val >= activeThreshold()) startSpray('auto');
  }

  function tick() {
    state.now = new Date(state.now.getTime() + 1000);
    const drift = Math.sin(state.now.getSeconds() / 11) * 0.05;
    state.ds = state.ds.map((v,i) => +clamp(v + drift * (i % 2 ? 1 : -0.5), 27.5, 33.5).toFixed(1));
    state.dht = state.dht.map((v,i) => +clamp(v + drift * 0.3 * (i % 2 ? -1 : 1), 55, 75).toFixed(1));

    if (state.cycle.phase === 'spraying') {
      state.cycle.remainSec -= 1;
      if (state.cycle.remainSec <= 0) stopSpray('duration');
    } else if (state.cycle.phase === 'cooldown') {
      state.cycle.cooldownRemainSec -= 1;
      if (state.cycle.cooldownRemainSec <= 0) {
        state.cycle.phase = 'idle';
        state.cycle.cooldownRemainSec = 0;
        addEvent('Cooldown selesai: siklus otomatis siap dievaluasi');
      }
    }
    maybeAutoStart();
    if (state.now.getSeconds() % 30 === 0) addHistoryReading();

    renderOverview();
    if (state.view === 'log') renderHistory();
    if (state.view === 'event') renderEvents();
    if (state.view === 'dash') drawChart();
  }

  function wire() {
    el.themeBtn.addEventListener('click', e => switchTheme(e.currentTarget));
    el.menuBtn.addEventListener('click', () => el.sidebar.classList.contains('open') ? closeSidebar() : openSidebar());
    el.sideClose.addEventListener('click', closeSidebar);
    el.sideOverlay.addEventListener('click', closeSidebar);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (state.selectedStallId && state.view === 'herd') {
          const returnId = state.selectedStallId;
          state.selectedStallId = null;
          renderCowStalls();
          document.querySelector(`.cow-stall-card[data-stall-id="${returnId}"]`)?.focus();
          return;
        }
        if (state.autoSetup) { closeAutoSetup(); return; }
        closeSidebar();
      }
      if (e.key === 'Tab' && state.autoSetup) {
        const focusable = [...el.autoSetupBox.querySelectorAll('button:not(:disabled), input:not(:disabled)')].filter(n => n.getClientRects().length);
        const first = focusable[0], last = focusable.at(-1);
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });

    $$('.side-link[data-page]').forEach(btn => btn.addEventListener('click', () => switchView(btn.dataset.page)));
    $$('[data-goto]').forEach(btn => btn.addEventListener('click', () => switchView(btn.dataset.goto)));

    el.btnAuto.addEventListener('click', () => { if (state.mode !== 'auto') openAutoSetup(); });
    el.btnAutoSetupCancel.addEventListener('click', () => closeAutoSetup());
    el.autoSetupOverlay.addEventListener('pointerdown', e => { if (e.target === el.autoSetupOverlay) closeAutoSetup(); });
    el.btnManual.addEventListener('click', () => { state.mode = 'manual'; addEvent('Mode operasi diubah ke Manual'); renderOverview(); drawChart(); });
    el.btnSprayOn.addEventListener('click', () => { if (state.mode !== 'manual') return; state.manualOn = true; addEvent('Sprinkler dinyalakan manual'); renderOverview(); if (state.view === 'event') renderEvents(); });
    el.btnSprayOff.addEventListener('click', () => { if (state.mode !== 'manual') return; const wasOn = state.manualOn; state.manualOn = false; if (wasOn) addEvent('Sprinkler dimatikan manual'); renderOverview(); if (state.view === 'event') renderEvents(); });

    el.basisTemperature.addEventListener('change', () => { if (el.basisTemperature.checked) { state.settings.controlBasis = 'temperature'; syncSettingsUI(); } });
    el.basisThi.addEventListener('change', () => { if (el.basisThi.checked) { state.settings.controlBasis = 'thi'; syncSettingsUI(); } });
    el.srcThreshold.addEventListener('change', () => { if (el.srcThreshold.checked) { state.settings.autoSrc = 'threshold'; syncSettingsUI(); } });
    el.srcSchedule.addEventListener('change', () => { if (el.srcSchedule.checked) { state.settings.autoSrc = 'schedule'; syncSettingsUI(); } });
    el.rangeThreshold.addEventListener('input', e => el.inThreshold.value = e.target.value);
    el.inThreshold.addEventListener('input', e => el.rangeThreshold.value = e.target.value);
    el.btnSaveCfg.addEventListener('click', () => {
      const basis = el.basisThi.checked ? 'thi' : 'temperature';
      const thresh = Number(el.inThreshold.value);
      state.settings.controlBasis = basis;
      state.settings.autoSrc = el.srcSchedule.checked ? 'schedule' : 'threshold';
      if (basis === 'thi') state.settings.thresholdThi = thresh; else state.settings.thresholdTemp = thresh;
      state.settings.maxDurMin = clamp(Number(el.inMaxDur.value) || 10, 0.016666666666666666, 180);
      state.settings.cooldownMin = clamp(Number(el.inCooldown.value) || 120, 0, 1440);
      state.settings.maxCycles = clamp(Math.round(Number(el.inMaxCycles.value) || 3), 1, 100);
      const activating = !!state.autoSetup;
      el.settingsStatus.textContent = 'Pengaturan disimpan (simulasi lokal).';
      addEvent(`Pengaturan disimpan: basis ${basis === 'thi' ? 'THI' : 'Suhu DS'}, threshold ${fmt1(thresh)} ${basis === 'thi' ? 'THI' : '°C'}, durasi ${state.settings.maxDurMin} mnt, cooldown ${state.settings.cooldownMin} mnt, maks ${state.settings.maxCycles}/hari`);
      if (activating) {
        state.mode = 'auto';
        addEvent('Mode operasi diubah ke Otomatis');
        el.settingsStatus.textContent = 'Pengaturan diterapkan dan mode otomatis aktif (simulasi lokal).';
        closeAutoSetup(true);
      }
      renderOverview(); drawChart();
      if (state.view === 'event') renderEvents();
    });

    el.chartMetric.addEventListener('change', drawChart);
    el.chartHours.addEventListener('input', () => {
      const h = Number(el.chartHours.value);
      if (!Number.isInteger(h) || h < 1 || h > 24) return;
      state.chartHours = h; syncChartRange(); drawChart();
    });
    el.chartHours.addEventListener('change', () => {
      const h = Number(el.chartHours.value);
      setChartHours(Number.isFinite(h) && el.chartHours.value !== '' ? h : state.chartHours);
    });
    el.btnChartHoursUp.addEventListener('click', () => setChartHours(state.chartHours + 1));
    el.btnChartHoursDown.addEventListener('click', () => setChartHours(state.chartHours - 1));
    el.btnClearChart.addEventListener('click', () => { state.chartCleared = true; drawChart(); });
    el.chart.addEventListener('pointermove', trackChartPointer);
    el.chart.addEventListener('pointerdown', trackChartPointer);
    el.chart.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') hideChartTip(); });
    document.addEventListener('pointerdown', e => { if (e.target !== el.chart) hideChartTip(); });
    el.filterSensor.addEventListener('change', renderHistory);
    el.btnExport.addEventListener('click', () => {
      let csv = 'waktu_wib,suhu_rata_rata_c,kelembapan_rata_rata_rh,thi,status_dasar_terpilih,sprinkler\n';
      state.history.forEach(r => {
        const vals = [r.avgDs, r.avgRh, r.thi].map(v => typeof v === 'number' && Number.isFinite(v) ? v.toFixed(1) : '').join(',');
        csv += `"${fmtDateTime(r.time)}",${vals},"${logBasisStatus(r)}",${r.sprinkler}\n`;
      });
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'costmosys-riwayat-sensor.csv';
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      addEvent('Export CSV riwayat sensor (simulasi lokal)'); renderEvents();
    });
    el.btnClearLog.addEventListener('click', () => { state.history = []; renderHistory(); addEvent('Riwayat sensor dihapus lokal (simulasi browser)'); renderEvents(); drawChart(); });
    el.btnLogNow.addEventListener('click', () => { addHistoryReading(); renderHistory(); drawChart(); });
    el.btnClearEvents.addEventListener('click', () => { state.events = []; renderEvents(); });

    el.createUserForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = el.newUserName.value.trim();
      const email = el.newUserEmail.value.trim();
      const pass = el.newUserPassword.value;
      el.adminStatus.hidden = false;
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { el.adminStatus.textContent = 'Email tidak valid.'; return; }
      if (pass.length < 8) { el.adminStatus.textContent = 'Password awal minimal 8 karakter.'; return; }
      if (state.accounts.some(a => a.email.toLowerCase() === email.toLowerCase())) { el.adminStatus.textContent = 'Email sudah ada di daftar simulasi.'; return; }
      const initials = (name || email).split(/[\s@._-]+/).filter(Boolean).slice(0,2).map(s=>s[0].toUpperCase()).join('') || 'US';
      const role = (document.querySelector('input[name="newAccountRole"]:checked')?.value || 'user').toUpperCase();
      state.accounts.push({ id: 'u' + Date.now(), initials, name, email, role, active: true });
      el.adminStatus.textContent = 'Akun simulasi ditambahkan (lokal, tidak dikirim ke server).';
      el.createUserForm.reset();
      renderAdmin();
    });
    el.userList.addEventListener('click', (e) => {
      const toggle = e.target.closest('[data-toggle-account]');
      if (toggle) { const a = state.accounts.find(x => x.id === toggle.dataset.toggleAccount); if (a && a.role !== 'ADMIN') { a.active = !a.active; addEvent(`Akun ${a.email} ${a.active ? 'diaktifkan' : 'dinonaktifkan'} (simulasi)`); renderAdmin(); if (state.view === 'event') renderEvents(); } return; }
      const del = e.target.closest('[data-delete-account]');
      if (del) { const idx = state.accounts.findIndex(x => x.id === del.dataset.deleteAccount); if (idx >= 0 && state.accounts[idx].role !== 'ADMIN') { const [a] = state.accounts.splice(idx,1); addEvent(`Akses akun ${a.email} dihapus (simulasi)`); renderAdmin(); if (state.view === 'event') renderEvents(); } }
    });

    window.addEventListener('resize', () => { if (state.view === 'dash') drawChart(); });
  }

  function renderAll() {
    renderOverview();
    if (state.view === 'log') renderHistory();
    if (state.view === 'event') renderEvents();
    if (state.view === 'herd') renderHerd();
    if (state.view === 'admin') renderAdmin();
    if (state.view === 'dash') drawChart();
  }

  function init() {
    cache();
    setTheme(state.theme);
    buildLogHead();
    seedHistory();
    seedEvents();
    syncChartRange();
    wire();
    switchView('dash');
    renderAll();
    syncSettingsUI();
    setInterval(tick, 1000);

    window.__COSTMOSYS_DEMO__ = {
      version: 2,
      getState: () => JSON.parse(JSON.stringify({
        view: state.view, theme: state.theme, mode: state.mode, manualOn: state.manualOn,
        cycle: state.cycle, settings: state.settings,
        historyCount: state.history.length, activityCount: state.events.length,
        accounts: state.accounts.length,
        sprinklerOn: isSprinklerOn(),
      })),
      switchView,
      setMode: (m) => { state.mode = m; renderAll(); },
      manualOn: () => { state.mode = 'manual'; state.manualOn = true; addEvent('Sprinkler dinyalakan manual'); renderAll(); },
      manualOff: () => { state.mode = 'manual'; state.manualOn = false; addEvent('Sprinkler dimatikan manual'); renderAll(); },
      saveSettings: (patch) => { Object.assign(state.settings, patch || {}); syncSettingsUI(); renderAll(); },
      addReading: () => { addHistoryReading(); renderAll(); },
      clearHistory: () => { state.history = []; renderAll(); },
      clearActivity: () => { state.events = []; renderAll(); },
      tick: (n = 1) => { for (let i = 0; i < n; i++) tick(); },
    };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
