#!/usr/bin/env node
// vendor/shade-runtime.js (and the Mac, Android and Windows app copies) are copies of the lamp firmware's
// script runtime (portal/shade-runtime.js in nebeleben/plaiiin-light). This check fails when a copy differs.
// It can only compare inside the development mono-repo, where the firmware sits next to this
// directory as ../lampos; anywhere else it prints a warning and passes.
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const mcp = join(dirname(fileURLToPath(import.meta.url)), '..');
const root = join(mcp, '..');
const canonical = join(root, 'lampos', 'portal', 'shade-runtime.js');
// Every client embeds a verbatim copy; a copy whose folder is missing (a partial checkout) is skipped.
const copies = [
  ['mcp/vendor', join(mcp, 'vendor')],
  ['mac/Sources/AppCore/Resources', join(root, 'mac', 'Sources', 'AppCore', 'Resources')],
  ['android/app/src/main/assets', join(root, 'android', 'app', 'src', 'main', 'assets')],
  ['windows/PlaiiinLight/Assets', join(root, 'windows', 'PlaiiinLight', 'Assets')],
];

if (!existsSync(canonical)) {
  console.warn('check-vendor: skipped — the firmware sources are not next to this directory');
  process.exit(0);
}
const want = readFileSync(canonical);
let bad = 0;
for (const [label, dir] of copies) {
  if (!existsSync(dir)) {
    console.warn(`check-vendor: skipped ${label} — folder not found`);
    continue;
  }
  const file = join(dir, 'shade-runtime.js');
  if (!existsSync(file) || !readFileSync(file).equals(want)) {
    console.error(`check-vendor: ${label}/shade-runtime.js differs from the firmware's portal/shade-runtime.js — copy the canonical file over it (never edit a copy)`);
    bad++;
  } else {
    console.log(`check-vendor: ${label}/shade-runtime.js is identical to the firmware's portal/shade-runtime.js`);
  }
}
if (bad) process.exit(1);
