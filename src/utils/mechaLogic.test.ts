import test from 'node:test';
import assert from 'node:assert/strict';
import { getDefaultWorld } from '../data/defaultWorld';
import {
  computeMechaStats,
  createNewCustomMecha,
  getDefaultSeedMechas,
  sanitizeMechas,
} from './mechaLogic';
import { checkMechaSynergy } from './worldLogic';

test('computeMechaStats calculates bounded combat metrics, physical mass, and spatial compression support', () => {
  const world = getDefaultWorld();
  const seeds = getDefaultSeedMechas(world.characters);
  assert.equal(seeds.length, 5);

  const valkyrie = seeds.find((m) => m.id === 'mecha-valkyrie-zero')!;
  const rusty = seeds.find((m) => m.id === 'mecha-rusty-fang')!;

  const vStats = computeMechaStats(valkyrie);
  const rStats = computeMechaStats(rusty);

  for (const s of [vStats, rStats]) {
    for (const key of ['armor', 'firepower', 'mobility', 'sync', 'thermal', 'output'] as const) {
      assert.ok(s[key] >= 10 && s[key] <= 100, `Stat ${key} out of bounds: ${s[key]}`);
    }
    assert.ok(s.heightMeters >= 14 && s.heightMeters <= 24);
    assert.ok(s.massTons >= 18);
  }

  // S-tier Seraph supports spatial compression and has higher mobility/overall than B-tier Paladin
  assert.equal(vStats.supportsSpatial, true);
  assert.equal(rStats.supportsSpatial, false);
  assert.ok(vStats.mobility > rStats.mobility);
  assert.ok(rStats.massTons > vStats.massTons);
});

test('createNewCustomMecha pairs cleanly with pilot synergy evaluation and sanitizeMechas strips malformed items', () => {
  const world = getDefaultWorld();
  const cecile = world.characters.find((c) => c.id === 'char-cecile')!;
  const elodie = world.characters.find((c) => c.id === 'char-elodie')!;

  const sMecha = createNewCustomMecha(cecile, { name: 'Aegis Dawn', tier: 'S' });
  assert.equal(checkMechaSynergy(cecile.mentalGrade, sMecha.tier).status, 'danger');
  assert.equal(checkMechaSynergy(elodie.mentalGrade, sMecha.tier).status, 'optimal');

  const cleaned = sanitizeMechas([
    sMecha,
    null,
    { id: '', name: 'Broken' },
    { id: 'mecha-partial', name: 'Partial Unit', frameId: 'invalid-frame' },
  ]);
  assert.equal(cleaned.length, 2);
  assert.equal(cleaned[1].frameId, 'vanguard');
});
