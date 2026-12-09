// Free news sentiment for gold: pulls public RSS headlines (no key), scores them with a gold-specific phrase list.
const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, '..', 'log', 'news.json');
const FEEDS = [
  ['Google News: gold', 'https://news.google.com/rss/search?q=gold+price+OR+XAUUSD+when:1d&hl=en-US&gl=US&ceid=US:en'],
  ['Google News: Fed and dollar', 'https://news.google.com/rss/search?q=%22federal+reserve%22+OR+%22US+dollar%22+OR+treasury+yields+when:1d&hl=en-US&gl=US&ceid=US:en'],
  ['FXStreet', 'https://www.fxstreet.com/rss/news'],
  ['Investing.com commodities', 'https://www.investing.com/rss/news_11.xml'],
];
// [pattern, effect on gold]
const RULES = [
  [/\bgold\b[^.]{0,40}\b(rise|rises|rising|rall(y|ies)|gain|gains|jump|jumps|climb|climbs|surge|surges|soar|soars|advance|advances|rebound|rebounds|higher|up)\b/i, 1],
  [/\b(record high|all-time high|fresh high)\b/i, 1],
  [/\bgold\b[^.]{0,40}\b(fall|falls|falling|drop|drops|slip|slips|slide|slides|retreat|retreats|tumble|tumbles|decline|declines|lower|down|loses|sink|sinks|plunge|plunges)\b/i, -1],
  [/\bsafe[- ]haven\b/i, 0.5],
  [/\b(rate cuts?|cut rates|dovish|easing)\b/i, 0.7],
  [/\b(rate hikes?|raise rates|hawkish|tightening)\b/i, -0.7],
  [/\b(dollar|greenback|dxy)\b[^.]{0,30}\b(fall|falls|slip|slips|weaken|weakens|drop|drops|slide|slides|lower|sinks)\b/i, 0.7],
  [/\b(dollar|greenback|dxy)\b[^.]{0,30}\b(rise|rises|gain|gains|strengthen|strengthens|jump|jumps|firm|firms|higher|climbs)\b/i, -0.7],
  [/\byields?\b[^.]{0,30}\b(fall|falls|drop|drops|slip|slips|ease|eases|lower)\b/i, 0.5],
  [/\byields?\b[^.]{0,30}\b(rise|rises|climb|climbs|jump|jumps|higher|surge)\b/i, -0.5],
  [/\b(war|conflict|tensions?|attack|sanctions)\b/i, 0.3],
  [/\bcentral banks?\b[^.]{0,30}\b(buy|buying|purchases)\b/i, 0.5],
  [/\bprofit[- ]taking\b/i, -0.4],
];
const dec = s => s.replace(/<!\[CDATA\[|\]\]>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/<[^>]+>/g, '').trim();
function score(t) { let s = 0; for (const [re, w] of RULES) if (re.test(t)) s += w; return Math.max(-1, Math.min(1, s)); }
(async () => {
  const now = Date.now(), items = [], status = [];
  for (const [name, url] of FEEDS) {
    try {
      const r = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 (rss reader)' } });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const x = await r.text(); let n = 0;
      for (const m of x.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
        const g = tag => { const q = m[1].match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`)); return q ? dec(q[1]) : ''; };
        let title = g('title'), src = g('source') || name, t = Date.parse(g('pubDate')) || now;
        if (src && title.endsWith(' - ' + src)) title = title.slice(0, -(src.length + 3));
        if (!title || now - t > 26 * 3600e3) continue;
        items.push({ t: title, src, time: new Date(t).toISOString(), s: score(title) }); n++;
      }
      status.push(`${name}: ${n}`);
    } catch (e) { status.push(`${name}: failed (${e.message})`); }
  }
  const seen = new Set(), uniq = items.filter(i => { const k = i.t.toLowerCase().slice(0, 80); if (seen.has(k)) return false; seen.add(k); return true; })
    .sort((a, b) => b.time.localeCompare(a.time));
  const scored = uniq.filter(i => i.s !== 0), bull = scored.filter(i => i.s > 0).length, bear = scored.filter(i => i.s < 0).length;
  const sc = scored.length ? scored.reduce((a, i) => a + i.s, 0) / scored.length : 0;
  const out = { updatedAt: new Date(now).toISOString(), score: +sc.toFixed(3), n: uniq.length, scored: scored.length, bull, bear, feeds: status,
    heads: scored.slice(0, 8).concat(uniq.filter(i => i.s === 0).slice(0, 2)).slice(0, 10) };
  if (!uniq.length) { console.error('No headlines from any feed:', status.join('; ')); process.exit(1); }
  fs.writeFileSync(OUT, JSON.stringify(out, null, 1) + '\n');
  console.log(`News score ${out.score} (${bull} bullish, ${bear} bearish of ${uniq.length}) | ${status.join(' | ')}`);
})();
