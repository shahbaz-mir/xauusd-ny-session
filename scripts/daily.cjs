// Runs the page's own engine headless: logs the 7:00 AM New York call and scores it after 10:00 AM.
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const m = html.match(/<script>\n\{\n[\s\S]*?\n\}\n<\/script>/);
if (!m) { console.error('engine script not found'); process.exit(1); }
const code = m[0].replace(/^<script>/, '').replace(/<\/script>$/, '');
const els = {};
const stub = () => ({ textContent: '', innerHTML: '', className: '', style: {}, children: [], value: '', dataset: {}, hidden: false,
  addEventListener() {}, setAttribute() {}, appendChild() {}, querySelector() { return stub(); }, querySelectorAll() { return []; } });
const el = id => els[id] || (els[id] = Object.assign(stub(), { id }));
global.document = { getElementById: el, createElement: stub, addEventListener() {}, querySelectorAll: () => [] };
global.window = global;
global.innerHeight = 800;
global.requestAnimationFrame = () => 0;
global.matchMedia = () => ({ matches: false });
global.localStorage = { _: {}, getItem(k) { return this._[k] ?? null; }, setItem(k, v) { this._[k] = String(v); }, removeItem(k) { delete this._[k]; } };
global.setInterval = () => 0;
global.GNB_HEADLESS = true;
eval(code);

const LOG = path.join(root, 'log', 'calls.json');
const ymd = k => new Date(k).toISOString().slice(0, 10);
(async () => {
  const G = window.GNB;
  const ok = await G.ready;
  if (!ok) { console.error('Data load failed:', G.error); process.exit(1); }
  const liqOk = await Promise.race([G.liqReady, new Promise(r => setTimeout(() => r(false), 180000))]);
  const now = Date.now(), k = G.keyOf(now), day = G.wd(k);
  const log = JSON.parse(fs.readFileSync(LOG, 'utf8'));
  const R = G.report(), model = G.model();
  const lines = [];
  lines.push(`Run ${new Date(now).toISOString()} | 1h bars: ${G.S.g.bars.length} | last PAXG close ${G.S.g.bars.at(-1).c}`);
  const IR = G.ictReport();
  if (IR) lines.push(`ICT backtest: ${IR.calls} calls in ${IR.days} days, ${Math.round(IR.acc * 100)}% right (clean days ${Math.round(IR.cacc * 100)}% of ${IR.clean})`);
  const IMR = G.ictModelReport();
  if (IMR && IMR.n) lines.push(`ICT model walk-forward: ${IMR.n} days, ${Math.round(IMR.acc * 100)}% (confident ${Math.round(IMR.cacc * 100)}% of ${IMR.conf}), main model on same days ${Math.round(IMR.macc * 100)}%`);
  const LR = G.liqReport();
  if (LR && LR.n) lines.push(`Liquidity model walk-forward: ${LR.n} days, ${Math.round(LR.acc * 100)}%; same ${LR.same} days: liquidity ${Math.round(LR.sl * 100)}%, ICT model ${Math.round(LR.si * 100)}%, main ${Math.round(LR.sm * 100)}%`);
  if (R) lines.push(`Walk-forward: ${R.all} days, model ${Math.round(R.acc * 100)}%, confident ${Math.round(R.cacc * 100)}% of ${R.conf}, indicators ${Math.round(R.racc * 100)}% of ${R.rc}, common-side baseline ${Math.round(R.base * 100)}%`);
  if (day > 0 && day < 6 && model) {
    const t7 = G.at(k, 7), t10 = G.at(k, 10), date = ymd(k);
    let e = log.find(x => x.date === date);
    if (!e && now >= t7) {
      const F = G.feats(k, t7);
      if (F) {
        const p = G.pred(model, F.f).p;
        e = { date, p: +p.toFixed(4), call: G.verdictOf(p)[0], rule: Math.round(G.ruleScore(F.f)), price7: +F.c.toFixed(2), loggedAt: new Date(now).toISOString(), late: now > t7 + 40 * 60e3 };
        const I = G.ictAt(k, t7);
        if (I) { e.ict = I.call; e.ictScore = +I.sc.toFixed(2); if (I.flags.length) e.ictFlags = I.flags; }
        const LQ = liqOk && G.liqModel() ? G.liqAt(k, t7) : null;
        if (LQ) { const lp = G.pred(G.liqModel(), LQ.x).p; e.liqP = +lp.toFixed(4); e.liqModel = G.verdictOf(lp)[0]; }
        const IM = G.ictModel();
        if (I && IM) { const ip = G.pred(IM, I.x).p; e.ictP = +ip.toFixed(4); e.ictModel = G.verdictOf(ip)[0]; }
        try { const nw = JSON.parse(fs.readFileSync(path.join(root, 'log', 'news.json'), 'utf8')); e.news = nw.score; } catch (_) {}
        log.push(e);
        lines.push(`Logged ${date}: ${e.call} (${Math.round(p * 100)}%), indicators ${e.rule}${e.late ? ' [late]' : ''}`);
      } else lines.push('Not enough data for features');
    }
    if (e && e.mv == null && now >= t10 + 5 * 60e3) {
      const mv = G.outcome(k);
      if (mv != null) {
        e.mv = +mv.toFixed(2);
        const flat = G.verdictOf(e.p)[1] === 'flat';
        e.result = flat ? 'no call' : (Math.sign(mv) === Math.sign(e.p - 0.5) ? 'right' : 'wrong');
        if (e.liqP != null) e.liqModelResult = G.verdictOf(e.liqP)[1] === 'flat' ? 'no call' : (Math.sign(mv) === Math.sign(e.liqP - 0.5) ? 'right' : 'wrong');
        if (e.ictP != null) e.ictModelResult = G.verdictOf(e.ictP)[1] === 'flat' ? 'no call' : (Math.sign(mv) === Math.sign(e.ictP - 0.5) ? 'right' : 'wrong');
        if (e.ict) e.ictResult = e.ictScore >= 1.5 || e.ictScore <= -1.5 ? (Math.sign(mv) === Math.sign(e.ictScore) ? 'right' : 'wrong') : 'no call';
        lines.push(`Scored ${date}: move ${e.mv}, ${e.result}`);
      }
    }
    if (e && e.mv == null && now < t7) lines.push('Before 7:00 AM New York, nothing to log yet');
  } else lines.push('Weekend, nothing to log');
  log.sort((a, b) => a.date.localeCompare(b.date));
  fs.writeFileSync(LOG, JSON.stringify(log, null, 1) + '\n');
  const scored = log.filter(x => x.result === 'right' || x.result === 'wrong');
  const hits = scored.filter(x => x.result === 'right').length;
  lines.push(`Forward test so far: ${hits}/${scored.length} right` + (scored.length ? ` (${Math.round(hits / scored.length * 100)}%)` : ''));
  const out = lines.join('\n');
  console.log(out);
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, '```\n' + out + '\n```\n');
  process.exit(0);
})();
