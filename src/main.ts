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
const table = $('#result');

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
    const rows: [string, number, string?][] = [
      ['Filament', r.filament],
      [`Electricity (${r.energyKwh.toFixed(3)} kWh)`, r.electricity],
      ['Machine wear', r.machineWear],
      ['Failure margin', r.failureMargin],
      ['Labour', r.labour],
      ['Total cost', r.totalCost],
      ['Markup', r.markup],
      ['Selling price', r.sellingPrice, 'total'],
    ];
    table.replaceChildren(
      ...rows.map(([label, value, cls]) => {
        const tr = document.createElement('tr');
        if (cls) tr.className = cls;
        const a = document.createElement('td');
        a.textContent = label;
        const b = document.createElement('td');
        b.textContent = kes(value);
        tr.append(a, b);
        return tr;
      }),
    );
  } catch (e) {
    errorEl.hidden = false;
    errorEl.textContent = 'Enter valid, non-negative numbers in every required field.';
    table.replaceChildren();
  }
}

form.addEventListener('input', render);
select.addEventListener('change', render);
custom.addEventListener('input', render);
render();
