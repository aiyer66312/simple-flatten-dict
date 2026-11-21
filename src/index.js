
/**
 * Public entry point for simple-flatten-dict.
 *
 * Keeping the public surface in its own module makes the API stable even if the
 * internal structure of core.js changes. Consumers should import from here.
 */

export { flatten, unflatten } from './core.js';
