# XAUUSD New York session bias

`index.html` is a self-contained page: live gold chart (PAXG on Binance, calibrated to XAU spot), a direction call for the New York 7:00–10:00 AM session, a logistic model trained in the browser with walk-forward accuracy, and optional Alpha Vantage news sentiment (key stays in your browser).

`.github/workflows/daily.yml` runs `scripts/daily.cjs` every weekday. It runs the page's own engine headless, saves the 7:00 AM call to `log/calls.json`, and scores it after 10:00 AM. The page reads that log and shows the forward-test hit rate.

Indicator and statistics readings only. Not financial advice.
