import fs from 'node:fs';
import { resolveDevToolsPortCandidates } from './constants.mjs';

export function discoverActivePort(opts = {}) {
  const override = Number(opts.port || opts.env?.AG_CDP_PORT || process.env.AG_CDP_PORT || 0);
  if (Number.isInteger(override) && override >= 1 && override <= 65535) {
    return override;
  }
  const candidates = resolveDevToolsPortCandidates(opts);
  for (const rawPath of candidates) {
    try {
      const filePath = rawPath;
      const st = fs.lstatSync(filePath);
      if (st.isSymbolicLink() || !st.isFile() || st.size <= 0 || st.size > 4096) continue;
      const text = fs.readFileSync(filePath, 'utf8');
      const lines = text.split(/\r?\n/);
      if (lines.length < 2) continue;
      if (!/^\d{1,5}$/.test(lines[0].trim())) continue;
      const port = Number(lines[0].trim());
      if (Number.isInteger(port) && port >= 1 && port <= 65535) {
        return port;
      }
    } catch {}
  }
  return null;
}

export function isEligibleTarget(target) {
  if (!target || target.type !== 'page' || !target.webSocketDebuggerUrl) return false;
  const url = String(target.url || '').trim();
  const title = String(target.title || '').trim();
  if (!url) return false;
  const lowUrl = url.toLowerCase();
  if (/^(?:devtools:\/\/|(?:data|about|chrome(?:-extension)?|edge|blob|plugin|agy-[a-z0-9-]+):)/.test(lowUrl)) {
    return false;
  }
  if (/^(?:untitled|launchpad)$/i.test(title) || /\/launchpad(?:\.html)?(?:[?#]|$)/i.test(lowUrl)) {
    return false;
  }
  let page;
  try { page = new URL(url); } catch { return false; }
  if (page.username || page.password) return false;
  const workbench = /\/workbench(?:[.-][a-z0-9_-]+)*\.html$/i.test(page.pathname);
  if (page.protocol === 'vscode-file:') return page.host === 'vscode-app' && workbench;
  if (page.protocol === 'app:') return workbench;
  if (page.protocol === 'file:') return !page.host && workbench;
  const match = /^(https?):\/\/(127\.0\.0\.1|localhost|\[::1\])(?::\d+)?(\/[^?#]*)?(?:[?#]|$)/i.exec(url);
  if (!match) return false;
  const pathname = (match[3] || '/').toLowerCase();
  if (/^\/(?:viewer(?:\/|$)|sandbox(?:\/|$)|stream(?:\/|$)|api(?:\/|$))/.test(pathname)) {
    return false;
  }
  if (/\bantigravity\b/i.test(title) || workbench) return true;
  if (pathname.startsWith('/c/')) return true;
  if (pathname !== '/') return false;
  if (!title || /^(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?$/i.test(title)) {
    return true;
  }
  return false;
}

export async function listPages(port, opts = {}) {
  const fetchImpl = opts.fetchImpl || globalThis.fetch;
  if (typeof fetchImpl !== 'function') return [];
  const timeoutMs = Math.max(500, Number(opts.timeoutMs) || 3000);
  const res = await fetchImpl(`http://127.0.0.1:${port}/json/list`, {
    redirect: 'error',
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) throw new Error('cdp_list_http_error');
  const targets = await res.json();
  if (!Array.isArray(targets)) throw new Error('invalid_cdp_list');
  return targets.filter(target => {
    if (!isEligibleTarget(target)) return false;
    try {
      const ws = new URL(target.webSocketDebuggerUrl);
      return ws.protocol === 'ws:' && !ws.username && !ws.password && !ws.hash && !ws.search
        && ['127.0.0.1', 'localhost', '[::1]'].includes(ws.hostname)
        && Number(ws.port || 80) === Number(port)
        && /^\/devtools\/page\/[^/]+$/.test(ws.pathname);
    } catch { return false; }
  });
}

export class CdpSession {
  constructor(ws, opts = {}) {
    const nowFn = typeof opts.now === 'function' ? opts.now : Date.now;
    this.ws = ws;
    this.nextId = 1;
    this.pending = new Map();
    this.listeners = new Map();
    this.closed = false;
    this.onClose = null;
    this._hbTimer = null;
    this._hbMissed = 0;
    this.lastActivityAt = nowFn();

    const handleMessage = (evt) => {
      let msg;
      try {
        const raw = typeof evt?.data === 'string' ? evt.data : String(evt?.data || '');
        msg = JSON.parse(raw);
      } catch {
        return;
      }
      if (msg.method) {
        this.lastActivityAt = nowFn();
        this._hbMissed = 0;
        const list = this.listeners.get(msg.method);
        if (list) {
          for (const cb of list) {
            try { cb(msg.params, msg.sessionId || null); } catch {}
          }
        }
        return;
      }
      const entry = msg.id && this.pending.get(msg.id);
      if (!entry) return;
      this.pending.delete(msg.id);
      clearTimeout(entry.timer);
      if (msg.error) {
        entry.reject(new Error(msg.error.message || JSON.stringify(msg.error)));
      } else {
        this.lastActivityAt = nowFn();
        this._hbMissed = 0;
        entry.resolve(msg.result);
      }
    };

    const markClosed = (reason) => {
      if (this.closed) return;
      this.closed = true;
      if (this._hbTimer) {
        clearInterval(this._hbTimer);
        this._hbTimer = null;
      }
      for (const entry of this.pending.values()) {
        clearTimeout(entry.timer);
        entry.reject(new Error(reason || 'CDP connection closed'));
      }
      this.pending.clear();
      this.listeners.clear();
      if (typeof this.onClose === 'function') {
        try { this.onClose(reason); } catch {}
      }
    };

    this.markClosed = markClosed;
    ws.addEventListener('message', handleMessage);
    ws.addEventListener('close', () => markClosed('CDP connection closed'));
    ws.addEventListener('error', () => this.close('CDP socket error'));

    const hbMs = Number(opts.heartbeatMs ?? 15_000);
    const idleSkipMs = Number(opts.heartbeatIdleSkipMs ?? Math.min(12_000, Math.floor(hbMs * 0.8)));
    if (hbMs > 0) {
      this._hbTimer = setInterval(() => {
        if (this.closed) return;
        if (idleSkipMs > 0 && nowFn() - this.lastActivityAt < idleSkipMs) {
          this._hbMissed = 0;
          return;
        }
        this.send('Runtime.evaluate', { expression: '1', returnByValue: true }, 3000)
          .then(() => { this._hbMissed = 0; })
          .catch(() => {
            this._hbMissed += 1;
            if (this._hbMissed >= 2) this.close();
          });
      }, hbMs);
      this._hbTimer?.unref?.();
    }
  }

  static connect(wsUrl, opts = {}) {
    const WebSocketImpl = opts.WebSocketImpl || globalThis.WebSocket;
    if (typeof WebSocketImpl !== 'function') {
      return Promise.reject(new Error('WebSocket unavailable in this runtime'));
    }
    const timeoutMs = Math.max(500, Number(opts.timeoutMs) || 3500);
    return new Promise((resolve, reject) => {
      let ws;
      try {
        ws = new WebSocketImpl(wsUrl);
      } catch (err) {
        reject(err);
        return;
      }
      let done = false;
      const fail = () => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        try { ws.close(); } catch {}
        reject(new Error('CDP connect failed'));
      };
      const timer = setTimeout(fail, timeoutMs);
      timer.unref?.();
      ws.addEventListener('open', () => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        resolve(new CdpSession(ws, opts));
      }, { once: true });
      ws.addEventListener('error', fail, { once: true });
      ws.addEventListener('close', fail, { once: true });
    });
  }

  send(method, params = {}, timeoutMs = 5000, sessionId = null) {
    if (this.closed) return Promise.reject(new Error('CDP connection closed'));
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`CDP ${method} timeout`));
      }, timeoutMs);
      timer?.unref?.();
      this.pending.set(id, { resolve, reject, timer });
      try {
        const msg = sessionId ? { id, method, params, sessionId } : { id, method, params };
        this.ws.send(JSON.stringify(msg));
      } catch (err) {
        clearTimeout(timer);
        this.pending.delete(id);
        reject(err);
      }
    });
  }

  onEvent(method, callback) {
    if (!method || typeof callback !== 'function') return () => {};
    if (!this.listeners.has(method)) this.listeners.set(method, []);
    const list = this.listeners.get(method);
    list.push(callback);
    return () => {
      const idx = list.indexOf(callback);
      if (idx >= 0) list.splice(idx, 1);
    };
  }

  close(reason = 'CDP connection closed') {
    if (this.closed) return;
    this.markClosed(reason);
    try { this.ws.close(); } catch { /* pending requests were already rejected */ }
  }
}
