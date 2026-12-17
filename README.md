# Options Playground

An interactive, browser-based playground for learning how options work — built as a single self-contained HTML page you can open in any browser. Drag sliders, watch payoff curves update in real time, simulate time passing, and run Monte Carlo paths. No brokerage account, no install, no backend.

**Two modes inside one app:**

- **Basic** (beginner) — 4 lessons, preset buttons (📈 Long Call / 📉 Long Put / ✍️ Short Call / 🛡️ Cash-Secured Put), payoff diagrams, day-by-day simulator with early-sell feature.
- **Pro** (advanced) — 6 lessons including Greeks, full Greeks dashboard (Δ/Γ/Θ/ν/ρ), surface heatmaps across spot × time-to-expiration, 60-path Monte Carlo with payoff distribution, 10-preset strategy builder (iron condor, butterfly, straddle, strangle, spreads), glossary.

## Try it

**Option A — open locally.** Clone or download this repo, then double-click `index.html`:

```bash
git clone https://github.com/YOUR_USERNAME/options-playground.git
cd options-playground
# open index.html in your browser
```

**Option B — use the live site.** Hosted on Netlify at `https://options-playground.netlify.app` (replace with your actual URL once deployed).

## Features

### Pricing engine
- Black-Scholes for European calls and puts
- Full Greeks: delta, gamma, theta, vega, rho
- Put-call parity verified to 15 decimals
- Edge-case safe: handles `t=0`, `σ=0`, `S=0`, deep ITM/OTM without NaN

### Basic mode
- **4 lessons** — What is an option / Anatomy / Payoff diagrams / Time & volatility
- **Preset buttons** for the four basic positions (long/short call/put)
- **Sliders** for strike, spot, volatility, days to expiration
- **Live payoff diagram** showing both "today" and "at expiration" curves — **drag the yellow dot to scrub the stock price and see P&L at any ending spot**
- **Day-by-day simulator** — runs GBM forward, watches theta decay the option

### Pro mode
- **6 lessons** including a Greeks deep-dive and strategies overview
- **Full Greeks dashboard** with all five Greeks + intrinsic/time value split
- **Market events** in the Playground and Strategy Builder — fire an event (bullish, bearish, vol spike, IV crush, gap up/down, earnings, Fed shock, mean revert, sideways) to animate a ~20-day market path against your position. Watch spot, IV, option price, Greeks, and P&L tick forward live. Close the position mid-path to see selling vs holding.
- **IV Crush tab** — visualize the earnings trap: before/after curves overlaid, detects when you called direction right but still lost money to IV crush
- **Surface heatmaps** — price, delta, gamma, theta, vega each plotted as spot × days-to-expiration
- **Monte Carlo simulator** — runs N paths (up to 200) simultaneously, shows the distribution of payoffs, probability of profit, and a histogram
- **Strategy builder** — 10 presets (long call/put, covered call, cash-secured put, bull call spread, bear put spread, iron condor, straddle, strangle, butterfly) plus manual leg composition, with drag-spot handle on the payoff and market-event animation
- **Glossary** with 34 terms and live filtering

### Verification
The app has been stress-tested across:
- 12 playground slider configurations (deep ITM/OTM, low/max vol, 1-day to 1-year, zero/high rates, long/short positions)
- Full simulator runs to expiration with reset
- Monte Carlo with N=200 paths, extreme vol (100%), long-dated (180 days)
- All 10 strategy presets verified for correct cost/max-loss/max-gain/breakeven
- Surface heatmaps for all 5 metrics
- 11 quizzes across all lessons (correct + wrong answer handling)
- Edge cases: `t=0`, `σ=0`, `S=0`, `K=0`, negative inputs, empty strategy

## Project structure

```
options-playground/
├── index.html      # the entire app — UI, lessons, charts, simulator
├── engine.js       # shared Black-Scholes + SVG chart helpers (loaded by index.html)
├── README.md       # this file
├── LICENSE         # MIT
├── CONTRIBUTING.md # how to contribute
└── .gitignore
```

The app is two files: `index.html` (UI + content) and `engine.js` (pricing math + chart helpers). They must sit in the same folder because `index.html` loads `engine.js` via a `<script src="engine.js">` tag. A fallback implementation is inlined inside `index.html` so the app still works if `engine.js` fails to load.

## Deploy to Netlify

This is a static site — no build step.

**Via Netlify dashboard:**
1. Fork this repo to your GitHub.
2. Go to [app.netlify.com](https://app.netlify.com) → "Add new site" → "Import an existing project".
3. Pick your fork. Build command: **leave empty**. Publish directory: **`.`** (the root).
4. Deploy. You'll get a `https://YOUR-SITE.netlify.app` URL in ~30 seconds.

**Via Netlify CLI:**
```bash
npm install -g netlify-cli
cd options-playground
netlify deploy --prod --dir=.
```

**Via drag-and-drop:** If you just want to share without using GitHub, open [app.netlify.com/drop](https://app.netlify.com/drop) and drag the folder onto the page. You'll get a live URL instantly.

## How it works

### Black-Scholes
Standard Black-Scholes-Merton for European options on a non-dividend stock:

```
d1 = (ln(S/K) + (r + σ²/2)·T) / (σ·√T)
d2 = d1 − σ·√T

call = S·N(d1) − K·e^(−rT)·N(d2)
put  = K·e^(−rT)·N(−d2) − S·N(−d1)
```

Where `N()` is the cumulative normal distribution, computed via the Abramowitz & Stegun 26.2.17 approximation (good to ~1e-7).

Greeks derived from the standard formulas. Theta is per-day (annualized ÷ 365). Vega is per 1% change in volatility (annualized ÷ 100). Rho is per 1% change in rate.

### Monte Carlo
Geometric Brownian Motion for the spot path:

```
S(t+dt) = S(t) · exp((μ − σ²/2)·dt + σ·√dt·Z)
```

Where `Z ~ N(0,1)` is a standard Gaussian sampled via the Box-Muller transform. Each path is independent. The payoff at expiration is `max(S_T − K, 0)` for a call (or `max(K − S_T, 0)` for a put), and P&L is payoff minus premium paid.

## Contributing

PRs welcome — see [CONTRIBUTING.md](CONTRIBUTING.md). Especially useful contributions:
- New lessons (e.g. "Pinning", "Volatility crush in practice", "Delta hedging")
- New strategy presets (calendar spreads, diagonal spreads, ratio spreads)
- Translations (the lesson content is plain HTML, easy to localize)
- Bug reports — open an issue with the slider values that produced the unexpected result

## License

MIT — see [LICENSE](LICENSE). You can use, modify, distribute, and even sell this commercially. Attribution appreciated but not required.

## Disclaimer

This is an **educational tool**, not financial advice. The Black-Scholes model makes simplifying assumptions (log-normal returns, constant volatility, no dividends, European exercise) that don't hold in real markets. Options involve risk and can result in the loss of your entire investment. Don't trade with real money based on what you learn here without further study and ideally professional guidance.
