/* 資料來源層：MockHub（內建模擬）與 LiveSource（真實 O-RAN 後端）輸出同一種狀態快照。 */
(function () {
  'use strict';

  class Emitter {
    constructor() { this._h = {}; }
    on(ev, fn) { (this._h[ev] = this._h[ev] || []).push(fn); return this; }
    emit(ev, data) { (this._h[ev] || []).forEach(fn => fn(data)); }
  }

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const STAGES = ['trigger', 'train', 'evaluate', 'registry', 'deploy', 'observe'];
  const RULES = ['range', 'missing', 'time', 'dup', 'schema'];
  // 各階段長度（tick 數），由 config.stageSeconds 換算；train = 載入（權重 + 資料集進 GPU 記憶體）+ 訓練
  let DUR = { trigger: 6, load: 10, finetune: 18, retrain: 36, evaluate: 14, registry: 8, deploy: 12, observe: 14 };
  function setDurations(cfg) {
    const sec = cfg.stageSeconds || {}, tk = (cfg.tickMs || 200) / 1000;
    Object.keys(DUR).forEach(k => { if (sec[k] != null) DUR[k] = Math.max(2, Math.round(sec[k] / tk)); });
  }
  const durOf = (stage, kind) => (stage === 'train' ? DUR.load + DUR[kind === 'finetune' ? 'finetune' : 'retrain'] : DUR[stage]);

  /* 指標定義 = 基本指標 + 用例預設指標 + 使用者自訂指標 */
  function metricDefs(cfg, uc, custom) {
    const u = cfg.useCases.find(x => x.id === uc);
    return cfg.baseMetrics
      .map(m => (m.id === 'perf' ? Object.assign({}, m, { name: u.metric }) : m))
      .concat(u.metrics || [], custom || []);
  }
  /* 特徵定義（之後由後端提供） */
  /* 一個應用的模型要部署到哪些位置：它所有 app 所在的位置（沒有 app 時用第一個位置） */
  function positionsOf(cfg, u) {
    const ids = [];
    (u.apps || []).forEach(id => { const a = cfg.apps.find(x => x.id === id); if (a && a.position && !ids.includes(a.position)) ids.push(a.position); });
    if (!ids.length && cfg.positions.length) ids.push(cfg.positions[0].id);
    return cfg.positions.filter(p => ids.includes(p.id));
  }
  const FE_DEFAULT = ['mean', 'lag'], FE_COMBO = ['cross', 'time'];
  const feOf = (u, key) => (u.fe && u.fe[key]) || (key === '_' ? FE_COMBO : FE_DEFAULT);
  function featureDefs(cfg, uc) {
    const u = cfg.useCases.find(x => x.id === uc), k = u.kpis, f = [];
    k.forEach(id => feOf(u, id).forEach(op => {
      const o = cfg.featureOps.find(x => x.id === op);
      if (o) f.push({ name: id + ' · ' + o.label, from: [id], op });
    }));
    const g = feOf(u, '_');
    if (g.includes('cross') && k.length > 1) f.push({ name: k[0] + ' × ' + k[1], from: [k[0], k[1]], op: 'cross' });
    if (g.includes('time')) f.push({ name: 'hour · sin / cos', from: ['TIME'], op: 'time' });
    return f;
  }
  /* 勾選 / 取消某個欄位的轉換（key = KPI id，'_' = 組合特徵）；至少 1 個、最多 10 個特徵 */
  function toggleFeature(cfg, u, key, op, on) {
    const before = JSON.stringify(u.fe || {});
    u.fe = u.fe || {};
    u.fe[key] = feOf(u, key).filter(x => x !== op);
    if (on) u.fe[key].push(op);
    const n = featureDefs(cfg, u.id).length;
    if (n < 1 || n > 18) { u.fe = JSON.parse(before); return false; }
    return true;
  }
  const ucStore = {
    load() { try { return JSON.parse(localStorage.getItem('aiml.usecases')); } catch (e) { return null; } },
    save(list) { try { localStorage.setItem('aiml.usecases', JSON.stringify(list)); } catch (e) { /* ignore */ } }
  };
  /* 由 collect（介面 → 資料項目）推導出 kpis / kpiIf / dataIf；也相容舊格式 */
  function normalizeUc(cfg, u) {
    const ifs = Object.keys(cfg.interfaces);
    if (!u.collect) u.collect = { [ifs.includes(u.dataIf) ? u.dataIf : 'O1']: (u.kpis || []).slice() };
    if (!u.apps) u.apps = cfg.apps.filter(a => a.type === (u.host || 'rApp')).slice(0, 1).map(a => a.id);
    u.kpis = []; u.kpiIf = {};
    ifs.forEach(i => (u.collect[i] || []).forEach(k => { if (!u.kpiIf[k]) { u.kpiIf[k] = i; u.kpis.push(k); } }));
    u.dataIf = ifs.filter(i => (u.collect[i] || []).length).join(' · ');
    if (u.fresh == null) u.fresh = /^uc/.test(u.id || '');                     // 使用者自己建立的情境
    if (!u.deid) u.deid = {};
    (cfg.deid ? cfg.deid.fields : []).forEach(f => { if (!u.deid[f.id]) u.deid[f.id] = f.def; });   // 去識別化：每個識別欄位的處理方式
    if (!u.sources || !u.sources.length) u.sources = [cfg.sources[0].id];      // 部署環境：這個情境服務哪些 RAN
    if (!u.model) u.model = { name: 'MLP', params: '21k', layers: [['Input', 'features'], ['Dense', 64], ['Dense', 32], ['Output', 1]] };
    if (!u.benefit) {                       // 未指定網路成效時，以第一個收集的 KPI 代表
      const k = u.kpis[0], d = cfg.kpis[k] || { base: 50, unit: '' };
      u.benefit = { name: k || 'KPI', unit: d.unit || '', dir: 'up', base: d.base, best: d.base * 1.2 };
    }
    return u;
  }
  function restoreUseCases(cfg) {
    const saved = ucStore.load();
    if (Array.isArray(saved) && saved.length) { cfg.useCases.length = 0; saved.forEach(u => cfg.useCases.push(u)); }
    cfg.useCases.forEach(u => normalizeUc(cfg, u));
  }
  function toggleCollect(cfg, u, ifc, k, on) {
    const before = JSON.stringify(u.collect);
    const list = (u.collect[ifc] = (u.collect[ifc] || []).filter(x => x !== k));
    if (on) list.push(k);
    normalizeUc(cfg, u);
    if (!u.kpis.length) { u.collect = JSON.parse(before); normalizeUc(cfg, u); return false; }
    return true;
  }
  const stamp = d => { const p = n => String(n).padStart(2, '0'); return p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes()); };
  const hex7 = () => Math.floor(Math.random() * 0xfffffff).toString(16).padStart(7, '0');
  const active = cfg => cfg.useCases.filter(u => !u.archived);
  function rng(seed) {
    let a = seed >>> 0;
    return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  const customStore = {
    load(uc) { try { return JSON.parse(localStorage.getItem('aiml.metrics.' + uc)) || []; } catch (e) { return []; } },
    save(uc, list) { try { localStorage.setItem('aiml.metrics.' + uc, JSON.stringify(list)); } catch (e) { /* ignore */ } }
  };

  /* ---------------- 單一（來源組合 × 用例）的模擬 ---------------- */
  class MockSource extends Emitter {
    constructor(cfg, opts) {
      super();
      this.cfg = cfg;
      this.opts = opts;                 // { sources:[def], useCase:def, defs, wait }
      this.hist = [];
      this.marks = [];
      // 使用者新建的情境從 v1 開始（只有第一次訓練的模型與資料集）；內建情境已經跑過三版
      const N = opts.useCase.fresh ? 1 : 3;
      this.lineage = Array.from({ length: N }, (_, i) => ({ v: i + 1, kind: 'base' }));
      const uName = opts.useCase.name.zh || opts.useCase.name;
      // 資料集名稱：情境 + 第幾份 + 用途（初始 / 微調 / 重訓）與觸發原因，不用時間當名字
      const KN = { base: '初始', finetune: '微調', retrain: '重訓' };
      this.dsShort = (ver, kind) => '#' + ver + ' · ' + (KN[kind] || kind);
      this.dsName = (ver, kind, why) => uName + ' ' + this.dsShort(ver, kind) + (why ? '（' + why + '）' : '');
      this.datasets = Array.from({ length: N }, (_, i) => ({
        ver: i + 1, name: this.dsName(i + 1, 'base'), short: this.dsShort(i + 1, 'base'),
        rows: 180000 + Math.round(Math.random() * 60000), model: i + 1, kind: 'base'
      }));
      this.models = [['retrain', null, 0.941, 0.262], ['finetune', 1, 0.948, 0.247], ['retrain', null, 0.955, 0.231]].slice(3 - N).map((m, i) => ({
        v: i + 1, kind: N === 1 ? 'retrain' : m[0], parent: N === 1 ? null : m[1], base: i || null, state: i === N - 1 ? 'deployed' : 'archived',
        dataset: i + 1, acc: m[2], loss: m[3], commit: hex7(),
        created: stamp(new Date(Date.now() - (N - i) * 7 * 3600000)), size: '4.2 MB'
      }));
      this.gpu = [0, 1].map(() => ({ util: 0.01, mem: 0.4, temp: 36, n: 0 }));
      this.last = null;
      this.job = null;
      this.evalInfo = null;
      this.dep = null;
      this.depHist = this.models.slice(-2).map(m => ({ v: m.v, result: 'confirmed' }));
      this.notice = null;
      this.escalate = false;
      this.force = {};
      this.events = this.models.map((m, i) => ({
        t: stamp(new Date(Date.now() - (this.models.length - i) * 5400e3)),
        kind: m.kind, reason: i === 1 ? 'drift' : 'perf', target: m.v, result: 'deployed',
        base: i || null, dataset: i + 1, candAcc: m.acc
      }));
      this.hostStat = {};
      this.ben = this.models.map(m => ({ v: m.v, sum: this._ben(m.acc), n: 1 }));
      this.speed = 1;
      this.paused = false;
      this.auto = !!cfg.autoDrift;
      this.thr = {};
      this.rt = {};                     // 重訓線（絕對值），可與微調門檻分開調整
      this.vals = {};
      this.s = {
        t: 0, ref: 0, live: 0, target: 0, sigma: 0.6, acc: 0.955,
        deployed: N, latest: N, datasetVer: N,
        run: null, cooldown: 0, below: 0, deep: 0, healthy: 0,
        autoWait: opts.wait || 45, recent: []
      };
      this.setDefs(opts.defs);
    }

    setDefs(defs) {
      this.defs = defs;
      defs.forEach(d => {
        if (d.threshold == null) return;
        if (!(d.id in this.thr)) this.thr[d.id] = d.threshold;
        if (!(d.id in this.rt)) this.rt[d.id] = d.dir === 'up' ? d.threshold - d.gap : d.threshold + d.gap;
      });
    }

    start() {
      const auto = this.auto;
      this.auto = false;
      for (let i = 0; i < 180; i++) this._tick();
      this.auto = auto;
      this._loop();
    }
    stop() { this._stopped = true; clearTimeout(this._timer); }
    _loop() {
      clearTimeout(this._timer);
      if (this._stopped) return;
      this._timer = setTimeout(() => {
        if (!this.paused) this._tick();
        this._loop();
      }, this.cfg.tickMs / this.speed);
    }

    setSpeed(v) { this.speed = v; this._loop(); }
    setPaused(p) { this.paused = p; }
    setAuto(a) { this.auto = a; this.s.healthy = 0; }
    setRetrain(id, v) {
      const d = this.defs.find(x => x.id === id), T = this.thr[id];
      if (!d || T == null) return;
      this.rt[id] = d.dir === 'up' ? Math.min(v, T) : Math.max(v, T);       // 重訓線不能越過微調門檻
      this.last = this._build();
      this.emit('state', this.last);
    }
    setThreshold(id, v) {
      const d = this.defs.find(x => x.id === id);
      if (d && this.rt[id] != null) v = d.dir === 'up' ? Math.max(v, this.rt[id]) : Math.min(v, this.rt[id]);
      this.thr[id] = v;
      this.last = this._build();
      this.emit('state', this.last);
    }

    injectDrift(level) {
      const s = this.s;
      const mag = level === 'severe' ? 1.5 + Math.random() * 0.4 : 0.62 + Math.random() * 0.16;
      let dir = Math.random() < 0.5 ? -1 : 1;
      if (Math.abs(s.ref + dir * mag) > 2.1) dir = -dir;
      s.target = s.ref + dir * mag;
      s.healthy = 0;
    }

    // 網路成效：模型越準，RAN 端的效益指標越接近 best（無 AI 時為 base）
    _ben(acc) {
      const B = this.opts.useCase.benefit;
      return B.base + (B.best - B.base) * clamp((acc - 0.62) / 0.335, 0, 1);
    }
    _event(result) { const e = this.events[this.events.length - 1]; if (e) e.result = result; }

    trigger(kind, reason, rule) {
      const s = this.s;
      if (s.run) return;
      s.datasetVer++;
      const ft = kind === 'finetune';
      const hex = hex7();
      this.job = {
        id: 'job-' + (1000 + s.datasetVer), kind, status: 'running', reason: reason || 'manual',
        dataset: s.datasetVer, base: s.deployed, target: s.latest + 1,
        code: {
          repo: 'models/' + this.opts.useCase.id, commit: hex, entry: 'train.py',
          args: ft ? '--mode finetune --lr 1e-4 --freeze backbone' : '--mode full --lr 1e-3 --warmup 2'
        },
        epoch: 0, epochs: ft ? 8 : 30, loss: [], valLoss: [], lr: ft ? 1e-4 : 1e-3, gpus: ft ? 1 : 2,
        log: []
      };
      const whyDef = this.defs.find(d => d.id === reason), whyNm = whyDef ? (whyDef.name && whyDef.name.zh) || whyDef.name || reason : '手動';
      this.datasets.push({ ver: s.datasetVer, name: this.dsName(s.datasetVer, kind, whyNm), short: this.dsShort(s.datasetVer, kind), rows: 180000 + Math.round(Math.random() * 80000), model: null, kind });
      if (this.datasets.length > 40) this.datasets.shift();
      this.job.datasetName = this.datasets[this.datasets.length - 1].name;
      s.run = { kind, stage: 'trigger', n: 0, baseAcc: s.acc, candAcc: null, target: s.latest + 1 };
      if (kind === 'retrain') this.escalate = false;
      const why = reason || 'manual';
      this.events.push({
        t: stamp(new Date()), kind, reason: why, target: s.latest + 1, result: 'running', stage: 'trigger',
        rule: rule || 'manual', rows: this.datasets[this.datasets.length - 1].rows, epochs: this.job.epochs,
        base: s.deployed, dataset: s.datasetVer, baseAcc: s.acc,
        trig: this.thr[why] != null ? { value: this.vals[why], threshold: this.thr[why] } : null
      });
      if (this.events.length > 12) this.events.shift();
      s.below = s.deep = 0;
      const rows = this.datasets[this.datasets.length - 1].rows;
      this._log('load dataset "' + this.job.datasetName + '" · ' + rows.toLocaleString('en-US') + ' rows');
    }

    _log(line) {
      const j = this.job;
      j.log.push(line);
      if (j.log.length > 4) j.log.shift();
    }
    _epochs(upTo) {
      const j = this.job, ft = j.kind === 'finetune';
      const L0 = ft ? 0.42 : 1.6, fl = ft ? 0.2 : 0.19;
      while (j.epoch < upTo) {
        j.epoch++;
        const l = fl + (L0 - fl) * Math.exp(-j.epoch / (j.epochs / 4)) + (Math.random() - 0.5) * 0.02;
        const v = l * 1.08 + 0.015 + (Math.random() - 0.5) * 0.02;
        j.loss.push(l); j.valLoss.push(v);
        this._log('epoch ' + String(j.epoch).padStart(2, ' ') + '/' + j.epochs + '  loss ' + l.toFixed(3) + '  val ' + v.toFixed(3) + '  lr ' + j.lr.toExponential(0));
      }
    }

    _accFor(d) { return 0.62 + 0.335 * Math.exp(-(d * d) / 1.2); }
    _err() { return clamp((0.955 - this.s.acc) / 0.335, 0, 1); }

    _values() {
      const e = this._err(), v = {};
      this.defs.forEach(d => {
        if (d.id === 'perf') { v.perf = this.s.acc * 100; return; }
        const span = d.bad - d.good;
        const noise = (Math.random() - 0.5) * (d.noise != null ? d.noise : Math.abs(span) * 0.03);
        v[d.id] = d.good + span * e * (d.sens != null ? d.sens : 1) + noise;
        if (d.min != null) v[d.id] = Math.max(d.min, v[d.id]);
      });
      this.vals = v;
    }

    _levels() {
      let breach = false, deep = false, why = null;
      this.defs.forEach(d => {
        const T = this.thr[d.id];
        if (!d.trigger || T == null) return;
        const v = this.vals[d.id], up = d.dir === 'up';
        const rl = this.rt[d.id];
        if (up ? v < T : v > T) { breach = true; why = why || d.id; }
        if (up ? v < rl : v > rl) deep = true;
      });
      return { breach, deep, why };
    }

    _tick() {
      const s = this.s;
      s.t++;
      s.live += (s.target - s.live) * 0.1;
      const d = Math.abs(s.live - s.ref);
      const raw = this._accFor(d) + (Math.random() - 0.5) * 0.012;
      s.acc += (raw - s.acc) * 0.55;
      s.recent.push(s.acc);
      if (s.recent.length > 6) s.recent.shift();
      const flat = Math.abs(s.recent[0] - s.acc) < 0.012;

      this._values();
      const lv = this._levels();
      this.breach = lv.breach;

      if (s.run) this._advance();
      else if (s.cooldown > 0) s.cooldown--;
      else if (lv.deep) {
        if (++s.deep >= 4) this.trigger('retrain', lv.why, 'deep');
      } else if (lv.breach) {
        s.deep = 0;
        if (++s.below >= 10 && flat) this.trigger(this.escalate ? 'retrain' : 'finetune', lv.why, this.escalate ? 'escalated' : 'below');   // 微調失敗過 → 升級成重訓
      } else {
        s.below = s.deep = 0;
        if (this.auto && ++s.healthy >= s.autoWait) {
          this.injectDrift(Math.random() < 0.4 ? 'severe' : 'mild');
          s.autoWait = 45 + Math.floor(Math.random() * 35);
        }
      }
      this.hist.push({ t: s.t, v: Object.assign({}, this.vals), k: this._kpis() });
      if (this.hist.length > 180) this.hist.shift();
      this.last = this._build();
      this.emit('state', this.last);
    }

    _model(v) { return this.models.find(m => m.v === v); }
    _end(notice) {
      const s = this.s;
      s.run = null; s.cooldown = 14; s.healthy = 0;
      this.notice = notice ? { type: notice, until: s.t + 18 } : null;
    }

    _advance() {
      const s = this.s, r = s.run, j = this.job;
      r.n++;
      if (r.stage === 'train') {
        // 先把模型權重與資料集載入 GPU 記憶體，載入完才開始跑 epoch
        const half = Math.floor(DUR.load / 2), ph = r.n <= half ? 'load_model' : r.n <= DUR.load ? 'load_data' : 'train';
        if (ph !== j.phase) {
          j.phase = ph;
          if (ph === 'load_model') this._log(j.kind === 'finetune' ? 'load weights v' + j.base + ' → cuda:0' : 'init model → cuda:0' + (j.gpus > 1 ? ', cuda:1' : ''));
          if (ph === 'load_data') this._log('load dataset → GPU memory');
          if (ph === 'train') this._log('start training · ' + j.epochs + ' epochs');
        }
        j.loadP = clamp(r.n / DUR.load, 0, 1);
        if (ph === 'train') this._epochs(Math.floor((r.n - DUR.load) / (durOf('train', r.kind) - DUR.load) * j.epochs));
      }
      if (r.stage === 'observe') this.dep.series.push(s.acc);
      if (r.n < durOf(r.stage, r.kind)) return;
      r.n = 0;
      const d = Math.abs(s.live - s.ref);
      const full = r.kind === 'retrain' || d < 1.0;

      if (r.stage === 'train') {
        // 候選模型產生 → 準備評估關卡
        const bad = !!this.force.evalFail || (this.auto && Math.random() < 0.16);
        this.force.evalFail = false;
        let cand = this._accFor(full ? 0 : d * 0.4) - 0.004;
        if (bad) cand = Math.min(cand, r.baseAcc - 0.002 - Math.random() * 0.02);
        r.candAcc = cand;
        this.events[this.events.length - 1].candAcc = cand;
        s.latest++;
        r.target = s.latest;
        this.models.push({
          v: s.latest, kind: r.kind, parent: r.kind === 'finetune' ? s.deployed : null, base: s.deployed, state: 'candidate',
          dataset: j.dataset, acc: cand, loss: j.valLoss[j.valLoss.length - 1], commit: j.code.commit, created: stamp(new Date()), size: '4.2 MB'
        });
        if (this.models.length > 60) this.models.shift();
        const thr = this.thr.perf != null ? this.thr.perf : 88;
        const srcs = this.opts.sources, worst = bad ? Math.floor(Math.random() * srcs.length) : -1;
        const slices = srcs.map((x, i) => ({
          source: x.id,
          base: clamp(r.baseAcc + (Math.random() - 0.5) * 0.03, 0, 1),
          cand: clamp(cand + (Math.random() - 0.5) * 0.02 - (i === worst ? 0.07 : 0), 0, 1)
        }));
        const lat = 8 + Math.random() * 2 + (bad && Math.random() < 0.3 ? 9 : 0);
        const checks = [
          { id: 'thr', value: cand * 100, limit: thr, dir: 'up', unit: '%' },
          { id: 'gain', value: (cand - r.baseAcc) * 100, limit: 0.5, dir: 'up', unit: 'pt' },
          { id: 'latency', value: lat, limit: 15, dir: 'down', unit: 'ms' },
          { id: 'slice', value: Math.min(...slices.map(x => x.cand)) * 100, limit: thr - 5, dir: 'up', unit: '%' }
        ];
        checks.forEach(c => { c.pass = c.dir === 'up' ? c.value >= c.limit : c.value <= c.limit; });
        const bm = this._model(s.deployed) || { loss: 0.25 }, rows = this.datasets[this.datasets.length - 1].rows;
        const table = [
          { id: 'acc', base: r.baseAcc * 100, cand: cand * 100, unit: '%', dir: 'up' },
          { id: 'loss', base: bm.loss + (0.955 - r.baseAcc) * 1.1, cand: j.valLoss[j.valLoss.length - 1] + (bad ? 0.12 : 0), unit: '', dir: 'down' },
          { id: 'infer', base: 8.4, cand: lat, unit: 'ms', dir: 'down' },
          { id: 'size', base: 4.2, cand: 4.2 + (r.kind === 'retrain' ? 0.3 : 0), unit: 'MB', dir: 'down' }
        ];
        this.evalInfo = {
          target: r.target, base: s.deployed, kind: r.kind, baseAcc: r.baseAcc, candAcc: cand, threshold: thr, checks, slices, status: 'running',
          dataset: j.dataset, testRows: Math.round(rows * 0.2), table
        };
        j.status = 'evaluating';
        this._log('saved checkpoint → candidate v' + r.target);
      } else if (r.stage === 'evaluate') {
        const pass = this.evalInfo.checks.every(c => c.pass);
        this.evalInfo.status = pass ? 'passed' : 'rejected';
        if (!pass) {
          // 評估未通過：候選模型不上線，線上版本維持不變
          this._model(r.target).state = 'rejected';
          j.status = 'rejected';
          this._log('evaluation failed → keep v' + s.deployed);
          this.marks.push({ t: s.t, v: r.target, kind: 'rejected' });
          this.escalate = true;
          this.events[this.events.length - 1].fail = this.evalInfo.checks.filter(c => !c.pass).map(c => Object.assign({}, c));
          this._event('rejected');
          this._end('rejected');
          return;
        }
        this._model(r.target).state = 'staged';
      } else if (r.stage === 'registry') {
        this.dep = {
          version: r.target, prev: s.deployed, kind: r.kind, status: 'rolling',
          apps: (this.opts.useCase.apps || []).slice(), before: r.baseAcc, guard: r.baseAcc - 0.01, series: []
        };
      } else if (r.stage === 'deploy') {
        // 切換到新版本，進入上線觀察期
        const rb = !!this.force.rollback || (this.auto && Math.random() < 0.14);
        this.force.rollback = false;
        this.prev = { ref: s.ref, ver: s.deployed };
        if (rb) s.ref = s.live + (s.ref >= s.live ? 1 : -1) * (d + 0.45);          // 線上表現與離線評估不符
        else s.ref = full ? s.live : s.ref + (s.live - s.ref) * 0.6;
        s.target = s.live;
        const old = this._model(s.deployed);
        if (old) old.state = 'archived';
        this._model(r.target).state = 'deployed';
        s.deployed = r.target;
        this.marks.push({ t: s.t, v: r.target, kind: r.kind });
        if (this.marks.length > 12) this.marks.shift();
        this.lineage.push({ v: r.target, kind: r.kind });
        if (this.lineage.length > 6) this.lineage.shift();
        this.datasets[this.datasets.length - 1].model = r.target;
        this.dep.status = 'observing';
        this.ben.push({ v: r.target, sum: this._ben(s.acc), n: 1 });
        if (this.ben.length > 8) this.ben.shift();
      } else if (r.stage === 'observe') {
        const tail = this.dep.series.slice(-6), mean = tail.reduce((a, b) => a + b, 0) / tail.length;
        if (mean < this.dep.guard) {
          // 上線後比上線前還差 → 自動退回前一版
          this._model(r.target).state = 'rolled_back';
          const old = this._model(this.prev.ver);
          if (old) old.state = 'deployed';
          s.ref = this.prev.ref;
          s.deployed = this.prev.ver;
          this.lineage.pop();
          this.marks.push({ t: s.t, v: this.prev.ver, kind: 'rollback' });
          this.dep.status = 'rolled_back';
          this.depHist.push({ v: r.target, result: 'rolled_back' });
          j.status = 'rolled_back';
          this.escalate = true;
          this.ben.pop();
          this.events[this.events.length - 1].rb = { before: this.dep.before, after: mean };
          this._event('rolled_back');
          this._end('rollback');
        } else {
          this.dep.status = 'confirmed';
          this.depHist.push({ v: r.target, result: 'confirmed' });
          j.status = 'done';
          this.escalate = false;
          this.events[this.events.length - 1].after = mean;
          this._event('deployed');
          this._end(null);
        }
        if (this.depHist.length > 6) this.depHist.shift();
        return;
      }
      r.stage = STAGES[STAGES.indexOf(r.stage) + 1];
    }

    /* 資料集預覽：欄位、分佈、樣本列（依版本固定） */
    preview(ver, off) {
      const u = this.opts.useCase, R = rng(ver * 9973 + u.id.length * 131);
      const ds = this.datasets.find(d => d.ver === ver) || { rows: 200000 };
      const cellIds = [];
      this.opts.sources.forEach(x => { for (let i = 0; i < x.cells; i++) cellIds.push(x.id + '-' + (i + 1)); });
      const shift = (ver - 10) * 0.06;
      const cols = [{ id: 'time', kind: 'time' }, { id: 'cell', kind: 'cat' }];
      const num = (id, unit, role, base, amp) => {
        const mu = 0.38 + shift * (0.5 + R()) + R() * 0.2, hist = [];
        for (let b = 0; b < 12; b++) hist.push(Math.max(0.03, Math.exp(-(((b + 0.5) / 12 - mu) ** 2) / 0.035) + (R() - 0.5) * 0.12));
        cols.push({ id, unit, role, kind: 'num', hist, mean: base * (1 + amp * (mu - 0.4)), missing: R() * 0.012, _b: base, _a: amp });
      };
      u.kpis.forEach(k => { const c = this.cfg.kpis[k] || { unit: '', base: 50 }; num(k, c.unit, 'kpi', c.base, 0.5); });
      const k0 = u.kpis[0], c0 = this.cfg.kpis[k0] || { base: 50, unit: '' };
      featureDefs(this.cfg, u.id).forEach(f => {                 // 欄位 = 使用者在特徵轉換選的特徵
        const c = this.cfg.kpis[f.from[0]] || { base: 1, unit: '' };
        num(f.name, f.op === 'time' || f.op === 'zscore' || f.op === 'cross' ? '' : c.unit, 'feature', f.from[0] === 'TIME' ? 1 : c.base, 0.4);
      });
      num('label', c0.unit, 'label', c0.base, 0.5);
      const t0 = Date.now() - (this.s.datasetVer - ver) * 41 * 60000;
      const pad = n => String(n).padStart(2, '0');
      // 樣本列可分頁：第 off 筆起的 6 筆（每筆間隔 1 分鐘），內容依版本與列號固定
      const total = ds.rows, start = clamp(Math.round(off == null ? total - 6 : off), 0, Math.max(0, total - 6));
      const sample = [];
      for (let i = 0; i < 6; i++) {
        const k = start + i, d = new Date(t0 - (total - k) * 60000), Rr = rng(ver * 131 + k * 7919 + 17);
        sample.push(cols.map(c => {
          if (c.kind === 'time') return pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
          if (c.kind === 'cat') return cellIds[Math.floor(Rr() * cellIds.length)];
          return c._b * (1 + c._a * (Rr() - 0.45));
        }));
      }
      const c = new Date(t0);
      return {
        ver, name: ds.name || ('D' + ver), rows: ds.rows, split: [80, 20], offset: start,
        created: pad(c.getMonth() + 1) + '-' + pad(c.getDate()) + ' ' + pad(c.getHours()) + ':' + pad(c.getMinutes()),
        columns: cols.map(({ _b, _a, ...rest }) => rest), sample
      };
    }

    _kpis() {
      const e = this._err(), out = {}, t = this.s.t;
      this.opts.useCase.kpis.forEach((id, i) => {
        const c = this.cfg.kpis[id] || { base: 50, amp: 0.1, shift: 0.3 };
        out[id] = c.base * (1 + c.amp * Math.sin(t / 22 + i * 1.7) + c.shift * e + (Math.random() - 0.5) * 0.03);
      });
      return out;
    }

    _build() {
      const s = this.s, r = s.run, e = this._err();
      const n = () => (Math.random() - 0.5) * 0.03;
      const metrics = {};
      this.defs.forEach(d => {
        const m = { value: this.vals[d.id] };
        const T = this.thr[d.id];
        if (T != null) { m.threshold = T; m.retrainLine = this.rt[d.id]; }
        metrics[d.id] = m;
      });

      const cells = [];
      const total = this.opts.sources.reduce((a, x) => a + x.cells, 0), hot = Math.floor(total / 2);
      this.opts.sources.forEach(x => {
        for (let i = 0; i < x.cells; i++) {
          const idx = cells.length;
          cells.push({ source: x.id, load: clamp(idx === hot ? 0.52 + 0.45 * e + n() : 0.5 - 0.2 * e + n(), 0.05, 1) });
        }
      });
      const rate = Math.round((390 + 175 * e) * total + Math.random() * 60);

      const kp = this.opts.useCase.kpis, checks = {};
      RULES.forEach((rule, ri) => {
        checks[rule] = {};
        kp.forEach((id, j) => {
          let p = [0.992, 0.985, 0.996, 0.999, 1][ri] - Math.random() * 0.006;
          if (rule === 'range') p -= 0.24 * e * [1, 0.6, 0.35][j % 3];
          if (rule === 'missing') p -= 0.05 * e;
          checks[rule][id] = clamp(p, 0, 1);
        });
      });

      const j = this.job, training = !!r && r.stage === 'train';
      const note = this.notice && s.t <= this.notice.until ? this.notice.type : null;
      const ev = this.evalInfo ? Object.assign({}, this.evalInfo, { progress: r && r.stage === 'evaluate' ? r.n / durOf('evaluate') : 1 }) : null;
      const B = this.opts.useCase.benefit, bl = this.ben[this.ben.length - 1], bv = this._ben(s.acc);
      bl.sum += bv; bl.n++;
      if (bl.n > 300) { bl.sum /= 2; bl.n /= 2; }
      const bf = {
        name: B.name, unit: B.unit, dir: B.dir, baseline: B.base, value: bv,
        versions: this.ben.slice(-5).map(x => ({ v: x.v, value: x.sum / x.n }))
      };
      if (r) this.events[this.events.length - 1].stage = r.stage;
      // 推論主機：各 app 的呼叫量與延遲組成（推論時間 + 網路延遲）
      const cellsN = this.opts.sources.reduce((a, x) => a + x.cells, 0);
      const lat = metrics.latency ? metrics.latency.value : 8, cfg = this.cfg, uApps = this.opts.useCase.apps || [];
      const PS = positionsOf(cfg, this.opts.useCase);
      const host = {
        positions: PS.map((P, pi) => {
          const st = this.hostStat[P.id] || (this.hostStat[P.id] = { calls: 1.1e6 + Math.random() * 6e5, hist: [] });
          const apps = uApps.filter(id => (cfg.apps.find(a => a.id === id) || {}).position === P.id)
            .map((id, i) => ({ app: id, rps: Math.round(cellsN * (14 + 5 * i + 3 * pi) * (1 + 0.22 * Math.sin(s.t / 9 + i * 2 + pi))) }));
          const rps = apps.reduce((a, x) => a + x.rps, 0);
          const infer = lat * (0.6 + 0.05 * Math.sin(s.t / 13 + pi)), network = (P.net || 2) * (1 + 0.18 * Math.sin(s.t / 5 + pi * 3) + (Math.random() - 0.5) * 0.12);
          st.calls += rps;
          st.hist.push({ infer, network });
          if (st.hist.length > 60) st.hist.shift();
          return {
            id: P.id, name: P.name, version: s.deployed, rps, calls: Math.round(st.calls), apps, infer, network,
            p95: Math.max(...st.hist.slice(-20).map(x => x.infer + x.network)) * 1.180, series: st.hist.slice()
          };
        })
      };
      let dp = null;
      if (this.dep) {
        const D = this.dep, p = r && r.stage === 'deploy' ? r.n / durOf('deploy') : 1;
        dp = {
          version: D.version, prev: D.prev, kind: D.kind, status: D.status, before: D.before, guard: D.guard, series: D.series.slice(),
          observe: r && r.stage === 'observe' ? r.n / durOf('observe') : (D.status === 'rolling' ? 0 : 1),
          // 中央層發布 → 代理層接收 → 推論主機載入
          steps: ['publish', 'agent'].concat(PS.map(P => 'host:' + P.id)).map((id, i, all) => ({
            id,
            state: D.status === 'rolled_back' ? (i >= 2 ? 'reverted' : 'done')
              : D.status !== 'rolling' || p >= (i + 1) / all.length ? 'done' : p >= i / all.length && r && r.stage === 'deploy' ? 'updating' : 'pending'
          })),
          apps: D.apps.slice(),
          history: this.depHist.slice()
        };
      }
      // GPU 讀數像 nvidia-smi：約每秒更新一次；使用率在目標值附近小幅波動，記憶體配置後就固定，溫度有熱慣性慢慢爬
      const gpus = this.gpu.map((g, i) => {
        const busy = training && i < j.gpus, loading = busy && j.phase !== 'train', lp = busy ? (j.loadP || 0) : 0;
        const every = Math.max(1, Math.round(1000 / (this.cfg.tickMs || 200)));
        if (g.n++ % every === 0) {
          const uT = !busy ? 0.01 : loading ? 0.07 : 0.93;
          g.util = clamp(g.util + (uT - g.util) * 0.6 + (busy && !loading ? (Math.random() - 0.5) * 0.03 : (Math.random() - 0.5) * 0.01), 0, 1);
          if (!busy) g.mem += (0.4 - g.mem) * 0.5;
          else if (loading) g.mem = 0.4 + (lp <= 0.5 ? lp * 2 * 2.2 : 2.2 + (lp - 0.5) * 2 * 16.4);
          else g.mem = 19.0;                                   // 配置完成後不再變動
          g.temp += ((36 + g.util * 37) - g.temp) * 0.045;     // 往穩態溫度緩慢靠近
        }
        return { name: 'GPU ' + i, util: g.util, mem: g.mem, memTotal: 24, temp: Math.round(g.temp) };
      });

      return {
        t: s.t,
        eval: ev,
        deploy: dp,
        events: this.events.slice(-8).map(e => Object.assign({}, e)),
        benefit: bf,
        host,
        registry: {
          models: this.models.map(m => Object.assign({}, m, { status: m.state }))
        },
        train: {
          job: j ? Object.assign({}, j, { loss: j.loss.slice(), valLoss: j.valLoss.slice(), log: j.log.slice() }) : null,
          gpus
        },
        accuracy: s.acc,
        status: r ? r.kind : note ? note : (this.breach ? 'drift' : 'healthy'),
        metrics,
        drift: { ref: s.ref, live: s.live, sigma: s.sigma },
        data: {
          rate,
          validRate: clamp(0.972 - 0.09 * e + n() * 0.2, 0, 1),
          datasetVer: s.datasetVer,
          sources: this.opts.sources.map(x => ({ id: x.id, rate: Math.round(rate * x.cells / total) })),
          kpis: this.hist.length ? this.hist[this.hist.length - 1].k : this._kpis(),
          checks,
          datasets: this.datasets.map(d => Object.assign({}, d))
        },
        cells,
        model: { deployed: s.deployed, latest: s.latest },
        run: r ? { kind: r.kind, stage: r.stage, progress: r.n / durOf(r.stage, r.kind), baseAcc: r.baseAcc, candAcc: r.candAcc, target: r.target } : null
      };
    }
  }

  /* 多個用例 × 來源組合，各自獨立運作；畫面只看目前選到的那一組 */
  class MockHub extends Emitter {
    constructor(cfg) {
      super();
      this.cfg = cfg;
      this.kind = 'mock';
      this.sims = {};
      this.custom = {};
      restoreUseCases(cfg);
      cfg.useCases.forEach(u => { this.custom[u.id] = customStore.load(u.id); });
      this.speed = 1;
      this.paused = false;
      this.auto = !!cfg.autoDrift;
      this.sel = { sources: (active(cfg)[0].sources || [cfg.sources[0].id]).slice(), useCase: active(cfg)[0].id };
    }
    datasetPreview(ver, off) { return Promise.resolve(this.cur.preview(ver, off)); }
    features() { return featureDefs(this.cfg, this.sel.useCase); }
    featureSel(key) { return feOf(this.cfg.useCases.find(x => x.id === this.sel.useCase), key).slice(); }
    setFeature(key, op, on) {
      const u = this.cfg.useCases.find(x => x.id === this.sel.useCase);
      if (!toggleFeature(this.cfg, u, key, op, on)) return;
      ucStore.save(this.cfg.useCases);
      this.emit('usecases', this.cfg.useCases);
    }
    setDeid(field, method) {
      const u = this.cfg.useCases.find(x => x.id === this.sel.useCase);
      u.deid[field] = method;
      ucStore.save(this.cfg.useCases);
      this.emit('usecases', this.cfg.useCases);
    }
    setCollect(ifc, k, on) {
      const u = this.cfg.useCases.find(x => x.id === this.sel.useCase);
      if (!toggleCollect(this.cfg, u, ifc, k, on)) return;
      ucStore.save(this.cfg.useCases);
      this.emit('usecases', this.cfg.useCases);
    }
    /* RAN 側部署狀況：運作中的情境 → running；封存但保留服務 → frozen；其餘不在 RAN 上 */
    _ran() {
      const apps = this.cfg.apps.map(a => Object.assign({}, a, { models: [] })), models = [];
      this.cfg.useCases.forEach(u => {
        let state, version;
        if (!u.archived) {
          const m = this.sims[this._key(u.id)];
          state = 'running'; version = m && m.last ? m.last.model.deployed : 1;
        } else if (u.keepDeployed) { state = 'frozen'; version = u.frozenVer || 3; }
        else return;
        positionsOf(this.cfg, u).forEach(P => models.push({ useCase: u.id, position: P.id, version, state }));
        (u.apps || []).forEach(id => { const a = apps.find(x => x.id === id); if (a) a.models.push(u.id); });
      });
      return { apps, models };
    }
    /* 每個位置（推論主機）上所有應用的模型與呼叫量 */
    _hosts() {
      return this.cfg.positions.map(P => {
        const models = [], apps = {};
        let rps = 0, calls = 0, best = null;
        active(this.cfg).forEach(u => {
          const sim = this.sims[this._key(u.id)], h = sim && sim.last && sim.last.host && sim.last.host.positions.find(x => x.id === P.id);
          if (!h) return;
          models.push({ useCase: u.id, version: h.version, rps: h.rps, infer: h.infer, network: h.network });
          h.apps.forEach(a => { apps[a.app] = (apps[a.app] || 0) + a.rps; });
          rps += h.rps; calls += h.calls;
          if (!best || u.id === this.sel.useCase) best = h;
        });
        return {
          id: P.id, name: P.name, rps, calls, models, apps: Object.keys(apps).map(k => ({ app: k, rps: apps[k] })),
          infer: best ? best.infer : 0, network: best ? best.network : 0, p95: best ? best.p95 : 0, series: best ? best.series : []
        };
      });
    }
    _deco(st) { st.ran = this._ran(); st.hosts = this._hosts(); return st; }
    _reemit() { const l = this.cur && this.cur.last; if (l) { this._deco(l); this.emit('state', l); } }
    undeployUseCase(id) {
      const u = this.cfg.useCases.find(x => x.id === id);
      if (!u || !u.archived) return;
      u.keepDeployed = false;
      this._ucChanged();
    }
    _dropSims(id) {
      Object.keys(this.sims).forEach(k => { if (k.endsWith('/' + id)) { this.sims[k].stop(); delete this.sims[k]; } });
    }
    _ucChanged() {
      ucStore.save(this.cfg.useCases);
      const act = active(this.cfg);
      this.emit('usecases', this.cfg.useCases);
      if (!act.some(u => u.id === this.sel.useCase)) this.select({ useCase: act[0].id });
      else { this._ensure(); this._overview(); this._reemit(); }
    }
    addUseCase(def) {
      normalizeUc(this.cfg, def);
      this.cfg.useCases.push(def);
      this.custom[def.id] = [];
      this.sel.useCase = def.id;
      ucStore.save(this.cfg.useCases);
      this.emit('usecases', this.cfg.useCases);
      this.select({});
    }
    archiveUseCase(id, flag, keepDeployed) {
      const u = this.cfg.useCases.find(x => x.id === id);
      if (!u || (flag && active(this.cfg).length <= 1)) return;
      if (flag) {
        const m = this.sims[this._key(id)];
        u.keepDeployed = !!keepDeployed;
        u.frozenVer = m && m.last ? m.last.model.deployed : 1;
        this._dropSims(id);
      } else { u.keepDeployed = false; }
      u.archived = !!flag;
      this._ucChanged();
    }
    deleteUseCase(id) {
      const i = this.cfg.useCases.findIndex(x => x.id === id);
      if (i < 0) return;
      if (!this.cfg.useCases[i].archived && active(this.cfg).length <= 1) return;
      this.cfg.useCases.splice(i, 1);
      this._dropSims(id);
      delete this.custom[id];
      try { localStorage.removeItem('aiml.metrics.' + id); } catch (e) { /* ignore */ }
      this._ucChanged();
    }
    _srcIds(uc) {
      const u = this.cfg.useCases.find(x => x.id === (uc || this.sel.useCase)), want = (u && u.sources) || this.sel.sources;
      const ids = this.cfg.sources.filter(x => want.includes(x.id)).map(x => x.id);
      return ids.length ? ids : [this.cfg.sources[0].id];
    }
    _key(uc) { return this._srcIds(uc).join('+') + '/' + (uc || this.sel.useCase); }
    get cur() { return this.sims[this._key()]; }
    defs(uc) { return metricDefs(this.cfg, uc || this.sel.useCase, this.custom[uc || this.sel.useCase]); }
    _ensure() {
      active(this.cfg).forEach((u, i) => {
        const k = this._key(u.id), ids = this._srcIds(u.id), srcs = this.cfg.sources.filter(x => ids.includes(x.id));
        if (this.sims[k]) return;
        const sim = new MockSource(Object.assign({}, this.cfg, { autoDrift: this.auto }),
          { sources: srcs, useCase: u, defs: this.defs(u.id), wait: 30 + i * 24 });
        sim.speed = this.speed; sim.paused = this.paused;
        sim.on('state', st => { if (this.cur === sim) { this._deco(st); this.emit('state', st); } });
        this.sims[k] = sim;
        sim.start();
      });
    }
    start() {
      this.select({});
      setInterval(() => this._overview(), 400);
    }
    select(sel) {
      if (sel.useCase) this.sel.useCase = sel.useCase;
      const uc = this.cfg.useCases.find(x => x.id === this.sel.useCase);      // 來源 = 這個情境的部署環境
      const want = (uc && uc.sources) || sel.sources || [];
      const ids = this.cfg.sources.filter(x => want.includes(x.id)).map(x => x.id);
      if (ids.length) this.sel.sources = ids;
      this._ensure();
      const sim = this.cur;
      this.emit('reset', {
        history: sim.hist.slice(0, -1), markers: sim.marks.slice(), lineage: sim.lineage.slice(),
        defs: this.defs(), features: featureDefs(this.cfg, this.sel.useCase)
      });
      this._deco(sim.last);
      this.emit('state', sim.last);
      this._overview();
    }
    _overview() {
      const o = {};
      active(this.cfg).forEach(u => { const m = this.sims[this._key(u.id)]; if (m && m.last) o[u.id] = m.last.status; });
      this.emit('overview', o);
    }
    _all(fn) { Object.values(this.sims).forEach(fn); }
    _defsChanged() {
      const uc = this.sel.useCase;
      customStore.save(uc, this.custom[uc]);
      this._all(m => { if (m.opts.useCase.id === uc) m.setDefs(this.defs(uc)); });
      this.emit('defs', this.defs());
    }
    addMetric(def) { this.custom[this.sel.useCase].push(def); this._defsChanged(); }
    removeMetric(id) {
      const uc = this.sel.useCase;
      this.custom[uc] = this.custom[uc].filter(d => d.id !== id);
      this._defsChanged();
    }
    setSpeed(v) { this.speed = v; this._all(m => m.setSpeed(v)); }
    setPaused(p) { this.paused = p; this._all(m => m.setPaused(p)); }
    setAuto(a) { this.auto = a; this._all(m => m.setAuto(a)); }
    setThreshold(id, v) { this.cur.setThreshold(id, v); }
    setRetrain(id, v) { this.cur.setRetrain(id, v); }
    injectDrift(l) { this.cur.injectDrift(l); }
    trigger(k) { this.cur.trigger(k); }
    forceNext(what) { this.cur.force[what] = true; }   // 展示用：讓下一次評估失敗 / 下一次部署被退回
  }

  /* ---------------- Live：接真實後端（WebSocket 優先，否則 REST 輪詢） ---------------- */
  class LiveSource extends Emitter {
    constructor(cfg) {
      super();
      this.cfg = cfg;
      this.kind = 'live';
      this.custom = {};
      restoreUseCases(cfg);
      cfg.useCases.forEach(u => { this.custom[u.id] = customStore.load(u.id); });
      this.sel = { sources: (active(cfg)[0].sources || [cfg.sources[0].id]).slice(), useCase: active(cfg)[0].id };
    }
    datasetPreview(ver, off) {
      const L = this.cfg.live;
      return fetch(L.restBase + L.endpoints.dataset + '/' + ver + this._q() + (off != null ? '&offset=' + off : '')).then(r => r.json());
    }
    features() { return featureDefs(this.cfg, this.sel.useCase); }
    setDeid(field, method) {
      const u = this.cfg.useCases.find(x => x.id === this.sel.useCase);
      u.deid[field] = method;
      this._ucChanged({ update: u });
    }
    setCollect(ifc, k, on) {
      const u = this.cfg.useCases.find(x => x.id === this.sel.useCase);
      if (toggleCollect(this.cfg, u, ifc, k, on)) this._ucChanged({ update: u });
    }
    featureSel(key) { return feOf(this.cfg.useCases.find(x => x.id === this.sel.useCase), key).slice(); }
    setFeature(key, op, on) {
      const u = this.cfg.useCases.find(x => x.id === this.sel.useCase);
      if (toggleFeature(this.cfg, u, key, op, on)) this._ucChanged({ update: u });
    }
    undeployUseCase(id) {
      const u = this.cfg.useCases.find(x => x.id === id);
      if (!u || !u.archived) return;
      u.keepDeployed = false;
      this._ucChanged({ archive: id, archived: true, keepDeployed: false });
    }
    _ucChanged(body) {
      ucStore.save(this.cfg.useCases);
      this._post(this.cfg.live.endpoints.useCases, body);
      this.emit('usecases', this.cfg.useCases);
      const act = active(this.cfg);
      if (!act.some(u => u.id === this.sel.useCase)) this.select({ useCase: act[0].id });
    }
    addUseCase(def) {
      normalizeUc(this.cfg, def);
      this.cfg.useCases.push(def);
      this.custom[def.id] = [];
      this.sel.useCase = def.id;
      this._ucChanged({ add: def });
      this.select({});
    }
    archiveUseCase(id, flag, keepDeployed) {
      const u = this.cfg.useCases.find(x => x.id === id);
      if (!u || (flag && active(this.cfg).length <= 1)) return;
      u.archived = !!flag;
      u.keepDeployed = !!flag && !!keepDeployed;
      this._ucChanged({ archive: id, archived: !!flag, keepDeployed: u.keepDeployed });
    }
    deleteUseCase(id) {
      const i = this.cfg.useCases.findIndex(x => x.id === id);
      if (i < 0 || (!this.cfg.useCases[i].archived && active(this.cfg).length <= 1)) return;
      this.cfg.useCases.splice(i, 1);
      delete this.custom[id];
      this._ucChanged({ remove: id });
    }
    defs() { return metricDefs(this.cfg, this.sel.useCase, this.custom[this.sel.useCase]); }
    _q() { return '?sources=' + encodeURIComponent(this.sel.sources.join(',')) + '&useCase=' + encodeURIComponent(this.sel.useCase); }

    start() {
      this.select({});
      if (this.cfg.live.wsUrl) this._ws();
      else this._poll();
    }
    select(sel) {
      if (sel.useCase) this.sel.useCase = sel.useCase;
      if (sel.sources && sel.sources.length) this.sel.sources = sel.sources.slice();
      this.emit('reset', { history: [], markers: [], lineage: null, defs: this.defs(), features: featureDefs(this.cfg, this.sel.useCase) });
      if (this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify(Object.assign({ type: 'select' }, this.sel)));
    }
    _push(raw) {
      try { this.emit('state', this.cfg.live.mapState(raw)); }
      catch (e) { console.error('[aiml] mapState failed', e); }
    }
    _ws() {
      const ws = this.ws = new WebSocket(this.cfg.live.wsUrl + this._q());
      ws.onopen = () => this.emit('link', true);
      ws.onmessage = ev => this._push(JSON.parse(ev.data));
      ws.onclose = () => { this.emit('link', false); setTimeout(() => this._ws(), 2000); };
      ws.onerror = () => ws.close();
    }
    _poll() {
      const L = this.cfg.live;
      const once = () => fetch(L.restBase + L.endpoints.state + this._q())
        .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
        .then(j => { this.emit('link', true); this._push(j); })
        .catch(() => this.emit('link', false))
        .finally(() => setTimeout(once, L.pollMs));
      once();
    }
    _post(path, body) {
      return fetch(this.cfg.live.restBase + path, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.assign({}, this.sel, body))
      }).catch(e => console.error('[aiml] POST failed', path, e));
    }
    _defsChanged() {
      customStore.save(this.sel.useCase, this.custom[this.sel.useCase]);
      this.emit('defs', this.defs());
    }
    addMetric(def) {
      this.custom[this.sel.useCase].push(def);
      this._post(this.cfg.live.endpoints.metrics, { add: def });
      this._defsChanged();
    }
    removeMetric(id) {
      const uc = this.sel.useCase;
      this.custom[uc] = this.custom[uc].filter(d => d.id !== id);
      this._post(this.cfg.live.endpoints.metrics, { remove: id });
      this._defsChanged();
    }
    forceNext() {}
    setSpeed() {}
    setAuto() {}
    setPaused() {}
    injectDrift() {}
    setThreshold(id, v) { this._post(this.cfg.live.endpoints.threshold, { metric: id, threshold: v }); }
    setRetrain(id, v) { this._post(this.cfg.live.endpoints.threshold, { metric: id, retrain: v }); }
    trigger(kind) { this._post(this.cfg.live.endpoints.trigger, { kind }); }
  }

  window.createDataSource = cfg => (setDurations(cfg), cfg.mode === 'live' ? new LiveSource(cfg) : new MockHub(cfg));
})();
