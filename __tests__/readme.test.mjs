import { readFileSync } from 'node:fs';

import { describe, it, expect } from 'vitest';

const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8');
const installed = [...readme.matchAll(/^npm install (?:-D )?(@.+)$/gm)].flatMap((m) =>
  m[1].split(' '),
);
const config = readme.match(/\/\/ eleventy\.config\.mjs\n[\s\S]*?```/)?.[0] ?? '';
const imports = new Map(
  [...config.matchAll(/^import \{? ?(\w+) ?\}? from '(.+)';$/gm)].map((m) => [m[2], m[1]]),
);
describe('README setup steps', () => {
  it('installs every package the config imports, and the Vite build needs', () => {
    const vite = ['@11ty/eleventy-plugin-vite', 'sass-embedded', 'eleventy-theme-aurora'];
    expect(installed).toEqual(expect.arrayContaining([...imports.keys(), ...vite]));
    expect(readme).toContain('Node 22.12 or later');
  });

  it('makes package.json before it sets the type', () => {
    expect(readme).toMatch(/^npm init -y\nnpm pkg set type=module$/m);
  });

  it.each([
    '@11ty/eleventy-navigation',
    '@11ty/eleventy-plugin-syntaxhighlight',
    '@eleventy-plugin-themer/build-vite',
  ])('adds the plugin from %s', (from) => {
    expect(config).toContain(`eleventyConfig.addPlugin(${imports.get(from)}`);
  });

  it('runs Markdown as Nunjucks', () => {
    expect(config).toContain("markdownTemplateEngine: 'njk'");
  });

  it('shows the files a new site needs', () => {
    expect(readme).toContain('overrides/scripts/main.js');
    expect(readme).toMatch(/\/\/ content\/_data\/site\.js\nexport default \{\s*title:/);
  });

  it('names the theme config file the engine reads', () => {
    expect(readme).toContain('overrides, `theme.config.mjs`');
    expect(readme).not.toContain('_data/theme.js');
  });
});
