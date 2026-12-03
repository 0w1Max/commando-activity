import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { loadPixelSprites } from '../src/art/pixel-sprites.mjs';
import { renderSvg } from '../src/render/render-svg.mjs';
const unpack = (path) =>
  JSON.parse(gunzipSync(Buffer.from(readFileSync(path, 'utf8').trim(), 'base64')));
const { weeks } = unpack('fixtures/demo-calendar.json.gz.b64');
const sprites = unpack('assets/sprites.json.gz.b64');
const pierSymbol = /<symbol id="coast-kit-sprite-platform-0"[^>]*>[\s\S]*?<\/symbol>/;
const originalPier = loadPixelSprites('coast-kit')
  .definitions(['platform-0'])
  .replaceAll('preserveAspectRatio="none"', 'preserveAspectRatio="xMidYMax meet"')
  .match(pierSymbol)[0];
const contract = JSON.parse(readFileSync('fixtures/render-contract.json', 'utf8'));
for (const item of contract.cases)
  test(`Exact ${contract.baseline} SVG contract: ${item.variant}/${item.location}`, () => {
    const input = structuredClone(weeks);
    if (item.variant !== 'demo')
      for (const week of input)
        for (const day of week.contributionDays) {
          day.contributionCount = item.variant === 'dense' ? 10 : 0;
          day.contributionLevel = item.variant === 'dense' ? 'FOURTH_QUARTILE' : 'NONE';
        }
    const svg = renderSvg({
      weeks: input,
      sprites,
      username: '0w1Max',
      locationOverride: item.location,
      seedOverride: item.seed,
    });
    // v2.8.5 extends the existing background behind the scene to close subpixel seams.
    const height = Number(svg.match(/viewBox="0 -32 1200 (\d+)"/)[1]);
    assert.ok(svg.includes(`id="hud-headroom" x="0" y="-32" width="1200" height="${height}"`));
    let legacy = svg.replace(
      /(<rect id="hud-headroom"[^>]* height=")\d+("[^>]*>)/,
      (_, before, after) => before + '32' + after,
    );
    const pier = svg.match(pierSymbol)?.[0];
    if (pier) {
      const geometry = (symbol) => symbol.replace(/fill="#[a-f0-9]{6}"/g, '');
      assert.equal(geometry(pier), geometry(originalPier), 'Pier geometry must stay unchanged');
      assert.notEqual(pier, originalPier, 'Coast pier must use its weathered palette');
      legacy = legacy.replace(pierSymbol, originalPier);
    }
    assert.equal(createHash('sha256').update(legacy).digest('hex'), item.sha256);
    assert.equal((svg.match(/<(?:animate|animateTransform)\b/g) || []).length, item.animations);
  });
