---
name: verify
description: Build a small site with this theme and check the HTML before you commit. Use after any change to layouts, lib or features, as well as the unit tests.
---

# Verify a change to the theme

The unit tests render one block at a time. They never build a site. Layouts, partials, escaping and transforms only meet in a real build, so run one. It needs no screen and no network after `npm ci`.

Run every command from the repo root. The build goes in a temporary folder. Nothing lands in the working tree.

1. Run `npm ci`, then `npm run lint` and `npm test`.
2. Make the fixture. `$F` holds its path.

```bash
F=$(mktemp -d) && mkdir -p "$F/node_modules" "$F/content/posts"
for d in node_modules/* node_modules/.bin; do ln -s "$PWD/$d" "$F/node_modules/$(basename "$d")"; done
rm "$F/node_modules/@eleventy-plugin-themer" && mkdir "$F/node_modules/@eleventy-plugin-themer"
cp -r node_modules/@eleventy-plugin-themer/core "$F/node_modules/@eleventy-plugin-themer/"
mkdir "$F/node_modules/eleventy-theme-aurora"
cp -r lib layouts styles scripts features public theme.json package.json "$F/node_modules/eleventy-theme-aurora/"
echo '{"type":"module"}' > "$F/package.json"
```

3. Write the config and one post. The config follows the usage in `README.md`, plus the two plugins it needs. Change the post to hold what your change touches.

```bash
cat > "$F/eleventy.config.mjs" <<'EOF'
import { eleventyPluginThemer } from '@eleventy-plugin-themer/core';
import navigation from '@11ty/eleventy-navigation';
import syntaxHighlight from '@11ty/eleventy-plugin-syntaxhighlight';
export default async function (eleventyConfig) {
  eleventyConfig.addPlugin(navigation);
  eleventyConfig.addPlugin(syntaxHighlight);
  const { dir } = await eleventyPluginThemer(eleventyConfig, {
    theme: 'eleventy-theme-aurora', projectRoot: import.meta.dirname, input: 'content', output: '_site',
  });
  return { dir };
}
EOF
printf -- '---\ntitle: "Hi <b>x</b>"\nlayout: post.njk\ndate: 2026-01-01\ntags: [posts]\n---\nA [link](https://example.com/x).\n' > "$F/content/posts/hello.md"
```

4. Build, then read the page. Each `grep` must print a line. The title in `<title>` must show `&lt;b&gt;`.

```bash
(cd "$F" && npx eleventy) && P="$F/_site/posts/hello/index.html"
grep -o '<a [^>]*example.com[^>]*>' "$P"
grep -o '<title>[^<]*' "$P"
grep -o 'data-theme-toggle' "$P" | head -1
```

The first line must say `rel="noopener noreferrer"` and `class="external-link"`. Change the greps to match the part you changed.

5. Run the check that must fail. Point the post at a layout that does not exist.

```bash
sed -i 's/post.njk/nope.njk/' "$F/content/posts/hello.md"
(cd "$F" && npx eleventy) && echo "BAD: build passed"
```

The build must stop with `You’re trying to use a layout that does not exist`. If it prints `BAD`, the build is not checking layout names and the earlier steps prove less than they seem to. Undo with `sed -i 's/nope.njk/post.njk/' "$F/content/posts/hello.md"`.

6. Delete the fixture: `rm -rf "$F"`.

## Not covered

- CSS output. The build writes none, because `sass` and the Vite build are not installed here.
- The light and dark look. Check it by hand in a site that uses `@eleventy-plugin-themer/build-vite`.

A `fatal` line from `git` during a build is harmless. The fixture has no commits.
