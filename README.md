# XAUUSD New York session bias

`index.html` is a self-contained page: live gold chart (PAXG on Binance, calibrated to XAU spot), a direction call for the New York 7:00–10:00 AM session, a logistic model trained in the browser with walk-forward accuracy, and optional Alpha Vantage news sentiment (key stays in your browser).

`.github/workflows/daily.yml` runs `scripts/daily.cjs` every weekday. It runs the page's own engine headless, saves the 7:00 AM call to `log/calls.json`, and scores it after 10:00 AM. The page reads that log and shows the forward-test hit rate.

The ICT read is a second, separate call made only from rules in the ICT 2024 Mentorship (NDOG/NWOG gaps, London Judas sweep, overnight range quarter, liquidity pools, Friday retrace, 7 AM fade), with fixed weights and no training. The page backtests it on the same history, shows each rule's own hit rate and ICT's stand-aside days, and the daily job logs and scores it next to the model. The ICT model is a logistic regression trained in the browser on 17 ICT inputs, tested walk-forward against the ICT rules and the main model on the same days.

Indicator and statistics readings only. Not financial advice.
