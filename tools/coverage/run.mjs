import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {spawnSync} from 'node:child_process';
const tool = path.dirname(fileURLToPath(import.meta.url));
const cwd = path.resolve(tool, '../..');
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'stillwater-coverage-'));
const raw = path.join(temp,'raw');
fs.mkdirSync(raw);
const base = {...process.env, KATA_COVERAGE_CONFIG:path.join(tool, 'scope.private.json')};
delete base.KATA_COVERAGE_RUN;
function run(args, extra = {}) {
  const r = spawnSync(process.execPath, args, {cwd, env:{...base,...extra}, stdio:'inherit'});
  if (r.error) throw r.error;
  if (r.status !== 0) throw Error('Coverage command failed: ' + (r.status ?? r.signal));
}
run(['--import', pathToFileURL(path.join(tool, 'css.private.mjs')).href, '--import', pathToFileURL(path.join(tool, 'loader.mjs')).href, '--test', 'tests/domain.test.ts', 'tests/state.test.ts', 'tests/walk-camera.test.ts', 'tests/walk-combined-input.test.ts', 'tests/walk-input.test.ts', 'tests/walk-session.test.ts', 'tests/walk.test.ts', 'tests/paint-depth.private.mjs', 'tests/canvas-commands.private.mjs', 'tests/atlas.private.mjs', 'tests/walk-entry.private.mjs', 'tests/walk-arrival.private.mjs', 'tests/walk-restored.private.mjs', 'tests/three-projection.test.ts', 'tests/atlas-entry.private.mjs', 'tests/walk-look.test.ts'], {KATA_COVERAGE_RUN:raw});
run([path.join(tool,'report.mjs'),raw,path.join(temp,'coverage.json')]);
console.log('Coverage data: ' + path.join(temp,'coverage.json'));
