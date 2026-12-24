/** Pure maths for the 3D print cost calculator. No DOM access. All money in KES. */

export interface RateComponents {
  baseRate: number;
  fuelEnergyCost: number;
  forex: number;
  inflation: number;
  warma: number;
  erc: number;
  rep: number;
}

export interface TariffRate {
  id: string;
  label: string;
  effectiveDate: string;
  verified: boolean;
  components: RateComponents;
  notes?: string;
  /** Where each component came from; url/date are null when no figure was found. */
  figureSources?: Record<keyof RateComponents, { source: string; url: string | null; date: string | null; officialNotice: boolean }>;
}

export interface CostInput {
  filamentPricePerKg: number;
  gramsUsed: number;
  printHours: number;
  printerWatts: number;
  powerCostPerKwh: number;
  /** Optional extras (default 0) */
  machineWearPerHour?: number;
  /** Percent added to material + power + wear to cover failed prints */
  failureMarginPercent?: number;
  labourMinutes?: number;
  labourRatePerHour?: number;
  /** Percent added on top of total cost */
  markupPercent?: number;
}

export interface CostBreakdown {
  filament: number;
  electricity: number;
  machineWear: number;
  failureMargin: number;
  labour: number;
  totalCost: number;
  markup: number;
  sellingPrice: number;
  energyKwh: number;
}

/** Per-kWh price from a tariff entry: sum of components, then VAT. */
export function tariffPerKwh(
  components: RateComponents,
  vatRate = 0.16,
): { subtotal: number; vat: number; total: number } {
  const subtotal = Object.values(components).reduce((a, b) => a + b, 0);
  const vat = subtotal * vatRate;
  return { subtotal, vat, total: subtotal + vat };
}

function check(name: string, v: number | undefined): number {
  const n = v ?? 0;
  if (!Number.isFinite(n) || n < 0) {
    throw new RangeError(`${name} must be a non-negative number`);
  }
  return n;
}

export function calculateCost(input: CostInput): CostBreakdown {
  const pricePerKg = check('filamentPricePerKg', input.filamentPricePerKg);
  const grams = check('gramsUsed', input.gramsUsed);
  const hours = check('printHours', input.printHours);
  const watts = check('printerWatts', input.printerWatts);
  const kwhRate = check('powerCostPerKwh', input.powerCostPerKwh);
  const wearPerHour = check('machineWearPerHour', input.machineWearPerHour);
  const failurePct = check('failureMarginPercent', input.failureMarginPercent);
  const labourMin = check('labourMinutes', input.labourMinutes);
  const labourRate = check('labourRatePerHour', input.labourRatePerHour);
  const markupPct = check('markupPercent', input.markupPercent);

  const filament = (pricePerKg / 1000) * grams;
  const energyKwh = (watts / 1000) * hours;
  const electricity = energyKwh * kwhRate;
  const machineWear = wearPerHour * hours;
  const failureMargin = (filament + electricity + machineWear) * (failurePct / 100);
  const labour = (labourMin / 60) * labourRate;
  const totalCost = filament + electricity + machineWear + failureMargin + labour;
  const markup = totalCost * (markupPct / 100);

  return {
    filament,
    electricity,
    machineWear,
    failureMargin,
    labour,
    totalCost,
    markup,
    sellingPrice: totalCost + markup,
    energyKwh,
  };
}
