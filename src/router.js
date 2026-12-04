const safeDecode = (s) => {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
};

export function route(hash = globalThis.location?.hash ?? '') {
  const parts = hash.replace(/^#\/?/, '').split('/');
  const [head, ...rest] = parts;
  if (head === '' ) return { name: 'home' };
  if (head === 'word' && rest[0]) return { name: 'word', id: safeDecode(rest.join('/')) };
  if (head === 'search') return { name: 'search', q: safeDecode(rest.join('/')) };
  if (head === 'log') return { name: 'log' };
  return { name: 'notfound' };
}

export function navigate(hash) {
  location.hash = hash;
}
