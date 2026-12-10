# XAUUSD New York session bias

`index.html` is a self-contained page: live gold chart (PAXG on Binance, calibrated to XAU spot), a direction call for the New York 7:00–10:00 AM session, a logistic model trained in the browser with walk-forward accuracy, and optional Alpha Vantage news sentiment (key stays in your browser).

`.github/workflows/daily.yml` runs `scripts/daily.cjs` every weekday. It runs the page's own engine headless, saves the 7:00 AM call to `log/calls.json`, and scores it after 10:00 AM. The page reads that log and shows the forward-test hit rate.

The ICT read is a second, separate call made only from rules in the ICT 2024 Mentorship (NDOG/NWOG gaps, London Judas sweep, overnight range quarter, liquidity pools, Friday retrace, 7 AM fade), with fixed weights and no training. The page backtests it on the same history, shows each rule's own hit rate and ICT's stand-aside days, and the daily job logs and scores it next to the model. The ICT model is a logistic regression trained in the browser on 17 ICT inputs, tested walk-forward against the ICT rules and the main model on the same days.

The Liquidity map marks buy-side and sell-side liquidity on 1h, 15m and 5m (previous day/week highs and lows, Asian and London ranges, swing and equal highs/lows, unfilled FVGs, sweeps) plus VWAP, midnight open, volume node and $50 round numbers, drawn on a chart. The liquidity model combines 1h and 15m liquidity features in one logistic model, walk-forward tested against the ICT and main models on the same days, and logged by the daily job.

The Liquidity map also has its own page, `liquidity.html` (it opens `?page=liquidity`, which shows only the Liquidity map). It opens in **Next 1 hour** mode: at any time of day it lists the untaken liquidity levels around price with the chance each is touched in the next 60 minutes, measured on every trading hour of the past year by distance (1h ATR) and session; the strongest pool on each side is drawn as the next-hour draw. The **7–10 AM** button switches back to the session view.

Order flow, COMEX positioning, options and retail: `scripts/flows.cjs` runs hourly (`.github/workflows/flows.yml`) and writes `log/flows.json`. It pulls the CFTC Commitments of Traders report for COMEX gold (weekly, public API), the CBOE delayed GLD option chain (call wall, put wall, max pain, gamma flip, converted to XAU/USD; falls back to Tradier if a `TRADIER_TOKEN` secret is set, because CBOE blocks GitHub's servers), and Myfxbook retail positioning if `MYFXBOOK_EMAIL` / `MYFXBOOK_PASSWORD` secrets are set. Order-flow delta is taker buy minus sell volume from Binance PAXG candles, computed in the page. Options levels join the common liquidity draw; one options snapshot per day is kept so it can be backtested later.

Indicator and statistics readings only. Not financial advice.
