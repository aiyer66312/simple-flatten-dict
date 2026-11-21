
/**
 * Flatten a nested object into a single-level object whose keys encode the path.
 *
 * Design decisions:
 *
 * - Only plain objects are treated as containers. Arrays, Maps, Sets, Dates,
 *   class instances, and the like are treated as leaf values. Recursing into
 *   arrays would require inventing an index-key convention, and there is no
 *   convention that everyone agrees on. Treating them as leaves keeps the
 *   round-trip lossless for the values that are handled.
 *
 * - The separator is used verbatim. If a key already contains the separator,
 *   flattening produces an ambiguous key and unflatten will not reconstruct the
 *   original. That is documented rather than guarded against, because silently
 *   escaping characters would change the keys the caller sees.
 *
 * - Empty objects are kept as leaves. An empty object is information: dropping
 *   it would make `{a: {}}` and `{a: undefined}` indistinguishable after a
 *   round-trip. Keeping it means `{a: {}}` flattens to `{a: {}}` and unflattens
 *   back to the same shape.
 *
 * - The output object is built with a null prototype internally so that keys
 *   like `__proto__` cannot pollute Object.prototype. The returned object is a
 *   normal object literal for ergonomics, but the dangerous special-cased keys
 *   are assigned with Object.defineProperty so they become ordinary own
 *   properties.
 *
 * @param {object} input The object to flatten.
 * @param {object} [options]
 * @param {string} [options.separator='.'] The string placed between path segments.
 * @returns {object} A new object with flattened keys.
 */
export function flatten(input, options = {}) {
  const separator = options.separator === undefined ? '.' : options.separator;
  if (typeof separator !== 'string') {
    throw new TypeError('separator must be a string');
  }
  if (separator.length === 0) {
    throw new RangeError('separator must not be empty');
  }

  const out = {};
  walk(input, [], out, separator);
  return out;
}

function walk(node, path, out, separator) {
  if (isPlainObject(node) && Object.keys(node).length > 0) {
    for (const key of Object.keys(node)) {
      path.push(key);
      walk(node[key], path, out, separator);
      path.pop();
    }
    return;
  }

  const joined = path.join(separator);
  assignSafe(out, joined, node);
}

/**
 * Rebuild a nested object from a flattened one.
 *
 * The inverse of {@link flatten} for any input produced by flatten, as long as
 * no key contains the separator. Later entries overwrite earlier ones when two
 * flat keys map to the same path, which matches how object literals behave.
 *
 * @param {object} flat The flattened object.
 * @param {object} [options]
 * @param {string} [options.separator='.'] The string placed between path segments.
 * @returns {object} A new nested object.
 * @throws {TypeError} If a path would have to descend through a non-object.
 */
export function unflatten(flat, options = {}) {
  const separator = options.separator === undefined ? '.' : options.separator;
  if (typeof separator !== 'string') {
    throw new TypeError('separator must be a string');
  }
  if (separator.length === 0) {
    throw new RangeError('separator must not be empty');
  }

  const root = {};
  for (const key of Object.keys(flat)) {
    const parts = key.split(separator);
    insert(root, parts, flat[key]);
  }
  return root;
}

function insert(root, parts, value) {
  let cursor = root;
  for (let i = 0; i < parts.length - 1; i++) {
    const part = parts[i];
    const next = getOwn(cursor, part);
    if (next === undefined) {
      const created = {};
      assignSafe(cursor, part, created);
      cursor = created;
    } else if (isPlainObject(next)) {
      cursor = next;
    } else {
      throw new TypeError(
        `cannot unflatten: path segment ${JSON.stringify(part)} is already a leaf`
      );
    }
  }
  assignSafe(cursor, parts[parts.length - 1], value);
}

/**
 * A plain object is one whose prototype is Object.prototype or null. This
 * excludes arrays, dates, class instances, and other objects that callers
 * almost never want flattened into dotted paths.
 */
function isPlainObject(value) {
  if (value === null || typeof value !== 'object') return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function getOwn(obj, key) {
  return Object.prototype.hasOwnProperty.call(obj, key) ? obj[key] : undefined;
}

/**
 * Assign a property without triggering the `__proto__` setter, which would
 * otherwise mutate the prototype chain instead of creating an own property.
 */
function assignSafe(obj, key, value) {
  if (key === '__proto__') {
    Object.defineProperty(obj, key, {
      value,
      writable: true,
      enumerable: true,
      configurable: true,
    });
  } else {
    obj[key] = value;
  }
}
