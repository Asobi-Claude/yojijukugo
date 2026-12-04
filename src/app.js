import { route } from './router.js';
import { h } from './lib/dom.js';
import * as home from './screens/home.js';
import * as word from './screens/detail.js';
import * as search from './screens/search.js';
import * as log from './screens/log.js';

const root = document.getElementById('app');
const screens = { home, word, search, log };

const ICONS = {
  home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z',
  search: 'M11 5a6 6 0 100 12 6 6 0 000-12zM20 20l-4.5-4.5',
  log: 'M6 4h12v16l-6-4-6 4z',
};
const tab = (href, key, label, current) => {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  p.setAttribute('d', ICONS[key]);
  svg.append(p);
  return h('a', { class: 'tab', href, 'aria-current': current ? 'page' : false }, svg, label);
};

let ctx = null;

function render() {
  const r = route();
  const screen = screens[r.name === 'notfound' ? 'home' : r.name];
  root.replaceChildren();
  if (!screen) {
    root.append(h('main', { class: 'screen' }, h('div', { class: 'empty' }, 'この画面はまだありません。'), h('a', { class: 'btn', href: '#/' }, 'ホームへ')));
    return;
  }
  const main = h('main', { class: r.name === 'word' ? 'screen no-tabs' : 'screen' });
  root.append(main);
  screen.render(main, ctx, r);
  if (r.name !== 'word') {
    root.append(
      h('nav', { class: 'tabbar', 'aria-label': 'メイン' },
        tab('#/', 'home', 'ホーム', r.name === 'home'),
        tab('#/search', 'search', 'さがす', r.name === 'search'),
        tab('#/log', 'log', '記録', r.name === 'log'))
    );
  }
  window.scrollTo(0, 0);
}

async function boot() {
  try {
    const [index, list] = await Promise.all([
      fetch('data/index.json').then((x) => x.json()),
      fetch('data/words.json').then((x) => x.json()),
    ]);
    ctx = { index, words: new Map(list.map((w) => [w.id, w])) };
  } catch {
    root.append(h('main', { class: 'screen' }, h('div', { class: 'empty' }, 'データを読み込めませんでした。通信を確認して、もう一度開いてください。')));
    return;
  }
  addEventListener('hashchange', render);
  render();
}
boot();

if ('serviceWorker' in navigator) {
  addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
