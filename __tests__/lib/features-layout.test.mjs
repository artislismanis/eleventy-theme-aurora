import { readFileSync } from 'node:fs';

import nunjucks from 'nunjucks';
import { describe, it, expect } from 'vitest';

import filters from '../../lib/filters.mjs';

const layout = readFileSync(new URL('../../layouts/base.njk', import.meta.url), 'utf8');
const start = layout.indexOf('{# Page-specific JavaScript features');
const block = layout.slice(start, layout.indexOf('</body>', start));

const env = new nunjucks.Environment(null, { autoescape: true });
env.addFilter('safeFeatureName', filters.safeFeatureName);

const render = (context) => env.renderString(block, context);

describe('layout feature scripts', () => {
  it('loads one script for `features` as a string', () => {
    const out = render({ features: 'back-to-top' });

    expect(out).toContain('<script type="module" src="/back-to-top.js"></script>');
  });

  it('loads one script for each name in a `features` list', () => {
    const out = render({ features: ['back-to-top', 'code-highlighting'] });

    expect(out).toContain('src="/back-to-top.js"');
    expect(out).toContain('src="/code-highlighting.js"');
  });

  it('loads no script for the old `feature` key', () => {
    expect(render({ feature: 'back-to-top' })).not.toContain('<script');
  });
});
