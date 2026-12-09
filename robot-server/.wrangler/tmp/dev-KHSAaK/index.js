var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// src/index.js
var ORIGINS = [/^https:\/\/([a-z0-9-]+\.)?honam-games\.pages\.dev$/, /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/];
var src_default = {
  async fetch(req, env) {
    const url = new URL(req.url);
    const m = url.pathname.match(/^\/robot\/(\d{4})$/);
    if (m) {
      const origin = req.headers.get("Origin") || "";
      if (origin && !ORIGINS.some((r) => r.test(origin))) return new Response("forbidden", { status: 403 });
      if (req.headers.get("Upgrade") !== "websocket") return new Response("websocket only", { status: 426 });
      return env.ROBOT.get(env.ROBOT.idFromName(m[1])).fetch(req);
    }
    return new Response("ok", { headers: { "Access-Control-Allow-Origin": "*" } });
  }
};
var MAX_PLAYERS = 9;
var HIDE_SEC = 15;
var SEEK_SEC = 300;
var END_SEC = 12;
var AWAY_KEEP = 3e4;
var MAX_MISS = 3;
var SHOT_GAP = 1800;
var TICK_MS = 1e3 / 30;
var HOLD_MS = 5e3;
var ACTS = [
  "wrench",
  "panel",
  "wrench",
  "panel",
  "drop",
  "drop",
  "drop",
  "drop",
  "drop",
  "charge",
  "charge",
  "charge",
  "charge",
  "charge",
  "charge",
  "lift",
  "lift",
  "lift",
  "lift",
  "lift",
  "lift",
  "lift",
  "panel",
  "panel",
  "panel",
  "panel",
  "panel",
  "wrench",
  "scan",
  "panel",
  "wrench",
  "scan",
  "scan",
  "panel",
  "scan"
];
var POOL = [[9, 10, 11, 12, 13, 14], [22, 23, 24, 25, 26], [0, 1, 2, 3, 27, 28, 30, 31, 32, 34], null];
var clean = /* @__PURE__ */ __name((s) => String(s || "").replace(/[<>&"'`\\]/g, "").replace(/\s+/g, " ").trim().slice(0, 8), "clean");
var num = /* @__PURE__ */ __name((v, lim) => {
  v = +v;
  return Number.isFinite(v) ? Math.max(-lim, Math.min(lim, v)) : 0;
}, "num");
var rid = /* @__PURE__ */ __name(() => Math.random().toString(36).slice(2, 10), "rid");
var rnd = /* @__PURE__ */ __name((n) => Math.floor(Math.random() * n), "rnd");
var RobotRoom = class {
  static {
    __name(this, "RobotRoom");
  }
  constructor(state, env) {
    this.state = state;
    this.players = /* @__PURE__ */ new Map();
    this.phase = "lobby";
    this.endsAt = 0;
    this.round = 0;
    this.result = null;
    this.timer = null;
    this.code = "";
    this.seed = 1;
    this.startAt = 0;
    this.nbot = 20;
    this.need = 0;
    this.done = 0;
    this.inputs = [];
    this.dead = /* @__PURE__ */ new Set();
  }
  async fetch(req) {
    this.code = new URL(req.url).pathname.split("/").pop();
    const pair = new WebSocketPair(), ws = pair[1];
    ws.accept();
    ws.addEventListener("message", (e) => {
      try {
        this.onMsg(ws, e.data);
      } catch (err) {
      }
    });
    const bye = /* @__PURE__ */ __name(() => this.onClose(ws), "bye");
    ws.addEventListener("close", bye);
    ws.addEventListener("error", bye);
    return new Response(null, { status: 101, webSocket: pair[0] });
  }
  send(ws, o) {
    try {
      ws.send(JSON.stringify(o));
    } catch (e) {
    }
  }
  all(o, except) {
    const s = JSON.stringify(o);
    for (const p of this.players.values()) if (p.ws && p !== except) {
      try {
        p.ws.send(s);
      } catch (e) {
      }
    }
  }
  host() {
    for (const p of this.players.values()) if (p.host) return p;
    return null;
  }
  pick(p) {
    return { id: p.id, name: p.name, role: p.role, out: p.out, host: p.host, away: !p.ws, miss: p.miss, look: p.look, head: p.head, code: p.code, spawn: p.spawn };
  }
  full() {
    return {
      t: "room",
      code: this.code,
      phase: this.phase,
      endsAt: this.endsAt,
      now: Date.now(),
      round: this.round,
      result: this.result,
      seed: this.seed,
      startAt: this.startAt,
      nbot: this.nbot,
      need: this.need,
      done: this.done,
      players: [...this.players.values()].map((p) => this.pick(p))
    };
  }
  sendFull() {
    this.all(this.full());
  }
  curTick() {
    return Math.max(0, Math.floor((Date.now() - this.startAt) / TICK_MS));
  }
  input(o) {
    o.k = this.curTick() + 1;
    this.inputs.push(o);
    this.all({ t: "in", i: o });
  }
  playing() {
    return this.phase === "hide" || this.phase === "seek";
  }
  onMsg(ws, raw) {
    if (typeof raw !== "string" || raw.length > 2e3) return;
    const m = JSON.parse(raw);
    const me = ws._pid ? this.players.get(ws._pid) : null;
    if (m.t === "hello") return this.hello(ws, m);
    if (!me) return;
    me.seen = Date.now();
    switch (m.t) {
      case "p":
        if (me.out) return;
        me.x = num(m.x, 40);
        me.z = num(m.z, 40);
        me.r = num(m.r, 10);
        me.a = Math.max(0, Math.min(31, m.a | 0));
        break;
      case "claim": {
        const st = m.st | 0;
        if (!this.playing() || me.out || me.role === "watch" || st < 0 || st >= ACTS.length) return;
        this.release(me);
        me.claim = { st, at: Date.now() };
        this.input({ y: "c", s: st, c: me.code });
        break;
      }
      case "release":
        this.release(me);
        break;
      case "m":
        this.mission(me);
        break;
      case "shot":
        this.shot(me, m);
        break;
      case "start":
        if (!me.host || this.phase !== "lobby" && this.phase !== "end") return;
        this.start();
        break;
      case "ping":
        this.send(ws, { t: "pong", now: Date.now(), k: m.k });
        break;
    }
  }
  release(p) {
    if (!p.claim) return;
    if (this.playing()) this.input({ y: "r", s: p.claim.st, c: p.code });
    p.claim = null;
  }
  mission(p) {
    const c = p.claim;
    if (!c || !this.playing() || p.out) return;
    const held = Date.now() - c.at, act = ACTS[c.st];
    if (act === "lift") {
      if (held >= 1700) p.carry = true;
      return;
    }
    if (act === "drop") {
      if (held < 1100 || !p.carry) return;
      p.carry = false;
      if (p.role === "spy" && this.phase === "seek" && p.stage % 4 === 3) this.complete(p, c.st);
      return;
    }
    if (p.role === "spy" && this.phase === "seek" && p.stage % 4 < 3 && c.st === p.target && held >= HOLD_MS - 700) this.complete(p, c.st);
  }
  complete(p, st) {
    p.stage++;
    this.done++;
    this.all({ t: "prog", done: this.done, need: this.need, st });
    this.assign(p);
    if (this.done >= this.need) this.finish("spy", "done");
  }
  assign(p) {
    const pool = POOL[p.stage % 4];
    if (!pool) p.target = -1;
    else {
      const taken = new Set([...this.players.values()].filter((q) => q !== p && q.role === "spy").map((q) => q.target));
      let free = pool.filter((s) => !taken.has(s) && s !== p.target);
      if (!free.length) free = pool;
      p.target = free[rnd(free.length)];
    }
    if (p.ws) this.send(p.ws, { t: "mis", stage: p.stage, target: p.target });
  }
  shot(me, m) {
    if (me.role !== "guard" || this.phase !== "seek" || me.miss >= MAX_MISS) return;
    const now = Date.now();
    if (now - (me.sAt || 0) < SHOT_GAP) return;
    me.sAt = now;
    const o = { t: "shot", by: me.id, k: "x", fx: num(m.fx, 40), fy: num(m.fy, 20), fz: num(m.fz, 40), tx: num(m.tx, 60), ty: num(m.ty, 20), tz: num(m.tz, 60) };
    if (m.k === "p") {
      const tg = this.players.get(String(m.id));
      if (tg && tg.role === "spy" && !tg.out) {
        tg.out = true;
        this.release(tg);
        o.k = "p";
        o.id = tg.id;
      }
    } else if (m.k === "n") {
      const b = m.bot | 0;
      if (b >= 0 && b < this.nbot && !this.dead.has(b)) {
        this.dead.add(b);
        me.miss++;
        o.k = "n";
        o.bot = b;
        o.miss = me.miss;
        this.input({ y: "k", b });
      }
    }
    this.all(o);
    if (o.k !== "x") {
      this.checkEnd();
      if (this.playing()) this.sendFull();
    }
  }
  hello(ws, m) {
    let p = m.pid && this.players.get(String(m.pid));
    if (p) {
      if (p.ws && p.ws !== ws) {
        try {
          p.ws.close(4e3, "replaced");
        } catch (e) {
        }
      }
      p.ws = ws;
      p.name = clean(m.name) || p.name;
    } else {
      const live = [...this.players.values()];
      if (m.create && live.length) return this.reject(ws, "taken");
      if (!m.create && !live.length) return this.reject(ws, "none");
      if (live.length >= MAX_PLAYERS) return this.reject(ws, "full");
      let name = clean(m.name) || "\uCE5C\uAD6C";
      const names = new Set(live.map((q) => q.name));
      for (let i = 2; names.has(name); i++) name = clean(m.name).slice(0, 6) + i;
      p = {
        id: rid(),
        name,
        ws,
        host: !live.length,
        role: this.phase === "lobby" ? "spy" : "watch",
        out: false,
        miss: 0,
        look: 0,
        head: 0,
        code: 0,
        spawn: 0,
        x: 0,
        z: 0,
        r: 0,
        a: 0,
        stage: 0,
        target: -1,
        carry: false,
        claim: null,
        gTurns: 0
      };
      this.players.set(p.id, p);
    }
    p.seen = Date.now();
    p.awayAt = 0;
    ws._pid = p.id;
    this.send(ws, { t: "welcome", you: p.id });
    this.sendFull();
    if (this.phase !== "lobby") {
      this.send(ws, { t: "ins", list: this.inputs });
      if (p.role === "spy") this.send(ws, { t: "mis", stage: p.stage, target: p.target, carry: p.carry });
    }
    this.loop();
  }
  reject(ws, why) {
    this.send(ws, { t: "err", why });
    try {
      ws.close(4001, why);
    } catch (e) {
    }
  }
  onClose(ws) {
    const p = ws._pid && this.players.get(ws._pid);
    if (!p || p.ws !== ws) return;
    p.ws = null;
    p.awayAt = Date.now();
    this.release(p);
    this.checkEnd();
    this.sendFull();
  }
  start() {
    const list = [...this.players.values()].filter((p) => p.ws);
    if (list.length < 2) return;
    const nGuard = list.length >= 7 ? 2 : 1;
    const order = list.map((p) => ({ p, k: p.gTurns + Math.random() * 0.9 })).sort((a, b) => a.k - b.k).map((o) => o.p);
    const spawns = [...Array(12).keys()].sort(() => Math.random() - 0.5);
    let code = 100, gi = 0;
    for (const p of this.players.values()) {
      p.role = "watch";
      p.out = false;
      p.miss = 0;
      p.stage = 0;
      p.target = -1;
      p.carry = false;
      p.claim = null;
      p.a = 0;
    }
    order.forEach((p, i) => {
      p.role = i < nGuard ? "guard" : "spy";
      p.code = code++;
      p.look = rnd(6);
      p.head = rnd(3);
      p.spawn = p.role === "guard" ? gi++ : spawns.pop();
      if (p.role === "guard") p.gTurns++;
    });
    const spies = list.length - nGuard;
    this.nbot = spies <= 3 ? 20 : spies <= 5 ? 28 : 36;
    this.need = spies * 3 + 1;
    this.done = 0;
    this.seed = 1 + rnd(2147483e3);
    this.inputs = [];
    this.dead = /* @__PURE__ */ new Set();
    this.round++;
    this.result = null;
    this.startAt = Date.now() + 1200;
    this.setPhase("hide", HIDE_SEC);
    for (const p of this.players.values()) if (p.role === "spy") this.assign(p);
  }
  setPhase(ph, sec) {
    this.phase = ph;
    this.endsAt = sec ? Date.now() + sec * 1e3 : 0;
    this.sendFull();
  }
  checkEnd() {
    if (!this.playing()) return;
    const ps = [...this.players.values()];
    const spies = ps.filter((p) => p.role === "spy" && !p.out), guards = ps.filter((p) => p.role === "guard");
    if (!spies.length) this.finish("guard", "all");
    else if (!spies.some((p) => p.ws)) this.finish("guard", "gone");
    else if (!guards.some((p) => p.ws)) this.finish("spy", "gone");
    else if (guards.every((p) => p.miss >= MAX_MISS)) this.finish("spy", "miss");
  }
  finish(win, why) {
    if (this.phase === "end") return;
    this.result = { win, why: why || "time", spies: [...this.players.values()].filter((p) => p.role === "spy").map((p) => p.id) };
    this.setPhase("end", END_SEC);
  }
  loop() {
    if (!this.timer) this.timer = setInterval(() => this.tick(), 100);
  }
  tick() {
    const now = Date.now();
    let changed = false;
    for (const p of [...this.players.values()]) if (!p.ws && now - p.awayAt > AWAY_KEEP) {
      this.players.delete(p.id);
      changed = true;
    }
    if (!this.players.size) {
      clearInterval(this.timer);
      this.timer = null;
      this.phase = "lobby";
      return;
    }
    if (!this.host()) {
      const first = [...this.players.values()].find((p) => p.ws) || this.players.values().next().value;
      first.host = true;
      changed = true;
    }
    if (this.endsAt && now >= this.endsAt) {
      if (this.phase === "hide") this.setPhase("seek", SEEK_SEC);
      else if (this.phase === "seek") this.finish("spy", "time");
      else if (this.phase === "end") {
        for (const p of this.players.values()) {
          p.role = "spy";
          p.out = false;
          p.claim = null;
        }
        this.setPhase("lobby", 0);
      }
      changed = false;
    }
    if (changed) {
      this.checkEnd();
      this.sendFull();
    }
    if (this.phase === "lobby") return;
    const snap = [];
    for (const p of this.players.values()) if (p.role !== "watch") snap.push([p.id, +p.x.toFixed(2), +p.z.toFixed(2), +p.r.toFixed(2), p.a]);
    this.all({ t: "s", k: this.curTick(), p: snap });
  }
};

// ../../../../tmp/rbsrv/node_modules/wrangler/templates/middleware/middleware-ensure-req-body-drained.ts
var drainBody = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } finally {
    try {
      if (request.body !== null && !request.bodyUsed) {
        const reader = request.body.getReader();
        while (!(await reader.read()).done) {
        }
      }
    } catch (e) {
      console.error("Failed to drain the unused request body.", e);
    }
  }
}, "drainBody");
var middleware_ensure_req_body_drained_default = drainBody;

