/*
 * 平台設定。切換到真實 O-RAN / AI-RAN 後端：把 mode 改成 'live' 並填 live 區塊。
 *
 * 前端只認一種「狀態快照」格式（mock 與 live 共用），後端回傳格式不同時，
 * 在 live.mapState 內轉換即可，畫面程式不用動：
 *
 * {
 *   t: 1234,                       // 遞增的取樣序號
 *   accuracy: 0.93,                // 模型整體健康度 0~1（驅動畫面上的用戶 / 資料點顏色）
 *   status: 'healthy' | 'drift' | 'finetune' | 'retrain' | 'rejected' | 'rollback',
 *   metrics: {                     // 每個指標的即時值；有門檻的才帶 threshold / retrainLine
 *     perf: { value: 93.1, threshold: 88, retrainLine: 78 }, latency: { value: 8.2 }, ...
 *   },
 *   drift: { ref: 0, live: 0.4, sigma: 0.6 },   // 訓練分佈 vs 即時分佈
 *   data: {
 *     rate: 1200, validRate: 0.97, datasetVer: 12,
 *     sources:  [ { id: 'oai', rate: 480 } ],            // 各來源的收集速率
 *     kpis:     { PRB: 55.2, THP: 118, UE: 41 },         // 各 KPI 即時值
 *     checks:   { range: { PRB: 0.99, ... }, missing: {...}, time: {...}, dup: {...}, schema: {...} },
 *     datasets: [ { ver: 12, rows: 212000, model: 3, kind: 'base' | 'finetune' | 'retrain' } ]
 *   },
 *   train: {                      // 訓練 / 優化工作（最近一次）；沒有則 job: null
 *     job: { id, kind, status: 'running' | 'evaluating' | 'done', reason: 指標 id | 'manual',
 *            dataset: 13, base: 3, target: 4, code: { repo, commit, entry, args },
 *            epoch: 12, epochs: 30, loss: [...], valLoss: [...], lr: 0.001, log: ['...'] },
 *     gpus: [ { name: 'GPU 0', util: 0.94, mem: 18.2, memTotal: 24, temp: 71 } ]
 *   },
 *   eval: null | {                 // 最近一次評估：關卡逐項結果與各來源切片
 *     target: 4, base: 3, kind, status: 'running' | 'passed' | 'rejected', progress: 0.6,
 *     baseAcc: 0.84, candAcc: 0.95, threshold: 88, dataset: 13, testRows: 36000,
 *     table: [ { id: 'acc' | 'loss' | 'infer' | 'size', base, cand, unit, dir } ],   // 線上模型 vs 候選模型
 *     checks: [ { id: 'thr' | 'gain' | 'latency' | 'slice', value, limit, dir: 'up' | 'down', unit, pass } ],
 *     slices: [ { source: 'oai', base: 0.83, cand: 0.95 } ]
 *   },
 *   deploy: null | {               // 最近一次部署：逐 app 推出 → 上線觀察 → 確認或自動退回
 *     version: 4, prev: 3, status: 'rolling' | 'observing' | 'confirmed' | 'rolled_back',
 *     steps: [ { id: 'publish' | 'agent' | 'host:<位置 id>', state: 'pending' | 'updating' | 'done' | 'reverted' } ],  // 中央層發布 → 代理層 → 推論主機
 *     apps: ['es'],                // 向這個推論主機取用結果的 x/rApp
 *     before: 0.84, guard: 0.83, series: [...], observe: 0.5,
 *     history: [ { v: 3, result: 'confirmed' | 'rolled_back' } ]
 *   },
 *   events: [ { t: '12-27 10:05', kind: 'finetune' | 'retrain', reason: 'perf' | <指標 id> | 'manual', target: 4, base: 3, dataset: 13, rows, epochs, stage,
 *               rule: 'below' | 'deep' | 'escalated' | 'manual',
 *               trig: { value, threshold }, baseAcc, candAcc, after, fail: [ <未通過的 checks> ], rb: { before, after },
 *               result: 'running' | 'deployed' | 'rejected' | 'rolled_back' } ],   // 觸發紀錄
 *   benefit: { name, unit, dir, baseline: 1180, value: 955, versions: [ { v: 3, value: 960 } ] },  // RAN 端成效（baseline = 無 AI）
 *   host: {                        // 推論主機（平台的推論層）：被呼叫次數與延遲組成
 *     positions: [ { id: 'edge-a', name, version: 4, rps: 180, calls: 2400000, apps: [ { app: 'es', rps: 60 } ],
 *                    infer: 5.1, network: 3.2, p95: 11.4, series: [ { infer, network } ] } ]
 *   },
 *   hosts: [ { id: 'edge-a', name, rps, calls, models: [ { useCase, version, rps, infer, network } ],   // 每個位置上所有應用
 *              apps: [ { app, rps } ], infer, network, p95, series } ],
 *   registry: { models: [ { v: 4, kind: 'finetune' | 'retrain', parent: 3 | null, dataset: 13,
 *                           acc: 0.95, loss: 0.23, commit, created, size, base: 3,
 *                           status: 'candidate' | 'staged' | 'deployed' | 'archived' | 'rejected' | 'rolled_back' } ] },
 *   ran: {                         // RAN 側目前的部署狀況（跨所有情境）
 *     apps:   [ { id: 'es', short: 'ES', name, type: 'rApp' | 'xApp', models: ['traffic', 'energy'] } ],
 *     models: [ { useCase: 'traffic', version: 3, state: 'running' | 'frozen' } ]
 *   },
 *   cells: [ { load: 0.5, source: 'oai' } ],
 *   model: { deployed: 3, latest: 3 },
 *   run: null | {
 *     kind: 'finetune' | 'retrain',
 *     stage: 'trigger' | 'train' | 'evaluate' | 'registry' | 'deploy' | 'observe', target: 4,
 *     progress: 0.4,               // 目前階段進度 0~1
 *     baseAcc: 0.74, candAcc: 0.95 // 評估階段：舊模型 vs 候選模型
 *   }
 * }
 */
