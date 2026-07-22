const publicBase = process.env.PUBLIC_URL || '';

export function publicUrl(path) {
  const cleanPath = String(path || '').startsWith('/') ? path : `/${path}`;
  return `${publicBase}${cleanPath}`;
}

export function hashRoute(path) {
  const cleanPath = String(path || '').startsWith('/') ? path : `/${path}`;
  return `${publicBase}/#${cleanPath}`;
}