// ../../../../tmp/rbsrv/node_modules/wrangler/templates/middleware/middleware-miniflare3-json-error.ts
function reduceError(e) {
  return {
    name: e?.name,
    message: e?.message ?? String(e),
    stack: e?.stack,
    cause: e?.cause === void 0 ? void 0 : reduceError(e.cause)
  };
}
__name(reduceError, "reduceError");
var jsonError = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } catch (e) {
    const error = reduceError(e);
    const body = JSON.stringify(error);
    const headers = {
      "Content-Type": "application/json",
      "MF-Experimental-Error-Stack": "true"
    };
    const encoded = encodeURIComponent(body);
    if (encoded.length <= 8192) {
      headers["MF-Experimental-Error-Stack-Payload"] = encoded;
    }
    return new Response(body, { status: 500, headers });
  }
}, "jsonError");
var middleware_miniflare3_json_error_default = jsonError;

// .wrangler/tmp/bundle-nUc1tj/middleware-insertion-facade.js
var __INTERNAL_WRANGLER_MIDDLEWARE__ = [
  middleware_ensure_req_body_drained_default,
  middleware_miniflare3_json_error_default
];
var middleware_insertion_facade_default = src_default;

// ../../../../tmp/rbsrv/node_modules/wrangler/templates/middleware/common.ts
var __facade_middleware__ = [];
function __facade_register__(...args) {
  __facade_middleware__.push(...args.flat());
}
__name(__facade_register__, "__facade_register__");
function __facade_invokeChain__(request, env, ctx, dispatch, middlewareChain) {
  const [head, ...tail] = middlewareChain;
  const middlewareCtx = {
    dispatch,
    next(newRequest, newEnv) {
      return __facade_invokeChain__(newRequest, newEnv, ctx, dispatch, tail);
    }
  };
  return head(request, env, ctx, middlewareCtx);
}
__name(__facade_invokeChain__, "__facade_invokeChain__");
function __facade_invoke__(request, env, ctx, dispatch, finalMiddleware) {
  return __facade_invokeChain__(request, env, ctx, dispatch, [
    ...__facade_middleware__,
    finalMiddleware
  ]);
}
__name(__facade_invoke__, "__facade_invoke__");

