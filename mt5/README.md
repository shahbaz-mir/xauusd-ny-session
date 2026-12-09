# MT5 live ticks for the gold page

Streams your MetaTrader 5 broker's XAUUSD ticks (every price change, checked every 50 ms) into the page's **MT5 / tick feed** tab. Read-only: it cannot trade.

## Windows PC (same computer as MT5)
1. Install Python 3.10+ from python.org (tick "Add to PATH").
2. Open MetaTrader 5 and log in. Make sure gold is in Market Watch.
3. In a terminal, in this folder:
   ```
   pip install MetaTrader5 websockets
   python mt5_relay.py
   ```
   If your broker names gold differently (XAUUSDm, GOLD...), run `python mt5_relay.py --symbol XAUUSDm`.
4. Open the page on that PC, tab **MT5 / tick feed**, Feed **MT5 (my PC)**. Address `ws://127.0.0.1:8765`.

## On your phone
Phones can't reach `ws://` addresses from the https page, so use a free tunnel:
1. Download `cloudflared` for Windows (developers.cloudflare.com, "cloudflared downloads").
2. With the relay running: `cloudflared tunnel --url http://localhost:8765`
3. It prints an address like `https://something.trycloudflare.com`. In the page's MT5 address box enter it as `wss://something.trycloudflare.com`.

It works only while the PC, MT5, the relay (and the tunnel, for phone) are running.
