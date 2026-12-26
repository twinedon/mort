import { DurableObject } from 'cloudflare:workers';

/* ---------- THE RULES OF HIS LIFE ----------
   Change these BEFORE the first deploy. After he is born they are fixed. */
const LIFE_DAYS = 30;          // how long he lives if nobody ever comes
const VISIT_COST_SECONDS = 10; // how much every visit takes away

// Other addresses of the same site that may spend his seconds.
const SITES = /^(dontvisitmort|dont-visit-mort|pleasedontvisitmort)\.(pages\.dev|vercel\.app)$/;

const LIFE = LIFE_DAYS * 864e5, COST = VISIT_COST_SECONDS * 1000;
const FLUSH = 2000;   // tell everyone the news at most this often
const SAVE = 10000;   // write to disk at most this often

export class Mort extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.news = []; this.dirty = false; this.flushing = false; this.savedAt = 0;
    ctx.blockConcurrencyWhile(async () => {
      this.s = await ctx.storage.get('life');
      if (!this.s) { this.s = { born: Date.now(), visits: 0, died: 0, last: '', by: {} }; await this.save(); }
      this.s.by ||= {};
    });
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
  }
  deathAt() { return this.s.born + LIFE - this.s.visits * COST; }
  async save() {
    this.savedAt = Date.now(); this.dirty = false;
    await this.ctx.storage.put('life', this.s);
    if (!this.s.died) await this.ctx.storage.setAlarm(Math.max(Date.now() + 50, this.deathAt()));
  }
  // Once he is dead nothing can bring him back.
  async check() {
    if (this.s.died || Date.now() < this.deathAt()) return;
    this.s.died = Date.now(); await this.save(); this.flush(true);
  }
  async alarm() { await this.check(); if (!this.s.died) await this.save(); }

  // One person counts once a day. Only a salted hash is kept, and it is dropped the next day.
  async isNew(ip) {
    const day = new Date().toISOString().slice(0, 10);
    if (this.day !== day) {
      let salt = await this.ctx.storage.get('salt');
      if (salt?.day !== day) {
        this.sql.exec('DROP TABLE IF EXISTS seen');
        salt = { day, v: crypto.randomUUID() }; await this.ctx.storage.put('salt', salt);
      }
      this.sql.exec('CREATE TABLE IF NOT EXISTS seen (h TEXT PRIMARY KEY) WITHOUT ROWID');
      this.day = day; this.salt = salt.v;
    }
    if (ip.includes(':')) ip = ip.split(':').slice(0, 4).join(':'); // one home, one IPv6 network
    const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(this.salt + ip));
    const h = btoa(String.fromCharCode(...new Uint8Array(b).slice(0, 12)));
    return this.sql.exec('INSERT OR IGNORE INTO seen (h) VALUES (?) RETURNING h', h).toArray().length > 0;
  }
  state(extra) {
    const { born, visits, died, last, by } = this.s, top = Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 5);
    return JSON.stringify({ born, visits, died, last, top, now: Date.now(), life: LIFE, cost: COST, watching: this.ctx.getWebSockets().length, ...extra });
  }
  flush(now) {
    const send = () => {
      this.flushing = false; const msg = this.state({ news: this.news.splice(0).slice(-3) });
      for (const w of this.ctx.getWebSockets()) try { w.send(msg); } catch { }
    };
    if (now) return send();
    if (this.flushing) return; this.flushing = true;
    setTimeout(async () => { send(); if (!this.dirty) return; if (Date.now() - this.savedAt > SAVE) await this.save(); else if (!this.saving) { this.saving = true; setTimeout(async () => { this.saving = false; await this.save(); }, SAVE); } }, FLUSH);
  }
  async fetch(req) {
    if (req.headers.get('Upgrade') !== 'websocket') return new Response(this.state(), { headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
    await this.check();
    let counted = false;
    if (!this.s.died) {
      counted = await this.isNew(req.headers.get('x-ip') || 'local');
      if (counted) {
        const c = req.headers.get('x-country') || '';
        this.s.visits++; this.dirty = true; this.s.last = c; if (c) this.s.by[c] = (this.s.by[c] || 0) + 1; this.news.push(c);
        if (Date.now() >= this.deathAt()) await this.check();
      }
    }
    const [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server); server.send(this.state({ counted, you: req.headers.get('x-country') || '', killer: counted && !!this.s.died }));
    if (!this.s.died) this.flush();
    return new Response(null, { status: 101, webSocket: client });
  }
  webSocketMessage() { }
  webSocketClose(ws, code) { try { ws.close(code === 1005 ? 1000 : code); } catch { } if (!this.s.died) this.flush(); }
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname !== '/api/life') return env.ASSETS.fetch(req);
    // Other sites may not spend his seconds for him.
    const o = req.headers.get('Origin'); if (o) { let h = ''; try { h = new URL(o).host; } catch { } if (h !== url.host && !SITES.test(h)) return new Response('no', { status: 403 }); }
    const h = new Headers(req.headers); h.set('x-ip', req.headers.get('CF-Connecting-IP') || 'local'); h.set('x-country', req.cf?.country || '');
    return env.MORT.get(env.MORT.idFromName('the only one')).fetch(new Request(req, { headers: h }));
  }
};
