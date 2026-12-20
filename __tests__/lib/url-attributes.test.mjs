import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { parseDocument } from 'htmlparser2';
import nunjucks from 'nunjucks';
import { describe, it, expect } from 'vitest';

import filters from '../../lib/filters.mjs';

const layoutsDir = new URL('../../layouts/', import.meta.url).pathname;
const read = (path) => readFileSync(join(layoutsDir, path), 'utf8');

const files = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? files(join(dir, e.name)) : e.name.endsWith('.njk') ? [join(dir, e.name)] : [],
  );

const env = new nunjucks.Environment(new nunjucks.FileSystemLoader(layoutsDir), {
  autoescape: false,
});
for (const name of ['safeUrl', 'escapeAttr', 'escapeHtml', 'formatTag']) {
  env.addFilter(name, filters[name]);
}
env.addFilter('dateToFormat', () => '2026');
env.addFilter('filterTagList', (tags) => tags);
env.addFilter('slugify', (s) => s);
env.addFilter('eleventyNavigationBreadcrumb', (items) => items);
env.addFilter('eleventyNavigation', (items) => items);
env.addFilter('getPreviousCollectionItem', (items) => items[0]);
env.addFilter('getNextCollectionItem', (items) => items[1]);

const hrefs = (html) => {
  const out = [];
  const walk = (nodes) =>
    nodes.forEach((n) => {
      if (n.type === 'tag') {
        if (n.attribs.onclick !== undefined) out.push({ onclick: n.attribs.onclick });
        else if (n.name === 'a' && n.attribs.href !== undefined && n.attribs.href !== '/')
          out.push(n.attribs.href);
      }
      if (n.children) walk(n.children);
    });
  walk(parseDocument(html).children);
  return out;
};

const body = (template) => template.replace(/^---[\s\S]*?---/, '');
const between = (text, from, to) => text.slice(text.indexOf(from), text.indexOf(to));

const cases = (url) => {
  const entry = { url, title: 't' };
  const item = (u) => ({ url: u, title: 't', data: { title: 't' }, date: new Date(0) });
  return [
    {
      name: 'post.njk breadcrumb, tag, previous and next links',
      src: body(read('post.njk')),
      ctx: {
        eleventyNavigation: { key: 'k' },
        collections: { all: [entry], posts: [item(url), item(url)] },
        title: 't',
        page: { date: new Date(0) },
        tags: [url],
        content: '',
      },
      tag: true,
      expected: 4,
    },
    {
      name: 'base.njk top menu',
      src: between(
        read('base.njk'),
        '{%- for entry in collections.all | eleventyNavigation %}',
        '</ul>\n      </nav>',
      ),
      ctx: { collections: { all: [entry] }, page: { url: '/' } },
      expected: 1,
    },
    {
      name: 'footer/menu.njk',
      src: read('partials/footer/menu.njk'),
      ctx: { collections: { all: [{ url, title: 't' }] } },
      expected: 1,
    },
    {
      name: 'content/postslist.njk',
      src: read('partials/content/postslist.njk'),
      ctx: { postslist: [item(url)] },
      expected: 1,
    },
  ];
};

describe('layout URL attributes', () => {
  it('has escapeAttr after every safeUrl inside an attribute', () => {
    const bad = files(layoutsDir).flatMap((f) =>
      readFileSync(f, 'utf8')
        .split('\n')
        .filter((l) => /safeUrl/.test(l) && !/safeUrl\s*\|\s*escapeAttr/.test(l)),
    );

    expect(bad).toEqual([]);
  });

  describe.each(cases('/a" onclick="x').map((c, i) => [c.name, i]))('%s', (_n, i) => {
    it('adds no onclick attribute for a quote in the URL', () => {
      const url = '/a" onclick="x';
      const c = cases(url)[i];
      const out = hrefs(env.renderString(c.src, c.ctx));

      expect(out).toHaveLength(c.expected);
      const want = filters.safeUrl(url);
      const tag = filters.safeUrl(`/tags/${url}/`);
      expect(out.filter((h) => h === want || (c.tag && h === tag))).toHaveLength(c.expected);
    });

    it('keeps `&` in a query string when the browser reads it back', () => {
      const url = '/a?a=1&b=2';
      const c = cases(url)[i];

      for (const h of hrefs(env.renderString(c.src, c.ctx))) {
        expect(h === url || h === `/tags/${url}/`).toBe(true);
      }
    });
  });
});
