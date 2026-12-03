export function dashboardHtml(): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>AgentLedger</title>
<style>
  :root { color-scheme: dark; --bg:#0f1115; --panel:#171a21; --border:#262b36; --text:#e6e9ef; --muted:#8b93a3; --accent:#5b8cff; --ok:#3ddc84; --bad:#ff5c5c; --part:#ffc857; }
  * { box-sizing: border-box; }
  body { margin:0; background:var(--bg); color:var(--text); font:14px/1.5 system-ui, sans-serif; }
  header { padding:20px 28px; border-bottom:1px solid var(--border); display:flex; align-items:baseline; gap:16px; }
  header h1 { font-size:20px; margin:0; letter-spacing:.5px; }
  header .sub { color:var(--muted); font-size:12px; }
  main { padding:20px 28px; max-width:1200px; margin:0 auto; }
  .stats { display:grid; grid-template-columns:repeat(auto-fit,minmax(140px,1fr)); gap:12px; margin-bottom:20px; }
  .stat { background:var(--panel); border:1px solid var(--border); border-radius:10px; padding:12px 14px; }
  .stat .k { color:var(--muted); font-size:11px; text-transform:uppercase; letter-spacing:.6px; }
  .stat .v { font-size:22px; font-weight:700; margin-top:4px; }
  .panel { background:var(--panel); border:1px solid var(--border); border-radius:10px; padding:16px; margin-bottom:20px; }
  .panel h2 { font-size:13px; text-transform:uppercase; letter-spacing:.8px; color:var(--muted); margin:0 0 12px; }
  .filters { display:flex; gap:8px; flex-wrap:wrap; margin-bottom:16px; }
  .filters button { background:var(--panel); color:var(--text); border:1px solid var(--border); border-radius:999px; padding:6px 14px; cursor:pointer; font-size:12px; }
  .filters button.active { background:var(--accent); border-color:var(--accent); color:#fff; }
  table { width:100%; border-collapse:collapse; font-size:12px; }
  th, td { text-align:left; padding:7px 8px; border-bottom:1px solid var(--border); white-space:nowrap; }
  th { color:var(--muted); font-size:10px; text-transform:uppercase; letter-spacing:.6px; }
  tr:hover td { background:#1d212b; }
  .badge { display:inline-block; padding:2px 8px; border-radius:999px; font-size:11px; font-weight:600; }
  .badge.success { background:rgba(61,220,132,.15); color:var(--ok); }
  .badge.failure { background:rgba(255,92,92,.15); color:var(--bad); }
  .badge.partial { background:rgba(255,200,87,.15); color:var(--part); }
  .badge.unknown { background:rgba(139,147,163,.15); color:var(--muted); }
  .chart { display:flex; align-items:flex-end; gap:4px; height:120px; }
  .chart .bar { flex:1; background:var(--accent); border-radius:3px 3px 0 0; min-height:2px; position:relative; }
  .chart .bar:hover { background:#7ba0ff; }
  .chart .bar span { position:absolute; bottom:100%; left:50%; transform:translateX(-50%); font-size:10px; color:var(--muted); padding-bottom:4px; white-space:nowrap; }
  .timeline { position:relative; padding-left:18px; }
  .timeline::before { content:''; position:absolute; left:5px; top:4px; bottom:4px; width:2px; background:var(--border); }
  .tl-item { position:relative; padding:6px 0 6px 12px; }
  .tl-item::before { content:''; position:absolute; left:-17px; top:14px; width:10px; height:10px; border-radius:50%; background:var(--accent); border:2px solid var(--bg); }
  .tl-item.failure::before { background:var(--bad); }
  .tl-item.success::before { background:var(--ok); }
  .tl-item.partial::before { background:var(--part); }
  .tl-item .meta { color:var(--muted); font-size:11px; }
  .empty { color:var(--muted); text-align:center; padding:40px 0; }
  a { color:var(--accent); text-decoration:none; }
  .prompt { max-width:420px; overflow:hidden; text-overflow:ellipsis; }
</style>
</head>
<body>
<header><h1>AgentLedger</h1><span class="sub" id="sub">loading…</span></header>
<main>
  <div class="stats" id="stats"></div>
  <div class="panel"><h2>Cost per run</h2><div class="chart" id="chart"></div></div>
  <div class="panel"><h2>Timeline</h2><div class="timeline" id="timeline"></div></div>
  <div class="panel">
    <h2>Runs</h2>
    <div class="filters" id="filters"></div>
    <div style="overflow-x:auto"><table><thead><tr><th>ID</th><th>Date</th><th>Agent</th><th>Model</th><th>Outcome</th><th>Cost</th><th>Tests</th><th>Tokens</th><th>Prompt</th></tr></thead><tbody id="rows"></tbody></table></div>
  </div>
</main>
<script>
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmtCost = (n) => '$' + Number(n||0).toFixed(4);
const fmtDate = (iso) => { const d = new Date(iso); return isNaN(d) ? iso : d.toISOString().replace('T',' ').slice(0,19) + 'Z'; };
let entries = [];
let filter = 'all';
function filtered() { return filter === 'all' ? entries : entries.filter(e => e.outcome === filter); }
function render() {
  const list = filtered();
  const totalCost = list.reduce((s,e)=>s+Number(e.cost_usd||0),0);
  const totalTokens = list.reduce((s,e)=>s+Number(e.tokens||0),0);
  const passed = list.reduce((s,e)=>s+Number(e.tests?.passed||0),0);
  const failed = list.reduce((s,e)=>s+Number(e.tests?.failed||0),0);
  const ok = list.filter(e=>e.outcome==='success').length;
  document.getElementById('stats').innerHTML = [
    ['Runs', list.length], ['Total cost', fmtCost(totalCost)], ['Tokens', totalTokens.toLocaleString()],
    ['Tests', passed + '/' + (passed+failed)], ['Success', ok + '/' + list.length]
  ].map(([k,v]) => '<div class="stat"><div class="k">'+esc(k)+'</div><div class="v">'+esc(v)+'</div></div>').join('');
  const maxCost = Math.max(0.0001, ...list.map(e=>Number(e.cost_usd||0)));
  document.getElementById('chart').innerHTML = list.length ? list.map(e => {
    const h = Math.max(2, (Number(e.cost_usd||0)/maxCost)*100);
    return '<div class="bar" style="height:'+h+'%" title="'+esc(e.id.slice(0,8))+' '+esc(fmtCost(e.cost_usd))+'"><span>'+esc(fmtCost(e.cost_usd))+'</span></div>';
  }).join('') : '<div class="empty">No runs</div>';
  const tl = [...list].reverse().slice(0, 12);
  document.getElementById('timeline').innerHTML = tl.length ? tl.map(e =>
    '<div class="tl-item '+esc(e.outcome)+'"><div><strong>'+esc(e.agent)+'</strong> — '+esc(e.prompt.slice(0,90))+'</div><div class="meta">'+esc(fmtDate(e.timestamp))+' · '+esc(e.model)+' · '+esc(fmtCost(e.cost_usd))+'</div></div>'
  ).join('') : '<div class="empty">No runs</div>';
  document.getElementById('rows').innerHTML = list.length ? list.slice().reverse().map(e =>
    '<tr><td><a href="#" onclick="return false">'+esc(e.id.slice(0,8))+'</a></td><td>'+esc(fmtDate(e.timestamp))+'</td><td>'+esc(e.agent)+'</td><td>'+esc(e.model)+'</td><td><span class="badge '+esc(e.outcome)+'">'+esc(e.outcome)+'</span></td><td>'+esc(fmtCost(e.cost_usd))+'</td><td>'+esc(e.tests.passed)+'/'+esc(e.tests.passed+e.tests.failed)+'</td><td>'+esc(e.tokens)+'</td><td class="prompt" title="'+esc(e.prompt)+'">'+esc(e.prompt)+'</td></tr>'
  ).join('') : '<tr><td colspan="9" class="empty">No runs match</td></tr>';
  document.getElementById('sub').textContent = list.length + ' run(s) · ledger ' + (entries.length ? 'loaded' : 'empty');
}
function setFilter(f) { filter = f; document.querySelectorAll('#filters button').forEach(b => b.classList.toggle('active', b.dataset.f === f)); render(); }
async function load() {
  try {
    const res = await fetch('/api/entries');
    entries = await res.json();
    const outcomes = ['all','success','failure','partial','unknown'];
    document.getElementById('filters').innerHTML = outcomes.map(o => '<button data-f="'+o+'">'+o+'</button>').join('');
    document.querySelectorAll('#filters button').forEach(b => b.addEventListener('click', () => setFilter(b.dataset.f)));
    setFilter('all');
  } catch (err) {
    document.getElementById('sub').textContent = 'failed to load ledger: ' + err;
  }
}
load();
</script>
</body>
</html>`;
}
