/**
 * Paper2Audio & Whiteboard Studio — Core Infrastructure (v15)
 * - Centralized error logging (replaces silent empty catch blocks)
 * - Lightweight IndexedDB storage helper (P2A_DB) with graceful in-memory fallback
 * - Hook registry (window.P2A_HOOKS) to reduce brittle monkey-patching
 * - Hardened fetch helper with AbortController timeout & retry on 429/5xx
 */
(function (global) {
  'use strict';

  // 1. Centralized Error Logger
  global._p2aErrorLog = global._p2aErrorLog || [];
  global.p2aLogError = function p2aLogError(scope, err, userMsg) {
    try {
      const msg = err && err.message ? err.message : String(err || 'Unknown error');
      const entry = { ts: new Date().toISOString(), scope: String(scope || 'app'), msg };
      global._p2aErrorLog.push(entry);
      if (global._p2aErrorLog.length > 100) global._p2aErrorLog.shift();
      if (typeof console !== 'undefined' && console.warn) {
        console.warn(`[P2A:${entry.scope}]`, msg, err || '');
      }
      if (userMsg && typeof global.showToast === 'function') {
        global.showToast(userMsg, 'warning');
      }
    } catch (_) {
      // Last-resort guard so error logging can never crash the app
    }
  };

  // 2. Hook Registry (gradual replacement for global monkey-patching)
  global.P2A_HOOKS = global.P2A_HOOKS || {
    runSceneDirector: null,
    buildScenesPost: null,
    renderFrame: null,
    syncEditor: null,
    drawHand: null
  };

  // 3. Lightweight IndexedDB Storage Helper with Graceful Fallback
  const DB_NAME = 'p2a_studio_db';
  const DB_VERSION = 1;
  const STORE_NAME = 'kv_cache';
  const memFallback = new Map();
  let dbPromise = null;

  function openDb() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve) => {
      try {
        if (!global.indexedDB) { resolve(null); return; }
        const req = global.indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = () => {
          try {
            const db = req.result;
            if (!db.objectStoreNames.contains(STORE_NAME)) {
              db.createObjectStore(STORE_NAME);
            }
          } catch (e) {
            global.p2aLogError('IndexedDB.upgrade', e);
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => {
          global.p2aLogError('IndexedDB.open', req.error);
          resolve(null);
        };
        req.onblocked = () => resolve(null);
      } catch (e) {
        global.p2aLogError('IndexedDB.init', e);
        resolve(null);
      }
    });
    return dbPromise;
  }

  global.P2A_DB = {
    async get(key) {
      const k = String(key);
      try {
        const db = await openDb();
        if (!db) return memFallback.has(k) ? memFallback.get(k) : null;
        return await new Promise((resolve) => {
          try {
            const tx = db.transaction(STORE_NAME, 'readonly');
            const req = tx.objectStore(STORE_NAME).get(k);
            req.onsuccess = () => resolve(req.result !== undefined ? req.result : null);
            req.onerror = () => {
              global.p2aLogError('IndexedDB.get', req.error);
              resolve(memFallback.has(k) ? memFallback.get(k) : null);
            };
          } catch (e) {
            global.p2aLogError('IndexedDB.getTx', e);
            resolve(memFallback.has(k) ? memFallback.get(k) : null);
          }
        });
      } catch (e) {
        global.p2aLogError('IndexedDB.getOuter', e);
        return memFallback.has(k) ? memFallback.get(k) : null;
      }
    },

    async set(key, value) {
      const k = String(key);
      memFallback.set(k, value);
      try {
        const db = await openDb();
        if (!db) return false;
        return await new Promise((resolve) => {
          try {
            const tx = db.transaction(STORE_NAME, 'readwrite');
            const req = tx.objectStore(STORE_NAME).put(value, k);
            req.onsuccess = () => resolve(true);
            req.onerror = () => {
              global.p2aLogError('IndexedDB.set', req.error, 'مساحة تخزين المتصفح غير كافية لحفظ الكاش الكبير.');
              resolve(false);
            };
          } catch (e) {
            global.p2aLogError('IndexedDB.setTx', e);
            resolve(false);
          }
        });
      } catch (e) {
        global.p2aLogError('IndexedDB.setOuter', e);
        return false;
      }
    },

    async del(key) {
      const k = String(key);
      memFallback.delete(k);
      try {
        const db = await openDb();
        if (!db) return false;
        return await new Promise((resolve) => {
          try {
            const tx = db.transaction(STORE_NAME, 'readwrite');
            const req = tx.objectStore(STORE_NAME).delete(k);
            req.onsuccess = () => resolve(true);
            req.onerror = () => resolve(false);
          } catch (e) {
            global.p2aLogError('IndexedDB.delTx', e);
            resolve(false);
          }
        });
      } catch (e) {
        global.p2aLogError('IndexedDB.delOuter', e);
        return false;
      }
    }
  };

  // 4. Hardened Fetch with AbortController Timeout & Retry (429 / 5xx)
  global.p2aFetchWithTimeout = async function p2aFetchWithTimeout(url, options, timeoutMs, retries) {
    const opts = Object.assign({}, options || {});
    const tMs = Math.max(2000, Number(timeoutMs) || 15000);
    const maxRetries = Math.max(0, Number(retries) || 1);
    let lastErr = null;
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timer = ctrl ? setTimeout(() => ctrl.abort(), tMs) : null;
      try {
        const res = await fetch(url, ctrl ? Object.assign({}, opts, { signal: ctrl.signal }) : opts);
        if (timer) clearTimeout(timer);
        if ((res.status === 429 || res.status >= 500) && attempt < maxRetries) {
          await new Promise((r) => setTimeout(r, 700 * (attempt + 1)));
          continue;
        }
        return res;
      } catch (err) {
        if (timer) clearTimeout(timer);
        lastErr = err;
        if (attempt < maxRetries) {
          await new Promise((r) => setTimeout(r, 600 * (attempt + 1)));
          continue;
        }
      }
    }
    throw lastErr || new Error('Network request failed');
  };
})(typeof window !== 'undefined' ? window : globalThis);
