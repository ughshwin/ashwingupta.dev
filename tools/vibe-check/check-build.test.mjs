import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempDisposableSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const checker = fileURLToPath(new URL('./check-build.mjs', import.meta.url));

function runCheck(path, env = {}) {
  const result = spawnSync(process.execPath, [checker, path], {
    encoding: 'utf8',
    env: { ...process.env, ...env },
  });
  assert.ifError(result.error);
  return result;
}

test('accepts normal HTML, JavaScript and CSS output', () => {
  using build = mkdtempDisposableSync(join(tmpdir(), 'portfolio-vibe-check-'));
  writeFileSync(join(build.path, 'index.html'), '<h1>Portfolio</h1>');
  writeFileSync(join(build.path, 'main.js'), 'console.log("Portfolio");');
  writeFileSync(join(build.path, 'main.css'), 'body { color: #fff; }');
  const result = runCheck(build.path);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /passed for the generated site/);
});

test('fails if the generated homepage is missing', () => {
  using build = mkdtempDisposableSync(join(tmpdir(), 'portfolio-vibe-check-'));
  const result = runCheck(build.path);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /requires a generated site/);
});

test('reports nested environment files, Git metadata and source maps', () => {
  using build = mkdtempDisposableSync(join(tmpdir(), 'portfolio-vibe-check-'));
  writeFileSync(join(build.path, 'index.html'), '<h1>Portfolio</h1>');
  mkdirSync(join(build.path, 'nested', '.git'), { recursive: true });
  writeFileSync(join(build.path, 'nested', '.env.preview'), 'PLACEHOLDER=fixture');
  writeFileSync(join(build.path, 'nested', 'main.js.map'), '{}');
  writeFileSync(join(build.path, 'main.css'), '/*# sourceMappingURL=data:application/json;base64,e30= */');
  const result = runCheck(build.path);
  assert.equal(result.status, 1);
  for (const name of ['.env.preview', '.git', 'main.js.map', 'main.css']) {
    assert.ok(result.stderr.includes(name), `Missing finding for ${name}`);
  }
});

test('finds a client-exposed credential without printing its value', () => {
  using build = mkdtempDisposableSync(join(tmpdir(), 'portfolio-vibe-check-'));
  const configuredValue = 'portfolio-fixture-"escaped"-private-value';
  const signedValue = `SG.${'z'.repeat(22)}.${'z'.repeat(42)}-`;
  writeFileSync(join(build.path, 'index.html'), '<h1>Portfolio</h1>');
  writeFileSync(join(build.path, 'main.js'), `export const config = ${JSON.stringify(configuredValue)};`);
  writeFileSync(join(build.path, 'data.json'), JSON.stringify({ provider: signedValue }));
  const result = runCheck(build.path, { VITE_PORTFOLIO_FIXTURE_API_KEY: configuredValue });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /main\.js.*configured secret value/);
  assert.match(result.stderr, /data\.json.*credential signature/);
  for (const value of [configuredValue, JSON.stringify(configuredValue).slice(1, -1), signedValue]) {
    assert.ok(!`${result.stdout}${result.stderr}`.includes(value), 'Verifier exposed a credential');
  }
});
