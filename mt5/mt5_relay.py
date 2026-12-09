"""
MT5 -> browser tick relay (read-only).

Reads live XAUUSD ticks from your running MetaTrader 5 terminal and streams them
over a local WebSocket so the gold page can draw every tick.
It never places, modifies or closes orders: it only calls initialize,
symbol_select, symbol_info_tick and copy_rates_from_pos.

Run:  pip install MetaTrader5 websockets
      python mt5_relay.py            (add --symbol XAUUSDm if your broker uses a suffix)
Then open the page, go to the "MT5 / tick feed" tab, pick "MT5 (my PC)".
"""
import argparse, asyncio, json, time

import MetaTrader5 as mt5
import websockets

ap = argparse.ArgumentParser()
ap.add_argument("--symbol", default="", help="broker symbol, e.g. XAUUSD, XAUUSDm, GOLD (auto-detected if empty)")
ap.add_argument("--host", default="127.0.0.1", help="use 0.0.0.0 to allow other devices on your Wi-Fi")
ap.add_argument("--port", type=int, default=8765)
ap.add_argument("--interval", type=float, default=0.05, help="poll interval in seconds (default 50 ms)")
args = ap.parse_args()

if not mt5.initialize():
    raise SystemExit(f"Could not connect to MetaTrader 5 (is the terminal open and logged in?): {mt5.last_error()}")

def find_symbol(want):
    if want:
        return want
    for name in ("XAUUSD", "XAUUSDm", "XAUUSD.", "XAUUSD+", "GOLD", "XAUUSD.r", "XAUUSDc"):
        if mt5.symbol_info(name) is not None:
            return name
    found = mt5.symbols_get("*XAU*USD*") or mt5.symbols_get("*GOLD*") or ()
    if found:
        return found[0].name
    raise SystemExit("No gold symbol found. Pass it with --symbol NAME (as shown in Market Watch).")

SYMBOL = find_symbol(args.symbol)
if not mt5.symbol_select(SYMBOL, True):
    raise SystemExit(f"Could not add {SYMBOL} to Market Watch: {mt5.last_error()}")
print(f"Streaming {SYMBOL} from MetaTrader 5 on ws://{args.host}:{args.port}  (Ctrl+C to stop)")

clients = set()

def history():
    out = {}
    for name, tf in (("1m", mt5.TIMEFRAME_M1), ("5m", mt5.TIMEFRAME_M5)):
        rates = mt5.copy_rates_from_pos(SYMBOL, tf, 0, 500)
        out[name] = [] if rates is None else [
            {"t": int(r["time"]) * 1000, "o": float(r["open"]), "h": float(r["high"]), "l": float(r["low"]), "c": float(r["close"])}
            for r in rates]
    return out

async def handler(ws):
    clients.add(ws)
    try:
        # Broker server time can differ from UTC; send the offset so candles line up.
        await ws.send(json.dumps({"type": "hello", "symbol": SYMBOL, "hist": history(), "serverNow": int(time.time() * 1000)}))
        async for _ in ws:
            pass
    finally:
        clients.discard(ws)

async def pump():
    last = None
    while True:
        t = mt5.symbol_info_tick(SYMBOL)
        if t is not None and (t.time_msc, t.bid, t.ask) != last:
            last = (t.time_msc, t.bid, t.ask)
            msg = json.dumps({"type": "tick", "t": int(t.time_msc), "bid": t.bid, "ask": t.ask})
            for c in list(clients):
                try:
                    await c.send(msg)
                except Exception:
                    clients.discard(c)
        await asyncio.sleep(args.interval)

async def main():
    async with websockets.serve(handler, args.host, args.port):
        await pump()

try:
    asyncio.run(main())
finally:
    mt5.shutdown()
