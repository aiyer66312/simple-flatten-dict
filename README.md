# simple-flatten-dict

Flatten nested objects into single-level objects with separator-joined keys, and rebuild the nesting again.

```js
import { flatten, unflatten } from './src/index.js';

const nested = { user: { name: 'Ada', address: { city: 'London' } } };

flatten(nested);
// { 'user.name': 'Ada', 'user.address.city': 'London' }

unflatten({ 'user.name': 'Ada', 'user.address.city': 'London' });
// { user: { name: 'Ada', address: { city: 'London' } } }

flatten({ a: { b: 1 } }, { separator: '/' });
// { 'a/b': 1 }
```

`flatten(input, { separator })` returns a new object whose keys are the path to each leaf joined by `separator` (default `'.'`). `unflatten(flat, { separator })` is its inverse for any output of `flatten`.

## Why this exists

Config files, form libraries, and query-string parsers all want a flat map of dotted keys, but they disagree about how to flatten. This library makes one narrow choice: only plain objects are containers, and everything else is a leaf. Arrays stay whole, so `{ a: [1, 2] }` flattens to `{ a: [1, 2] }` rather than inventing `a.0` and `a.1`. That keeps the round-trip lossless for the values the library actually handles, at the cost of not supporting array indexing.

## The edge you will hit

The separator is used verbatim. If a key already contains the separator, flattening produces an ambiguous key and `unflatten` will not reconstruct the original object. For example, `flatten({ 'a.b': 1 })` yields `{ 'a.b': 1 }`, which unflattens to `{ a: { b: 1 } }`. No escaping is performed, because escaping would change the keys you see. If your keys may contain the separator, pick a separator that does not appear in them.

Empty objects are kept as leaves, so `{ a: {} }` round-trips to `{ a: {} }` rather than collapsing to `{}`.

## Performance

The window keeps a bounded buffer, so `push` is constant time and memory does not
grow with the length of the stream. `peak` and `trough` are linear in the window
size, which is the trade that keeps `push` cheap.

