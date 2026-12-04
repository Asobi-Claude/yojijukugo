import { loadLog, saveLog } from './store.js';

let log = null;
export const getLog = () => (log ??= loadLog());
export function updateLog(next) {
  log = next;
  return saveLog(next);
}
