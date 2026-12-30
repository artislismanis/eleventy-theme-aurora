import { describe, it, expect } from 'vitest';

import shortcodes, {
  pairedShortcodes,
  renderPostCard,
  renderPosts,
} from '../../lib/shortcodes.mjs';

const system = new Set(['all', 'nav', 'post', 'posts']);
const strip = (tags) => [tags ?? []].flat().filter((t) => !system.has(t));
const slash = (u) => (u ? `${u.split(/[?#]/)[0].replace(/\/$/, '')}/` : '');
const time = (p) => p.date?.getTime() ?? 0;
const plain = {
  pinnedPost(opts) {
    const all = this.ctx?.collections?.posts ?? [];
    const target = slash(opts.url);
    const found = target && all.find((p) => slash(p.url) === target);
    if (!found) return `<!-- pinnedPost: no post found at "${opts.url ?? ''}" -->`;
    return renderPostCard(found, opts, { featured: true });
  },
  latestPosts(opts) {
    const count = opts.count > 0 ? opts.count : 3;
    const start = opts.start > 0 ? opts.start : 0;
    const found = [...(this.ctx?.collections?.posts ?? [])]
      .sort((a, b) => time(b) - time(a))
      .filter((p) => slash(p.url) !== slash(this.page?.url))
      .slice(start, start + count);
    return found.length ? renderPosts(found, opts) : '';
  },
  relatedPosts(opts) {
    const mine = new Set(strip(this.ctx?.tags));
    const shared = (p) => strip(p.data?.tags).filter((t) => mine.has(t)).length;
    const found = (this.ctx?.collections?.posts ?? [])
      .filter((p) => slash(p.url) !== slash(this.page?.url) && shared(p) > 0)
      .sort((a, b) => shared(b) - shared(a) || time(b) - time(a))
      .slice(0, opts.count > 0 ? opts.count : 3);
    return found.length ? renderPosts(found, opts) : '';
  },
};

