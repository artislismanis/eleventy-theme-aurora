# Review instructions

This theme is a drop-in swap for `theme-base`, and people install it from npm. A change that breaks that swap is always Important.

- The layout names, partials, CSS class names and config keys are a contract. A change to one needs a note that says it breaks the swap.
- The live build strips CSS it can't see in use. A class added by a script needs a place in the `safelist` in `theme.json`.
- Values from the config or front matter must be escaped before they reach the page.
- A shortcode returns its HTML on one line, or Markdown breaks it.
- Check each colour in light and dark, and each link in all its states.
- A claim about behaviour needs a file and a line as proof.
- Skip lockfiles and anything CI checks.
- Style and naming are a Nit. Report five of those at most.
