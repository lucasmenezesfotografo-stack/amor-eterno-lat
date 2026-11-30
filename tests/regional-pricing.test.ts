import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { regionalPriceLabel } from '../src/lib/regional-pricing';

describe('Country prices', () => {
  it('uses PLN 13 for Poland', () => {
    assert.equal(regionalPriceLabel('PL'), '13 zł');
  });
  it('uses BRL 15 for Brazil', () => {
    assert.equal(regionalPriceLabel('BR'), 'R$15');
  });
  it('uses EUR 3 for Italy', () => {
    assert.equal(regionalPriceLabel('IT'), '3 €');
  });
  it('uses ARS 4350 for Argentina', () => {
    assert.equal(regionalPriceLabel('AR'), 'ARS 4.350');
  });
  it('uses COP 10055.34 for Colombia', () => {
    assert.equal(regionalPriceLabel('CO'), 'COP 10.055,34');
  });
  it('uses CLP 3000 for Chile', () => {
    assert.equal(regionalPriceLabel('CL'), 'CLP 3.000');
  });
  it('uses MXN 60 for Mexico', () => {
    assert.equal(regionalPriceLabel('MX'), 'MX$60');
  });
  it('uses EUR 3 for Portugal', () => {
    assert.equal(regionalPriceLabel('PT'), '3 €');
  });
  it('keeps the default price for unconfigured countries', () => {
    assert.equal(regionalPriceLabel('US'), null);
  });
});
import { regionalPriceLabel as _vePrice } from "../src/lib/regional-pricing";
import { test as _t, expect as _e } from "bun:test";
_t("Venezuela shows 3 USDT", () => { _e(_vePrice("VE")).toBe("3 USDT"); });
