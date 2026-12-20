(function () {
  'use strict';

  const DATA = window.CPA_DATA;
  const COURSE = window.CPA_COURSE;
  const MAPS = window.CPA_MAPS || { lessons: {}, subjects: {} };
  const METHODS = window.CPA_METHODS || {};
  const EXAM_DATA = window.CPA_EXAM_DATA || { extra: [], exams: [], note: '' };
  const EXPLANATIONS = window.CPA_EXPLANATIONS || {};
  const VIDEOS = window.CPA_VIDEOS || {};
  const YEARS = window.CPA_YEARS || {};
  const EXAMS = EXAM_DATA.exams || [];
  const QUESTION_BANK = {};
  COURSE.forEach(function (l) {
    l.quiz.forEach(function (q, i) {
      QUESTION_BANK[l.id + '-Q' + (i + 1)] = {
        id: l.id + '-Q' + (i + 1), lessonId: l.id, type: 'single', points: 5,
        q: q.q, options: q.options, answer: q.answer, explain: q.explain,
        source: '随堂测 · 真题风格'
      };
    });
  });
  (EXAM_DATA.extra || []).forEach(function (q) { QUESTION_BANK[q.id] = q; });
  const STORAGE_KEY = 'cpa-study-v1';
  const APP_VERSION = '1.0.0';
  const EXAM_DATE = DATA.meta.examStart;
  const PLAN_START = DATA.meta.planStart;

  const view = document.getElementById('view');
  const tabbar = document.getElementById('tabbar');
  const sheetRoot = document.getElementById('sheet-root');
  const statusTime = document.getElementById('status-time');

  const PRE_TASKS = [
    { key: 'pre-1', id: '—', task: '读完《备考计划》前 4 页，了解 2027—2030 路线', hours: 0.5, output: '知道今年先考会计+税法' },
    { key: 'pre-2', id: '—', task: '整理 2026 网课/讲义目录，记下讲次编号', hours: 0.5, output: '材料清单' },
    { key: 'pre-3', id: 'K-ACC-01', task: '开始第 1 课《会计是什么》，完成随堂测', hours: 0.5, output: '完成随堂测' }
  ];

  function defaultState() {
    return {
      version: 1,
      theme: 'auto',
      fontScale: 'normal',
      lessonProgress: {},
      lastLesson: null,
      wrong: [],
      planChecks: {},
      studyLog: {},
      examResults: {}
    };
  }

  function loadState() {
    const base = defaultState();
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return base;
      const parsed = JSON.parse(raw);
      return Object.assign(base, parsed, {
        lessonProgress: parsed.lessonProgress || {},
        wrong: Array.isArray(parsed.wrong) ? parsed.wrong : [],
        planChecks: parsed.planChecks || {},
        studyLog: parsed.studyLog || {},
        examResults: parsed.examResults || {}
      });
    } catch (e) {
      return base;
    }
  }

  let state = loadState();
  const ui = {
    segment: 'course',
    subject: 'K-ACC',
    search: '',
    quiz: {},
    redo: null,
    sheet: null,
    wrongTab: 'pending',
    openWeek: undefined,
    mapMode: 'lessons',
    planYear: null,
    exam: null,
    examTimer: null
  };
  let lastRouteKey = '';

  function save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
  }

  function pad(n) { return String(n).padStart(2, '0'); }
  function iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function todayISO() { return iso(new Date()); }
  function parseDate(s) { const p = s.split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]); }
  function diffDays(from, to) { return Math.round((parseDate(to) - parseDate(from)) / 86400000); }
  function mmdd(s) { return s.slice(5).replace('-', '-'); }
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function h(s) { return esc(s); }

  const ICONS = {
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 1 6.5 18H20v3H6.5A2.5 2.5 0 0 1 4 20.5z"/><path d="M8 7h8M8 11h6"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 10h18"/><path d="M8 14h2M14 14h2M8 17h2"/>',
    flag: '<path d="M5 21V4"/><path d="M5 4h12l-2 4 2 4H5"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    chevronRight: '<path d="M9 5l7 7-7 7"/>',
    chevronLeft: '<path d="M15 5l-7 7 7 7"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    play: '<path d="M8 5.5v13l11-6.5z"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
    download: '<path d="M12 3v12"/><path d="M7 11l5 5 5-5"/><path d="M4 20h16"/>',
    upload: '<path d="M12 16V4"/><path d="M7 8l5-5 5 5"/><path d="M4 20h16"/>',
    trash: '<path d="M4 7h16"/><path d="M9 7V4h6v3"/><path d="M6 7l1 13h10l1-13"/><path d="M10 11v6M14 11v6"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><circle cx="12" cy="7.5" r=".8" fill="currentColor" stroke="none"/>',
    share: '<path d="M12 15V3"/><path d="M8 7l4-4 4 4"/><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/>',
    moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    rotate: '<path d="M4 12a8 8 0 0 1 14-5"/><path d="M20 12a8 8 0 0 1-14 5"/><path d="M18 3v4h-4M6 21v-4h4"/>',
    sparkles: '<path d="M12 3l1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
    arrowRight: '<path d="M5 12h14"/><path d="M14 7l5 5-5 5"/>'
  };

  function icon(name, size) {
    const s = size || 22;
    return '<svg class="ico" width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[name] || '') + '</svg>';
  }

  function getRoute() {
    const raw = (location.hash || '#/today').replace(/^#\/?/, '');
    const parts = raw.split('/');
    return { name: parts[0] || 'today', param: parts.slice(1).join('/') };
  }

  function navigate(hash) {
    if (location.hash === hash) { render(); return; }
    location.hash = hash;
  }

  function applyPrefs() {
    const root = document.documentElement;
    if (state.theme === 'auto') root.removeAttribute('data-theme');
    else root.setAttribute('data-theme', state.theme);
    if (state.fontScale === 'large') root.setAttribute('data-font', 'large');
    else root.removeAttribute('data-font');
  }

  function activePlanYear() {
    const t = todayISO();
    if (t <= '2027-09-01') return '2027';
    if (t <= '2028-09-01') return '2028';
    if (t <= '2029-09-01') return '2029';
    return '2030';
  }

  function getYearData(year) {
    if (year === '2027') {
      return {
        year: '2027', title: '会计 + 税法', short: '会计+税法', hours: 534,
        planStart: DATA.meta.planStart, examLabel: '2027-08-28/29（已公告）',
        subjects: ['K-ACC', 'K-TAX'],
        stages: [
          { id: 0, label: '阶段 0 · 零基础入门', range: 'W1' },
          { id: 1, label: '阶段 1 · 会计一轮', range: 'W2—W21' },
          { id: 2, label: '阶段 2 · 税法一轮', range: 'W22—W33' },
          { id: 3, label: '阶段 3 · 冲刺与模考', range: 'W34—W36' }
        ],
        weeks: DATA.weeks, legacyKeys: true
      };
    }
    const y = YEARS[year];
    return y ? Object.assign({ legacyKeys: false }, y) : null;
  }

  function taskKey(year, n, i) {
    return year === '2027' ? 'w' + n + 'd' + i : year + '-w' + n + 'd' + i;
  }

  function getPlanPosition(yd) {
    const diff = diffDays(yd.planStart, todayISO());
    if (diff < 0) return { pre: true, week: 1, day: 0, after: false };
    if (diff >= yd.weeks.length * 7) return { pre: false, week: yd.weeks.length, day: 6, after: true };
    return { pre: false, week: Math.min(yd.weeks.length, Math.floor(diff / 7) + 1), day: diff % 7, after: false };
  }

  function getCurrentWeek() { return getPlanPosition(getYearData('2027')); }

  function examInfo() {
    const year = activePlanYear();
    if (year !== '2027') return { days: null, label: year + ' 考试预计 8 月下旬（待公告）' };
    const d = diffDays(todayISO(), EXAM_DATE);
    if (d > 0) return { days: d, label: '距 2027 注会考试还有 ' + d + ' 天' };
    if (d === 0) return { days: 0, label: '今天考试，稳住，加油' };
    return { days: d, label: '2027 考试已结束' };
  }

  function preTasksFor(year) {
    if (year === '2027') return PRE_TASKS;
    return [
      { key: year + '-pre-1', id: '—', task: '读完 ' + year + ' 年计划，确认本年科目与阶段', hours: 0.5, output: '知道全年路线' },
      { key: year + '-pre-2', id: '—', task: '整理本年网课/讲义目录，记下讲次编号', hours: 0.5, output: '材料清单' },
      { key: year + '-pre-3', id: '—', task: '打开知识清单与导图，预习第 1 周知识点', hours: 0.5, output: '预习笔记' }
    ];
  }

  function addLog(date, delta) {
    const key = date || todayISO();
    const log = state.studyLog[key] || { tasks: 0, minutes: 0, lessons: 0 };
    log.tasks = Math.max(0, (log.tasks || 0) + (delta.tasks || 0));
    log.minutes = Math.max(0, (log.minutes || 0) + (delta.minutes || 0));
    log.lessons = Math.max(0, (log.lessons || 0) + (delta.lessons || 0));
    state.studyLog[key] = log;
  }

  function isChecked(key) { return !!state.planChecks[key]; }

  function toggleTask(key) {
    const checked = !isChecked(key);
    if (checked) state.planChecks[key] = true;
    else delete state.planChecks[key];
    addLog(todayISO(), { tasks: checked ? 1 : -1 });
    save();
    render(true);
  }

  function getTodayData() {
    const year = activePlanYear();
    const yd = getYearData(year);
    const cw = getPlanPosition(yd);
    if (cw.pre) {
      return { pre: true, after: false, cw: cw, year: year, yd: yd, tasks: preTasksFor(year).map(function (t) { return Object.assign({}, t, { checked: isChecked(t.key) }); }) };
    }
    if (cw.after) {
      return { pre: false, after: true, cw: cw, year: year, yd: yd, tasks: [] };
    }
    const week = yd.weeks[cw.week - 1];
    const day = week.days[cw.day];
    const key = taskKey(year, week.n, cw.day);
    return {
      pre: false, after: false, cw: cw, year: year, yd: yd, week: week,
      tasks: [{ key: key, id: day.id, task: day.task, hours: day.hours, output: day.output, date: day.date, weekday: day.weekday, checked: isChecked(key) }]
    };
  }

  function completedLessons() {
    return COURSE.filter(function (l) { return state.lessonProgress[l.id] && state.lessonProgress[l.id].completed; }).length;
  }

  function nextLesson() {
    for (let i = 0; i < COURSE.length; i++) {
      const p = state.lessonProgress[COURSE[i].id];
      if (!p || !p.completed) return COURSE[i];
    }
    return COURSE[0];
  }

  function quizAccuracy() {
    let got = 0, total = 0;
    COURSE.forEach(function (l) {
      const p = state.lessonProgress[l.id];
      if (p && p.completed) { got += p.score || 0; total += p.total || l.quiz.length; }
    });
    return total ? Math.round(got / total * 100) : 0;
  }

  function totalTasksDone(year) {
    const keys = Object.keys(state.planChecks).filter(function (k) { return state.planChecks[k]; });
    if (!year) return keys.length;
    if (year === '2027') return keys.filter(function (k) { return /^w\d+d\d+$/.test(k); }).length;
    return keys.filter(function (k) { return k.indexOf(year + '-w') === 0; }).length;
  }

  function studyDays() {
    return Object.keys(state.studyLog).filter(function (d) {
      const x = state.studyLog[d];
      return (x.tasks || 0) + (x.lessons || 0) + (x.minutes || 0) > 0;
    }).length;
  }

  function ring(percent, size, stroke) {
    const s = size || 76, sw = stroke || 8;
    const r = (s - sw) / 2;
    const c = 2 * Math.PI * r;
    const off = c * (1 - Math.max(0, Math.min(100, percent)) / 100);
    return '<svg class="ring-svg" width="' + s + '" height="' + s + '" viewBox="0 0 ' + s + ' ' + s + '" aria-hidden="true">' +
      '<circle cx="' + s / 2 + '" cy="' + s / 2 + '" r="' + r + '" fill="none" stroke="var(--ring-track)" stroke-width="' + sw + '"/>' +
      '<circle cx="' + s / 2 + '" cy="' + s / 2 + '" r="' + r + '" fill="none" stroke="var(--blue)" stroke-width="' + sw + '" stroke-linecap="round" stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + off.toFixed(1) + '" transform="rotate(-90 ' + s / 2 + ' ' + s / 2 + ')"/>' +
      '</svg>';
  }

  function renderMindmap(map) {
    if (!map || !map.branches) return '';
    const left = map.branches.filter(function (b) { return b.side === 'left'; });
    const right = map.branches.filter(function (b) { return b.side === 'right'; });
    const rows = Math.max(left.length, right.length, 1);
    const H = Math.max(440, rows * 142 + 80);
    const cy = H / 2;
    const out = [];
    out.push('<svg class="mindmap" viewBox="0 0 760 ' + H + '" role="img" aria-label="' + h(map.center) + '思维导图">');
    out.push('<rect class="mm-center" x="280" y="' + (cy - 42) + '" width="200" height="84" rx="22"/>');
    out.push('<text class="mm-center-title" x="380" y="' + (cy - 4) + '" text-anchor="middle">' + h(map.center) + '</text>');
    out.push('<text class="mm-center-sub" x="380" y="' + (cy + 18) + '" text-anchor="middle">' + h(map.sub || '') + '</text>');
    function drawSide(list, side) {
      const n = list.length;
      list.forEach(function (b, i) {
        const y = n === 1 ? cy : 80 + i * ((H - 160) / (n - 1));
        const bh = 46 + b.items.length * 22 + 8;
        const x = side === 'left' ? 18 : 522;
        const w = 220;
        const top = y - bh / 2;
        if (side === 'left') out.push('<path class="mm-line" d="M280 ' + cy + ' C245 ' + cy + ' 245 ' + y + ' ' + (x + w) + ' ' + y + '"/>');
        else out.push('<path class="mm-line" d="M480 ' + cy + ' C515 ' + cy + ' 515 ' + y + ' ' + x + ' ' + y + '"/>');
        out.push('<rect class="mm-branch" x="' + x + '" y="' + top + '" width="' + w + '" height="' + bh + '" rx="16"/>');
        out.push('<text class="mm-title" x="' + (x + 14) + '" y="' + (top + 28) + '">' + h(b.title) + '</text>');
        b.items.forEach(function (it, ii) {
          out.push('<text class="mm-item" x="' + (x + 14) + '" y="' + (top + 50 + ii * 22) + '">· ' + h(it) + '</text>');
        });
      });
    }
    drawSide(left, 'left');
    drawSide(right, 'right');
    out.push('</svg>');
    return out.join('');
  }

  function renderAnswerDetail(q, qid) {
    const ex = EXPLANATIONS[qid || q.id] || {};
    const point = ex.point || '';
    const detail = ex.detail || q.explain || '';
    if (!point && !detail && !(ex.options && ex.options.length) && !(ex.rubric && ex.rubric.length) && !ex.tip) return '';
    let html = '<div class="answer-detail">';
    if (point) html += '<div class="answer-point">' + icon('sparkles', 13) + '<span>知识点：' + h(point) + '</span></div>';
    if (detail) html += '<p class="answer-detail-text">' + h(detail) + '</p>';
    if (ex.options && ex.options.length) html += '<ul class="option-notes">' + ex.options.map(function (s, i) { return '<li><b>' + String.fromCharCode(65 + i) + '</b><span>' + h(String(s).replace(/^[A-D]\s*/, '')) + '</span></li>'; }).join('') + '</ul>';
    if (ex.rubric && ex.rubric.length) html += '<div class="rubric"><div class="rubric-label">评分点</div><ol>' + ex.rubric.map(function (s) { return '<li>' + h(s) + '</li>'; }).join('') + '</ol></div>';
    if (ex.tip) html += '<div class="answer-tip"><span>易错点</span>' + h(ex.tip) + '</div>';
    html += '</div>';
    return html;
  }

  function objectiveCorrect(q, ans) {
    if (q.type === 'single') return ans === q.answer;
    if (q.type === 'multi') return Array.isArray(ans) && ans.length === q.answer.length && q.answer.every(function (a) { return ans.indexOf(a) >= 0; });
    return null;
  }

  function answerText(w) {
    if (w.kind === 'subjective') return w.userAnswer || '（未作答）';
    if (Array.isArray(w.selected)) {
      const arr = w.selected.map(function (i) { return w.options[i]; }).filter(Boolean);
      return arr.length ? arr.join('；') : '（未作答）';
    }
    return w.options && w.options[w.selected] != null ? w.options[w.selected] : '（未作答）';
  }

  function correctText(w) {
    if (w.kind === 'subjective') return w.model || '';
    if (Array.isArray(w.answer)) return w.answer.map(function (i) { return w.options[i]; }).join('；');
    return w.options && w.options[w.answer] != null ? w.options[w.answer] : '';
  }

  function examTotal(exam) {
    return exam.questionIds.map(function (id) { return QUESTION_BANK[id]; }).filter(Boolean).reduce(function (s, q) { return s + (q.points || 0); }, 0);
  }

  function stopExamTimer() {
    if (ui.exam && ui.exam.timerId) {
      clearInterval(ui.exam.timerId);
      ui.exam.timerId = null;
    }
  }

  function updateExamTimer() {
    const el = document.getElementById('examTimer');
    if (!el || !ui.exam) return;
    if (ui.exam.submitted) { el.textContent = '已交卷'; return; }
    const sec = Math.max(0, Math.floor((Date.now() - ui.exam.startedAt) / 1000));
    const m = Math.floor(sec / 60), s = sec % 60;
    el.textContent = '已用 ' + pad(m) + ':' + pad(s);
  }

  function startExamTimer() {
    stopExamTimer();
    if (!ui.exam) return;
    ui.exam.timerId = setInterval(updateExamTimer, 1000);
    updateExamTimer();
  }

  function topHeader(title, subtitle, right) {
    return '<header class="page-head"><div class="page-head-row"><div><p class="eyebrow">' + esc(subtitle || '') + '</p><h1 class="large-title">' + esc(title) + '</h1></div>' + (right || '') + '</div></header>';
  }

  function renderToday() {
    const t = getTodayData();
    const info = examInfo();
    const done = t.tasks.filter(function (x) { return x.checked; }).length;
    const total = t.tasks.length;
    const pct = total ? Math.round(done / total * 100) : 0;
    const next = nextLesson();
    const nextP = state.lessonProgress[next.id];
    const nextIndex = COURSE.indexOf(next) + 1;
    const nextLabel = nextP && nextP.completed ? '再复习一遍' : (nextP ? '继续学习' : '开始第 ' + nextIndex + ' 课');
    const nextExam = t.year === '2027' ? EXAMS.find(function (e) { return e.lessonId === next.id; }) : null;
    const courseDone = completedLessons();
    const pendingWrong = state.wrong.filter(function (w) { return !w.mastered; }).length;

    let heroTitle, heroSub;
    if (t.pre) {
      heroTitle = '启动周末';
      heroSub = t.year + ' 第 1 周 ' + t.yd.planStart + ' 开始，先把材料与方向准备好';
    } else if (t.after) {
      heroTitle = t.year + ' 考试已结束';
      heroSub = t.year === '2030' ? '四年路线走完，可以继续复习错题或总结经验' : '可以继续复习错题，或提前看下一年的计划';
    } else {
      heroTitle = '第 ' + t.week.n + ' 周 · ' + t.week.title;
      heroSub = t.week.start.slice(5) + ' 至 ' + t.week.end.slice(5) + ' · ' + t.week.hours + 'h';
    }

    let tasksHtml = '';
    if (t.after) {
      tasksHtml = '<div class="empty-inline">今年考试已结束，先休息一下，之后可以复习错题。</div>';
    } else {
      tasksHtml = t.tasks.map(function (x) {
        return '<div class="task-row ' + (x.checked ? 'done' : '') + '">' +
          '<button class="check ' + (x.checked ? 'checked' : '') + '" data-action="toggle-task" data-key="' + h(x.key) + '" aria-label="标记完成">' + icon('check', 16) + '</button>' +
          '<div class="task-main"><div class="task-title">' + h(x.task) + '</div>' +
          '<div class="task-meta"><span class="chip">' + h(x.id) + '</span><span>' + h(x.hours) + 'h</span><span>' + h(x.output) + '</span></div></div></div>';
      }).join('');
    }

    return '<div class="screen">' +
      topHeader('今日', 'CPA 随身学 · ' + info.label, '<div class="avatar-mini">CPA</div>') +
      '<section class="hero-card">' +
        '<div class="hero-ring"><div class="ring-wrap">' + ring(pct, 78, 8) + '<div class="ring-center"><strong>' + done + '/' + total + '</strong><span>今日</span></div></div></div>' +
        '<div class="hero-main"><h2>' + h(heroTitle) + '</h2><p>' + h(heroSub) + '</p>' +
          '<div class="hero-tags"><span class="pill blue">' + t.year + ' · ' + (t.pre ? '启动' : (t.after ? '完成' : 'W' + t.week.n)) + '</span><span class="pill green">轻松模式</span><span class="pill gray">' + info.label + '</span></div>' +
        '</div>' +
        '<a class="btn primary full" href="#/lesson/' + next.id + '">' + icon('play', 18) + '<span>' + nextLabel + '</span></a>' +
      '</section>' +
      '<section class="section">' +
        '<div class="section-head"><h2>今日任务</h2><span class="section-note">' + done + ' / ' + total + '</span></div>' +
        '<div class="list-card">' + tasksHtml + '</div>' +
      '</section>' +
      '<section class="section"><div class="relax-card"><div class="note-icon">' + icon('sun', 20) + '</div><div><h3>轻松节奏</h3><p>每天只保 1 个主任务；周日轻复盘或休息；每 4 周留 1 周缓冲，未完成顺延，不追补。</p></div></div></section>' +
      '<section class="section">' +
        '<div class="section-head"><h2>继续学习</h2><a class="section-link" href="#/courses">全部课程' + icon('chevronRight', 14) + '</a></div>' +
        '<a class="lesson-feature" href="#/lesson/' + next.id + '">' +
          '<div class="lesson-cover"><span>' + h(next.id.replace('L', '')) + '</span></div>' +
          '<div class="lesson-feature-main"><p class="eyebrow">' + h(next.module) + '</p><h3>' + h(next.title) + '</h3><p>' + h(next.subtitle) + '</p>' +
          '<div class="lesson-meta">' + icon('clock', 14) + '<span>' + next.minutes + ' 分钟</span><span class="dot"></span><span>' + next.quiz.length + ' 道随堂测</span></div></div>' +
          '<div class="chev">' + icon('chevronRight', 18) + '</div>' +
        '</a>' +
      '</section>' +
      (nextExam ? '<section class="section"><div class="section-head"><h2>学完就测</h2><a class="section-link" href="#/exams">全部试卷' + icon('chevronRight', 14) + '</a></div><a class="chapter-exam-card" href="#/exam/' + nextExam.id + '"><div><p class="eyebrow">本章试卷</p><h3>' + h(nextExam.title) + '</h3><p>' + nextExam.questionIds.length + ' 题 · 满分 ' + examTotal(nextExam) + ' 分 · 建议 ' + nextExam.minutes + ' 分钟</p></div><span class="btn primary small">去做卷</span></a></section>' : '') +
      '<section class="section">' +
        '<div class="section-head"><h2>学习概览</h2><a class="section-link" href="#/me">详情' + icon('chevronRight', 14) + '</a></div>' +
        '<div class="stat-grid">' +
          '<div class="stat-card"><strong>' + courseDone + '<small>/' + COURSE.length + '</small></strong><span>完成课程</span></div>' +
          '<div class="stat-card"><strong>' + pendingWrong + '</strong><span>错题待巩固</span></div>' +
          '<div class="stat-card"><strong>' + studyDays() + '</strong><span>学习天数</span></div>' +
          '<div class="stat-card"><strong>' + totalTasksDone(t.year) + '</strong><span>完成任务</span></div>' +
        '</div>' +
      '</section>' +
    '</div>';
  }

  function renderCourses() {
    const seg = '<div class="segmented four" role="tablist">' +
      '<button class="seg-btn ' + (ui.segment === 'course' ? 'active' : '') + '" data-action="segment" data-seg="course">课程</button>' +
      '<button class="seg-btn ' + (ui.segment === 'maps' ? 'active' : '') + '" data-action="segment" data-seg="maps">导图</button>' +
      '<button class="seg-btn ' + (ui.segment === 'exams' ? 'active' : '') + '" data-action="segment" data-seg="exams">试卷</button>' +
      '<button class="seg-btn ' + (ui.segment === 'knowledge' ? 'active' : '') + '" data-action="segment" data-seg="knowledge">知识清单</button>' +
      '</div>';
    let body = '';
    if (ui.segment === 'course') {
      const done = completedLessons();
      const pct = Math.round(done / COURSE.length * 100);
      const modules = [];
      COURSE.forEach(function (l) { if (modules.indexOf(l.module) < 0) modules.push(l.module); });
      body = '<section class="progress-card">' +
          '<div class="progress-top"><div><p class="eyebrow">零基础入门</p><h2>' + done + ' / ' + COURSE.length + ' 节已完成</h2></div><strong>' + pct + '%</strong></div>' +
          '<div class="bar"><i style="width:' + pct + '%"></i></div>' +
          '<p class="muted">按顺序学：先建立会计感觉，再学长投、收入、所得税与合并报表。</p>' +
        '</section>' +
        modules.map(function (mod) {
          const list = COURSE.filter(function (l) { return l.module === mod; });
          return '<section class="section"><div class="section-head"><h2>' + h(mod) + '</h2><span class="section-note">' + list.length + ' 节</span></div><div class="list-card">' +
            list.map(function (l) {
              const p = state.lessonProgress[l.id];
              const isDone = p && p.completed;
              const isCurrent = state.lastLesson === l.id && !isDone;
              return '<a class="row lesson-row" href="#/lesson/' + l.id + '">' +
                '<div class="num-badge ' + (isDone ? 'done' : '') + '">' + (isDone ? icon('check', 16) : h(l.id.replace('L', ''))) + '</div>' +
                '<div class="row-main"><div class="row-title">' + h(l.title) + '</div><div class="row-sub">' + h(l.subtitle) + ' · ' + l.minutes + ' 分钟</div></div>' +
                '<div class="row-tail">' + (isDone ? '<span class="status-pill done">已完成</span>' : (isCurrent ? '<span class="status-pill current">在学</span>' : '<span class="status-pill">未学</span>')) + icon('chevronRight', 16) + '</div>' +
              '</a>';
            }).join('') + '</div></section>';
        }).join('');
    } else if (ui.segment === 'maps') {
      body = renderMapsBody();
    } else if (ui.segment === 'exams') {
      body = renderExamsBody();
    } else {
      const subjects = DATA.subjects;
      const active = subjects.find(function (s) { return s.code === ui.subject; }) || subjects[0];
      const chips = subjects.map(function (s) {
        return '<button class="chip-btn ' + (s.code === active.code ? 'active' : '') + '" data-action="subject" data-code="' + h(s.code) + '">' + h(s.short) + '</button>';
      }).join('');
      const items = active.items.map(function (it) {
        const fields = it.fields.map(function (f) {
          return '<div class="kv"><span class="k">' + h(f.label) + '</span><span class="v">' + h(f.value) + '</span></div>';
        }).join('');
        const search = (it.id + ' ' + it.title + ' ' + it.fields.map(function (f) { return f.label + ' ' + f.value; }).join(' ')).toLowerCase();
        return '<details class="knowledge-item" data-search="' + h(search) + '"><summary><span class="kid">' + h(it.id) + '</span><span class="ktitle">' + h(it.title) + '</span>' + icon('chevronRight', 16) + '</summary><div class="knowledge-body">' + fields + '</div></details>';
      }).join('');
      body = '<section class="knowledge-head">' +
          '<div class="chip-scroll">' + chips + '</div>' +
          '<div class="search-box">' + icon('search', 18) + '<input id="knowledgeSearch" type="search" placeholder="搜索知识点，例如：长投、收入、增值税" autocomplete="off"></div>' +
        '</section>' +
        '<section class="section"><div class="section-head"><h2>' + h(active.name) + '</h2><span class="section-note" id="knowledgeCount">' + active.items.length + ' 个知识点</span></div>' +
        '<p class="muted intro-text">' + h(active.intro) + '</p>' +
        '<div class="knowledge-list">' + items + '</div><div id="knowledgeEmpty" class="empty-inline hidden">没有找到匹配的知识点，换个关键词试试。</div></section>';
    }
    return '<div class="screen">' + topHeader('课程', '零基础 10 节 · 73 个知识点 · 17 套试卷') + seg + body + '</div>';
  }

  function renderMapsBody() {
    const mode = ui.mapMode || 'lessons';
    const switchHtml = '<div class="segmented mini wide">' +
      '<button class="seg-btn ' + (mode === 'lessons' ? 'active' : '') + '" data-action="map-mode" data-val="lessons">课程导图</button>' +
      '<button class="seg-btn ' + (mode === 'subjects' ? 'active' : '') + '" data-action="map-mode" data-val="subjects">六科地图</button>' +
      '</div>';
    if (mode === 'subjects') {
      const subjects = DATA.subjects;
      const active = subjects.find(function (s) { return s.code === ui.subject; }) || subjects[0];
      const chips = subjects.map(function (s) {
        return '<button class="chip-btn ' + (s.code === active.code ? 'active' : '') + '" data-action="subject" data-code="' + h(s.code) + '">' + h(s.short) + '</button>';
      }).join('');
      const map = MAPS.subjects[active.code];
      return switchHtml + '<div class="chip-scroll">' + chips + '</div>' +
        '<section class="section"><div class="section-head"><h2>' + h(active.name) + '知识地图</h2><span class="section-note">' + active.items.length + ' 个知识点</span></div>' +
        '<div class="map-card open"><div class="map-body">' + renderMindmap(map) + '</div></div>' +
        '<p class="muted small map-note">导图只画主干关系；完整概念、条件和验收见“知识清单”。</p></section>';
    }
    const list = COURSE.filter(function (l) { return MAPS.lessons[l.id]; });
    const cards = list.map(function (l, i) {
      return '<details class="map-card" ' + (i === 0 ? 'open' : '') + '><summary><span class="map-num">' + h(l.id.replace('L', '')) + '</span><span class="map-title">' + h(l.title) + '</span>' + icon('chevronRight', 16) + '</summary>' +
        '<div class="map-body">' + renderMindmap(MAPS.lessons[l.id]) + '</div></details>';
    }).join('');
    return switchHtml + '<section class="section"><div class="section-head"><h2>零基础 10 课导图</h2><span class="section-note">点击展开</span></div>' + cards + '</section>';
  }

  function renderExamsBody() {
    const groups = [
      { type: 'chapter', label: '章节试卷', note: '每章结束一套' },
      { type: 'weekly', label: '周测', note: '每阶段一套' },
      { type: 'monthly', label: '月考', note: '每五课一套' },
      { type: 'final', label: '期末试卷', note: '全科综合' }
    ];
    const note = '<div class="exam-note">' + icon('info', 20) + '<p>' + h(EXAM_DATA.note || '') + '</p></div>';
    const html = groups.map(function (g) {
      const list = EXAMS.filter(function (e) { return e.type === g.type; });
      if (!list.length) return '';
      const cards = list.map(function (e) {
        const qs = e.questionIds.map(function (id) { return QUESTION_BANK[id]; }).filter(Boolean);
        const total = examTotal(e);
        const res = state.examResults[e.id];
        const best = res && res.score != null ? res.score : null;
        return '<a class="exam-card" href="#/exam/' + e.id + '">' +
          '<div class="exam-card-top"><span class="pill ' + (e.type === 'final' ? 'orange' : e.type === 'monthly' ? 'blue' : e.type === 'weekly' ? 'green' : 'gray') + '">' + ({ chapter: '章节卷', weekly: '周测', monthly: '月考', final: '期末' })[e.type] + '</span>' +
          (best != null ? '<span class="status-pill done">最高 ' + best + '/' + total + ' 分</span>' : '<span class="status-pill">未做</span>') + '</div>' +
          '<div class="exam-title">' + h(e.title) + '</div>' +
          '<div class="exam-meta"><span>' + qs.length + ' 题</span><span class="dot"></span><span>满分 ' + total + ' 分</span><span class="dot"></span><span>建议 ' + e.minutes + ' 分钟</span><span class="dot"></span><span>' + h(e.scope) + '</span></div>' +
          '<div class="exam-arrow">' + icon('arrowRight', 18) + '</div></a>';
      }).join('');
      return '<section class="section"><div class="section-head"><h2>' + g.label + '</h2><span class="section-note">' + g.note + ' · ' + list.length + ' 套</span></div>' + cards + '</section>';
    }).join('');
    return note + html;
  }

  function renderLesson(id) {
    const lesson = COURSE.find(function (l) { return l.id === id; });
    if (!lesson) return '<div class="screen"><div class="empty-state"><h2>没有找到这一课</h2><a class="btn primary" href="#/courses">返回课程</a></div></div>';
    const idx = COURSE.indexOf(lesson);
    const prev = COURSE[idx - 1], next = COURSE[idx + 1];
    const p = state.lessonProgress[lesson.id];
    const isDone = p && p.completed;
    const qs = ui.quiz[lesson.id] || (ui.quiz[lesson.id] = { answers: {}, checked: {} });
    const answered = Object.keys(qs.checked).length;
    const correct = Object.keys(qs.answers).filter(function (i) { return qs.answers[i] === lesson.quiz[Number(i)].answer; }).length;
    const allAnswered = answered === lesson.quiz.length;
    const quizPct = Math.round(answered / lesson.quiz.length * 100);
    const method = METHODS[lesson.id];
    const map = MAPS.lessons[lesson.id];
    const chapterExam = EXAMS.find(function (e) { return e.lessonId === lesson.id; });
    const video = VIDEOS[lesson.id];

    const objectives = lesson.objectives.map(function (o) { return '<li>' + h(o) + '</li>'; }).join('');
    const sections = lesson.sections.map(function (s) {
      let inner = '';
      if (s.p) inner += s.p.map(function (x) { return '<p>' + h(x) + '</p>'; }).join('');
      if (s.ul) inner += '<ul class="lesson-ul">' + s.ul.map(function (x) { return '<li>' + h(x) + '</li>'; }).join('') + '</ul>';
      if (s.example) {
        inner += '<div class="example"><div class="example-label">例题</div><p class="example-q">' + h(s.example.q) + '</p>' +
          (method && method.analysis ? '<div class="example-analysis"><span>审题</span>' + h(method.analysis) + '</div>' : '') +
          '<ol class="example-steps">' + s.example.steps.map(function (x) { return '<li>' + h(x) + '</li>'; }).join('') + '</ol>' +
          '<div class="example-answer"><span>答案</span>' + h(s.example.answer) + '</div></div>';
      }
      if (s.tip) inner += '<div class="tip"><span class="tip-label">记忆点</span><p>' + h(s.tip) + '</p></div>';
      return '<section class="lesson-section"><h2>' + h(s.h) + '</h2>' + inner + '</section>';
    }).join('');

    const cards = lesson.cards.map(function (c) {
      return '<div class="memory-card"><div class="memory-q">' + h(c.q) + '</div><div class="memory-a">' + h(c.a) + '</div></div>';
    }).join('');

    const quiz = lesson.quiz.map(function (q, qi) {
      const checked = !!qs.checked[qi];
      const selected = qs.answers[qi];
      const opts = q.options.map(function (opt, oi) {
        let cls = 'quiz-opt';
        if (checked && oi === q.answer) cls += ' correct';
        if (checked && oi === selected && oi !== q.answer) cls += ' wrong';
        if (checked) cls += ' locked';
        return '<button class="' + cls + '" data-action="answer" data-lesson="' + h(lesson.id) + '" data-q="' + qi + '" data-opt="' + oi + '" ' + (checked ? 'disabled' : '') + '>' +
          '<span class="opt-letter">' + String.fromCharCode(65 + oi) + '</span><span>' + h(opt) + '</span></button>';
      }).join('');
      const feedback = checked ? '<div class="quiz-feedback ' + (selected === q.answer ? 'ok' : 'bad') + '"><strong>' + (selected === q.answer ? '回答正确' : '回答错误，已加入错题本') + '</strong></div>' + renderAnswerDetail(q, lesson.id + '-Q' + (qi + 1)) : '';
      return '<div class="quiz-card"><div class="quiz-q"><span class="q-num">' + (qi + 1) + '</span><p>' + h(q.q) + '</p></div>' + opts + feedback + '</div>';
    }).join('');

    let result = '';
    if (allAnswered) {
      const perfect = correct === lesson.quiz.length;
      result = '<div class="result-card ' + (perfect ? 'perfect' : '') + '"><div class="result-ring">' + ring(Math.round(correct / lesson.quiz.length * 100), 64, 7) + '<div class="ring-center"><strong>' + correct + '/' + lesson.quiz.length + '</strong></div></div>' +
        '<div><h3>' + (perfect ? '全部答对，漂亮' : '本课已完成') + '</h3><p>' + (perfect ? '这一课的概念和判断都掌握了，继续下一课。' : '错题已收进错题本，过两天回来复做一次。') + '</p></div></div>';
    }

    return '<div class="lesson-page">' +
      '<div class="lesson-nav"><a class="back-btn" href="#/courses">' + icon('chevronLeft', 18) + '<span>课程</span></a><span class="lesson-progress">' + (idx + 1) + ' / ' + COURSE.length + '</span></div>' +
      '<div class="lesson-hero"><p class="eyebrow">' + h(lesson.module) + '</p><h1>' + h(lesson.title) + '</h1><p class="lesson-sub">' + h(lesson.subtitle) + '</p>' +
        '<div class="lesson-meta">' + icon('clock', 15) + '<span>' + lesson.minutes + ' 分钟</span><span class="dot"></span><span>' + lesson.quiz.length + ' 道随堂测</span><span class="dot"></span><span>' + lesson.cards.length + ' 张记忆卡</span></div>' +
        (isDone ? '<div class="done-banner">' + icon('check', 16) + '<span>已学完' + (p.score != null ? ' · 上次得分 ' + p.score + '/' + p.total : '') + '</span></div>' : '') +
      '</div>' +
      '<section class="objectives-card"><h2>学完这一课，你应该能</h2><ul>' + objectives + '</ul></section>' +
      (method ? '<section class="logic-card"><div class="logic-label">' + icon('sparkles', 14) + '<span>底层逻辑</span></div><p>' + h(method.logic) + '</p></section>' +
        '<section class="method-card"><div class="method-head"><span class="method-badge">' + h(method.methodName) + '</span><span class="method-sub">做题方法</span></div><ol class="method-steps">' + method.methodSteps.map(function (s) { return '<li>' + h(s) + '</li>'; }).join('') + '</ol><div class="teacher-tip"><span>名师方法</span>' + h(method.teacher) + '</div></section>' : '') +
      sections +
      (map ? '<section class="lesson-section"><h2>本课思维导图</h2><div class="map-card open"><div class="map-body">' + renderMindmap(map) + '</div></div></section>' : '') +
      (video ? '<section class="lesson-section"><h2>B站推荐视频</h2><p class="muted small video-note">B站课程更新频繁，这里给老师和搜索关键词，不绑定具体视频；先做题，再针对薄弱点看。</p><div class="video-list">' +
        video.teachers.map(function (t) {
          const url = 'https://search.bilibili.com/all?keyword=' + encodeURIComponent(t.query);
          return '<a class="video-card" href="' + url + '" target="_blank" rel="noopener"><div class="video-avatar">' + h(t.name.slice(0, 1)) + '</div><div class="video-main"><div class="video-name">' + h(t.name) + ' <span>' + h(t.style) + '</span></div><div class="video-reason">' + h(t.reason) + '</div><div class="video-query">B站搜索：' + h(t.query) + '</div></div>' + icon('chevronRight', 16) + '</a>';
        }).join('') + '</div>' + (video.tip ? '<div class="tip"><span class="tip-label">看课建议</span><p>' + h(video.tip) + '</p></div>' : '') + '</section>' : '') +
      '<section class="lesson-section"><h2>记忆卡片</h2><div class="memory-grid">' + cards + '</div></section>' +
      (chapterExam ? '<section class="chapter-exam-card"><div><p class="eyebrow">本章结束 · 一套试卷</p><h3>' + h(chapterExam.title) + '</h3><p>' + chapterExam.questionIds.length + ' 题 · 满分 ' + examTotal(chapterExam) + ' 分 · 建议 ' + chapterExam.minutes + ' 分钟</p></div><a class="btn primary small" href="#/exam/' + chapterExam.id + '">去做卷</a></section>' : '') +
      '<section class="lesson-section quiz-section"><div class="section-head"><h2>随堂测</h2><span class="section-note">' + answered + ' / ' + lesson.quiz.length + ' 已答</span></div>' +
        '<div class="bar small"><i style="width:' + quizPct + '%"></i></div>' +
        (isDone && answered === 0 ? '<div class="quiz-hint">本课已学完。想再巩固一次，直接点选项重新作答；答错会自动进入错题本。</div>' : '') +
        quiz + result +
        '<div class="lesson-actions"><button class="btn ghost" data-action="reset-quiz" data-lesson="' + h(lesson.id) + '">' + icon('rotate', 16) + '<span>重新测验</span></button>' +
        (next ? '<a class="btn primary" href="#/lesson/' + next.id + '">下一课' + icon('arrowRight', 16) + '</a>' : '<a class="btn primary" href="#/wrong">去错题本</a>') + '</div>' +
      '</section>' +
      '<div class="lesson-foot">' + (prev ? '<a class="foot-link" href="#/lesson/' + prev.id + '">' + icon('chevronLeft', 15) + '<span>' + h(prev.title) + '</span></a>' : '<span></span>') +
        (next ? '<a class="foot-link right" href="#/lesson/' + next.id + '"><span>' + h(next.title) + '</span>' + icon('chevronRight', 15) + '</a>' : '<span></span>') + '</div>' +
    '</div>';
  }

  function examTypeLabel(type) {
    return ({ chapter: '章节卷', weekly: '周测', monthly: '月考', final: '期末' })[type] || '试卷';
  }

  function renderExam(id) {
    const exam = EXAMS.find(function (e) { return e.id === id; });
    if (!exam) return '<div class="screen"><div class="empty-state"><h2>没有找到这套试卷</h2><a class="btn primary" href="#/exams">返回试卷列表</a></div></div>';
    if (!ui.exam || ui.exam.id !== id) {
      ui.exam = { id: id, answers: {}, submitted: false, self: {}, startedAt: Date.now(), timerId: null };
      startExamTimer();
    }
    const ex = ui.exam;
    const qs = exam.questionIds.map(function (qid) { return QUESTION_BANK[qid]; }).filter(Boolean);
    const total = qs.reduce(function (s, q) { return s + (q.points || 0); }, 0);
    let objScore = 0, objCorrect = 0, objCount = 0;
    qs.forEach(function (q) {
      if (q.type !== 'calc') {
        objCount++;
        if (objectiveCorrect(q, ex.answers[q.id])) { objScore += q.points; objCorrect++; }
      }
    });
    const calcQs = qs.filter(function (q) { return q.type === 'calc'; });
    const selfScore = calcQs.reduce(function (s, q) {
      const r = ex.self[q.id];
      return s + (r === 'full' ? q.points : r === 'half' ? Math.round(q.points / 2) : 0);
    }, 0);
    const score = objScore + selfScore;
    const rated = calcQs.filter(function (q) { return !!ex.self[q.id]; }).length;
    const prev = state.examResults[exam.id];

    const questionsHtml = qs.map(function (q, qi) {
      const ans = ex.answers[q.id];
      let body = '';
      if (q.type === 'single' || q.type === 'multi') {
        const isMulti = q.type === 'multi';
        const opts = q.options.map(function (opt, oi) {
          const selected = isMulti ? (Array.isArray(ans) && ans.indexOf(oi) >= 0) : ans === oi;
          let cls = 'quiz-opt';
          if (ex.submitted) {
            const isCorrectOpt = isMulti ? q.answer.indexOf(oi) >= 0 : q.answer === oi;
            if (isCorrectOpt) cls += ' correct';
            else if (selected) cls += ' wrong';
          } else if (selected) {
            cls += ' selected';
          }
          return '<button class="' + cls + '" data-action="' + (isMulti ? 'exam-multi' : 'exam-answer') + '" data-qid="' + h(q.id) + '" data-opt="' + oi + '" ' + (ex.submitted ? 'disabled' : '') + '>' +
            '<span class="opt-letter">' + String.fromCharCode(65 + oi) + '</span><span>' + h(opt) + '</span></button>';
        }).join('');
        let fb = '';
        if (ex.submitted) {
          const ok = objectiveCorrect(q, ans);
          fb = '<div class="quiz-feedback ' + (ok ? 'ok' : 'bad') + '"><strong>' + (ok ? '回答正确' : '回答错误，已加入错题本') + '</strong></div>' + renderAnswerDetail(q);
        }
        body = opts + fb;
      } else {
        if (q.sub && q.sub.length) {
          body += '<div class="exam-sub">' + q.sub.map(function (s, i) { return '<div><span>' + (i + 1) + '</span>' + h(s) + '</div>'; }).join('') + '</div>';
        }
        body += '<textarea class="exam-textarea" data-exam-text="' + h(q.id) + '" placeholder="写下关键步骤、计算过程和分录（可只写要点）" ' + (ex.submitted ? 'disabled' : '') + '>' + h(ans || '') + '</textarea>';
        if (ex.submitted) {
          body += '<div class="model-answer"><div class="model-label">参考答案</div><ol class="example-steps">' + (q.steps || []).map(function (s) { return '<li>' + h(s) + '</li>'; }).join('') + '</ol>' +
            '<div class="model-final"><span>结论</span>' + h(q.model || '') + '</div></div>' + renderAnswerDetail(q);
          const r = ex.self[q.id];
          body += '<div class="self-rate"><span>自评</span>' +
            '<button class="rate-btn ' + (r === 'full' ? 'active' : '') + '" data-action="self-rate" data-qid="' + h(q.id) + '" data-rate="full">独立做对</button>' +
            '<button class="rate-btn ' + (r === 'half' ? 'active' : '') + '" data-action="self-rate" data-qid="' + h(q.id) + '" data-rate="half">部分做对</button>' +
            '<button class="rate-btn ' + (r === 'zero' ? 'active' : '') + '" data-action="self-rate" data-qid="' + h(q.id) + '" data-rate="zero">没做对</button></div>';
          if (r) body += '<div class="quiz-feedback ' + (r === 'full' ? 'ok' : 'bad') + '"><strong>' + (r === 'full' ? '已标记为掌握' : '已加入错题本，记得复做') + '</strong></div>';
        }
      }
      const typeLabel = q.type === 'single' ? '单选' : q.type === 'multi' ? '多选' : '计算分析/综合';
      return '<div class="exam-q-card" data-qid="' + h(q.id) + '">' +
        '<div class="exam-q-head"><span class="q-num">' + (qi + 1) + '</span><div class="exam-q-main"><div class="exam-q-meta"><span class="exam-type">' + typeLabel + '</span><span class="exam-points">' + q.points + ' 分</span><span class="exam-source">' + h(q.source || '') + '</span></div><div class="exam-q-text">' + h(q.q) + '</div></div></div>' +
        body + '</div>';
    }).join('');

    const resultCard = ex.submitted ? '<div class="exam-result-card"><div class="result-ring">' + ring(Math.round(total ? score / total * 100 : 0), 64, 7) + '<div class="ring-center"><strong>' + score + '</strong></div></div>' +
      '<div><h3>' + (score >= total * 0.6 ? '及格，继续加油' : '再回炉一下') + '</h3><p>满分 ' + total + ' 分 · 客观题 ' + objScore + ' 分（答对 ' + objCorrect + '/' + objCount + '）· 主观题自评 ' + selfScore + ' 分' + (rated < calcQs.length ? '（还有 ' + (calcQs.length - rated) + ' 道大题未自评）' : '') + '</p></div></div>' : '';

    return '<div class="lesson-page exam-page">' +
      '<div class="lesson-nav"><a class="back-btn" href="#/exams">' + icon('chevronLeft', 18) + '<span>试卷</span></a><span class="exam-timer" id="examTimer">已用 00:00</span></div>' +
      '<div class="lesson-hero"><p class="eyebrow">' + examTypeLabel(exam.type) + ' · ' + h(exam.scope) + '</p><h1>' + h(exam.title) + '</h1>' +
        '<p class="lesson-sub">' + qs.length + ' 题 · 满分 ' + total + ' 分 · 建议 ' + exam.minutes + ' 分钟</p>' +
        '<div class="lesson-meta">' + icon('clock', 15) + '<span>建议限时完成</span><span class="dot"></span><span>客观题自动判分</span><span class="dot"></span><span>大题对照自评</span></div>' +
        (prev ? '<div class="done-banner">' + icon('check', 16) + '<span>上次得分 ' + (prev.best != null ? prev.best : prev.score) + '/' + total + '</span></div>' : '') +
      '</div>' +
      resultCard +
      '<div class="exam-questions">' + questionsHtml + '</div>' +
      (!ex.submitted ? '<div class="exam-submit-wrap"><button class="btn primary full" data-action="exam-submit">提交试卷</button><p class="muted small">提交后客观题自动判分，主观题对照参考答案自评；错题会自动进入错题本。</p></div>' :
        '<div class="lesson-actions"><button class="btn ghost" data-action="exam-retry">重新做一套</button><a class="btn primary" href="#/exams">返回试卷列表</a></div>') +
      '<div class="lesson-foot"><span></span><a class="foot-link right" href="#/exams"><span>全部试卷</span>' + icon('chevronRight', 15) + '</a></div>' +
    '</div>';
  }

  function recordExamWrong(q, selected, correct) {
    const id = 'EXAM-' + q.id;
    const lesson = COURSE.find(function (l) { return l.id === q.lessonId; });
    const existing = state.wrong.find(function (w) { return w.id === id; });
    if (existing) {
      existing.selected = selected;
      existing.mastered = correct;
      existing.attempts = (existing.attempts || 1) + 1;
      existing.updatedAt = Date.now();
      return;
    }
    if (!correct) {
      state.wrong.unshift({
        id: id, kind: 'objective', lessonId: q.lessonId, lessonTitle: lesson ? lesson.title : '试卷',
        qIndex: -1, q: q.q, options: q.options, answer: q.answer, explain: q.explain,
        selected: selected, mastered: false, attempts: 1, createdAt: Date.now(), updatedAt: Date.now()
      });
    }
  }

  function recordExamCalc(q, rate) {
    const id = 'EXAM-' + q.id;
    const lesson = COURSE.find(function (l) { return l.id === q.lessonId; });
    const existing = state.wrong.find(function (w) { return w.id === id; });
    if (existing) {
      existing.kind = 'subjective';
      existing.selfRate = rate;
      existing.mastered = rate === 'full';
      existing.attempts = (existing.attempts || 1) + 1;
      existing.updatedAt = Date.now();
      return;
    }
    if (rate !== 'full') {
      state.wrong.unshift({
        id: id, kind: 'subjective', lessonId: q.lessonId, lessonTitle: lesson ? lesson.title : '试卷',
        q: q.q, model: q.model || '', steps: q.steps || [], explain: q.explain || '',
        selfRate: rate, mastered: false, attempts: 1, createdAt: Date.now(), updatedAt: Date.now()
      });
    }
  }

  function submitExam() {
    if (!ui.exam || ui.exam.submitted) return;
    const exam = EXAMS.find(function (e) { return e.id === ui.exam.id; });
    if (!exam) return;
    const ex = ui.exam;
    ex.submitted = true;
    stopExamTimer();
    const qs = exam.questionIds.map(function (qid) { return QUESTION_BANK[qid]; }).filter(Boolean);
    let objScore = 0;
    qs.forEach(function (q) {
      if (q.type !== 'calc') {
        const ok = objectiveCorrect(q, ex.answers[q.id]);
        if (ok) objScore += q.points;
        recordExamWrong(q, ex.answers[q.id], ok);
      }
    });
    const total = qs.reduce(function (s, q) { return s + (q.points || 0); }, 0);
    const prev = state.examResults[exam.id];
    state.examResults[exam.id] = { score: objScore, total: total, best: Math.max((prev && prev.best) || 0, objScore), at: Date.now(), self: ex.self };
    save();
    render(true);
  }

  function rateExam(qid, rate) {
    if (!ui.exam || !ui.exam.submitted) return;
    const exam = EXAMS.find(function (e) { return e.id === ui.exam.id; });
    if (!exam) return;
    const q = QUESTION_BANK[qid];
    if (!q) return;
    ui.exam.self[qid] = rate;
    recordExamCalc(q, rate);
    const qs = exam.questionIds.map(function (id) { return QUESTION_BANK[id]; }).filter(Boolean);
    let objScore = 0;
    qs.forEach(function (x) { if (x.type !== 'calc' && objectiveCorrect(x, ui.exam.answers[x.id])) objScore += x.points; });
    const selfScore = qs.filter(function (x) { return x.type === 'calc'; }).reduce(function (s, x) {
      const r = ui.exam.self[x.id];
      return s + (r === 'full' ? x.points : r === 'half' ? Math.round(x.points / 2) : 0);
    }, 0);
    const total = qs.reduce(function (s, x) { return s + (x.points || 0); }, 0);
    const prev = state.examResults[exam.id] || { best: 0 };
    state.examResults[exam.id] = { score: objScore + selfScore, total: total, best: Math.max(prev.best || 0, objScore + selfScore), at: Date.now(), self: ui.exam.self };
    save();
    render(true);
  }

  function retryExam() {
    stopExamTimer();
    ui.exam = null;
    render();
  }

  function weekDone(year, n) {
    let c = 0;
    for (let i = 0; i < 7; i++) if (isChecked(taskKey(year, n, i))) c++;
    return c;
  }

  function renderPlan() {
    const year = ui.planYear || activePlanYear();
    const yd = getYearData(year) || getYearData('2027');
    const cw = getPlanPosition(yd);
    const totalTasks = yd.weeks.length * 7;
    const totalDone = totalTasksDone(year);
    const years = ['2027', '2028', '2029', '2030'];
    const yearTabs = '<div class="year-tabs">' + years.map(function (y) {
      const d = getYearData(y);
      return '<button class="year-tab ' + (y === year ? 'active' : '') + '" data-action="plan-year" data-year="' + y + '"><strong>' + y + '</strong><span>' + h(d ? d.short : '') + '</span></button>';
    }).join('') + '</div>';
    const openDefault = cw.pre ? year + '-1' : (!cw.after ? year + '-' + cw.week : '');
    const openKey = ui.openWeek === undefined ? openDefault : ui.openWeek;
    const stageHtml = yd.stages.map(function (st) {
      const ws = yd.weeks.filter(function (w) { return w.stage === st.id; });
      const rows = ws.map(function (w) {
        const done = weekDone(year, w.n);
        const isCurrent = cw.pre ? w.n === 1 : (!cw.after && cw.week === w.n);
        const isOpen = openKey === year + '-' + w.n;
        const days = w.days.map(function (d, di) {
          const key = taskKey(year, w.n, di);
          const checked = isChecked(key);
          const isToday = d.date === todayISO();
          return '<div class="plan-day ' + (checked ? 'done' : '') + ' ' + (isToday ? 'today' : '') + '">' +
            '<button class="check small ' + (checked ? 'checked' : '') + '" data-action="toggle-task" data-key="' + key + '" aria-label="标记完成">' + icon('check', 14) + '</button>' +
            '<div class="plan-day-main"><div class="plan-day-top"><span class="plan-date">' + h(mmdd(d.date)) + ' ' + h(d.weekday) + (isToday ? ' · 今天' : '') + '</span><span class="chip">' + h(d.id) + '</span></div>' +
            '<div class="plan-task">' + h(d.task) + '</div><div class="plan-out">' + h(d.hours) + 'h · ' + h(d.output) + '</div></div></div>';
        }).join('');
        return '<details class="week-card ' + (isCurrent ? 'current' : '') + '" data-week="' + w.n + '" data-year="' + year + '" ' + (isOpen ? 'open' : '') + '>' +
          '<summary><div class="week-num">W' + w.n + '</div><div class="week-info"><div class="week-title">' + h(w.title) + '</div><div class="week-sub">' + mmdd(w.start) + ' 至 ' + mmdd(w.end) + ' · ' + w.hours + 'h · 完成 ' + done + '/7</div></div>' +
          '<div class="week-ring">' + ring(Math.round(done / 7 * 100), 34, 4) + '</div></summary>' +
          '<div class="week-body"><div class="week-goal">' + h(w.goal) + '</div><div class="week-ids">知识点：' + h(w.ids) + '</div>' + days + '</div></details>';
      }).join('');
      return '<section class="section stage-section"><div class="section-head"><h2>' + h(st.label) + '</h2><span class="section-note">' + st.range + '</span></div>' + rows + '</section>';
    }).join('');

    const noteText = year === '2027'
      ? '2028 审计 + 经济法；2029 财管 + 战略；2030 综合阶段。点上方年份可查看三年逐周计划；详细说明见《备考计划.pdf》。'
      : '本页为 ' + year + ' 规划版：具体考试日期、大纲与教材以官方公告为准；课程与试卷目前以会计零基础为主，其他科目可用“知识清单 + 导图 + 对应科目章节题/模拟卷”。';
    const displayTitle = year === '2029' ? '财管 + 战略' : yd.title;
    return '<div class="screen">' + topHeader('计划', year + ' ' + yd.short + ' · 36 周 · ' + yd.hours + ' 小时') +
      yearTabs +
      '<section class="plan-summary"><div class="plan-summary-top"><div><p class="eyebrow">' + year + ' 年 · 稳妥主线</p><h2>' + year + '：' + h(displayTitle) + '</h2><p class="muted">' + h(yd.examLabel) + '</p></div><div class="plan-pct"><strong>' + totalDone + '</strong><span>/ ' + totalTasks + ' 项</span></div></div>' +
        '<div class="bar"><i style="width:' + Math.round(totalDone / totalTasks * 100) + '%"></i></div>' +
        '<p class="muted small">今天：' + (cw.pre ? '启动周末，' + yd.planStart + ' 正式进入第 1 周' : (cw.after ? year + ' 考试已结束' : '第 ' + cw.week + ' 周 · ' + h(yd.weeks[cw.week - 1].title))) + '</p></section>' +
      '<section class="section"><div class="relax-card"><div class="note-icon">' + icon('sun', 20) + '</div><div><h3>轻松节奏</h3><p>计划是上限不是下限：每天保底 1 小时；周日只做 30—60 分钟错题回看，其余休息；每 4 周留 1 周缓冲，未完成顺延，不追补。</p></div></div></section>' +
      stageHtml +
      '<section class="section"><div class="note-card"><div class="note-icon">' + icon('info', 20) + '</div><div><h3>' + (year === '2027' ? '2028—2030 安排' : year + ' 说明') + '</h3><p>' + h(noteText) + '</p></div></div></section>' +
      '</div>';
  }

  function renderWrong() {
    const tabs = [
      { id: 'pending', label: '待巩固' },
      { id: 'mastered', label: '已掌握' },
      { id: 'all', label: '全部' }
    ];
    const pending = state.wrong.filter(function (w) { return !w.mastered; }).length;
    const mastered = state.wrong.filter(function (w) { return w.mastered; }).length;
    const list = state.wrong.filter(function (w) {
      if (ui.wrongTab === 'pending') return !w.mastered;
      if (ui.wrongTab === 'mastered') return w.mastered;
      return true;
    }).sort(function (a, b) { return (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0); });

    const seg = '<div class="segmented three">' + tabs.map(function (t) {
      return '<button class="seg-btn ' + (ui.wrongTab === t.id ? 'active' : '') + '" data-action="wrong-tab" data-tab="' + t.id + '">' + t.label + ' ' + (t.id === 'pending' ? pending : t.id === 'mastered' ? mastered : state.wrong.length) + '</button>';
    }).join('') + '</div>';

    let body;
    if (!list.length) {
      body = '<div class="empty-state"><div class="empty-icon">' + icon('sparkles', 34) + '</div><h2>' + (state.wrong.length ? '这里暂时是空的' : '还没有错题') + '</h2><p>' + (state.wrong.length ? '换个分类看看，或者去课程里再做一次随堂测。' : '去课程里做随堂测，答错的题会自动收进错题本，按“1天、3天、7天、14天”复做。') + '</p><a class="btn primary" href="#/courses">去课程</a></div>';
    } else {
      body = list.map(function (w) {
        const isSub = w.kind === 'subjective';
        const your = isSub ? (w.selfRate === 'half' ? '部分做对（自评）' : '没做对（自评）') : answerText(w);
        const right = correctText(w);
        return '<div class="wrong-card"><div class="wrong-top"><span class="chip">' + h(w.lessonTitle) + '</span><span class="status-pill ' + (w.mastered ? 'done' : 'current') + '">' + (w.mastered ? '已掌握' : '待巩固') + '</span></div>' +
          '<div class="wrong-q">' + h(w.q) + '</div>' +
          '<div class="wrong-answer bad"><span>' + (isSub ? '你的自评' : '你的答案') + '</span>' + h(your) + '</div>' +
          '<div class="wrong-answer good"><span>' + (isSub ? '参考答案' : '正确答案') + '</span>' + h(right) + '</div>' +
          '<div class="wrong-explain">' + h(w.explain) + '</div>' +
          renderAnswerDetail(w, w.id.replace(/^EXAM-/, '')) +
          '<div class="wrong-foot"><span class="muted small">已做 ' + (w.attempts || 1) + ' 次</span><button class="btn small primary" data-action="open-redo" data-id="' + h(w.id) + '">' + (isSub ? '重做大题' : '重做此题') + '</button></div></div>';
      }).join('');
    }

    return '<div class="screen">' + topHeader('错题', '答错自动收录 · 按错因复做') + seg +
      body + '</div>';
  }

  function renderMe() {
    const info = examInfo();
    const activeY = activePlanYear();
    const activeYD = getYearData(activeY);
    const done = completedLessons();
    const pendingWrong = state.wrong.filter(function (w) { return !w.mastered; }).length;
    const days = studyDays();
    const tasks = totalTasksDone(activePlanYear());
    const acc = quizAccuracy();

    const daysArr = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = iso(d);
      const log = state.studyLog[key] || { tasks: 0, lessons: 0, minutes: 0 };
      daysArr.push({ key: key, label: '日一二三四五六'[d.getDay()], value: (log.tasks || 0) + (log.lessons || 0) * 2, minutes: log.minutes || 0 });
    }
    const maxVal = Math.max.apply(null, daysArr.map(function (x) { return x.value; }).concat([1]));
    const hasChart = daysArr.some(function (x) { return x.value > 0; });
    const bars = daysArr.map(function (x) {
      const hgt = x.value ? Math.max(8, Math.round(x.value / maxVal * 64)) : 4;
      return '<div class="bar-col"><div class="bar-value">' + (x.value || '') + '</div><div class="bar-track"><i class="' + (x.value ? '' : 'zero') + '" style="height:' + hgt + 'px"></i></div><span>' + x.label + '</span></div>';
    }).join('');
    const chartHtml = hasChart ? '<div class="chart-card"><div class="bar-chart">' + bars + '</div></div>' : '<div class="chart-card"><div class="chart-empty">还没有学习记录。完成第一课或勾选今日任务后，这里会出现记录。</div></div>';
    const examDone = Object.keys(state.examResults || {}).length;

    return '<div class="screen">' + topHeader('我的', '学习进度保存在本机 · 可导出备份') +
      '<section class="profile-card"><div class="avatar">CPA</div><div class="profile-main"><h2>CPA 备考计划</h2><p>' + activeY + ' ' + h(activeYD.short) + ' · 已做试卷 ' + examDone + '/' + EXAMS.length + '</p><div class="hero-tags"><span class="pill blue">' + info.label + '</span><span class="pill gray">2027—2030 四年路线</span></div></div></section>' +
      '<section class="section"><div class="stat-grid four">' +
        '<div class="stat-card"><strong>' + days + '</strong><span>学习天数</span></div>' +
        '<div class="stat-card"><strong>' + tasks + '</strong><span>完成任务</span></div>' +
        '<div class="stat-card"><strong>' + done + '<small>/' + COURSE.length + '</small></strong><span>完成课程</span></div>' +
        '<div class="stat-card"><strong>' + acc + '<small>%</small></strong><span>测验正确率</span></div>' +
      '</div></section>' +
      '<section class="section"><div class="section-head"><h2>近 7 天</h2><span class="section-note">任务 + 课程</span></div>' + chartHtml + '</section>' +
      '<section class="section"><div class="section-head"><h2>外观与阅读</h2></div><div class="list-card settings">' +
        '<div class="setting-row"><div class="setting-main">' + icon('moon', 20) + '<span>外观</span></div><div class="segmented mini">' +
          ['auto', 'light', 'dark'].map(function (v) { return '<button class="seg-btn ' + (state.theme === v ? 'active' : '') + '" data-action="theme" data-val="' + v + '">' + ({ auto: '自动', light: '浅色', dark: '深色' })[v] + '</button>'; }).join('') +
        '</div></div>' +
        '<div class="setting-row"><div class="setting-main">' + icon('book', 20) + '<span>字号</span></div><div class="segmented mini">' +
          ['normal', 'large'].map(function (v) { return '<button class="seg-btn ' + (state.fontScale === v ? 'active' : '') + '" data-action="font" data-val="' + v + '">' + (v === 'normal' ? '标准' : '大') + '</button>'; }).join('') +
        '</div></div>' +
      '</div></section>' +
      '<section class="section"><div class="section-head"><h2>学习数据</h2></div><div class="list-card settings">' +
        '<button class="setting-row as-btn" data-action="export"><div class="setting-main">' + icon('download', 20) + '<span>导出学习数据</span></div><span class="setting-tail">JSON 备份' + icon('chevronRight', 16) + '</span></button>' +
        '<button class="setting-row as-btn" data-action="import"><div class="setting-main">' + icon('upload', 20) + '<span>导入学习数据</span></div><span class="setting-tail">恢复进度' + icon('chevronRight', 16) + '</span></button>' +
        '<button class="setting-row as-btn danger" data-action="open-reset"><div class="setting-main">' + icon('trash', 20) + '<span>重置学习进度</span></div><span class="setting-tail">' + icon('chevronRight', 16) + '</span></button>' +
        '<input type="file" id="importFile" accept="application/json,.json" hidden>' +
      '</div></section>' +
      '<section class="section"><div class="section-head"><h2>更多</h2></div><div class="list-card settings">' +
        '<button class="setting-row as-btn" data-action="open-install"><div class="setting-main">' + icon('share', 20) + '<span>安装到主屏幕</span></div><span class="setting-tail">像 App 一样打开' + icon('chevronRight', 16) + '</span></button>' +
        '<button class="setting-row as-btn" data-action="open-about"><div class="setting-main">' + icon('info', 20) + '<span>关于 CPA 随身学</span></div><span class="setting-tail">v' + APP_VERSION + icon('chevronRight', 16) + '</span></button>' +
      '</div></section>' +
      '<p class="foot-note">进度保存在本机浏览器，清除浏览器数据或更换设备会丢失。建议每周导出一次备份；需要手机和电脑同步可再接入云同步。</p>' +
      '</div>';
  }

  function renderSheet() {
    if (ui.redo) {
      const w = state.wrong.find(function (x) { return x.id === ui.redo.id; });
      if (!w) { ui.redo = null; return ''; }
      if (w.kind === 'subjective') {
        let body = '<p class="eyebrow">' + h(w.lessonTitle) + '</p><div class="redo-q">' + h(w.q) + '</div>' +
          '<textarea class="exam-textarea" data-redo-text placeholder="重新写一遍关键步骤和分录，再对照参考答案">' + h(ui.redo.text || '') + '</textarea>';
        if (!ui.redo.showAnswer) {
          body += '<div class="sheet-actions"><button class="btn ghost" data-action="close-sheet">关闭</button><button class="btn primary" data-action="redo-show-answer">查看参考答案</button></div>';
        } else {
          body += '<div class="model-answer"><div class="model-label">参考答案</div><ol class="example-steps">' + (w.steps || []).map(function (s) { return '<li>' + h(s) + '</li>'; }).join('') + '</ol><div class="model-final"><span>结论</span>' + h(w.model || '') + '</div></div>' +
            '<div class="self-rate"><span>这次做对了吗</span><button class="rate-btn" data-action="redo-self" data-rate="full">独立做对</button><button class="rate-btn" data-action="redo-self" data-rate="zero">还没掌握</button></div>' +
            '<div class="sheet-actions"><button class="btn ghost" data-action="close-sheet">关闭</button></div>';
        }
        return '<div class="sheet-backdrop" data-action="close-sheet"></div><div class="sheet"><div class="sheet-grab"></div><div class="sheet-head"><h2>重做大题</h2><button class="icon-btn" data-action="close-sheet">' + icon('close', 20) + '</button></div><div class="sheet-body">' + body + '</div></div>';
      }
      const opts = w.options.map(function (opt, oi) {
        let cls = 'quiz-opt';
        if (ui.redo.checked && oi === w.answer) cls += ' correct';
        if (ui.redo.checked && oi === ui.redo.selected && oi !== w.answer) cls += ' wrong';
        return '<button class="' + cls + '" data-action="redo-answer" data-opt="' + oi + '" ' + (ui.redo.checked ? 'disabled' : '') + '><span class="opt-letter">' + String.fromCharCode(65 + oi) + '</span><span>' + h(opt) + '</span></button>';
      }).join('');
      const feedback = ui.redo.checked ? '<div class="quiz-feedback ' + (ui.redo.selected === w.answer ? 'ok' : 'bad') + '"><strong>' + (ui.redo.selected === w.answer ? '答对了，已标记为已掌握' : '还是不对，再看一遍解析') + '</strong><p>' + h(w.explain) + '</p></div>' : '';
      return '<div class="sheet-backdrop" data-action="close-sheet"></div><div class="sheet"><div class="sheet-grab"></div><div class="sheet-head"><h2>重做此题</h2><button class="icon-btn" data-action="close-sheet">' + icon('close', 20) + '</button></div><div class="sheet-body"><p class="eyebrow">' + h(w.lessonTitle) + '</p><div class="redo-q">' + h(w.q) + '</div>' + opts + feedback + '<div class="sheet-actions"><button class="btn ghost" data-action="close-sheet">关闭</button>' + (ui.redo.checked ? '<button class="btn primary" data-action="redo-again">再试一次</button>' : '') + '</div></div></div>';
    }
    if (ui.sheet === 'install') {
      return '<div class="sheet-backdrop" data-action="close-sheet"></div><div class="sheet"><div class="sheet-grab"></div><div class="sheet-head"><h2>安装到主屏幕</h2><button class="icon-btn" data-action="close-sheet">' + icon('close', 20) + '</button></div><div class="sheet-body"><div class="install-steps">' +
        '<div class="install-step"><span class="step-num">1</span><div><strong>iPhone / iPad（Safari）</strong><p>打开本页，点底部“分享”按钮，选择“添加到主屏幕”，再点“添加”。</p></div></div>' +
        '<div class="install-step"><span class="step-num">2</span><div><strong>Android（Chrome / Edge）</strong><p>点右上角菜单，选择“安装应用”或“添加到主屏幕”。</p></div></div>' +
        '<div class="install-step"><span class="step-num">3</span><div><strong>电脑</strong><p>Chrome / Edge 地址栏右侧会出现安装图标，点击即可像桌面软件一样打开。</p></div></div>' +
        '</div><p class="muted small">安装后支持离线打开，学习进度保存在本机。</p><div class="sheet-actions"><button class="btn primary" data-action="close-sheet">知道了</button></div></div></div>';
    }
    if (ui.sheet === 'reset') {
      return '<div class="sheet-backdrop" data-action="close-sheet"></div><div class="sheet"><div class="sheet-grab"></div><div class="sheet-head"><h2>重置学习进度</h2><button class="icon-btn" data-action="close-sheet">' + icon('close', 20) + '</button></div><div class="sheet-body"><p>将清除：课程完成记录、随堂测得分、错题本、36 周任务勾选、学习天数与偏好设置。</p><p class="danger-text">此操作不可撤销。建议先导出备份。</p><div class="sheet-actions"><button class="btn ghost" data-action="close-sheet">取消</button><button class="btn danger" data-action="confirm-reset">确认重置</button></div></div></div>';
    }
    if (ui.sheet === 'about') {
      return '<div class="sheet-backdrop" data-action="close-sheet"></div><div class="sheet"><div class="sheet-grab"></div><div class="sheet-head"><h2>关于 CPA 随身学</h2><button class="icon-btn" data-action="close-sheet">' + icon('close', 20) + '</button></div><div class="sheet-body"><div class="about-logo">CPA</div><p><strong>CPA 随身学 v' + APP_VERSION + '</strong></p><p>面向首次报考、有会计基础的考生，内置零基础 10 节课、10 张课程导图、7 张六科地图、2027—2030 四年逐周计划、17 套试卷（每题含详细解析、知识点定位与评分点）、B站老师推荐、73 个知识点与错题本。</p><p>试卷中的题目为参照往年 CPA 考点与题型的新编/改编题，不是官方原题；2027 年大纲与新版教材预计 2027 年 3 月前后发布，届时需要核对变化。2028—2030 考试日期待官方公告。</p><p class="muted small">本软件是学习辅助工具，不提供官方真题，不承诺考试结果。</p><div class="sheet-actions"><button class="btn primary" data-action="close-sheet">关闭</button></div></div></div>';
    }
    return '';
  }

  function renderTabbar(active) {
    const tabs = [
      { id: 'today', label: '今日', icon: 'sun' },
      { id: 'courses', label: '课程', icon: 'book' },
      { id: 'plan', label: '计划', icon: 'calendar' },
      { id: 'wrong', label: '错题', icon: 'flag' },
      { id: 'me', label: '我的', icon: 'user' }
    ];
    return tabs.map(function (t) {
      return '<a class="tab ' + (active === t.id ? 'active' : '') + '" href="#/' + t.id + '">' + icon(t.icon, 23) + '<span>' + t.label + '</span></a>';
    }).join('');
  }

  function render(preserveScroll) {
    const route = getRoute();
    const routeKey = route.name + '/' + route.param;
    const prevScroll = view.scrollTop;
    const onExam = route.name === 'exam' && ui.exam && ui.exam.id === route.param;
    if (!onExam && ui.exam) { stopExamTimer(); ui.exam = null; }
    let html = '';
    let active = route.name;
    if (route.name === 'today') html = renderToday();
    else if (route.name === 'courses') html = renderCourses();
    else if (route.name === 'exams') { ui.segment = 'exams'; html = renderCourses(); active = 'courses'; }
    else if (route.name === 'plan') html = renderPlan();
    else if (route.name === 'wrong') html = renderWrong();
    else if (route.name === 'me') html = renderMe();
    else if (route.name === 'lesson') { html = renderLesson(route.param); active = 'courses'; }
    else if (route.name === 'exam') { html = renderExam(route.param); active = 'courses'; }
    else html = renderToday();

    view.innerHTML = html;
    const hideTab = route.name === 'lesson' || route.name === 'exam';
    tabbar.innerHTML = hideTab ? '' : renderTabbar(active);
    tabbar.style.display = hideTab ? 'none' : '';
    sheetRoot.innerHTML = renderSheet();
    applyPrefs();
    if (route.name === 'exam') updateExamTimer();

    if (preserveScroll && routeKey === lastRouteKey) view.scrollTop = prevScroll;
    else view.scrollTop = 0;
    lastRouteKey = routeKey;

    const input = document.getElementById('knowledgeSearch');
    if (input) {
      input.value = ui.search;
      if (ui.search) filterKnowledge(ui.search);
    }
  }

  function filterKnowledge(q) {
    const query = (q || '').trim().toLowerCase();
    let visible = 0;
    document.querySelectorAll('.knowledge-item').forEach(function (el) {
      const text = (el.getAttribute('data-search') || '').toLowerCase();
      const show = !query || text.indexOf(query) >= 0;
      el.classList.toggle('hidden', !show);
      if (show) visible++;
    });
    const empty = document.getElementById('knowledgeEmpty');
    if (empty) empty.classList.toggle('hidden', visible > 0);
    const count = document.getElementById('knowledgeCount');
    if (count) {
      const total = document.querySelectorAll('.knowledge-item').length;
      count.textContent = query ? visible + ' / ' + total + ' 个知识点' : total + ' 个知识点';
    }
  }

  function answerLesson(lessonId, qIndex, optIndex) {
    const lesson = COURSE.find(function (l) { return l.id === lessonId; });
    if (!lesson) return;
    const qs = ui.quiz[lessonId] || (ui.quiz[lessonId] = { answers: {}, checked: {} });
    if (qs.checked[qIndex]) return;
    qs.answers[qIndex] = optIndex;
    qs.checked[qIndex] = true;
    const q = lesson.quiz[qIndex];
    const correct = optIndex === q.answer;
    recordWrong(lesson, qIndex, optIndex, correct);
    if (Object.keys(qs.checked).length === lesson.quiz.length) {
      const score = Object.keys(qs.answers).filter(function (i) { return qs.answers[i] === lesson.quiz[Number(i)].answer; }).length;
      completeLesson(lesson, score);
    }
    save();
    render(true);
  }

  function recordWrong(lesson, qIndex, optIndex, correct) {
    const id = lesson.id + '-Q' + (qIndex + 1);
    const q = lesson.quiz[qIndex];
    const existing = state.wrong.find(function (w) { return w.id === id; });
    if (existing) {
      existing.selected = optIndex;
      existing.mastered = correct;
      existing.attempts = (existing.attempts || 1) + 1;
      existing.updatedAt = Date.now();
      return;
    }
    if (!correct) {
      state.wrong.unshift({
        id: id, lessonId: lesson.id, lessonTitle: lesson.title, qIndex: qIndex,
        q: q.q, options: q.options, answer: q.answer, explain: q.explain,
        selected: optIndex, mastered: false, attempts: 1, createdAt: Date.now(), updatedAt: Date.now()
      });
    }
  }

  function completeLesson(lesson, score) {
    const prev = state.lessonProgress[lesson.id];
    const first = !prev || !prev.completed;
    state.lessonProgress[lesson.id] = {
      completed: true, score: score, total: lesson.quiz.length,
      at: Date.now()
    };
    state.lastLesson = lesson.id;
    if (first) addLog(todayISO(), { minutes: lesson.minutes, lessons: 1 });
  }

  function resetQuiz(lessonId) {
    ui.quiz[lessonId] = { answers: {}, checked: {} };
    render(true);
  }

  function openRedo(id) {
    const w = state.wrong.find(function (x) { return x.id === id; });
    if (w && w.kind === 'subjective') ui.redo = { id: id, kind: 'subjective', text: '', showAnswer: false };
    else ui.redo = { id: id, selected: null, checked: false };
    sheetRoot.innerHTML = renderSheet();
  }

  function redoShowAnswer() {
    if (!ui.redo) return;
    ui.redo.showAnswer = true;
    sheetRoot.innerHTML = renderSheet();
  }

  function redoSubjectiveRate(rate) {
    if (!ui.redo) return;
    const w = state.wrong.find(function (x) { return x.id === ui.redo.id; });
    if (!w) return;
    w.selfRate = rate;
    w.mastered = rate === 'full';
    w.attempts = (w.attempts || 1) + 1;
    w.updatedAt = Date.now();
    save();
    ui.redo = null;
    sheetRoot.innerHTML = '';
    if (getRoute().name === 'wrong') render(true);
    toast(rate === 'full' ? '已标记为已掌握' : '已放回待巩固，过两天再练');
  }

  function answerRedo(optIndex) {
    if (!ui.redo || ui.redo.checked) return;
    const w = state.wrong.find(function (x) { return x.id === ui.redo.id; });
    if (!w || w.kind === 'subjective') return;
    ui.redo.selected = optIndex;
    ui.redo.checked = true;
    const correct = optIndex === w.answer;
    w.selected = optIndex;
    w.mastered = correct;
    w.attempts = (w.attempts || 1) + 1;
    w.updatedAt = Date.now();
    save();
    sheetRoot.innerHTML = renderSheet();
    if (getRoute().name === 'wrong') render(true);
  }

  function examAnswer(qid, optIndex) {
    if (!ui.exam || ui.exam.submitted) return;
    ui.exam.answers[qid] = optIndex;
    render(true);
  }

  function examMulti(qid, optIndex) {
    if (!ui.exam || ui.exam.submitted) return;
    let cur = Array.isArray(ui.exam.answers[qid]) ? ui.exam.answers[qid].slice() : [];
    const i = cur.indexOf(optIndex);
    if (i >= 0) cur.splice(i, 1);
    else cur.push(optIndex);
    cur.sort(function (a, b) { return a - b; });
    ui.exam.answers[qid] = cur;
    render(true);
  }

  function exportData() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'cpa-study-backup-' + todayISO() + '.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    toast('已导出学习数据');
  }

  function importData(file) {
    const reader = new FileReader();
    reader.onload = function () {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!parsed || typeof parsed !== 'object' || !parsed.lessonProgress) throw new Error('bad');
        if (!window.confirm('导入将覆盖当前学习进度，确认继续？')) return;
        state = Object.assign(defaultState(), parsed, {
          lessonProgress: parsed.lessonProgress || {},
          wrong: Array.isArray(parsed.wrong) ? parsed.wrong : [],
          planChecks: parsed.planChecks || {},
          studyLog: parsed.studyLog || {}
        });
        save();
        render();
        toast('已导入学习数据');
      } catch (e) {
        toast('文件格式不正确，导入失败');
      }
    };
    reader.readAsText(file, 'utf-8');
  }

  let toastTimer = null;
  function toast(msg) {
    let el = document.getElementById('toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'toast';
      el.className = 'toast';
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 1900);
  }

  // Event delegation.
  document.addEventListener('click', function (e) {
    const el = e.target.closest('[data-action]');
    if (!el) return;
    const action = el.getAttribute('data-action');
    if (action === 'toggle-task') { toggleTask(el.getAttribute('data-key')); }
    else if (action === 'segment') { ui.segment = el.getAttribute('data-seg'); render(); }
    else if (action === 'plan-year') { ui.planYear = el.getAttribute('data-year'); ui.openWeek = undefined; render(); }
    else if (action === 'map-mode') { ui.mapMode = el.getAttribute('data-val'); render(); }
    else if (action === 'subject') { ui.subject = el.getAttribute('data-code'); ui.search = ''; render(); }
    else if (action === 'answer') { answerLesson(el.getAttribute('data-lesson'), Number(el.getAttribute('data-q')), Number(el.getAttribute('data-opt'))); }
    else if (action === 'exam-answer') { examAnswer(el.getAttribute('data-qid'), Number(el.getAttribute('data-opt'))); }
    else if (action === 'exam-multi') { examMulti(el.getAttribute('data-qid'), Number(el.getAttribute('data-opt'))); }
    else if (action === 'exam-submit') { submitExam(); }
    else if (action === 'exam-retry') { retryExam(); }
    else if (action === 'self-rate') { rateExam(el.getAttribute('data-qid'), el.getAttribute('data-rate')); }
    else if (action === 'redo-show-answer') { redoShowAnswer(); }
    else if (action === 'redo-self') { redoSubjectiveRate(el.getAttribute('data-rate')); }
    else if (action === 'reset-quiz') { resetQuiz(el.getAttribute('data-lesson')); }
    else if (action === 'wrong-tab') { ui.wrongTab = el.getAttribute('data-tab'); render(); }
    else if (action === 'open-redo') { openRedo(el.getAttribute('data-id')); }
    else if (action === 'redo-answer') { answerRedo(Number(el.getAttribute('data-opt'))); }
    else if (action === 'redo-again') { if (ui.redo) { ui.redo.selected = null; ui.redo.checked = false; sheetRoot.innerHTML = renderSheet(); } }
    else if (action === 'close-sheet') { ui.redo = null; ui.sheet = null; sheetRoot.innerHTML = ''; }
    else if (action === 'theme') { state.theme = el.getAttribute('data-val'); save(); applyPrefs(); render(true); }
    else if (action === 'font') { state.fontScale = el.getAttribute('data-val'); save(); applyPrefs(); render(true); }
    else if (action === 'export') { exportData(); }
    else if (action === 'import') { const f = document.getElementById('importFile'); if (f) f.click(); }
    else if (action === 'open-reset') { ui.sheet = 'reset'; sheetRoot.innerHTML = renderSheet(); }
    else if (action === 'confirm-reset') { state = defaultState(); save(); ui.sheet = null; ui.redo = null; ui.quiz = {}; sheetRoot.innerHTML = ''; navigate('#/today'); render(); toast('已重置学习进度'); }
    else if (action === 'open-install') { ui.sheet = 'install'; sheetRoot.innerHTML = renderSheet(); }
    else if (action === 'open-about') { ui.sheet = 'about'; sheetRoot.innerHTML = renderSheet(); }
  });

  document.addEventListener('change', function (e) {
    if (e.target && e.target.id === 'importFile' && e.target.files && e.target.files[0]) {
      importData(e.target.files[0]);
      e.target.value = '';
    }
  });

  document.addEventListener('input', function (e) {
    if (e.target && e.target.id === 'knowledgeSearch') {
      ui.search = e.target.value;
      filterKnowledge(ui.search);
    }
    if (e.target && e.target.dataset && e.target.dataset.examText && ui.exam) {
      ui.exam.answers[e.target.dataset.examText] = e.target.value;
    }
    if (e.target && e.target.dataset && e.target.dataset.redoText && ui.redo) {
      ui.redo.text = e.target.value;
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && (ui.redo || ui.sheet)) {
      ui.redo = null; ui.sheet = null; sheetRoot.innerHTML = '';
    }
  });

  document.addEventListener('toggle', function (e) {
    if (!e.target || !e.target.isConnected) return;
    if (e.target.classList && e.target.classList.contains('week-card')) {
      const n = Number(e.target.getAttribute('data-week'));
      const year = e.target.getAttribute('data-year') || '2027';
      const key = year + '-' + n;
      if (e.target.open) ui.openWeek = key;
      else if (ui.openWeek === key) ui.openWeek = '';
    }
  }, true);

  window.addEventListener('hashchange', function () { render(); });

  function updateClock() {
    if (!statusTime) return;
    const d = new Date();
    statusTime.textContent = d.getHours() + ':' + pad(d.getMinutes());
  }

  // Service worker for offline use.
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js').catch(function () {});
    });
  }

  updateClock();
  setInterval(updateClock, 30000);
  if (!location.hash) location.hash = '#/today';
  render();
})();
