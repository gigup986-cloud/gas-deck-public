/**
 * Unit tests for pure helpers (money, weights, validation, dates).
 * Run with `npm test` — uses Node's built-in runner, no extra dependencies.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { formatRelative, makeReference } from '../src/utils/dates.ts';
import { firstNameOf, formatEta, formatKg, formatNaira, groupThousands, initialsOf } from '../src/utils/format.ts';
import { buildQuote, clampKg, kgForBudget, parseNumericInput } from '../src/utils/pricing.ts';
import {
  normaliseNigerianPhone,
  validateEmail,
  validateFullName,
  validatePassword,
  validatePhone,
} from '../src/utils/validation.ts';

describe('format', () => {
  it('formats naira with thousands separators', () => {
    assert.equal(formatNaira(20000), '₦20,000');
    assert.equal(formatNaira(1480), '₦1,480');
    assert.equal(formatNaira(0), '₦0');
    assert.equal(groupThousands(1234567), '1,234,567');
  });
  it('formats kg, ETA, names', () => {
    assert.equal(formatKg(12.5), '12.5 kg');
    assert.equal(formatKg(12), '12 kg');
    assert.equal(formatEta([5, 10]), '5–10 min');
    assert.equal(initialsOf('Ezekiel Inyama'), 'EI');
    assert.equal(initialsOf('Amina'), 'A');
    assert.equal(firstNameOf('  Amina Bello '), 'Amina');
  });
});

describe('pricing', () => {
  it('matches the Figma reference order (12.5 kg = ₦20,000)', () => {
    const q = buildQuote(12.5);
    assert.equal(q.subtotal, 18500);
    assert.equal(q.deliveryFee, 1500);
    assert.equal(q.total, 20000);
  });
  it('never converts a budget into more gas than it pays for', () => {
    for (const budget of [1480, 5000, 18500, 30000, 47000]) {
      const kg = kgForBudget(budget);
      assert.ok(buildQuote(kg).subtotal <= budget, `${budget} -> ${kg} kg`);
    }
    assert.equal(kgForBudget(30000), 20);
  });
  it('clamps weights and parses typed numbers', () => {
    assert.equal(clampKg(0), 1);
    assert.equal(clampKg(500), 50);
    assert.equal(parseNumericInput('18,500'), 18500);
    assert.equal(parseNumericInput('12.5 kg'), 12.5);
    assert.ok(Number.isNaN(parseNumericInput('1.2.3')));
    assert.ok(Number.isNaN(parseNumericInput('')));
  });
});

describe('validation', () => {
  it('accepts Nigerian mobile formats', () => {
    for (const v of ['08012345678', '8012345678', '+234 801 234 5678', '234-701-234-5678']) {
      assert.ok(normaliseNigerianPhone(v), v);
    }
    assert.equal(normaliseNigerianPhone('0801 234 5678'), '8012345678');
  });
  it('rejects bad phone numbers', () => {
    for (const v of ['', '12345', '06012345678', '+1 415 555 0100']) {
      assert.ok(validatePhone(v), v);
    }
  });
  it('validates names, emails and passwords', () => {
    assert.equal(validateFullName('Ezekiel Inyama'), null);
    assert.ok(validateFullName('Ezekiel'));
    assert.ok(validateFullName('R2 D2'));
    assert.equal(validateEmail('a.b@example.com'), null);
    assert.ok(validateEmail('nope@'));
    assert.equal(validatePassword('demoPass2026'), null);
    assert.ok(validatePassword('short1'));
    assert.ok(validatePassword('lettersonly'));
  });
});

describe('dates', () => {
  it('formats relative times', () => {
    const now = new Date('2026-10-16T12:00:00Z');
    assert.equal(formatRelative('2026-10-16T11:59:40Z', now), 'just now');
    assert.equal(formatRelative('2026-10-16T11:55:00Z', now), '5 min ago');
    assert.equal(formatRelative('2026-10-16T09:00:00Z', now), '3 h ago');
  });
  it('creates readable references', () => {
    assert.match(makeReference(), /^GD-[A-Z0-9]{5}$/);
  });
});
