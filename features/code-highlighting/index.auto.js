/**
 * Auto-initializing version of code-highlighting bundle.
 *
 * Use this for simple opt-in via front matter with no customization needed.
 * This bundle auto-runs on page load with default configuration.
 *
 * For customization, import from code-highlighting.js instead and call init() manually.
 *
 * Usage in front matter:
 *   ---
 *   title: My Post
 *   features: code-highlighting
 *   ---
 *
 * `features` takes a string or a list, e.g. `features: [back-to-top, code-highlighting]`.
 */
import { init } from './index.js';

// Auto-initialize with default configuration
init();
