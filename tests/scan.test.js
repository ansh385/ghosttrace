import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { scanProject } from '../src/scan.js';

async function fixture(t) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'ghosttrace-test-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  return root;
}

test('scans a project and returns stable report fields', async (t) => {
  const root = await fixture(t);
  await fs.writeFile(path.join(root, 'app.js'), 'console.log("hello");');
  const result = await scanProject(root);
  assert.equal(typeof result.healthScore, 'number');
  assert.equal(result.files, 1);
  assert.equal(result.sourceFiles, 1);
  assert.ok(Array.isArray(result.findings));
  assert.ok(result.healthScore >= 0 && result.healthScore <= 100);
});

test('detects credential-like assignments without exposing values', async (t) => {
  const root = await fixture(t);
  const testSecret = 'live_' + 'secret_123456789';
  await fs.writeFile(path.join(root, 'app.js'), 'const API_KEY = "' + testSecret + '";');
  const result = await scanProject(root);
  assert.equal(result.secrets.length, 1);
  assert.match(result.secrets[0].preview, /redacted/);
  assert.doesNotMatch(JSON.stringify(result), new RegExp(testSecret));
});

test('detects duplicate files and environment files', async (t) => {
  const root = await fixture(t);
  await fs.writeFile(path.join(root, 'copy-a.txt'), 'same content');
  await fs.writeFile(path.join(root, 'copy-b.txt'), 'same content');
  await fs.writeFile(path.join(root, '.env'), 'API_KEY=fake_env_key_123456');
  const result = await scanProject(root);
  assert.equal(result.duplicateFiles.length, 1);
  assert.deepEqual(result.envFiles, ['.env']);
});

test('empty project receives a completeness penalty', async (t) => {
  const root = await fixture(t);
  const result = await scanProject(root);
  assert.equal(result.files, 0);
  assert.equal(result.healthScore, 75);
});

test('rejects missing paths with a clean error', async () => {
  await assert.rejects(scanProject(path.join(os.tmpdir(), 'ghosttrace-does-not-exist')), /Project path does not exist/);
});

test('rejects a file path instead of a project directory', async (t) => {
  const root = await fixture(t);
  const file = path.join(root, 'file.txt');
  await fs.writeFile(file, 'text');
  await assert.rejects(scanProject(file), /Target path is not a directory/);
});

test('ignores explicitly dummy credential values', async (t) => {
  const root = await fixture(t);
  await fs.writeFile(path.join(root, 'app.js'), 'const API_KEY = "fake_key_123456789";');
  const result = await scanProject(root);
  assert.equal(result.secrets.length, 0);
});

test('detects synthetic AWS-style key pattern', async (t) => {
  const root = await fixture(t);
  const awsKey = 'AKIA' + '1234567890ABCDEF';
  await fs.writeFile(path.join(root, 'app.js'), 'const value = "' + awsKey + '";');
  const result = await scanProject(root);
  assert.equal(result.secrets.length, 1);
  assert.match(result.secrets[0].type, /AWS/);
});
