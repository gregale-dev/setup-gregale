import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

describe('setup-gregale composite action', () => {
  it('passes bash -n syntax check on src/install.sh', () => {
    execFileSync('bash', ['-n', path.join(ROOT_DIR, 'src/install.sh')]);
  });

  it('does not interpolate GitHub expressions inside run: blocks in action.yml', () => {
    const yml = fs.readFileSync(path.join(ROOT_DIR, 'action.yml'), 'utf8');
    assert.match(yml, /using:\s*"composite"/);
    assert.match(yml, /INPUT_TOKEN:\s*\$\{\{\s*inputs\.token\s*\}\}/);
    const runLines = yml.split('\n').filter((line) => /^\s*run:/.test(line));
    for (const line of runLines) {
      assert.equal(/\$\{\{/.test(line), false, `Unsafe interpolation in run line: ${line}`);
    }
  });

  it('installs binary, writes GITHUB_PATH and GITHUB_OUTPUT, and masks token without leaking it', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'setup-gregale-test-'));
    try {
      const fakeBin = path.join(tmp, 'fake-gregale');
      fs.writeFileSync(fakeBin, '#!/usr/bin/env bash\necho "gregale v0.1.18-test"\n', { mode: 0o755 });

      const ghPath = path.join(tmp, 'github_path');
      const ghOutput = path.join(tmp, 'github_output');
      const ghEnv = path.join(tmp, 'github_env');
      const toolCache = path.join(tmp, 'tool-cache');
      fs.writeFileSync(ghPath, '');
      fs.writeFileSync(ghOutput, '');
      fs.writeFileSync(ghEnv, '');

      const secretValue = 'fp_live_super_secret_do_not_leak';
      const result = spawnSync('bash', [path.join(ROOT_DIR, 'src/install.sh')], {
        encoding: 'utf8',
        env: {
          ...process.env,
          INPUT_VERSION: 'v0.1.18-test',
          INPUT_TOKEN: secretValue,
          INPUT_API_URL: 'https://api.gregale.test',
          GREGALE_BIN_OVERRIDE: fakeBin,
          RUNNER_TOOL_CACHE: toolCache,
          GITHUB_PATH: ghPath,
          GITHUB_OUTPUT: ghOutput,
          GITHUB_ENV: ghEnv,
        },
      });

      assert.equal(result.status, 0, result.stderr);
      assert.match(result.stdout, /::add-mask::/);
      assert.equal(result.stderr.includes(secretValue), false, 'Secret leaked to stderr');

      const outText = fs.readFileSync(ghOutput, 'utf8');
      assert.match(outText, /version=gregale v0\.1\.18-test/);
      assert.match(outText, /bin-path=.*gregale\/v0\.1\.18-test\/bin\/gregale/);

      const pathText = fs.readFileSync(ghPath, 'utf8');
      assert.match(pathText, /gregale\/v0\.1\.18-test\/bin/);

      const envText = fs.readFileSync(ghEnv, 'utf8');
      assert.match(envText, /GREGALE_TOKEN<</);
      assert.match(envText, /GREGALE_API_URL<</);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
});
