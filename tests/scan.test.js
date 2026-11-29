import test from 'node:test';
import assert from 'node:assert/strict';
import { scanProject } from '../src/scan.js';

test('scans the GhostTrace project and returns expected report fields', async () => {
  const result = await scanProject('.');
  assert.equal(typeof result.healthScore, 'number');
  assert.equal(typeof result.files, 'number');
  assert.ok(Array.isArray(result.findings));
  assert.ok(result.healthScore >= 0 && result.healthScore <= 100);
});
