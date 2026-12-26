(function () {
  'use strict';

  const CFG = window.AIML_CONFIG;
  const NS = 'http://www.w3.org/2000/svg';
  const $ = id => document.getElementById(id);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const el = (tag, attrs, parent) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs || {}) {
      if (k === 'text') e.textContent = attrs[k];
      else e.setAttribute(k, attrs[k]);
    }
    if (parent) parent.appendChild(e);
    return e;
  };
  const fmt = v => {
    const a = Math.abs(v);
    return a >= 20 ? v.toFixed(0) : a >= 2 ? v.toFixed(1) : v.toFixed(2);
  };
  const fmtK = v => (v >= 1000 ? (v / 1000).toFixed(v >= 10000 ? 0 : 1) + 'k' : String(Math.round(v)));

  /* ---------------- i18n ---------------- */
  const I18N = {
    zh: {
      collect: '資料收集', validate: '資料驗證', transform: '特徵轉換', features: '資料集',
      train: '模型訓練與優化', evaluate: '模型評估', registry: '模型庫', deploy: '模型部署',
      idle: '閒置', running: '進行中', evaluating: '評估中', done: '已完成', manual: '手動觸發',
      k_reason: '觸發原因', k_data: '資料集', k_model: '模型', k_code: '程式碼', rows: ' 筆', split: '訓練 / 驗證',
      u_name: '情境名稱', u_kpis: '收集的 KPI', u_if: '資料介面', u_host: '取用模型的 app', u_env: '部署環境（RAN）', t_hub: '點擊查看監控與觸發紀錄', m_ft: '微調門檻', m_rt: '重訓門檻', frozen: '凍結', trainable: '訓練中', t_rt: '拖曳調整重訓門檻', u_metric: '主要指標名稱', u_add: '建立情境',
      archive: '封存', restore: '還原', del: '刪除（同時下線 RAN 服務）', sure: '確認刪除？', archived: '已封存',
      arch_keep: '封存（RAN 服務繼續運行）', arch_stop: '封存並下線 RAN 服務', undeploy: '下線',
      st_deployed: '● 運行中', st_staged: '待部署', st_candidate: '評估中', st_rejected: '✕ 未通過', st_rolled_back: '↩ 已退回',
      s_observe: '上線觀察中', s_rejected: '評估未通過 · 保留 v', s_rollback: '上線後變差 · 已退回 v',
      host: '推論主機', no_ai: '無 AI', manual: '手動', dp_publish: '中央層發布', dp_agent: '代理層接收', dp_host: '載入模型', served: '取用中的 app',
      ev_pass: '通過 · 進入模型庫', ev_fail: '未通過', n_fail: '項未達標', ev_keep: '線上維持', testset: '測試集', live_m: '線上', thr_s: '門檻',
      m_loss: '驗證 loss', m_infer: '推論時間（離線）', m_size: '模型大小', did: '做了什麼', did_how: '方式', did_out: '候選模型',
      hl_rejected: '未上線 · 評估未通過，線上維持', hl_rolled: '已退回 · 上線後表現變差，線上回到',
      rule_below: '低於門檻', rule_deep: '低於重訓線', rule_escalated: '前一次優化失敗，改用重訓', rule_manual: '手動觸發',
      ph_load_model: '載入模型權重', ph_load_data: '載入資料集', thrpt: '收集量', models_on: '模型', no_model: '這台主機目前沒有部署模型',
      event: '觸發紀錄', h_rps: '請求 / 秒', h_total: '累計', h_infer: '推論時間', h_net: '網路延遲', h_sum: '端到端延遲', t_host: '點擊查看推論主機',
      trigger_s: '觸發', observe_s: '上線觀察', why: '觸發原因', outcome: '結果', after: '上線後', combo: '組合特徵',
      r_deployed: '已上線', r_rejected: '評估未通過', r_rolled_back: '已自動退回', r_running: '進行中',
      c_thr: '達到門檻', c_gain: '優於線上模型', c_latency: '推論時間（離線量測）', c_slice: '各來源最低表現',
      v_pass: '通過 · 進入模型庫', v_fail: '未通過 · 保留',
      d_rolling: '部署中', d_observing: '上線觀察中', d_confirmed: '已確認上線', d_rolled_back: '已自動退回', before: '上線前', recent: '最近部署', k_parent: '父模型', k_size: '大小', k_time: '建立時間', k_apps: '使用中的 app',
      real: '實網', sim: '模擬器', nsrc: ' 個來源',
      finetune: '微調', retrain: '重新訓練',
      healthy: '模型運作正常', drift: '指標超出門檻', s_finetune: '自動微調中', s_retrain: '自動重新訓練中',
      ref: '訓練資料', live: '即時資料',
      r_range: '範圍', r_missing: '缺值', r_time: '時序', r_dup: '重複', r_schema: '格式',
      rc_range: '超出合理值域', rc_missing: '欄位缺值', rc_time: '時間戳亂序 / 延遲', rc_dup: '重複上報', rc_schema: '型別 / 單位不符',
      ra_range: '丟棄', ra_missing: '補值', ra_time: '重排', ra_dup: '去重', ra_schema: '隔離',
      v_fixed: '修正後保留', v_drop: '丟棄', deid: '去識別化', closed: '未開放',
      di_hash: '雜湊', di_mask: '遮罩', di_generalize: '泛化', di_drop: '移除', di_keep: '保留原值',
      pass: '通過率',
      m_name: '指標名稱', m_kpi: '來源 KPI', m_agg: '聚合方式', m_unit: '單位', m_thr: '門檻',
      up: '↑ 越高越好', down: '↓ 越低越好', m_trig: '超出門檻時自動優化模型', add: '新增指標',
      t_collect: '點擊查看收集細節', t_validate: '點擊查看驗證規則', t_transform: '點擊查看特徵定義', t_features: '點擊查看資料集內容',
      t_train: '點擊查看訓練細節', t_evaluate: '點擊查看評估關卡',
      t_registry: '點擊查看歷代模型', t_deploy: '點擊查看部署與上線觀察',
      t_thr: '拖曳調整觸發門檻'
    },
    en: {
      collect: 'Collect', validate: 'Validate', transform: 'Transform', features: 'Dataset',
      train: 'Train & Optimise', evaluate: 'Evaluate', registry: 'Registry', deploy: 'Deploy',
      idle: 'Idle', running: 'Running', evaluating: 'Evaluating', done: 'Done', manual: 'Manual',
      k_reason: 'Trigger', k_data: 'Dataset', k_model: 'Model', k_code: 'Code', rows: ' rows', split: 'train / val',
      u_name: 'Scenario name', u_kpis: 'KPIs to collect', u_if: 'Data interface', u_host: 'Apps using the model', u_env: 'Environment (RAN)', t_hub: 'Click for monitoring and trigger history', m_ft: 'Fine-tune at', m_rt: 'Retrain at', frozen: 'frozen', trainable: 'training', t_rt: 'Drag to change the retrain threshold', u_metric: 'Primary metric name', u_add: 'Create scenario',
      archive: 'Archive', restore: 'Restore', del: 'Delete (also undeploy)', sure: 'Confirm delete?', archived: 'Archived',
      arch_keep: 'Archive (keep RAN service running)', arch_stop: 'Archive and undeploy from RAN', undeploy: 'Undeploy',
      st_deployed: '● Live', st_staged: 'Staged', st_candidate: 'Evaluating', st_rejected: '✕ Rejected', st_rolled_back: '↩ Rolled back',
      s_observe: 'Observing rollout', s_rejected: 'Evaluation failed · keeping v', s_rollback: 'Worse after rollout · rolled back to v',
      host: 'Inference', no_ai: 'No AI', manual: 'Manual', dp_publish: 'Publish (central)', dp_agent: 'Agent receives', dp_host: 'load model', served: 'Apps served',
      ev_pass: 'passed · to registry', ev_fail: 'rejected', n_fail: 'gates failed', ev_keep: 'keeping', testset: 'Test set', live_m: 'live', thr_s: 'Threshold',
      m_loss: 'Val loss', m_infer: 'Inference (offline)', m_size: 'Model size', did: 'What ran', did_how: 'Method', did_out: 'Candidate',
      hl_rejected: 'not deployed · failed evaluation, keeping', hl_rolled: 'rolled back · worse after rollout, back to',
      rule_below: 'Below threshold', rule_deep: 'Below retrain line', rule_escalated: 'Last attempt failed, escalated', rule_manual: 'Manual',
      ph_load_model: 'Loading weights', ph_load_data: 'Loading dataset', thrpt: 'Throughput', models_on: 'Models', no_model: 'No model deployed on this host',
      event: 'Trigger record', h_rps: 'Requests / s', h_total: 'Total', h_infer: 'Inference time', h_net: 'Network', h_sum: 'End-to-end', t_host: 'Click for inference host',
      trigger_s: 'Trigger', observe_s: 'Observe', why: 'Triggered by', outcome: 'Outcome', after: 'after', combo: 'Combined',
      r_deployed: 'Deployed', r_rejected: 'Rejected', r_rolled_back: 'Rolled back', r_running: 'Running',
      c_thr: 'Meets threshold', c_gain: 'Beats live model', c_latency: 'Inference time (offline)', c_slice: 'Worst source',
      v_pass: 'Passed · to registry', v_fail: 'Rejected · keeping',
      d_rolling: 'Rolling out', d_observing: 'Observing', d_confirmed: 'Confirmed', d_rolled_back: 'Rolled back to', before: 'before', recent: 'Recent', k_parent: 'Parent', k_size: 'Size', k_time: 'Created', k_apps: 'Used by apps',
      real: 'LIVE', sim: 'SIM', nsrc: ' sources',
      finetune: 'Fine-tune', retrain: 'Retrain',
      healthy: 'Model healthy', drift: 'Metric out of bounds', s_finetune: 'Auto fine-tuning', s_retrain: 'Auto retraining',
      ref: 'Training data', live: 'Live data',
      r_range: 'Range', r_missing: 'Missing', r_time: 'Timing', r_dup: 'Duplicate', r_schema: 'Schema',
      rc_range: 'Out of valid range', rc_missing: 'Missing field', rc_time: 'Late / out of order', rc_dup: 'Reported twice', rc_schema: 'Wrong type / unit',
      ra_range: 'Drop', ra_missing: 'Fill', ra_time: 'Sort', ra_dup: 'Dedup', ra_schema: 'Hold',
      v_fixed: 'Repaired', v_drop: 'Dropped', deid: 'De-identification', closed: 'Not open',
      di_hash: 'Hash', di_mask: 'Mask', di_generalize: 'Generalize', di_drop: 'Remove', di_keep: 'Keep raw',
      pass: 'Pass rate',
      m_name: 'Metric name', m_kpi: 'Source KPI', m_agg: 'Aggregation', m_unit: 'Unit', m_thr: 'Threshold',
      up: '↑ Higher is better', down: '↓ Lower is better', m_trig: 'Auto-optimise the model on breach', add: 'Add metric',
      t_collect: 'Click for collection details', t_validate: 'Click for validation rules', t_transform: 'Click for feature definitions', t_features: 'Click for dataset contents',
      t_train: 'Click for training details', t_evaluate: 'Click for evaluation gates',
      t_registry: 'Click for model history', t_deploy: 'Click for rollout and observation',
      t_thr: 'Drag to change the trigger threshold'
    }
  };
  let lang = CFG.lang === 'en' ? 'en' : 'zh';
  const t = k => I18N[lang][k] || k;
  const nm = d => (typeof d.name === 'string' ? d.name : d.name[lang]);
  const i18nEls = [];
  const bind = (e, key) => { i18nEls.push([e, key]); e.textContent = t(key); return e; };
  function applyLang() {
    document.documentElement.lang = lang === 'zh' ? 'zh-Hant' : 'en';
    i18nEls.forEach(([e, k]) => { e.textContent = t(k); });
    document.querySelectorAll('[data-i18n]').forEach(e => { e.textContent = t(e.dataset.i18n); });
    $('btn-lang').textContent = lang === 'zh' ? 'EN' : '中';
    renderSelection();
    renderChips();
    if (isDetail()) openDetail();
    if (S) { renderStatus(S); renderRun(S); }
  }

  /* ---------------- geometry ---------------- */
  const NODES = {
    collect:   { x: 300,  y: 730, lane: 'data', lp: 'b' },
    validate:  { x: 150,  y: 430, lane: 'data', lp: 'b' },
    transform: { x: 330,  y: 130, lane: 'data', lp: 't' },
    features:  { x: 620,  y: 130, lane: 'data', lp: 't' },
    train:     { x: 980,  y: 130, lane: 'ml',   lp: 't' },
    evaluate:  { x: 1270, y: 130, lane: 'ml',   lp: 't' },
    registry:  { x: 1450, y: 430, lane: 'ml',   lp: 'b' },
    deploy:    { x: 1300, y: 730, lane: 'ml',   lp: 'b' }
  };
  const EDGES = {
    ran_collect:        { d: 'M400,730 L300,730', cls: 'data' },
    collect_validate:   { d: 'M300,730 L260,730 A110,110 0 0 1 150,620 L150,430', cls: 'data' },
    validate_transform: { d: 'M150,430 L150,240 A110,110 0 0 1 260,130 L330,130', cls: 'data' },
    transform_features: { d: 'M330,130 L620,130', cls: 'data' },
    features_train:     { d: 'M620,130 L980,130', cls: 'bridge' },
    train_evaluate:     { d: 'M980,130 L1270,130', cls: 'ml' },
    evaluate_registry:  { d: 'M1270,130 L1340,130 A110,110 0 0 1 1450,240 L1450,430', cls: 'ml' },
    registry_serve:     { d: 'M1450,430 L1450,620 A110,110 0 0 1 1340,730 L1300,730', cls: 'ml' },
    serve_ran:          { d: 'M1300,730 L1262,730', cls: 'ml' },
    ran_monitor:        { d: 'M800,600 L800,560', cls: 'kpi' },
    monitor_train:      { d: 'M980,215 L980,172', cls: 'trig' }
  };
  const ICONS = {
    collect: 'M12 3v10M8 9l4 4 4-4M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3',
    validate: 'M12 3l7 3v5c0 4.500-3 8-7 10-4-2-7-5.500-7-10V6zM9 12l2 2 4-4',
    transform: 'M4 7h4l8 10h4M4 17h4l2.500-3M13.500 10 16 7h4M18 5l2 2-2 2M18 15l2 2-2 2',
    features: 'M5 6c0-1.700 3.100-3 7-3s7 1.300 7 3-3.100 3-7 3-7-1.300-7-3zM5 6v6c0 1.700 3.100 3 7 3s7-1.300 7-3V6M5 12v6c0 1.700 3.100 3 7 3s7-1.300 7-3v-6',
    train: 'M7 7l3.500 3.500M7 17l3.500-3.500M13.500 10.500 17 7M13.500 13.500 17 17M5 3.500a1.500 1.500 0 1 0 0 3 1.500 1.500 0 0 0 0-3zM5 17.500a1.500 1.500 0 1 0 0 3 1.500 1.500 0 0 0 0-3zM19 3.500a1.500 1.500 0 1 0 0 3 1.500 1.500 0 0 0 0-3zM19 17.500a1.500 1.500 0 1 0 0 3 1.500 1.500 0 0 0 0-3zM12 9.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5z',
    evaluate: 'M5 20V11M12 20V4M19 20v-6M3 20h18',
    registry: 'M12 3l8 4.500v9L12 21l-8-4.500v-9zM4 7.500l8 4.500 8-4.500M12 12v9',
    deploy: 'M21 3 10 14M21 3l-7 18-4-7-7-4z',
    host: 'M4 4h16v6H4zM4 14h16v6H4zM7.500 7h.010M7.500 17h.010M12 7h5M12 17h5',
    event: 'M12 7v5l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z'
  };
  const DETAIL_NODES = ['collect', 'validate', 'transform', 'features', 'train', 'evaluate', 'registry', 'deploy'];

  const L = {
    lanes: $('l-lanes'), edges: $('l-edges'), panels: $('l-panels'),
    particles: $('l-particles'), nodes: $('l-nodes'), top: $('l-top')
  };
  const svg = $('stage');

  /* ---------------- edges ---------------- */
  for (const k in EDGES) {
    const e = EDGES[k];
    e.el = el('path', { d: e.d, class: 'edge ' + e.cls }, L.edges);
    e.len = e.el.getTotalLength();
  }
  const tag = (x, y, text, anchor) => el('text', { x, y, class: 'tag', 'text-anchor': anchor || 'middle', text }, L.edges);
  const tagData = tag(368, 716, '');
  const kpiTag = tag(812, 584, 'KPI', 'start');

  /* ---------------- lane titles ---------------- */
  el('text', { class: 'lane-title data', 'text-anchor': 'middle', transform: 'translate(64,430) rotate(-90)', text: 'DataOps' }, L.lanes);
  const statRate = el('text', { x: 290, y: 378, class: 'lane-stat', 'text-anchor': 'middle' }, L.lanes);
  const statValid = el('text', { x: 290, y: 403, class: 'lane-stat', 'text-anchor': 'middle' }, L.lanes);
  const gKpis = el('g', { transform: 'translate(290,436)' }, L.lanes);
  el('text', { class: 'lane-title ml', 'text-anchor': 'middle', transform: 'translate(1536,430) rotate(90)', text: 'MLOps' }, L.lanes);
  const gLineage = el('g', { transform: 'translate(1310,376)' }, L.lanes);
  // 主畫面不顯示收集速率 / 通過率 / KPI 標籤 / 版本串列（細節在各節點內）
  [statRate, statValid, gLineage, gKpis].forEach(g => { g.style.display = 'none'; });

  /* ---------------- nodes ---------------- */
  const RING_C = 2 * Math.PI * 43;
  for (const id in NODES) {
    const n = NODES[id];
    const g = el('g', { class: 'node ' + n.lane, transform: `translate(${n.x},${n.y})` }, L.nodes);
    n.g = g;
    bind(el('title', {}, g), 't_' + id);
    el('circle', { r: 36, class: 'halo' }, g);
    if (id === 'train') {
      el('circle', { r: 43, class: 'ring-bg' }, g);
      n.ring = el('circle', {
        r: 43, class: 'ring', transform: 'rotate(-90)',
        'stroke-dasharray': RING_C, 'stroke-dashoffset': RING_C
      }, g);
    }
    el('circle', { r: 36, class: 'disc' }, g);
    el('path', { d: ICONS[id], class: 'ico', transform: 'translate(-19.200,-19.200) scale(1.600)', 'vector-effect': 'non-scaling-stroke' }, g);
    n.lbl = bind(el('text', { y: n.lp === 't' ? -54 : 62, class: 'lbl' }, g), id);
  }
  const badge = (id, dx, dy) => {
    const g = el('g', { class: 'badge', transform: `translate(${dx},${dy})` }, NODES[id].g);
    el('rect', { x: -19, y: -10, width: 38, height: 20, rx: 10 }, g);
    const tx = el('text', { y: 4 }, g);
    return { g, tx, val: null };
  };
  const badges = {
    features: badge('features', 30, 32),
    registry: badge('registry', 30, -32)
  };
  function setBadge(b, text) {
    if (b.val === text) return;
    const first = b.val === null;
    b.val = text;
    b.tx.textContent = text;
    if (!first) {
      b.g.classList.remove('bump');
      void b.g.getBoundingClientRect();
      b.g.classList.add('bump');
    }
  }
  function fail(id) {
    const g = NODES[id].g;
    g.classList.remove('fail');
    void g.getBoundingClientRect();
    g.classList.add('fail');
    setTimeout(() => g.classList.remove('fail'), 3200);
  }
  function flash(id) {
    const g = NODES[id].g;
    g.classList.remove('flash');
    void g.getBoundingClientRect();
    g.classList.add('flash');
    setTimeout(() => g.classList.remove('flash'), 1700);
  }

  const bolt = el('g', { class: 'bolt', transform: 'translate(980,193)' }, L.top);
  el('circle', { r: 12 }, bolt);
  el('path', { d: 'M1.500-8-5 1.500h4L-2 8l7-9.500H1z' }, bolt);

  const token = { el: el('polygon', { points: '0,-11 9.500,-5.500 9.500,5.500 0,11 -9.500,5.500 -9.500,-5.500', class: 'token', visibility: 'hidden' }, L.top), on: false };
  function moveToken(edge, dur, next) {
    token.edge = EDGES[edge]; token.p = 0; token.dur = dur; token.on = true; token.next = next || null;
    token.el.setAttribute('visibility', 'visible');
  }

  const evalBox = el('g', { class: 'evalbox', transform: 'translate(1270,184)' }, L.top);
  el('rect', { class: 'bx', x: -52, y: 0, width: 104, height: 84, rx: 12 }, evalBox);
  const evOld = el('rect', { class: 'old', x: -30, width: 22, rx: 4 }, evalBox);
  const evNew = el('rect', { class: 'new', x: 8, width: 22, rx: 4 }, evalBox);
  const evOldN = el('text', { class: 'n', x: -19 }, evalBox);
  const evNewN = el('text', { class: 'n', x: 19 }, evalBox);
  const evOldL = el('text', { x: -19, y: 77 }, evalBox);
  const evNewL = el('text', { x: 19, y: 77 }, evalBox);

  /* ---------------- centre panel: monitor ---------------- */
  const X0 = 478, X1 = 900, Y0 = 282, Y1 = 528, N = 180;
  const panelG = el('g', {}, L.panels);
  el('rect', { x: 420, y: 215, width: 760, height: 345, rx: 20, class: 'panel' }, panelG);
  const monOld = el('g', { style: 'display:none' }, L.panels);   // 舊版：曲線 + 儀表 + 分佈（保留未顯示）
  const mon = el('g', {}, L.panels);
  const det = el('g', { style: 'display:none' }, L.panels);
  const detHead = el('g', {}, det);
  const detBody = el('g', {}, det);
  [monOld, mon, det].forEach(g => panelG.appendChild(g));
  mon.style.display = 'none';

  const axisT = [0, 0.5, 1].map(f => {
    const y = Y0 + (Y1 - Y0) * f;
    el('line', { x1: X0, x2: X1, y1: y, y2: y, class: 'grid-l' }, monOld);
    return el('text', { x: X0 - 8, y: y + 3.500, class: 'axis-t' }, monOld);
  });
  const zoneFt = el('rect', { x: X0, width: X1 - X0, class: 'zone-ft' }, monOld);
  const zoneRt = el('rect', { x: X0, width: X1 - X0, class: 'zone-rt' }, monOld);
  const zoneFtL = bind(el('text', { x: X0 + 8, class: 'zone-lbl ft' }, monOld), 'finetune');
  const zoneRtL = bind(el('text', { x: X0 + 8, class: 'zone-lbl rt' }, monOld), 'retrain');
  const gClip = el('g', { 'clip-path': 'url(#chart-clip)' }, monOld);
  const accArea = el('path', { class: 'acc-area' }, gClip);
  const gMarks = el('g', {}, monOld);
  const accLine = el('path', { class: 'acc-line' }, gClip);
  const accDot = el('circle', { r: 4.500, class: 'acc-dot' }, monOld);
  const rtLine = el('line', { x1: X0, x2: X1, class: 'rt-line' }, monOld);
  const thrLine = el('line', { x1: X0, x2: X1 + 4, class: 'thr-line' }, monOld);

  const cross = el('g', { class: 'cross', visibility: 'hidden' }, monOld);
  const crossL = el('line', { y1: Y0, y2: Y1 }, cross);
  const crossB = el('rect', { width: 54, height: 22, rx: 6, y: Y0 - 4 }, cross);
  const crossT = el('text', { y: Y0 + 11.500 }, cross);
  const hit = el('rect', { x: X0, y: Y0, width: X1 - X0, height: Y1 - Y0, fill: 'transparent' }, monOld);

  const thrH = el('g', { class: 'thr-handle' }, monOld);
  bind(el('title', {}, thrH), 't_thr');
  el('rect', { x: 0, y: -12, width: 54, height: 24, rx: 12 }, thrH);
  el('path', { d: 'M8-3.500l3-3 3 3M8 3.500l3 3 3-3' }, thrH);
  const thrT = el('text', { x: 33, y: 4 }, thrH);

  el('line', { x1: 966, x2: 966, y1: 240, y2: 536, class: 'divider' }, monOld);

  const GX = 1073, GY = 322, GR = 52, GC = 2 * Math.PI * GR;
  const gauge = el('g', { transform: `translate(${GX},${GY})` }, monOld);
  el('circle', { r: GR, class: 'g-bg', transform: 'rotate(135)', 'stroke-dasharray': `${GC * 0.75} ${GC}` }, gauge);
  const gVal = el('circle', { r: GR, class: 'g-val', transform: 'rotate(135)' }, gauge);
  const gTick = el('line', { x1: GR - 8, x2: GR + 8, y1: 0, y2: 0, class: 'g-tick' }, gauge);
  const gNum = el('text', { y: 9, class: 'g-num' }, gauge);
  const gNumV = el('tspan', {}, gNum);
  const gUnit = el('tspan', { dx: 2, class: 'pct' }, gNum);
  const gVer = el('text', { y: 34, class: 'g-ver' }, gauge);

  const DX0 = 980, DX1 = 1166, DB = 530, DH = 82;
  el('line', { x1: DX0, x2: DX1, y1: DB, y2: DB, class: 'd-base' }, monOld);
  const dLive = el('path', { class: 'd-live' }, monOld);
  const dRef = el('path', { class: 'd-ref' }, monOld);
  el('line', { x1: 982, x2: 1000, y1: 414, y2: 414, class: 'd-ref' }, monOld);
  bind(el('text', { x: 1005, y: 418, class: 'lg' }, monOld), 'ref');
  el('rect', { x: 1080, y: 408, width: 16, height: 11, rx: 3, class: 'd-live' }, monOld);
  bind(el('text', { x: 1101, y: 418, class: 'lg' }, monOld), 'live');

  function bell(mu, sigma, close) {
    let d = '';
    for (let i = 0; i <= 60; i++) {
      const u = -3.200 + 6.400 * i / 60;
      const x = DX0 + (DX1 - DX0) * i / 60;
      const y = DB - DH * Math.exp(-((u - mu) ** 2) / (2 * sigma * sigma));
      d += (i ? 'L' : 'M') + x.toFixed(1) + ',' + y.toFixed(1);
    }
    return close ? d + `L${DX1},${DB}L${DX0},${DB}Z` : d;
  }

  /* ---------------- centre panel：A 觸發決策（指標離門檻多遠 + 觸發紀錄）｜B 網路成效 ---------------- */
  const TX0 = 600, TX1 = 880;
  el('rect', { class: 'z-ft', x: 730, y: 238, width: 14, height: 8, rx: 2 }, mon);
  bind(el('text', { x: 749, y: 246, class: 'lg' }, mon), 'finetune');
  el('rect', { class: 'z-rt', x: 800, y: 238, width: 14, height: 8, rx: 2 }, mon);
  bind(el('text', { x: 819, y: 246, class: 'lg' }, mon), 'retrain');
  el('line', { x1: 446, x2: 884, y1: 456, y2: 456, class: 'divider' }, mon);
  el('line', { x1: 906, x2: 906, y1: 240, y2: 536, class: 'divider' }, mon);
  const gRows = el('g', {}, mon), gEvents = el('g', {}, mon), gBen = el('g', {}, mon);
  let dragId = null, dragRt = false;
  // 軌道一律「右邊是好」，所以點往左移就是往觸發區靠近
  function trackOf(d) {
    const [lo, hi] = rangeOf(d), up = d.dir === 'up';
    return {
      lo, hi,
      x: v => { const f = (clamp(v, lo, hi) - lo) / (hi - lo); return TX0 + (TX1 - TX0) * (up ? f : 1 - f); },
      v: x => { const f = clamp((x - TX0) / (TX1 - TX0), 0, 1); return lo + (hi - lo) * (up ? f : 1 - f); }
    };
  }
  function renderRows(s) {
    gRows.textContent = '';
    const n = DEFS.length, rowH = Math.min(46, 180 / Math.max(1, n)), top = 272 + (180 - n * rowH) / 2 + rowH / 2 - 6;
    const ev = s.events && s.events[s.events.length - 1], firing = ev && ev.result === 'running' ? ev : null;
    DEFS.forEach((d, i) => {
      const m = s.metrics[d.id];
      if (!m) return;
      const y = top + i * rowH, T = trackOf(d), lv = levelOf(d, m), has = d.trigger && m.threshold != null;
      const fire = firing && firing.reason === d.id;
      const g = el('g', { class: 'mrow ' + lv + (fire ? ' fire ' + firing.kind : '') }, gRows);
      el('text', { class: 'mname', x: 446, y: y + 4, text: nm(d) }, g);
      el('text', { class: 'mval', x: 588, y: y + 4, 'text-anchor': 'end', text: fmt(m.value) + (d.unit === '%' ? '%' : '') }, g);
      el('rect', { class: 'trk', x: TX0, y: y - 3, width: TX1 - TX0, height: 6, rx: 3 }, g);
      if (has) {
        const xt = T.x(m.threshold), xr = T.x(m.retrainLine);
        el('rect', { class: 'z-rt', x: TX0, y: y - 7, width: Math.max(0, xr - TX0), height: 14, rx: 3 }, g);
        el('rect', { class: 'z-ft', x: xr + 2, y: y - 7, width: Math.max(0, xt - xr - 2), height: 14, rx: 3 }, g);
        const h = el('g', { class: 'thr-h' + (dragId === d.id ? ' on' : ''), transform: `translate(${xt},${y})` }, g);
        el('title', { text: t('t_thr') }, h);
        el('rect', { x: -9, y: -14, width: 18, height: 28, fill: 'transparent' }, h);
        el('line', { x1: 0, x2: 0, y1: -11, y2: 11 }, h);
        el('path', { d: 'M-4,-15h8l-4,5z' }, h);
        if (rowH >= 38) el('text', { class: 'kv', x: 0, y: 23, 'text-anchor': 'middle', text: fmt(m.threshold) + (d.unit === '%' ? '%' : '') }, h);
        h.addEventListener('pointerdown', e => { dragId = d.id; dragRt = false; e.preventDefault(); });
        const h2 = el('g', { class: 'thr-h rt' + (dragId === d.id && dragRt ? ' on' : ''), transform: `translate(${xr},${y})` }, g);
        el('title', { text: t('t_rt') }, h2);
        el('rect', { x: -9, y: -14, width: 18, height: 28, fill: 'transparent' }, h2);
        el('line', { x1: 0, x2: 0, y1: -11, y2: 11 }, h2);
        el('path', { d: 'M-4,15h8l-4,-5z' }, h2);
        h2.addEventListener('pointerdown', e => { dragId = d.id; dragRt = true; e.preventDefault(); });
      }
      const past = hist.length > 16 ? hist[hist.length - 16].v[d.id] : null;
      if (past != null) el('line', { class: 'trail', x1: T.x(past), x2: T.x(m.value), y1: y, y2: y }, g);
      const dot = el('circle', { class: 'mdot', cx: T.x(m.value), cy: y, r: 6 }, g);
      el('title', { text: nm(d) + ' ' + fmt(m.value) + ' ' + (d.unit || '') }, dot);
      if (d.custom) {
        const x = el('text', { class: 'mx', x: 894, y: y + 4, text: '×' }, g);
        x.addEventListener('pointerdown', () => source.removeMetric(d.id));
      }
    });
  }
  window.addEventListener('pointermove', e => {
    if (!dragId) return;
    const d = defOf(dragId), T = trackOf(d), sp = T.hi - T.lo;
    const stepV = Math.pow(10, Math.floor(Math.log10(sp / 100)));
    const nv = clamp(Math.round(T.v(svgPoint(e).x) / stepV) * stepV, T.lo + sp * 0.02, T.hi - sp * 0.04);
    if (dragRt) source.setRetrain(d.id, nv); else source.setThreshold(d.id, nv);
  });
  window.addEventListener('pointerup', () => { dragId = null; });

  // 觸發紀錄：顏色 = 微調 / 重訓，符號 = 結果
  const RES_GLYPH = { deployed: '✓', rejected: '✕', rolled_back: '↩', running: '' };
  let evKey = '';
  function renderEvents(s) {
    const evs = (s.events || []).slice(-7), key = lang + evs.map(e => e.t + e.target + e.result).join('|');
    if (key === evKey) return;          // 內容沒變就不重畫，保持可點擊
    evKey = key;
    gEvents.textContent = '';
    el('line', { class: 'ev-axis', x1: 456, x2: 884, y1: 498, y2: 498 }, gEvents);
    evs.forEach((e, i) => {
      const x = 478 + i * 62, dead = e.result === 'rejected' || e.result === 'rolled_back';
      const g = el('g', { class: 'evt ' + e.kind + ' ' + e.result }, gEvents);
      const why = e.reason === 'manual' ? t('manual') : (DEFS.find(d => d.id === e.reason) ? nm(defOf(e.reason)) : e.reason);
      el('title', { text: `${e.t} · ${t(e.kind)} · ${why}` }, g);
      el('text', { class: 'kv', x, y: 478, 'text-anchor': 'middle', text: e.t.slice(-5) }, g);
      el('circle', { cx: x, cy: 498, r: 9 }, g);
      el('text', { class: 'evt-g', x, y: 502.500, text: RES_GLYPH[e.result] || '' }, g);
      el('text', { class: 'evt-v' + (dead ? ' dead' : ''), x, y: 526, text: 'v' + e.target }, g);
      el('rect', { x: x - 28, y: 464, width: 56, height: 70, fill: 'transparent' }, g);
      g.addEventListener('click', () => { evSel = { target: e.target, t: e.t }; setView('event'); });
    });
  }

  // 網路成效：這個應用在 RAN 端帶來的改善（相對於無 AI），依模型版本
  function renderBenefit(s) {
    gBen.textContent = '';
    const b = s.benefit;
    if (!b) return;
    const gain = v => (b.dir === 'down' ? b.baseline - v : v - b.baseline) / Math.abs(b.baseline || 1) * 100;
    const now = gain(b.value);
    el('text', { class: 'sm', x: 924, y: 256, text: nm(b) }, gBen);
    const big = el('text', { class: 'hero', x: 924, y: 300 }, gBen);
    el('tspan', { text: fmt(b.value) }, big);
    el('tspan', { class: 'pct', dx: 4, text: b.unit }, big);
    const dl = el('text', { class: 'sm b', x: 1160, y: 296, 'text-anchor': 'end' }, gBen);
    el('tspan', { class: now >= 0 ? 'up-ok' : 'up-bad', text: (b.dir === 'down' ? '▼ ' : '▲ ') }, dl);
    el('tspan', { text: Math.abs(now).toFixed(0) + '%' }, dl);
    const by = 500, H = 150, vs = b.versions, max = Math.max(5, ...vs.map(x => gain(x.value))) * 1.180;
    const bw = 28, gp = Math.min(20, (236 - vs.length * bw) / Math.max(1, vs.length - 1)), x0 = 1042 - (vs.length * bw + (vs.length - 1) * gp) / 2;
    vs.forEach((x, i) => {
      const gv = Math.max(0, gain(x.value)), h = Math.max(2, gv / max * H), bx = x0 + i * (bw + gp), cur = i === vs.length - 1;
      const g = el('g', { class: 'bbar' + (cur ? ' cur' : '') }, gBen);
      el('title', { text: `v${x.v} · ${fmt(x.value)} ${b.unit} · ${gv.toFixed(1)}%` }, g);
      el('path', { d: `M${bx},${by}V${by - h + 4}a4,4 0 0 1 4,-4h${bw - 8}a4,4 0 0 1 4,4V${by}Z` }, g);
      el('text', { class: 'kv', x: bx + bw / 2, y: by + 16, 'text-anchor': 'middle', text: 'v' + x.v }, g);
    });
    el('line', { class: 'obs-before', x1: 924, x2: 1160, y1: by, y2: by }, gBen);
    el('text', { class: 'kv', x: 1160, y: by + 32, 'text-anchor': 'end', text: t('no_ai') + ' ' + fmt(b.baseline) + ' ' + b.unit }, gBen);
  }

  /* ---------------- 迴圈大小：0 = 最小（中間沒有內容）、1 = 展開（中間顯示詳細頁） ---------------- */
  let LP = -1, LPT = 0;
  const lerp = (a, b, p) => a + (b - a) * p;
  const laneT = [...L.lanes.querySelectorAll('.lane-title')];
  function layout(p) {
    const TOP = lerp(470, 130, p), MID = (TOP + 730) / 2, off = lerp(-170, 0, p);
    const PT = lerp(522, 215, p), PB = lerp(590, 560, p), N = NODES;
    N.validate.y = N.registry.y = MID;
    ['transform', 'features', 'train', 'evaluate'].forEach(k => { N[k].y = TOP; });
    for (const id in N) N[id].g.setAttribute('transform', `translate(${N[id].x},${N[id].y})`);
    const D = {
      collect_validate: `M300,730 L260,730 A110,110 0 0 1 150,620 L150,${MID}`,
      validate_transform: `M150,${MID} L150,${TOP + 110} A110,110 0 0 1 260,${TOP} L330,${TOP}`,
      transform_features: `M330,${TOP} L620,${TOP}`,
      features_train: `M620,${TOP} L980,${TOP}`,
      train_evaluate: `M980,${TOP} L1270,${TOP}`,
      evaluate_registry: `M1270,${TOP} L1340,${TOP} A110,110 0 0 1 1450,${TOP + 110} L1450,${MID}`,
      registry_serve: `M1450,${MID} L1450,620 A110,110 0 0 1 1340,730 L1300,730`,
      ran_monitor: `M800,600 L800,${PB}`,
      monitor_train: `M980,${PT} L980,${TOP + 42}`
    };
    for (const k in D) { EDGES[k].el.setAttribute('d', D[k]); EDGES[k].len = EDGES[k].el.getTotalLength(); }
    laneT[0].setAttribute('transform', `translate(64,${MID}) rotate(-90)`);
    laneT[1].setAttribute('transform', `translate(1536,${MID}) rotate(90)`);
    bolt.setAttribute('transform', `translate(980,${TOP + 63})`);
    evalBox.setAttribute('transform', `translate(1270,${TOP + 54})`);
    kpiTag.style.opacity = p;
    Object.keys(L).forEach(k => L[k].setAttribute('transform', `translate(0,${off})`));
    panelG.style.display = p < 0.02 ? 'none' : '';
    panelG.style.opacity = p;
    hub.style.display = p > 0.98 ? 'none' : '';
    hub.style.opacity = 1 - p;
    document.body.classList.toggle('compact', p < 0.98);
  }
  function tickLayout(dt) {
    if (LP === LPT) return;
    LP = LP < 0 ? LPT : LPT > LP ? Math.min(LPT, LP + dt / 0.42) : Math.max(LPT, LP - dt / 0.42);
    layout(LP < 0.5 ? 2 * LP * LP : 1 - Math.pow(-2 * LP + 2, 2) / 2);
  }
  // 最小狀態下的摘要列：各觸發指標離門檻多遠 + 網路成效；點擊展開監控頁
  const hub = el('g', { class: 'hub' }, L.panels);
  el('rect', { x: 420, y: 528, width: 760, height: 60, rx: 18, class: 'panel' }, hub);
  const hubIn = el('g', { style: 'pointer-events:none' }, hub);
  bind(el('title', {}, hub), 't_hub');
  hub.addEventListener('click', () => setView('monitor'));
  function renderHub(s) {
    hubIn.textContent = '';
    const ds = DEFS.filter(d => d.trigger && s.metrics[d.id] && s.metrics[d.id].threshold != null).slice(0, 3);
    ds.forEach((d, i) => {
      const m = s.metrics[d.id], x0 = 444 + i * 178, w = 150, lv = levelOf(d, m), lohi = rangeOf(d), up = d.dir === 'up';
      const gx = v => { const f = (clamp(v, lohi[0], lohi[1]) - lohi[0]) / (lohi[1] - lohi[0]); return x0 + w * (up ? f : 1 - f); };
      const g = el('g', { class: 'mrow ' + lv }, hubIn);
      el('text', { class: 'kv', x: x0, y: 549, text: nm(d) }, g);
      el('text', { class: 'mval', x: x0 + w, y: 549, 'text-anchor': 'end', style: 'font-size:12px', text: fmt(m.value) + (d.unit === '%' ? '%' : '') }, g);
      el('rect', { class: 'trk', x: x0, y: 564, width: w, height: 5, rx: 2.500 }, g);
      el('rect', { class: 'z-rt', x: x0, y: 561, width: Math.max(0, gx(m.retrainLine) - x0), height: 11, rx: 2.500 }, g);
      el('rect', { class: 'z-ft', x: gx(m.retrainLine) + 1.500, y: 561, width: Math.max(0, gx(m.threshold) - gx(m.retrainLine) - 1.500), height: 11, rx: 2.500 }, g);
      el('circle', { class: 'mdot', cx: gx(m.value), cy: 566.500, r: 5 }, g);
    });
    const b = s.benefit;
    if (b) {
      const gain = (b.dir === 'down' ? b.baseline - b.value : b.value - b.baseline) / Math.abs(b.baseline || 1) * 100;
      el('line', { class: 'divider', x1: 984, x2: 984, y1: 540, y2: 576 }, hubIn);
      el('text', { class: 'kv', x: 1002, y: 549, text: nm(b) }, hubIn);
      el('text', { class: 'mval', x: 1002, y: 571, style: 'font-size:16px', text: fmt(b.value) + ' ' + b.unit }, hubIn);
      const dl = el('text', { class: 'sm b', x: 1160, y: 571, 'text-anchor': 'end' }, hubIn);
      el('tspan', { class: gain >= 0 ? 'up-ok' : 'up-bad', text: b.dir === 'down' ? '▼ ' : '▲ ' }, dl);
      el('tspan', { text: Math.abs(gain).toFixed(0) + '%' }, dl);
    }
  }
  const monClose = el('g', { class: 'det-close', transform: 'translate(1156,236)' }, mon);
  el('circle', { r: 11 }, monClose);
  el('path', { d: 'M-4-4l8 8M4-4l-8 8' }, monClose);
  monClose.addEventListener('click', () => setView('none'));

  /* ---------------- RAN（外部系統）：SMO › Non-RT RIC（rApp）/ Near-RT RIC（xApp）/ 基站 ---------------- */
  const ran = el('g', {}, L.panels);
  el('rect', { x: 400, y: 600, width: 690, height: 284, rx: 20, class: 'panel' }, ran);
  bind(el('text', { x: 1158, y: 604, class: 'host-t' }, ran), 'host');
  el('text', { x: 422, y: 631, class: 'ran-title', text: 'O-RAN' }, ran);
  const smoBox = el('rect', { class: 'ric', x: 920, y: 614, width: 156, height: 142, rx: 14 }, ran);
  const smoT = el('text', { class: 'ric-t', x: 934, y: 633, text: 'SMO' }, ran);
  const nonBox = el('rect', { class: 'ric in', x: 930, y: 642, width: 136, height: 106, rx: 11 }, ran);
  const nonT = el('text', { class: 'ric-t', x: 942, y: 660, text: 'Non-RT RIC' }, ran);
  const nearBox = el('rect', { class: 'ric', x: 920, y: 774, width: 156, height: 100, rx: 14 }, ran);
  const nearT = el('text', { class: 'ric-t', x: 934, y: 793, text: 'Near-RT RIC' }, ran);
  const a1L = el('line', { class: 'bus', x1: 960, x2: 960, y1: 756, y2: 774 }, ran);
  const a1T = el('text', { class: 'tag', x: 968, y: 769, text: 'A1' }, ran);
  [smoBox, smoT, nonBox, nonT, nearBox, nearT, a1L, a1T].forEach(e => e.remove());     // 改由 renderRanCtl 依每個 RAN 動態繪製
  const gCtl = el('g', {}, ran);
  const gLinks = el('g', {}, ran);
  const gTowers = el('g', {}, ran);
  const gUes = el('g', {}, ran);
  const gApps = el('g', {}, ran);
  let hostSel = null, hostShown = null;
  const BY = 830, RCX = 655;
  let TX = [], loads = [], UES = [], AY = BY - 62, SPREAD = 150, ranKey = '';
  function buildRan(srcs) {
    ranKey = srcs.map(x => x.id).join('+');
    gLinks.textContent = ''; gTowers.textContent = ''; gUes.textContent = ''; gCtl.textContent = '';
    const n = srcs.reduce((a, x) => a + x.cells, 0);
    const gap = Math.min(130, 400 / Math.max(1, n - 1));
    const k = n > 8 ? 0.62 : n > 5 ? 0.8 : 1;
    AY = BY - 62 * k;
    SPREAD = Math.min(140, Math.max(56, gap * 1.500));
    TX = Array.from({ length: n }, (_, i) => RCX + (i - (n - 1) / 2) * gap);
    KS = k; GRPS = [];
    loads = TX.map(x => {
      const g = el('g', { transform: `translate(${x},${BY}) scale(${k})` }, gTowers);
      el('path', { class: 'mast', d: 'M-13,0L0,-58L13,0M-8.500,-20H8.500M-4.500,-40H4.500' }, g);
      el('circle', { class: 'ant', cx: 0, cy: -62, r: 4 }, g);
      [13, 22].forEach((R, i) => {
        const c = R * 0.707;
        el('path', { class: 'wave' + (i ? ' w2' : ''), d: `M${-c},${-62 - c}A${R},${R} 0 0 0 ${-c},${-62 + c}` }, g);
        el('path', { class: 'wave' + (i ? ' w2' : ''), d: `M${c},${-62 - c}A${R},${R} 0 0 1 ${c},${-62 + c}` }, g);
      });
      const w = Math.min(64, gap * 0.8);
      el('rect', { class: 'load-bg', x: x - w / 2, y: BY + 9, width: w, height: 6, rx: 3 }, gTowers);
      const bar = el('rect', { class: 'load', x: x - w / 2, y: BY + 9, width: w / 2, height: 6, rx: 3 }, gTowers);
      bar._w = w;
      return bar;
    });
    let idx = 0;
    srcs.forEach(x => {
      const a = TX[idx], b = TX[idx + x.cells - 1], pad = Math.min(28, gap * 0.4);
      idx += x.cells;
      GRPS.push({ id: x.id, i0: idx - x.cells, i1: idx - 1, cx: (a + b) / 2, x0: a - pad });
      el('path', { class: 'grp ' + x.kind, d: `M${a - pad},${BY + 22}H${b + pad}` }, gTowers);
      if (b - a + 2 * pad >= x.name.length * 5.800 || srcs.length === 1) {
        el('text', { class: 'grp-t', x: (a + b) / 2, y: BY + 38, text: x.name }, gTowers);
      }
      const cu = el('g', { class: 'cu' }, gTowers);      // 這組基站的 CU
      el('rect', { x: a - pad - 15, y: BY + 14, width: 30, height: 16, rx: 5 }, cu);
      el('text', { x: a - pad, y: BY + 26, text: 'CU' }, cu);
    });
    UES = [];
    const count = clamp(10 * n, 14, 60);
    for (let i = 0; i < count; i++) {
      const cell = i % n;
      const u = {
        cell, x: TX[cell] + (Math.random() - 0.5) * SPREAD, y: 672 + Math.random() * 140,
        tx: 0, ty: 0, wait: 0, q: Math.random(), re: Math.random() * 4,
        line: el('line', { class: 'ue-link' }, gLinks),
        dot: el('circle', { class: 'ue', r: n > 8 ? 2.600 : 3.200 }, gUes)
      };
      u.tx = u.x; u.ty = u.y;
      UES.push(u);
    }
    ctlKey = '';
    if (S) renderRanCtl(S.ran, false, S);
  }

  // app 與模型（多對多）：app 在 RIC 內，模型在平台的推論主機上，連線表示哪個 app 取用哪個模型
  const HEX = '0,-13 11.300,-6.500 11.300,6.500 0,13 -11.300,6.500 -11.300,-6.500';
  let ctlKey = '';
  // 每個 RAN 自己的 SMO / RIC 與 app 同時列出（不切換視角）；基站群組由上到下對應右側的 RAN 區塊
  let GRPS = [], KS = 1;
  const TAP = { smo: 'SMO', ric: 'RIC', cu: 'CU' };
  const openOf = x => (x.open || ['ric'].concat(x.smo ? ['smo'] : [])).filter(k => k !== 'smo' || x.smo);
  function renderRanCtl(rv, bump, s) {
    if (!rv) return;
    const xs = srcDefs(), n = xs.length;
    // 各位置目前的部署階段：pending / updating / done（部署中）、observing（上線觀察）、reverted（剛被退回）
    const dep = s && s.deploy, run = s && s.run, phase = {};
    if (dep && run && (run.stage === 'deploy' || run.stage === 'observe')) {
      dep.steps.forEach(st => { if (st.id.startsWith('host:')) phase[st.id.slice(5)] = run.stage === 'observe' ? 'observing' : st.state; });
    } else if (dep && s.status === 'rollback') {
      dep.steps.forEach(st => { if (st.id.startsWith('host:')) phase[st.id.slice(5)] = 'reverted'; });
    }
    const key = JSON.stringify(rv) + sel.useCase + lang + xs.map(x => x.id).join() + JSON.stringify(phase) + JSON.stringify(ucDef().collect);
    if (key === ctlKey && !bump) return;
    ctlKey = key;
    gApps.textContent = ''; gCtl.textContent = '';
    const MX = 1140, P = CFG.positions, bh = (260 - 12 * (P.length - 1)) / P.length;
    const box = i => ({ y: 614 + i * (bh + 12), h: bh });
    const at = {}, kind = run ? run.kind : 'retrain';
    P.forEach((p, i) => {
      const b = box(i), ms = rv.models.filter(m => m.position === p.id), gy = Math.min(32, (b.h - 46) / Math.max(1, ms.length));
      const ph = ms.some(m => m.useCase === sel.useCase) ? phase[p.id] : null, cy = b.y + b.h / 2;
      const way = `M1262,730 C1236,730 1236,${cy} 1208,${cy}`;
      el('path', { class: 'dep-way ' + kind + (ph ? ' ' + ph : ''), d: way }, gApps);
      if (ph === 'updating') {            // 模型封包從部署節點送往這個位置
        [0, 0.45].forEach(delay => {
          const tk = el('polygon', { class: 'dep-pkt ' + kind, points: HEX, transform: 'scale(0.450)' }, gApps);
          el('animateMotion', { dur: '0.9s', begin: delay + 's', repeatCount: 'indefinite', path: way }, tk);
        });
      }
      const g = el('g', { class: 'pos ' + kind + (ph ? ' ' + ph : '') }, gApps);
      bind(el('title', {}, g), 't_host');
      el('rect', { x: 1108, y: b.y, width: 100, height: b.h, rx: 12 }, g);
      el('text', { class: 'pos-t', x: 1158, y: b.y + 17, text: p.name }, g);
      if (ph === 'updating') {
        el('rect', { class: 'load-bg', x: 1120, y: b.y + b.h - 12, width: 76, height: 4, rx: 2 }, g);
        el('rect', { class: 'pos-load', x: 1120, y: b.y + b.h - 12, width: 26, height: 4, rx: 2 }, g);
      }
      if (ph === 'observing') el('circle', { class: 'pos-eye', cx: 1196, cy: b.y + 13, r: 3.500 }, g);
      g.addEventListener('click', () => { hostSel = p.id; setView(view === 'host' && hostShown === p.id ? 'none' : 'host'); });
      const top = b.y + 26, bot = b.y + b.h - 14;
      ms.forEach((m, j) => { at[m.useCase + '@' + p.id] = (top + bot) / 2 + (j - (ms.length - 1) / 2) * gy; m._ph = m.useCase === sel.useCase ? ph : null; });
    });
    const md = (uc, pos) => rv.models.find(x => x.useCase === uc && x.position === pos);
    // RAN 區塊
    const taps = [], cus = [], used = Object.keys(ucDef().collect).filter(k => (ucDef().collect[k] || []).length).map(k => CFG.interfaces[k].from);
    const rh = (260 - 8 * (n - 1)) / n, tall = rh >= 110;
    xs.forEach((src, i) => {
      const y0 = 614 + i * (rh + 8), grp = GRPS.find(q => q.id === src.id);
      el('rect', { class: 'ric ' + src.kind, x: 920, y: y0, width: 156, height: rh, rx: 12 }, gApps);
      el('text', { class: 'ric-t', x: 930, y: y0 + 15, text: src.name }, gApps);
      const lanes = [['rApp', src.smo, 'SMO'], ['xApp', src.ric, 'Near-RT RIC']];
      const chips = [];
      if (tall) {
        const lh = (rh - 28) / 2;
        lanes.forEach(([type, nmv, generic], j) => {
          const ly = y0 + 22 + j * (lh + 3);
          el('rect', { class: 'ric in' + (nmv ? '' : ' none'), x: 927, y: ly, width: 142, height: lh, rx: 9 }, gApps);
          el('text', { class: 'kv' + (nmv ? '' : ' none'), x: 935, y: ly + 13, text: generic }, gApps);
          if (!nmv) return;
          rv.apps.filter(a => a.type === type && (src.apps || []).includes(a.id)).forEach((a, k) => chips.push({ a, x: 935 + k * 44, y: ly + lh - 14, w: 40 }));
        });
        if (src.smo) el('text', { class: 'tag', x: 1066, y: y0 + 22 + lh + 13, 'text-anchor': 'end', text: 'A1' }, gApps);
      } else {
        let k = 0;
        lanes.forEach(([type, nmv]) => {
          if (!nmv) return;
          const as = rv.apps.filter(a => a.type === type && (src.apps || []).includes(a.id));
          as.forEach(a => chips.push({ a, x: 928 + (k++) * 35, y: y0 + rh - 14, w: 32, small: true }));
          if (type === 'rApp' && as.length) { el('line', { class: 'divider', x1: 928 + k * 35 - 1.500, x2: 928 + k * 35 - 1.500, y1: y0 + rh - 24, y2: y0 + rh - 4 }, gApps); }
        });
      }
      chips.forEach(c => c.a.models.forEach(m => {
        const d = md(m, c.a.position), y = at[m + '@' + c.a.position];
        if (!d || y == null) return;
        el('path', {
          class: 'lnk' + (m === sel.useCase ? ' cur' : '') + (d.state === 'frozen' ? ' frozen' : ''),
          d: `M${c.x + c.w},${c.y} H1078 C1104,${c.y} ${MX - 40},${y} ${MX - 13},${y}`
        }, gApps);
      }));
      chips.forEach(c => {
        const g = el('g', { class: 'app' + (c.a.type === 'rApp' ? ' r' : ' x') + (c.a.models.length ? '' : ' off') + (c.small ? ' small' : '') }, gApps);
        el('title', { text: c.a.name + ' · ' + src.name }, g);
        el('rect', { x: c.x, y: c.y - 10, width: c.w, height: 20, rx: 6 }, g);
        el('text', { x: c.x + c.w / 2, y: c.y + 4, text: c.a.short || c.a.id.toUpperCase() }, g);
      });
      // 控制面：E2（Near-RT RIC ↔ 基站）、O1（SMO ↔ CU，有 SMO 才有）
      const lhh = (rh - 28) / 2, yS = tall ? y0 + 22 + lhh / 2 : y0 + rh / 2 - 5, yR = tall ? y0 + 25 + lhh * 1.500 : y0 + rh / 2 + 5;
      if (grp) {
        TX.slice(grp.i0, grp.i1 + 1).forEach(x => el('path', { class: 'ctl', d: `M920,${yR} C${Math.max(x + 40, 880)},${yR} ${x + 26},${AY - 60 * KS} ${x},${AY - 30 * KS}` }, gCtl));
        if (src.smo) el('path', { class: 'ctl o1', d: `M920,${yS} C860,${yS} ${grp.x0 + 10},${BY - 60} ${grp.x0},${BY + 14}` }, gCtl);
      }
      // 資料收集的接取點：RAN 有開放的節點（SMO → O1、Near-RT RIC → E2、CU）；這個情境有在收的才亮
      const open = openOf(src);
      [['smo', yS, 'O1'], ['ric', yR, 'E2']].forEach(([tap, ys, lbl]) => { if (open.includes(tap)) taps.push({ y: ys, on: used.includes(tap), lbl, tip: src.name + ' · ' + TAP[tap] + ' · ' + lbl }); });
      if (open.includes('cu') && grp) cus.push({ x: grp.x0, on: used.includes('cu'), tip: src.name + ' · CU' });
    });
    // 上方匯流排：各 SMO / RIC 接取點 → 沿 RAN 區塊左側往上 → 面板頂端 → 資料收集
    const OUT = 'Q412,730 400,730', dim = [], lit = [];
    taps.forEach(q => {
      (q.on ? lit : dim).push(`M920,${q.y}H909`);
      el('title', { text: q.tip }, el('circle', { class: 'tap-p' + (q.on ? ' on' : ''), cx: 920, cy: q.y, r: 3 }, gCtl));
      el('text', { class: 'tag tap-t' + (q.on ? ' on' : ''), x: 904, y: q.y - 4, 'text-anchor': 'end', text: q.lbl }, gCtl);
    });
    const top = y => `M909,${y}V648Q909,642 903,642H424Q412,642 412,654V718` + OUT;
    if (taps.length) dim.push(top(Math.max(...taps.map(q => q.y))));
    if (taps.some(q => q.on)) lit.push(top(Math.max(...taps.filter(q => q.on).map(q => q.y))));
    // 下方匯流排：各 CU → 面板底端 → 資料收集
    cus.forEach(q => {
      (q.on ? lit : dim).push(`M${q.x},${BY + 30}V878`);
      el('title', { text: q.tip }, el('circle', { class: 'tap-p' + (q.on ? ' on' : ''), cx: q.x, cy: BY + 30, r: 3 }, gCtl));
    });
    const bot = x => `M${x},878H424Q412,878 412,866V742` + OUT;
    if (cus.length) dim.push(bot(Math.max(...cus.map(q => q.x))));
    if (cus.some(q => q.on)) lit.push(bot(Math.max(...cus.filter(q => q.on).map(q => q.x))));
    dim.forEach(d => el('path', { class: 'tap', d }, gCtl));
    lit.forEach(d => el('path', { class: 'tap on', d }, gCtl));
    rv.models.forEach(d => {
      const m = d.useCase, u = CFG.useCases.find(x => x.id === m), cur = m === sel.useCase, y = at[m + '@' + d.position];
      if (y == null) return;
      const ph = d._ph, fresh = ph === 'done' || ph === 'observing';
      const g = el('g', {
        class: 'mdl ' + d.state + (cur ? ' cur' : '') + (cur && bump ? ' bump' : '') + (ph ? ' ' + ph + ' ' + kind : ''),
        transform: `translate(${MX},${y}) scale(0.920)`, style: 'pointer-events:none'
      }, gApps);
      el('polygon', { points: HEX }, g);
      if (u) el('path', { class: 'mdl-ico', d: u.icon, transform: 'translate(-7.200,-7.200) scale(0.600)' }, g);
      const ver = ph === 'updating' ? `v${dep.prev}›v${dep.version}` : 'v' + (ph === 'done' ? dep.version : d.version);
      el('text', { x: 17, y: 4, text: ver }, g);
      if (fresh) el('path', { class: 'mdl-ok', d: 'M-21,0l3,3 5,-6' }, g);
    });
  }

  /* ---------------- particles ---------------- */
  const P = [];
  const DATA_CHAIN = ['ran_collect', 'collect_validate', 'validate_transform', 'transform_features'];
  const COL = { data: '#38a4ff', drift: '#f5b83d', bad: '#f2605f', ctrl: '#19c3a0', kpi: '#cfd8ea', ml: '#a48cff' };
  function spawn(edge, o) {
    if (P.length > 220) return;
    const c = el('circle', { r: o.r || 3.200, fill: o.color }, L.particles);
    P.push({ edge, pos: 0, speed: o.speed || 170, el: c, kind: o.kind, chain: o.chain || null, ci: 0 });
  }
  function kill(i) { P[i].el.remove(); P.splice(i, 1); }
  const acc = { data: 0, ctrl: 0, kpi: 0, train: 0 };

  /* ---------------- state ---------------- */
  let S = null, SPEED = 1;
  let DEFS = [], FEATS = [], selMetric = 'perf', view = 'none';
  const dsName = ver => { const d = S && S.data.datasets.find(x => x.ver === ver); return d && d.name ? d.name : 'D' + ver; };
  const dsShort = ver => { const d = S && S.data.datasets.find(x => x.ver === ver); return d && d.short ? d.short : dsName(ver); };
  const isDetail = () => view !== 'monitor' && view !== 'none';
  const hist = [];
  const markers = [];
  let lineage = null;
  let lastDeployed = null, lastStage = null, lastKind = 'retrain';
  let hoverX = null, lastOverview = {}, bumpModel = false, lastStatus = null;

  const source = window.createDataSource(CFG);
  source.on('state', onState);
  source.on('reset', onReset);
  source.on('defs', d => {
    DEFS = d;
    if (!DEFS.some(x => x.id === selMetric)) selMetric = DEFS[0].id;
    renderChips();
    if (S) { renderRows(S); renderEvents(S); renderBenefit(S); }
  });
  source.on('overview', o => {
    lastOverview = o;
    for (const id in tabEls) tabEls[id].st.className = 'st ' + (o[id] || 'healthy');
  });

  /* ---------------- 用例 / RAN 來源選擇 ---------------- */
  const sel = { sources: [CFG.sources[0].id], useCase: CFG.useCases[0].id };
  const ucDef = () => CFG.useCases.find(u => u.id === sel.useCase);
  const srcDefs = () => CFG.sources.filter(x => sel.sources.includes(x.id));
  const tabEls = {};
  const pop = $('pop');
  function openPop(anchor, cls) {
    const fr = $('frame').getBoundingClientRect(), r = anchor.getBoundingClientRect();
    pop.className = 'pop ' + (cls || '');
    pop.style.width = ''; pop.style.top = ''; pop.onclick = ev => ev.stopPropagation();
    pop.style.left = Math.min(r.left - fr.left, fr.width * 0.78) + 'px';
    pop.innerHTML = '';
    pop.hidden = false;
    return pop;
  }
  const mkBtn = (text, cls, fn) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'act ' + (cls || ''); b.textContent = text;
    b.onclick = ev => { ev.stopPropagation(); fn(b); };
    return b;
  };
  const delBtn = id => mkBtn(t('del'), 'danger', b => {
    if (!b.classList.contains('sure')) { b.classList.add('sure'); b.textContent = t('sure'); return; }
    pop.hidden = true; source.deleteUseCase(id);
  });
  function renderTabs() {
    const box = $('tabs');
    box.innerHTML = '';
    for (const k in tabEls) delete tabEls[k];
    const act = CFG.useCases.filter(u => !u.archived), arch = CFG.useCases.filter(u => u.archived);
    act.forEach(u => {
      const b = document.createElement('button');
      const on = u.id === sel.useCase;
      b.className = 'tab' + (on ? ' on' : '');
      b.innerHTML = `<svg viewBox="0 0 24 24"><path d="${u.icon}"/></svg><span class="nm"></span><span class="st"></span>` + (on ? '<span class="more">⋯</span>' : '');
      b.querySelector('.nm').textContent = u.name[lang] || u.name.zh;
      b.onclick = ev => {
        ev.stopPropagation();
        if (ev.target.classList.contains('more')) {
          const p = openPop(b, 'menu');
          p.style.width = 'calc(var(--u) * 250)';
          const a = mkBtn(t('arch_keep'), '', () => { pop.hidden = true; source.archiveUseCase(u.id, true, true); });
          const a2 = mkBtn(t('arch_stop'), '', () => { pop.hidden = true; source.archiveUseCase(u.id, true, false); });
          const d = delBtn(u.id);
          a.disabled = a2.disabled = d.disabled = act.length <= 1;
          p.append(a, a2, d);
          return;
        }
        pop.hidden = true;
        sel.useCase = u.id; source.select(sel);
      };
      box.appendChild(b);
      tabEls[u.id] = { b, st: b.querySelector('.st') };
    });
    const add = document.createElement('button');
    add.className = 'tab add'; add.textContent = '+';
    add.onclick = ev => { ev.stopPropagation(); openUcForm(add); };
    box.appendChild(add);
    for (const id in tabEls) tabEls[id].st.className = 'st ' + (lastOverview[id] || 'healthy');
    if (arch.length) {
      const ab = document.createElement('button');
      ab.className = 'tab arch';
      ab.innerHTML = '<svg viewBox="0 0 24 24"><path d="M3 5h18v4H3zM5 9v10h14V9M10 13h4"/></svg><span class="cnt"></span>';
      ab.querySelector('.cnt').textContent = arch.length;
      ab.title = t('archived');
      ab.onclick = ev => {
        ev.stopPropagation();
        const p = openPop(ab, 'menu');
        p.style.width = 'calc(var(--u) * 380)';
        arch.forEach(u => {
          const row = document.createElement('div');
          row.className = 'item';
          const n = document.createElement('span'); n.className = 'nm'; n.textContent = u.name[lang] || u.name.zh;
          row.append(n);
          if (u.keepDeployed) row.append(mkBtn(t('undeploy'), '', () => { pop.hidden = true; source.undeployUseCase(u.id); }));
          row.append(mkBtn(t('restore'), '', () => { pop.hidden = true; source.archiveUseCase(u.id, false); }), delBtn(u.id));
          p.appendChild(row);
        });
      };
      box.appendChild(ab);
    }
  }
  function openUcForm(anchor) {
    const p = openPop(anchor, '');
    const f = document.createElement('form');
    f.autocomplete = 'off';
    f.style.cssText = 'display:flex;flex-direction:column;gap:inherit';
    const chips = (name, list, on) => list.map(([v, label]) => `<label><input type="checkbox" name="${name}" value="${v}"${on(v) ? ' checked' : ''}><span>${label}</span></label>`).join('');
    f.innerHTML = `
      <label><span>${t('u_name')}</span><input name="name" required maxlength="14"></label>
      <div class="row">
        <label><span>${t('u_if')}</span><select name="dataIf">${Object.keys(CFG.interfaces).map(i => `<option>${i}</option>`).join('')}</select></label>
        <label><span>${t('u_metric')}</span><input name="metric" maxlength="14"></label>
      </div>
      <label><span>${t('u_kpis')}</span><div class="kchips" id="uc-kpis"></div></label>
      <label><span>${t('u_env')}</span><div class="kchips">${chips('src', CFG.sources.map(x => [x.id, x.name]), v => v === CFG.sources[0].id)}</div></label>
      <label><span>${t('u_host')}</span><div class="kchips">${chips('app', CFG.apps.map(a => [a.id, (a.short || a.id) + ' · ' + a.type]), v => v === CFG.apps[0].id)}</div></label>
      <button type="submit" class="btn">${t('u_add')}</button>`;
    const fillKpis = () => {
      f.querySelector('#uc-kpis').innerHTML = chips('kpi', CFG.interfaces[f.elements.dataIf.value].items.map(k => [k, k]), v => CFG.interfaces[f.elements.dataIf.value].items.indexOf(v) < 3);
    };
    f.elements.dataIf.onchange = fillKpis;
    fillKpis();
    f.onsubmit = ev => {
      ev.preventDefault();
      const name = f.elements.name.value.trim();
      const kpis = [...f.querySelectorAll('[name=kpi]:checked')].map(c => c.value);
      const srcs = [...f.querySelectorAll('[name=src]:checked')].map(c => c.value);
      const apps = [...f.querySelectorAll('[name=app]:checked')].map(c => c.value);
      if (!name || !kpis.length || !apps.length || !srcs.length) return;
      const metric = f.elements.metric.value.trim() || (lang === 'zh' ? '模型準確率' : 'Model accuracy');
      pop.hidden = true;
      source.addUseCase({
        id: 'uc' + Date.now().toString(36), name: { zh: name, en: name }, metric: { zh: metric, en: metric },
        collect: { [f.elements.dataIf.value]: kpis }, apps, sources: srcs, metrics: [],
        icon: 'M12 3l2.600 5.600 6.100.700-4.500 4.200 1.200 6L12 16.500 6.600 19.500l1.200-6L3.300 9.300l6.100-.700z'
      });
    };
    p.appendChild(f);
    f.elements.name.focus();
  }
  pop.onclick = ev => ev.stopPropagation();
  source.on('usecases', () => {
    if (!CFG.useCases.some(u => u.id === sel.useCase && !u.archived)) return;   // 目前情境被移除時，後續的 reset 會整個重畫
    FEATS = source.features();
    renderSelection();
    if (isDetail()) openDetail();
  });

  const srcMenu = $('src-menu');
  CFG.sources.forEach(x => {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.id = x.id;
    b.innerHTML = `<span class="box"></span><span class="kind ${x.kind}"></span><span>${x.name}</span>`;
    b.onclick = ev => {
      ev.stopPropagation();
      const on = sel.sources.includes(x.id);
      if (on && sel.sources.length === 1) return;           // 至少保留一個來源
      sel.sources = CFG.sources.map(c => c.id).filter(id => (id === x.id ? !on : sel.sources.includes(id)));
      source.select(sel);
    };
    srcMenu.appendChild(b);
  });
  $('src-btn').onclick = ev => { ev.stopPropagation(); srcMenu.hidden = !srcMenu.hidden; };
  document.addEventListener('click', ev => {
    srcMenu.hidden = true;
    pop.hidden = true;
    if (!$('mform').contains(ev.target) && !ev.target.closest('.chip.add')) $('mform').hidden = true;
  });

  function renderSelection() {
    const u = ucDef(), xs = srcDefs();
    renderTabs();
    $('src-name').textContent = xs.length === 1 ? xs[0].name : xs.length + t('nsrc');
    const kinds = [...new Set(xs.map(x => x.kind))];
    $('src-kinds').innerHTML = kinds.map(k => `<span class="kind ${k}"></span>`).join('');
    document.querySelectorAll('#srcsel .kind').forEach(k => { k.textContent = t(k.classList.contains('sim') ? 'sim' : 'real'); });
    srcMenu.querySelectorAll('button').forEach(b => b.classList.toggle('on', sel.sources.includes(b.dataset.id)));
    tagData.textContent = u.dataIf;
    gKpis.textContent = '';
    const w = u.kpis.length > 3 ? 42 : 50, gap = u.kpis.length > 3 ? 4 : 6, x0 = 12 - (u.kpis.length * w + (u.kpis.length - 1) * gap) / 2;
    u.kpis.forEach((k, i) => {
      const g = el('g', { class: 'kpi', transform: `translate(${x0 + i * (w + gap)},0)` }, gKpis);
      el('rect', { width: w, height: 22, rx: 11 }, g);
      el('text', { x: w / 2, y: 15, text: k }, g);
    });
    const kpiSel = $('mform').elements.kpi;
    kpiSel.innerHTML = u.kpis.map(k => `<option>${k}</option>`).join('');
  }

  function onReset(r) {
    sel.useCase = source.sel.useCase;
    sel.sources = source.sel.sources.slice();
    dsSel = null; dsPrev = null; storeKey = ''; dsOff = null; dsCol = 0; dsRow = null; regSel = null; regKey = ''; regOff = 0; ctlKey = '';
    hist.length = 0; markers.length = 0;
    r.history.forEach(h => hist.push(h));
    r.markers.forEach(m => markers.push(m));
    DEFS = r.defs; FEATS = r.features;
    if (!DEFS.some(d => d.id === selMetric)) selMetric = DEFS[0].id;
    lineage = r.lineage; lastDeployed = null; lastStage = null; lastStatus = null; S = null;
    for (const k in badges) { badges[k].val = null; }
    while (P.length) kill(0);
    token.on = false; token.el.setAttribute('visibility', 'hidden');
    const xs = srcDefs();
    if (ranKey !== xs.map(x => x.id).join('+')) buildRan(xs);
    $('mform').hidden = true;
    renderSelection();
    renderChips();
    if (lineage) renderLineage();
    if (isDetail()) openDetail();
  }

  /* ---------------- 指標：切換 / 自訂 ---------------- */
  const defOf = id => DEFS.find(d => d.id === id) || DEFS[0];
  function rangeOf(d) {
    if (d.min != null && d.max != null) return [d.min, d.max];
    const xs = [d.good, d.bad];
    if (d.threshold != null) xs.push(d.threshold, d.dir === 'up' ? d.threshold - d.gap : d.threshold + d.gap);
    const lo = Math.min(...xs), hi = Math.max(...xs), pad = (hi - lo) * 0.15 || 1;
    return [lo >= 0 ? Math.max(0, lo - pad) : lo - pad, hi + pad];
  }
  function levelOf(d, m) {
    if (!m || !d.trigger || m.threshold == null) return 'none';
    const up = d.dir === 'up';
    if (up ? m.value < m.retrainLine : m.value > m.retrainLine) return 'crit';
    if (up ? m.value < m.threshold : m.value > m.threshold) return 'warn';
    return 'good';
  }
  const chipEls = {};
  function renderChips() {
    const box = $('metrics');
    box.innerHTML = '';
    for (const k in chipEls) delete chipEls[k];
    DEFS.forEach(d => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip' + (d.id === selMetric ? ' on' : '');
      b.innerHTML = '<span class="d"></span><span class="n"></span>' + (d.custom ? '<span class="x">×</span>' : '');
      b.querySelector('.n').textContent = nm(d);
      b.onclick = ev => {
        if (ev.target.classList.contains('x')) { source.removeMetric(d.id); return; }
        selMetric = d.id;
        renderChips();
        if (S) { renderRows(S); renderEvents(S); renderBenefit(S); }
      };
      box.appendChild(b);
      chipEls[d.id] = b.querySelector('.d');
    });
    const add = document.createElement('button');
    add.type = 'button';
    add.className = 'chip add';
    add.textContent = '+';
    add.onclick = () => { $('mform').hidden = !$('mform').hidden; if (!$('mform').hidden) $('mform').elements.name.focus(); };
    box.appendChild(add);
    if (S) renderChipDots(S);
  }
  function renderChipDots(s) {
    DEFS.forEach(d => { if (chipEls[d.id]) chipEls[d.id].className = 'd ' + levelOf(d, s.metrics[d.id]); });
  }
  $('mform').addEventListener('submit', ev => {
    ev.preventDefault();
    const f = ev.target.elements, thr = parseFloat(f.threshold.value), rtv = parseFloat(f.retrain.value);
    if (!isFinite(thr) || !isFinite(rtv) || rtv === thr || !f.name.value.trim()) return;
    const up = rtv < thr;            // 重訓門檻比微調門檻低 → 這個指標越高越好；反之越低越好
    const mag = Math.abs(thr) || 1;
    const def = {
      id: 'c' + Date.now().toString(36), custom: true,
      name: f.name.value.trim(), unit: f.unit.value.trim(), dir: up ? 'up' : 'down',
      kpi: f.kpi.value, agg: f.agg.value,
      threshold: thr, gap: Math.abs(thr - rtv), trigger: f.trigger.checked,
      good: up ? thr + Math.max(mag * 0.13, Math.abs(thr - rtv) * 0.8) : thr - Math.max(mag * 0.25, Math.abs(thr - rtv) * 0.8),
      bad: up ? rtv - Math.abs(thr - rtv) * 1.200 : rtv + Math.abs(thr - rtv) * 1.200
    };
    selMetric = def.id;
    source.addMetric(def);
    ev.target.reset();
    $('mform').hidden = true;
  });

  /* ---------------- state → render ---------------- */
  function onState(s) {
    if (!DEFS.length) return;
    S = s;
    if (hist.length && hist[hist.length - 1].t === s.t) hist.pop();
    const v = {};
    for (const id in s.metrics) v[id] = s.metrics[id].value;
    hist.push({ t: s.t, v, k: s.data.kpis, r: s.data.rate });
    if (hist.length > N) hist.shift();

    if (!lineage) {
      lineage = [];
      for (let i = Math.max(1, s.model.deployed - 2); i <= s.model.deployed; i++) lineage.push({ v: i, kind: 'base' });
      renderLineage();
    }
    if (lastDeployed !== null && s.model.deployed !== lastDeployed) {
      if (s.model.deployed < lastDeployed) {                 // 自動退回
        markers.push({ t: s.t, v: s.model.deployed, kind: 'rollback' });
        lineage.pop();
        fail('deploy');
      } else {
        markers.push({ t: s.t, v: s.model.deployed, kind: lastKind });
        lineage.push({ v: s.model.deployed, kind: lastKind });
        if (lineage.length > 6) lineage.shift();
        flash('deploy');
      }
      renderLineage();
      bumpModel = true;
    }
    if (s.status === 'rejected' && lastStatus !== 'rejected') {   // 評估未通過
      markers.push({ t: s.t, v: s.eval ? s.eval.target : s.model.latest, kind: 'rejected' });
      fail('evaluate');
      token.on = false; token.el.setAttribute('visibility', 'hidden');
    }
    lastStatus = s.status;
    lastDeployed = s.model.deployed;

    const stage = s.run ? s.run.stage : null;
    if (s.run) { lastKind = s.run.kind; document.body.dataset.kind = s.run.kind; }
    if (stage !== lastStage) {
      if (stage === 'trigger') flash('features');
      if (stage === 'evaluate') moveToken('train_evaluate', 0.9);
      if (stage === 'registry') moveToken('evaluate_registry', 1.1);
      if (stage === 'deploy') moveToken('registry_serve', 1.0, ['serve_ran', 0.7]);
      lastStage = stage;
    }

    renderStatus(s); renderRun(s); renderRan(s); renderChipDots(s);
    renderRanCtl(s.ran, bumpModel, s); bumpModel = false;
    renderGauge(s);
    if (view === 'monitor') { renderRows(s); renderEvents(s); renderBenefit(s); }
    else if (view === 'none' || LP < 1) renderHub(s);
    else renderDetail(s);
  }

  function renderStatus(s) {
    document.body.dataset.status = s.status;
    const st = s.status;
    $('pill-txt').textContent =
      s.run && s.run.stage === 'observe' ? t('s_observe')
        : st === 'rejected' || st === 'rollback' ? t('s_' + st) + s.model.deployed
          : t(st === 'finetune' || st === 'retrain' ? 's_' + st : st);
  }

  function renderChart(s) {
    const d = defOf(selMetric), m = s.metrics[d.id] || {};
    const [lo, hi] = rangeOf(d);
    const yOf = v => Y1 - (clamp(v, lo, hi) - lo) / (hi - lo) * (Y1 - Y0);
    axisT[0].textContent = fmt(hi); axisT[1].textContent = fmt((lo + hi) / 2); axisT[2].textContent = fmt(lo);

    const off = N - hist.length;
    const xOf = i => X0 + (i + off) / (N - 1) * (X1 - X0);
    let p = '', first = -1;
    hist.forEach((h, i) => {
      const v = h.v[d.id];
      if (v == null) return;
      if (first < 0) first = i;
      p += (p ? 'L' : 'M') + xOf(i).toFixed(1) + ',' + yOf(v).toFixed(1);
    });
    accLine.setAttribute('d', p);
    accArea.setAttribute('d', p ? p + `L${X1},${Y1}L${xOf(first).toFixed(1)},${Y1}Z` : '');
    accDot.setAttribute('cx', X1);
    accDot.setAttribute('cy', m.value != null ? yOf(m.value) : Y1);

    const hasThr = d.trigger && m.threshold != null;
    const vis = hasThr ? 'visible' : 'hidden';
    [zoneFt, zoneRt, thrLine, rtLine, thrH].forEach(e => e.setAttribute('visibility', vis));
    zoneFtL.setAttribute('visibility', 'hidden'); zoneRtL.setAttribute('visibility', 'hidden');
    if (hasThr) {
      const yt = yOf(m.threshold), yr = yOf(m.retrainLine), up = d.dir === 'up';
      const ftY = Math.min(yt, yr), ftH = Math.abs(yr - yt);
      const rtY = up ? yr : Y0, rtH = up ? Y1 - yr : yr - Y0;
      zoneFt.setAttribute('y', ftY); zoneFt.setAttribute('height', ftH);
      zoneRt.setAttribute('y', rtY); zoneRt.setAttribute('height', Math.max(0, rtH));
      if (ftH > 20) { zoneFtL.setAttribute('visibility', 'visible'); zoneFtL.setAttribute('y', up ? yt + 15 : yt - 7); }
      if (rtH > 20) { zoneRtL.setAttribute('visibility', 'visible'); zoneRtL.setAttribute('y', up ? yr + 15 : yr - 7); }
      thrLine.setAttribute('y1', yt); thrLine.setAttribute('y2', yt);
      rtLine.setAttribute('y1', yr); rtLine.setAttribute('y2', yr);
      thrH.setAttribute('transform', `translate(${X1 + 4},${yt})`);
      thrT.textContent = fmt(m.threshold) + (d.unit === '%' ? '%' : '');
    }

    gMarks.textContent = '';
    const t0 = hist[0].t;
    for (let i = markers.length - 1; i >= 0; i--) {
      const mk = markers[i];
      if (mk.t < t0) continue;
      const x = xOf(mk.t - t0);
      const g = el('g', { class: 'mk ' + mk.kind }, gMarks);
      el('line', { x1: x, x2: x, y1: Y0 - 4, y2: Y1 }, g);
      el('circle', { cx: x, cy: Y0 - 4, r: 3 }, g);
      if (x > X0 + 12) el('text', { x, y: Y0 - 11, text: (mk.kind === 'rollback' ? '↩' : mk.kind === 'rejected' ? '✕' : '') + 'v' + mk.v }, g);
    }

    cross.setAttribute('visibility', 'hidden');
    if (hoverX !== null) {
      const i = Math.round((hoverX - X0) / (X1 - X0) * (N - 1)) - off;
      if (i >= 0 && i < hist.length && hist[i].v[d.id] != null) {
        const x = xOf(i);
        cross.setAttribute('visibility', 'visible');
        crossL.setAttribute('x1', x); crossL.setAttribute('x2', x);
        const bx = clamp(x - 27, X0, X1 - 54);
        crossB.setAttribute('x', bx);
        crossT.setAttribute('x', bx + 27);
        crossT.textContent = fmt(hist[i].v[d.id]) + (d.unit === '%' ? '%' : '');
      }
    }
  }

  function renderGauge(s) {
    const d = defOf(selMetric), m = s.metrics[d.id];
    if (!m) return;
    const frac = v => clamp((v - d.bad) / (d.good - d.bad), 0, 1);
    gVal.setAttribute('stroke-dasharray', `${GC * 0.75 * frac(m.value)} ${GC}`);
    const hasThr = d.trigger && m.threshold != null;
    gTick.setAttribute('visibility', hasThr ? 'visible' : 'hidden');
    if (hasThr) gTick.setAttribute('transform', `rotate(${135 + 270 * frac(m.threshold)})`);
    gNumV.textContent = fmt(m.value);
    gUnit.textContent = d.unit;
    gVer.textContent = 'v' + s.model.deployed;
    const lv = levelOf(d, m);
    document.body.dataset.level = lv === 'none' ? 'good' : lv;
  }

  function renderDist(s) {
    dLive.setAttribute('d', bell(s.drift.live, s.drift.sigma, true));
    dRef.setAttribute('d', bell(s.drift.ref, s.drift.sigma, false));
  }

  const STAGES = ['trigger', 'train', 'evaluate', 'registry', 'deploy', 'observe'];
  const STAGE_NODE = { trigger: 'features', train: 'train', evaluate: 'evaluate', registry: 'registry', deploy: 'deploy', observe: 'deploy' };
  function renderRun(s) {
    const r = s.run, idx = r ? STAGES.indexOf(r.stage) : -1;
    for (const id in NODES) NODES[id].g.classList.toggle('active', !!r && STAGE_NODE[r.stage] === id);
    EDGES.monitor_train.el.classList.toggle('lit', idx === 0 || idx === 1);
    bolt.classList.toggle('on', idx === 0);
    EDGES.features_train.el.classList.toggle('lit', idx >= 1);
    EDGES.train_evaluate.el.classList.toggle('lit', idx >= 2);
    EDGES.evaluate_registry.el.classList.toggle('lit', idx >= 3);
    EDGES.registry_serve.el.classList.toggle('lit', idx >= 4);
    EDGES.serve_ran.el.classList.toggle('lit', idx >= 4);

    let p = 0;
    if (idx === 1) p = r.kind === 'finetune' ? 0.55 + 0.45 * r.progress : r.progress;
    else if (idx > 1) p = 1;
    NODES.train.ring.setAttribute('stroke-dashoffset', RING_C * (1 - p));
    NODES.train.lbl.textContent = r ? t(r.kind) : t('train');

    const showEval = r && (idx === 2 || idx === 3) && r.candAcc != null;
    evalBox.classList.toggle('on', !!showEval);
    if (showEval) {
      const h = a => clamp((a - 0.5) * 2, 0.05, 1) * 44;
      const ho = h(r.baseAcc), hn = h(r.candAcc);
      evOld.setAttribute('y', 64 - ho); evOld.setAttribute('height', ho);
      evNew.setAttribute('y', 64 - hn); evNew.setAttribute('height', hn);
      evOldN.setAttribute('y', 60 - ho); evOldN.textContent = Math.round(r.baseAcc * 100);
      evNewN.setAttribute('y', 60 - hn); evNewN.textContent = Math.round(r.candAcc * 100);
      evOldL.textContent = 'v' + s.model.deployed;
      evNewL.textContent = 'v' + (r.target || s.model.deployed + 1);
    }

    setBadge(badges.features, '#' + s.data.datasetVer);
    setBadge(badges.registry, 'v' + s.model.latest);

    statRate.innerHTML = `<tspan class="v">${fmtK(s.data.rate)}</tspan> msg/s`;
    statValid.innerHTML = `✓ <tspan class="v">${Math.round(clamp(s.data.validRate, 0, 1) * 100)}%</tspan>`;
  }

  function renderLineage() {
    gLineage.textContent = '';
    const n = lineage.length, gap = 30, x0 = -(n - 1) * gap / 2;
    el('line', { class: 'lin-line', x1: x0, x2: -x0, y1: 0, y2: 0 }, gLineage);
    lineage.forEach((m, i) => {
      const cur = i === n - 1;
      el('circle', { class: `lin-dot ${m.kind}${cur ? ' cur' : ''}`, cx: x0 + i * gap, cy: 0, r: cur ? 8 : 5.500 }, gLineage);
      if (cur) el('text', { class: 'lin-lbl', x: x0 + i * gap, y: 27, text: 'v' + m.v }, gLineage);
    });
  }

  function renderRan(s) {
    s.cells.slice(0, loads.length).forEach((c, i) => {
      loads[i].setAttribute('width', loads[i]._w * clamp(c.load, 0.04, 1));
      loads[i].setAttribute('class', 'load' + (c.load > 0.85 ? ' crit' : c.load > 0.7 ? ' warn' : ''));
    });
  }

  /* ---------------- DataOps 細節檢視 ---------------- */
  function setView(v) {
    view = v;
    const isDet = v !== 'monitor' && v !== 'none';
    LPT = v === 'none' ? 0 : 1;
    document.body.classList.toggle('detail', v !== 'monitor');
    mon.style.display = v === 'monitor' ? '' : 'none';
    det.style.display = isDet ? '' : 'none';
    DETAIL_NODES.forEach(id => NODES[id].g.classList.toggle('picked', id === v));
    $('mform').hidden = true;
    if (isDet) openDetail();
    else if (S && v === 'monitor') { evKey = ''; renderRows(S); renderEvents(S); renderBenefit(S); }
  }
  function openDetail() {
    detHead.textContent = '';
    el('path', { d: ICONS[view], class: 'det-ico', transform: 'translate(444,233)' }, detHead);
    el('text', { x: 478, y: 250, class: 'det-title', text: t(view) }, detHead);
    pop.hidden = pop.classList.contains('checks') ? pop.hidden : true;
    const c = el('g', { class: 'det-close', transform: 'translate(1150,245)' }, detHead);
    el('circle', { r: 13 }, c);
    el('path', { d: 'M-4.500-4.500l9 9M4.500-4.500l-9 9' }, c);
    c.addEventListener('click', () => setView(view === 'event' ? 'monitor' : 'none'));
    detBody.textContent = '';
    if (view === 'train') {
      [['finetune', 'ft', 944, 72], ['retrain', 'rt', 1022, 100]].forEach(([k, c, x, w]) => {
        const g = el('g', { class: 'sbtn ' + c, transform: `translate(${x},233)` }, detHead);
        el('rect', { width: w, height: 24, rx: 12 }, g);
        el('text', { x: w / 2, y: 16, text: t(k) }, g);
        g.addEventListener('click', () => source.trigger(k));
      });
    }
    if (view === 'collect') {
      // 每個標準介面一個下拉選單，勾選要收集的資料項目（可複選）
      Object.keys(CFG.interfaces).forEach((ifc, r) => {
        const def = CFG.interfaces[ifc], chosen = () => ucDef().collect[ifc] || [];
        const open = srcDefs().some(x => openOf(x).includes(def.from));       // 這個情境的 RAN 有沒有開放這個節點
        const v = chosen().join(' ');
        dropBtn(446 + r * 172, 268, 164, ifc === TAP[def.from] ? ifc : ifc + ' · ' + TAP[def.from], !open ? t('closed') : !v ? '—' : v.length > 8 ? String(chosen().length) : v, detHead, () => (open ? def.items : []).map(k => ({
          label: k, sub: (CFG.kpis[k] || {}).unit || '', on: chosen().includes(k),
          toggle: on => source.setCollect(ifc, k, on)
        })));
      });
    }
    if (view === 'validate') {
      // 去識別化：每個識別欄位選一種處理方式
      CFG.deid.fields.forEach((f, i) => {
        const cur = () => (ucDef().deid || {})[f.id] || f.def;
        dropBtn(866, 298 + i * 40, 142, nm(f), t('di_' + cur()), detHead, () => CFG.deid.methods.map(m => ({
          label: t('di_' + m), on: cur() === m, toggle: () => { source.setDeid(f.id, m); openDetail(); }
        })));
      });
    }
    if (view === 'host') {
      const hp = (S && hostsOf(S)) || [];
      hp.forEach((p, i) => {
        const g = el('g', { class: 'sbtn' + (p.id === hostShown ? ' cur' : ''), transform: `translate(${566 + i * 84},233)` }, detHead);
        el('rect', { width: 76, height: 24, rx: 12 }, g);
        el('text', { x: 38, y: 16, text: p.name }, g);
        g.addEventListener('click', () => { hostSel = p.id; if (S) renderDetail(S); });
      });
    }
    if (view === 'transform') {
      dropBtn(954, 232, 166, t('combo'), String(source.featureSel('_').length), detHead, () => CFG.featureCombos.map(o => ({
        label: nm(o), on: source.featureSel('_').includes(o.id), toggle: on => source.setFeature('_', o.id, on)
      })));
    }
    storeKey = ''; regKey = '';
    if (view === 'transform') drawTransform();
    else if (S) renderDetail(S);
  }
  function renderDetail(s) {
    if (view === 'transform') return;        // 靜態定義，開啟時畫一次
    if (view === 'features') { drawStore(s); return; }   // 只在內容變動時重畫，保持可點擊
    if (view === 'registry') { drawRegistry(s); return; }
    detBody.textContent = '';
    if (view === 'collect') drawCollect(s);
    else if (view === 'validate') drawValidate(s);
    else if (view === 'train') drawTrain(s);
    else if (view === 'evaluate') drawEval(s);
    else if (view === 'deploy') drawDeploy(s);
    else if (view === 'host') drawHost(s);
    else if (view === 'event') drawEvent(s);
  }
  const pill = (x, y, w, text, parent) => {
    el('rect', { class: 'pillbox', x, y: y - 13, width: w, height: 26, rx: 13 }, parent);
    el('text', { class: 'pilltxt', x: x + w / 2, y: y + 4, 'text-anchor': 'middle', text }, parent);
  };

  // 模型庫：git graph 形式的歷代模型 + 選取模型的詳細資料
  let regSel = null, regKey = '', regOff = 0;
  el('rect', { x: 440, y: 270, width: 394, height: 268 }, el('clipPath', { id: 'reg-clip' }, svg.querySelector('defs')));
  function drawRegistry(s) {
    const ms = s.registry.models.slice().reverse();          // 新的在上
    if (regSel == null || !ms.some(m => m.v === regSel)) regSel = s.model.deployed;
    regOff = clamp(regOff, 0, Math.max(0, ms.length - 7));
    const key = ms.map(m => m.v + m.status).join(',') + '|' + regSel + '|' + lang + '|' + regOff + '|' + JSON.stringify(s.ran || '');
    if (key === regKey) return;
    regKey = key;
    detBody.textContent = '';
    const rowH = 38, yOf = i => 290 + (i - regOff) * rowH;
    const gl = el('g', { 'clip-path': 'url(#reg-clip)' }, detBody);
    if (ms.length > 7) {
      const hgt = 262 * 7 / ms.length;
      el('rect', { class: 'trk', x: 836, y: 274, width: 3, height: 262, rx: 1.500 }, detBody);
      el('rect', { class: 'scroll', x: 836, y: 274 + (262 - hgt) * regOff / (ms.length - 7), width: 3, height: hgt, rx: 1.500 }, detBody);
    }
    const dead = m => m.status === 'rejected' || m.status === 'rolled_back';
    const lane = m => (m.kind === 'finetune' || dead(m) ? 1 : 0), lx = l => 460 + l * 26;
    // 連線：微調接在父模型上（分支）；重新訓練沿主幹往下接上一個主幹模型
    ms.forEach((m, i) => {
      let j = -1;
      const par = m.parent != null ? m.parent : dead(m) ? m.base : null;
      if (par != null) j = ms.findIndex(x => x.v === par);
      else for (let k = i + 1; k < ms.length; k++) if (lane(ms[k]) === 0) { j = k; break; }
      if (j < 0) return;
      const x1 = lx(lane(m)), y1 = yOf(i), x2 = lx(lane(ms[j])), y2 = yOf(j);
      el('path', {
        class: 'g-edge ' + (dead(m) ? 'dead' : par != null ? 'finetune' : 'trunk'),
        d: x1 === x2 ? `M${x1},${y1}V${y2}` : `M${x1},${y1}V${y2 - 16}C${x1},${y2 - 4} ${x2 + 8},${y2} ${x2},${y2}`
      }, gl);
    });
    ms.forEach((m, i) => {
      const y = yOf(i), on = m.v === regSel;
      const g = el('g', { class: 'g-row' + (on ? ' on' : '') }, gl);
      el('rect', { class: 'g-hit', x: 506, y: y - rowH / 2 + 2, width: 324, height: rowH - 4, rx: 9 }, g);
      el('circle', { class: 'g-dot ' + m.kind + (m.status === 'deployed' ? ' head' : '') + (dead(m) ? ' dead' : ''), cx: lx(lane(m)), cy: y, r: m.status === 'deployed' ? 7 : 5.500 }, g);
      el('text', { class: 'sm b', x: 520, y: y + 4, text: 'v' + m.v }, g);
      el('text', { class: 'sm', x: 556, y: y + 4, style: 'fill:' + KIND_COL[m.kind], text: t(m.kind) }, g);
      el('text', { class: 'sm', x: 614, y: y + 4, text: dsShort(m.dataset) }, g);
      el('text', { class: 'sm b', x: 722, y: y + 4, 'text-anchor': 'end', text: (m.acc * 100).toFixed(1) + '%' }, g);
      if (m.status !== 'archived') {
        el('rect', { class: 'g-tag ' + m.status, x: 740, y: y - 10, width: 82, height: 20, rx: 10 }, g);
        el('text', { class: 'g-tag-t', x: 781, y: y + 4, text: t('st_' + m.status) }, g);
      }
      g.addEventListener('click', () => { regSel = m.v; regKey = ''; if (S) drawRegistry(S); });
    });

    const m = ms.find(x => x.v === regSel);
    if (!m) return;
    el('rect', { class: 'term', x: 850, y: 272, width: 304, height: 268, rx: 12 }, detBody);
    const tt = el('text', { class: 'bigv', x: 868, y: 304, style: 'text-anchor:start' }, detBody);
    el('tspan', { text: 'v' + m.v, style: 'font-size:22px;font-weight:800;fill:var(--text)' }, tt);
    el('tspan', { text: '  ' + t(m.kind), style: 'fill:' + KIND_COL[m.kind] }, tt);
    const appsOf = m.status === 'deployed' && s.ran ? s.ran.apps.filter(a => a.models.includes(sel.useCase)).map(a => a.short || a.id) : [];
    const perf = DEFS.find(d => d.id === 'perf');
    [
      ['k_parent', m.parent != null ? 'v' + m.parent : '—'],
      ['k_data', dsName(m.dataset)],
      [perf ? nm(perf) : 'acc', (m.acc * 100).toFixed(1) + '%', true],
      ['val loss', m.loss.toFixed(3), true],
      ['k_code', m.commit],
      ['k_size', m.size],
      ['k_time', m.created],
      ['k_apps', appsOf.length ? appsOf.join(' · ') : '—']
    ].forEach(([k, v, raw], i) => {
      const y = 334 + i * 26;
      el('text', { class: 'kv', x: 868, y, text: raw ? k : t(k) }, detBody);
      el('text', { class: k === 'k_code' ? 'mono hi' : 'sm b', x: 1138, y, 'text-anchor': 'end', text: v }, detBody);
    });
  }

  // 資料收集：每個資料項目一個時序面板（Grafana 風格：標題、現值、格線、座標、面積線圖）+ 各來源收集速率
  function drawCollect(s) {
    const u = ucDef(), ks = u.kpis, n = ks.length;
    const cols = n <= 1 ? 1 : n <= 4 ? 2 : n <= 6 ? 3 : 4, rows = Math.ceil(n / cols);
    const GX0 = 446, GX1 = 956, GY0 = 304, GY1 = 538, gp = 8;
    const pw = (GX1 - GX0 - gp * (cols - 1)) / cols, ph = (GY1 - GY0 - gp * (rows - 1)) / rows;
    ks.forEach((k, i) => {
      const px = GX0 + (i % cols) * (pw + gp), py = GY0 + Math.floor(i / cols) * (ph + gp);
      const cat = CFG.kpis[k] || { unit: '' }, ifc = u.kpiIf[k];
      el('rect', { class: 'gf-panel', x: px, y: py, width: pw, height: ph, rx: 4 }, detBody);
      el('text', { class: 'gf-title', x: px + 9, y: py + 16, text: k }, detBody);
      if (pw > 150) el('text', { class: 'gf-ax', x: px + 15 + k.length * 7.600, y: py + 16, text: ifc + ' · ' + CFG.interfaces[ifc].period }, detBody);
      if (s.data.kpis[k] != null) {
        const v = el('text', { class: 'gf-val', x: px + pw - 9, y: py + 17, 'text-anchor': 'end' }, detBody);
        el('tspan', { text: fmt(s.data.kpis[k]) }, v);
        if (cat.unit) el('tspan', { class: 'gf-unit', dx: 3, text: cat.unit }, v);
      }
      const vals = hist.map(h => h.k && h.k[k]).filter(v => v != null).slice(-110);
      if (vals.length < 2) return;
      const mn = Math.min(...vals), mx = Math.max(...vals), pad = (mx - mn) * 0.12 || 1, lo = mn - pad, hi = mx + pad;
      const ax = px + 34, bx = px + pw - 9, ay = py + 28, by = py + ph - 18;
      [0, 0.5, 1].forEach(f => {
        const y = by - (by - ay) * f;
        el('line', { class: 'gf-grid', x1: ax, x2: bx, y1: y, y2: y }, detBody);
        el('text', { class: 'gf-ax', x: ax - 5, y: y + 3.500, 'text-anchor': 'end', text: fmt(lo + (hi - lo) * f) }, detBody);
      });
      [0.25, 0.5, 0.75].forEach(f => el('line', { class: 'gf-grid v', x1: ax + (bx - ax) * f, x2: ax + (bx - ax) * f, y1: ay, y2: by }, detBody));
      const pts = vals.map((v, j) => [ax + (bx - ax) * j / (vals.length - 1), by - (v - lo) / (hi - lo) * (by - ay)]);
      const d = pts.map((p, j) => (j ? 'L' : 'M') + p[0].toFixed(1) + ',' + p[1].toFixed(1)).join('');
      el('path', { class: 'gf-area', d: d + `L${bx},${by}L${ax},${by}Z` }, detBody);
      el('path', { class: 'gf-line', d }, detBody);
      el('text', { class: 'gf-ax', x: ax, y: by + 12, text: '−' + Math.round(vals.length * CFG.tickMs / 1000 * 5) + 's' }, detBody);
      el('text', { class: 'gf-ax', x: bx, y: by + 12, 'text-anchor': 'end', text: 'now' }, detBody);
    });
    // 收集量：每秒筆數的時序 + 各來源每秒筆數
    el('rect', { class: 'gf-panel', x: 966, y: 304, width: 188, height: 234, rx: 4 }, detBody);
    el('text', { class: 'gf-title', x: 975, y: 320, text: t('thrpt') }, detBody);
    const tv = el('text', { class: 'gf-val', x: 1145, y: 321, 'text-anchor': 'end' }, detBody);
    el('tspan', { text: fmtK(s.data.rate) }, tv);
    el('tspan', { class: 'gf-unit', dx: 3, text: 'msg/s' }, tv);
    const rs = hist.map(h => h.r).filter(v => v != null).slice(-110);
    if (rs.length > 1) {
      const hi = Math.max(...rs) * 1.150, ax = 1004, bx = 1145, ay = 336, by = 420;
      [0, 0.5, 1].forEach(f => {
        const y = by - (by - ay) * f;
        el('line', { class: 'gf-grid', x1: ax, x2: bx, y1: y, y2: y }, detBody);
        el('text', { class: 'gf-ax', x: ax - 4, y: y + 3.500, 'text-anchor': 'end', text: fmtK(hi * f) }, detBody);
      });
      const pts = rs.map((v, j) => [ax + (bx - ax) * j / (rs.length - 1), by - v / hi * (by - ay)]);
      const d = pts.map((q, j) => (j ? 'L' : 'M') + q[0].toFixed(1) + ',' + q[1].toFixed(1)).join('');
      el('path', { class: 'gf-area', d: d + `L${bx},${by}L${ax},${by}Z` }, detBody);
      el('path', { class: 'gf-line', d }, detBody);
    }
    const srcMax = Math.max(...s.data.sources.map(x => x.rate), 1);
    const gapY = Math.min(30, 92 / s.data.sources.length);
    s.data.sources.forEach((r, i) => {
      const y = 446 + i * gapY, x = CFG.sources.find(c => c.id === r.id) || { name: r.id, kind: 'real' };
      el('text', { class: 'gf-ax', x: 975, y, style: 'font-size:10.500px;fill:var(--text2)', text: x.name }, detBody);
      el('text', { class: 'gf-ax', x: 1145, y, 'text-anchor': 'end', style: 'font-size:10.500px;fill:var(--text)', text: fmtK(r.rate) + '/s' }, detBody);
      el('rect', { class: 'bar-bg', x: 975, y: y + 5, width: 170, height: 4, rx: 2 }, detBody);
      el('rect', { class: 'bar-' + x.kind, x: 975, y: y + 5, width: Math.max(6, 170 * r.rate / srcMax), height: 4, rx: 2 }, detBody);
    });
  }

  // 資料驗證：規則 × KPI 通過率
  function drawValidate(s) {
    const ks = ucDef().kpis, rules = Object.keys(s.data.checks), nK = ks.length;
    const ch = 30, gap = 6, x0 = 574, y0 = 298, cg = nK > 6 ? 3 : 5, cw = Math.min(56, (196 - cg * (nK - 1)) / nK);
    const FIX = { missing: 1, time: 1, dup: 1 };          // 這些規則的問題可以修正（補值 / 重排 / 去重），其餘丟棄或隔離
    let fixed = 0;
    ks.forEach((k, j) => el('text', { class: 'pilltxt', x: x0 + j * (cw + cg) + cw / 2, y: y0 - 9, 'text-anchor': 'middle', style: cw < 30 ? 'font-size:8.500px' : '', text: k }, detBody));
    rules.forEach((r, i) => {
      const y = y0 + i * (ch + gap), row = ks.map(k => s.data.checks[r][k]), bad = s.data.rate * (1 - row.reduce((a, b) => a + b, 0) / Math.max(1, nK)) / rules.length;
      if (FIX[r]) fixed += bad;
      el('text', { class: 'sm b', x: 446, y: y + 13, text: t('r_' + r) }, detBody);
      el('text', { class: 'kv', x: 446, y: y + 26, text: t('rc_' + r) }, detBody);
      ks.forEach((k, j) => {
        const p = row[j], x = x0 + j * (cw + cg);
        const c = el('rect', { class: 'cell ' + (p >= 0.97 ? 'good' : p >= 0.9 ? 'warn' : 'crit'), x, y, width: cw, height: ch, rx: 7 }, detBody);
        el('title', { text: k + ' · ' + t('r_' + r) + ' ' + (p * 100).toFixed(1) + '%' }, c);
        if (cw >= 22) el('text', { class: 'cell-t', x: x + cw / 2, y: y + ch / 2 + 4, style: cw < 40 ? 'font-size:9.500px' : '', text: cw >= 40 ? (p * 100).toFixed(1) : Math.round(p * 100) }, detBody);
      });
      // 不合格的資料怎麼處理、每秒幾筆
      el('rect', { class: 'act ' + (FIX[r] ? 'fix' : 'drop'), x: 778, y: y + 5, width: 38, height: 20, rx: 10 }, detBody);
      el('text', { class: 'act-t', x: 797, y: y + 19, text: t('ra_' + r) }, detBody);
      el('text', { class: 'sm', x: 846, y: y + 19, 'text-anchor': 'end', text: bad < 10 ? bad.toFixed(1) : Math.round(bad) }, detBody);
    });
    el('text', { class: 'kv', x: 846, y: y0 - 9, 'text-anchor': 'end', text: '/s' }, detBody);
    // 總結：通過 / 修正後保留 / 丟棄
    const vr = clamp(s.data.validRate, 0, 1), rate = s.data.rate, drop = rate * (1 - vr), fx = Math.min(fixed, rate * vr * 0.2);
    const W = 400, wd = Math.max(3, W * drop / rate), wf = Math.max(3, W * fx / rate), wp = W - wd - wf - 4;
    el('rect', { class: 'vbar good', x: 446, y: 490, width: wp, height: 8, rx: 3 }, detBody);
    el('rect', { class: 'vbar fix', x: 446 + wp + 2, y: 490, width: wf, height: 8, rx: 3 }, detBody);
    el('rect', { class: 'vbar drop', x: 446 + wp + wf + 4, y: 490, width: wd, height: 8, rx: 3 }, detBody);
    const big = el('text', { class: 'hero', x: 446, y: 534, style: 'font-size:26px' }, detBody);
    el('tspan', { text: (vr * 100).toFixed(1) }, big);
    el('tspan', { text: '% ' + t('pass'), style: 'font-size:12px;font-weight:600;fill:var(--text2)', dx: 3 }, big);
    el('text', { class: 'sm', x: 846, y: 518, 'text-anchor': 'end', style: 'fill:var(--warn)', text: '↻ ' + t('v_fixed') + ' ' + Math.round(fx) + ' /s' }, detBody);
    el('text', { class: 'sm', x: 846, y: 534, 'text-anchor': 'end', style: 'fill:var(--crit)', text: '✕ ' + t('v_drop') + ' ' + Math.round(drop) + ' /s' }, detBody);

    // 去識別化：原始值 → 寫入資料集的樣子
    el('line', { x1: 856, x2: 856, y1: 276, y2: 536, class: 'divider' }, detBody);
    const dd = ucDef().deid || {}, prot = CFG.deid.fields.filter(f => (dd[f.id] || f.def) !== 'keep').length;
    el('text', { class: 'sm b', x: 866, y: 288, text: t('deid') }, detBody);
    el('text', { class: 'kv', x: 1154, y: 288, 'text-anchor': 'end', text: prot + ' / ' + CFG.deid.fields.length }, detBody);
    CFG.deid.fields.forEach((f, i) => {
      const y = 298 + i * 40, m = dd[f.id] || f.def;
      let h = 0; for (const c of f.sample) h = (h * 31 + c.charCodeAt(0)) >>> 0;
      const out = m === 'hash' ? h.toString(16).padStart(8, '0') + '…' : m === 'drop' ? '—' : m === 'keep' ? f.sample : (f.out || {})[m] || f.sample;
      el('text', { class: 'di-raw', x: 1154, y: y + 10, 'text-anchor': 'end', text: f.sample }, detBody);
      el('text', { class: 'di-out ' + m, x: 1154, y: y + 24, 'text-anchor': 'end', text: out }, detBody);
    });
    el('text', { class: 'kv', x: 866, y: 534, text: '→ ' + t('features') + ' ' + fmtK(rate * vr) + ' /s' }, detBody);
  }

  // 特徵轉換：原始 KPI → 特徵
  function drawTransform() {
    const left = ucDef().kpis.concat(FEATS.some(f => f.from.includes('TIME')) ? ['TIME'] : []);
    const ly = i => (left.length === 1 ? 410 : 304 + i * (212 / (left.length - 1)));
    const fy = j => 290 + j * Math.min(34, 240 / Math.max(1, FEATS.length - 1));
    FEATS.forEach((f, j) => f.from.forEach(src => {
      const i = left.indexOf(src);
      if (i < 0) return;
      el('path', { class: 'flow', d: `M524,${ly(i)}C700,${ly(i)} 720,${fy(j)} 896,${fy(j)}` }, detBody);
    }));
    left.forEach((k, i) => {
      if (k === 'TIME') { pill(446, ly(i), 78, k, detBody); return; }
      // 每個資料項目各自選擇要套用的特徵工程
      const dh = left.length > 6 ? 0.8 : 1;
      dropBtn(446, ly(i) - 13 * dh, 78, k, '', detBody, () => CFG.featureOps.map(o => ({
        label: nm(o), sub: o.label, on: source.featureSel(k).includes(o.id), toggle: on => source.setFeature(k, o.id, on)
      })));
    });
    FEATS.forEach((f, j) => {
      const fh = Math.min(24, 240 / Math.max(1, FEATS.length - 1) - 3);
      el('rect', { class: 'pillbox', x: 896, y: fy(j) - fh / 2, width: 250, height: fh, rx: fh / 2 }, detBody);
      el('text', { class: 'pilltxt', x: 912, y: fy(j) + 4, style: fh < 18 ? 'font-size:10px' : '', text: f.name }, detBody);
    });
  }

  // 資料集：版本卡片 → 該版本的欄位、分佈與樣本
  let dsSel = null, dsPrev = null, storeKey = '', dsLoading = null, dsOff = null, dsCol = 0, dsRow = null;
  const KIND_COL = { base: 'var(--text2)', finetune: 'var(--warn)', retrain: 'var(--retrain)' };
  function drawStore(s) {
    const ds = s.data.datasets;
    if (dsSel == null || !ds.some(d => d.ver === dsSel)) dsSel = ds[ds.length - 1].ver;
    const wantKey = dsSel + '@' + dsRow;
    if ((!dsPrev || dsPrev.ver !== dsSel || (dsRow != null && dsPrev.offset !== dsRow)) && dsLoading !== wantKey) {
      const want = dsSel;
      dsLoading = wantKey;
      source.datasetPreview(want, dsRow).then(p => {
        if (dsLoading === wantKey) dsLoading = null;
        if (want !== dsSel) return;
        dsPrev = p; if (p.offset != null) dsRow = p.offset; storeKey = '';
        if (view === 'features' && S) drawStore(S);
      }).catch(() => { dsLoading = null; });
    }
    // 版本列：一次顯示 6 個，滑鼠滾輪捲動看更早的版本（預設停在最新）
    const VIS = 6, maxOff = Math.max(0, ds.length - VIS);
    if (dsOff == null || dsOff > maxOff) dsOff = maxOff;
    const key = ds.map(d => d.ver + ':' + d.model).join(',') + '|' + dsSel + '|' + (dsPrev ? dsPrev.ver : '-') + '|' + lang + '|' + dsOff + '|' + dsCol + '|' + (dsPrev ? dsPrev.offset : '');
    if (key === storeKey) return;
    storeKey = key;
    detBody.textContent = '';

    ds.slice(dsOff, dsOff + VIS).forEach((d, i) => {
      const x = 446 + i * 118, on = d.ver === dsSel, nmv = d.name || 'D' + d.ver;
      const g = el('g', { class: 'card-g' }, detBody);
      el('title', { text: nmv }, g);
      el('rect', { class: 'card' + (on ? ' on' : ''), x, y: 272, width: 112, height: 42, rx: 10 }, g);
      el('text', { class: 'sm b', x: x + 10, y: 290, text: d.short || nmv }, g);
      el('text', { class: 'sm', x: x + 10, y: 306, text: fmtK(d.rows) + t('rows') }, g);
      el('text', { class: 'sm b', x: x + 102, y: 306, 'text-anchor': 'end', style: 'fill:' + KIND_COL[d.kind], text: d.model == null ? '···' : 'v' + d.model }, g);
      g.addEventListener('click', () => { dsSel = d.ver; dsRow = null; storeKey = ''; if (S) drawStore(S); });
    });
    if (maxOff > 0) {
      const w = 708 * VIS / ds.length;
      el('rect', { class: 'trk', x: 446, y: 318, width: 708, height: 3, rx: 1.500 }, detBody);
      el('rect', { class: 'scroll', x: 446 + (708 - w) * dsOff / maxOff, y: 318, width: w, height: 3, rx: 1.500 }, detBody);
    }

    const p = dsPrev && dsPrev.ver === dsSel ? dsPrev : null;
    if (!p) return;
    // 欄位：時間、基站固定在左；數值欄一次顯示 5 個，滾輪左右捲動
    const idx = p.columns.map((c, j) => j), pin = idx.filter(j => p.columns[j].kind !== 'num'), nums = idx.filter(j => p.columns[j].kind === 'num');
    const NV = Math.min(5, nums.length), maxCol = nums.length - NV;
    dsCol = clamp(dsCol, 0, maxCol);
    const show = pin.concat(nums.slice(dsCol, dsCol + NV)), fixed = { time: 96, cat: 76 }, nw = (708 - fixed.time - fixed.cat) / NV;
    let x = 446;
    const cx = show.map(j => { const w = fixed[p.columns[j].kind] || nw, o = { x, w }; x += w; return o; });
    show.forEach((j, k) => {
      const c = p.columns[j], cxj = cx[k].x, w = cx[k].w;
      const th = el('text', { class: 'th ' + (c.role || ''), x: cxj + 4, y: 342 }, detBody);
      el('tspan', { text: c.id }, th);
      if (c.unit && !/[·]/.test(c.id)) el('tspan', { text: ' ' + c.unit }, th);
      if (c.kind === 'num') {
        const bw = (w - 14) / c.hist.length, mx = Math.max(...c.hist);
        c.hist.forEach((h, b) => {
          const hh = Math.max(2, 24 * h / mx);
          el('rect', { class: 'hbar ' + (c.role || ''), x: cxj + 4 + b * bw, y: 378 - hh, width: Math.max(1, bw - 1.500), height: hh, rx: 1 }, detBody);
        });
        el('text', { class: 'kv', x: cxj + 4, y: 393, text: 'μ ' + fmt(c.mean) + ' · ∅ ' + (c.missing * 100).toFixed(1) + '%' }, detBody);
      }
    });
    p.sample.forEach((row, i) => {
      const y = 418 + i * 18.500;
      el('line', { class: 'row-l', x1: 446, x2: 1154, y1: y - 13, y2: y - 13 }, detBody);
      show.forEach((j, k) => { const v = row[j]; el('text', { class: 'td', x: cx[k].x + 4, y, text: typeof v === 'number' ? fmt(v) : v }, detBody); });
    });
    el('text', { class: 'kv', x: 446, y: 536, text: `${p.name || 'D' + p.ver} · ${p.rows.toLocaleString('en-US')}${t('rows')} · ${t('split')} ${p.split[0]} / ${p.split[1]}` }, detBody);
    const o = p.offset || 0, nf = v => v.toLocaleString('en-US');
    el('text', { class: 'kv', x: 1154, y: 536, 'text-anchor': 'end', text: `↕ ${nf(o + 1)}–${nf(o + p.sample.length)}` + (maxCol > 0 ? `   ↔ ${dsCol + 1}–${dsCol + NV} / ${nums.length}` : '') }, detBody);
  }
  // 滾輪：資料集版本列、資料表（左右 = 換欄位，上下 = 換時間區間）、模型庫歷史（上下）
  svg.addEventListener('wheel', ev => {
    if (!S || (view !== 'features' && view !== 'registry')) return;
    const pt = svgPoint(ev);
    if (pt.x < 420 || pt.x > 1180 || pt.y < 262 || pt.y > 548) return;
    const horiz = ev.shiftKey || Math.abs(ev.deltaX) > Math.abs(ev.deltaY), dir = ((horiz && ev.deltaX) || ev.deltaY) > 0 ? 1 : -1;
    if (view === 'registry') {
      if (pt.x > 840) return;
      ev.preventDefault();
      regOff = clamp(regOff + dir, 0, Math.max(0, S.registry.models.length - 7));
      drawRegistry(S);
      return;
    }
    ev.preventDefault();
    if (pt.y < 326) dsOff = clamp((dsOff == null ? 1e9 : dsOff) + dir, 0, Math.max(0, S.data.datasets.length - 6));
    else if (horiz) dsCol = Math.max(0, dsCol + dir);
    else if (dsPrev) dsRow = clamp((dsPrev.offset || 0) + dir * 6, 0, Math.max(0, dsPrev.rows - 6));
    drawStore(S);
  }, { passive: false });

  // 模型評估：先講結論，再給依據（新舊模型逐項比較、每道關卡離門檻多遠、各來源表現）
  const GLYPH = { ok: 'M-4.500,0.300l3,3 6,-6.300', bad: 'M-4,-4l8,8M4,-4l-8,8' };
  function gate(x, y, cls, parent, r) {
    el('circle', { class: 'gate ' + cls, cx: x, cy: y, r: r || 10 }, parent);
    if (GLYPH[cls]) el('path', { class: 'gate-g', d: GLYPH[cls], transform: `translate(${x},${y}) scale(${(r || 10) / 10})` }, parent);
  }
  function headline(cls, text, right) {
    gate(460, 290, cls, detBody, 13);
    el('text', { class: 'det-head', x: 484, y: 295.500, text }, detBody);
    if (right) el('text', { class: 'kv', x: 1154, y: 294, 'text-anchor': 'end', text: right }, detBody);
  }
  const deltaTxt = (parent, x, y, diff, dir, unit) => {
    const good = dir === 'up' ? diff >= 0 : diff <= 0, tx = el('text', { class: 'sm b', x, y, 'text-anchor': 'end' }, parent);
    el('tspan', { class: Math.abs(diff) < 0.005 ? '' : good ? 'up-ok' : 'up-bad', text: Math.abs(diff) < 0.005 ? '＝' : (diff > 0 ? '▲ ' : '▼ ') }, tx);
    if (Math.abs(diff) >= 0.005) el('tspan', { text: fmt(Math.abs(diff)) + (unit === '%' ? ' pt' : '') }, tx);
  };
  function drawEval(s) {
    const e = s.eval;
    if (!e) { el('text', { class: 'sm', x: 446, y: 296, text: t('idle') }, detBody); return; }
    const running = e.status === 'running', nC = e.checks.length;
    const nDone = running ? Math.floor(e.progress * (nC + 0.9)) : nC, failed = e.checks.filter(c => !c.pass);
    headline(running ? 'run' : e.status === 'passed' ? 'ok' : 'bad',
      running ? `v${e.target} ${t('evaluating')} ··· ${Math.min(nDone, nC)}/${nC}`
        : e.status === 'passed' ? `v${e.target} ${t('ev_pass')}`
          : `v${e.target} ${t('ev_fail')} · ${failed.length} ${t('n_fail')} · ${t('ev_keep')} v${e.base}`,
      `${t(e.kind)} · ${t('testset')} ${dsName(e.dataset)} · ${(e.testRows || 0).toLocaleString('en-US')}`);

    // 左：線上模型 vs 候選模型
    el('text', { class: 'kv', x: 578, y: 330, 'text-anchor': 'end', text: 'v' + e.base + ' ' + t('live_m') }, detBody);
    el('text', { class: 'kv', x: 622, y: 330, 'text-anchor': 'end', text: 'v' + e.target }, detBody);
    (e.table || []).forEach((r, i) => {
      const y = 356 + i * 28, shown = !running || e.progress > (i + 1) / 6;
      el('line', { class: 'gf-grid', x1: 446, x2: 694, y1: y - 18, y2: y - 18 }, detBody);
      el('text', { class: 'sm', x: 446, y, text: r.id === 'acc' ? nm(defOf('perf')) : t('m_' + r.id) }, detBody);
      el('text', { class: 'sm', x: 578, y, 'text-anchor': 'end', text: fmt(r.base) }, detBody);
      el('text', { class: 'sm b', x: 622, y, 'text-anchor': 'end', text: shown ? fmt(r.cand) : '··' }, detBody);
      if (shown) deltaTxt(detBody, 694, y, r.cand - r.base, r.dir, r.unit);
    });
    // 準確率相對門檻的位置：灰 = 線上，彩色 = 候選
    const bx0 = 446, bx1 = 694, bY = 504, X = v => bx0 + (bx1 - bx0) * clamp((v - 50) / 50, 0, 1);
    el('rect', { class: 'trk', x: bx0, y: bY - 3, width: bx1 - bx0, height: 6, rx: 3 }, detBody);
    el('rect', { class: 'z-ok', x: X(e.threshold), y: bY - 7, width: bx1 - X(e.threshold), height: 14, rx: 3 }, detBody);
    el('line', { class: 'lim', x1: X(e.threshold), x2: X(e.threshold), y1: bY - 11, y2: bY + 11 }, detBody);
    el('text', { class: 'kv', x: X(e.threshold), y: bY + 24, 'text-anchor': 'middle', text: t('thr_s') + ' ' + fmt(e.threshold) + '%' }, detBody);
    el('line', { class: 'trail', x1: X(e.baseAcc * 100), x2: X(e.candAcc * 100), y1: bY, y2: bY }, detBody);
    el('circle', { class: 'ev-old', cx: X(e.baseAcc * 100), cy: bY, r: 5.500 }, detBody);
    el('text', { class: 'kv', x: X(e.baseAcc * 100), y: bY - 13, 'text-anchor': 'middle', text: 'v' + e.base }, detBody);
    if (!running) {
      el('circle', { class: 'ev-new ' + (e.status === 'passed' ? 'ok' : 'bad'), cx: X(e.candAcc * 100), cy: bY, r: 6.500 }, detBody);
      el('text', { class: 'sm b', x: X(e.candAcc * 100), y: bY - (Math.abs(X(e.candAcc * 100) - X(e.baseAcc * 100)) < 24 ? 26 : 13), 'text-anchor': 'middle', text: 'v' + e.target }, detBody);
    }

    // 中：每道關卡 — 實際值相對於門檻
    el('line', { x1: 706, x2: 706, y1: 314, y2: 536, class: 'divider' }, detBody);
    e.checks.forEach((c, i) => {
      const y = 334 + i * 52, decided = i < nDone, cls = decided ? (c.pass ? 'ok' : 'bad') : 'pend';
      gate(728, y, cls, detBody, 9);
      el('text', { class: 'sm b', x: 746, y: y + 4, text: t('c_' + c.id) }, detBody);
      if (!decided) return;
      el('text', { class: 'sm', x: 950, y: y + 4, 'text-anchor': 'end', text: `${fmt(c.value)} / ${c.dir === 'up' ? '≥' : '≤'} ${fmt(c.limit)} ${c.unit}` }, detBody);
      const span = Math.max(Math.abs(c.value - c.limit) * 1.600, Math.abs(c.limit) * 0.12, 1), lo = c.limit - span, hi = c.limit + span;
      const gx = v => 746 + 204 * clamp((v - lo) / (hi - lo), 0, 1), up = c.dir === 'up';
      el('rect', { class: 'trk', x: 746, y: y + 14, width: 204, height: 5, rx: 2.500 }, detBody);
      el('rect', { class: 'z-ok', x: up ? gx(c.limit) : 746, y: y + 11, width: 102, height: 11, rx: 2.500 }, detBody);
      el('line', { class: 'lim', x1: gx(c.limit), x2: gx(c.limit), y1: y + 8, y2: y + 25 }, detBody);
      el('circle', { class: 'ev-new ' + cls, cx: gx(c.value), cy: y + 16.500, r: 5 }, detBody);
    });

    // 右：各資料來源 — 線上 → 候選
    el('line', { x1: 964, x2: 964, y1: 314, y2: 536, class: 'divider' }, detBody);
    const gapY = Math.min(44, 216 / e.slices.length), sx = a => 980 + 174 * clamp((a * 100 - 50) / 50, 0, 1), floor = e.threshold - 5;
    e.slices.forEach((x, i) => {
      const y = 334 + i * gapY, src = CFG.sources.find(c => c.id === x.source) || { name: x.source };
      const low = x.cand * 100 < floor;
      el('text', { class: 'sm b', x: 980, y: y + 4, text: src.name }, detBody);
      el('text', { class: 'sm', x: 1154, y: y + 4, 'text-anchor': 'end', text: (x.base * 100).toFixed(0) + ' → ' + (running ? '··' : (x.cand * 100).toFixed(0)) }, detBody);
      el('rect', { class: 'trk', x: 980, y: y + 13, width: 174, height: 4, rx: 2 }, detBody);
      el('line', { class: 'lim', x1: sx(floor / 100), x2: sx(floor / 100), y1: y + 9, y2: y + 21, style: 'opacity:.6' }, detBody);
      if (!running) el('line', { class: 'trail', x1: sx(x.base), x2: sx(x.cand), y1: y + 15, y2: y + 15 }, detBody);
      el('circle', { class: 'ev-old', cx: sx(x.base), cy: y + 15, r: 4 }, detBody);
      if (!running) el('circle', { class: 'ev-new ' + (low ? 'bad' : 'ok'), cx: sx(x.cand), cy: y + 15, r: 5 }, detBody);
    });
  }

  // 模型部署：逐 app 推出 → 上線觀察 → 確認或自動退回
  function drawDeploy(s) {
    const d = s.deploy;
    if (!d) { el('text', { class: 'sm', x: 446, y: 296, text: t('idle') }, detBody); return; }
    const bad = d.status === 'rolled_back';
    el('text', { class: 'sm b', x: 446, y: 292, text: 'v' + d.prev + ' → v' + d.version }, detBody);
    el('text', {
      class: 'sm b', x: 694, y: 292, 'text-anchor': 'end',
      style: 'fill:' + (bad ? 'var(--crit)' : d.status === 'confirmed' ? 'var(--good)' : 'var(--run)'),
      text: t('d_' + d.status) + (bad ? ' v' + d.prev : '')
    }, detBody);
    d.steps.forEach((st, i) => {
      const sp = d.steps.length > 3 ? 30 : 36, y = 320 + i * sp;
      if (i) el('line', { class: 'divider', x1: 458, x2: 458, y1: y - sp + 10, y2: y - 10 }, detBody);
      gate(458, y, { pending: 'pend', updating: 'run', done: 'ok', reverted: 'bad' }[st.state], detBody);
      const hid = st.id.startsWith('host:') ? st.id.slice(5) : null, hp = hid && (CFG.positions.find(x => x.id === hid) || { name: hid });
      el('text', { class: 'sm b', x: 480, y: y + 4, text: hid ? hp.name + ' · ' + t('dp_host') : t('dp_' + st.id) }, detBody);
      if (hid) el('text', { class: 'sm', x: 694, y: y + 4, 'text-anchor': 'end', text: 'v' + (st.state === 'done' ? d.version : d.prev) }, detBody);
    });
    el('text', { class: 'kv', x: 446, y: 446, text: t('served') }, detBody);
    d.apps.slice(0, 3).forEach((id, i) => {
      const a = CFG.apps.find(x => x.id === id) || { short: id }, x = 530 + i * 58;
      const g = el('g', { class: 'app' }, detBody);
      el('title', { text: a.name || id }, g);
      el('rect', { x, y: 431, width: 52, height: 22, rx: 7 }, g);
      el('text', { x: x + 26, y: 446, text: a.short || id }, g);
    });

    el('line', { x1: 708, x2: 708, y1: 276, y2: 462, class: 'divider' }, detBody);
    // 上線觀察：線上表現 vs 上線前
    const x0 = 730, x1 = 1070, ya = 296, yb = 428;
    const all = [d.before, d.guard].concat(d.series), lo = Math.min(...all) - 0.02, hi = Math.max(...all, d.before + 0.06) + 0.02;
    const y = v => yb - (v - lo) / (hi - lo) * (yb - ya);
    el('rect', { class: 'zone-rt', x: x0, y: y(d.guard), width: x1 - x0, height: yb - y(d.guard) }, detBody);
    el('line', { class: 'rt-line', x1: x0, x2: x1, y1: y(d.guard), y2: y(d.guard) }, detBody);
    el('line', { class: 'obs-before', x1: x0, x2: x1, y1: y(d.before), y2: y(d.before) }, detBody);
    el('text', { class: 'kv', x: x1 + 8, y: y(d.before) + 4, text: t('before') + ' ' + (d.before * 100).toFixed(1) }, detBody);
    if (d.series.length) {
      const span = (x1 - x0) * clamp(d.observe || 1, 0.05, 1), pts = d.series.map((v, i) => [x0 + span * i / Math.max(1, d.series.length - 1), y(v)]);
      el('path', { class: 'acc-line' + (bad ? ' badline' : ''), d: pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ',' + p[1].toFixed(1)).join('') }, detBody);
      const e = pts[pts.length - 1], lastV = d.series[d.series.length - 1];
      el('circle', { class: 'acc-dot', cx: e[0], cy: e[1], r: 4.500 }, detBody);
      el('text', { class: 'sm b', x: Math.min(e[0] + 10, x1 - 30), y: e[1] - 9, text: 'v' + d.version + ' ' + (lastV * 100).toFixed(1) }, detBody);
    }
    el('rect', { class: 'prog-bg', x: x0, y: 444, width: 424, height: 6, rx: 3 }, detBody);
    el('rect', { class: 'prog', x: x0, y: 444, width: Math.max(4, 424 * d.observe), height: 6, rx: 3, style: bad ? 'fill:var(--crit)' : d.status === 'confirmed' ? 'fill:var(--good)' : '' }, detBody);

    el('text', { class: 'kv', x: 446, y: 510, text: t('recent') }, detBody);
    d.history.slice(-7).forEach((h, i) => {
      const x = 530 + i * 76, ok = h.result === 'confirmed';
      el('rect', { class: 'verdict ' + (ok ? 'passed' : 'rejected'), x, y: 494, width: 66, height: 26, rx: 13 }, detBody);
      el('text', { class: 'verdict-t', x: x + 33, y: 511.500, style: 'font-size:11.500px', text: 'v' + h.v + (ok ? ' ✓' : ' ↩') }, detBody);
    });
  }

  // 勾選式下拉選單（可複選）：items() 每次重新計算，點選後不關閉
  function openMenu(anchor, items) {
    const fr = $('frame').getBoundingClientRect(), r = anchor.getBoundingClientRect();
    const p = openPop(anchor, 'menu checks');
    p.style.top = (r.bottom - fr.top + 4) + 'px';
    p.onclick = e => e.stopPropagation();
    const fill = () => {
      p.innerHTML = '';
      items().forEach(it => {
        const b = mkBtn('', it.on ? 'on' : '', () => { it.toggle(!it.on); fill(); });
        b.innerHTML = '<span class="ck"></span><span class="nm"></span><span class="sub"></span>';
        b.querySelector('.nm').textContent = it.label;
        b.querySelector('.sub').textContent = it.sub || '';
        p.appendChild(b);
      });
    };
    fill();
  }
  function dropBtn(x, y, w, left, right, parent, items) {
    const g = el('g', { class: 'drop', transform: `translate(${x},${y})` }, parent);
    el('rect', { width: w, height: 26, rx: 8 }, g);
    el('text', { class: 'dl', x: 12, y: 17, text: left }, g);
    el('text', { class: 'dr', x: w - 26, y: 17, 'text-anchor': 'end', text: right }, g);
    el('path', { d: `M${w - 19},11l4,4 4,-4` }, g);
    g.addEventListener('click', e => { e.stopPropagation(); openMenu(g, items); });
    return g;
  }

  // 推論主機：被呼叫的次數（依 app）與延遲組成（推論時間 + 網路延遲）
  const fmtN = v => (v >= 1e6 ? (v / 1e6).toFixed(1) + 'M' : fmtK(v));
  // 每台推論主機的統計；資料源沒有給跨情境的 hosts 時，退回目前情境自己的位置
  function hostsOf(s) {
    return s.hosts || ((s.host && s.host.positions) || []).map(h => Object.assign({ models: [{ useCase: sel.useCase, version: h.version, rps: h.rps }] }, h));
  }
  function drawHost(s) {
    const hp = hostsOf(s), h = hp && (hp.find(x => x.id === hostSel) || hp[0]);
    if (!h) return;
    if (hostShown !== h.id) { hostShown = h.id; hostSel = h.id; openDetail(); return; }
    el('text', { class: 'kv', x: 446, y: 290, text: t('h_rps') }, detBody);
    el('text', { class: 'hero', x: 446, y: 326, text: fmtK(h.rps) }, detBody);
    el('text', { class: 'kv', x: 694, y: 326, 'text-anchor': 'end', text: t('h_total') + ' ' + fmtN(h.calls) }, detBody);
    if (!h.models.length) el('text', { class: 'sm', x: 446, y: 366, text: t('no_model') }, detBody);
    // 這台主機上的每個模型（跨情境）與每個呼叫它的 app：各自每秒被呼叫幾次
    const mx = Math.max(1, ...h.models.map(m => m.rps), ...h.apps.map(a => a.rps));
    if (h.models.length) el('text', { class: 'kv', x: 446, y: 350, text: t('models_on') }, detBody);
    h.models.forEach((m, i) => {
      const y = 370 + i * 26, u = CFG.useCases.find(x => x.id === m.useCase), cur = m.useCase === sel.useCase;
      const g = el('g', { class: 'mdl running' + (cur ? ' cur' : ''), transform: `translate(456,${y}) scale(0.800)` }, detBody);
      el('polygon', { points: HEX }, g);
      if (u) el('path', { class: 'mdl-ico', d: u.icon, transform: 'translate(-7.200,-7.200) scale(0.600)' }, g);
      el('text', { class: 'sm' + (cur ? ' b' : ''), x: 474, y: y + 4, text: (u ? u.name[lang] || u.name.zh : m.useCase) + ' v' + m.version }, detBody);
      el('rect', { class: 'trk', x: 580, y: y - 2.500, width: 70, height: 5, rx: 2.500 }, detBody);
      el('rect', { class: 'h-inf', x: 580, y: y - 2.500, width: Math.max(3, 70 * m.rps / mx), height: 5, rx: 2.500 }, detBody);
      el('text', { class: 'sm', x: 694, y: y + 4, 'text-anchor': 'end', text: fmtK(m.rps) + '/s' }, detBody);
    });
    const ay0 = 386 + Math.max(1, h.models.length) * 26;
    if (h.apps.length) el('text', { class: 'kv', x: 446, y: ay0 - 6, text: 'app' }, detBody);
    const rowH = Math.min(26, (540 - ay0 - 8) / Math.max(1, h.apps.length));
    h.apps.forEach((a, i) => {
      const y = ay0 + 14 + i * rowH, def = CFG.apps.find(x => x.id === a.app) || { short: a.app };
      const g = el('g', { class: 'app small' }, detBody);
      el('title', { text: def.name || a.app }, g);
      el('rect', { x: 446, y: y - 9, width: 44, height: 18, rx: 6 }, g);
      el('text', { x: 468, y: y + 4, text: def.short || a.app }, g);
      el('rect', { class: 'trk', x: 580, y: y - 2.500, width: 70, height: 5, rx: 2.500 }, detBody);
      el('rect', { class: 'h-call', x: 580, y: y - 2.500, width: Math.max(3, 70 * a.rps / mx), height: 5, rx: 2.500 }, detBody);
      el('text', { class: 'sm', x: 694, y: y + 4, 'text-anchor': 'end', text: fmtK(a.rps) + '/s' }, detBody);
    });
    el('line', { x1: 708, x2: 708, y1: 276, y2: 536, class: 'divider' }, detBody);

    [['h-inf', 'h_infer', h.infer, 730], ['h-net', 'h_net', h.network, 880]].forEach(([c, k, v, x]) => {
      el('rect', { class: c, x, y: 281, width: 12, height: 10, rx: 2 }, detBody);
      el('text', { class: 'sm', x: x + 18, y: 290, text: t(k) }, detBody);
      el('text', { class: 'sm b', x: x + 18, y: 310, text: v.toFixed(1) + ' ms' }, detBody);
    });
    el('text', { class: 'kv', x: 1154, y: 290, 'text-anchor': 'end', text: t('h_sum') + ' · P95 ' + h.p95.toFixed(1) }, detBody);
    el('text', { class: 'hero', x: 1154, y: 318, style: 'text-anchor:end;font-size:24px', text: (h.infer + h.network).toFixed(1) + ' ms' }, detBody);
    const x0 = 730, x1 = 1154, yb = 520, ya = 340, se = h.series, N2 = 60;
    const top = Math.max(12, ...se.map(p => p.infer + p.network)) * 1.150;
    const X = i => x1 - (se.length - 1 - i) * (x1 - x0) / (N2 - 1), Y = v => yb - v / top * (yb - ya);
    if (se.length > 1) {
      const line = f => se.map((p, i) => (i ? 'L' : 'M') + X(i).toFixed(1) + ',' + Y(f(p)).toFixed(1)).join('');
      const back = f => se.map((p, i) => 'L' + X(i).toFixed(1) + ',' + Y(f(p)).toFixed(1)).reverse().join('');
      el('path', { class: 'h-inf', d: line(p => p.infer) + `L${x1},${yb}L${X(0).toFixed(1)},${yb}Z` }, detBody);
      el('path', { class: 'h-net', d: line(p => p.infer + p.network) + back(p => p.infer + 0.25) + 'Z' }, detBody);
    }
    el('line', { class: 'd-base', x1: x0, x2: x1, y1: yb, y2: yb }, detBody);
    el('text', { class: 'kv', x: x0, y: ya + 4, text: top.toFixed(0) + ' ms' }, detBody);
  }

  // 單次觸發紀錄：一句話結論 → 為什麼觸發 / 做了什麼 / 結果 → 走到哪一關
  let evSel = null;
  const EV_STAGES = ['trigger', 'train', 'evaluate', 'registry', 'deploy', 'observe'];
  function drawEvent(s) {
    const e = evSel && (s.events || []).find(x => x.target === evSel.target && x.t === evSel.t);
    if (!e) return;
    const d = DEFS.find(x => x.id === e.reason), pc = v => (v * 100).toFixed(1), pm = nm(defOf('perf'));
    const after = e.after != null ? e.after : e.candAcc;
    const stageName = st => (st === 'trigger' ? t('trigger_s') : st === 'observe' ? t('observe_s') : t(st));
    headline(e.result === 'deployed' ? 'ok' : e.result === 'running' ? 'run' : 'bad',
      e.result === 'deployed' ? `v${e.target} ${t('r_deployed')}` + (e.baseAcc != null && after != null ? ` · ${pm} ${pc(e.baseAcc)} → ${pc(after)}` : '')
        : e.result === 'rejected' ? `v${e.target} ${t('hl_rejected')} v${e.base}`
          : e.result === 'rolled_back' ? `v${e.target} ${t('hl_rolled')} v${e.base}`
            : `v${e.target} ${t(e.kind)} · ${stageName(e.stage)} ···`,
      e.t);
    const CX = [446, 686, 926], CW = 228, CY = 312, CH = 152;
    ['why', 'did', 'outcome'].forEach((k, i) => {
      el('rect', { class: 'gf-panel', x: CX[i], y: CY, width: CW, height: CH, rx: 8 }, detBody);
      el('text', { class: 'kv', x: CX[i] + 12, y: CY + 20, text: (i + 1) + ' · ' + t(k) }, detBody);
      if (i) el('path', { class: 'gate-g', style: 'stroke:var(--text3)', d: `M${CX[i] - 9},${CY + CH / 2 - 4}l4,4 -4,4` }, detBody);
    });
    // 1 為什麼觸發：指標當時的位置相對門檻
    let x = CX[0] + 12;
    el('text', { class: 'sm b', x, y: CY + 46, text: e.reason === 'manual' ? t('manual') : d ? nm(d) : e.reason }, detBody);
    if (d && e.trig) {
      const lohi = rangeOf(d), up = d.dir === 'up', w = CW - 24;
      const gx = v => { const f = (clamp(v, lohi[0], lohi[1]) - lohi[0]) / (lohi[1] - lohi[0]); return x + w * (up ? f : 1 - f); };
      const rl = up ? e.trig.threshold - d.gap : e.trig.threshold + d.gap;
      el('text', { class: 'sm b', x: CX[0] + CW - 12, y: CY + 46, 'text-anchor': 'end', text: `${fmt(e.trig.value)} ${up ? '<' : '>'} ${fmt(e.trig.threshold)}${d.unit === '%' ? '%' : ''}` }, detBody);
      el('rect', { class: 'trk', x, y: CY + 69, width: w, height: 6, rx: 3 }, detBody);
      el('rect', { class: 'z-rt', x, y: CY + 65, width: Math.max(0, gx(rl) - x), height: 14, rx: 3 }, detBody);
      el('rect', { class: 'z-ft', x: gx(rl) + 2, y: CY + 65, width: Math.max(0, gx(e.trig.threshold) - gx(rl) - 2), height: 14, rx: 3 }, detBody);
      el('line', { class: 'lim', x1: gx(e.trig.threshold), x2: gx(e.trig.threshold), y1: CY + 61, y2: CY + 83 }, detBody);
      el('circle', { class: 'mdot', style: 'fill:' + KIND_COL[e.kind], cx: gx(e.trig.value), cy: CY + 72, r: 6 }, detBody);
    }
    el('text', { class: 'sm', x, y: CY + 112, text: t('rule_' + (e.rule || 'below')) }, detBody);
    el('text', { class: 'sm b', x, y: CY + 134, style: 'fill:' + KIND_COL[e.kind], text: '→ ' + t(e.kind) }, detBody);
    // 2 做了什麼
    x = CX[1] + 12;
    [[t('features'), e.dataset ? dsShort(e.dataset) + (e.rows ? ' · ' + fmtK(e.rows) : '') : '—'],
      [t('k_parent'), e.base ? 'v' + e.base : '—'],
      [t('did_how'), t(e.kind) + (e.epochs ? ' · ' + e.epochs + ' epochs' : '')],
      [t('did_out'), 'v' + e.target + (e.candAcc != null ? ' · ' + pc(e.candAcc) + '%' : ' ···')]
    ].forEach(([k, v], i) => {
      el('text', { class: 'sm', x, y: CY + 48 + i * 26, text: k }, detBody);
      el('text', { class: 'sm b', x: CX[1] + CW - 12, y: CY + 48 + i * 26, 'text-anchor': 'end', text: v }, detBody);
    });
    // 3 結果
    x = CX[2] + 12;
    if (e.result === 'rejected') {
      (e.fail || []).slice(0, 4).forEach((c, i) => {
        const y = CY + 46 + i * 26;
        gate(x + 8, y - 4, 'bad', detBody, 8);
        el('text', { class: 'sm b', x: x + 24, y, text: t('c_' + c.id) }, detBody);
        el('text', { class: 'sm', x: CX[2] + CW - 12, y, 'text-anchor': 'end', text: `${fmt(c.value)} ${c.dir === 'up' ? '<' : '>'} ${fmt(c.limit)}` }, detBody);
      });
    } else if (e.result === 'running') {
      el('text', { class: 'sm', x, y: CY + 48, text: stageName(e.stage) + ' ···' }, detBody);
    } else {
      const rb = e.result === 'rolled_back', a = rb && e.rb ? e.rb.before : e.baseAcc, b = rb && e.rb ? e.rb.after : after;
      if (a != null && b != null) {
        const by = CY + CH - 26, H = 78, hy = v => clamp((v * 100 - 50) / 50, 0.05, 1) * H;
        [[a, rb ? t('before') : 'v' + e.base, 'ev-old'], [b, rb ? t('after') : 'v' + e.target, 'ev-new ' + (rb ? 'bad' : 'ok')]].forEach(([v, lbl, cls], i) => {
          const bx = x + 26 + i * 70;
          el('rect', { class: cls, x: bx, y: by - hy(v), width: 40, height: hy(v), rx: 4 }, detBody);
          el('text', { class: 'sm b', x: bx + 20, y: by - hy(v) - 6, 'text-anchor': 'middle', text: pc(v) }, detBody);
          el('text', { class: 'kv', x: bx + 20, y: by + 15, 'text-anchor': 'middle', text: lbl }, detBody);
        });
        deltaTxt(detBody, CX[2] + CW - 12, CY + 48, (b - a) * 100, 'up', '%');
      } else {
        el('text', { class: 'sm b', x, y: CY + 48, text: 'v' + e.target }, detBody);
      }
    }
    // 走到哪一關
    const stop = e.result === 'rejected' ? 2 : e.result === 'rolled_back' ? 5 : e.result === 'running' ? EV_STAGES.indexOf(e.stage) : 6;
    EV_STAGES.forEach((st, i) => {
      const gx = 486 + i * 126;
      if (i) el('line', { class: 'ev-axis', x1: gx - 116, x2: gx - 10, y1: 496, y2: 496, style: i > stop ? 'opacity:.4' : '' }, detBody);
      gate(gx, 496, i < stop ? 'ok' : i > stop ? 'pend' : e.result === 'running' ? 'run' : 'bad', detBody, 8);
      el('text', { class: 'kv' + (i === stop ? ' hot' : ''), x: gx, y: 522, 'text-anchor': 'middle', text: stageName(st) }, detBody);
    });
  }

  // 模型訓練與優化：工作資訊、epoch 進度、loss 曲線、GPU、精簡後的終端輸出
  function drawTrain(s) {
    const j = s.train.job, st = j ? j.status : 'idle';
    el('circle', { class: 'st-dot ' + st, cx: 452, cy: 288, r: 5 }, detBody);
    el('text', { class: 'sm b', x: 464, y: 292, text: j ? t(j.kind) + ' · ' + (st === 'running' && j.phase && j.phase !== 'train' ? t('ph_' + j.phase) + ' ' + Math.round((j.loadP || 0) * 100) + '%' : t(st)) : t('idle') }, detBody);
    if (j) el('text', { class: 'tag', x: 694, y: 292, 'text-anchor': 'end', text: j.id }, detBody);
    const rd = j && DEFS.find(d => d.id === j.reason);
    const reason = !j ? '—' : j.reason === 'manual' ? t('manual') : rd ? nm(rd) : j.reason;
    const M = ucDef().model || { name: '—', params: '', layers: [] };
    [['k_reason', reason], ['k_data', j ? j.datasetName || dsName(j.dataset) : '—'], ['k_model', M.name + (M.params ? ' · ' + M.params + ' params' : '')], ['k_code', j ? j.code.repo + ' @ ' + j.code.commit : '—']]
      .forEach(([k, v], i) => {
        el('text', { class: 'kv', x: 446, y: 318 + i * 21, text: t(k) }, detBody);
        el('text', { class: i === 3 ? 'mono hi' : 'sm b', x: 512, y: 318 + i * 21, text: v }, detBody);
      });
    // 模型架構：一層一塊；微調時前段凍結、只訓練後段，重新訓練則全部訓練
    const Ls = M.layers, nL = Ls.length, bw = (250 - 5 * (nL - 1)) / Math.max(1, nL);
    Ls.forEach(([type, units], i) => {
      const x = 446 + i * (bw + 5), running = j && (st === 'running' || st === 'evaluating');
      const frozen = running && j.kind === 'finetune' && i > 0 && i < nL - 2, hot = running && i > 0 && !frozen;
      const g = el('g', { class: 'layer' + (frozen ? ' frozen' : hot ? ' hot ' + j.kind : '') }, detBody);
      el('title', { text: type + (units !== '' ? ' ' + units : '') + (frozen ? ' · ' + t('frozen') : hot ? ' · ' + t('trainable') : '') }, g);
      el('rect', { x, y: 396, width: bw, height: 46, rx: 7 }, g);
      el('text', { class: 'ly-t', x: x + bw / 2, y: 415, text: type }, g);
      el('text', { class: 'ly-n', x: x + bw / 2, y: 432, text: units === 'features' ? String(FEATS.length) : String(units) }, g);
      if (i) el('path', { class: 'ly-a', d: `M${x - 5},419h5` }, detBody);
    });

    // epoch + loss
    el('text', { class: 'tag', x: 716, y: 292, text: 'EPOCH' }, detBody);
    const ep = el('text', { class: 'bigv', x: 950, y: 294 }, detBody);
    el('tspan', { text: j ? String(j.epoch) : '—', style: 'font-size:22px;font-weight:800;fill:var(--text)' }, ep);
    if (j) el('tspan', { text: ' / ' + j.epochs }, ep);
    el('rect', { class: 'prog-bg', x: 716, y: 304, width: 234, height: 6, rx: 3 }, detBody);
    if (j) el('rect', { class: 'prog', x: 716, y: 304, width: Math.max(6, 234 * j.epoch / j.epochs), height: 6, rx: 3 }, detBody);
    if (j && j.loss.length > 1) {
      const all = j.loss.concat(j.valLoss), lo = Math.min(...all), hi = Math.max(...all), sp = hi - lo || 1;
      const x0 = 716, x1 = 876, ya = 330, yb = 438;
      const path = arr => arr.map((v, i) => (i ? 'L' : 'M') + (x0 + (x1 - x0) * i / (j.epochs - 1)).toFixed(1) + ',' + (yb - (v - lo) / sp * (yb - ya)).toFixed(1)).join('');
      el('line', { class: 'grid-l', x1: x0, x2: x1, y1: yb, y2: yb }, detBody);
      el('path', { class: 'loss-v', d: path(j.valLoss) }, detBody);
      el('path', { class: 'loss-t', d: path(j.loss) }, detBody);
      const lt = j.loss[j.loss.length - 1], lv = j.valLoss[j.valLoss.length - 1];
      el('line', { class: 'loss-v', x1: 890, x2: 906, y1: 352, y2: 352 }, detBody);
      el('text', { class: 'sm', x: 912, y: 356, text: 'val' }, detBody);
      el('text', { class: 'sm b', x: 950, y: 374, 'text-anchor': 'end', text: lv.toFixed(3) }, detBody);
      el('line', { class: 'loss-t', x1: 890, x2: 906, y1: 398, y2: 398 }, detBody);
      el('text', { class: 'sm', x: 912, y: 402, text: 'train' }, detBody);
      el('text', { class: 'sm b', x: 950, y: 420, 'text-anchor': 'end', text: lt.toFixed(3) }, detBody);
    }

    // GPU
    el('line', { x1: 966, x2: 966, y1: 276, y2: 444, class: 'divider' }, detBody);
    s.train.gpus.forEach((g, i) => {
      const y = 292 + i * 80;
      el('text', { class: 'sm b', x: 982, y, text: g.name }, detBody);
      el('text', { class: 'sm', x: 1154, y, 'text-anchor': 'end', text: Math.round(g.util * 100) + '% · ' + g.temp + '°C' }, detBody);
      el('rect', { class: 'bar-bg', x: 982, y: y + 8, width: 172, height: 6, rx: 3 }, detBody);
      el('rect', { class: 'gpu-bar', x: 982, y: y + 8, width: Math.max(4, 172 * g.util), height: 6, rx: 3 }, detBody);
      el('text', { class: 'kv', x: 982, y: y + 34, text: 'MEM' }, detBody);
      el('text', { class: 'sm', x: 1154, y: y + 34, 'text-anchor': 'end', text: g.mem.toFixed(1) + ' / ' + g.memTotal + ' GB' }, detBody);
      el('rect', { class: 'bar-bg', x: 982, y: y + 42, width: 172, height: 6, rx: 3 }, detBody);
      el('rect', { class: 'gpu-bar mem', x: 982, y: y + 42, width: Math.max(4, 172 * g.mem / g.memTotal), height: 6, rx: 3 }, detBody);
    });

    // 終端輸出（最近幾行）
    el('rect', { class: 'term', x: 446, y: 454, width: 708, height: 82, rx: 9 }, detBody);
    const log = j ? ['$ python ' + j.code.entry + ' ' + j.code.args].concat(j.log.slice(-3)) : [];
    log.forEach((line, i) => el('text', { class: 'mono' + (i === log.length - 1 ? ' hi' : ''), x: 458, y: 474 + i * 17, text: line, style: 'white-space:pre' }, detBody));
  }

  /* ---------------- animation loop ---------------- */
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000) * SPEED;
    last = now;
    if (S) step(dt);
    requestAnimationFrame(frame);
  }

  function step(dt) {
    const s = S;
    if (!s) return;
    tickLayout(dt / SPEED);
    const err = clamp((0.955 - s.accuracy) / 0.33, 0, 1);
    const dn = clamp(Math.abs(s.drift.live - s.drift.ref) / 1.5, 0, 1);

    acc.data += dt * (5 + 3 * dn);
    while (acc.data > 1) {
      acc.data--;
      spawn('ran_collect', { color: Math.random() < dn ? COL.drift : COL.data, kind: 'data', chain: DATA_CHAIN });
    }
    acc.kpi += dt * 2.500;
    while (acc.kpi > 1) { acc.kpi--; spawn('ran_monitor', { color: COL.kpi, kind: 'kpi', speed: 60, r: 2.400 }); }
    if (s.run && s.run.stage === 'train') {
      acc.train += dt * (s.run.kind === 'retrain' ? 16 : 4);
      while (acc.train > 1) { acc.train--; spawn('features_train', { color: Math.random() < 0.5 ? COL.data : COL.ml, kind: 'train', speed: 300 }); }
    }

    const dropP = clamp((1 - s.data.validRate) * 2.500, 0.04, 0.4);
    for (let i = P.length - 1; i >= 0; i--) {
      const p = P[i];
      if (p.drop) {
        p.life -= dt * 1.400;
        p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 160 * dt;
        if (p.life <= 0) { kill(i); continue; }
        p.el.setAttribute('cx', p.x); p.el.setAttribute('cy', p.y); p.el.setAttribute('opacity', p.life);
        continue;
      }
      p.pos += p.speed * dt;
      if (p.pos >= EDGES[p.edge].len) {
        if (p.edge === 'collect_validate' && Math.random() < dropP) {
          p.drop = true; p.life = 1; p.x = NODES.validate.x; p.y = NODES.validate.y;
          p.vx = -50 - Math.random() * 40; p.vy = -30 + Math.random() * 20;
          p.el.setAttribute('fill', COL.bad);
          continue;
        }
        if (p.chain && p.ci < p.chain.length - 1) { p.ci++; p.edge = p.chain[p.ci]; p.pos = 0; }
        else { kill(i); continue; }
      }
      const pt = EDGES[p.edge].el.getPointAtLength(p.pos);
      p.el.setAttribute('cx', pt.x); p.el.setAttribute('cy', pt.y);
    }

    if (token.on) {
      token.p = Math.min(1, token.p + dt / token.dur);
      const e = token.p < 0.5 ? 2 * token.p * token.p : 1 - Math.pow(-2 * token.p + 2, 2) / 2;
      const pt = token.edge.el.getPointAtLength(e * token.edge.len);
      token.el.setAttribute('transform', `translate(${pt.x},${pt.y})`);
      if (token.p >= 1) {
        if (token.next) moveToken(token.next[0], token.next[1]);
        else { token.on = false; token.el.setAttribute('visibility', 'hidden'); }
      }
    }

    // UEs：負載高的基站吸引更多用戶；模型劣化 → 不滿意的用戶變多
    const w = TX.map((_, i) => (s.cells[i] || { load: 0.5 }).load);
    const wsum = w.reduce((a, b) => a + b, 0) || 1;
    UES.forEach(u => {
      u.re -= dt;
      if (u.re <= 0) {
        u.re = 2 + Math.random() * 3;
        let r = Math.random() * wsum, c = 0;
        while (c < w.length - 1 && r >= w[c]) { r -= w[c]; c++; }
        u.cell = c;
        u.wait = 0;
      }
      u.wait -= dt;
      if (u.wait <= 0) {
        u.wait = 1 + Math.random() * 2.500;
        u.tx = clamp(TX[u.cell] + (Math.random() - 0.5) * SPREAD, 416, 900);
        u.ty = 670 + Math.random() * 146;
      }
      u.x += (u.tx - u.x) * Math.min(1, dt * 0.9);
      u.y += (u.ty - u.y) * Math.min(1, dt * 0.9);
      const bad = u.q < err * 0.85;
      u.dot.setAttribute('cx', u.x); u.dot.setAttribute('cy', u.y);
      u.dot.setAttribute('class', bad ? 'ue bad' : 'ue');
      u.line.setAttribute('x1', u.x); u.line.setAttribute('y1', u.y);
      u.line.setAttribute('x2', TX[u.cell]); u.line.setAttribute('y2', AY);
      u.line.setAttribute('class', bad ? 'ue-link bad' : 'ue-link');
    });
  }

  /* ---------------- interactions ---------------- */
  function svgPoint(ev) {
    const pt = svg.createSVGPoint();
    pt.x = ev.clientX; pt.y = ev.clientY;
    return pt.matrixTransform(svg.getScreenCTM().inverse());
  }
  let dragging = false;
  thrH.addEventListener('pointerdown', ev => { dragging = true; thrH.setPointerCapture(ev.pointerId); ev.preventDefault(); });
  thrH.addEventListener('pointermove', ev => {
    if (!dragging) return;
    const d = defOf(selMetric), [lo, hi] = rangeOf(d), sp = hi - lo;
    const raw = hi - (svgPoint(ev).y - Y0) / (Y1 - Y0) * sp;
    const stepV = Math.pow(10, Math.floor(Math.log10(sp / 100)));
    source.setThreshold(d.id, clamp(Math.round(raw / stepV) * stepV, lo + sp * 0.04, hi - sp * 0.04));
  });
  const endDrag = () => { dragging = false; };
  thrH.addEventListener('pointerup', endDrag);
  thrH.addEventListener('pointercancel', endDrag);

  hit.addEventListener('pointermove', ev => { hoverX = svgPoint(ev).x; if (S) renderChart(S); });
  hit.addEventListener('pointerleave', () => { hoverX = null; if (S) renderChart(S); });

  DETAIL_NODES.forEach(id => NODES[id].g.addEventListener('click', () => setView(view === id ? 'none' : id)));
  NODES.train.g.classList.add('clickable');
  ['evaluate', 'registry', 'deploy'].forEach(id => NODES[id].g.classList.add('clickable'));
  $('btn-lang').onclick = () => { lang = lang === 'zh' ? 'en' : 'zh'; applyLang(); };

  // 展示者專用快捷鍵（畫面上不顯示）：1 輕度漂移、2 重度漂移、3 下次評估失敗、4 下次部署退回、A 自動展示、S 倍速、Esc 關閉細節
  let autoOn = !!CFG.autoDrift;
  document.addEventListener('keydown', ev => {
    if (/^(INPUT|SELECT|TEXTAREA)$/.test(ev.target.tagName)) return;
    const k = ev.key.toLowerCase();
    if (k === 'escape') setView(view === 'event' ? 'monitor' : 'none');
    else if (k === '1') source.injectDrift('mild');
    else if (k === '2') source.injectDrift('severe');
    else if (k === '3') source.forceNext('evalFail');     // 下一次評估不通過
    else if (k === '4') source.forceNext('rollback');     // 下一次部署上線後被退回
    else if (k === 'a') { autoOn = !autoOn; source.setAuto(autoOn); }
    else if (k === 's') { SPEED = SPEED === 1 ? 2 : SPEED === 2 ? 4 : 1; source.setSpeed(SPEED); }
  });

  buildRan(srcDefs());
  layout(0); LP = 0;
  applyLang();
  source.start();
  requestAnimationFrame(frame);

  window.__aiml = { source, step, setView };   // console 除錯用
})();
