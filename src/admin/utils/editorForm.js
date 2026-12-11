export function mergeEditorRecord(defaults = {}, savedRecord = {}, fields = []) {
  const merged = { ...(defaults || {}), ...(savedRecord || {}) };
  for (const field of fields) {
    if (field.type !== 'object') continue;
    const fallback = defaults?.[field.name];
    const saved = savedRecord?.[field.name];
    if (fallback === undefined && saved === undefined) continue;
    merged[field.name] = { ...(fallback && typeof fallback === 'object' ? fallback : {}), ...(saved && typeof saved === 'object' ? saved : {}) };
  }
  return merged;
}

const isRecord = (value) => value && typeof value === 'object' && !Array.isArray(value) &&
  (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null);

export function mergeDraftContent(saved = {}, changes = {}) {
  const merge = (current, update) => {
    if (!isRecord(current) || !isRecord(update)) return structuredClone(update);
    const result = structuredClone(current);
    for (const [key, value] of Object.entries(update)) {
      if (value === undefined) continue;
      result[key] = isRecord(value) && isRecord(current[key]) ? merge(current[key], value) : structuredClone(value);
    }
    return result;
  };
  return merge(saved || {}, changes || {});
}