describe('shortcodes.mjs', () => {
  it('gives the HTML of the plain reading copy on generated page data', () => {
    let seed = 107;
    const below = (n) => (seed = (seed * 48271) % 2147483647) % n;
    const pick = (list) => list[below(list.length)];
    const some = () => ['posts', 'css', 'js', 'a11y'].filter(() => below(2));
    const url = () => `/posts/p${below(8)}/`;

    for (let i = 0; i < 500; i++) {
      const all = Array.from({ length: below(7) }, (_, n) => ({
        url: `/posts/p${n}/`,
        date: pick([undefined, new Date(Date.UTC(2026, below(12), 1))]),
        data: { title: `P${n}`, tags: some() },
      }));
      const self = {
        page: pick([undefined, { url: url() }]),
        ctx: pick([
          undefined,
          {},
          { collections: {}, tags: some() },
          { collections: { posts: all }, tags: pick([undefined, 'css', some()]) },
        ]),
      };
      const opts = {
        url: pick([undefined, url()]),
        count: pick([undefined, below(5)]),
        start: pick([undefined, below(4)]),
        display: pick([undefined, 'list']),
      };

      for (const [name, copy] of Object.entries(plain)) {
        expect(shortcodes[name].call(self, opts)).toBe(copy.call(self, opts));
      }
    }
  });

  describe('paired shortcodes', () => {
    describe('contentGrid', () => {
      it('should create grid with default options', () => {
        const result = pairedShortcodes.contentGrid('<div>content</div>');

        expect(result).toContain('class="content-grid');
        expect(result).toContain('--grid-cols: 3');
        expect(result).toContain('--grid-gap: 1rem');
        expect(result).toContain('<div>content</div>');
      });

      it('should use custom columns and gap', () => {
        const result = pairedShortcodes.contentGrid('<div>content</div>', {
          cols: 4,
          gap: '2rem',
        });

        expect(result).toContain('--grid-cols: 4');
        expect(result).toContain('--grid-gap: 2rem');
      });

      it('should include custom className', () => {
        const result = pairedShortcodes.contentGrid('<div>content</div>', {
          className: 'custom-grid',
        });

        expect(result).toContain('custom-grid');
      });
    });

    describe('box', () => {
      it('should create box with content', () => {
        const result = pairedShortcodes.box('Box content');

        expect(result).toContain('class="content-box');
        expect(result).toContain('Box content');
      });

      it('should include title when provided', () => {
        const result = pairedShortcodes.box('Content', { title: 'Box Title' });

        expect(result).toContain('<h3 class="content-box__title">Box Title</h3>');
      });

      it('should not include title element when not provided', () => {
        const result = pairedShortcodes.box('Content');

        expect(result).not.toContain('content-box__title');
      });

      it('should add a grid-column span when span is provided', () => {
        const result = pairedShortcodes.box('Content', { span: 2 });

        expect(result).toContain('style="grid-column: span 2;"');
      });

      it('should not add a span style by default', () => {
        const result = pairedShortcodes.box('Content');

        expect(result).not.toContain('grid-column');
      });

      it('should coerce span to a number (no injection)', () => {
        const result = pairedShortcodes.box('Content', { span: '2; color:red' });

        expect(result).not.toContain('color:red');
      });

      it('should include link when provided', () => {
        const result = pairedShortcodes.box('Content', {
          link: '/path',
          linkText: 'Click Here',
        });

        expect(result).toContain('href="/path"');
        expect(result).toContain('Click Here');
      });

      it('should use default link text', () => {
        const result = pairedShortcodes.box('Content', { link: '/path' });

        expect(result).toContain('Learn More');
      });

      it('should not include link when not provided', () => {
        const result = pairedShortcodes.box('Content');

        expect(result).not.toContain('content-box__link');
      });
    });

    describe('hero', () => {
      it('should create hero section with title and subtitle', () => {
        const result = pairedShortcodes.hero('', {
          title: 'Welcome',
          subtitle: 'A great site',
        });

        expect(result).toContain('class="hero');
        expect(result).toContain('<h2 class="hero__title">Welcome</h2>');
        expect(result).toContain('<p class="hero__subtitle">A great site</p>');
      });

      it('should honour a custom headingLevel', () => {
        const result = pairedShortcodes.hero.call({}, '', {
          title: 'Welcome',
          headingLevel: 1,
        });
        expect(result).toContain('<h1 class="hero__title">Welcome</h1>');
      });

      it('should include background image', () => {
        const result = pairedShortcodes.hero('', {
          background: '/images/hero.jpg',
        });

        expect(result).toContain("background-image: url('/images/hero.jpg')");
        expect(result).toContain('hero--overlay');
      });

      it('should not include overlay when disabled', () => {
        const result = pairedShortcodes.hero('', {
          background: '/images/hero.jpg',
          overlay: false,
        });

        expect(result).not.toContain('hero--overlay');
      });

      it('should use background color when no image', () => {
        const result = pairedShortcodes.hero('', {
          backgroundColor: '#333',
        });

        expect(result).toContain('background-color: #333');
      });

      it('should set alignment class', () => {
        const resultLeft = pairedShortcodes.hero('', { align: 'left' });
        const resultRight = pairedShortcodes.hero('', { align: 'right' });

        expect(resultLeft).toContain('hero--left');
        expect(resultRight).toContain('hero--right');
      });

      it('should set custom height', () => {
        const result = pairedShortcodes.hero('', { height: '80vh' });

        expect(result).toContain('--hero-height: 80vh');
      });

      it('should include content in actions div', () => {
        const result = pairedShortcodes.hero('<a href="#">Button</a>');

        expect(result).toContain('class="hero__actions"');
        expect(result).toContain('<a href="#">Button</a>');
      });
    });

    // Security tests - XSS prevention
    describe('security: XSS prevention', () => {
      it('contentGrid should escape className to prevent attribute injection', () => {
        const result = pairedShortcodes.contentGrid('<div>content</div>', {
          className: '" onmouseover="alert(1)',
        });

        // The output should have double quotes escaped so the attribute can't be broken out of
        // The &quot; prevents the class attribute from being closed prematurely
        expect(result).toContain('&quot;');
        // Ensure no unescaped double quote from className breaks the attribute
        expect(result).not.toMatch(/class="content-grid " onmouseover/);
      });

      it('box should reject javascript: protocol in link', () => {
        const result = pairedShortcodes.box('Content', {
          link: 'javascript:alert(1)',
          linkText: 'Click',
        });

        expect(result).not.toContain('javascript:');
      });

      it('heroButton should reject javascript: protocol in url', () => {
        const result = pairedShortcodes.heroButton('Click', {
          url: 'javascript:void(0)',
        });

        expect(result).not.toContain('javascript:');
      });

      it('hero should escape CSS injection in background', () => {
        const result = pairedShortcodes.hero('', {
          background: "'); background: url('data:text/html,<script>alert(1)</script>",
        });

        // The output should have the background value properly escaped
        expect(result).not.toContain('<script>');
      });

      it('box should escape HTML in title', () => {
        const result = pairedShortcodes.box('Content', {
          title: '<script>alert("xss")</script>',
        });

        expect(result).not.toContain('<script>alert');
      });

      it('hero should escape HTML in title and subtitle', () => {
        const result = pairedShortcodes.hero('', {
          title: '<img src=x onerror=alert(1)>',
          subtitle: '<script>alert(2)</script>',
        });

        expect(result).not.toContain('<img src=x');
        expect(result).toContain('&lt;img');
        expect(result).not.toContain('<script>alert');
      });

      it('box should reject data: protocol in link', () => {
        const result = pairedShortcodes.box('Content', {
          link: 'data:text/html,<script>alert(1)</script>',
        });

        expect(result).not.toContain('data:text/html');
      });
    });

    describe('heroButton', () => {
      it('should create button with default options', () => {
        const result = pairedShortcodes.heroButton('Click Me');

        expect(result).toContain('href="#"');
        expect(result).toContain('hero__button--primary');
        expect(result).toContain('Click Me');
      });

      it('should use custom URL', () => {
        const result = pairedShortcodes.heroButton('Click', { url: '/custom' });

        expect(result).toContain('href="/custom"');
      });

      it('should apply variant class', () => {
        const result = pairedShortcodes.heroButton('Click', { variant: 'secondary' });

        expect(result).toContain('hero__button--secondary');
      });

      it('should include custom className', () => {
        const result = pairedShortcodes.heroButton('Click', { className: 'special-btn' });

        expect(result).toContain('special-btn');
      });
    });
  });
});
