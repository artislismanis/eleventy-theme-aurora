import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import { Eleventy } from '@11ty/eleventy';
import { describe, it, expect } from 'vitest';

import shortcodes, { pairedShortcodes } from '../../lib/shortcodes.mjs';

const build = async (files, { liquidOptions } = {}) => {
  const root = await mkdtemp(join(tmpdir(), 'aurora-'));
  try {
    for (const [path, text] of Object.entries(files)) {
      await mkdir(dirname(join(root, path)), { recursive: true });
      await writeFile(join(root, path), text);
    }
    const site = new Eleventy(root, join(root, '_site'), {
      configPath: false,
      quietMode: true,
      config(config) {
        for (const [name, fn] of Object.entries(shortcodes)) config.addShortcode(name, fn);
        for (const [name, fn] of Object.entries(pairedShortcodes))
          config.addPairedShortcode(name, fn);
        if (liquidOptions) config.setLiquidOptions(liquidOptions);
      },
    });
    site.disableLogger();
    const pages = await site.toJSON();
    return (url) => pages.find((p) => p.url === url).content;
  } finally {
    await rm(root, { recursive: true, force: true });
  }
};

const page = (front, body = '') => `---\n${front}\n---\n${body}\n`;
const post = (n, tag) => page(`title: P${n}\ndate: 2026-01-0${n}\ntags: [posts, ${tag}]`);
const posts = {
  'posts/p1.md': post(1, 'css'),
  'posts/p2.md': post(2, 'js'),
  'posts/p3.md': post(3, 'css'),
};
const titles = (html) => [...html.matchAll(/<a href="\/posts\/[^>]*>(P\d)</g)].map((m) => m[1]);

describe('post shortcodes in a site build', () => {
  it.each([
    ['latestPosts', 'title: A', '{% latestPosts %}', ['P3', 'P2', 'P1']],
    ['relatedPosts', 'tags: [css]', '{% relatedPosts %}', ['P3', 'P1']],
    ['pinnedPost', 'opts:\n  url: /posts/p1/', '{% pinnedPost opts %}', ['P1']],
  ])('runs %s in a plain Markdown page', async (_name, front, call, expected) => {
    const read = await build({ ...posts, 'a.md': page(front, call) });

    expect(titles(read('/a/'))).toEqual(expected);
  });

  it('takes keyword arguments where the page opts in to Nunjucks', async () => {
    const njk = (body) => page('tags: [css]\ntemplateEngineOverride: njk,md', body);
    const read = await build({
      ...posts,
      'latest.md': njk('{% latestPosts display="list", count=2 %}'),
      'related.md': njk('{% relatedPosts display="list" %}'),
      'pinned.md': njk('{% pinnedPost url="/posts/p1/" %}'),
    });

    expect(titles(read('/latest/'))).toEqual(['P3', 'P2']);
    expect(read('/latest/')).toContain('class="postlist"');
    expect(titles(read('/related/'))).toEqual(['P3', 'P1']);
    expect(read('/related/')).toContain('class="postlist"');
    expect(titles(read('/pinned/'))).toEqual(['P1']);
  });

  it.each([
    '{% contentGrid cols=3 %}{% endcontentGrid %}',
    '{% box title="t" %}{% endbox %}',
    '{% hero title="t" %}{% endhero %}',
    '{% heroButton url="/" %}{% endheroButton %}',
    '{% pinnedPost url="/posts/p1/" %}',
    '{% latestPosts count=1 %}',
    '{% relatedPosts display="list" %}',
  ])('stops a Liquid page on %s', async (call) => {
    const error = await build({ 'a.md': page('title: A', call) }).catch((e) => e);
    const messages = [];
    for (let e = error; e; e = e.originalError ?? e.cause) messages.push(e.message);

    expect(messages.join('\n')).toContain('invalid syntax');
  });

  it('prints nothing for related posts on a page with no tags, with strict variables', async () => {
    const read = await build(
      { ...posts, 'a.md': page('title: A', '{% relatedPosts %}') },
      { liquidOptions: { strictVariables: true } },
    );

    expect(read('/a/').trim()).toBe('');
  });

  it('prints nothing for latest posts on a site with no posts', async () => {
    const read = await build({ 'a.md': page('title: A', '{% latestPosts %}') });

    expect(read('/a/').trim()).toBe('');
  });
});
