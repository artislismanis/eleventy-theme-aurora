/**
 * Auto-initializing version of the back-to-top bundle.
 *
 * Use this for simple opt-in via front matter with no customization needed.
 * This bundle auto-runs on page load with default configuration.
 *
 * For customization, import from index.js instead and call init() manually.
 *
 * Usage in front matter:
 *   ---
 *   title: My Post
 *   features: back-to-top
 *   ---
 *
 * `features` takes a string or a list, e.g. `features: [back-to-top, code-highlighting]`.
 */
import { init } from './index.js';

// Auto-initialize with default configuration
init();
