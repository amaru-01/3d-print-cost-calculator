import { describe, expect, it } from 'vitest';
import { calculateCost, tariffPerKwh, type TariffRate } from './calc';

const base = {
  filamentPricePerKg: 2500,
  gramsUsed: 100,
  printHours: 4,
  printerWatts: 120,
  powerCostPerKwh: 25,
};

describe('calculateCost', () => {
  it('computes the required-inputs-only case', () => {
    const r = calculateCost(base);
    expect(r.filament).toBeCloseTo(250);
    expect(r.energyKwh).toBeCloseTo(0.48);
    expect(r.electricity).toBeCloseTo(12);
    expect(r.machineWear).toBe(0);
    expect(r.failureMargin).toBe(0);
    expect(r.labour).toBe(0);
    expect(r.totalCost).toBeCloseTo(262);
    expect(r.sellingPrice).toBeCloseTo(262);
  });

  it('applies wear per hour', () => {
    expect(calculateCost({ ...base, machineWearPerHour: 5 }).machineWear).toBeCloseTo(20);
  });

  it('applies failure margin to material + power + wear only', () => {
    const r = calculateCost({
      ...base,
      machineWearPerHour: 5,
      failureMarginPercent: 10,
      labourMinutes: 60,
      labourRatePerHour: 500,
    });
    expect(r.failureMargin).toBeCloseTo((250 + 12 + 20) * 0.1);
    expect(r.labour).toBeCloseTo(500);
  });

  it('applies markup on total cost including labour and failure margin', () => {
    const r = calculateCost({
      ...base,
      failureMarginPercent: 10,
      labourMinutes: 30,
      labourRatePerHour: 400,
      markupPercent: 50,
    });
    const total = 250 + 12 + 26.2 + 200;
    expect(r.totalCost).toBeCloseTo(total);
    expect(r.markup).toBeCloseTo(total * 0.5);
    expect(r.sellingPrice).toBeCloseTo(total * 1.5);
  });

  it('handles zero values', () => {
    const r = calculateCost({ ...base, gramsUsed: 0, printHours: 0 });
    expect(r.sellingPrice).toBe(0);
  });

  it('rejects negative, NaN and infinite input', () => {
    expect(() => calculateCost({ ...base, gramsUsed: -1 })).toThrow(RangeError);
    expect(() => calculateCost({ ...base, printHours: NaN })).toThrow(RangeError);
    expect(() => calculateCost({ ...base, markupPercent: Infinity })).toThrow(RangeError);
  });
});

describe('tariffPerKwh', () => {
  it('sums components then adds 16% VAT', () => {
    const t = tariffPerKwh({
      baseRate: 10, fuelEnergyCost: 2, forex: 1, inflation: 1, warma: 0, erc: 0, rep: 0,
    });
    expect(t.subtotal).toBe(14);
    expect(t.vat).toBeCloseTo(2.24);
    expect(t.total).toBeCloseTo(16.24);
  });

  it('accepts a custom VAT rate', () => {
    const t = tariffPerKwh(
      { baseRate: 10, fuelEnergyCost: 0, forex: 0, inflation: 0, warma: 0, erc: 0, rep: 0 },
      0,
    );
    expect(t.total).toBe(10);
  });
});

describe('rates.json', () => {
  it('documents a source for every component of every rate', async () => {
    const { default: data } = await import('./rates.json');
    for (const r of data.rates as TariffRate[]) {
      if (!r.figureSources) continue;
      for (const k of Object.keys(r.components) as (keyof typeof r.components)[]) {
        expect(r.figureSources[k], `${r.id}.${String(k)}`).toBeDefined();
      }
    }
  });

  it('keeps unconfirmed rates flagged unverified', async () => {
    const { default: data } = await import('./rates.json');
    for (const r of data.rates as TariffRate[]) {
      if (r.figureSources && Object.values(r.figureSources).some((f: { officialNotice: boolean }) => !f.officialNotice)) {
        expect(r.verified, r.id).toBe(false);
      }
    }
  });
});
