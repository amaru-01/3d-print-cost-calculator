import './style.css';
import ratesData from './rates.json';
import { calculateCost, tariffPerKwh, type CostInput, type TariffRate } from './calc';

const rates = ratesData.rates as TariffRate[];
const sources = ratesData.sources;
const vatRate = ratesData.vatRate;

const $ = <T extends HTMLElement>(sel: string) => document.querySelector<T>(sel)!;
const form = $<HTMLFormElement>('#form');
const select = $<HTMLSelectElement>('#rate-select');
const custom = $<HTMLInputElement>('#custom-rate');
const detail = $('#rate-detail');
const errorEl = $('#error');
const tbody = $('#result tbody');
const priceEl = $('#price');
const marginEl = $('#margin');
const bar = $('#bar');

const kes = (n: number) =>
  'KES ' + n.toLocaleString('en-KE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// Source links next to the rates
$('#rate-links').replaceChildren(
  ...sources.flatMap((s, i) => {
    const a = document.createElement('a');
    a.href = s.url;
    a.textContent = s.label;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    return i ? [document.createTextNode(' · '), a] : [a];
  }),
);

for (const r of rates) select.add(new Option(`${r.label} (${r.effectiveDate})`, r.id));

const selectedRate = () => rates.find((r) => r.id === select.value)!;

function num(name: string): number | undefined {
  const v = (form.elements.namedItem(name) as HTMLInputElement).value.trim();
  return v === '' ? undefined : Number(v);
}

function render(): void {
  const rate = selectedRate();
  const t = tariffPerKwh(rate.components, vatRate);
  detail.className = rate.verified ? 'hint' : 'hint warn';
  detail.textContent =
    `${kes(t.total)}/kWh incl. ${Math.round(vatRate * 100)}% VAT (effective ${rate.effectiveDate}).` +
    (rate.verified ? '' : ' Unverified starting figures: confirm with the links below.') +
    (rate.notes ? ` ${rate.notes}` : '');

  const customVal = custom.value.trim();
  const powerCostPerKwh = customVal === '' ? t.total : Number(customVal);

  const input: CostInput = {
    filamentPricePerKg: num('filamentPricePerKg') ?? NaN,
    gramsUsed: num('gramsUsed') ?? NaN,
    printHours: num('printHours') ?? NaN,
    printerWatts: num('printerWatts') ?? NaN,
    powerCostPerKwh,
    machineWearPerHour: num('machineWearPerHour'),
    failureMarginPercent: num('failureMarginPercent'),
    labourMinutes: num('labourMinutes'),
    labourRatePerHour: num('labourRatePerHour'),
    markupPercent: num('markupPercent'),
  };

  try {
    const r = calculateCost(input);
    errorEl.hidden = true;
    priceEl.textContent = kes(r.sellingPrice);
    marginEl.textContent = r.sellingPrice > 0 ? `Profit ${kes(r.markup)} on a cost of ${kes(r.totalCost)}` : '';

    // [label, value, colour var] - parts that make up the total cost
    const parts: [string, number, string][] = [
      ['Filament', r.filament, '--c1'],
      [`Electricity (${r.energyKwh.toFixed(3)} kWh)`, r.electricity, '--c2'],
      ['Machine wear', r.machineWear, '--c3'],
      ['Failure margin', r.failureMargin, '--c4'],
      ['Labour', r.labour, '--c5'],
    ];
    const pct = (v: number) => (r.totalCost > 0 ? Math.round((v / r.totalCost) * 100) : 0);

    bar.replaceChildren(
      ...parts.filter(([, v]) => v > 0).map(([, v, c]) => {
        const seg = document.createElement('span');
        seg.style.flexGrow = String(v);
        seg.style.background = `var(${c})`;
        return seg;
      }),
    );

    const row = (label: string, value: number, colour?: string, share?: number, cls?: string) => {
      const tr = document.createElement('tr');
      if (cls) tr.className = cls;
      const a = document.createElement('td');
      if (colour) {
        const dot = document.createElement('span');
        dot.className = 'dot';
        dot.style.background = `var(${colour})`;
        dot.setAttribute('aria-hidden', 'true');
        a.append(dot);
      }
      a.append(label);
      const b = document.createElement('td');
      b.textContent = kes(value);
      if (share !== undefined) {
        const s = document.createElement('span');
        s.className = 'pct';
        s.textContent = `${share}%`;
        b.append(s);
      }
      tr.append(a, b);
      return tr;
    };

    tbody.replaceChildren(
      ...parts.map(([l, v, c]) => row(l, v, c, pct(v))),
      row('Total cost', r.totalCost, undefined, undefined, 'sum'),
      row('Markup', r.markup),
      row('Selling price', r.sellingPrice, undefined, undefined, 'sum'),
    );
  } catch {
    errorEl.hidden = false;
    errorEl.textContent = 'Enter valid, non-negative numbers in every required field.';
    priceEl.textContent = '-';
    marginEl.textContent = '';
    bar.replaceChildren();
    tbody.replaceChildren();
  }
}

form.addEventListener('input', render);
select.addEventListener('change', render);
custom.addEventListener('input', render);
render();
