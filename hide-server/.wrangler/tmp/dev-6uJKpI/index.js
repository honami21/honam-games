var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// src/index.js
var ORIGINS = [/^https:\/\/([a-z0-9-]+\.)?honam-games\.pages\.dev$/, /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/];
var src_default = {
  async fetch(req, env) {
    const url = new URL(req.url);
    const m = url.pathname.match(/^\/hide\/(\d{4})$/);
    if (m) {
      const origin = req.headers.get("Origin") || "";
      if (origin && !ORIGINS.some((r) => r.test(origin))) return new Response("forbidden", { status: 403 });
      if (req.headers.get("Upgrade") !== "websocket") return new Response("websocket only", { status: 426 });
      return env.HIDE.get(env.HIDE.idFromName(m[1])).fetch(req);
    }
    return new Response("ok", { headers: { "Access-Control-Allow-Origin": "*" } });
  }
};
var MAX_PLAYERS = 12;
var HIDE_SEC = 50;
var SEEK_SEC = 180;
var END_SEC = 10;
var CATCH_DIST = 5;
var AWAY_KEEP = 3e4;
var PARTS = 6;
var clean = /* @__PURE__ */ __name((s) => String(s || "").replace(/[<>&"'`\\]/g, "").replace(/\s+/g, " ").trim().slice(0, 8), "clean");
var num = /* @__PURE__ */ __name((v, lim) => {
  v = +v;
  return Number.isFinite(v) ? Math.max(-lim, Math.min(lim, v)) : 0;
}, "num");
var rid = /* @__PURE__ */ __name(() => Math.random().toString(36).slice(2, 10), "rid");
var HideRoom = class {
  static {
    __name(this, "HideRoom");
  }
  constructor(state, env) {
    this.state = state;
    this.players = /* @__PURE__ */ new Map();
    this.phase = "lobby";
    this.endsAt = 0;
    this.seekers = 1;
    this.round = 0;
    this.result = null;
    this.timer = null;
    this.code = "";
  }
  async fetch(req) {
    const url = new URL(req.url);
    this.code = url.pathname.split("/").pop();
    const pair = new WebSocketPair();
    const ws = pair[1];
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
    return { id: p.id, name: p.name, role: p.role, found: p.found, by: p.by || "", host: p.host, away: !p.ws, c: p.c };
  }
  full() {
    return {
      t: "room",
      code: this.code,
      phase: this.phase,
      endsAt: this.endsAt,
      now: Date.now(),
      seekers: this.seekers,
      round: this.round,
      result: this.result,
      players: [...this.players.values()].map((p) => this.pick(p))
    };
  }
  sendFull() {
    this.all(this.full());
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
        me.x = num(m.x, 200);
        me.y = num(m.y, 50);
        me.z = num(m.z, 200);
        me.r = num(m.r, 10);
        me.m = m.m ? 1 : 0;
        break;
      case "paint":
        if (!Array.isArray(m.c) || m.c.length !== PARTS) return;
        me.c = m.c.map((v) => v >>> 0 & 16777215);
        this.all({ t: "paint", id: me.id, c: me.c }, me);
        break;
      case "opt":
        if (!me.host || this.phase !== "lobby") return;
        if (m.seekers === 1 || m.seekers === 2) this.seekers = m.seekers;
        this.sendFull();
        break;
      case "start":
        if (!me.host || this.phase !== "lobby" && this.phase !== "end") return;
        this.start();
        break;
      case "catch":
        this.tryCatch(me, this.players.get(String(m.id)));
        break;
      case "ping":
        this.send(ws, { t: "pong", now: Date.now(), k: m.k });
        break;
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
        role: this.phase === "lobby" ? "hide" : "watch",
        found: false,
        c: null,
        x: 0,
        y: 0,
        z: 0,
        r: 0,
        m: 0
      };
      if (Array.isArray(m.c) && m.c.length === PARTS) p.c = m.c.map((v) => v >>> 0 & 16777215);
      this.players.set(p.id, p);
    }
    p.seen = Date.now();
    p.awayAt = 0;
    ws._pid = p.id;
    this.send(ws, { t: "welcome", you: p.id });
    this.sendFull();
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
    this.sendFull();
  }
  start() {
    const list = [...this.players.values()].filter((p) => p.ws);
    if (list.length < 2) return;
    for (const p of this.players.values()) {
      p.role = "hide";
      p.found = false;
      p.by = "";
    }
    const n = Math.min(this.seekers, list.length - 1);
    const pool = list.slice();
    for (let i = 0; i < n; i++) pool.splice(Math.floor(Math.random() * pool.length), 1)[0].role = "seek";
    this.round++;
    this.result = null;
    this.setPhase("hide", HIDE_SEC);
  }
  setPhase(ph, sec) {
    this.phase = ph;
    this.endsAt = sec ? Date.now() + sec * 1e3 : 0;
    this.sendFull();
  }
  tryCatch(me, tg) {
    if (this.phase !== "seek" || !tg || me.role !== "seek" || tg.role !== "hide" || tg.found) return;
    const d = Math.hypot(me.x - tg.x, me.y - tg.y, me.z - tg.z);
    if (d > CATCH_DIST + 1.5) return;
    tg.found = true;
    tg.by = me.name;
    tg.role = "seek";
    this.all({ t: "caught", id: tg.id, by: me.id });
    this.checkEnd();
    this.sendFull();
  }
  hidersLeft() {
    return [...this.players.values()].filter((p) => p.role === "hide" && !p.found);
  }
  checkEnd() {
    if (this.phase !== "seek" && this.phase !== "hide") return;
    const left = this.hidersLeft();
    const seekers = [...this.players.values()].filter((p) => p.role === "seek" && p.ws);
    if (!left.length) this.finish("seek");
    else if (!seekers.length) this.finish("hide");
  }
  finish(win) {
    this.result = { win, left: this.hidersLeft().map((p) => p.id) };
    this.setPhase("end", END_SEC);
  }
  loop() {
    if (this.timer) return;
    this.timer = setInterval(() => this.tick(), 100);
  }
  tick() {
    const now = Date.now();
    let changed = false;
    for (const p of [...this.players.values()]) {
      if (!p.ws && now - p.awayAt > AWAY_KEEP) {
        this.players.delete(p.id);
        changed = true;
      }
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
      else if (this.phase === "seek") this.finish("hide");
      else if (this.phase === "end") {
        for (const p of this.players.values()) {
          p.role = "hide";
          p.found = false;
        }
        this.setPhase("lobby", 0);
      }
      changed = false;
    }
    if (changed) {
      this.checkEnd();
      this.sendFull();
    }
    if (this.phase === "lobby" && this.players.size) {
    }
    const snap = [];
    for (const p of this.players.values()) snap.push([p.id, +p.x.toFixed(2), +p.y.toFixed(2), +p.z.toFixed(2), +p.r.toFixed(2), p.m]);
    this.all({ t: "s", p: snap });
  }
};

// ../../../../tmp/claude-0/-home-user/eea5bdd9-801c-5ddc-b801-54f05e101d38/scratchpad/tools/node_modules/wrangler/templates/middleware/middleware-ensure-req-body-drained.ts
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

// ../../../../tmp/claude-0/-home-user/eea5bdd9-801c-5ddc-b801-54f05e101d38/scratchpad/tools/node_modules/wrangler/templates/middleware/middleware-miniflare3-json-error.ts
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

// .wrangler/tmp/bundle-wNwL9X/middleware-insertion-facade.js
var __INTERNAL_WRANGLER_MIDDLEWARE__ = [
  middleware_ensure_req_body_drained_default,
  middleware_miniflare3_json_error_default
];
var middleware_insertion_facade_default = src_default;

// ../../../../tmp/claude-0/-home-user/eea5bdd9-801c-5ddc-b801-54f05e101d38/scratchpad/tools/node_modules/wrangler/templates/middleware/common.ts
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

// .wrangler/tmp/bundle-wNwL9X/middleware-loader.entry.ts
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
  HideRoom,
  __INTERNAL_WRANGLER_MIDDLEWARE__,
  middleware_loader_entry_default as default
};
//# sourceMappingURL=index.js.map
