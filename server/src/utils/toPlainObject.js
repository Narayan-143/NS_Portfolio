function isObjectId(value) {
  return value && typeof value === 'object' && value._bsontype === 'ObjectId' && typeof value.toHexString === 'function';
}

/**
 * Convert Mongoose documents/subdocuments and other nested values into detached
 * data objects. Plain and lean values are copied as well, so callers can safely
 * validate or edit the result without mutating the source document.
 */
export function toPlainObject(value, ancestors = new WeakSet()) {
  if (value == null || typeof value !== 'object') return value;
  if (value instanceof Date) return new Date(value.getTime());
  if (isObjectId(value)) return value.toHexString();
  if (Buffer.isBuffer(value)) return Buffer.from(value);
  if (ArrayBuffer.isView(value)) return new value.constructor(value);

  let source = value;
  if (typeof value.toObject === 'function') {
    source = value.toObject({
      getters: false,
      virtuals: false,
      transform: false,
      versionKey: false,
      minimize: false,
      flattenMaps: true,
      depopulate: false,
    });
    if (source == null || typeof source !== 'object') return source;
  }

  if (ancestors.has(source)) throw new TypeError('Portfolio data cannot contain circular references.');
  ancestors.add(source);
  try {
    if (Array.isArray(source)) return source.map((item) => toPlainObject(item, ancestors));
    if (source instanceof Map) {
      return Object.fromEntries([...source.entries()].map(([key, item]) => [String(key), toPlainObject(item, ancestors)]));
    }
    if (source instanceof Set) return [...source].map((item) => toPlainObject(item, ancestors));

    const plain = {};
    for (const key of Object.keys(source)) {
      plain[key] = toPlainObject(source[key], ancestors);
    }
    return plain;
  } finally {
    ancestors.delete(source);
  }
}