window.AIML_CONFIG = {
  mode: 'mock',          // 'mock' | 'live'
  lang: 'zh',            // 'zh' | 'en'
  threshold: 0.88,       // 低於此值 → 微調
  retrainGap: 0.10,      // 再低這麼多 → 重新訓練
  tickMs: 200,
  autoDrift: true,       // mock：自動週期性產生漂移（展示用）
  // 展示時各階段的長度（秒）。load = 把模型權重與資料集載入 GPU 記憶體；finetune / retrain = 實際訓練。
  stageSeconds: { trigger: 3, load: 10, finetune: 40, retrain: 90, evaluate: 20, registry: 5, deploy: 15, observe: 20 },

  /*
   * 指標定義格式（基本指標、用例預設指標、使用者自訂指標共用）：
   *   id, name（字串或 {zh,en}）, unit, dir: 'up' 越高越好 | 'down' 越低越好,
   *   threshold 門檻, gap 門檻到「重新訓練線」的距離, trigger 是否觸發自動優化,
   *   good / bad 正常與劣化時的典型值（決定圖表範圍），min / max 可選
   */
  baseMetrics: [
    { id: 'perf', unit: '%', dir: 'up', threshold: 88, gap: 10, good: 95.5, bad: 62, min: 50, max: 100, trigger: true },
    { id: 'drift', name: { zh: '資料漂移', en: 'Data drift' }, unit: '', dir: 'down', threshold: 0.25, gap: 0.3, good: 0.02, bad: 0.95, min: 0, max: 1, trigger: true },
    { id: 'latency', name: { zh: '推論延遲', en: 'Latency' }, unit: 'ms', dir: 'down', good: 8, bad: 30, min: 0, max: 30, sens: 0.05, noise: 1.2, trigger: false }
  ],

  /* KPI 目錄：單位與典型值 */
  kpis: {
    PRB:  { unit: '%',    base: 55,  amp: 0.12, shift: 0.35 },
    THP:  { unit: 'Mbps', base: 120, amp: 0.15, shift: 0.40 },
    UE:   { unit: '',     base: 42,  amp: 0.10, shift: 0.50 },
    PWR:  { unit: 'W',    base: 310, amp: 0.06, shift: 0.18 },
    LOAD: { unit: '%',    base: 48,  amp: 0.14, shift: 0.45 },
    SINR: { unit: 'dB',   base: 17,  amp: 0.08, shift: -0.35 },
    CQI:  { unit: '',     base: 11,  amp: 0.06, shift: -0.25 },
    BLER: { unit: '%',    base: 4,   amp: 0.15, shift: 0.90 },
    RRC:  { unit: '',     base: 180, amp: 0.10, shift: 0.45 },
    HO:   { unit: '%',    base: 97,  amp: 0.01, shift: -0.04 },
    PDCP: { unit: 'Mbps', base: 140, amp: 0.14, shift: 0.35 },
    DRB:  { unit: '',     base: 260, amp: 0.10, shift: 0.40 }
  },

  /* 標準介面與各自可收集的資料項目；資料收集階段可逐項勾選 */
  // from：這個介面的資料從 RAN 的哪個節點取得（smo / ric / cu）。RAN 有開放該節點（sources[].open）才收得到。
  interfaces: {
    E2: { period: '100 ms', from: 'ric', items: ['SINR', 'CQI', 'BLER', 'PRB', 'THP', 'UE'] },
    O1: { period: '1 min',  from: 'smo', items: ['PRB', 'THP', 'UE', 'PWR', 'LOAD'] },
    CU: { period: '1 s',    from: 'cu',  items: ['RRC', 'HO', 'PDCP', 'DRB'] }
  },

  /*
   * 去識別化：資料驗證後、寫入資料集前，對可識別用戶的欄位做處理。每個情境可逐欄選擇方式。
   * out 是 mask / generalize 處理後的樣子（展示用）；欄位與方式為暫定，請對齊後端。
   */
  deid: {
    methods: ['hash', 'mask', 'generalize', 'drop', 'keep'],
    fields: [
      { id: 'imsi', name: 'IMSI / SUPI', sample: '466920123456789', def: 'hash', out: { mask: '46692**********', generalize: 'PLMN 466-92' } },
      { id: 'ip',   name: 'UE IP',       sample: '10.45.3.27',      def: 'mask', out: { mask: '10.45.*.*', generalize: '10.45.0.0/16' } },
      { id: 'rnti', name: 'RNTI',        sample: '0x4A21',          def: 'hash', out: { mask: '0x4***', generalize: 'UE' } },
      { id: 'loc',  name: { zh: 'UE 位置', en: 'UE location' }, sample: '25.0136, 121.5412', def: 'generalize', out: { mask: '25.0***, 121.5***', generalize: '25.01, 121.54' } },
      { id: 'cell', name: 'Cell ID',     sample: 'osc-2',           def: 'keep', out: { mask: 'osc-*', generalize: 'osc' } }
    ]
  },


  /*
   * 特徵工程：每個收集到的資料項目可套用的轉換（ops），以及跨欄位的組合特徵（combos）。
   * 使用者在「特徵轉換」為每個應用勾選；清單為暫定，請對齊後端實際支援的轉換。
   */
  featureOps: [
    { id: 'mean',   label: 'mean 15m', name: { zh: '滑動平均 15 分', en: 'Rolling mean 15m' } },
    { id: 'std',    label: 'std 15m',  name: { zh: '滑動標準差 15 分', en: 'Rolling std 15m' } },
    { id: 'lag',    label: 'lag 1h',   name: { zh: '滯後值 1 小時', en: 'Lag 1h' } },
    { id: 'diff',   label: 'diff',     name: { zh: '差分', en: 'Difference' } },
    { id: 'max',    label: 'max 1h',   name: { zh: '尖峰值 1 小時', en: 'Peak 1h' } },
    { id: 'zscore', label: 'z-score',  name: { zh: '標準化', en: 'Standardise' } }
  ],
  featureCombos: [
    { id: 'cross', name: { zh: '交叉特徵（前兩項相乘）', en: 'Cross (first two)' } },
    { id: 'time',  name: { zh: '時間編碼 sin / cos', en: 'Time encoding' } }
  ],

  /*
   * RAN 側（外部系統）的應用：rApp 位於 SMO 的 Non-RT RIC，xApp 位於 Near-RT RIC。
   * 模型與 app 是多對多：一個模型可供多個 app 使用，一個 app 也可使用多個模型。
   */
  apps: [
    { id: 'ts',  short: 'TS',  name: 'Traffic Steering rApp',      type: 'rApp', position: 'edge-a' },
    { id: 'es',  short: 'ES',  name: 'Energy Saving rApp',         type: 'rApp', position: 'edge-a' },
    { id: 'mlb', short: 'MLB', name: 'Mobility Load Balancing xApp', type: 'xApp', position: 'edge-b' },
    { id: 'im',  short: 'IM',  name: 'Interference Management xApp', type: 'xApp', position: 'edge-b' }
  ],

  /*
   * 位置（Position）：模型部署到的邊緣伺服器，上面跑推論主機（Inference Host）。
   * 每個 app 向 position 欄位指定的位置取用推論結果；一個應用的模型會部署到它所有 app 所在的位置。
   * net = 該位置到 app 的網路延遲基準（ms）。名稱與數量為暫定。
   */
  positions: [
    { id: 'edge-a', name: 'Edge A', net: 3.4 },
    { id: 'edge-b', name: 'Edge B', net: 1.1 }
  ],

  /*
   * 情境（use case）：每個情境有自己的 data pipeline（collect：哪個介面收哪些資料）、
   * 部署環境（sources：這個情境服務哪些 RAN，建立時選定）、模型架構（model：名稱、參數量、各層）、
   * 哪些 app 取用這個模型的推論結果（apps）、預設指標，以及 RAN 端的成效指標
   * （benefit：base = 無 AI 時的水準，best = 模型狀態最佳時；數值為暫定）。使用者可在畫面上新增 / 封存 / 刪除，
   * 變更後以瀏覽器儲存的清單為準（live 模式同時通知後端）。
   */
  useCases: [
    {
      id: 'traffic', name: { zh: '流量預測', en: 'Traffic' },
      metric: { zh: '預測準確率', en: 'Forecast accuracy' },
      collect: { O1: ['PRB', 'THP', 'UE'] }, apps: ['ts', 'es', 'mlb'], sources: ['osc', 'vendor'],
      model: { name: 'LSTM', params: '48k', layers: [['Input', 'features'], ['LSTM', 64], ['LSTM', 32], ['Dense', 16], ['Output', 1]] },
      benefit: { name: { zh: '壅塞小區比例', en: 'Congested cells' }, unit: '%', dir: 'down', base: 18, best: 6 },
      metrics: [{ id: 'mape', name: 'MAPE', unit: '%', dir: 'down', threshold: 8, gap: 5, good: 4.5, bad: 22, trigger: true }],
      icon: 'M3 17l5-5 4 3 8-9M15 6h5v5'
    },
    {
      id: 'energy', name: { zh: '基站節能', en: 'Energy' },
      metric: { zh: '節能決策準確率', en: 'Decision accuracy' },
      collect: { O1: ['PWR', 'PRB', 'LOAD'] }, apps: ['es'], sources: ['osc'],
      model: { name: 'DQN', params: '112k', layers: [['Input', 'features'], ['Dense', 128], ['Dense', 64], ['Q-value', 4]] },
      benefit: { name: { zh: '基站平均功耗', en: 'Avg. site power' }, unit: 'W', dir: 'down', base: 1180, best: 940 },
      metrics: [{ id: 'saving', name: { zh: '節電率', en: 'Energy saved' }, unit: '%', dir: 'up', threshold: 15, gap: 5, good: 21, bad: 6, trigger: true }],
      icon: 'M13 2 5 13h6l-1 9 9-12h-6z'
    },
    {
      id: 'interference', name: { zh: '干擾抑制', en: 'Interference' },
      metric: { zh: '干擾辨識準確率', en: 'Detection accuracy' },
      collect: { E2: ['SINR', 'CQI', 'BLER'] }, apps: ['im', 'mlb'], sources: ['oai', 'ns3'],
      model: { name: '1D-CNN', params: '86k', layers: [['Input', 'features'], ['Conv1D', 32], ['Conv1D', 64], ['Pool', ''], ['Dense', 32], ['Softmax', 3]] },
      benefit: { name: { zh: '平均 SINR', en: 'Avg. SINR' }, unit: 'dB', dir: 'up', base: 11, best: 16.5 },
      metrics: [{ id: 'sinr_gain', name: { zh: 'SINR 增益', en: 'SINR gain' }, unit: 'dB', dir: 'up', threshold: 3, gap: 1.2, good: 4.6, bad: 0.8, trigger: true }],
      icon: 'M2 12c3-6 5-6 8 0s5 6 8 0M6 12c3 6 5 6 8 0s5-6 8 0'
    }
  ],

  /*
   * RAN 資料來源：不同廠商 / 開源軟體 / 模擬器，可同時選多個。kind: 'real' 實網 | 'sim' 模擬器。
   * 名稱與數量為暫定，請依實際環境修改（或改由後端 API 提供）。
   */
  sources: [
    // open：這個 RAN 開放給平台收資料的節點（smo → O1、ric → E2、cu → CU）
    // 每個 RAN 有自己的 SMO / RIC 與上面跑的 app；smo: null 表示該 RAN 沒有 SMO（只有 Near-RT RIC）
    { id: 'osc', open: ['smo', 'ric'],    name: 'O-RAN SC RIC',   kind: 'real', cells: 3, smo: 'OSC SMO',    ric: 'OSC RIC',    apps: ['ts', 'es', 'mlb', 'im'] },
    { id: 'oai', open: ['ric', 'cu'],    name: 'OAI · FlexRIC',  kind: 'real', cells: 2, smo: null,         ric: 'FlexRIC',    apps: ['mlb', 'im'] },
    { id: 'srsran', open: ['ric'], name: 'srsRAN Project', kind: 'real', cells: 1, smo: null,         ric: 'srsRAN RIC', apps: ['im'] },
    { id: 'vendor', open: ['smo', 'ric', 'cu'], name: 'Vendor gNB',     kind: 'real', cells: 3, smo: 'Vendor SMO', ric: 'Vendor RIC', apps: ['ts', 'es', 'mlb'] },
    { id: 'ns3', open: ['smo', 'ric'],    name: 'ns-O-RAN',       kind: 'sim',  cells: 3, smo: 'Sim SMO',    ric: 'ns-O-RAN RIC', apps: ['ts', 'mlb', 'im'] }
  ],


  live: {
    wsUrl: '',                     // 例如 'ws://smo.local:8080/aiml/stream'，有填就用 WebSocket
    restBase: '',                  // 例如 'http://smo.local:8080'，沒有 wsUrl 時輪詢
    pollMs: 1000,
    endpoints: {
      state: '/api/v1/aiml/state',          // GET ?sources=a,b&useCase= → 狀態快照
      threshold: '/api/v1/aiml/threshold',  // POST { metric, threshold }
      trigger: '/api/v1/aiml/pipeline/run', // POST { kind }
      metrics: '/api/v1/aiml/metrics',      // POST { add: def } | { remove: id }
      dataset: '/api/v1/aiml/datasets',     // GET /{ver} → 資料集預覽（欄位、分佈、樣本）
      deid: '/api/v1/aiml/deid',            // POST { field, method }
      useCases: '/api/v1/aiml/usecases'     // POST { add } | { update } | { archive: id, archived, keepDeployed } | { remove: id }
    },
    mapState: function (raw) { return raw; }
  }
};
