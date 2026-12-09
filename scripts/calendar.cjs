// Free weekly economic calendar (Forex Factory public JSON). Keeps USD/EUR/CNY high and medium impact events.
const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, '..', 'log', 'calendar.json');
(async () => {
  const r = await fetch('https://nfs.faireconomy.media/ff_calendar_thisweek.json', { headers: { 'user-agent': 'Mozilla/5.0 (calendar reader)' } });
  if (!r.ok) { console.error('Calendar HTTP ' + r.status); process.exit(r.status === 429 ? 0 : 1); }
  const all = await r.json();
  const events = all.filter(e => ['High', 'Medium'].includes(e.impact) && ['USD', 'EUR', 'CNY'].includes(e.country))
    .map(({ title, country, date, impact, forecast, previous }) => ({ title, country, date, impact, forecast, previous }));
  fs.writeFileSync(OUT, JSON.stringify({ updatedAt: new Date().toISOString(), events }, null, 1) + '\n');
  console.log(`Calendar: ${events.length} events (${events.filter(e => e.country === 'USD' && e.impact === 'High').length} US high impact)`);
})();
