function validUrl(value) {
  if (!value) return true;
  try {
    const parsed = new URL(value, window.location.origin);
    return ['http:', 'https:'].includes(parsed.protocol) && !value.startsWith('//');
  } catch { return false; }
}

function validLocalPath(value) {
  return !value || (value.startsWith('/') && !value.startsWith('//') &&
    !value.includes('\\') && !value.split('/').includes('..'));
}

export function validateFields(fields, value, notify) {
  for (const field of fields) {
    const current = value?.[field.name];
    if (field.required && !['list', 'objectList', 'boolean'].includes(field.type) && (typeof current !== 'string' || !current.trim())) {
      notify(field.label + ' is required.', 'error');
      return false;
    }
    if (field.type === 'url' && !validUrl(current)) {
      notify(field.label + ' must be an http(s) URL or a local path.', 'error');
      return false;
    }
    if (field.type === 'path' && !validLocalPath(current)) {
      notify(field.label + ' must be a site-local path beginning with /.', 'error');
      return false;
    }
    const nestedFields = field.type === 'objectList' || field.type === 'object' ? field.fields : null;
    if (nestedFields) {
      const rows = field.type === 'objectList' ? (Array.isArray(current) ? current : []) : [current || {}];
      for (const row of rows) if (!validateFields(nestedFields, row, notify)) return false;
    }
  }
  return true;
}
