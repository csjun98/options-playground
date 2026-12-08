# Contributing

Thanks for being interested in improving Options Playground. This is a small, self-contained project — the barrier to contribution is low.

## Quick start

```bash
git clone https://github.com/YOUR_USERNAME/options-playground.git
cd options-playground
# open index.html in your browser — no build step, no install
```

If you want a local server (some browsers restrict certain features on `file://`):

```bash
# Python
python -m http.server 8000
# then open http://localhost:8000

# or Node
npx http-server -p 8000
```

## Project layout

- `index.html` — the entire app: UI, lessons, charts, simulator, strategies. ~1,300 lines.
- `engine.js` — Black-Scholes pricing + Greeks + SVG chart helpers. ~200 lines. Pure math, no DOM dependencies except for `drawPayoff` which writes to a specific SVG element by id.

Both files are vanilla JS — no framework, no bundler, no transpile step. What you write is what runs.

## What kind of contributions are useful

### High-value
- **Bug reports** — open an issue with the exact slider values that produced the unexpected result, what you expected, and what you got. Screenshots help.
- **New lessons** — especially intermediate topics: delta hedging, vol crush in practice, pinning risk, the Greeks in combination, assignment risk. The lesson format is a simple JS template literal in the `LESSONS` array.
- **New strategy presets** — calendar spreads, diagonal spreads, ratio spreads, jade lizard, broken-wing butterfly. Add to the `PRESETS` object in `index.html`.
- **Translations** — lesson content is plain HTML inside template literals; replacing the English text with another language is straightforward.

### Medium-value
- **Visual polish** — better color palettes, mobile layout fixes, accessibility improvements (ARIA labels, keyboard nav).
- **Performance** — the surface heatmap renders 600 cells on every slider input; could be throttled or canvas-based.

### Lower-value (but welcome)
- **Typos** — just open a PR.
- **Quiz questions** — more questions per lesson, especially for the Pro mode Greeks lesson.

## How to contribute

1. **Open an issue first** for anything non-trivial (new lesson, new strategy, UX change). Quick discussion before you write code saves everyone time.
2. **Fork and branch** — `git checkout -b add-jade-lizard-preset` or similar.
3. **Make your change.** Test it locally by opening `index.html`.
4. **Verify nothing else broke.** Click through every tab in both Normal and Pro modes. Drag every slider. Run the simulator to expiration. Load each strategy preset.
5. **Open a PR.** Reference the issue if there is one. Describe what changed and why.

## Code style

- Vanilla JS, no semicolons (matches existing style). Run `grep -n ";" index.html` and you'll see almost none.
- 2-space indentation.
- Template literals for HTML generation.
- No external dependencies. If you want to add one (e.g. a charting library), open an issue first — the zero-dependency property is intentional and worth preserving.
- Comments only where the *why* is non-obvious. Don't comment the *what*.

## Testing

There's no test suite. Validation is manual:

- Black-Scholes: the ATM 30-day 30-vol call at $100 strike with 4% rate should price at **$3.59** with delta **0.532**. Put-call parity: `C − P = S − K·e^(−rT)`. For the same ATM option, `C − P` should equal `100 − 100·e^(−0.04·30/365) = 0.3282`.
- Iron condor preset (strikes 85/90/110/115, 30 days, 25% vol): breakevens should be **$90.0** and **$110.5**, max loss **−$4.56**, max gain **+$0.44**.
- Monte Carlo: a long ATM call with zero drift should show ~50% profitable paths if the premium equals the expected payoff.

If your change touches the pricing engine, please verify these benchmarks still hold.

## License

By contributing, you agree that your contributions are licensed under the MIT license.
