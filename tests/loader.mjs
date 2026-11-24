export async function load(url, context, next) {
  const r = await next(url, context);
  if (url.includes('/src/') && r.source) r.source = String(r.source).replaceAll('import.meta.env', 'globalThis.__ENV');
  return r;
}
