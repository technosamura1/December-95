import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_M5_TUNE,
  LIVERY_OPTIONS,
  PAINT_PALETTE,
  TUNE_PRESETS,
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

  it('offers 6-8+ rich options for every core visual part and 8 NFS vinyl liveries', () => {
    assert.ok(LIVERY_OPTIONS.length >= 9, 'Should include None + 8 liveries');
    assert.ok(PAINT_PALETTE.length >= 16, 'Should include rich NFS paint palette');
    const bodyTab = TUNE_TABS.find((t) => t.id === 'body')!;
    assert.ok(bodyTab.items.length >= 8, 'Body tab should include widebody, roof scoop, grille, hood, spoiler, etc.');
    for (const item of bodyTab.items) {
      assert.ok(item.values.length >= 6 && item.values.length <= 8, `${item.key} should have 6-8 variants`);
    }
    const wheelsTab = TUNE_TABS.find((t) => t.id === 'wheels')!;
    const rimsItem = wheelsTab.items.find((i) => i.key === 'rims')!;
    assert.equal(rimsItem.values.length, 8);
  });

  it('clamps out-of-range or legacy saved tune objects safely', () => {
    const safe = normalizeTuneState({ paint: 999, rims: -5, neon: 42, livery: 55, widebody: 99, engine: 4 });
    assert.equal(safe.paint, PAINT_PALETTE.length - 1);
    assert.equal(safe.rims, 0);
    assert.equal(safe.neon, 7);
    assert.equal(safe.livery, LIVERY_OPTIONS.length - 1);
    assert.equal(safe.widebody, 5);
    assert.equal(safe.engine, 4);
  });

  it('computes higher HP, acceleration, top speed, and visual star rating for Most Wanted & Underground builds than M5 OEM', () => {
    const oem = computePerformanceStats(DEFAULT_M5_TUNE);
    const mw = computePerformanceStats(normalizeTuneState(TUNE_PRESETS.mostwanted.patch));
    const nfsu2 = computePerformanceStats(normalizeTuneState(TUNE_PRESETS.nfsu2.patch));

    assert.equal(oem.hp, 315);
    assert.ok(mw.hp > 700, 'Most Wanted GTR Bi-Turbo Pro should exceed 700 hp');
    assert.ok(nfsu2.hp > 650, 'Underground 04 build should exceed 650 hp');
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
