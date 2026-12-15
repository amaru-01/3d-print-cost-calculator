# 3D Print Cost Calculator (KES)

A free, open-source calculator for pricing 3D prints in Kenyan shillings. It runs entirely in the browser, and nothing is sent anywhere.

## What it does

**Required inputs:** filament price per kg, grams used, print hours, printer wattage, power cost per kWh.

**Optional inputs:** machine wear per hour, failure margin (%), labour time (minutes) and rate (per hour), markup (%).

**Output:** a line-by-line breakdown (filament, electricity, wear, failure margin, labour, total cost, markup) and a selling price.

### Formulas

```
filament     = price_per_kg / 1000 * grams
energy_kWh   = watts / 1000 * hours
electricity  = energy_kWh * KES_per_kWh
wear         = wear_per_hour * hours
failure      = (filament + electricity + wear) * failure% / 100
labour       = minutes / 60 * rate_per_hour
total cost   = filament + electricity + wear + failure + labour
selling      = total cost * (1 + markup% / 100)
```

## Electricity rates

`src/rates.json` holds dated tariff entries modelled on the EPRA-approved KPLC schedule: base rate plus fuel energy cost, forex, inflation, WARMA, ERC and REP levies, with 16% VAT applied to the sum. You can also type your own KES per kWh, which overrides the tariff.

> **The seeded rates are unverified starting figures** compiled from press reports, and some sources conflict. ERC and REP amounts were not found and are set to 0. Check them before relying on them.

Check current figures here:

- EPRA: <https://www.epra.go.ke/>
- Stima Tracker: <https://stimatracker.com>

This project links to Stima Tracker for reference only. It does not scrape or copy its data. Please update `rates.json` by hand from official sources and set `"verified": true` once checked.

## Development

```
npm install
npm run dev        # local dev server
npm test           # Vitest unit tests for src/calc.ts
npm run build      # typecheck and build to dist/
```

The maths lives in `src/calc.ts` with no DOM code, so it is easy to test and reuse.

## Deploying

`.github/workflows/ci.yml` runs the tests and build on every push and pull request. Pushes to `main` also deploy to GitHub Pages (enable Pages with the "GitHub Actions" source in the repo settings).

## Licence

[MIT](LICENSE)
