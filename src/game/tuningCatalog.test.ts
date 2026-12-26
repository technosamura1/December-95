import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_M5_TUNE,
  LIVERY_OPTIONS,
  PAINT_PALETTE,
  TUNE_TABS,
  normalizeTuneState,
  computePerformanceStats,
  getRideHeightOffset,
  getCamberRadians,
  getSpacerOffset,
  getRimScale,
} from './tuningCatalog.ts';

describe('DECEMBER 95 NFSU2 / Most Wanted Tuning Catalog', () => {
  it('defaults to the reference BMW M5 E34 OEM spec (Diamantschwarz, M-Parallel 37, Sebring Silver lip/skirts)', () => {
    const def = normalizeTuneState(null);
    assert.equal(def.paint, 0);
    assert.equal(def.rims, 0);
    assert.equal(def.frontBumper, 0);
    assert.equal(def.skirts, 0);
    assert.equal(def.trimAccent, 0);
    assert.equal(def.livery, 0);
    assert.equal(def.widebody, 0);
    assert.equal(def.engine, 2);
  });

  it('offers ten distinct styles per exterior part and thirty-six separate paint swatches', () => {
    assert.equal(new Set(PAINT_PALETTE.map(c=>c.hex)).size,36);
    for(const tab of TUNE_TABS){
      if(tab.id==='perf'||tab.id==='stance') continue;
      for(const item of tab.items){
        if(['spacers','rimSize'].includes(item.key))continue;
        assert.equal(item.values.length,10,item.key);
        assert.equal(new Set(item.values).size,10,item.key);
        for(let i=0;i<10;i++)assert.equal(normalizeTuneState({[item.key]:i})[item.key],i);
      }
    }
  });

  it('clamps out-of-range or legacy saved tune objects safely', () => {
    const safe = normalizeTuneState({ paint: 999, rims: -5, neon: 42, livery: 55, widebody: 99, engine: 4 });
    assert.equal(safe.paint, PAINT_PALETTE.length - 1);
    assert.equal(safe.rims, 0);
    assert.equal(safe.neon, 9);
    assert.equal(safe.livery, LIVERY_OPTIONS.length - 1);
    assert.equal(safe.widebody, 9);
    assert.equal(safe.engine, 4);
  });

  it('computes higher HP, acceleration, top speed, and visual star rating for manually upgraded cars than M5 OEM', () => {
    const oem = computePerformanceStats(DEFAULT_M5_TUNE);
    const mw = computePerformanceStats(normalizeTuneState({engine:5,turbo:5,exhaust:9,spoiler:9,widebody:9,hood:9,rims:9,livery:9,roofScoop:9,grille:9}));
    const nfsu2 = computePerformanceStats(normalizeTuneState({engine:5,turbo:4,exhaust:8}));

    assert.equal(oem.hp, 315);
    assert.ok(mw.hp > 700, 'Top engine with full boost should exceed 700 hp');
    assert.ok(nfsu2.hp > 650, 'Stage 2 should exceed 650 hp');
    assert.ok(mw.accel > oem.accel);
    assert.ok(mw.topSpeed > oem.topSpeed);
    assert.ok(mw.visualStars > oem.visualStars + 3.0);
    assert.ok(mw.visualStars <= 10.0);
  });

  it('produces flush stance offsets and rim scale values without fender clipping', () => {
    assert.equal(getRideHeightOffset(1), 0);
    assert.ok(getRideHeightOffset(4) < getRideHeightOffset(0), 'Stance ride height should sit lower than M5 sport');
    assert.ok(getRideHeightOffset(5) > 0, 'Rally ride height should sit higher than stock');
    assert.equal(getCamberRadians(0), 0);
    assert.ok(getCamberRadians(5) > 0.15 && getCamberRadians(5) < 0.20);
    assert.ok(getSpacerOffset(3) <= 0.032, 'Max spacer offset should remain flush inside fenders');
    assert.ok(getRimScale(3) > getRimScale(0));
  });
});