// .wrangler/tmp/bundle-nUc1tj/middleware-loader.entry.ts
var __Facade_ScheduledController__ = class ___Facade_ScheduledController__ {
  constructor(scheduledTime, cron, noRetry) {
    this.scheduledTime = scheduledTime;
    this.cron = cron;
    this.#noRetry = noRetry;
  }
  scheduledTime;
  cron;
  static {
    __name(this, "__Facade_ScheduledController__");
  }
  #noRetry;
  noRetry() {
    if (!(this instanceof ___Facade_ScheduledController__)) {
      throw new TypeError("Illegal invocation");
    }
    this.#noRetry();
  }
};
function wrapExportedHandler(worker) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return worker;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  const fetchDispatcher = /* @__PURE__ */ __name(function(request, env, ctx) {
    if (worker.fetch === void 0) {
      throw new Error("Handler does not export a fetch() function.");
    }
    return worker.fetch(request, env, ctx);
  }, "fetchDispatcher");
  return {
    ...worker,
    fetch(request, env, ctx) {
      const dispatcher = /* @__PURE__ */ __name(function(type, init) {
        if (type === "scheduled" && worker.scheduled !== void 0) {
          const controller = new __Facade_ScheduledController__(
            Date.now(),
            init.cron ?? "",
            () => {
            }
          );
          return worker.scheduled(controller, env, ctx);
        }
      }, "dispatcher");
      return __facade_invoke__(request, env, ctx, dispatcher, fetchDispatcher);
    }
  };
}
__name(wrapExportedHandler, "wrapExportedHandler");
function wrapWorkerEntrypoint(klass) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return klass;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  return class extends klass {
    #fetchDispatcher = /* @__PURE__ */ __name((request, env, ctx) => {
      this.env = env;
      this.ctx = ctx;
      if (super.fetch === void 0) {
        throw new Error("Entrypoint class does not define a fetch() function.");
      }
      return super.fetch(request);
    }, "#fetchDispatcher");
    #dispatcher = /* @__PURE__ */ __name((type, init) => {
      if (type === "scheduled" && super.scheduled !== void 0) {
        const controller = new __Facade_ScheduledController__(
          Date.now(),
          init.cron ?? "",
          () => {
          }
        );
        return super.scheduled(controller);
      }
    }, "#dispatcher");
    fetch(request) {
      return __facade_invoke__(
        request,
        this.env,
        this.ctx,
        this.#dispatcher,
        this.#fetchDispatcher
      );
    }
  };
}
__name(wrapWorkerEntrypoint, "wrapWorkerEntrypoint");
var WRAPPED_ENTRY;
if (typeof middleware_insertion_facade_default === "object") {
  WRAPPED_ENTRY = wrapExportedHandler(middleware_insertion_facade_default);
} else if (typeof middleware_insertion_facade_default === "function") {
  WRAPPED_ENTRY = wrapWorkerEntrypoint(middleware_insertion_facade_default);
}
var middleware_loader_entry_default = WRAPPED_ENTRY;
export {
  RobotRoom,
  __INTERNAL_WRANGLER_MIDDLEWARE__,
  middleware_loader_entry_default as default
};
//# sourceMappingURL=index.js.map
