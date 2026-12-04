const KEY = 'yoji.log.v1';
const isEntry = (e) =>
  e && typeof e === 'object' && Number.isFinite(e.readAt) && Number.isInteger(e.stage) && (e.due === null || Number.isFinite(e.due));

const clean = (obj) => {
  const out = {};
  if (obj && typeof obj === 'object' && !Array.isArray(obj)) {
    for (const [id, e] of Object.entries(obj)) if (isEntry(e)) out[id] = { readAt: e.readAt, stage: e.stage, due: e.due };
  }
  return out;
};

const defaultStorage = () => {
  try {
    return globalThis.localStorage;
  } catch {
    return undefined;
  }
};

export function loadLog(storage = defaultStorage()) {
  try {
    const raw = storage?.getItem(KEY);
    return raw ? clean(JSON.parse(raw)) : {};
  } catch {
    return {};
  }
}

export function saveLog(log, storage = defaultStorage()) {
  try {
    if (!storage) return false;
    storage.setItem(KEY, JSON.stringify(log));
    return true;
  } catch {
    return false;
  }
}

export const exportLog = (log) => JSON.stringify({ version: 1, log }, null, 2);

export function importLog(json) {
  let data;
  try {
    data = JSON.parse(json);
  } catch {
    return { ok: false, error: 'ファイルを読み取れませんでした。書き出したファイルを選んでください。' };
  }
  const src = data?.log;
  if (data?.version !== 1 || !src || typeof src !== 'object' || Array.isArray(src)) {
    return { ok: false, error: 'このアプリの記録ファイルではありません。' };
  }
  if (!Object.values(src).every(isEntry)) return { ok: false, error: '記録の形式が正しくありません。' };
  return { ok: true, log: clean(src) };
}

export function mergeLogs(current, incoming) {
  const log = { ...current };
  let added = 0;
  for (const [id, e] of Object.entries(incoming)) {
    if (!log[id]) {
      log[id] = e;
      added++;
    }
  }
  return { log, added };
}
