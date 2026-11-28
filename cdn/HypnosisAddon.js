// Erotic Chat Hypnosis Suite (ECHS) v1.24.1. Loaded at runtime by the installed loader;
// this file is not a userscript. Install https://raw.githubusercontent.com/Dwfreegethub/HypnosisAddon/main/HypnosisAddon.user.js
(() => {
  var __create = Object.create;
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getProtoOf = Object.getPrototypeOf;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __esm = (fn, res, err) => function __init() {
    if (err) throw err[0];
    try {
      return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
    } catch (e) {
      throw err = [e], e;
    }
  };
  var __commonJS = (cb, mod) => function __require() {
    try {
      return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
    } catch (e) {
      throw mod = 0, e;
    }
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
    // If the importer is in node compatibility mode or this is not an ESM
    // file that has been converted to a CommonJS file using a Babel-
    // compatible transform (i.e. "__esModule" has not been set), then set
    // "default" to the CommonJS "module.exports" for node compatibility.
    isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
    mod
  ));

  // src/log.ts
  function readDebugFlag() {
    try {
      return typeof localStorage !== "undefined" && localStorage.getItem(DEBUG_KEY) === "true";
    } catch {
      return false;
    }
  }
  function isDebugFlagOn() {
    return debugFlag;
  }
  function setDebugFlag(on) {
    debugFlag = on;
    try {
      localStorage.setItem(DEBUG_KEY, on ? "true" : "false");
      return true;
    } catch {
      return false;
    }
  }
  function isDebugLogging() {
    return debugFlag || inTestingRoom();
  }
  function log(...args) {
    if (!isDebugLogging()) return;
    console.debug(TAG, ...args);
  }
  function warn(...args) {
    console.warn(TAG, ...args);
  }
  function info(...args) {
    console.info(TAG, ...args);
  }
  function isTestingMode() {
    return FORCE_TESTING || inTestingRoom();
  }
  function isUnitTestBundle() {
    return FORCE_TESTING;
  }
  function inTestingRoom() {
    try {
      const name = typeof ChatRoomData !== "undefined" && ChatRoomData ? ChatRoomData.Name : null;
      return typeof name === "string" && name.trim().toLowerCase() === TESTING_ROOM;
    } catch {
      return false;
    }
  }
  function loadedFrom() {
    try {
      const s = typeof document !== "undefined" ? document.currentScript : null;
      return typeof s?.src === "string" ? s.src : "";
    } catch {
      return "";
    }
  }
  function channelLabel(src, localBuild) {
    return localBuild || DEV_CHANNEL_PATH.test(src) ? "D" : "";
  }
  var TAG, DEBUG_KEY, debugFlag, TESTING_ROOM, FORCE_TESTING, DEV_CHANNEL_PATH, RELEASE_SUFFIX;
  var init_log = __esm({
    "src/log.ts"() {
      TAG = "[HypnosisAddon]";
      DEBUG_KEY = "ECHS_DEBUG";
      debugFlag = readDebugFlag();
      TESTING_ROOM = "hypno testing";
      FORCE_TESTING = false;
      DEV_CHANNEL_PATH = /\/HypnosisAddon\/dev\//;
      RELEASE_SUFFIX = channelLabel(loadedFrom(), false) ? " D" : "";
    }
  });

  // node_modules/bondage-club-mod-sdk/dist/bcmodsdk.js
  var require_bcmodsdk = __commonJS({
    "node_modules/bondage-club-mod-sdk/dist/bcmodsdk.js"(exports) {
      var bcModSdk2 = (function() {
        "use strict";
        const o = "1.2.0";
        function e(o2) {
          alert("Mod ERROR:\n" + o2);
          const e2 = new Error(o2);
          throw console.error(e2), e2;
        }
        const t = new TextEncoder();
        function n(o2) {
          return !!o2 && "object" == typeof o2 && !Array.isArray(o2);
        }
        function r(o2) {
          const e2 = /* @__PURE__ */ new Set();
          return o2.filter(((o3) => !e2.has(o3) && e2.add(o3)));
        }
        const i = /* @__PURE__ */ new Map(), a = /* @__PURE__ */ new Set();
        function c(o2) {
          a.has(o2) || (a.add(o2), console.warn(o2));
        }
        function s(o2) {
          const e2 = [], t2 = /* @__PURE__ */ new Map(), n2 = /* @__PURE__ */ new Set();
          for (const r3 of f.values()) {
            const i3 = r3.patching.get(o2.name);
            if (i3) {
              e2.push(...i3.hooks);
              for (const [e3, a2] of i3.patches.entries()) t2.has(e3) && t2.get(e3) !== a2 && c(`ModSDK: Mod '${r3.name}' is patching function ${o2.name} with same pattern that is already applied by different mod, but with different pattern:
Pattern:
${e3}
Patch1:
${t2.get(e3) || ""}
Patch2:
${a2}`), t2.set(e3, a2), n2.add(r3.name);
            }
          }
          e2.sort(((o3, e3) => e3.priority - o3.priority));
          const r2 = (function(o3, e3) {
            if (0 === e3.size) return o3;
            let t3 = o3.toString().replaceAll("\r\n", "\n");
            for (const [n3, r3] of e3.entries()) t3.includes(n3) || c(`ModSDK: Patching ${o3.name}: Patch ${n3} not applied`), t3 = t3.replaceAll(n3, r3);
            return (0, eval)(`(${t3})`);
          })(o2.original, t2);
          let i2 = function(e3) {
            var t3, i3;
            const a2 = null === (i3 = (t3 = m.errorReporterHooks).hookChainExit) || void 0 === i3 ? void 0 : i3.call(t3, o2.name, n2), c2 = r2.apply(this, e3);
            return null == a2 || a2(), c2;
          };
          for (let t3 = e2.length - 1; t3 >= 0; t3--) {
            const n3 = e2[t3], r3 = i2;
            i2 = function(e3) {
              var t4, i3;
              const a2 = null === (i3 = (t4 = m.errorReporterHooks).hookEnter) || void 0 === i3 ? void 0 : i3.call(t4, o2.name, n3.mod), c2 = n3.hook.apply(this, [e3, (o3) => {
                if (1 !== arguments.length || !Array.isArray(e3)) throw new Error(`Mod ${n3.mod} failed to call next hook: Expected args to be array, got ${typeof o3}`);
                return r3.call(this, o3);
              }]);
              return null == a2 || a2(), c2;
            };
          }
          return { hooks: e2, patches: t2, patchesSources: n2, enter: i2, final: r2 };
        }
        function l(o2, e2 = false) {
          let r2 = i.get(o2);
          if (r2) e2 && (r2.precomputed = s(r2));
          else {
            let e3 = window;
            const a2 = o2.split(".");
            for (let t2 = 0; t2 < a2.length - 1; t2++) if (e3 = e3[a2[t2]], !n(e3)) throw new Error(`ModSDK: Function ${o2} to be patched not found; ${a2.slice(0, t2 + 1).join(".")} is not object`);
            const c2 = e3[a2[a2.length - 1]];
            if ("function" != typeof c2) throw new Error(`ModSDK: Function ${o2} to be patched not found`);
            const l2 = (function(o3) {
              let e4 = -1;
              for (const n2 of t.encode(o3)) {
                let o4 = 255 & (e4 ^ n2);
                for (let e5 = 0; e5 < 8; e5++) o4 = 1 & o4 ? -306674912 ^ o4 >>> 1 : o4 >>> 1;
                e4 = e4 >>> 8 ^ o4;
              }
              return ((-1 ^ e4) >>> 0).toString(16).padStart(8, "0").toUpperCase();
            })(c2.toString().replaceAll("\r\n", "\n")), d2 = { name: o2, original: c2, originalHash: l2 };
            r2 = Object.assign(Object.assign({}, d2), { precomputed: s(d2), router: () => {
            }, context: e3, contextProperty: a2[a2.length - 1] }), r2.router = /* @__PURE__ */ (function(o3) {
              return function(...e4) {
                return o3.precomputed.enter.apply(this, [e4]);
              };
            })(r2), i.set(o2, r2), e3[r2.contextProperty] = r2.router;
          }
          return r2;
        }
        function d() {
          for (const o2 of i.values()) o2.precomputed = s(o2);
        }
        function p() {
          const o2 = /* @__PURE__ */ new Map();
          for (const [e2, t2] of i) o2.set(e2, { name: e2, original: t2.original, originalHash: t2.originalHash, sdkEntrypoint: t2.router, currentEntrypoint: t2.context[t2.contextProperty], hookedByMods: r(t2.precomputed.hooks.map(((o3) => o3.mod))), patchedByMods: Array.from(t2.precomputed.patchesSources) });
          return o2;
        }
        const f = /* @__PURE__ */ new Map();
        function u(o2) {
          f.get(o2.name) !== o2 && e(`Failed to unload mod '${o2.name}': Not registered`), f.delete(o2.name), o2.loaded = false, d();
        }
        function g(o2, t2) {
          o2 && "object" == typeof o2 || e("Failed to register mod: Expected info object, got " + typeof o2), "string" == typeof o2.name && o2.name || e("Failed to register mod: Expected name to be non-empty string, got " + typeof o2.name);
          let r2 = `'${o2.name}'`;
          "string" == typeof o2.fullName && o2.fullName || e(`Failed to register mod ${r2}: Expected fullName to be non-empty string, got ${typeof o2.fullName}`), r2 = `'${o2.fullName} (${o2.name})'`, "string" != typeof o2.version && e(`Failed to register mod ${r2}: Expected version to be string, got ${typeof o2.version}`), o2.repository || (o2.repository = void 0), void 0 !== o2.repository && "string" != typeof o2.repository && e(`Failed to register mod ${r2}: Expected repository to be undefined or string, got ${typeof o2.version}`), null == t2 && (t2 = {}), t2 && "object" == typeof t2 || e(`Failed to register mod ${r2}: Expected options to be undefined or object, got ${typeof t2}`);
          const i2 = true === t2.allowReplace, a2 = f.get(o2.name);
          a2 && (a2.allowReplace && i2 || e(`Refusing to load mod ${r2}: it is already loaded and doesn't allow being replaced.
Was the mod loaded multiple times?`), u(a2));
          const c2 = (o3) => {
            let e2 = g2.patching.get(o3.name);
            return e2 || (e2 = { hooks: [], patches: /* @__PURE__ */ new Map() }, g2.patching.set(o3.name, e2)), e2;
          }, s2 = (o3, t3) => (...n2) => {
            var i3, a3;
            const c3 = null === (a3 = (i3 = m.errorReporterHooks).apiEndpointEnter) || void 0 === a3 ? void 0 : a3.call(i3, o3, g2.name);
            g2.loaded || e(`Mod ${r2} attempted to call SDK function after being unloaded`);
            const s3 = t3(...n2);
            return null == c3 || c3(), s3;
          }, p2 = { unload: s2("unload", (() => u(g2))), hookFunction: s2("hookFunction", ((o3, t3, n2) => {
            "string" == typeof o3 && o3 || e(`Mod ${r2} failed to patch a function: Expected function name string, got ${typeof o3}`);
            const i3 = l(o3), a3 = c2(i3);
            "number" != typeof t3 && e(`Mod ${r2} failed to hook function '${o3}': Expected priority number, got ${typeof t3}`), "function" != typeof n2 && e(`Mod ${r2} failed to hook function '${o3}': Expected hook function, got ${typeof n2}`);
            const s3 = { mod: g2.name, priority: t3, hook: n2 };
            return a3.hooks.push(s3), d(), () => {
              const o4 = a3.hooks.indexOf(s3);
              o4 >= 0 && (a3.hooks.splice(o4, 1), d());
            };
          })), patchFunction: s2("patchFunction", ((o3, t3) => {
            "string" == typeof o3 && o3 || e(`Mod ${r2} failed to patch a function: Expected function name string, got ${typeof o3}`);
            const i3 = l(o3), a3 = c2(i3);
            n(t3) || e(`Mod ${r2} failed to patch function '${o3}': Expected patches object, got ${typeof t3}`);
            for (const [n2, i4] of Object.entries(t3)) "string" == typeof i4 ? a3.patches.set(n2, i4) : null === i4 ? a3.patches.delete(n2) : e(`Mod ${r2} failed to patch function '${o3}': Invalid format of patch '${n2}'`);
            d();
          })), removePatches: s2("removePatches", ((o3) => {
            "string" == typeof o3 && o3 || e(`Mod ${r2} failed to patch a function: Expected function name string, got ${typeof o3}`);
            const t3 = l(o3);
            c2(t3).patches.clear(), d();
          })), callOriginal: s2("callOriginal", ((o3, t3, n2) => {
            "string" == typeof o3 && o3 || e(`Mod ${r2} failed to call a function: Expected function name string, got ${typeof o3}`);
            const i3 = l(o3);
            return Array.isArray(t3) || e(`Mod ${r2} failed to call a function: Expected args array, got ${typeof t3}`), i3.original.apply(null != n2 ? n2 : globalThis, t3);
          })), getOriginalHash: s2("getOriginalHash", ((o3) => {
            "string" == typeof o3 && o3 || e(`Mod ${r2} failed to get hash: Expected function name string, got ${typeof o3}`);
            return l(o3).originalHash;
          })) }, g2 = { name: o2.name, fullName: o2.fullName, version: o2.version, repository: o2.repository, allowReplace: i2, api: p2, loaded: true, patching: /* @__PURE__ */ new Map() };
          return f.set(o2.name, g2), Object.freeze(p2);
        }
        function h() {
          const o2 = [];
          for (const e2 of f.values()) o2.push({ name: e2.name, fullName: e2.fullName, version: e2.version, repository: e2.repository });
          return o2;
        }
        let m;
        const y = void 0 === window.bcModSdk ? window.bcModSdk = (function() {
          const e2 = { version: o, apiVersion: 1, registerMod: g, getModsInfo: h, getPatchingInfo: p, errorReporterHooks: Object.seal({ apiEndpointEnter: null, hookEnter: null, hookChainExit: null }) };
          return m = e2, Object.freeze(e2);
        })() : (n(window.bcModSdk) || e("Failed to init Mod SDK: Name already in use"), 1 !== window.bcModSdk.apiVersion && e(`Failed to init Mod SDK: Different version already loaded ('1.2.0' vs '${window.bcModSdk.version}')`), window.bcModSdk.version !== o && alert(`Mod SDK warning: Loading different but compatible versions ('1.2.0' vs '${window.bcModSdk.version}')
One of mods you are using is using an old version of SDK. It will work for now but please inform author to update`), window.bcModSdk);
        return "undefined" != typeof exports && (Object.defineProperty(exports, "__esModule", { value: true }), exports.default = y), y;
      })();
    }
  });

  // src/notify.ts
  function setRoomVoice(fn) {
    roomVoice = fn;
  }
  function tellPlayer(message) {
    if (typeof ChatRoomSendLocal !== "function") return;
    ChatRoomSendLocal(`[${message}]`);
  }
  function tellRoom(message) {
    if (!roomVoice()) return;
    if (typeof ChatRoomSendEmote !== "function" || typeof ServerPlayerIsInChatRoom !== "function") return;
    if (!ServerPlayerIsInChatRoom()) return;
    noteRoomLine(message);
    try {
      ChatRoomSendEmote(`**${message}`);
    } catch (err) {
      warn("could not emote to the room:", err);
    }
  }
  function noteRoomLine(message) {
    const now = Date.now();
    while (pendingLines.length && (now - pendingLines[0].at > PENDING_MS || pendingLines.length > 20)) pendingLines.shift();
    pendingLines.push({ line: `**${message}`.trim(), at: now });
  }
  function fixRoomLine(content) {
    if (typeof content !== "string") return content;
    const i = pendingLines.findIndex((p) => p.line === content.trim() || p.line.slice(1) === content.trim());
    if (i < 0) return content;
    pendingLines.splice(i, 1);
    if (!content.startsWith("**")) return content;
    log("room line: another add-on skipped BC's star strip; took the extra '*' off");
    return content.slice(1);
  }
  function installRoomLineGuard(modApi2) {
    modApi2.hookFunction("ServerSend", 1e3, (args, next) => {
      const [type, data] = args;
      if (type !== "ChatRoomChat" || data?.Type !== "Emote" || typeof data?.Content !== "string") return next(args);
      const fixed = fixRoomLine(data.Content);
      return fixed === data.Content ? next(args) : next([type, { ...data, Content: fixed }]);
    });
  }
  function pronouns() {
    const name = typeof Player?.GetPronouns === "function" ? Player.GetPronouns() : void 0;
    return PRONOUNS[name] ?? PRONOUNS.TheyThem;
  }
  function fillTokens(template) {
    const p = pronouns();
    return template.replace(/\{name\}/g, String(Player?.Nickname || Player?.Name || "Someone")).replace(/\{their\}/g, p.their).replace(/\{them\}/g, p.them).replace(/\{themselves\}/g, p.themselves);
  }
  var roomVoice, pendingLines, PENDING_MS, PRONOUNS;
  var init_notify = __esm({
    "src/notify.ts"() {
      init_log();
      roomVoice = () => true;
      pendingLines = [];
      PENDING_MS = 1e4;
      PRONOUNS = {
        SheHer: { their: "her", them: "her", themselves: "herself" },
        HeHim: { their: "his", them: "him", themselves: "himself" },
        TheyThem: { their: "their", them: "them", themselves: "themselves" },
        ItIt: { their: "its", them: "it", themselves: "itself" }
      };
    }
  });

  // src/messaging.ts
  function registerHiddenHandler(type, handler) {
    handlers.set(type, handler);
  }
  function sendHiddenMessage(message, target) {
    ServerSend("ChatRoomChat", {
      Content: HIDDEN_TAG,
      Type: "Hidden",
      Target: target ?? null,
      Dictionary: [{ message }]
    });
  }
  function handleIncomingHidden(data) {
    if (data?.Type === "Hidden" && data?.Content === HIDDEN_TAG && typeof data?.Sender === "number") {
      const message = data?.Dictionary?.[0]?.message;
      if (!message) return true;
      const handler = handlers.get(message.type);
      if (handler) {
        try {
          handler(data.Sender, message);
        } catch (e) {
          warn(`the ${String(message.type)} handler failed:`, e);
        }
      } else {
        log(`hidden message from ${data.Sender}:`, message);
        tellPlayer(`hidden message from ${data.Sender}: ${JSON.stringify(message)}`);
      }
      return true;
    }
    return false;
  }
  var HIDDEN_TAG, handlers;
  var init_messaging = __esm({
    "src/messaging.ts"() {
      init_log();
      init_notify();
      HIDDEN_TAG = "HypnoMsg";
      handlers = /* @__PURE__ */ new Map();
    }
  });

  // src/see.ts
  function garmentSlots(word) {
    for (const [re, slots] of GARMENTS) if (re.test(word)) return slots;
    return null;
  }
  function matchStrip(rest) {
    if (/^(?:completely |totally |stark |entirely )?(?:naked|nude|undressed|bare|unclothed)\b/.test(rest)) return { kind: "strip", slots: "all" };
    if (/^(?:with nothing on|wearing nothing|without (?:any |your )?clothes)\b/.test(rest)) return { kind: "strip", slots: "all" };
    if (/^topless\b/.test(rest)) return { kind: "strip", slots: [...TOP, "Bra"] };
    if (/^bottomless\b/.test(rest)) return { kind: "strip", slots: [...BOTTOM, "Panties", "Garters"] };
    if (/^(?:in|wearing) (?:only |just |nothing but )?(?:your )?(?:underwear|lingerie)\b/.test(rest)) return { kind: "strip", slots: [...TOP, ...BOTTOM, "Gloves"] };
    const without = /^without (?:your |a |any )?(.+)$/.exec(rest);
    if (without) {
      const slots = [];
      for (const raw of without[1].split(/\s*(?:,|\band\b|\bor\b)\s*(?:your |a |any )?/)) {
        const word = raw.trim().replace(/\b(?:on|anymore|any more|now)$/, "").trim();
        if (!word) continue;
        const got = garmentSlots(word);
        if (!got) break;
        for (const s of got) if (!slots.includes(s)) slots.push(s);
      }
      if (slots.length) return { kind: "strip", slots };
    }
    return null;
  }
  function materialOf(word) {
    if (!word) return null;
    if (/^(?:rope|ropes|hemp|cord|cords|rope bindings)$/.test(word)) return "rope";
    if (/^(?:cuffs|handcuffs|shackles|irons|metal cuffs|steel cuffs)$/.test(word)) return "cuffs";
    if (/^(?:chains?|chain)$/.test(word)) return "chains";
    if (/^(?:tape|duct tape|duck tape)$/.test(word)) return "tape";
    if (/^(?:leather|straps|a ball gag|ball gag|a gag|gag|a blindfold|blindfold)$/.test(word)) return "leather";
    if (/^(?:cloth|a cloth|silk|a scarf|scarf)$/.test(word)) return "rope";
    return null;
  }
  function partOf(word) {
    if (/^(?:wrists?|arms?|hands?|elbows?)$/.test(word)) return "arms";
    if (/^(?:legs?|knees?|thighs?)$/.test(word)) return "legs";
    if (/^(?:ankles?|feet|foot)$/.test(word)) return "feet";
    if (/^(?:body|chest|torso|breasts)$/.test(word)) return "torso";
    if (/^(?:mouth|lips)$/.test(word)) return "mouth";
    if (/^(?:eyes)$/.test(word)) return "eyes";
    return null;
  }
  function ghostsFor(material, parts) {
    const out = [];
    for (const p of parts) {
      const g = MATERIAL_ASSETS[material][p] ?? (p === "mouth" || p === "eyes" ? MATERIAL_ASSETS.leather[p] : MATERIAL_ASSETS.rope[p === "torso" ? "torso" : p]);
      if (g && !out.some((o) => o.group === g.group)) out.push(g);
    }
    return out;
  }
  function partsIn(text2) {
    const parts = [];
    for (const m of text2.matchAll(new RegExp(String.raw`\b${PART_WORDS}\b`, "g"))) {
      const p = partOf(m[0]);
      if (p && !parts.includes(p)) parts.push(p);
    }
    return parts;
  }
  function matchBind(line, rest) {
    if (rest !== null) {
      const m = new RegExp(String.raw`^(?:all )?(tied up|tied|bound|trussed up|cuffed|handcuffed|shackled|chained(?: up)?|taped(?: up)?|gagged|blindfolded)(?: (?:in|with) (${MATERIAL_WORDS}))?(?: and (gagged|blindfolded))?\b`).exec(rest);
      if (m) {
        const verb = m[1].replace(/ up$/, "");
        const mat = materialOf(m[2]) ?? VERB_MATERIAL[verb] ?? (verb === "gagged" || verb === "blindfolded" ? "leather" : "rope");
        let parts = verb === "gagged" ? ["mouth"] : verb === "blindfolded" ? ["eyes"] : verb === "cuffed" || verb === "handcuffed" || verb === "shackled" || verb === "chained" ? ["arms", "feet"] : ["arms", "legs", "feet"];
        if (m[3]) parts = [...parts, m[3] === "gagged" ? "mouth" : "eyes"];
        const ghosts = ghostsFor(mat, parts);
        if (m[3] && mat !== "leather" && mat !== "rope" && mat !== "tape") {
          const extra = MATERIAL_ASSETS.leather[m[3] === "gagged" ? "mouth" : "eyes"];
          if (!ghosts.some((g) => g.group === extra.group)) ghosts.push(extra);
        }
        return ghosts.length ? { kind: "bind", ghosts } : null;
      }
      const withParts = new RegExp(String.raw`^with ((?:your )?${PART_WORDS}(?:(?:,| and) (?:your )?${PART_WORDS})*) (tied|bound|cuffed|chained|taped)(?: (?:together|up|behind your back))?(?: (?:in|with) (${MATERIAL_WORDS}))?\b`).exec(rest);
      if (withParts) {
        const mat = materialOf(withParts[3]) ?? VERB_MATERIAL[withParts[2]] ?? "rope";
        const ghosts = ghostsFor(mat, partsIn(withParts[1]));
        return ghosts.length ? { kind: "bind", ghosts } : null;
      }
    }
    const yours = new RegExp(String.raw`\byour (${PART_WORDS}(?:(?:,| and) (?:your )?${PART_WORDS})*) (?:are|is) (?:now |all )?(tied|bound|cuffed|chained|taped)(?: (?:together|up|tight|tightly|behind your back))?(?: (?:in|with) (${MATERIAL_WORDS}))?\b`).exec(line);
    if (yours) {
      const mat = materialOf(yours[3]) ?? VERB_MATERIAL[yours[2]] ?? "rope";
      const ghosts = ghostsFor(mat, partsIn(yours[1]));
      return ghosts.length ? { kind: "bind", ghosts } : null;
    }
    const onYou = new RegExp(String.raw`\byou (?:can |now )?see (?:the |some )?(${MATERIAL_WORDS}) (?:on|around|over|in) (your ${PART_WORDS}(?:(?:,| and) (?:your )?${PART_WORDS})*)\b`).exec(line);
    if (onYou) {
      const mat = materialOf(onYou[1]) ?? "rope";
      const ghosts = ghostsFor(mat, partsIn(onYou[2]));
      return ghosts.length ? { kind: "bind", ghosts } : null;
    }
    const youAre = new RegExp(String.raw`\byou are (?:now )?(?:tied up|tied|bound|trussed up)(?: tightly| tight)? (?:in|with) (${MATERIAL_WORDS})\b`).exec(line);
    if (youAre) {
      const mat = materialOf(youAre[1]) ?? "rope";
      const ghosts = ghostsFor(mat, ["arms", "legs", "feet"]);
      return ghosts.length ? { kind: "bind", ghosts } : null;
    }
    return null;
  }
  function matchSeeIllusion(content) {
    const line = content.toLowerCase().replace(/[.!?]+$/, "").trim();
    if (/\byou (?:can |will |now )?see yourself (?:again|as you (?:really |actually )?are|properly|clearly|dressed|untied|free|unbound)\b/.test(line)) return null;
    if (/\b(?:not|never|don't|do not|cannot|can't|won't)\b[^,]*\bsee\b/.test(line)) return null;
    const lead = SEE_LEAD.exec(line);
    const rest = lead ? lead[1].trim() : null;
    if (rest !== null) {
      const s = matchStrip(rest);
      if (s) return s;
    }
    const look = LOOK_LEAD.exec(line);
    if (look) {
      const s = matchStrip(look[1].trim());
      if (s) return s;
    }
    return matchBind(line, rest);
  }
  function matchSeeRelease(content) {
    const line = content.toLowerCase();
    if (/\bthe (?:ropes?|cuffs|chains|tape|gag|blindfold|bonds|bindings|restraints) (?:is|are) gone\b/.test(line)) return "bind";
    if (/\byou (?:can |now )?see yourself (?:untied|unbound|free|ungagged)\b/.test(line)) return "bind";
    if (/\byou (?:see|notice|realise|realize) (?:that )?you are (?:not tied|untied|not bound|unbound|free)\b/.test(line)) return "bind";
    if (/\byou (?:can |now )?see yourself (?:dressed|clothed)(?: again)?\b/.test(line)) return "strip";
    if (/\byou (?:see|notice|realise|realize) (?:that )?you are (?:not naked|dressed|clothed)\b/.test(line)) return "strip";
    if (/\byour clothes are back\b/.test(line)) return "strip";
    return null;
  }
  function seeActionId(s) {
    if (s.kind === "strip") return s.slots === "all" ? `${SEE_PREFIX}naked` : `${SEE_PREFIX}off:${s.slots.join("+")}`;
    const rec = (g) => g.record && Object.keys(g.record).length ? `~${Object.entries(g.record).map(([k, v]) => `${k}=${v}`).join(",")}` : "";
    return `${SEE_PREFIX}bound:${s.ghosts.map((g) => `${g.group}/${g.asset}${rec(g)}`).join("+")}`;
  }
  function parseSeeId(id) {
    if (!id.startsWith(SEE_PREFIX)) return null;
    const body2 = id.slice(SEE_PREFIX.length);
    if (body2 === "naked") return { kind: "strip", slots: "all" };
    if (body2.startsWith("off:")) {
      const slots = body2.slice(4).split("+").filter((s) => /^\w+$/.test(s));
      return slots.length ? { kind: "strip", slots } : null;
    }
    if (body2.startsWith("bound:")) {
      const ghosts = body2.slice(6).split("+").map((p) => {
        const [main, rec] = p.split("~");
        const [group, asset] = main.split("/");
        if (!group || !asset || !/^Item\w+$/.test(group) || !/^\w+$/.test(asset)) return null;
        const record = {};
        for (const kv of (rec ?? "").split(",")) {
          const m = /^(\w+)=(\d{1,3})$/.exec(kv);
          if (m) record[m[1]] = Number(m[2]);
        }
        return Object.keys(record).length ? { group, asset, record } : { group, asset };
      }).filter((g) => !!g);
      return ghosts.length ? { kind: "bind", ghosts } : null;
    }
    return null;
  }
  function describeSee(s) {
    if (s.kind === "strip") {
      if (s.slots === "all") return "you see yourself naked";
      const words = [...new Set(s.slots.map((x) => SLOT_WORDS[x] ?? x))];
      return `you see yourself without your ${words.join(", ")}`;
    }
    const byAsset = /* @__PURE__ */ new Map();
    for (const g of s.ghosts) {
      let w = ASSET_WORDS[g.asset];
      if (!w || g.record) {
        let desc = "";
        try {
          const a = typeof AssetGet === "function" ? AssetGet(typeof Player !== "undefined" && Player?.AssetFamily || "Female3DCG", g.group, g.asset) : null;
          if (typeof a?.Description === "string" && !a.Description.startsWith("MISSING")) desc = a.Description;
        } catch {
        }
        w = desc || w || g.asset.replace(/([a-z])([A-Z])/g, "$1 $2");
      }
      byAsset.set(w, [...byAsset.get(w) ?? [], GROUP_WORDS[g.group] ?? g.group.replace(/^Item/, "").toLowerCase()]);
    }
    return `you see ${[...byAsset].map(([w, parts]) => `${w} on your ${parts.join(" and ")}`).join(", ")}`;
  }
  function seeLine(s) {
    if (s.kind === "strip") return s.slots === "all" ? "You glance down at yourself, and there is nothing on you at all." : `You glance down: ${describeSee(s).replace(/^you see yourself /, "you're ")}.`;
    return `You look down and ${describeSee(s).replace(/^you see /, "see ")}, holding you.`;
  }
  var SEE_PREFIX, TOP, BOTTOM, GARMENTS, SEE_LEAD, LOOK_LEAD, MATERIAL_ASSETS, MATERIAL_WORDS, PART_WORDS, VERB_MATERIAL, SLOT_WORDS, GROUP_WORDS, ASSET_WORDS;
  var init_see = __esm({
    "src/see.ts"() {
      SEE_PREFIX = "see:";
      TOP = ["ClothOuter", "Cloth", "ClothAccessory", "Suit", "Corset"];
      BOTTOM = ["ClothLower", "SuitLower"];
      GARMENTS = [
        [/^(?:underwear|lingerie)$/, ["Bra", "Panties", "Garters"]],
        [/^(?:top|shirt|blouse|dress|clothes on top|sweater|jumper|t-?shirt)$/, ["ClothOuter", "Cloth", "ClothAccessory"]],
        [/^(?:jacket|coat|hoodie)$/, ["ClothOuter"]],
        [/^(?:skirt|pants|trousers|jeans|shorts|bottoms)$/, BOTTOM],
        [/^(?:bra)$/, ["Bra"]],
        [/^(?:panties|knickers|thong)$/, ["Panties"]],
        [/^(?:shoes|heels|boots)$/, ["Shoes"]],
        [/^(?:socks|stockings|tights)$/, ["Socks", "SocksLeft", "SocksRight"]],
        [/^(?:gloves)$/, ["Gloves"]],
        [/^(?:suit|bodysuit|leotard)$/, ["Suit", "SuitLower"]],
        [/^(?:corset)$/, ["Corset"]]
      ];
      SEE_LEAD = /\byou (?:can |will |now |suddenly )?see yourself (?:as )?(.+)$/;
      LOOK_LEAD = /\byou (?:look|appear) (.+?) to yourself\b/;
      MATERIAL_ASSETS = {
        rope: {
          arms: { group: "ItemArms", asset: "HempRope" },
          legs: { group: "ItemLegs", asset: "HempRope" },
          feet: { group: "ItemFeet", asset: "HempRope" },
          torso: { group: "ItemTorso", asset: "HempRopeHarness" },
          mouth: { group: "ItemMouth", asset: "ClothGag" },
          eyes: { group: "ItemHead", asset: "ClothBlindfold" }
        },
        cuffs: {
          arms: { group: "ItemArms", asset: "MetalCuffs" },
          legs: { group: "ItemLegs", asset: "LeatherLegCuffs" },
          feet: { group: "ItemFeet", asset: "SteelAnkleCuffs" }
        },
        chains: {
          arms: { group: "ItemArms", asset: "Chains" },
          legs: { group: "ItemLegs", asset: "Chains" },
          feet: { group: "ItemFeet", asset: "Chains" }
        },
        tape: {
          arms: { group: "ItemArms", asset: "DuctTape" },
          legs: { group: "ItemLegs", asset: "DuctTape" },
          feet: { group: "ItemFeet", asset: "DuctTape" },
          mouth: { group: "ItemMouth", asset: "DuctTape" },
          eyes: { group: "ItemHead", asset: "DuctTape" }
        },
        leather: {
          mouth: { group: "ItemMouth", asset: "BallGag" },
          eyes: { group: "ItemHead", asset: "LeatherBlindfold" }
        }
      };
      MATERIAL_WORDS = String.raw`(?:rope|ropes|hemp|cords?|cuffs|handcuffs|shackles|irons|metal cuffs|steel cuffs|chains?|tape|duct tape|leather|straps|cloth|silk|a scarf|a ball gag|ball gag|a gag|gag|a blindfold|blindfold)`;
      PART_WORDS = String.raw`(?:wrists?|arms?|hands?|elbows?|legs?|knees?|thighs?|ankles?|feet|body|chest|torso|mouth|eyes)`;
      VERB_MATERIAL = { cuffed: "cuffs", shackled: "cuffs", handcuffed: "cuffs", chained: "chains", taped: "tape" };
      SLOT_WORDS = {
        ClothOuter: "jacket",
        Cloth: "top",
        ClothAccessory: "top",
        Suit: "bodysuit",
        Corset: "corset",
        ClothLower: "skirt",
        SuitLower: "bodysuit",
        Bra: "bra",
        Panties: "panties",
        Garters: "garters",
        Shoes: "shoes",
        Socks: "socks",
        SocksLeft: "socks",
        SocksRight: "socks",
        Gloves: "gloves"
      };
      GROUP_WORDS = { ItemArms: "arms", ItemLegs: "legs", ItemFeet: "ankles", ItemTorso: "body", ItemMouth: "mouth", ItemHead: "eyes", ItemHands: "hands" };
      ASSET_WORDS = {
        HempRope: "rope",
        HempRopeHarness: "rope",
        MetalCuffs: "cuffs",
        LeatherLegCuffs: "cuffs",
        SteelAnkleCuffs: "cuffs",
        Chains: "chains",
        DuctTape: "tape",
        BallGag: "a gag",
        ClothGag: "a cloth gag",
        LeatherBlindfold: "a blindfold",
        ClothBlindfold: "a cloth blindfold"
      };
    }
  });

  // src/popup-items.ts
  function family() {
    return typeof Player !== "undefined" && Player?.AssetFamily || "Female3DCG";
  }
  function assets() {
    return typeof Asset !== "undefined" && Array.isArray(Asset) ? Asset : [];
  }
  function pickSlots() {
    const seen3 = /* @__PURE__ */ new Map();
    for (const a of assets()) {
      const g = a?.Group;
      if (!g || g.Category !== "Item" || g.Family !== family() || SKIP_GROUPS.has(g.Name) || seen3.has(g.Name)) continue;
      seen3.set(g.Name, { group: g.Name, label: typeof g.Description === "string" && !g.Description.startsWith("MISSING") ? g.Description : g.Name.replace(/^Item/, "") });
    }
    return [...seen3.values()];
  }
  function pickItems(group, filter = "") {
    const f = filter.trim().toLowerCase();
    return assets().filter((a) => a?.Group?.Name === group && a?.Group?.Family === family() && a.Visible !== false).map((a) => ({ asset: a.Name, label: typeof a.Description === "string" && !a.Description.startsWith("MISSING") ? a.Description : a.Name })).filter((i) => !f || i.label.toLowerCase().includes(f) || i.asset.toLowerCase().includes(f)).sort((x, y) => x.label.localeCompare(y.label));
  }
  function pickChoices(group, asset) {
    const key = `${group}${asset}`;
    const modular = typeof ModularItemDataLookup !== "undefined" ? ModularItemDataLookup?.[key] : void 0;
    if (modular && Array.isArray(modular.modules)) {
      return modular.modules.filter((m) => Array.isArray(m?.Options) && m.Options.length > 1).map((m) => ({
        key: String(m.Key ?? m.Name),
        label: pretty(m.Name ?? m.Key),
        options: m.Options.map((o, i) => ({ label: pretty(o.Name ?? `${m.Name} ${i}`), record: o?.Property?.TypeRecord ?? { [m.Key]: i } }))
      }));
    }
    const typed = typeof TypedItemDataLookup !== "undefined" ? TypedItemDataLookup?.[key] : void 0;
    if (typed && Array.isArray(typed.options) && typed.options.length > 1) {
      return [{ key: "typed", label: "Option", options: typed.options.map((o, i) => ({ label: pretty(o.Name ?? String(i)), record: o?.Property?.TypeRecord ?? { typed: i } })) }];
    }
    return [];
  }
  function pickActionId(group, asset, chosen, choices = pickChoices(group, asset)) {
    const record = {};
    for (const c of choices) {
      const o = c.options[chosen[c.key] ?? 0];
      if (o) Object.assign(record, o.record);
    }
    const ghost = Object.keys(record).length ? { group, asset, record } : { group, asset };
    return seeActionId({ kind: "bind", ghosts: [ghost] });
  }
  function pickLine(label) {
    const l = label.trim();
    const article = /s$/i.test(l) ? "" : /^[aeiou]/i.test(l) ? "an " : "a ";
    return `you see ${article}${l} on you`;
  }
  function setPendingPick(line, id, to, now = Date.now()) {
    pending = { line, id, to, at: now };
  }
  function takePendingFor(content, now = Date.now()) {
    if (!pending || typeof content !== "string") return null;
    if (now - pending.at > PENDING_MS2) {
      pending = null;
      return null;
    }
    if (!squash(content).includes(squash(pending.line))) return null;
    const out = { id: pending.id, to: pending.to };
    pending = null;
    return out;
  }
  var SKIP_GROUPS, pretty, pending, PENDING_MS2, squash;
  var init_popup_items = __esm({
    "src/popup-items.ts"() {
      init_see();
      SKIP_GROUPS = /* @__PURE__ */ new Set(["ItemScript", "ItemHidden"]);
      pretty = (name) => String(name).replace(/([a-z])([A-Z])/g, "$1 $2");
      pending = null;
      PENDING_MS2 = 5 * 6e4;
      squash = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    }
  });

  // src/names.ts
  function displayNameOf(C) {
    const nick = typeof C?.Nickname === "string" ? C.Nickname.trim() : "";
    return nick || (typeof C?.Name === "string" ? C.Name : "");
  }
  function nameOrNumber(C, member, fallback) {
    return displayNameOf(C) || fallback || (member != null ? `#${member}` : "");
  }
  var init_names = __esm({
    "src/names.ts"() {
    }
  });

  // src/real-effects.ts
  var GAGS, BLINDS, BODY, REAL_EFFECTS, REAL_EFFECT_NAMES, SHARED_REAL_EFFECTS;
  var init_real_effects = __esm({
    "src/real-effects.ts"() {
      GAGS = ["GagVeryLight", "GagEasy", "GagLight", "GagNormal", "GagMedium", "GagHeavy", "GagVeryHeavy", "GagTotal", "GagTotal2", "GagTotal3", "GagTotal4"];
      BLINDS = ["BlindLight", "BlindNormal", "BlindHeavy", "BlindTotal"];
      BODY = ["Block", "Prone", "Slow", "CuffedArms", "CuffedLegs", "CuffedFeet", "MapImmobile"];
      REAL_EFFECTS = {
        ...Object.fromEntries(BODY.map((e) => [e, "movementRestriction"])),
        BlockMouth: "speechRestriction",
        ...Object.fromEntries(GAGS.map((e) => [e, "speechRestriction"])),
        ...Object.fromEntries(BLINDS.map((e) => [e, "sightControl"]))
      };
      REAL_EFFECT_NAMES = Object.keys(REAL_EFFECTS);
      SHARED_REAL_EFFECTS = { Freeze: "movementRestriction", BlockWardrobe: "clothingRestriction" };
    }
  });

  // src/effects.ts
  function findEmoticonItem(character) {
    return character?.Appearance?.find((a) => a?.Asset?.Name === EMOTICON_ASSET_NAME);
  }
  function ensureEffectsAllowed() {
    if (typeof Asset === "undefined" || !Array.isArray(Asset) || Asset.length === 0) return false;
    const assets2 = Asset.filter((a) => a?.Name === EMOTICON_ASSET_NAME);
    if (assets2.length === 0) return false;
    for (const asset of assets2) {
      asset.AllowEffect ?? (asset.AllowEffect = []);
      for (const effect of MANAGED_EFFECTS) {
        if (!asset.AllowEffect.includes(effect)) asset.AllowEffect.push(effect);
      }
    }
    return true;
  }
  function installEffectAllowList() {
    if (ensureEffectsAllowed()) {
      log("Emoticon effect allow-list patched");
      return;
    }
    let tries = 0;
    const timer2 = setInterval(() => {
      tries += 1;
      if (ensureEffectsAllowed()) {
        clearInterval(timer2);
        log(`Emoticon effect allow-list patched after ${tries} retries`);
      } else if (tries >= 60) {
        clearInterval(timer2);
        log("gave up patching Emoticon effect allow-list \u2014 BC assets never appeared");
      }
    }, 500);
  }
  function poseGroupOf(pose) {
    if (POSE_GROUPS.stance.includes(pose)) return "stance";
    if (POSE_GROUPS.arms.includes(pose)) return "arms";
    return null;
  }
  function currentPoses() {
    const p = Player?.ActivePose;
    if (Array.isArray(p)) return p.filter((x) => typeof x === "string");
    return typeof p === "string" && p ? [p] : [];
  }
  function setSuggestedPose(pose, group = poseGroupOf(pose ?? "") ?? "stance") {
    const target = pose ?? (group === "arms" ? "BaseUpper" : "BaseLower");
    if (!poseAllowedByItems(target)) {
      log(`pose: ${group} \u2192 ${pose ?? "neutral"} refused by items; AllowedActivePoseMapping=${JSON.stringify(Player?.AllowedActivePoseMapping)}`);
      return false;
    }
    const before = currentPoses();
    const otherGroup = group === "stance" ? "arms" : "stance";
    const keep = before.filter((p) => poseGroupOf(p) === otherGroup);
    const liftOwnFreeze = ownPoseChange === 0 && OWN_EFFECTS.has("Freeze");
    markOwnAction();
    ownPoseChange++;
    echsPoseDepth++;
    if (liftOwnFreeze) refreshOwnEffects();
    try {
      if (pose !== null) {
        CharacterSetActivePose(Player, pose);
      } else {
        CharacterSetActivePose(Player, null);
        for (const p of keep) CharacterSetActivePose(Player, p);
      }
    } finally {
      ownPoseChange--;
      echsPoseDepth--;
      if (liftOwnFreeze) refreshOwnEffects();
    }
    const after = currentPoses();
    const shown = drawnPoses() ?? after;
    const landed = pose !== null ? after.includes(pose) && shown.includes(pose) : !shown.some((p) => POSE_GROUPS[group].includes(p) && !p.startsWith("Base"));
    if (!landed) {
      if (!samePoses(after, before)) {
        Player.ActivePose = before;
        if (typeof CharacterRefresh === "function") CharacterRefresh(Player, false);
      }
      log(`pose: ${group} \u2192 ${pose ?? "neutral"} did not take; ActivePose=${JSON.stringify(Player?.ActivePose)} PoseMapping=${JSON.stringify(Player?.PoseMapping)}`);
      return false;
    }
    noteHeldPose();
    if (ServerPlayerIsInChatRoom()) {
      ServerSend("ChatRoomCharacterPoseUpdate", { Pose: Player.ActivePose });
    }
    const lost = keep.filter((p) => !after.includes(p) && !FULL_BODY_POSES.includes(p));
    if (lost.length && !FULL_BODY_POSES.includes(pose ?? "")) warn(`pose: setting ${group} to ${pose ?? "neutral"} also lost ${lost.join(", ")}`);
    ours[group] = pose;
    return true;
  }
  function poseCategory(pose) {
    const rec = typeof PoseRecord === "object" && PoseRecord ? PoseRecord[pose] : void 0;
    if (rec && typeof rec.Category === "string") return rec.Category;
    if (FULL_BODY_POSES.includes(pose)) return "BodyFull";
    return poseGroupOf(pose) === "arms" ? "BodyUpper" : "BodyLower";
  }
  function poseAllowedByItems(pose) {
    const category = poseCategory(pose);
    if (typeof PoseAvailable === "function") return !!PoseAvailable(Player, category, pose);
    const list = Player?.AllowedActivePoseMapping?.[category];
    return !Array.isArray(list) || list.includes(pose);
  }
  function drawnPoses() {
    const m = Player?.PoseMapping;
    if (!m || typeof m !== "object") return null;
    return Object.values(m).filter((x) => typeof x === "string");
  }
  function suggestedPose() {
    const now = currentPoses();
    const list = ["stance", "arms"].map((g) => ours[g]).filter((p) => !!p && now.includes(p));
    return list.length ? list : null;
  }
  function restoreSuggestedPose(saved) {
    const list = Array.isArray(saved) ? saved : saved ? [saved] : [];
    for (const p of list) if (typeof p === "string" && p) setSuggestedPose(p);
  }
  function clearSuggestedPose(group, only) {
    const now = currentPoses();
    for (const g of group ? [group] : ["stance", "arms"]) {
      const p = ours[g];
      if (only && p !== only) continue;
      ours[g] = null;
      if (p && now.includes(p)) setSuggestedPose(null, g);
    }
  }
  function setWalkingTrance(on) {
    walkingTrance = on;
  }
  function isWalkingTrance() {
    return walkingTrance;
  }
  function setSpeechBlocked(blocked) {
    speechBlocked = blocked;
  }
  function isSpeechBlocked() {
    return speechBlocked;
  }
  function withForcedSpeech(send) {
    forcedSpeaking = true;
    try {
      return send();
    } finally {
      forcedSpeaking = false;
    }
  }
  function isForcedSpeech() {
    return forcedSpeaking;
  }
  function setScreenFade(opacity) {
    screenFade = Math.max(0, Math.min(1, opacity));
  }
  function getScreenFade() {
    return screenFade;
  }
  function drawTranceVeil(opts = {}) {
    if (screenFade <= 0) return false;
    if (typeof CharacterGetDarkFactor === "function" && CharacterGetDarkFactor(Player) < 1) return false;
    if (opts.spiral && opts.spiral > 0 && opts.rgb) {
      const sprite = spiralSprite(opts.rgb);
      if (sprite) {
        drawSpiral(sprite, opts.spiral, opts.now ?? Date.now());
        return true;
      }
      if (!spiralFailNoted) {
        spiralFailNoted = true;
        warn("trance spiral: could not build the spiral image, showing the plain fade instead");
      }
    }
    MainCanvas.save();
    MainCanvas.fillStyle = `rgba(255, 255, 255, ${screenFade})`;
    MainCanvas.fillRect(0, 0, VEIL_WIDTH, MainCanvasHeight);
    MainCanvas.restore();
    return false;
  }
  function spiralSprite(rgb) {
    if (spiralCache?.rgb === rgb) return spiralCache.canvas;
    if (typeof document === "undefined" || typeof document.createElement !== "function") return null;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = SPIRAL_SPRITE_SIZE;
    const ctx = canvas.getContext?.("2d");
    if (!ctx) return null;
    const c = SPIRAL_SPRITE_SIZE / 2;
    const end = SPIRAL_TURNS * 2 * Math.PI;
    const grow = c / end;
    ctx.strokeStyle = `rgb(${rgb})`;
    ctx.lineCap = "round";
    for (let arm = 0; arm < SPIRAL_ARMS; arm++) {
      const offset = arm * 2 * Math.PI / SPIRAL_ARMS;
      let px = c;
      let py = c;
      for (let t = 0.3; t <= end; t += 0.04) {
        const r = grow * t;
        const x = c + r * Math.cos(t + offset);
        const y = c + r * Math.sin(t + offset);
        ctx.lineWidth = 2 + r * 0.16;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(x, y);
        ctx.stroke();
        px = x;
        py = y;
      }
    }
    spiralCache = { rgb, canvas };
    return canvas;
  }
  function spiralFlash(now) {
    if (!spiralFlashAt) return 0;
    const dt = now - spiralFlashAt;
    if (dt < 0 || dt >= SPIRAL_FLASH_RISE_MS + SPIRAL_FLASH_FALL_MS) return 0;
    if (dt < SPIRAL_FLASH_RISE_MS) return dt / SPIRAL_FLASH_RISE_MS;
    const left = 1 - (dt - SPIRAL_FLASH_RISE_MS) / SPIRAL_FLASH_FALL_MS;
    return left * left;
  }
  function spiralAlpha(strength, now) {
    const base = strength * (screenFade / TRANCE_FADE_OPACITY);
    return Math.min(1, base + spiralFlash(now) * SPIRAL_FLASH_BOOST);
  }
  function drawSpiral(sprite, strength, now) {
    const angle = now % SPIRAL_TURN_MS / SPIRAL_TURN_MS * 2 * Math.PI;
    MainCanvas.save();
    MainCanvas.beginPath();
    MainCanvas.rect(0, 0, VEIL_WIDTH, MainCanvasHeight);
    MainCanvas.clip();
    MainCanvas.globalAlpha = spiralAlpha(strength, now);
    MainCanvas.translate(VEIL_WIDTH / 2, MainCanvasHeight / 2);
    MainCanvas.rotate(angle);
    MainCanvas.drawImage(sprite, -SPIRAL_RADIUS, -SPIRAL_RADIUS, SPIRAL_RADIUS * 2, SPIRAL_RADIUS * 2);
    MainCanvas.restore();
  }
  function startCommandPulse(rgb, now = Date.now()) {
    spiralFlashAt = now;
    if (pulseStartedAt && now - pulseStartedAt < PULSE_MS) return;
    pulseStartedAt = now;
    pulseRgb = rgb;
  }
  function drawCommandPulse(now = Date.now(), spiralShowing = false) {
    if (!pulseStartedAt) return;
    const t = (now - pulseStartedAt) / PULSE_MS;
    if (t >= 1 || t < 0) {
      pulseStartedAt = 0;
      return;
    }
    if (spiralShowing) return;
    if (typeof CharacterGetDarkFactor === "function" && CharacterGetDarkFactor(Player) < 1) return;
    const swell = Math.sin(Math.PI * t);
    const strength = swell * PULSE_PEAK;
    MainCanvas.save();
    MainCanvas.fillStyle = `rgba(${pulseRgb}, ${swell * PULSE_TINT_PEAK})`;
    MainCanvas.fillRect(0, 0, VEIL_WIDTH, MainCanvasHeight);
    for (let band = 0; band < PULSE_BANDS; band++) {
      const falloff = (PULSE_BANDS - band) / PULSE_BANDS;
      MainCanvas.fillStyle = `rgba(${pulseRgb}, ${strength * falloff * falloff})`;
      const inset = band * PULSE_BAND_WIDTH;
      const w = VEIL_WIDTH - 2 * inset;
      const h = MainCanvasHeight - 2 * inset;
      MainCanvas.fillRect(inset, inset, w, PULSE_BAND_WIDTH);
      MainCanvas.fillRect(inset, MainCanvasHeight - inset - PULSE_BAND_WIDTH, w, PULSE_BAND_WIDTH);
      MainCanvas.fillRect(inset, inset + PULSE_BAND_WIDTH, PULSE_BAND_WIDTH, h - 2 * PULSE_BAND_WIDTH);
      MainCanvas.fillRect(VEIL_WIDTH - inset - PULSE_BAND_WIDTH, inset + PULSE_BAND_WIDTH, PULSE_BAND_WIDTH, h - 2 * PULSE_BAND_WIDTH);
    }
    MainCanvas.restore();
  }
  function setSight(level2) {
    sightLevel = level2;
    refreshOwnEffects();
    return typeof Player?.GetBlindLevel === "function" ? Player.GetBlindLevel() : level2;
  }
  function getSight() {
    return sightLevel;
  }
  function clearTranceStates() {
    speechBlocked = false;
    screenFade = 0;
    if (sightLevel) setSight(0);
    walkingTrance = false;
  }
  function reassertItemEffects() {
    var _a;
    if (!OWN_EFFECTS.size) return false;
    const item2 = findEmoticonItem(Player);
    if (!item2) return false;
    item2.Property ?? (item2.Property = {});
    (_a = item2.Property).Effect ?? (_a.Effect = []);
    let restored = false;
    for (const effect of OWN_EFFECTS) {
      if (!item2.Property.Effect.includes(effect)) {
        item2.Property.Effect.push(effect);
        restored = true;
      }
    }
    if (restored) log(`restored our effects on the Emoticon item (something else had removed them): ${[...OWN_EFFECTS].join(", ")}`);
    return restored;
  }
  function isEchsPosing() {
    return echsPoseDepth > 0;
  }
  function poseChangeSource() {
    return changeSource();
  }
  function noteHeldPose() {
    heldPose = isHeldStill() ? currentPoses() : null;
  }
  function isHeldStill() {
    return heldByUs("Freeze");
  }
  function isHeldFully() {
    return holdFully && isHeldStill();
  }
  function setHoldFully(on) {
    if (holdFully !== on) log(`hold level: ${on ? "no one can move her" : "others may still move her"}`);
    holdFully = on;
    markOwnAction();
  }
  function markOwnAction() {
    ownActionEvent = globalThis.event ?? null;
  }
  function changeSource() {
    const e = globalThis.event;
    if (!e || typeof e.type !== "string") return "auto";
    if (OWN_INPUT_EVENTS.has(e.type)) return "hers";
    if (e === ownActionEvent) return "auto";
    return REMOTE_EVENTS.has(e.type) ? "someone" : "auto";
  }
  function caller() {
    if (!isDebugLogging()) return "";
    const frames = (new Error().stack ?? "").split("\n").slice(3, 9).map((f) => f.trim());
    return frames.length ? `
  from: ${frames.join("\n        ")}` : "";
  }
  function resyncHeldPoseSoon() {
    if (resyncPending) return;
    resyncPending = true;
    const wait = Math.max(0, lastResync + RESYNC_GAP_MS - Date.now());
    const send = () => {
      resyncPending = false;
      lastResync = Date.now();
      if (!isHeldFully() || typeof ServerPlayerIsInChatRoom !== "function" || !ServerPlayerIsInChatRoom()) return;
      ServerSend("ChatRoomCharacterPoseUpdate", { Pose: Player.ActivePose });
      log("held fully: re-sent her pose after refusing someone else's change");
    };
    if (wait === 0) Promise.resolve().then(send);
    else setTimeout(send, wait);
  }
  function othersRefused(resync, asked) {
    const list = Array.isArray(asked) ? [...asked] : typeof asked === "string" ? [asked] : [];
    const key = JSON.stringify(list.sort());
    const now = Date.now();
    for (const [k, at] of toldPoses) if (now - at >= REPEAT_QUIET_MS) toldPoses.delete(k);
    if (toldPoses.has(key)) {
      log(`held fully: refused ${key} again; already told, so quietly`);
    } else {
      toldPoses.set(key, now);
      heldNotice(OTHERS_TRY_LINE);
      if (now - lastRoomRefusal >= ROOM_REFUSAL_GAP_MS) {
        lastRoomRefusal = now;
        tellRoom(fillTokens(ROOM_REFUSAL_LINE));
      }
    }
    if (resync) resyncHeldPoseSoon();
  }
  function heldNotice(line) {
    const now = Date.now();
    if (now - lastHeldNotice < HELD_NOTICE_GAP_MS) return;
    lastHeldNotice = now;
    tellPlayer(line);
  }
  function samePoses(a, b) {
    const norm = (p) => (Array.isArray(p) ? p : typeof p === "string" && p ? [p] : []).slice().sort().join(",");
    return norm(a) === norm(b);
  }
  function poseWouldChange(pose, force) {
    const now = currentPoses();
    if (pose == null) return !now.every((p) => p.startsWith("Base"));
    if (typeof pose !== "string") return true;
    if (force) return !samePoses(now, [pose]);
    return !now.includes(pose);
  }
  function restoreHeldPose(held) {
    Player.ActivePose = held;
    heldPose = held.slice();
    if (typeof CharacterRefresh === "function") CharacterRefresh(Player, false);
    if (ServerPlayerIsInChatRoom()) ServerSend("ChatRoomCharacterPoseUpdate", { Pose: Player.ActivePose });
  }
  function installEffectHooks(modApi2) {
    const holdPose = (args, next) => {
      const [C, pose, force] = args;
      if ((C === Player || C?.IsPlayer?.()) && isHeldStill() && !ownPoseChange && poseWouldChange(pose, force)) {
        const source2 = changeSource();
        if (source2 === "hers" || isHeldFully()) {
          if (source2 === "hers") heldNotice(OWN_TRY_LINE);
          else othersRefused(true, pose);
          log(`held still: refused a pose change to ${JSON.stringify(pose)} (${source2}${isHeldFully() ? ", held fully" : ""})${caller()}`);
          return void 0;
        }
        const liftOwnFreeze = OWN_EFFECTS.has("Freeze");
        ownPoseChange++;
        if (liftOwnFreeze) refreshOwnEffects();
        let result;
        try {
          result = next(args);
        } finally {
          ownPoseChange--;
          if (liftOwnFreeze) refreshOwnEffects();
        }
        noteHeldPose();
        log(`held still: let a pose change to ${JSON.stringify(pose)} through (${source2}; others may move her)${caller()}`);
        return result;
      }
      return next(args);
    };
    modApi2.hookFunction("PoseSetActive", HOLD_PRIORITY, holdPose);
    modApi2.hookFunction("CharacterSetActivePose", HOLD_PRIORITY, holdPose);
    const holdOnSync = (label) => (args, next) => {
      const [data] = args;
      const aboutHer = data?.Character?.MemberNumber === Player?.MemberNumber && data?.SourceMemberNumber !== Player?.MemberNumber;
      if (!aboutHer || !isHeldStill()) return next(args);
      const held = currentPoses();
      const result = next(args);
      if (!samePoses(held, Player?.ActivePose)) {
        if (isHeldFully()) {
          const asked = Player?.ActivePose;
          restoreHeldPose(held);
          othersRefused(false, asked);
          log(`held still: undid a pose change to ${JSON.stringify(asked)} from ${data.SourceMemberNumber} (${label})`);
        } else {
          noteHeldPose();
          log(`held still: kept a pose change from ${data.SourceMemberNumber} (${label}; others may move her)`);
        }
      }
      return result;
    };
    modApi2.hookFunction("ChatRoomSyncCharacter", HOLD_PRIORITY, holdOnSync("ChatRoomSyncCharacter"));
    modApi2.hookFunction("ChatRoomSyncSingle", HOLD_PRIORITY, holdOnSync("ChatRoomSyncSingle"));
    modApi2.hookFunction("ChatRoomSyncPose", HOLD_PRIORITY, (args, next) => {
      const [data] = args;
      if (data?.MemberNumber !== Player?.MemberNumber || !isHeldStill() || samePoses(data?.Pose, Player?.ActivePose)) return next(args);
      if (!isHeldFully()) {
        const result = next(args);
        noteHeldPose();
        log("held still: kept an incoming pose update (others may move her)");
        return result;
      }
      restoreHeldPose(currentPoses());
      othersRefused(false, data?.Pose);
      log(`held still: refused an incoming pose update ${JSON.stringify(data?.Pose)}`);
      return void 0;
    });
    modApi2.hookFunction("PoseCanChangeUnaidedStatus", HOLD_PRIORITY, (args, next) => {
      const [C, poseName] = args;
      if ((C === Player || C?.IsPlayer?.()) && isHeldStill() && !ownPoseChange && !currentPoses().includes(poseName)) {
        return typeof PoseChangeStatus !== "undefined" ? PoseChangeStatus.NEVER : 0;
      }
      return next(args);
    });
    modApi2.hookFunction("ServerSend", HOLD_PRIORITY, (args, next) => {
      const poseSend = args[0] === "ChatRoomCharacterPoseUpdate";
      const herSync = args[0] === "ChatRoomCharacterUpdate" && args[1]?.ID === Player?.CharacterID && Array.isArray(args[1]?.ActivePose);
      if (!poseSend && !herSync || ownPoseChange || !heldPose || !isHeldStill() || samePoses(Player?.ActivePose, heldPose)) {
        return next(args);
      }
      const source2 = changeSource();
      if (source2 !== "hers" && !isHeldFully()) {
        noteHeldPose();
        log(`held still: a pose change that is not hers got past the hook; kept (${source2}; others may move her)${caller()}`);
        return next(args);
      }
      const asked = Player?.ActivePose;
      Player.ActivePose = heldPose.slice();
      if (typeof CharacterRefresh === "function") CharacterRefresh(Player, false);
      if (source2 === "hers") heldNotice(OWN_TRY_LINE);
      else othersRefused(false, asked);
      log(`held still: a pose change got past the hook; put the held pose back before it was sent (${args[0]}, ${source2})${caller()}`);
      return next([args[0], poseSend ? { ...args[1] ?? {}, Pose: Player.ActivePose } : { ...args[1], ActivePose: Player.ActivePose }]);
    });
    modApi2.hookFunction("CharacterGetEffects", 5, (args, next) => {
      let result = next(args);
      const [C, groups] = args;
      const allGroups = Array.isArray(groups) && groups.length === 0;
      if (sightLevel && C && (C === Player || C?.IsPlayer?.()) && Array.isArray(groups) && (allGroups || groups.some((g) => BLIND_GROUPS.includes(g)))) {
        result = Array.isArray(result) ? result.slice() : [];
        result.push(BLIND_EFFECTS[sightLevel]);
      }
      if (!OWN_EFFECTS.size || !C || !(C === Player || C?.IsPlayer?.())) return result;
      if (Array.isArray(groups) && groups.length && !groups.includes("Emoticon")) return result;
      if (ownPoseChange > 0 && OWN_EFFECTS.has("Freeze")) {
        const realFreeze = (C.Appearance ?? []).some(
          (i) => i?.Asset?.Group?.Name !== EMOTICON_ASSET_NAME && (i?.Property?.Effect?.includes("Freeze") || i?.Asset?.Effect?.includes("Freeze"))
        );
        const merged2 = (Array.isArray(result) ? result : []).filter((e) => realFreeze || e !== "Freeze");
        for (const effect of OWN_EFFECTS) if (effect !== "Freeze" && !merged2.includes(effect)) merged2.push(effect);
        return merged2;
      }
      const merged = Array.isArray(result) ? result.slice() : [];
      for (const effect of OWN_EFFECTS) if (!merged.includes(effect)) merged.push(effect);
      if (merged.includes("Freeze") && isHeldStill() && !merged.includes("MapImmobile")) merged.push("MapImmobile");
      return merged;
    });
    modApi2.hookFunction("ChatRoomCharacterUpdate", 5, (args, next) => {
      const [C] = args;
      if (C === Player || C?.IsPlayer?.()) reassertItemEffects();
      return next(args);
    });
    effectsHooked = true;
  }
  function applyEffect(effectName, character = Player) {
    var _a, _b;
    const item2 = findEmoticonItem(character);
    if (character !== Player) {
      if (!item2) return false;
      ensureEffectsAllowed();
      item2.Property ?? (item2.Property = {});
      (_a = item2.Property).Effect ?? (_a.Effect = []);
      if (!item2.Property.Effect.includes(effectName)) item2.Property.Effect.push(effectName);
      return true;
    }
    if (effectName === "Freeze") markOwnAction();
    OWN_EFFECTS.add(effectName);
    ensureEffectsAllowed();
    if (item2) {
      item2.Property ?? (item2.Property = {});
      (_b = item2.Property).Effect ?? (_b.Effect = []);
      if (!item2.Property.Effect.includes(effectName)) item2.Property.Effect.push(effectName);
    } else {
      warn(`no Emoticon item found on ${Player?.Name ?? "player"} \u2014 ${effectName} holds on this client only`);
    }
    refreshOwnEffects();
    if (ServerPlayerIsInChatRoom() && typeof ChatRoomCharacterUpdate === "function") ChatRoomCharacterUpdate(Player);
    if (effectName === "Freeze") noteHeldPose();
    const landed = typeof Player?.HasEffect === "function" && Array.isArray(Player?.Effect) ? Player.HasEffect(effectName) : true;
    if (!landed) {
      warn(`${effectName} applied but BC does not report it \u2014 ${effectsHooked ? "hook installed" : "hook NOT installed"}`);
      OWN_EFFECTS.delete(effectName);
      const effects = findEmoticonItem(Player)?.Property?.Effect;
      const at = Array.isArray(effects) ? effects.indexOf(effectName) : -1;
      if (at !== -1) {
        effects.splice(at, 1);
        if (ServerPlayerIsInChatRoom() && typeof ChatRoomCharacterUpdate === "function") ChatRoomCharacterUpdate(Player);
      }
      return false;
    }
    return true;
  }
  function refreshOwnEffects() {
    if (typeof CharacterLoadEffect === "function") CharacterLoadEffect(Player);
  }
  function itemCarriesEffect(effectName) {
    return !!findEmoticonItem(Player)?.Property?.Effect?.includes(effectName);
  }
  function hasOwnEffect(effectName) {
    return OWN_EFFECTS.has(effectName) || !!findEmoticonItem(Player)?.Property?.Effect?.includes(effectName);
  }
  function heldByUs(effectName) {
    return OWN_EFFECTS.has(effectName);
  }
  function removeEffect(effectName, character = Player) {
    const heldByUs2 = character === Player && OWN_EFFECTS.delete(effectName);
    if (heldByUs2 && effectName === "Freeze") setHoldFully(false);
    const item2 = findEmoticonItem(character);
    const effects = item2?.Property?.Effect;
    const idx = Array.isArray(effects) ? effects.indexOf(effectName) : -1;
    if (idx !== -1) effects.splice(idx, 1);
    if (!heldByUs2 && idx === -1) return false;
    if (character === Player) {
      refreshOwnEffects();
      if (ServerPlayerIsInChatRoom() && typeof ChatRoomCharacterUpdate === "function") ChatRoomCharacterUpdate(Player);
      if (effectName === "Freeze") noteHeldPose();
    }
    return true;
  }
  var EMOTICON_ASSET_NAME, MANAGED_EFFECTS, POSE_GROUPS, FULL_BODY_POSES, ours, speechBlocked, screenFade, TRANCE_FADE_OPACITY, WALKING_FADE_OPACITY, walkingTrance, forcedSpeaking, VEIL_WIDTH, SPIRAL_TURN_MS, SPIRAL_ALPHAS, SPIRAL_FLASH_BOOST, SPIRAL_FLASH_RISE_MS, SPIRAL_FLASH_FALL_MS, spiralFlashAt, SPIRAL_SPRITE_SIZE, SPIRAL_ARMS, SPIRAL_TURNS, SPIRAL_RADIUS, spiralCache, spiralFailNoted, PULSE_MS, PULSE_PEAK, PULSE_TINT_PEAK, PULSE_BANDS, PULSE_BAND_WIDTH, pulseStartedAt, pulseRgb, BLIND_EFFECTS, BLIND_GROUPS, sightLevel, OWN_EFFECTS, effectsHooked, ownPoseChange, echsPoseDepth, lastHeldNotice, heldPose, HOLD_PRIORITY, HELD_NOTICE_GAP_MS, holdFully, OWN_INPUT_EVENTS, REMOTE_EVENTS, ownActionEvent, OWN_TRY_LINE, OTHERS_TRY_LINE, ROOM_REFUSAL_LINE, ROOM_REFUSAL_GAP_MS, lastRoomRefusal, resyncPending, RESYNC_GAP_MS, lastResync, REPEAT_QUIET_MS, toldPoses;
  var init_effects = __esm({
    "src/effects.ts"() {
      init_log();
      init_notify();
      init_real_effects();
      EMOTICON_ASSET_NAME = "Emoticon";
      MANAGED_EFFECTS = ["Freeze", "BlockWardrobe", "DenialMode", "Leash", ...REAL_EFFECT_NAMES];
      POSE_GROUPS = {
        stance: ["Kneel", "KneelingSpread", "Spread", "LegsClosed", "AllFours", "Hogtied", "BaseLower"],
        arms: ["BackCuffs", "BackBoxTie", "BackElbowTouch", "OverTheHead", "Yoked", "BaseUpper"]
      };
      FULL_BODY_POSES = ["AllFours", "Hogtied"];
      ours = { stance: null, arms: null };
      speechBlocked = false;
      screenFade = 0;
      TRANCE_FADE_OPACITY = 0.3;
      WALKING_FADE_OPACITY = 0.08;
      walkingTrance = false;
      forcedSpeaking = false;
      VEIL_WIDTH = 1003;
      SPIRAL_TURN_MS = 12e3;
      SPIRAL_ALPHAS = { light: 0.15, medium: 0.25, heavy: 0.36 };
      SPIRAL_FLASH_BOOST = 0.35;
      SPIRAL_FLASH_RISE_MS = 60;
      SPIRAL_FLASH_FALL_MS = 450;
      spiralFlashAt = 0;
      SPIRAL_SPRITE_SIZE = 1024;
      SPIRAL_ARMS = 3;
      SPIRAL_TURNS = 3.5;
      SPIRAL_RADIUS = 720;
      spiralCache = null;
      spiralFailNoted = false;
      PULSE_MS = 1800;
      PULSE_PEAK = 0.8;
      PULSE_TINT_PEAK = 0.18;
      PULSE_BANDS = 12;
      PULSE_BAND_WIDTH = 10;
      pulseStartedAt = 0;
      pulseRgb = "";
      BLIND_EFFECTS = { 1: "BlindLight", 2: "BlindNormal", 3: "BlindHeavy" };
      BLIND_GROUPS = ["ItemHead", "ItemHood", "ItemNeck", "ItemDevices"];
      sightLevel = 0;
      OWN_EFFECTS = /* @__PURE__ */ new Set();
      effectsHooked = false;
      ownPoseChange = 0;
      echsPoseDepth = 0;
      lastHeldNotice = 0;
      heldPose = null;
      HOLD_PRIORITY = 1e3;
      HELD_NOTICE_GAP_MS = 3e4;
      holdFully = false;
      OWN_INPUT_EVENTS = /* @__PURE__ */ new Set([
        "click",
        "dblclick",
        "auxclick",
        "contextmenu",
        "mousedown",
        "mouseup",
        "pointerdown",
        "pointerup",
        "touchstart",
        "touchend",
        "keydown",
        "keyup",
        "keypress",
        "input",
        "change",
        "submit",
        "wheel"
      ]);
      REMOTE_EVENTS = /* @__PURE__ */ new Set(["message", "load", "readystatechange"]);
      ownActionEvent = null;
      OWN_TRY_LINE = "You try to shift, and your body does not answer. You stay exactly as you are.";
      OTHERS_TRY_LINE = "Someone tries to move you, and your body will not be moved.";
      ROOM_REFUSAL_LINE = "{name} does not budge: {their} body stays exactly where it was.";
      ROOM_REFUSAL_GAP_MS = 5e3;
      lastRoomRefusal = 0;
      resyncPending = false;
      RESYNC_GAP_MS = 1e3;
      lastResync = 0;
      REPEAT_QUIET_MS = 6e4;
      toldPoses = /* @__PURE__ */ new Map();
    }
  });

  // src/compulsion-acts.ts
  function eventSlot(event) {
    const m = /^(?:item|lock|off|on):(?:[^|:]+\|)?(.+)$/.exec(event);
    return m ? m[1] : null;
  }
  function compulsionAct(key) {
    return COMPULSION_ACTS.find((a) => a.key === key);
  }
  function actMatches(key, activityName) {
    const act = compulsionAct(key);
    if (!act || !activityName) return false;
    const pose = /^pose:(.+)$/.exec(activityName);
    if (act.pose) return !!pose && (act.pose.states.length === 0 || act.pose.states.includes(pose[1]));
    if (pose) return false;
    const cloth = /^(off|on):([^|]+)\|/.exec(activityName);
    if (act.clothes) {
      if (!cloth || cloth[1] !== act.clothes.dir) return false;
      return act.clothes.slots.length === 0 || act.clothes.slots.includes(cloth[2]);
    }
    if (cloth) return false;
    const item2 = /^(item|lock):(.+)$/.exec(activityName);
    if (act.items) {
      if (!item2 || item2[1] === "lock" !== !!act.lock) return false;
      const group = item2[2].split("|")[0];
      return act.items.length === 0 ? group.startsWith("Item") : act.items.includes(group);
    }
    if (item2) return false;
    return act.activities.length === 0 || act.activities.includes(activityName);
  }
  function compulsionActList() {
    return COMPULSION_ACTS.filter((a) => !a.pose).map((a) => a.label).join(", ");
  }
  function poseActList() {
    return COMPULSION_ACTS.filter((a) => a.pose).map((a) => a.pose.self).join(", ");
  }
  var DEFAULT_ACT_OBJECT, itemEvent, lockEvent, KIND_CHASTE, kindEvent, KIND_VIBE, clothEvent, poseEvent, ARMS, POSE_ACTS, DET, GARMENTS2, OFF_VERB, OFF_VERB_YOU, CLOTHING_ACTS, COMPULSION_ACTS, COMPULSION_ACT_KEYS;
  var init_compulsion_acts = __esm({
    "src/compulsion-acts.ts"() {
      DEFAULT_ACT_OBJECT = String.raw`you(?:r [a-z]+)?`;
      itemEvent = (group) => `item:${group}`;
      lockEvent = (group) => `lock:${group}`;
      KIND_CHASTE = "@chaste";
      kindEvent = (kind, group) => `item:${kind}|${group}`;
      KIND_VIBE = "@vibe";
      clothEvent = (dir, slot, group) => `${dir}:${slot}|${group}`;
      poseEvent = (state) => `pose:${state}`;
      ARMS = String.raw`(?:arms|hands)`;
      POSE_ACTS = [
        {
          key: "pose-kneel",
          label: "makes you kneel",
          base: "make you kneel",
          verb: "makes?",
          phrase: String.raw`(?:makes? you (?:kneel|get on your knees|go down on your knees)|puts? you (?:down )?on your knees|kneels you(?: down)?|pushes you (?:down )?(?:to|on|onto) your knees)`,
          anyonePhrase: String.raw`(?:you (?:kneel|get down on your knees|get on your knees|go (?:down )?on your knees|drop to your knees|fall to your knees|sink to your knees|are on your knees))`,
          activities: [],
          pose: { states: ["kneel"], self: "you kneel" }
        },
        {
          key: "pose-stand",
          label: "makes you stand",
          base: "make you stand",
          verb: "makes?",
          phrase: String.raw`(?:makes? you (?:stand(?: up)?|get up)|stands you up|gets? you up|helps? you (?:up|stand)|pulls? you (?:up|to your feet))`,
          anyonePhrase: String.raw`(?:you (?:stand(?: up)?|get up|rise|get to your feet|get back on your feet|are on your feet))`,
          activities: [],
          pose: { states: ["stand"], self: "you stand up" }
        },
        {
          key: "pose-allfours",
          label: "puts you on all fours",
          base: "put you on all fours",
          verb: "puts?",
          phrase: String.raw`(?:puts? you on (?:all fours|your hands and knees)|makes? you (?:get on all fours|go on all fours|crawl))`,
          anyonePhrase: String.raw`(?:you (?:get|go|are|drop) (?:down )?on (?:all fours|your hands and knees)|you crawl)`,
          activities: [],
          pose: { states: ["allfours"], self: "you get on all fours" }
        },
        {
          key: "pose-hogtied",
          label: "hogties you",
          base: "hogtie you",
          verb: "hogties?",
          phrase: String.raw`(?:hogties? you)`,
          anyonePhrase: String.raw`(?:you (?:are|get|end up) hogtied)`,
          activities: [],
          pose: { states: ["hogtied"], self: "you are hogtied" }
        },
        {
          key: "pose-spread",
          label: "spreads your legs",
          base: "spread your legs",
          verb: "spreads?",
          phrase: String.raw`(?:(?:spreads?|opens?|parts?) your legs|makes? you (?:spread|open) your legs)`,
          anyonePhrase: String.raw`(?:you (?:spread|open|part) your legs|your legs (?:spread|open|part))`,
          activities: [],
          pose: { states: ["legs-spread"], self: "you spread your legs" }
        },
        {
          key: "pose-closed",
          label: "closes your legs",
          base: "close your legs",
          verb: "closes?",
          phrase: String.raw`(?:closes? your legs|presses? your legs together|makes? you (?:close your legs|press your legs together))`,
          anyonePhrase: String.raw`(?:you (?:close your legs|press your legs together|put your legs together|cross your legs)|your legs close)`,
          activities: [],
          pose: { states: ["legs-closed"], self: "you close your legs" }
        },
        // Behind the back before up: "you put your arms …" starts both.
        {
          key: "pose-arms-back",
          label: "puts your arms behind your back",
          base: "put your arms behind your back",
          verb: "puts?",
          phrase: String.raw`(?:(?:puts?|pulls?|forces?|holds?) your ${ARMS} behind your back|makes? you put your ${ARMS} behind your back)`,
          anyonePhrase: String.raw`(?:you (?:put|hold|clasp|cross) your ${ARMS} behind your back|your ${ARMS} go behind your back)`,
          activities: [],
          pose: { states: ["arms-back"], self: "you put your arms behind your back" }
        },
        {
          key: "pose-arms-up",
          label: "raises your arms",
          base: "raise your arms",
          verb: "raises?",
          phrase: String.raw`(?:(?:raises?|lifts?) your ${ARMS}|puts? your ${ARMS} (?:up|over your head|above your head)|makes? you (?:raise|lift) your ${ARMS})`,
          anyonePhrase: String.raw`(?:you (?:raise|lift) your ${ARMS}|you put your ${ARMS} (?:up|over your head|above your head)|your ${ARMS} go up)`,
          activities: [],
          pose: { states: ["arms-up"], self: "you raise your arms" }
        },
        {
          key: "pose-arms-out",
          label: "holds your arms out",
          base: "hold your arms out",
          verb: "holds?",
          phrase: String.raw`(?:(?:holds?|spreads?|stretches?) your arms(?: out)?(?: wide)?|makes? you (?:hold|spread|stretch) your arms(?: out)?)`,
          anyonePhrase: String.raw`(?:you (?:hold|spread|stretch) your arms(?: out)?(?: wide)?)`,
          activities: [],
          pose: { states: ["arms-out"], self: "you hold your arms out" }
        },
        {
          key: "pose-arms-down",
          label: "lowers your arms",
          base: "lower your arms",
          verb: "lowers?",
          phrase: String.raw`(?:(?:lowers?|drops?) your ${ARMS}|puts? your ${ARMS} down|makes? you (?:lower|drop) your ${ARMS})`,
          anyonePhrase: String.raw`(?:you (?:lower|drop) your ${ARMS}|you put your ${ARMS} down|your ${ARMS} (?:come|go) down)`,
          activities: [],
          pose: { states: ["arms-down"], self: "you lower your arms" }
        },
        // Any change at all, last of the poses.
        {
          key: "pose-any",
          label: "moves you",
          base: "move you",
          verb: "moves?",
          phrase: String.raw`(?:moves? you|poses? you|changes? your (?:pose|position))`,
          anyonePhrase: String.raw`(?:you (?:move|shift|change (?:your )?(?:pose|position)))`,
          activities: [],
          pose: { states: [], self: "you move" }
        }
      ];
      DET = String.raw`(?:your |a |an |some |the |new )?`;
      GARMENTS2 = [
        { key: "top", words: String.raw`(?:top|shirt|t shirt|blouse|dress|jacket|coat)`, off: "top", on: "a top", slots: ["Cloth", "ClothOuter"] },
        { key: "skirt", words: String.raw`(?:skirt|pants|trousers|shorts|jeans|bottoms?|leggings)`, off: "skirt", on: "a skirt", slots: ["ClothLower", "SuitLower"] },
        { key: "bra", words: "bra", off: "bra", on: "a bra", slots: ["Bra"] },
        { key: "panties", words: String.raw`(?:panties|underwear|knickers)`, off: "panties", on: "panties", slots: ["Panties"] },
        { key: "shoes", words: String.raw`(?:shoes|heels|boots)`, off: "shoes", on: "shoes", slots: ["Shoes"] },
        { key: "socks", words: String.raw`(?:socks|stockings|tights)`, off: "socks", on: "socks", slots: ["Socks", "SocksLeft", "SocksRight"] }
      ];
      OFF_VERB = String.raw`(?:takes?|pulls?|strips?|removes?|slips?|peels?)`;
      OFF_VERB_YOU = String.raw`(?:take|pull|strip|remove|slip|peel)`;
      CLOTHING_ACTS = [
        // One garment before any: the first entry that matches wins ("dress you in a skirt").
        ...GARMENTS2.map((g) => ({
          key: `off-${g.key}`,
          label: `takes your ${g.off} off`,
          base: `take your ${g.off} off`,
          verb: OFF_VERB,
          phrase: String.raw`${OFF_VERB} (?:off )?your ${g.words}(?: off)?`,
          anyonePhrase: String.raw`(?:you ${OFF_VERB_YOU} (?:off )?your ${g.words}(?: off)?|your ${g.words} (?:comes?|come|is taken|are taken|gets? taken) off)`,
          activities: [],
          clothes: { dir: "off", slots: g.slots }
        })),
        {
          key: "undress",
          label: "undresses you",
          base: "undress you",
          verb: String.raw`(?:undress(?:es)?|strips?)`,
          phrase: String.raw`(?:undress(?:es)? you|strips? you(?: naked| bare)?|${OFF_VERB} (?:off )?your (?:clothes|clothing)(?: off)?)`,
          anyonePhrase: String.raw`(?:you (?:are|re|get|got) (?:undressed|stripped)(?: naked)?|you (?:undress|strip)(?: yourself| naked)?|you ${OFF_VERB_YOU} (?:off )?your (?:clothes|clothing)(?: off)?|your (?:clothes|clothing) (?:comes?|come|are taken|is taken) off)`,
          activities: [],
          clothes: { dir: "off", slots: [] }
        },
        ...GARMENTS2.map((g) => ({
          key: `on-${g.key}`,
          label: `puts ${g.on} on you`,
          base: `put ${g.on} on you`,
          verb: String.raw`(?:puts?|dresses)`,
          phrase: String.raw`(?:puts? ${DET}${g.words} on you|dress(?:es)? you in ${DET}${g.words}|puts? you in ${DET}${g.words})`,
          anyonePhrase: String.raw`(?:you put (?:on )?${DET}${g.words}(?: on)?|your ${g.words} (?:goes|go|is put|are put) (?:back )?on)`,
          activities: [],
          clothes: { dir: "on", slots: g.slots }
        })),
        {
          key: "dress",
          label: "dresses you",
          base: "dress you",
          verb: String.raw`(?:dress(?:es)?|clothes?)`,
          phrase: String.raw`(?:dress(?:es)? you(?: up)?|clothes you|puts? (?:clothes|clothing) on you)`,
          anyonePhrase: String.raw`(?:you (?:are|re|get|got) dressed(?: up)?|you dress(?: yourself| up)?|you put (?:on )?(?:clothes|clothing|something)(?: on)?)`,
          activities: [],
          clothes: { dir: "on", slots: [] }
        }
      ];
      COMPULSION_ACTS = [
        // Poses (v1.19.7) first: "pulls your arms behind your back" is not the hair pull.
        ...POSE_ACTS,
        { key: "kiss", label: "kisses you", base: "kiss you", verb: String.raw`(?:kiss|kisses|pecks?)`, activities: ["Kiss", "FrenchKiss", "PoliteKiss"] },
        {
          key: "touch",
          label: "touches you",
          base: "touch you",
          verb: String.raw`(?:touch|touches|caress|caresses|strokes?|rubs?|massages?)`,
          activities: ["Caress", "MassageHands", "MassageFeet", "Grope", "Pinch", "Tickle", "Pet", "Scratch", "Pull", "MasturbateHand", "Cuddle"]
        },
        { key: "hug", label: "hugs you", base: "hug you", verb: String.raw`(?:hugs?|cuddles?|snuggles?|nuzzles?)`, activities: ["Cuddle"] },
        { key: "pet", label: "pets you", base: "pet you", verb: String.raw`(?:pets?|pats?|headpats?)`, activities: ["Pet"] },
        { key: "spank", label: "spanks you", base: "spank you", verb: String.raw`(?:spanks?|smacks?)`, activities: ["Spank"] },
        { key: "slap", label: "slaps you", base: "slap you", verb: String.raw`(?:slaps?)`, activities: ["Slap"] },
        { key: "tickle", label: "tickles you", base: "tickle you", verb: String.raw`(?:tickles?)`, activities: ["Tickle"] },
        { key: "pinch", label: "pinches you", base: "pinch you", verb: String.raw`(?:pinch|pinches)`, activities: ["Pinch"] },
        { key: "grope", label: "gropes you", base: "grope you", verb: String.raw`(?:gropes?|fondles?|squeezes?)`, activities: ["Grope"] },
        { key: "lick", label: "licks you", base: "lick you", verb: String.raw`(?:licks?)`, activities: ["Lick"] },
        { key: "bite", label: "bites you", base: "bite you", verb: String.raw`(?:bites?|nibbles?)`, activities: ["Bite", "Nibble"] },
        // Clothing (v1.18.0): before "pull", whose "pulls your …" would otherwise claim "pulls your top off".
        ...CLOTHING_ACTS,
        { key: "pull", label: "pulls your hair", base: "pull your hair", verb: String.raw`(?:pulls?|tugs?)`, activities: ["Pull"] },
        // v1.16.18 (DW): R134 SuckPenetrateItem, "SourceCharacter sucks on TargetCharacter's
        // ActivityAsset", on ItemVulva, needing the TARGET to wear the strap-on (TargetNeeds-PenetrateItem).
        // v1.16.31: "your cock/dick/penis" too, the same BC activity on a real penis.
        { key: "suck", label: "sucks your strap-on", base: "suck your strap-on", verb: String.raw`(?:sucks?(?: on)?)`, object: String.raw`your (?:strap ?on|strap|dildo|cock|dick|penis)`, activities: ["SuckPenetrateItem"] },
        // v1.16.32 (DW, the 2026-11-23 list): BC's plain Suck, which R134 Female3DCG lets reach only
        // ItemBoots (toes), ItemHands (fingers) and ItemNipples. After "suck" above, so "sucks your
        // strap-on / cock" stays that act: the first entry that matches wins (voice.ts parseCondition).
        { key: "sucked", label: "sucks you", base: "suck you", verb: String.raw`(?:sucks?(?: on)?)`, activities: ["Suck"] },
        { key: "kick", label: "kicks you", base: "kick you", verb: String.raw`(?:kicks?)`, activities: ["Kick"] },
        // Penetration (v1.16.16, DW, from a player's suggestion). R134 ActivityDictionary: PenetrateSlow /
        // PenetrateFast are "Rei slowly / roughly penetrates Missy's vagina / butt / mouth with her
        // ActivityAsset" (a strap-on, a dildo, a penis). No "rides you": the dictionary still has
        // ReversePenetratePussy/Ass text, but R134 defines no such activity (taken out in v1.16.17).
        { key: "fuck", label: "fucks you", base: "fuck you", verb: String.raw`(?:fucks?|penetrates?|screws?)`, activities: ["PenetrateSlow", "PenetrateFast"] },
        // Items put on her (v1.16.15, DW 2026-11-23, from a player's suggestion). Seen from BC's own
        // "ActionUse"/"ActionSwap" message naming her as the target (R134 Dialog.js, ChatRoom.js
        // ChatRoomPublishAction), so only items put on through the game's item menu count.
        { key: "gag", label: "gags you", base: "gag you", verb: String.raw`(?:gags?|puts? a gag (?:on|in))`, object: String.raw`you(?:r mouth)?`, activities: [], items: ["ItemMouth", "ItemMouth2", "ItemMouth3"] },
        { key: "blindfold", label: "blindfolds you", base: "blindfold you", verb: String.raw`(?:blindfolds?|hoods?|puts? a (?:blindfold|hood) on)`, object: "you", activities: [], items: ["ItemHead"] },
        { key: "collar", label: "collars you", base: "collar you", verb: String.raw`(?:collars?|puts? a collar on)`, object: "you", activities: [], items: ["ItemNeck"] },
        { key: "arms", label: "ties your arms", base: "tie your arms", verb: String.raw`(?:ties?|binds?|cuffs?|restrains?)`, object: String.raw`your (?:arms|wrists|hands)(?: together| up)?`, activities: [], items: ["ItemArms", "ItemHands"] },
        { key: "legs", label: "ties your legs", base: "tie your legs", verb: String.raw`(?:ties?|binds?|cuffs?|restrains?)`, object: String.raw`your (?:legs|ankles|feet|thighs)(?: together)?`, activities: [], items: ["ItemLegs", "ItemFeet", "ItemBoots"] },
        { key: "bind", label: "ties you up", base: "tie you up", verb: String.raw`(?:ties?|binds?|cuffs?|restrains?|puts? (?:something|anything) on)`, object: String.raw`you(?: up| down)?`, activities: [], items: [] },
        // v1.16.19 (DW): any item the game marks chaste (Chaste, BreastChaste, ButtChaste: belts, cages,
        // bras, shields, and also diapers and the vacbed), in any slot. Above "lock", whose "locks you"
        // would otherwise claim "locks you in chastity".
        { key: "chastity", label: "locks you in chastity", base: "lock you in chastity", verb: String.raw`(?:locks?|puts?)`, object: String.raw`you in(?:to)? (?:a )?chastity(?: belt| cage| bra)?`, activities: [], items: [KIND_CHASTE] },
        // Plugs and vibes are separate (DW). A plug is anything in the butt slot (plugs, tails, beads).
        { key: "plug", label: "plugs you", base: "plug you", verb: String.raw`(?:plugs?|puts? an? (?:butt ?)?plug in)`, object: String.raw`you(?:r (?:ass|butt|bottom))?`, activities: [], items: ["ItemButt"] },
        // A vibe: a vibrator, egg or dildo in the vulva slot, not a cage or cockring (see voice.ts itemEventsOf).
        { key: "vibe", label: "puts a vibrator in you", base: "put a vibrator in you", verb: String.raw`(?:puts? an? (?:vibrator|vibe|dildo|egg|toy) (?:in|inside))`, object: String.raw`you(?:r pussy)?`, activities: [], items: [KIND_VIBE] },
        { key: "lock", label: "locks something on you", base: "lock something on you", verb: String.raw`(?:locks?)`, object: String.raw`(?:(?:something|anything) on you|you(?:r [a-z]+)?(?: up)?)`, activities: [], items: [], lock: true },
        { key: "any", label: "does anything to you", base: "do anything to you", verb: String.raw`(?:(?:do|does) (?:anything|something)(?: at all)? to|uses? an activity on|plays? with)`, activities: [] }
      ];
      COMPULSION_ACT_KEYS = COMPULSION_ACTS.map((a) => a.key);
    }
  });

  // node_modules/lz-string/libs/lz-string.js
  var require_lz_string = __commonJS({
    "node_modules/lz-string/libs/lz-string.js"(exports, module) {
      var LZString = (function() {
        var f = String.fromCharCode;
        var keyStrBase64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=";
        var keyStrUriSafe = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+-$";
        var baseReverseDic = {};
        function getBaseValue(alphabet, character) {
          if (!baseReverseDic[alphabet]) {
            baseReverseDic[alphabet] = {};
            for (var i = 0; i < alphabet.length; i++) {
              baseReverseDic[alphabet][alphabet.charAt(i)] = i;
            }
          }
          return baseReverseDic[alphabet][character];
        }
        var LZString2 = {
          compressToBase64: function(input) {
            if (input == null) return "";
            var res = LZString2._compress(input, 6, function(a) {
              return keyStrBase64.charAt(a);
            });
            switch (res.length % 4) {
              // To produce valid Base64
              default:
              // When could this happen ?
              case 0:
                return res;
              case 1:
                return res + "===";
              case 2:
                return res + "==";
              case 3:
                return res + "=";
            }
          },
          decompressFromBase64: function(input) {
            if (input == null) return "";
            if (input == "") return null;
            return LZString2._decompress(input.length, 32, function(index) {
              return getBaseValue(keyStrBase64, input.charAt(index));
            });
          },
          compressToUTF16: function(input) {
            if (input == null) return "";
            return LZString2._compress(input, 15, function(a) {
              return f(a + 32);
            }) + " ";
          },
          decompressFromUTF16: function(compressed) {
            if (compressed == null) return "";
            if (compressed == "") return null;
            return LZString2._decompress(compressed.length, 16384, function(index) {
              return compressed.charCodeAt(index) - 32;
            });
          },
          //compress into uint8array (UCS-2 big endian format)
          compressToUint8Array: function(uncompressed) {
            var compressed = LZString2.compress(uncompressed);
            var buf = new Uint8Array(compressed.length * 2);
            for (var i = 0, TotalLen = compressed.length; i < TotalLen; i++) {
              var current_value = compressed.charCodeAt(i);
              buf[i * 2] = current_value >>> 8;
              buf[i * 2 + 1] = current_value % 256;
            }
            return buf;
          },
          //decompress from uint8array (UCS-2 big endian format)
          decompressFromUint8Array: function(compressed) {
            if (compressed === null || compressed === void 0) {
              return LZString2.decompress(compressed);
            } else {
              var buf = new Array(compressed.length / 2);
              for (var i = 0, TotalLen = buf.length; i < TotalLen; i++) {
                buf[i] = compressed[i * 2] * 256 + compressed[i * 2 + 1];
              }
              var result = [];
              buf.forEach(function(c) {
                result.push(f(c));
              });
              return LZString2.decompress(result.join(""));
            }
          },
          //compress into a string that is already URI encoded
          compressToEncodedURIComponent: function(input) {
            if (input == null) return "";
            return LZString2._compress(input, 6, function(a) {
              return keyStrUriSafe.charAt(a);
            });
          },
          //decompress from an output of compressToEncodedURIComponent
          decompressFromEncodedURIComponent: function(input) {
            if (input == null) return "";
            if (input == "") return null;
            input = input.replace(/ /g, "+");
            return LZString2._decompress(input.length, 32, function(index) {
              return getBaseValue(keyStrUriSafe, input.charAt(index));
            });
          },
          compress: function(uncompressed) {
            return LZString2._compress(uncompressed, 16, function(a) {
              return f(a);
            });
          },
          _compress: function(uncompressed, bitsPerChar, getCharFromInt) {
            if (uncompressed == null) return "";
            var i, value, context_dictionary = {}, context_dictionaryToCreate = {}, context_c = "", context_wc = "", context_w = "", context_enlargeIn = 2, context_dictSize = 3, context_numBits = 2, context_data = [], context_data_val = 0, context_data_position = 0, ii;
            for (ii = 0; ii < uncompressed.length; ii += 1) {
              context_c = uncompressed.charAt(ii);
              if (!Object.prototype.hasOwnProperty.call(context_dictionary, context_c)) {
                context_dictionary[context_c] = context_dictSize++;
                context_dictionaryToCreate[context_c] = true;
              }
              context_wc = context_w + context_c;
              if (Object.prototype.hasOwnProperty.call(context_dictionary, context_wc)) {
                context_w = context_wc;
              } else {
                if (Object.prototype.hasOwnProperty.call(context_dictionaryToCreate, context_w)) {
                  if (context_w.charCodeAt(0) < 256) {
                    for (i = 0; i < context_numBits; i++) {
                      context_data_val = context_data_val << 1;
                      if (context_data_position == bitsPerChar - 1) {
                        context_data_position = 0;
                        context_data.push(getCharFromInt(context_data_val));
                        context_data_val = 0;
                      } else {
                        context_data_position++;
                      }
                    }
                    value = context_w.charCodeAt(0);
                    for (i = 0; i < 8; i++) {
                      context_data_val = context_data_val << 1 | value & 1;
                      if (context_data_position == bitsPerChar - 1) {
                        context_data_position = 0;
                        context_data.push(getCharFromInt(context_data_val));
                        context_data_val = 0;
                      } else {
                        context_data_position++;
                      }
                      value = value >> 1;
                    }
                  } else {
                    value = 1;
                    for (i = 0; i < context_numBits; i++) {
                      context_data_val = context_data_val << 1 | value;
                      if (context_data_position == bitsPerChar - 1) {
                        context_data_position = 0;
                        context_data.push(getCharFromInt(context_data_val));
                        context_data_val = 0;
                      } else {
                        context_data_position++;
                      }
                      value = 0;
                    }
                    value = context_w.charCodeAt(0);
                    for (i = 0; i < 16; i++) {
                      context_data_val = context_data_val << 1 | value & 1;
                      if (context_data_position == bitsPerChar - 1) {
                        context_data_position = 0;
                        context_data.push(getCharFromInt(context_data_val));
                        context_data_val = 0;
                      } else {
                        context_data_position++;
                      }
                      value = value >> 1;
                    }
                  }
                  context_enlargeIn--;
                  if (context_enlargeIn == 0) {
                    context_enlargeIn = Math.pow(2, context_numBits);
                    context_numBits++;
                  }
                  delete context_dictionaryToCreate[context_w];
                } else {
                  value = context_dictionary[context_w];
                  for (i = 0; i < context_numBits; i++) {
                    context_data_val = context_data_val << 1 | value & 1;
                    if (context_data_position == bitsPerChar - 1) {
                      context_data_position = 0;
                      context_data.push(getCharFromInt(context_data_val));
                      context_data_val = 0;
                    } else {
                      context_data_position++;
                    }
                    value = value >> 1;
                  }
                }
                context_enlargeIn--;
                if (context_enlargeIn == 0) {
                  context_enlargeIn = Math.pow(2, context_numBits);
                  context_numBits++;
                }
                context_dictionary[context_wc] = context_dictSize++;
                context_w = String(context_c);
              }
            }
            if (context_w !== "") {
              if (Object.prototype.hasOwnProperty.call(context_dictionaryToCreate, context_w)) {
                if (context_w.charCodeAt(0) < 256) {
                  for (i = 0; i < context_numBits; i++) {
                    context_data_val = context_data_val << 1;
                    if (context_data_position == bitsPerChar - 1) {
                      context_data_position = 0;
                      context_data.push(getCharFromInt(context_data_val));
                      context_data_val = 0;
                    } else {
                      context_data_position++;
                    }
                  }
                  value = context_w.charCodeAt(0);
                  for (i = 0; i < 8; i++) {
                    context_data_val = context_data_val << 1 | value & 1;
                    if (context_data_position == bitsPerChar - 1) {
                      context_data_position = 0;
                      context_data.push(getCharFromInt(context_data_val));
                      context_data_val = 0;
                    } else {
                      context_data_position++;
                    }
                    value = value >> 1;
                  }
                } else {
                  value = 1;
                  for (i = 0; i < context_numBits; i++) {
                    context_data_val = context_data_val << 1 | value;
                    if (context_data_position == bitsPerChar - 1) {
                      context_data_position = 0;
                      context_data.push(getCharFromInt(context_data_val));
                      context_data_val = 0;
                    } else {
                      context_data_position++;
                    }
                    value = 0;
                  }
                  value = context_w.charCodeAt(0);
                  for (i = 0; i < 16; i++) {
                    context_data_val = context_data_val << 1 | value & 1;
                    if (context_data_position == bitsPerChar - 1) {
                      context_data_position = 0;
                      context_data.push(getCharFromInt(context_data_val));
                      context_data_val = 0;
                    } else {
                      context_data_position++;
                    }
                    value = value >> 1;
                  }
                }
                context_enlargeIn--;
                if (context_enlargeIn == 0) {
                  context_enlargeIn = Math.pow(2, context_numBits);
                  context_numBits++;
                }
                delete context_dictionaryToCreate[context_w];
              } else {
                value = context_dictionary[context_w];
                for (i = 0; i < context_numBits; i++) {
                  context_data_val = context_data_val << 1 | value & 1;
                  if (context_data_position == bitsPerChar - 1) {
                    context_data_position = 0;
                    context_data.push(getCharFromInt(context_data_val));
                    context_data_val = 0;
                  } else {
                    context_data_position++;
                  }
                  value = value >> 1;
                }
              }
              context_enlargeIn--;
              if (context_enlargeIn == 0) {
                context_enlargeIn = Math.pow(2, context_numBits);
                context_numBits++;
              }
            }
            value = 2;
            for (i = 0; i < context_numBits; i++) {
              context_data_val = context_data_val << 1 | value & 1;
              if (context_data_position == bitsPerChar - 1) {
                context_data_position = 0;
                context_data.push(getCharFromInt(context_data_val));
                context_data_val = 0;
              } else {
                context_data_position++;
              }
              value = value >> 1;
            }
            while (true) {
              context_data_val = context_data_val << 1;
              if (context_data_position == bitsPerChar - 1) {
                context_data.push(getCharFromInt(context_data_val));
                break;
              } else context_data_position++;
            }
            return context_data.join("");
          },
          decompress: function(compressed) {
            if (compressed == null) return "";
            if (compressed == "") return null;
            return LZString2._decompress(compressed.length, 32768, function(index) {
              return compressed.charCodeAt(index);
            });
          },
          _decompress: function(length, resetValue, getNextValue) {
            var dictionary = [], next, enlargeIn = 4, dictSize = 4, numBits = 3, entry = "", result = [], i, w, bits, resb, maxpower, power, c, data = { val: getNextValue(0), position: resetValue, index: 1 };
            for (i = 0; i < 3; i += 1) {
              dictionary[i] = i;
            }
            bits = 0;
            maxpower = Math.pow(2, 2);
            power = 1;
            while (power != maxpower) {
              resb = data.val & data.position;
              data.position >>= 1;
              if (data.position == 0) {
                data.position = resetValue;
                data.val = getNextValue(data.index++);
              }
              bits |= (resb > 0 ? 1 : 0) * power;
              power <<= 1;
            }
            switch (next = bits) {
              case 0:
                bits = 0;
                maxpower = Math.pow(2, 8);
                power = 1;
                while (power != maxpower) {
                  resb = data.val & data.position;
                  data.position >>= 1;
                  if (data.position == 0) {
                    data.position = resetValue;
                    data.val = getNextValue(data.index++);
                  }
                  bits |= (resb > 0 ? 1 : 0) * power;
                  power <<= 1;
                }
                c = f(bits);
                break;
              case 1:
                bits = 0;
                maxpower = Math.pow(2, 16);
                power = 1;
                while (power != maxpower) {
                  resb = data.val & data.position;
                  data.position >>= 1;
                  if (data.position == 0) {
                    data.position = resetValue;
                    data.val = getNextValue(data.index++);
                  }
                  bits |= (resb > 0 ? 1 : 0) * power;
                  power <<= 1;
                }
                c = f(bits);
                break;
              case 2:
                return "";
            }
            dictionary[3] = c;
            w = c;
            result.push(c);
            while (true) {
              if (data.index > length) {
                return "";
              }
              bits = 0;
              maxpower = Math.pow(2, numBits);
              power = 1;
              while (power != maxpower) {
                resb = data.val & data.position;
                data.position >>= 1;
                if (data.position == 0) {
                  data.position = resetValue;
                  data.val = getNextValue(data.index++);
                }
                bits |= (resb > 0 ? 1 : 0) * power;
                power <<= 1;
              }
              switch (c = bits) {
                case 0:
                  bits = 0;
                  maxpower = Math.pow(2, 8);
                  power = 1;
                  while (power != maxpower) {
                    resb = data.val & data.position;
                    data.position >>= 1;
                    if (data.position == 0) {
                      data.position = resetValue;
                      data.val = getNextValue(data.index++);
                    }
                    bits |= (resb > 0 ? 1 : 0) * power;
                    power <<= 1;
                  }
                  dictionary[dictSize++] = f(bits);
                  c = dictSize - 1;
                  enlargeIn--;
                  break;
                case 1:
                  bits = 0;
                  maxpower = Math.pow(2, 16);
                  power = 1;
                  while (power != maxpower) {
                    resb = data.val & data.position;
                    data.position >>= 1;
                    if (data.position == 0) {
                      data.position = resetValue;
                      data.val = getNextValue(data.index++);
                    }
                    bits |= (resb > 0 ? 1 : 0) * power;
                    power <<= 1;
                  }
                  dictionary[dictSize++] = f(bits);
                  c = dictSize - 1;
                  enlargeIn--;
                  break;
                case 2:
                  return result.join("");
              }
              if (enlargeIn == 0) {
                enlargeIn = Math.pow(2, numBits);
                numBits++;
              }
              if (dictionary[c]) {
                entry = dictionary[c];
              } else {
                if (c === dictSize) {
                  entry = w + w.charAt(0);
                } else {
                  return null;
                }
              }
              result.push(entry);
              dictionary[dictSize++] = w + entry.charAt(0);
              enlargeIn--;
              w = entry;
              if (enlargeIn == 0) {
                enlargeIn = Math.pow(2, numBits);
                numBits++;
              }
            }
          }
        };
        return LZString2;
      })();
      if (typeof define === "function" && define.amd) {
        define(function() {
          return LZString;
        });
      } else if (typeof module !== "undefined" && module != null) {
        module.exports = LZString;
      } else if (typeof angular !== "undefined" && angular != null) {
        angular.module("LZString", []).factory("LZString", function() {
          return LZString;
        });
      }
    }
  });

  // src/curve.ts
  function valueFromCount(count, h) {
    const n = Math.max(0, count);
    return 100 * n / (n + h);
  }
  function countFromValue(value, h) {
    const v = Math.max(0, Math.min(99.9, value));
    return h * v / (100 - v);
  }
  var H_TRUST, H_EXPERIENCE;
  var init_curve = __esm({
    "src/curve.ts"() {
      H_TRUST = 25;
      H_EXPERIENCE = 25;
    }
  });

  // src/extreme.ts
  function extremeLocked() {
    return getExtremeLock() !== null;
  }
  function extremeExpired(now = Date.now()) {
    const lock = getExtremeLock();
    return !!lock && now >= lock.until;
  }
  function dateText(ms) {
    return new Date(ms).toLocaleDateString(void 0, { weekday: "short", month: "short", day: "numeric" });
  }
  function extremeBannerText(now = Date.now()) {
    const lock = getExtremeLock();
    if (!lock) return "";
    return now >= lock.until ? "Read-only: your Extreme lock period has ended. Choose what happens next to unlock. /echs safeword always ends a trance." : `Read-only: Extreme lock until ${dateText(lock.until)}. /echs safeword always ends a trance.`;
  }
  function extremeRefusal(now = Date.now()) {
    const lock = getExtremeLock();
    if (!lock) return "";
    return now >= lock.until ? "Locked by Extreme: open your ECHS settings to choose whether to renew or unlock." : `Locked by Extreme until ${dateText(lock.until)}. /echs safeword always ends a trance.`;
  }
  function extremeWarning() {
    return [
      `Extreme makes your settings read-only for ${EXTREME_TRIAL_DAYS} days, even switching hypnosis off. New triggers can still be planted, but nobody can make you forget one, not even its planter.`,
      "/echs safeword always ends a trance, locked or not. Keyholders you have chosen (/echs keyholder) can still change your settings for you, and end the lock.",
      "To unlock early you must run /echs reset confirm, which also erases all your trust, triggers and stats. You can also switch ECHS off in your userscript manager (Tampermonkey, or whatever loaded it).",
      `After the ${EXTREME_TRIAL_DAYS} days you choose: go back to editable settings, or commit to ${EXTREME_MONTH_DAYS} days at a time.`
    ];
  }
  function renewalPrompt() {
    const lock = getExtremeLock();
    if (!lock) return null;
    return lock.stage === "trial" ? { title: `Your ${EXTREME_TRIAL_DAYS}-day Extreme trial has ended. How was your experience?`, unlock: "Return to editable settings", renew: `Commit to ${EXTREME_MONTH_DAYS} days` } : { title: `Your ${EXTREME_MONTH_DAYS}-day Extreme lock has expired. Continue for another ${EXTREME_MONTH_DAYS} days?`, unlock: "Unlock and edit settings", renew: `Renew for ${EXTREME_MONTH_DAYS} days` };
  }
  function answerRenewal(renew, now = Date.now()) {
    if (renew) {
      const lock = startExtremeLock("month", now);
      log(`Extreme lock renewed until ${new Date(lock.until).toISOString()}`);
      return `Extreme renewed for ${EXTREME_MONTH_DAYS} days, until ${dateText(lock.until)}.`;
    }
    clearExtremeLock();
    log("Extreme lock ended by the player at renewal");
    return "Extreme lock ended. Your settings are editable again, and nothing in them has changed.";
  }
  function startExtremeTrial(now = Date.now()) {
    const lock = startExtremeLock("trial", now);
    log(`Extreme trial lock until ${new Date(lock.until).toISOString()}`);
    return `Extreme applied. Your settings are read-only until ${dateText(lock.until)}.`;
  }
  function exitExtreme() {
    if (!extremeLocked()) return "No Extreme lock is set.";
    clearExtremeLock();
    log("Extreme lock ended by /echs exit_extreme");
    return "Extreme lock ended. Your settings are editable again; trust, triggers and stats are untouched.";
  }
  var EXTREME_SESSION_MINUTES;
  var init_extreme = __esm({
    "src/extreme.ts"() {
      init_log();
      init_storage();
      EXTREME_SESSION_MINUTES = 60;
    }
  });

  // src/flavor.ts
  function pick(options) {
    return options[Math.floor(Math.random() * options.length)];
  }
  function flavor(key) {
    return pick(LINES[key]);
  }
  function publicFlavor(key) {
    const options = PUBLIC_LINES[key];
    return options ? fillTokens(pick(options)) : null;
  }
  function announce(key) {
    tellPlayer(flavor(key));
    const seen3 = publicFlavor(key);
    if (seen3) tellRoom(seen3);
  }
  function announceOthersFade(kind) {
    tellPlayer(
      pick(
        kind === "voice" ? [
          "Other voices murmur somewhere far away. They don't matter.",
          "Someone else is talking. The words slide past without landing.",
          "There's talk at the edge of the room, soft and meaningless.",
          "Voices drift by. None of them are the one you listen to.",
          "The room hums with words that aren't for you."
        ] : [
          "Voices wash past. None of them are saying your name.",
          "Words drift by, not meant for you, so they don't stay.",
          "The room murmurs on. Nothing in it is yours to hear.",
          "Someone speaks, but not to you, and it fades before it arrives."
        ]
      )
    );
  }
  function announceBodyPartApplied(part) {
    tellPlayer(
      pick([
        `Touching your ${part} stops being one of the things you are going to do.`,
        `Your ${part} quietly moves out of your own reach.`,
        `You will be leaving your ${part} alone now, and you do not mind.`
      ])
    );
  }
  function announceBodyPart(part) {
    tellPlayer(bodyPartFlavor(part));
    tellRoom(
      fillTokens(
        pick([
          `{name} reaches for {their} ${part}, then seems to change {their} mind.`,
          `{name} half-reaches for {their} ${part} and loses interest partway.`,
          `{name}'s hands get as far as {their} ${part} before drifting away.`
        ])
      )
    );
  }
  function bodyPartFlavor(part) {
    const options = [
      `Your hands move towards your ${part}, then you change your mind. You do not need to touch them.`,
      `You reach for your ${part} and lose interest halfway there.`,
      `Touching your ${part} stops seeming like something you were going to do.`,
      `Your hands get as far as your ${part} before forgetting why.`
    ];
    return options[Math.floor(Math.random() * options.length)];
  }
  function announceInductionBegin() {
    tellRoom(
      fillTokens(
        pick([
          "{name}'s eyes soften and go distant as a low voice draws {their} attention in.",
          "{name} goes quiet and still, {their} whole focus narrowing to a single voice.",
          "{name}'s gaze drifts, catches, and settles on something the rest of the room cannot hear."
        ])
      )
    );
  }
  function inductionMissLine() {
    return pick([
      "The attempt doesn't quite land.",
      "Something in you almost gives, and then doesn't.",
      "The pull thins out before it reaches anything.",
      "For a moment it nearly catches. The moment passes.",
      "You feel the shape of it, and stay exactly where you are."
    ]);
  }
  function inductionSpentLine() {
    return pick([
      "The attempt fades. You feel clear-headed, and harder to reach for a while.",
      "Whatever was reaching for you lets go. Your head is your own, and stays that way a while.",
      "It ebbs away and does not come back. You feel steadier, and less easy to move."
    ]);
  }
  function announceInductionMiss() {
    tellRoom(
      fillTokens(
        pick([
          "{name}'s eyes flutter, drift, and then find the room again.",
          "Something almost settles over {name}, and then lifts.",
          "{name} sways a little, blinks, and the distance goes out of {their} gaze.",
          "For a breath {name} is somewhere else. Then {name} isn't."
        ])
      )
    );
  }
  function hypnotistMissFlavor(subject) {
    return pick([
      `${subject} almost goes, and doesn't.`,
      `Something in ${subject} nearly gives way, then settles.`,
      `It reaches ${subject} and slides off.`,
      `${subject} wavers for a moment, and stays put.`
    ]);
  }
  function announceTranceEnter() {
    tellRoom(
      fillTokens(
        pick([
          "{name}'s eyes slip half-closed, and {their} whole body lets go.",
          "Something in {name} gives way, and the tension goes out of {them}, soft and unhurried.",
          "{name} sinks, breath slowing, wearing the loose calm of someone gone well under."
        ])
      )
    );
  }
  function tranceExpiryLine() {
    return pick([
      "The trance thins out on its own, and you surface slowly.",
      "Whatever was holding you under loosens by itself, and the room comes back.",
      "The calm drains away of its own accord, and your head is your own again."
    ]);
  }
  function announceTranceExpiry() {
    tellRoom(
      fillTokens(
        pick([
          "{name} blinks slowly, and the distance goes out of {their} eyes as the trance wears off.",
          "The looseness drains out of {name} by degrees, and {name} surfaces on {their} own.",
          "{name} stirs and draws a longer breath, the trance having quietly run its course."
        ])
      )
    );
  }
  function hypnotistExpiryFlavor(subject) {
    return pick([
      `${subject} comes up out of the trance unprompted.`,
      `The trance lets go of ${subject} by itself.`,
      `${subject} drifts back up out of trance.`
    ]);
  }
  var PUBLIC_LINES, LINES;
  var init_flavor = __esm({
    "src/flavor.ts"() {
      init_notify();
      PUBLIC_LINES = {
        "movement-block": [
          "{name} goes very still, mid-motion.",
          "{name} stops moving, as though the idea had gone."
        ],
        "movement-release": ["{name} moves again, a little unsteadily.", "Something lets go of {name}."],
        "movement-lock": [
          "{name} goes perfectly still, as if set in stone.",
          "{name} stops, and stays stopped, like a statue."
        ],
        // Follow is observable in the same way going still is: nobody sees the compulsion land,
        // but they see {name} close the distance and keep it closed. Naming {name} is required —
        // room lines carry no sender.
        "follow-block": [
          "{name} stays close, unwilling to let any distance open.",
          "{name} keeps near, as though on an invisible leash."
        ],
        "follow-release": ["{name} steps back, {their} own distance to keep again."],
        "deepen-surface": [
          "{name} stirs, surfacing a little.",
          "{name}'s eyes flicker, a little more awake than before."
        ],
        "deepen-woke": [
          "{name} blinks hard, and comes fully awake.",
          "{name} shakes {their} head and surfaces, awake."
        ],
        deepen: [
          "{name}'s head lolls forward as {their} breathing slows further.",
          "{name} sags a little, sinking further away.",
          "{name}'s eyelids grow heavier, {their} breathing slow and even."
        ],
        kneel: ["{name} melts down to {their} knees and looks quietly content to be there.", "{name} kneels, unhurried and unquestioning, as if it were the sweetest idea in the world."],
        stand: ["{name} rises, without seeming to decide to.", "{name} is on {their} feet again."],
        // Every pose is as visible as kneeling, so each gets a room line. The body moves first and
        // the face stays soft, the same register as kneel.
        "kneel-spread": ["{name} sinks to {their} knees and lets them drift apart, unhurried."],
        "legs-spread": ["{name}'s feet slide apart until {their} stance is wide and open."],
        "legs-closed": ["{name}'s feet draw together and stay there, neat and still."],
        "all-fours": ["{name} goes down onto {their} hands and knees and stays there, content."],
        "lie-down": ["{name} lowers {themselves} to the floor and lies there, face down and quiet."],
        "hands-behind": ["{name}'s hands find each other behind {their} back and stay clasped there."],
        "arms-behind": ["{name}'s arms fold behind {their} back, forearms laid neatly together."],
        "elbows-behind": ["{name}'s elbows draw back behind {them} until they almost touch."],
        "arms-up": ["{name}'s arms rise over {their} head and stay there."],
        "arms-out": ["{name}'s arms lift out to either side and hold there, level."],
        "arms-relax": ["{name}'s arms drift down to {their} sides."],
        "pose-blocked": ["{name} shifts, trying to obey, but {their} body will not go there."],
        // A face is as visible as a pose, so each gets a room line too.
        "tongue-hang": ["{name}'s tongue slips out and hangs there, {their} eyes rolling up and away."],
        "tongue-out": ["The tip of {name}'s tongue peeks out between {their} lips and stays there."],
        "mouth-open": ["{name}'s mouth falls open and stays that way."],
        "mouth-parted": ["{name}'s lips part softly."],
        "lip-bite": ["{name} catches {their} lower lip between {their} teeth."],
        smile: ["A slow, dreamy smile spreads across {name}'s face."],
        grin: ["{name} breaks into a wide, helpless grin."],
        smirk: ["One corner of {name}'s mouth curls up into a smirk."],
        pout: ["{name}'s lower lip pushes out into a pout."],
        moan: ["{name}'s lips shape a soft, silent moan."],
        "mouth-close": ["{name}'s mouth closes and {their} lips settle."],
        "eyes-closed": ["{name}'s eyes drift closed."],
        "eyes-wide": ["{name}'s eyes go wide."],
        "eyes-dazed": ["{name}'s eyes glaze over, empty and soft."],
        "eyes-hearts": ["{name}'s eyes go soft, little hearts shining in them."],
        "eyes-open": ["{name}'s eyes open again."],
        blush: ["A deep blush rises in {name}'s cheeks."],
        frown: ["{name}'s mouth turns down into a frown."],
        "mouth-sad": ["{name}'s face falls, sad and soft."],
        wince: ["{name} winces, {their} mouth pulling tight."],
        "brows-raised": ["{name}'s eyebrows lift."],
        "brow-raise": ["One of {name}'s eyebrows arches up."],
        "brows-furrow": ["{name}'s brow furrows."],
        drool: ["A thin line of drool slips from the corner of {name}'s mouth."],
        tears: ["Tears well up and spill down {name}'s cheeks."],
        "face-dry": ["{name}'s face is dry again."],
        "face-relax": ["{name}'s face smooths out and goes quiet."],
        "face-blocked": ["{name}'s face twitches, trying to obey, but will not quite do it."],
        // Placing a restriction is invisible — nothing happens for anyone to see. Only bumping
        // INTO one is observable, which is why the attempt keys carry the public lines and the
        // apply keys mostly do not. Movement and posture are the exceptions: going still and
        // kneeling are visible in themselves.
        // Undressing is the most observable thing in the add-on — it changes the character
        // everyone in the room is looking at, so unlike every other apply-time effect these get
        // a public line rather than staying silent.
        undress: [
          "{name} slips out of something slow and dreamy, and doesn't seem to mind being watched.",
          "{name}'s hands undo a fastening while {their} face stays somewhere soft and far away.",
          "Something of {name}'s comes off, set aside without a glance, unhurried and unbothered."
        ],
        "undress-all": [
          "{name} undresses steadily, piece after piece, dreamy and unhurried and glad to be seen.",
          "{name} bares everything with the soft, unbothered thoroughness of a habit."
        ],
        "undress-blocked": [
          "{name}'s hands move to undress and stop, held.",
          "{name} starts to undo something and cannot make {their} hands finish."
        ],
        "undress-frozen": [
          "{name} does not move to undress. {name} does not move at all."
        ],
        // A ghost is visible from outside as a hesitation and no more — which is exactly what it
        // is. The room should not be able to tell it apart from someone losing their thread.
        "trigger-ghost": [
          "{name} pauses, as though half-hearing {their} own name.",
          "Something goes across {name}'s face and does not stay."
        ],
        "clothing-blocked-attempt": [
          "{name} reaches for {their} clothes, and {their} hand drifts away again.",
          "{name} half-reaches for a fastening and seems to forget why."
        ],
        "selftouch-frozen": ["{name} twitches towards {themselves}, and nothing moves."],
        "selftouch-blocked": [
          "{name} starts to reach for {themselves}, aches to, and doesn't.",
          "{name}'s hands stay exactly where they are, though {their} whole body plainly wishes otherwise."
        ],
        "speech-blocked-attempt": [
          "{name} opens {their} mouth, and nothing comes out.",
          "{name} tries to say something, and does not."
        ],
        "orgasm-refused": ["{name} strains for it, trembling, and something holds {them} back."],
        "orgasm-held": ["{name} shudders right at the brink, and does not go over."]
      };
      LINES = {
        "movement-block": [
          "Your body simply stops listening to you.",
          "You tell your legs to move. Nothing happens.",
          "Somewhere far off you decide to move, and the message never arrives."
        ],
        "movement-lock": [
          "You go still, all the way through. Not even another's hands could move you now.",
          "You set like stone. Whoever tries to move you will find you exactly where you are.",
          "Your body locks in place, and stays locked, whoever reaches for it."
        ],
        "movement-release": [
          "Control seeps back into your limbs.",
          "Your body is yours again. You hadn't noticed it stopped being.",
          "Something lets go of you, and you can move."
        ],
        "follow-block": [
          "Being near them is where you belong. The thought of letting distance open is faintly unbearable.",
          "Wherever they go, you go. It does not feel like a decision.",
          "An invisible tether draws you to their side, and staying there is the only comfortable place to be."
        ],
        "follow-release": [
          "The tether loosens. You can be your own distance from them again.",
          "The pull to stay near fades, and where you stand is your own choice once more."
        ],
        // Apply-time: a possibility closing, with nothing reached for yet.
        "clothing-block": [
          "The idea of changing your clothes quietly stops being available.",
          "Your clothes settle into being simply what you are wearing, not something you could alter.",
          "Somewhere between you and your own buttons, a decision gets made without you."
        ],
        // Attempt-time: the moment you actually walk into it.
        "clothing-blocked-attempt": [
          "You reach for a fastening and forget what you were reaching for.",
          "Your hands will not go near your clothes, and you stop wondering why.",
          "The thought of changing slips away before you can hold on to it."
        ],
        "clothing-release": [
          "You could change your clothes, if you wanted to. The idea is available again.",
          "Whatever was standing between you and your clothes quietly isn't.",
          "Your hands remember what they were for."
        ],
        kneel: [
          "Your knees fold sweetly under you before you decide anything.",
          "Down feels right, and something in you is quietly pleased to go there.",
          "You are kneeling. You don't remember choosing to, and you like it here."
        ],
        stand: [
          "You rise, without quite deciding to.",
          "Something lifts you back onto your feet.",
          "You are standing again. The floor lets you go."
        ],
        "kneel-spread": ["You sink to your knees, and they drift apart on their own. It feels right to be open like this."],
        "legs-spread": ["Your feet slide apart. You don't remember deciding to, and you stay that way."],
        "legs-closed": ["Your feet draw together, and they stay there without being asked twice."],
        "all-fours": ["Down onto your hands and knees, and it feels like where you belong."],
        "lie-down": ["You lower yourself to the floor, face down, and the floor holds you."],
        "hands-behind": ["Your hands find each other behind your back and stay clasped there."],
        "arms-behind": ["Your arms fold behind your back, forearms together, as if tied."],
        "elbows-behind": ["Your elbows draw back until they nearly touch. It pulls, and you let it."],
        "arms-up": ["Your arms rise over your head and stay there, light and obedient."],
        "arms-out": ["Your arms lift out to either side and hold, level and steady."],
        "arms-relax": ["Your arms drift back down to your sides. They are yours again."],
        "pose-blocked": ["Your body tries to obey and cannot. Something already holding you won't let it."],
        "tongue-hang": ["Your tongue slides out and hangs there, and your eyes roll up and away. You can't seem to mind."],
        "tongue-out": ["The tip of your tongue slips out between your lips and stays there, silly and obedient."],
        "mouth-open": ["Your mouth falls open. It stays open, waiting."],
        "mouth-parted": ["Your lips part on their own, just a little."],
        "lip-bite": ["Your teeth find your lower lip and hold it."],
        smile: ["A smile spreads across your face before you know why. It feels good to wear it."],
        grin: ["You grin, wide and helpless, and can't stop."],
        smirk: ["One side of your mouth curls up, all on its own."],
        pout: ["Your lower lip pushes out into a pout."],
        moan: ["Your lips shape a moan, soft and silent."],
        "mouth-close": ["Your mouth closes. Your lips are yours again."],
        "eyes-closed": ["Your eyes close. They are so much happier closed."],
        "eyes-wide": ["Your eyes go wide."],
        "eyes-dazed": ["Your eyes glaze over. There's nothing behind them that needs looking out."],
        "eyes-hearts": ["Your eyes go soft and full of hearts."],
        "eyes-open": ["Your eyes open again."],
        blush: ["Warmth floods into your cheeks, and you blush and blush."],
        frown: ["Your mouth turns down into a frown."],
        "mouth-sad": ["Your face falls. You feel small and sad, and you let it show."],
        wince: ["You wince before you know why."],
        "brows-raised": ["Your eyebrows lift."],
        "brow-raise": ["One eyebrow arches up, all on its own."],
        "brows-furrow": ["Your brow furrows."],
        drool: ["Your mouth goes slack and you drool, and you can't seem to mind."],
        tears: ["Tears well up and spill over. You let them."],
        "face-dry": ["Your face is dry again."],
        "face-relax": ["Your face smooths out and softens. It's yours again."],
        "face-blocked": ["Your face tries to obey and can't quite do it."],
        "speech-block": [
          "You go to answer and find there is nothing to answer with.",
          "The words are there. The way out of your mouth is not.",
          "Speaking stops seeming like something you know how to do."
        ],
        "speech-release": [
          "Your voice is handed back to you.",
          "The way to your own words opens up again.",
          "You could speak now. The thought arrives whole this time."
        ],
        "words-veil": [
          "The words go soft at the edges. You stop catching them, and somehow it doesn't matter.",
          "Their voice turns to a warm murmur. You won't know what it says. You'll just find yourself doing it.",
          "You stop following the words. They go somewhere under your listening."
        ],
        "words-veil-release": [
          "The murmur sharpens back into words you can follow.",
          "Their words come clear again."
        ],
        "hear-voice": [
          "The room goes quiet around one voice. It's the only one that reaches you now.",
          "Every other voice slides out of focus. One stays sharp, and it's the one that matters.",
          "You stop listening to the room. There's only one voice worth hearing."
        ],
        "hear-name": [
          "The room softens into murmur. Only your name cuts through it.",
          "Voices blur together. If one says your name, you'll hear it.",
          "Talk that isn't meant for you stops reaching you."
        ],
        "sight-dim": [
          "The room dims, as if someone turned the lights down.",
          "Your vision softens and greys at the edges.",
          "Everything is a little harder to make out now."
        ],
        "sight-dark": [
          "The dark closes in. You can barely make anything out.",
          "Shapes blur into shadow. You can hardly see.",
          "Most of the light slips away from your eyes."
        ],
        "sight-blind": [
          "Everything goes black. Your eyes are open, and there is nothing to see.",
          "The last of the light fades, and the darkness is complete.",
          "You cannot see. The dark doesn't feel like something to fight."
        ],
        "sight-release": [
          "Light seeps back in, and the room takes shape again.",
          "Your vision clears.",
          "You can see again."
        ],
        "sight-capped": ["The dark deepens, but not all the way. Some light stays with you."],
        "hear-release": [
          "The room's voices come back, one after another.",
          "Sound fills back in around you. You can hear everyone again.",
          "The murmur sharpens into words again, all of them."
        ],
        // Suppression flavor leans on absence rather than sensation — the point isn't that it
        // feels different, it's that nothing arrives to be noticed in the first place.
        "awareness-block": [
          "Things are happening to you. None of them seem worth noticing.",
          "Whatever is being done, it stops reaching you somewhere on the way.",
          "You stop keeping track of what is being done to you. It was never important."
        ],
        "awareness-release": [
          "You start noticing what's being done to you again.",
          "The world reattaches itself to your body.",
          "Details you had stopped collecting begin arriving again."
        ],
        // The per-category lines. Clothing and bondage had no wording of their own because they
        // had no suggestion of their own — only touch did — and "you will not notice your
        // clothing" landed on the broad line, which took whatever else was permitted along with
        // it and said the broad thing. Same register as awareness-block: absence, not sensation.
        "clothing-awareness-block": [
          "What you are wearing stops being something you keep track of.",
          "Clothes come and go. It does not seem to be your concern.",
          "Whatever is on you is on you. You stop checking."
        ],
        "clothing-awareness-release": [
          "You notice what you are wearing again.",
          "Your clothes are yours to keep track of once more."
        ],
        "bondage-awareness-block": [
          "Whatever holds you holds you. You stop noticing it being put there.",
          "Rope and leather become part of the furniture.",
          "Restraint arrives without an announcement."
        ],
        "bondage-awareness-release": [
          "You notice what holds you again.",
          "Every knot and buckle reports back."
        ],
        "touch-block": [
          "Hands on you stop registering as anything at all.",
          "You are being touched. The information simply doesn't arrive.",
          "Touch happens somewhere far away from wherever you are."
        ],
        "touch-release": [
          "You can feel where you're being touched again.",
          "Your skin starts reporting back.",
          "Touch reaches you again, arriving where it should."
        ],
        // Numbness is the sensation, not the knowing — so these describe a body that has gone
        // quiet rather than attention that has wandered. The subject can still SEE they are
        // being touched, which is the difference from touch-block above and is deliberate:
        // watching it happen and feeling nothing is the better half of this.
        "numb-block": [
          "You can see it happening. Your body declines to have an opinion about it.",
          "Hands move over you and land on nothing at all.",
          "Somewhere between your skin and you, the message stops being delivered.",
          "You are being touched, and it is happening to somebody else's body."
        ],
        "numb-release": [
          "Your body comes back, all at once, and remembers what it was feeling.",
          "Sensation returns to your skin like warmth to a cold hand.",
          "You can feel again, and everything that was quiet is suddenly not."
        ],
        // Undressing is the most observable thing in the add-on — it changes the character
        // everyone in the room is looking at. These read as the hands acting first and the
        // intention arriving late, same register as the rest, but they are not secrets.
        undress: [
          "Your hands find the fastening before you've decided anything, and go willingly.",
          "It comes off easy, and some warm, unhurried part of you is glad to be seen.",
          "Taking it off feels like the obvious, pleasant thing to have been doing."
        ],
        "undress-all": [
          "Your hands work without consulting you, unhurried, until there is nothing left to bare.",
          "Piece by piece it goes, and none of it feels like a decision \u2014 only something easy and warm.",
          "You undress the way you would sink into a habit \u2014 thorough, dreamy, glad to."
        ],
        "effect-failed": [
          "The words reach you, but for once your body does not answer them.",
          "Something tries to settle over you and slides off."
        ],
        "follow-unavailable": [
          "The urge to follow rises, and finds nowhere to go.",
          "Something wants you at their side, and cannot take you there."
        ],
        "undress-bare": [
          "Your hands go looking for something to take off and find nothing there.",
          "There is nothing left to remove. Your hands settle again."
        ],
        "undress-blocked": [
          "Your hands try, and something holds them where they are.",
          "You go to undress and find you cannot \u2014 something else has that decision."
        ],
        // Deliberately worded like selftouch-frozen's third line, because it is the same fact:
        // you were told to do something with your hands and your hands are not yours right now.
        "undress-frozen": [
          "Undressing would require moving, and you cannot move at all.",
          "You are told to undress. Nothing of yours so much as shifts."
        ],
        // Deliberately says nothing about triggers, and never names one. The subject is not told
        // what almost happened — that is the whole of what a trigger keeps back — only that
        // something reached for them and did not arrive.
        "trigger-ghost": [
          "Something in you turns over, faintly, and settles again.",
          "A word goes past you and almost catches. Almost.",
          "For a moment you were about to do something. The moment goes."
        ],
        "trigger-reinforced": [
          "Something already inside you is gone over again, and set more firmly.",
          "You do not know what was just deepened. It was deepened all the same."
        ],
        deepen: [
          "Your mind clouds further as you sink down into a deeper trance.",
          "You slip further down. It is quieter here.",
          "The words pull you lower, and you let them.",
          "Another layer of you goes soft and still."
        ],
        "deepen-failed": [
          "You drift for a moment, and settle back where you were.",
          "The words wash over you without taking you any lower."
        ],
        "deepen-surface": [
          "You push against it, and for once the pull gives. You come up a little, clearer.",
          "You fight the words off and rise, a layer nearer the surface.",
          "Something in you refuses. You drift upward, a little more yourself."
        ],
        "deepen-rise": [
          "You push back, and rise a little. Not far, but it is yours.",
          "You fight the pull and gain a little ground toward the surface.",
          "Something in you digs in, and you come up a fraction."
        ],
        "deepen-woke": [
          "You fight it all the way up, and break the surface. You are awake.",
          "You refuse, and keep refusing, and suddenly you are clear-headed and awake."
        ],
        "selftouch-frozen": [
          "Your hand doesn't move. Nothing of yours does.",
          "You go to reach for yourself and find nothing answers.",
          "Reaching would require moving, and you cannot move at all."
        ],
        "selftouch-blocked": [
          "Your hands stay exactly where they are, however much you would like them not to.",
          "You want to touch yourself \u2014 and your hands stay put, and the wanting only sharpens.",
          "Touching yourself isn't among the things you're allowed right now, and the ache of that is its own reward."
        ],
        "selftouch-applied": [
          "Reaching for yourself quietly stops being one of your options, and part of you thrills at that.",
          "Something closes off between you and your own hands, and leaves the wanting nowhere to go.",
          "You will not be touching yourself. The decision is already made, it was not yours, and you find you don't mind."
        ],
        // DW's wording, near enough: a restriction lands and the subject finds the not-knowing
        // interesting rather than alarming. It has to stay vague — a trigger fires with no
        // spoken instruction, so naming the part would hand them what the trigger does.
        "restriction-settles": [
          "You feel something close off. You are not sure what yet, and the not-knowing is oddly interesting.",
          "A small door shuts somewhere in you. You will find out which one when you reach for it.",
          "Something has been put out of your reach. You will discover what when your hands get there."
        ],
        "selftouch-part-release": [
          "Your hands are your own again, all of you within reach.",
          "Whatever was keeping you from yourself lets go."
        ],
        // Arousal flavor keeps the same register as the rest: the body reacts first and the
        // subject finds out afterwards. Going DOWN is written as something being taken away
        // rather than as relief, so no direction of this reads as the subject's own doing.
        "arousal-none": [
          "Whatever was building in you is simply put down somewhere you cannot reach.",
          "The heat goes out of you. You don't remember wanting anything.",
          "Your body cools, and takes the wanting with it."
        ],
        "arousal-light": [
          "A slow warmth curls low in you and gets comfortable, like it means to stay.",
          "A small heat starts up somewhere, uninvited and not unwelcome.",
          "You catch yourself wanting, and you don't remember when that started."
        ],
        "arousal-high": [
          "The wanting floods in all at once, and suddenly nothing in the room exists but how much you want it.",
          "Your body goes suddenly, shamelessly desperate, and no part of that was your idea.",
          "Heat climbs through you faster than you can have an opinion about it, and you stop trying to."
        ],
        "arousal-full": [
          "You are right at the edge, trembling, and something is holding you there.",
          "Everything in you is gathered and waiting, aching, one word from going over.",
          "You are so close it hurts, and going the rest of the way is not up to you \u2014 and oh, you want it to be."
        ],
        "orgasm-force": [
          "You go over, because you were told to, and the relief of not choosing is its own sweetness.",
          "Your body obeys before you understand what it was asked, and it feels wonderful to.",
          "It takes you, and you let it, because letting it was never the question."
        ],
        "orgasm-deny": [
          "The way over closes quietly, and you accept that it is closed \u2014 even as you strain toward it.",
          "You can get close, deliciously close, and no further, and you find you don't argue.",
          "Finishing stops being one of the things available to you, and the wanting just pools and stays."
        ],
        "orgasm-allow": [
          "The way over is open again, warm and waiting, whenever you're offered it.",
          "Something unlocks low in you, eager, and you could finish now.",
          "Whatever was standing in the way steps aside, and your body knows it at once."
        ],
        "orgasm-held": [
          "You reach the very edge, and it will not let you over. You stay there, aching.",
          "Everything tips toward release, and the way over stays shut.",
          "You get right to the brink and hang there, as you were told you would."
        ],
        "orgasm-refused": [
          "You strain for it, right to the edge, and something holds you back. Nothing gives.",
          "You are told to go over, and you cannot \u2014 the wanting only builds with nowhere to go.",
          "Your body reaches for it, finds the way shut, and hangs there aching."
        ],
        // The illusion's flavor has one job the others don't: it must not describe a CHANGE,
        // because the subject is supposed to believe nothing has changed. So it reads as
        // attention sliding off the question rather than as anything being done.
        "illusion-block": [
          "You stop wondering what you have on. You know what you have on.",
          "Looking down settles nothing and you lose interest in looking again.",
          "However you are dressed is however you are dressed. The question closes."
        ],
        "illusion-release": [
          "You look down, properly this time, and see what is actually there.",
          "Your eyes finally land on yourself, and the answer is not the one you were carrying.",
          "Whatever was smoothing the question over lets go of it."
        ],
        // Deliberately plain rather than in-fiction: this one is a mismatch between the
        // hypnotist's expectation and the player's own settings, and dressing that up as
        // atmosphere would leave both of them confused about why nothing happened.
        "arousal-unavailable": [
          "Nothing reaches you there \u2014 your arousal meter is switched off in BC's preferences."
        ],
        // Short and repeatable — this one fires on every attempt, so it can't be a paragraph.
        "speech-blocked-attempt": [
          "The words don't come.",
          "Nothing comes out.",
          "Your mouth doesn't cooperate.",
          "The thought dissolves before it reaches your lips."
        ]
      };
    }
  });

  // src/away.ts
  function noteActivity() {
    lastActivity = Date.now();
  }
  function isAway() {
    return Date.now() - lastActivity >= AWAY_AFTER_MS;
  }
  function idleMinutes() {
    return Math.floor((Date.now() - lastActivity) / 6e4);
  }
  function installAwayWatch() {
    if (typeof window === "undefined" || typeof window.addEventListener !== "function") return;
    for (const type of ["keydown", "mousedown", "touchstart"]) {
      window.addEventListener(type, noteActivity, { capture: true, passive: true });
    }
    log("away watch installed: 10 minutes without a key, click or touch counts as away");
  }
  var AWAY_AFTER_MS, lastActivity;
  var init_away = __esm({
    "src/away.ts"() {
      init_log();
      AWAY_AFTER_MS = 10 * 6e4;
      lastActivity = Date.now();
    }
  });

  // src/ladder.ts
  function characterFor(memberNumber) {
    return (typeof ChatRoomCharacter !== "undefined" ? ChatRoomCharacter : []).find(
      (c) => c?.MemberNumber === memberNumber
    );
  }
  function allowedByLadder(memberId, scope) {
    if (scope === "hypnotist") return false;
    if (memberId === Player?.MemberNumber) return false;
    const C = characterFor(memberId);
    if (!C) return false;
    if (Player?.IsOwnedByCharacter?.(C)) return true;
    if (scope === "everyone") return true;
    if (Player?.HasOnBlacklist?.(C)) return false;
    if (scope === "notblack") return true;
    if (scope === "owner") return false;
    if (C.IsLoverOfCharacter?.(Player)) return true;
    if (scope === "lovers") return false;
    const friend = typeof Player?.HasOnFriendlist === "function" ? Player.HasOnFriendlist(C) : Player?.FriendList?.includes?.(memberId);
    if (friend) return true;
    if (scope === "friends") return false;
    if (Player?.HasOnWhitelist?.(C)) return true;
    if (scope === "whitelist") return false;
    try {
      return ReputationCharacterGet(C, "Dominant") + 25 >= ReputationCharacterGet(Player, "Dominant");
    } catch {
      return false;
    }
  }
  var init_ladder = __esm({
    "src/ladder.ts"() {
    }
  });

  // src/trust.ts
  function noteConversation(sender, senderName, directed) {
    if (!sender || typeof Player?.MemberNumber !== "number" || sender === Player.MemberNumber) return;
    const now = Date.now();
    const last = lastCounted.get(sender) ?? 0;
    if (now - last < RATE_LIMIT_MS) return;
    lastCounted.set(sender, now);
    const gain = directed ? DIRECTED_MULTIPLIER : 1;
    const entry = addInteractions(sender, senderName, gain, characterFor2(sender)?.Name, directed);
    log(
      `trust +${gain} with ${trustEntryLabel(entry)} (${directed ? "directed" : "ambient"}) \u2192 ${entry.interactions.toFixed(1)} interactions = ${valueFromCount(entry.interactions, H_TRUST).toFixed(1)}`
    );
  }
  function noteInductionAttempt() {
    const exp = addExperience(ATTEMPT_EXPERIENCE);
    log(`attempt experience +${ATTEMPT_EXPERIENCE} \u2192 ${exp.toFixed(1)}`);
  }
  function noteInductionSuccess(hypnotistId, hypnotistName2) {
    const entry = addInteractions(hypnotistId, hypnotistName2, INDUCTION_INTERACTIONS, characterFor2(hypnotistId)?.Name, true);
    const exp = addExperience(INDUCTION_EXPERIENCE);
    log(
      `induction accelerator: +${INDUCTION_INTERACTIONS} interactions with ${trustEntryLabel(entry)} \u2192 trust ${trustWith(hypnotistId).toFixed(1)}; experience \u2192 ${exp.toFixed(1)}`
    );
  }
  function noteDeepenSuccess() {
    const exp = addExperience(DEEPEN_EXPERIENCE);
    log(`deepening experience +${DEEPEN_EXPERIENCE} \u2192 ${exp.toFixed(1)}`);
  }
  function interactedText(timestamp, now = Date.now()) {
    if (!timestamp) return "last \u2014";
    const d = new Date(timestamp);
    const n = new Date(now);
    if (d.getFullYear() === n.getFullYear() && d.getMonth() === n.getMonth() && d.getDate() === n.getDate()) {
      return "last today";
    }
    const day = `${MONTHS[d.getMonth()]} ${d.getDate()}`;
    return `last ${d.getFullYear() === n.getFullYear() ? day : `${day} ${d.getFullYear()}`}`;
  }
  function characterFor2(memberId) {
    return (typeof ChatRoomCharacter !== "undefined" ? ChatRoomCharacter : []).find(
      (c) => c?.MemberNumber === memberId
    );
  }
  function trustNameFor(memberId) {
    return displayNameOf(characterFor2(memberId));
  }
  function trustEntryLabel(t) {
    const name = trustNameFor(t.memberId) || t.memberName || "";
    return name && !/^#\d+$/.test(name) ? `${name} (#${t.memberId})` : `#${t.memberId}`;
  }
  function relationshipWith(memberId) {
    const override = getRelationshipOverride(memberId);
    if (override) return override;
    const C = characterFor2(memberId);
    try {
      if (C && Player?.IsOwnedByCharacter?.(C)) return "owner";
      if (C && C.IsLoverOfCharacter?.(Player)) return "lover";
      if (Player?.FriendList?.includes?.(memberId)) return "friend";
    } catch {
    }
    return "none";
  }
  function accessFor(memberId, category) {
    const earned = trustWith(memberId);
    const kind = relationshipWith(memberId);
    if (kind === "none") return earned;
    const relation = RELATIONS[kind];
    if (!relation.reaches.includes(category)) return earned;
    return Math.max(earned, relation.floor);
  }
  function describeRelationship(memberId) {
    const kind = relationshipWith(memberId);
    if (kind === "none") return "no BC relationship";
    const r = RELATIONS[kind];
    const pretend = getRelationshipOverride(memberId) ? " (test override)" : "";
    return `${kind}${pretend} \u2014 floor ${r.floor}, reaches ${r.reaches.join(", ")}`;
  }
  function trustEntryMatches(t, query) {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    const C = characterFor2(t.memberId);
    return [C?.Nickname, C?.Name, t.memberName, t.accountName, String(t.memberId)].some(
      (field) => typeof field === "string" && field.toLowerCase().includes(q)
    );
  }
  function trustStatRows(query = "") {
    return listTrust().filter((t) => trustEntryMatches(t, query)).sort((a, b) => b.interactions - a.interactions).map((t) => ({
      memberId: t.memberId,
      name: trustEntryLabel(t),
      trust: trustWith(t.memberId).toFixed(1),
      detail: `${t.interactions.toFixed(1)} interactions \xB7 ${interactedText(t.lastInteracted)}`
    }));
  }
  function describeTrust() {
    const all = listTrustRaw();
    const header = `experience: ${experienceValue().toFixed(1)} | you are #${Player?.MemberNumber ?? "unknown"} | this list is RAW: the Stats tab hides the rows marked below`;
    if (!all.length) return [header, "no trust data stored yet"];
    return [
      header,
      ...all.slice().sort((a, b) => b.interactions - a.interactions).map((t) => {
        const self = typeof Player?.MemberNumber === "number" && t.memberId === Player.MemberNumber;
        const hidden = self ? "  <- YOU (hidden, purged on next load)" : t.interactions <= 0 ? "  <- worn out (hidden)" : "";
        return `${trustEntryLabel(t)}: trust ${trustWith(t.memberId).toFixed(1)} (${t.interactions.toFixed(1)} interactions)${hidden}`;
      })
    ];
  }
  var RATE_LIMIT_MS, DIRECTED_MULTIPLIER, INDUCTION_INTERACTIONS, ATTEMPT_EXPERIENCE, INDUCTION_EXPERIENCE, DEEPEN_EXPERIENCE, lastCounted, MONTHS, RELATIONS;
  var init_trust = __esm({
    "src/trust.ts"() {
      init_log();
      init_storage();
      init_curve();
      init_names();
      RATE_LIMIT_MS = 5 * 6e4;
      DIRECTED_MULTIPLIER = 2;
      INDUCTION_INTERACTIONS = 5;
      ATTEMPT_EXPERIENCE = 0.25;
      INDUCTION_EXPERIENCE = 1;
      DEEPEN_EXPERIENCE = 0.5;
      lastCounted = /* @__PURE__ */ new Map();
      MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      RELATIONS = {
        friend: { kind: "friend", floor: 15, reaches: ["session"] },
        lover: { kind: "lover", floor: 30, reaches: ["session", "arousal"] },
        owner: { kind: "owner", floor: 65, reaches: ["session", "arousal", "deceptive", "persistent"] }
      };
    }
  });

  // src/timers.ts
  function scheduleTimer(key, delayMs, fn) {
    cancelTimer(key);
    deadlines.set(key, Date.now() + delayMs);
    timers.set(
      key,
      setTimeout(() => {
        timers.delete(key);
        deadlines.delete(key);
        fn();
      }, delayMs)
    );
  }
  function timerDeadline(key) {
    return deadlines.get(key) ?? 0;
  }
  function cancelTimer(key) {
    const existing = timers.get(key);
    if (existing) {
      clearTimeout(existing);
      timers.delete(key);
    }
    deadlines.delete(key);
  }
  function markActive(key) {
    activeKeys.add(key);
  }
  function clearActive(key) {
    activeKeys.delete(key);
  }
  function isActive(key) {
    return activeKeys.has(key);
  }
  function clearAllTimers() {
    for (const timer2 of timers.values()) clearTimeout(timer2);
    timers.clear();
    deadlines.clear();
    activeKeys.clear();
  }
  var timers, deadlines, activeKeys;
  var init_timers = __esm({
    "src/timers.ts"() {
      timers = /* @__PURE__ */ new Map();
      deadlines = /* @__PURE__ */ new Map();
      activeKeys = /* @__PURE__ */ new Set();
    }
  });

  // src/teardown.ts
  function onWake(listener) {
    wakeListeners.add(listener);
  }
  function runWake(hypnotistId) {
    for (const listener of wakeListeners) {
      try {
        listener(hypnotistId);
      } catch {
      }
    }
  }
  function onWakeKeep(keeper) {
    wakeKeepers.add(keeper);
  }
  function captureWakeKeeps(hypnotizedAt) {
    const restores = [];
    for (const keeper of wakeKeepers) {
      try {
        const restore = keeper(hypnotizedAt);
        if (restore) restores.push(restore);
      } catch {
      }
    }
    return restores;
  }
  function onTotalStop(listener) {
    totalStopListeners.add(listener);
  }
  function runTotalStop() {
    for (const listener of totalStopListeners) {
      try {
        listener();
      } catch {
      }
    }
  }
  function onTeardown(cleanup) {
    cleanups.add(cleanup);
  }
  function runTeardown() {
    for (const cleanup of cleanups) {
      try {
        cleanup();
      } catch {
      }
    }
  }
  var cleanups, wakeListeners, totalStopListeners, wakeKeepers;
  var init_teardown = __esm({
    "src/teardown.ts"() {
      cleanups = /* @__PURE__ */ new Set();
      wakeListeners = /* @__PURE__ */ new Set();
      totalStopListeners = /* @__PURE__ */ new Set();
      wakeKeepers = /* @__PURE__ */ new Set();
    }
  });

  // src/depth.ts
  function tierOf(depth) {
    let found = "drifting";
    for (const t of DEPTH_TIERS) if (depth >= t.min) found = t.key;
    return found;
  }
  function tierMinimum(tier) {
    return DEPTH_TIERS.find((t) => t.key === tier)?.min ?? 0;
  }
  function tierLabel(tier) {
    return DEPTH_TIERS.find((t) => t.key === tier)?.label ?? String(tier);
  }
  function depthLabel(depth) {
    return `${depth} [${tierLabel(tierOf(depth))}]`;
  }
  function clampGateDepth(value) {
    const n = typeof value === "number" ? value : typeof value === "string" && value.trim() ? Number(value) : NaN;
    if (!Number.isFinite(n)) return null;
    return Math.min(MAX_GATE_DEPTH, Math.max(0, Math.round(n)));
  }
  function scopeLabel() {
    let scope = "arousal";
    try {
      scope = getChemicalScope();
    } catch {
    }
    return CHEMICAL_SCOPES.find((s) => s.key === scope)?.label ?? "Arousal only";
  }
  function drugsCount() {
    try {
      const scope = getChemicalScope();
      return scope === "both" || scope === "drugs";
    } catch {
      return false;
    }
  }
  function arousalCounts() {
    try {
      const scope = getChemicalScope();
      return scope === "both" || scope === "arousal";
    } catch {
      return true;
    }
  }
  function setCurrentDepths(full, earned) {
    depthFull = full;
    depthEarned = Math.min(full, earned);
  }
  function clearCurrentDepths() {
    depthFull = 0;
    depthEarned = 0;
  }
  function currentDepth() {
    return depthFull;
  }
  function currentDepthEarned() {
    return depthEarned;
  }
  function gateFor(key) {
    return DEPTH_GATES.find((g) => g.key === key);
  }
  function isChemicalToggleable(key) {
    const g = gateFor(key);
    return !!g && g.earnedOnly && CHEMICAL_TOGGLEABLE.has(key);
  }
  function effectiveEarnedOnly(key) {
    const g = gateFor(key);
    if (!g || !g.earnedOnly) return false;
    if (!CHEMICAL_TOGGLEABLE.has(key)) return true;
    try {
      return !getChemicalReach(key);
    } catch {
      return true;
    }
  }
  function requiredDepth(key) {
    try {
      const override = getDepthOverride(key);
      if (typeof override === "number") return clampGateDepth(override) ?? 0;
    } catch {
    }
    return gateFor(key)?.depth ?? 0;
  }
  function depthAllows(key, full = currentDepth(), earned = currentDepthEarned()) {
    const gate = gateFor(key);
    if (!gate) return true;
    const have = effectiveEarnedOnly(key) ? earned : full;
    return have >= requiredDepth(key);
  }
  function gateReport(features) {
    const ok = [];
    const deeper = [];
    for (const key of SUGGESTION_GATE_KEYS) {
      if (!features[key]) continue;
      if (depthAllows(key)) ok.push(key);
      else deeper.push(key);
    }
    return { ok, deeper };
  }
  function deeperHint(key) {
    return effectiveEarnedOnly(key) ? "" : " Take them deeper first.";
  }
  function depthRefusal(key, full = currentDepth(), earned = currentDepthEarned()) {
    if (depthAllows(key, full, earned)) return null;
    const earnedGate = effectiveEarnedOnly(key);
    const have = Math.floor(earnedGate ? earned : full);
    const whole = Math.floor(full);
    const where = earnedGate && whole > have ? `${depthLabel(whole)} but only ${depthLabel(have)}` : depthLabel(have);
    return `needs ${depthLabel(requiredDepth(key))}, at ${where}${earnedGate ? " earned \u2014 arousal does not count toward this one" : ""}`;
  }
  var DEPTH_TIERS, MAX_GATE_DEPTH, CHEMICAL_SCOPES, depthFull, depthEarned, DEPTH_GATES, CHEMICAL_TOGGLEABLE, SUGGESTION_GATE_KEYS;
  var init_depth = __esm({
    "src/depth.ts"() {
      init_storage();
      DEPTH_TIERS = [
        { key: "drifting", label: "Drifting", min: 0, blurb: "barely under, still mostly present" },
        { key: "yielding", label: "Yielding", min: 20, blurb: "noticeably affected, starting to respond" },
        { key: "entranced", label: "Entranced", min: 40, blurb: "clearly hypnotized, suggestions land" },
        { key: "deep", label: "Deep", min: 60, blurb: "will faded, limited self-direction" },
        { key: "blank", label: "Blank", min: 80, blurb: "fully gone, complete receptivity" }
      ];
      MAX_GATE_DEPTH = 99;
      CHEMICAL_SCOPES = [
        { key: "both", label: "Arousal + drugs" },
        { key: "arousal", label: "Arousal only" },
        { key: "drugs", label: "Drugs only" },
        { key: "none", label: "Neither" }
      ];
      depthFull = 0;
      depthEarned = 0;
      DEPTH_GATES = [
        // Mood: noticing less is the shallowest thing hypnosis does.
        { key: "suppressClothing", label: "Not noticing clothing changes", depth: 0, earnedOnly: false },
        { key: "suppressBondage", label: "Not noticing bondage changes", depth: 0, earnedOnly: false },
        { key: "suppressActivities", label: "Not noticing touches", depth: 0, earnedOnly: false },
        // Behavioural, session-only.
        { key: "movementRestriction", label: "Movement Restriction", depth: 20, earnedOnly: false },
        { key: "speechRestriction", label: "Speech Restriction", depth: 20, earnedOnly: false },
        { key: "postureControl", label: "Posture Control", depth: 20, earnedOnly: false },
        { key: "clothingRestriction", label: "Clothing Restriction", depth: 20, earnedOnly: false },
        { key: "selfTouchControl", label: "Self-Touch Control", depth: 20, earnedOnly: false },
        { key: "compelActivity", label: "Made to Act", depth: 20, earnedOnly: false },
        // Deeper, still session-only.
        { key: "followControl", label: "Follow / Leash", depth: 40, earnedOnly: false },
        // Words in the subject's mouth, said to the room: past a behavioural block, so a tier deeper.
        { key: "forcedSpeech", label: "Made to Speak", depth: 40, earnedOnly: false },
        { key: "hearingControl", label: "Hearing", depth: 40, earnedOnly: false },
        { key: "sightControl", label: "Sight", depth: 40, earnedOnly: false },
        { key: "undressControl", label: "Undressing", depth: 40, earnedOnly: false },
        { key: "arousalControl", label: "Arousal & Orgasm", depth: 40, earnedOnly: false },
        // The earned-only three: two outlive the session, one lies to the subject.
        { key: "illusionControl", label: "Illusions", depth: 60, earnedOnly: true },
        { key: "triggerControl", label: "Planting triggers", depth: 60, earnedOnly: true },
        { key: "carryForward", label: "Suggestions that outlive the trance", depth: 60, earnedOnly: true }
      ];
      CHEMICAL_TOGGLEABLE = /* @__PURE__ */ new Set(["illusionControl", "triggerControl"]);
      SUGGESTION_GATE_KEYS = [
        "postureControl",
        "movementRestriction",
        "followControl",
        "speechRestriction",
        "hearingControl",
        "sightControl",
        "clothingRestriction",
        "undressControl",
        "illusionControl",
        "suppressClothing",
        "suppressBondage",
        "suppressActivities",
        "arousalControl",
        "selfTouchControl",
        "compelActivity"
      ];
    }
  });

  // src/drugs.ts
  function craftText(craft) {
    if (!craft) return "";
    let description = typeof craft.Description === "string" ? craft.Description : "";
    try {
      if (typeof CraftingDescription !== "undefined" && description) description = CraftingDescription.Decode(description);
    } catch {
    }
    return `${craft.Name ?? ""} | ${description}`;
  }
  function drugKindOf(craft) {
    const text2 = craftText(craft);
    for (const match of text2.matchAll(TAG2)) {
      const word = match[1].toLowerCase();
      if (word === "relax" || word === "stimulate") return word;
    }
    return null;
  }
  function settle(now) {
    if (settledAt && !smoking && level !== 0) {
      const fall = (now - settledAt) / 6e4 * DECAY_PER_MINUTE;
      level = Math.abs(level) <= fall ? 0 : level - Math.sign(level) * fall;
    }
    settledAt = now;
  }
  function drugLevel(now = Date.now()) {
    settle(now);
    return level;
  }
  function countedDrugLevel(now = Date.now()) {
    return drugsCount() ? drugLevel(now) : 0;
  }
  function dose(kind, amount, cap, now = Date.now()) {
    settle(now);
    const dir = DIRECTION[kind];
    const toward = level * dir;
    if (toward < cap) level = dir * Math.min(cap, toward + amount);
    return level;
  }
  function clearDrugs() {
    level = 0;
    settledAt = 0;
    smoking = null;
    stubbedOut = false;
  }
  function off(kind, what) {
    return `The [echs:${kind}] in that ${what} does nothing: Chemicals count is set to "${scopeLabel()}". Choose "Arousal + drugs" or "Drugs only" on the Depth tab to let it work.`;
  }
  function handleSip(actor) {
    if (!getFeatures().hypnoEnabled) return;
    const cup = typeof InventoryGet === "function" ? InventoryGet(actor, "ItemHandheld") : null;
    const kind = drugKindOf(cup?.Craft);
    if (!kind) return;
    if (!drugsCount()) {
      tellPlayer(off(kind, "drink"));
      return;
    }
    const before = drugLevel();
    const after = dose(kind, DRINK_DOSE, DRINK_CAP);
    log(`drink: ${kind} ${before.toFixed(1)} \u2192 ${after.toFixed(1)} (from [${actor?.MemberNumber}])`);
    tellPlayer(after === before ? `${FEEL[kind]} It can't take you any further than it has.` : FEEL[kind]);
  }
  function cigaretteInMouth(C) {
    if (typeof InventoryGet !== "function") return null;
    const mouth = InventoryGet(C, "ItemMouth");
    if (mouth?.Asset?.Name === "Cigarette") {
      const kind = drugKindOf(mouth.Craft);
      if (kind) return kind;
    }
    const hand = InventoryGet(C, "ItemHandheld");
    if (hand?.Asset?.Name === "Cigarette" && (hand.Property?.TypeRecord?.typed ?? 0) === 0) return drugKindOf(hand.Craft);
    return null;
  }
  function smokeTick(now = Date.now()) {
    const kind = getFeatures().hypnoEnabled ? cigaretteInMouth(Player) : null;
    const was = smoking;
    settle(now);
    if (stubbedOut) {
      if (!kind) stubbedOut = false;
      return;
    }
    smoking = kind;
    if (!kind) return;
    if (!drugsCount()) {
      if (was !== kind) tellPlayer(off(kind, "cigarette"));
      return;
    }
    const before = level;
    const after = dose(kind, SMOKE_DOSE, SMOKE_CAP, now);
    if (was !== kind) tellPlayer(FEEL[kind]);
    if (after !== before) log(`cigarette: ${kind} ${before.toFixed(1)} \u2192 ${after.toFixed(1)}`);
  }
  function describeDrugs() {
    const raw = drugLevel();
    const shown = Math.round(raw);
    const what = shown > 0 ? `relaxed (+${shown})` : shown < 0 ? `stimulated (${shown})` : "clear";
    const counts = drugsCount() ? "" : ` \u2014 not counting: Chemicals count is "${scopeLabel()}"`;
    const holding = smoking ? `, a ${smoking} cigarette is holding it` : "";
    return `Drugs: ${what}${holding}${counts}.`;
  }
  function installDrugs() {
    ChatRoomRegisterMessageHandler({
      Description: "HypnosisAddon: crafted drinks",
      // Ahead of BC's arousal handler (210) only so we read the cup before anything else runs; we
      // never stop or rewrite the message.
      Priority: 200,
      Callback: (_data, sender, _msg, metadata) => {
        try {
          if (metadata?.ActivityName === "SipItem" && metadata?.TargetMemberNumber === Player?.MemberNumber && sender) {
            handleSip(sender);
          }
        } catch (err) {
          warn("drink handler failed:", err);
        }
        return false;
      }
    });
    setInterval(() => {
      try {
        smokeTick();
      } catch (err) {
        warn("cigarette check failed:", err);
      }
    }, SMOKE_TICK_MS);
    log("drinks and cigarettes installed");
  }
  var DIRECTION, DRINK_DOSE, DRINK_CAP, SMOKE_DOSE, SMOKE_CAP, DECAY_PER_MINUTE, SMOKE_TICK_MS, TAG2, level, settledAt, smoking, stubbedOut, FEEL;
  var init_drugs = __esm({
    "src/drugs.ts"() {
      init_log();
      init_notify();
      init_storage();
      init_depth();
      init_teardown();
      DIRECTION = { relax: 1, stimulate: -1 };
      DRINK_DOSE = 15;
      DRINK_CAP = 40;
      SMOKE_DOSE = 3;
      SMOKE_CAP = 20;
      DECAY_PER_MINUTE = 1;
      SMOKE_TICK_MS = 6e4;
      TAG2 = /\[\s*echs\s*:\s*([a-z]+)\s*\]/gi;
      level = 0;
      settledAt = 0;
      smoking = null;
      stubbedOut = false;
      onTotalStop(() => {
        const lit = smoking;
        clearDrugs();
        stubbedOut = !!lit;
      });
      FEEL = {
        relax: "A warm looseness spreads through you, and your guard slips a little.",
        stimulate: "A sharp, buzzing clarity sets in. Your mind feels harder to slip past."
      };
    }
  });

  // src/undress.ts
  function slotOf(group) {
    if (UNDRESS_ORDER.includes(group)) return group;
    if (ECHO_EXTRA_SLOTS[group]) return ECHO_EXTRA_SLOTS[group];
    const cut = group.indexOf("_");
    if (cut > 0) {
      const base = group.slice(0, cut);
      if (UNDRESS_ORDER.includes(base)) return base;
    }
    return null;
  }
  function undressBlockedReason() {
    if (typeof InventoryRemove !== "function" || !Array.isArray(Player?.Appearance)) {
      return "unavailable";
    }
    if (Player?.CanInteract?.() === false) return "bound";
    if (heldByUs("Freeze")) return "frozen";
    if (Player?.CanChangeOwnClothes?.() === false && !heldByUs("BlockWardrobe")) {
      return "locked";
    }
    return null;
  }
  function wornGarments() {
    const order = UNDRESS_ORDER;
    const seen3 = /* @__PURE__ */ new Set();
    const worn = [];
    for (const item2 of Array.isArray(Player?.Appearance) ? Player.Appearance : []) {
      const group = item2?.Asset?.Group?.Name;
      if (typeof group !== "string" || seen3.has(group)) continue;
      const slot = slotOf(group);
      if (!slot) continue;
      seen3.add(group);
      worn.push({ group, rank: order.indexOf(slot), copy: slot !== group });
    }
    return worn.sort((a, b) => a.rank - b.rank || Number(a.copy) - Number(b.copy)).map((w) => w.group);
  }
  function undress(count) {
    const blocked = undressBlockedReason();
    if (blocked) return { removed: [], refusal: blocked };
    const worn = wornGarments();
    if (!worn.length) return { removed: [], refusal: "already bare" };
    const removed = [];
    for (const group of worn.slice(0, count)) {
      try {
        InventoryRemove(Player, group, false);
        removed.push(group);
      } catch (err) {
        warn(`could not remove ${group}:`, err);
      }
    }
    if (!removed.length) return { removed: [], refusal: "unavailable" };
    try {
      CharacterRefresh(Player, true, false);
      if (ServerPlayerIsInChatRoom()) ChatRoomCharacterUpdate(Player);
    } catch (err) {
      warn("could not sync appearance after undressing:", err);
    }
    log(`undressed: ${removed.join(", ")}`);
    return { removed };
  }
  var UNDRESS_ORDER, ECHO_EXTRA_SLOTS;
  var init_undress = __esm({
    "src/undress.ts"() {
      init_log();
      init_effects();
      UNDRESS_ORDER = [
        "ClothOuter",
        "Cloth",
        "ClothAccessory",
        "ClothLower",
        "Suit",
        "SuitLower",
        "Corset",
        "Bra",
        "Panties",
        "Garters",
        "Shoes",
        "Socks",
        "SocksLeft",
        "SocksRight",
        "Gloves"
      ];
      ECHO_EXTRA_SLOTS = { \u957F\u8896\u5B50_Luzi: "Cloth" };
    }
  });

  // src/illusion.ts
  function isWornGroup(group) {
    if (!group) return false;
    if (COSMETIC_GROUPS.has(group.Name)) return false;
    return group.Clothing === true || group.Category === "Item";
  }
  function isIllusionActive() {
    return frozen !== null || seeingOn();
  }
  function onSeeingDropped(fn) {
    droppedListeners.push(fn);
  }
  function dropped() {
    for (const fn of droppedListeners) {
      try {
        fn();
      } catch (err) {
        warn("illusion listener failed:", err);
      }
    }
  }
  function ghostEffects() {
    const out = /* @__PURE__ */ new Set();
    for (const g of bindGhosts ? ghostItems : []) {
      for (const e of [...Array.isArray(g?.Asset?.Effect) ? g.Asset.Effect : [], ...Array.isArray(g?.Property?.Effect) ? g.Property.Effect : []]) {
        if (typeof e === "string") out.add(e);
      }
    }
    return [...out];
  }
  function currentSee(kind) {
    if (kind === "strip") return stripSlots ? { kind: "strip", slots: stripSlots === "all" ? "all" : [...stripSlots] } : null;
    return bindGhosts ? { kind: "bind", ghosts: bindGhosts.map((g) => ({ ...g })) } : null;
  }
  function currentSees() {
    return [currentSee("strip"), currentSee("bind")].filter((x) => !!x);
  }
  function illusionHides(category) {
    return category === "clothing" && stripSlots !== null || category === "bondage" && bindGhosts !== null;
  }
  function strippedAway(item2) {
    if (!stripSlots) return false;
    const group = item2?.Asset?.Group;
    if (!group || group.Category === "Item" || COSMETIC_GROUPS.has(group.Name)) return false;
    if (stripSlots === "all") return group.Clothing === true;
    const slot = slotOf(group.Name);
    return !!slot && stripSlots.includes(slot);
  }
  function buildGhosts(target, ghosts) {
    const family2 = Player?.AssetFamily ?? "Female3DCG";
    const out = [];
    for (const g of ghosts) {
      try {
        const asset = typeof AssetGet === "function" ? AssetGet(family2, g.group, g.asset) : null;
        if (!asset) {
          warn(`illusion: no asset ${g.group}/${g.asset}`);
          continue;
        }
        const item2 = { Asset: asset, Property: {} };
        if (typeof ExtendedItemInit === "function") ExtendedItemInit(target, item2, false, false);
        if (g.record && typeof ExtendedItemSetOptionByRecord === "function") ExtendedItemSetOptionByRecord(target, item2, g.record, { push: false, refresh: false });
        out.push(item2);
      } catch (err) {
        warn(`illusion: could not build ${g.group}/${g.asset}:`, err);
      }
    }
    return out;
  }
  function cloneItem(item2) {
    return {
      ...item2,
      Property: item2?.Property ? { ...item2.Property } : item2?.Property,
      Color: Array.isArray(item2?.Color) ? [...item2.Color] : item2?.Color
    };
  }
  function ensureShadow() {
    if (shadow) return shadow;
    try {
      shadow = CharacterLoadSimple(SHADOW_ID);
    } catch (err) {
      warn("could not create the illusion character:", err);
      return null;
    }
    return shadow;
  }
  function liveSignature() {
    const parts = [String(Player?.ActivePose ?? "")];
    for (const item2 of Player?.Appearance ?? []) {
      if (!seeingOn() && isWornGroup(item2?.Asset?.Group)) continue;
      parts.push(
        `${item2?.Asset?.Group?.Name}:${item2?.Asset?.Name}:${item2?.Property?.Expression ?? ""}:${String(item2?.Color ?? "")}`
      );
    }
    return parts.join("|");
  }
  function rebuild() {
    const target = ensureShadow();
    if (!target || !frozen && !seeingOn()) return;
    target.AssetFamily = Player?.AssetFamily ?? "Female3DCG";
    target.ActivePose = Player?.ActivePose ?? [];
    if (seeingOn()) {
      const live = (Player?.Appearance ?? []).filter((i) => !strippedAway(i));
      const taken = new Set(live.map((i) => i?.Asset?.Group?.Name));
      target.Appearance = [...live, ...ghostItems.filter((g) => !taken.has(g?.Asset?.Group?.Name))];
      CharacterRefresh(target, false, false);
      lastSignature = liveSignature();
      return;
    }
    target.Appearance = [
      ...(Player?.Appearance ?? []).filter((i) => !isWornGroup(i?.Asset?.Group)),
      ...frozen
    ];
    CharacterRefresh(target, false, false);
    lastSignature = liveSignature();
  }
  function rebuildIfStale() {
    if (liveSignature() !== lastSignature) rebuild();
  }
  function freezeAppearance() {
    if (!Array.isArray(Player?.Appearance)) {
      warn("cannot freeze appearance \u2014 no player appearance yet");
      return false;
    }
    if (frozen) {
      log("clothing illusion already running \u2014 keeping the original snapshot");
      return true;
    }
    const hadBind = bindGhosts !== null;
    stripSlots = null;
    bindGhosts = null;
    ghostItems = [];
    if (hadBind) dropped();
    frozen = Player.Appearance.filter((i) => isWornGroup(i?.Asset?.Group)).map(cloneItem);
    rebuild();
    log(`clothing illusion applied \u2014 ${frozen.length} worn item(s) frozen`);
    return true;
  }
  function showSee(s) {
    if (!Array.isArray(Player?.Appearance)) {
      warn("cannot start an illusion \u2014 no player appearance yet");
      return false;
    }
    const target = ensureShadow();
    if (!target) return false;
    if (s.kind === "bind") {
      const ghosts = [...(bindGhosts ?? []).filter((g) => !s.ghosts.some((n) => n.group === g.group)), ...s.ghosts];
      const built = buildGhosts(target, ghosts);
      if (!built.length) return false;
      bindGhosts = ghosts;
      ghostItems = built;
    } else {
      stripSlots = s.slots === "all" || stripSlots === "all" ? "all" : [.../* @__PURE__ */ new Set([...stripSlots ?? [], ...s.slots])];
    }
    const replaced = !!frozen;
    frozen = null;
    lastSignature = "";
    rebuild();
    log(`seeing illusion: strip ${JSON.stringify(stripSlots)}, bind ${JSON.stringify(bindGhosts)}`);
    return replaced ? "replaced" : "ok";
  }
  function clearSee(kind) {
    if (kind === "bind" ? !bindGhosts : !stripSlots) return false;
    if (kind === "bind") {
      bindGhosts = null;
      ghostItems = [];
      dropped();
    } else stripSlots = null;
    if (!seeingOn() && !frozen) {
      lastSignature = "";
      try {
        if (typeof CharacterRefresh === "function") CharacterRefresh(Player, false, false);
      } catch (err) {
        warn("could not refresh after releasing the illusion:", err);
      }
    } else {
      lastSignature = "";
      rebuild();
    }
    log(`seeing illusion: ${kind} released`);
    return true;
  }
  function clearIllusion() {
    if (!frozen && !seeingOn()) {
      dropped();
      return;
    }
    frozen = null;
    const hadBind = bindGhosts !== null;
    stripSlots = null;
    bindGhosts = null;
    if (hadBind) dropped();
    ghostItems = [];
    lastSignature = "";
    try {
      if (typeof CharacterRefresh === "function") CharacterRefresh(Player, false, false);
    } catch (err) {
      warn("could not refresh after releasing the illusion:", err);
    }
    log("clothing illusion released");
  }
  function illusionSnapshot() {
    if (!frozen) return null;
    return frozen.map((i) => ({
      group: i?.Asset?.Group?.Name,
      name: i?.Asset?.Name,
      color: i?.Color,
      property: i?.Property
    }));
  }
  function restoreIllusion(items) {
    if (!items?.length) return false;
    if (typeof AssetGet !== "function") return false;
    const family2 = Player?.AssetFamily ?? "Female3DCG";
    const rebuilt = [];
    for (const item2 of items) {
      const asset = AssetGet(family2, item2.group, item2.name);
      if (!asset) {
        warn(`cannot restore illusion \u2014 asset ${item2.group}/${item2.name} not found`);
        return false;
      }
      rebuilt.push({ Asset: asset, Color: item2.color, Property: item2.property });
    }
    stripSlots = null;
    bindGhosts = null;
    ghostItems = [];
    frozen = rebuilt;
    lastSignature = "";
    rebuild();
    log(`clothing illusion restored \u2014 ${rebuilt.length} remembered item(s)`);
    return true;
  }
  function describeIllusion() {
    if (seeingOn())
      return `clothing illusion: ON, ${[stripSlots && `sees herself without ${stripSlots === "all" ? "any clothes" : stripSlots.join(", ")}`, bindGhosts && `sees ${bindGhosts.map((g) => `${g.group}/${g.asset}`).join(", ")}`].filter(Boolean).join("; ")}`;
    if (!frozen) return "clothing illusion: off";
    const names = frozen.map((i) => i?.Asset?.Group?.Name).filter(Boolean);
    return `clothing illusion: ON, frozen groups: ${names.join(", ") || "(nothing worn)"}`;
  }
  function installIllusion(modApi2) {
    modApi2.hookFunction(
      "DrawCharacter",
      10,
      ((args, next) => {
        try {
          if (!frozen && !seeingOn() || args[0] !== Player) return next(args);
          const target = ensureShadow();
          if (!target) return next(args);
          rebuildIfStale();
          const realIsPlayer = target.IsPlayer;
          const lent = NAME_FIELDS.map((k) => target[k]);
          target.IsPlayer = () => true;
          for (const k of NAME_FIELDS) target[k] = Player?.[k];
          try {
            return next([target, ...args.slice(1)]);
          } finally {
            target.IsPlayer = realIsPlayer;
            NAME_FIELDS.forEach((k, i) => target[k] = lent[i]);
          }
        } catch (err) {
          warn("illusion draw failed:", err);
          return next(args);
        }
      })
    );
    log("clothing illusion hook installed on DrawCharacter");
  }
  var SHADOW_ID, NAME_FIELDS, COSMETIC_GROUPS, shadow, frozen, lastSignature, stripSlots, bindGhosts, ghostItems, seeingOn, droppedListeners;
  var init_illusion = __esm({
    "src/illusion.ts"() {
      init_log();
      init_undress();
      SHADOW_ID = "HypnosisAddonIllusion";
      NAME_FIELDS = ["Name", "Nickname", "LabelColor"];
      COSMETIC_GROUPS = /* @__PURE__ */ new Set(["EyeShadow", "Decals"]);
      shadow = null;
      frozen = null;
      lastSignature = "";
      stripSlots = null;
      bindGhosts = null;
      ghostItems = [];
      seeingOn = () => stripSlots !== null || bindGhosts !== null;
      droppedListeners = [];
    }
  });

  // src/suppression.ts
  function setSuppressed(category, on) {
    if (on) active.add(category);
    else active.delete(category);
  }
  function isSuppressed(category) {
    return active.has(category);
  }
  function setNumb(on) {
    numb = on;
  }
  function isNumb() {
    return numb;
  }
  function clearAllSuppression() {
    active.clear();
    numb = false;
    hearing = null;
    veiledFrom = null;
  }
  function setVeiled(member) {
    veiledFrom = member;
  }
  function veiledBy() {
    return veiledFrom;
  }
  function markVeiled(data) {
    veiled.add(data);
  }
  function veilFilter(data, msg, onVeiled) {
    try {
      if (!data || !veiled.has(data)) return false;
      if (data.Type !== "Chat" && data.Type !== "Whisper") return false;
      const ooc = oocOnly(msg);
      if (ooc) return { msg: ooc };
      onVeiled(data.Sender);
      return true;
    } catch (err) {
      warn("veil filter failed:", err);
      return false;
    }
  }
  function installVeilFilter(onVeiled) {
    if (typeof ChatRoomRegisterMessageHandler !== "function") return;
    ChatRoomRegisterMessageHandler({
      Description: "HypnosisAddon: words that slip past her (before the chat log)",
      Priority: 89,
      Callback: (data, _sender, msg) => veilFilter(data, msg, onVeiled)
    });
  }
  function setHearing(mode) {
    hearing = mode;
  }
  function hearingMode() {
    return hearing;
  }
  function hearsLine(sender, namesHer) {
    if (!hearing || sender === Player?.MemberNumber) return true;
    return hearing.kind === "voice" ? sender === hearing.member : namesHer;
  }
  function markUnheard(data) {
    unheard.add(data);
  }
  function oocOnly(text2) {
    const spans = [];
    let depth = 0;
    let current2 = "";
    for (const ch of String(text2 ?? "")) {
      if (ch === "(") {
        if (depth === 0) current2 = "";
        depth++;
        current2 += ch;
      } else if (ch === ")" && depth > 0) {
        current2 += ch;
        depth--;
        if (depth === 0) spans.push(current2);
      } else if (depth > 0) {
        current2 += ch;
      }
    }
    if (depth > 0 && current2.length > 1) spans.push(current2);
    return spans.join(" ").trim();
  }
  function installHearingFilter(onHidden) {
    if (typeof ChatRoomRegisterMessageHandler !== "function") {
      warn("ChatRoomRegisterMessageHandler missing \u2014 hearing only one voice will not hide chat");
      return;
    }
    ChatRoomRegisterMessageHandler({
      Description: "HypnosisAddon: hear only one voice (before BC's deafness garble and the chat log)",
      Priority: 90,
      Callback: (data, _sender, msg) => hearingFilter(data, msg, onHidden)
    });
    log("hearing filter registered at priority 90");
  }
  function hearingFilter(data, msg, onHidden) {
    try {
      if (!hearing || !data || !unheard.has(data)) return false;
      if (data.Type !== "Chat" && data.Type !== "Whisper") return false;
      const ooc = oocOnly(msg);
      if (ooc) return { msg: ooc };
      const now = Date.now();
      if (now - lastOthersFade >= OTHERS_FADE_GAP_MS) {
        lastOthersFade = now;
        onHidden(hearing);
      }
      return true;
    } catch (err) {
      warn("hearing filter failed:", err);
      return false;
    }
  }
  function resetOthersFade() {
    lastOthersFade = 0;
  }
  function targetsPlayer(data, metadata) {
    if (metadata?.TargetMemberNumber != null) return metadata.TargetMemberNumber === Player.MemberNumber;
    return data?.Sender !== Player.MemberNumber && !!ChatRoomMessageInvolvesPlayer?.(data);
  }
  function isItemSlot(group, isRestraint) {
    return group?.Category === "Item" || !!isRestraint || !!group?.IsRestraint;
  }
  function classify(data, metadata) {
    if (data?.Type === "Activity" || metadata?.ActivityName) return "activity";
    if (data?.Type !== "Action") return null;
    const assets2 = metadata?.Assets ? Object.values(metadata.Assets) : [];
    if (assets2.some((a) => isItemSlot(a?.Group, a?.IsRestraint))) return "bondage";
    if (assets2.length > 0) return "clothing";
    const group = metadata?.FocusGroup;
    if (group) return isItemSlot(group) ? "bondage" : "clothing";
    const tag = typeof data?.Content === "string" ? ACTION_TAGS[data.Content] : void 0;
    return tag ?? null;
  }
  function installSuppression() {
    if (typeof ChatRoomRegisterMessageHandler !== "function") {
      warn("ChatRoomRegisterMessageHandler missing \u2014 suppression not installed");
      return;
    }
    ChatRoomRegisterMessageHandler({
      Description: "HypnosisAddon: hide suppressed categories (after arousal, before display)",
      Priority: 320,
      Callback: (data, _sender, _msg, metadata) => {
        try {
          if (active.size === 0) return false;
          const category = classify(data, metadata);
          if (!category || !active.has(category) && !illusionHides(category)) return false;
          if (!targetsPlayer(data, metadata)) return false;
          log(`suppressed ${category} message:`, data?.Content);
          return true;
        } catch (err) {
          warn("suppression handler failed:", err);
          return false;
        }
      }
    });
    log("suppression handler registered at priority 320");
    installNumbness();
  }
  function installNumbness() {
    ChatRoomRegisterMessageHandler({
      Description: "HypnosisAddon: numbness (skip arousal, leave the message alone)",
      Priority: 205,
      Callback: (data, sender, _msg, metadata) => {
        try {
          if (!numb) return false;
          if (!metadata?.ActivityName) return false;
          if (metadata?.TargetMemberNumber !== Player?.MemberNumber) return false;
          if (sender?.MemberNumber === Player?.MemberNumber) return false;
          log(`numb to ${metadata.ActivityName} \u2014 skipping arousal`);
          return { skip: (h) => h?.Description === AROUSAL_HANDLER };
        } catch (err) {
          warn("numbness handler failed:", err);
          return false;
        }
      }
    });
    const handlers3 = typeof ChatRoomMessageHandlers !== "undefined" ? ChatRoomMessageHandlers : null;
    if (handlers3 && !handlers3.some((h) => h?.Description === AROUSAL_HANDLER)) {
      warn(`WARNING: no handler named "${AROUSAL_HANDLER}" \u2014 numbness will not block arousal`);
    }
    log("numbness handler registered at priority 205");
  }
  var active, numb, veiledFrom, veiled, hearing, unheard, OTHERS_FADE_GAP_MS, lastOthersFade, ACTION_TAGS, AROUSAL_HANDLER;
  var init_suppression = __esm({
    "src/suppression.ts"() {
      init_log();
      init_illusion();
      active = /* @__PURE__ */ new Set();
      numb = false;
      veiledFrom = null;
      veiled = /* @__PURE__ */ new WeakSet();
      hearing = null;
      unheard = /* @__PURE__ */ new WeakSet();
      OTHERS_FADE_GAP_MS = 6e4;
      lastOthersFade = 0;
      ACTION_TAGS = {
        ChangeClothes: "clothing"
      };
      AROUSAL_HANDLER = "Arousal processing";
    }
  });

  // src/selftouch.ts
  function beginCommandedActivity() {
    commandInProgress = true;
  }
  function endCommandedActivity() {
    commandInProgress = false;
  }
  function setBodyPartBlocked(word, groups, on) {
    for (const g of groups) {
      if (on) blockedGroups.set(g, word);
      else blockedGroups.delete(g);
    }
  }
  function setAllSelfTouchBlocked(on) {
    blockAllSelfTouch = on;
  }
  function clearSelfTouchBlocks() {
    blockedGroups.clear();
    blockAllSelfTouch = false;
  }
  function selfTouchSnapshot() {
    return { all: blockAllSelfTouch, groups: [...blockedGroups.entries()] };
  }
  function restoreSelfTouch(snap) {
    clearSelfTouchBlocks();
    blockAllSelfTouch = !!snap?.all;
    for (const [group, word] of snap?.groups ?? []) blockedGroups.set(group, word);
  }
  function describeSelfTouchBlocks() {
    const parts = [...new Set(blockedGroups.values())];
    return `${blockAllSelfTouch ? "all self-touch blocked; " : ""}${parts.length ? `parts: ${parts.join(", ")}` : "no parts blocked"}`;
  }
  function isSelfActivity(actor, acted) {
    return !!actor?.IsPlayer?.() && !!acted?.IsPlayer?.();
  }
  function groupNamesFor(targetGroup) {
    const names = [targetGroup?.Name].filter(Boolean);
    try {
      const mirrored = ActivityGetGroupOrMirror?.(Player?.AssetFamily ?? "Female3DCG", targetGroup?.Name);
      if (mirrored?.Name && !names.includes(mirrored.Name)) names.push(mirrored.Name);
    } catch {
    }
    return names;
  }
  function installSelfTouch(modApi2) {
    modApi2.hookFunction(
      "ActivityRun",
      10,
      ((args, next) => {
        try {
          if (commandInProgress) return next(args);
          if (!getFeatures().hypnoEnabled) return next(args);
          const [actor, acted, targetGroup] = args;
          if (isSelfActivity(actor, acted)) {
            if (heldByUs("Freeze")) {
              announce("selftouch-frozen");
              return void 0;
            }
            if (blockAllSelfTouch) {
              announce("selftouch-blocked");
              return void 0;
            }
            for (const name of groupNamesFor(targetGroup)) {
              const word = blockedGroups.get(name);
              if (word) {
                announceBodyPart(word);
                return void 0;
              }
            }
          }
        } catch (err) {
          warn("self-touch check failed:", err);
        }
        return next(args);
      })
    );
    log("self-touch hook installed on ActivityRun");
  }
  var BODY_PARTS, blockedGroups, blockAllSelfTouch, commandInProgress;
  var init_selftouch = __esm({
    "src/selftouch.ts"() {
      init_log();
      init_flavor();
      init_effects();
      init_storage();
      BODY_PARTS = {
        breasts: ["ItemBreast", "ItemNipples"],
        breast: ["ItemBreast", "ItemNipples"],
        chest: ["ItemBreast", "ItemNipples"],
        nipples: ["ItemNipples"],
        nipple: ["ItemNipples"],
        // The broad words cover the clitoris too; the specific ones don't reach back.
        pussy: ["ItemVulva", "ItemVulvaPiercings"],
        vulva: ["ItemVulva", "ItemVulvaPiercings"],
        cunt: ["ItemVulva", "ItemVulvaPiercings"],
        clit: ["ItemVulvaPiercings"],
        clitoris: ["ItemVulvaPiercings"],
        // Same two slots as above — see the note on ItemPenis not existing.
        cock: ["ItemVulva", "ItemVulvaPiercings"],
        penis: ["ItemVulva", "ItemVulvaPiercings"],
        dick: ["ItemVulva", "ItemVulvaPiercings"],
        tip: ["ItemVulvaPiercings"],
        crotch: ["ItemVulva", "ItemVulvaPiercings", "ItemPelvis"],
        butt: ["ItemButt"],
        ass: ["ItemButt"],
        bottom: ["ItemButt"],
        mouth: ["ItemMouth"],
        lips: ["ItemMouth"],
        face: ["ItemHead"],
        head: ["ItemHead"],
        hair: ["ItemHead"],
        ears: ["ItemEars"],
        ear: ["ItemEars"],
        nose: ["ItemNose"],
        neck: ["ItemNeck"],
        throat: ["ItemNeck"],
        // "Legs" as spoken means the whole leg, so it takes both of BC's leg zones.
        legs: ["ItemLegs", "ItemFeet"],
        leg: ["ItemLegs", "ItemFeet"],
        thighs: ["ItemLegs"],
        feet: ["ItemBoots"],
        toes: ["ItemBoots"],
        hands: ["ItemHands"],
        arms: ["ItemArms"],
        shoulders: ["ItemArms"],
        belly: ["ItemPelvis", "ItemTorso"],
        stomach: ["ItemPelvis", "ItemTorso"],
        tummy: ["ItemPelvis", "ItemTorso"],
        waist: ["ItemTorso"],
        ribs: ["ItemTorso"],
        hips: ["ItemPelvis"]
      };
      blockedGroups = /* @__PURE__ */ new Map();
      blockAllSelfTouch = false;
      commandInProgress = false;
    }
  });

  // src/feel-real.ts
  function ownedSharedList() {
    return [...ownedShared];
  }
  function adoptOwnedShared(list) {
    if (Array.isArray(list)) {
      for (const e of list) if (typeof e === "string" && SHARED_REAL_EFFECTS[e]) ownedShared.add(e);
    }
  }
  function setSharedHeldElsewhere(fn) {
    heldElsewhere = fn;
  }
  function isReal() {
    return real;
  }
  function makeReal(allowed) {
    const wanted = ghostEffects().filter((e) => REAL_EFFECTS[e] || SHARED_REAL_EFFECTS[e]);
    const applied2 = [];
    const skipped = [];
    const verdict = /* @__PURE__ */ new Map();
    for (const e of wanted) {
      const key = REAL_EFFECTS[e] ?? SHARED_REAL_EFFECTS[e];
      if (!verdict.has(key)) verdict.set(key, allowed(key));
      const why = verdict.get(key);
      if (why) {
        if (!skipped.some((s) => s.key === key)) skipped.push({ key, why });
        continue;
      }
      if (SHARED_REAL_EFFECTS[e]) {
        if (heldByUs(e)) applied2.push(e);
        else if (applyEffect(e)) {
          ownedShared.add(e);
          applied2.push(e);
        }
        continue;
      }
      if (heldByUs(e) || applyEffect(e)) applied2.push(e);
    }
    real = true;
    log(`feel real: ${applied2.join(", ") || "nothing"}${skipped.length ? `; not ${skipped.map((s) => s.key).join(", ")}` : ""}`);
    return { applied: applied2, skipped, none: wanted.length === 0 };
  }
  function unmakeReal() {
    const was = real;
    real = false;
    let any = false;
    for (const e of REAL_EFFECT_NAMES) if (removeEffect(e)) any = true;
    for (const e of [...ownedShared]) {
      ownedShared.delete(e);
      if (heldElsewhere(e)) continue;
      if (removeEffect(e)) any = true;
    }
    if (any) log("feel real: let go");
    return was || any;
  }
  function bindingsShown() {
    return currentSee("bind") !== null;
  }
  function matchFeelReal(line) {
    const l = line.toLowerCase();
    if (UNREAL_LINES.some((re) => re.test(l))) return "unreal";
    if (REAL_LINES.some((re) => re.test(l))) return "real";
    return null;
  }
  function realReport(r) {
    if (r.none) return "[suggestion] Nothing they see can hold anyone: no restriction to make real.";
    const kinds = [...new Set(r.applied.map((e) => REAL_EFFECTS[e] ?? SHARED_REAL_EFFECTS[e]))];
    const did = kinds.map((k) => KIND_WORDS[k]).filter(Boolean);
    const not = r.skipped.map((s) => `${KIND_PERMISSION[s.key] ?? s.key}: ${s.why}`);
    if (!did.length) return `[suggestion] It can't hold them: ${not.join("; ")}.`;
    return `[suggestion] It feels real to them now: it ${did.join(", ")}.${not.length ? ` Not the rest (${not.join("; ")}).` : ""} "the ropes are gone" or their safeword ends it.`;
  }
  var ownedShared, heldElsewhere, real, THINGS, REAL_LINES, UNREAL_LINES, REAL_ACTION, KIND_WORDS, KIND_PERMISSION;
  var init_feel_real = __esm({
    "src/feel-real.ts"() {
      init_log();
      init_effects();
      init_illusion();
      init_real_effects();
      ownedShared = /* @__PURE__ */ new Set();
      heldElsewhere = () => false;
      real = false;
      onSeeingDropped(() => {
        if (real || ownedShared.size || REAL_EFFECT_NAMES.some((e) => heldByUs(e))) unmakeReal();
      });
      THINGS = String.raw`(?:ropes?|cuffs|handcuffs|chains?|tape|gag|blindfold|bonds|bindings|restraints|knots)`;
      REAL_LINES = [
        new RegExp(String.raw`\b(?:the |your |these |those |all the )?${THINGS}(?: on you)? (?:feels?|are|is|become|becomes) (?:completely |very |all too |suddenly |now )?real\b`),
        /\b(?:they|it|this|that|all of it) (?:feels?|are|is|becomes?) (?:completely |very |all too |suddenly |now )?real\b/,
        new RegExp(String.raw`\byou (?:can )?feel (?:the |your )${THINGS}\b(?! (?:loosen|go|fall|slip))`)
      ];
      UNREAL_LINES = [
        new RegExp(String.raw`\b(?:the |your )?${THINGS} (?:are|is|feels?) (?:not|no longer) real\b`),
        /\b(?:they|it) (?:are|is|feels?) (?:not|no longer) real\b/,
        /\b(?:they|it) (?:do|does) ?n[o']?t feel real\b/,
        new RegExp(String.raw`\b(?:the |your )?${THINGS} (?:are|is) (?:only|just) (?:a picture|in your head|an illusion)\b`)
      ];
      REAL_ACTION = "see:real";
      KIND_WORDS = { movementRestriction: "holds their body", speechRestriction: "gags them", sightControl: "blinds them", clothingRestriction: "keeps them out of their wardrobe" };
      KIND_PERMISSION = { movementRestriction: "Movement Restriction", speechRestriction: "Speech Restriction", sightControl: "Sight", clothingRestriction: "Clothing Restriction" };
    }
  });

  // src/arousal.ts
  function arousalAvailable() {
    const settings = Player?.ArousalSettings;
    return !!settings && settings.Active !== "Inactive";
  }
  function setArousalLevel(level2) {
    if (!arousalAvailable()) {
      log(`arousal suggestion ignored \u2014 the player's arousal meter is set to Inactive`);
      return false;
    }
    const target = AROUSAL_LEVELS[level2];
    ActivitySetArousal(Player, target);
    const settings = Player.ArousalSettings;
    const orgasming = typeof settings.OrgasmTimer === "number" && settings.OrgasmTimer > CurrentTime;
    if (!orgasming && (settings.AffectExpression == null || settings.AffectExpression)) {
      ActivityExpression(Player, target);
    }
    log(`arousal set to ${level2} (${target})`);
    return true;
  }
  function forceOrgasm() {
    if (!arousalAvailable()) return "unavailable";
    const settings = Player.ArousalSettings;
    const before = typeof settings.OrgasmTimer === "number" ? settings.OrgasmTimer : 0;
    if (before > CurrentTime) return "already";
    ActivityOrgasmPrepare(Player);
    const after = typeof settings.OrgasmTimer === "number" ? settings.OrgasmTimer : 0;
    if (after <= before) {
      log("forced orgasm refused \u2014 denial, edging, or a chastity item is in the way");
      return "denied";
    }
    ActivityOrgasmStart(Player);
    log("forced orgasm");
    return "orgasm";
  }
  function setOrgasmDenied(denied) {
    deniedByUs = denied;
    if (denied) applyEffect("DenialMode");
    else removeEffect("DenialMode");
    log(`orgasm denial ${denied ? "applied" : "released"}`);
  }
  function clearOrgasmDenial() {
    deniedByUs = false;
    removeEffect("DenialMode");
  }
  function orgasmDeniedByUs() {
    return deniedByUs || heldByUs("DenialMode");
  }
  function denialCarrierLost() {
    return deniedByUs && !itemCarriesEffect("DenialMode");
  }
  var AROUSAL_LEVELS, deniedByUs;
  var init_arousal = __esm({
    "src/arousal.ts"() {
      init_log();
      init_effects();
      AROUSAL_LEVELS = {
        none: 0,
        light: 30,
        high: 70,
        full: 95
      };
      deniedByUs = false;
    }
  });

  // src/follow.ts
  function isFollowActive() {
    return followActive;
  }
  function followTargetId() {
    return followTarget;
  }
  function characterFor3(member) {
    if (member == null || typeof ChatRoomCharacter === "undefined" || !Array.isArray(ChatRoomCharacter)) return null;
    return ChatRoomCharacter.find((c) => c?.MemberNumber === member) ?? null;
  }
  function nameOf(member) {
    const C = characterFor3(member);
    const nick = typeof C?.Nickname === "string" ? C.Nickname.trim() : "";
    return nick || typeof C?.Name === "string" && C.Name || (member != null ? `#${member}` : "them");
  }
  function roomAllowsLeashing() {
    const data = typeof ChatRoomData !== "undefined" ? ChatRoomData : null;
    return !Array.isArray(data?.BlockCategory) || !data.BlockCategory.includes("Leashing");
  }
  function playerAllowsLeashing() {
    return !!Player?.OnlineSharedSettings?.AllowPlayerLeashing;
  }
  function isTrapped(C) {
    return (C?.Appearance ?? []).some(
      (item2) => TRAPPING_EFFECTS.some((e) => item2?.Asset?.Effect?.includes?.(e) || item2?.Property?.Effect?.includes?.(e))
    );
  }
  function followBlocker() {
    if (!playerAllowsLeashing()) return "their game setting that lets others leash them is off";
    if (!roomAllowsLeashing()) return "this room blocks leashing";
    return null;
  }
  function clearAckTimer() {
    if (ackTimer) clearTimeout(ackTimer);
    ackTimer = null;
  }
  function announceTo(leader) {
    sendHiddenMessage({ type: "follow-on" }, leader);
    clearAckTimer();
    ackTimer = setTimeout(() => {
      ackTimer = null;
      if (!followActive || followTarget !== leader) return;
      tellPlayer(`${nameOf(leader)} isn't running ECHS, so the pull you feel cannot lead you into another room.`);
      log(`follow: no acknowledgement from ${leader}`);
    }, ACK_TIMEOUT_MS);
  }
  function applyFollow(leader, opts = {}) {
    const blocker = followBlocker();
    if (blocker) {
      log(`follow: not applied, ${blocker}`);
      return blocker;
    }
    if (followActive && followTarget != null && followTarget !== leader) sendHiddenMessage({ type: "follow-off" }, followTarget);
    followActive = true;
    followTarget = leader;
    if (hasOwnEffect("Leash")) removeEffect("Leash");
    if (leader != null) {
      if (opts.quiet) reannounceIfLeaderHere();
      else announceTo(leader);
    }
    log(`follow compulsion on, leader ${leader ?? "unknown"}`);
    return null;
  }
  function releaseFollow() {
    const had = followActive;
    const leader = followTarget;
    followActive = false;
    followTarget = null;
    followingTo = null;
    clearAckTimer();
    if (leader != null) {
      try {
        sendHiddenMessage({ type: "follow-off" }, leader);
      } catch (err) {
        warn("follow: could not tell the leader", err);
      }
    }
    try {
      if (hasOwnEffect("Leash")) removeEffect("Leash");
      if (leader != null && typeof ChatRoomLeashPlayer !== "undefined" && ChatRoomLeashPlayer === leader) {
        ChatRoomLeashPlayer = null;
        if (typeof CharacterRefreshLeash === "function") CharacterRefreshLeash(Player);
      }
    } catch (err) {
      warn("follow: could not clear leash state", err);
    }
    if (had) log("follow compulsion off");
  }
  function reannounceIfLeaderHere() {
    if (!followActive || followTarget == null || !characterFor3(followTarget)) return;
    sendHiddenMessage({ type: "follow-on", again: true }, followTarget);
  }
  function installFollow(modApi2) {
    registerHiddenHandler("follow-on", (sender, message) => {
      const isNew = !followers.has(sender);
      followers.add(sender);
      sendHiddenMessage({ type: "follow-ack" }, sender);
      if (isNew && !message.again) {
        tellPlayer(`${nameOf(sender)} will follow you now. When you leave the room, the game brings them along.`);
      }
    });
    registerHiddenHandler("follow-off", (sender) => {
      if (followers.delete(sender)) tellPlayer(`${nameOf(sender)} no longer follows you.`);
    });
    registerHiddenHandler("follow-ack", (sender) => {
      if (sender === followTarget) clearAckTimer();
    });
    modApi2.hookFunction("ChatRoomPingLeashedPlayers", 10, (args, next) => {
      const result = next(args);
      const held = typeof ChatRoomLeashList !== "undefined" && Array.isArray(ChatRoomLeashList) ? ChatRoomLeashList : [];
      for (const member of followers) {
        if (held.includes(member)) continue;
        try {
          ServerSend("AccountBeep", { MemberNumber: member, BeepType: "Leash" });
        } catch (err) {
          warn("follow: could not call a follower", err);
        }
      }
      if (followers.size) log(`follow: called ${followers.size} follower(s) to ${ChatRoomData?.Name ?? "the new room"}`);
      return result;
    });
    modApi2.hookFunction("ChatRoomCanBeLeashedBy", 10, (args, next) => {
      const [source2, C] = args;
      if (followActive && followTarget != null && source2 === followTarget && (C === Player || C?.IsPlayer?.()) && roomAllowsLeashing() && !isTrapped(C)) {
        return true;
      }
      return next(args);
    });
    modApi2.hookFunction("ServerHandleLeashBeep", 10, (args, next) => {
      const data = args[0];
      const fromLeader = followActive && followTarget != null && data?.MemberNumber === followTarget;
      if (!fromLeader) return next(args);
      if (followingTo !== null && data?.ChatRoomName === followingTo) return Promise.resolve();
      if (!playerAllowsLeashing()) {
        tellPlayer(`You feel the pull to follow ${nameOf(followTarget)}, but your setting that lets others leash you is off.`);
        return next(args);
      }
      const saved = ChatRoomLeashPlayer;
      ChatRoomLeashPlayer = followTarget;
      followingTo = typeof data?.ChatRoomName === "string" ? data.ChatRoomName : null;
      log(`follow: ${followTarget} went to ${data?.ChatRoomName}; following`);
      let result;
      try {
        result = next(args);
      } finally {
        if (ChatRoomLeashPlayer === followTarget) ChatRoomLeashPlayer = saved;
      }
      return Promise.resolve(result).finally(() => {
        followingTo = null;
      });
    });
    modApi2.hookFunction("ChatRoomCanLeave", 10, (args, next) => {
      if (followActive && followTarget != null && characterFor3(followTarget) && roomAllowsLeashing()) return false;
      return next(args);
    });
    modApi2.hookFunction("ChatRoomSync", 10, (args, next) => {
      const result = next(args);
      followingTo = null;
      reannounceIfLeaderHere();
      return result;
    });
    modApi2.hookFunction("ChatRoomSyncMemberJoin", 10, (args, next) => {
      const result = next(args);
      if (followTarget != null && args[0]?.Character?.MemberNumber === followTarget) reannounceIfLeaderHere();
      return result;
    });
  }
  var ACK_TIMEOUT_MS, followActive, followTarget, ackTimer, followingTo, TRAPPING_EFFECTS, clearFollow, followers;
  var init_follow = __esm({
    "src/follow.ts"() {
      init_log();
      init_notify();
      init_effects();
      init_messaging();
      ACK_TIMEOUT_MS = 8e3;
      followActive = false;
      followTarget = null;
      ackTimer = null;
      followingTo = null;
      TRAPPING_EFFECTS = ["Tethered", "Mounted", "Enclose", "OneWayEnclose"];
      clearFollow = releaseFollow;
      followers = /* @__PURE__ */ new Set();
    }
  });

  // src/eyes.ts
  function eyeItem(group) {
    return typeof InventoryGet === "function" && typeof Player === "object" ? InventoryGet(Player, group) : null;
  }
  function colourFor(item2, hex) {
    const layers = Math.max(1, Number(item2?.Asset?.ColorableLayerCount) || 1);
    return Array(layers).fill(hex);
  }
  function canFadeOut(item2) {
    const layers = Array.isArray(item2?.Asset?.Layer) ? item2.Asset.Layer : [];
    const assetMin = Number(item2?.Asset?.MinOpacity ?? 0) || 0;
    if (!layers.length) return assetMin <= 0;
    return layers.every((l) => (Number(l?.MinOpacity ?? assetMin) || 0) <= 0);
  }
  function putBackShadow(was) {
    if (typeof AssetGet !== "function" || typeof CharacterAppearanceSetItem !== "function") return false;
    const asset = AssetGet(Player.AssetFamily ?? "Female3DCG", SHADOW_GROUP, was.name);
    if (!asset) {
      warn(`trance eyes: could not find the eye shadow "${was.name}" to put back`);
      return false;
    }
    const item2 = CharacterAppearanceSetItem(Player, SHADOW_GROUP, asset, clone(was.color));
    if (!item2) return false;
    if (was.property != null) item2.Property = clone(was.property);
    if (was.craft != null) item2.Craft = clone(was.craft);
    if (typeof was.difficulty === "number") item2.Difficulty = was.difficulty;
    return true;
  }
  function sync() {
    if (typeof CharacterRefresh === "function") CharacterRefresh(Player, false, false);
    if (typeof ServerPlayerIsInChatRoom === "function" && ServerPlayerIsInChatRoom() && typeof ChatRoomCharacterUpdate === "function") {
      ChatRoomCharacterUpdate(Player);
    }
  }
  function applyTranceEyes() {
    const expression = getTranceEyes();
    const colour = getTranceEyeColor();
    if (!expression && !colour) return "";
    if (getEyesSaved()) return "";
    const items = EYE_GROUPS.map(eyeItem);
    if (!items[0]) {
      warn("trance eyes: no eyes found on her character, so nothing was changed");
      return "";
    }
    const saved = { at: Date.now(), eyes: {} };
    for (let i = 0; i < EYE_GROUPS.length; i++) {
      const item2 = items[i];
      if (!item2) continue;
      saved.eyes[EYE_GROUPS[i]] = {
        color: item2.Color ?? null,
        expression: item2.Property?.Expression ?? null,
        setColor: colour ? colourFor(item2, colour) : void 0,
        setExpression: expression || void 0
      };
    }
    const shadow2 = expression === HIDES_SHADOW ? eyeItem(SHADOW_GROUP) : null;
    const fades = shadow2 ? canFadeOut(shadow2) : false;
    if (shadow2 && fades) saved.shadow = { opacity: shadow2.Property?.Opacity ?? null };
    else if (shadow2) {
      saved.shadow = {
        removed: {
          name: shadow2.Asset?.Name,
          color: clone(shadow2.Color ?? null),
          property: clone(shadow2.Property ?? null),
          craft: clone(shadow2.Craft ?? null),
          difficulty: shadow2.Difficulty ?? null
        }
      };
    }
    setEyesSaved(saved);
    try {
      if (expression && typeof CharacterSetFacialExpression === "function") CharacterSetFacialExpression(Player, "Eyes", expression);
      if (colour) {
        for (let i = 0; i < EYE_GROUPS.length; i++) if (items[i]) items[i].Color = saved.eyes[EYE_GROUPS[i]].setColor;
      }
      if (shadow2 && fades) {
        if (!shadow2.Property) shadow2.Property = {};
        shadow2.Property.Opacity = 0;
      } else if (shadow2 && typeof InventoryRemove === "function") {
        InventoryRemove(Player, SHADOW_GROUP, false);
      }
      sync();
    } catch (err) {
      warn("trance eyes: could not change them", err);
    }
    const what = [expression && `${expression} eyes`, colour && `colour ${colour}`, shadow2 && (fades ? "eye shadow faded out" : "eye shadow taken off")].filter(Boolean).join(", ");
    log(`trance eyes: ${what}`);
    return what;
  }
  function restoreTranceEyes() {
    const saved = getEyesSaved();
    if (!saved) return false;
    let changed = false;
    try {
      for (const group of EYE_GROUPS) {
        const was = saved.eyes[group];
        const item2 = eyeItem(group);
        if (!was || !item2) continue;
        if (was.setColor && same(item2.Color, was.setColor)) {
          item2.Color = was.color ?? "Default";
          changed = true;
        }
        if (was.setExpression && (item2.Property?.Expression ?? null) === was.setExpression) {
          if (!item2.Property) item2.Property = {};
          item2.Property.Expression = was.expression ?? null;
          changed = true;
        }
      }
      const shadow2 = saved.shadow ? eyeItem(SHADOW_GROUP) : null;
      const removed = saved.shadow?.removed;
      if (removed) {
        if (!shadow2 && putBackShadow(removed)) changed = true;
      } else if (shadow2 && shadow2.Property?.Opacity === 0) {
        if (saved.shadow.opacity === null || saved.shadow.opacity === void 0) delete shadow2.Property.Opacity;
        else shadow2.Property.Opacity = saved.shadow.opacity;
        changed = true;
      }
      if (changed) sync();
    } catch (err) {
      warn("trance eyes: could not put them back", err);
    }
    setEyesSaved(void 0);
    log(`trance eyes: ${changed ? "put back as they were" : "left as they are now (changed during the trance)"}`);
    return changed;
  }
  var EYE_GROUPS, SHADOW_GROUP, HIDES_SHADOW, same, clone;
  var init_eyes = __esm({
    "src/eyes.ts"() {
      init_log();
      init_storage();
      EYE_GROUPS = ["Eyes", "Eyes2"];
      SHADOW_GROUP = "EyeShadow";
      HIDES_SHADOW = "Dizzy";
      same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
      clone = (v) => v == null ? v : JSON.parse(JSON.stringify(v));
    }
  });

  // src/face.ts
  function faceItem(group) {
    return typeof InventoryGet === "function" && typeof Player === "object" ? InventoryGet(Player, group) : null;
  }
  function current(group) {
    return faceItem(group)?.Property?.Expression ?? null;
  }
  function setFace(group, expression) {
    if (typeof CharacterSetFacialExpression !== "function" || !faceItem(group)) return false;
    const saved = getFaceSaved() ?? { at: Date.now(), groups: {} };
    const before = saved.groups[group];
    const now = current(group);
    const was = before && now === before.set ? before.was : now;
    saved.groups[group] = { was, set: expression };
    setFaceSaved(saved);
    try {
      CharacterSetFacialExpression(Player, group, expression);
    } catch (err) {
      warn(`face: could not set ${group} to ${expression}`, err);
    }
    if (current(group) !== expression) {
      if (before) saved.groups[group] = before;
      else delete saved.groups[group];
      setFaceSaved(saved);
      log(`face: BC did not take ${group} ${expression}`);
      return false;
    }
    log(`face: ${group} ${expression} (was ${was ?? "none"})`);
    return true;
  }
  function clearFace(group, only) {
    const saved = getFaceSaved();
    if (!saved) return false;
    const groups = group ? [group] : Object.keys(saved.groups);
    let changed = false;
    for (const g of groups) {
      const entry = saved.groups[g];
      if (!entry || only && entry.set !== only) continue;
      if (current(g) === entry.set) {
        try {
          CharacterSetFacialExpression(Player, g, entry.was);
          changed = true;
        } catch (err) {
          warn(`face: could not put ${g} back`, err);
        }
      }
      delete saved.groups[g];
    }
    setFaceSaved(saved);
    if (groups.length) log(`face: ${changed ? "put back" : "nothing to put back"} (${groups.join(", ")})`);
    return changed;
  }
  var init_face = __esm({
    "src/face.ts"() {
      init_log();
      init_storage();
    }
  });

  // src/recovery.ts
  function stateKey() {
    const member = Player?.MemberNumber;
    return typeof member === "number" && member > 0 ? `HypnosisAddon_Session_${member}` : null;
  }
  function read() {
    const key = stateKey();
    if (!key) return null;
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (err) {
      warn("could not read saved session:", err);
      return null;
    }
  }
  function clearSaved() {
    const key = stateKey();
    if (!key) return;
    try {
      localStorage.removeItem(key);
    } catch {
    }
  }
  function persist(state) {
    const key = stateKey();
    if (!key) return;
    try {
      localStorage.setItem(key, JSON.stringify({ ...state, savedAt: Date.now() }));
    } catch (err) {
      warn("could not save session state:", err);
    }
  }
  function snapshotLocalState() {
    const suppressed = ["clothing", "bondage", "activity"].filter(
      (c) => isSuppressed(c)
    );
    return {
      speechBlocked: isSpeechBlocked(),
      screenFade: getScreenFade(),
      suppressed,
      numb: isNumb(),
      ...hearingMode() ? { hearing: hearingMode() } : {},
      ...veiledBy() !== null ? { veiled: veiledBy() } : {},
      selfTouch: selfTouchSnapshot(),
      illusion: illusionSnapshot(),
      ...currentSees().length ? { sees: currentSees().map(seeActionId) } : {},
      ...isReal() ? { seeReal: true, seeRealOwned: ownedSharedList() } : {},
      // Our record, not the shared item (v0.100.4): the restore re-adopts whatever is saved here as
      // ours, so saving another add-on's Freeze would make it ours after a reload.
      effects: OUR_EFFECTS.filter((e) => heldByUs(e)),
      pose: suggestedPose(),
      ...isFollowActive() ? { follow: { leader: followTargetId() } } : {}
    };
  }
  function releaseEverything(reason) {
    releaseOurEffects();
    setSpeechBlocked(false);
    setScreenFade(0);
    setSuppressed("clothing", false);
    setSuppressed("bondage", false);
    setSuppressed("activity", false);
    setNumb(false);
    setHearing(null);
    setVeiled(null);
    clearSelfTouchBlocks();
    clearIllusion();
    clearSuggestedPose();
    clearFace();
    restoreTranceEyes();
    clearSaved();
    log(`recovery: released everything \u2014 ${reason}`);
  }
  function releaseOurEffects() {
    removeEffect("Freeze");
    removeEffect("BlockWardrobe");
    for (const e of REAL_EFFECT_NAMES) removeEffect(e);
    releaseFollow();
    clearOrgasmDenial();
  }
  function hasOrphanedEffects() {
    return hasOwnEffect("Freeze") || hasOwnEffect("BlockWardrobe") || hasOwnEffect("DenialMode") || hasOwnEffect("Leash") || REAL_EFFECT_NAMES.some((e) => hasOwnEffect(e));
  }
  function describeCurrentState() {
    const st = snapshotLocalState();
    const on = (label, active2, detail = "") => `  ${active2 ? "ON " : "-  "} ${label}${detail && active2 ? ` (${detail})` : ""}`;
    const body2 = [
      on("frozen", hasOwnEffect("Freeze")),
      on("wardrobe blocked", hasOwnEffect("BlockWardrobe")),
      on("orgasm denied", hasOwnEffect("DenialMode")),
      on("compelled to follow", isFollowActive() || hasOwnEffect("Leash")),
      on("posed by suggestion", !!st.pose, String(st.pose)),
      on("self-touch blocked", st.selfTouch.all || st.selfTouch.groups.length > 0, describeSelfTouchBlocks())
    ];
    const senses = [
      on("cannot speak", st.speechBlocked),
      on("screen faded", st.screenFade > 0, `${Math.round(st.screenFade * 100)}%${isWalkingTrance() ? ", walking trance" : ""}`),
      on("numb to touch", st.numb),
      on("hearing only one voice", st.hearing?.kind === "voice"),
      on("hearing only your name", st.hearing?.kind === "name"),
      on("someone's words slip past you", typeof st.veiled === "number"),
      // "Unaware of clothing" read as "cannot see her own clothes", which is the ILLUSION,
      // a different feature on the line below. These three hide the chat MESSAGE and nothing
      // else — she is not told her shirt came off, but she can still look down. DW read the
      // old wording the other way, which is the wording's fault rather than DW's.
      on("not told about clothing changes", st.suppressed.includes("clothing")),
      on("not told about bondage changes", st.suppressed.includes("bondage")),
      on("not told about touches", st.suppressed.includes("activity")),
      on("clothing illusion (cannot SEE the change)", isIllusionActive(), describeIllusion().replace(/^clothing illusion: (ON, )?/, ""))
    ];
    const anything = [...body2, ...senses].some((l) => l.startsWith("  ON"));
    return [
      anything ? "Currently in force:" : "Nothing is holding you right now.",
      ...anything ? ["body:", ...body2, "perception:", ...senses] : []
    ];
  }
  function describeSavedState() {
    const saved = read();
    if (!saved) return "saved for reconnect: nothing (no trance was running when last written)";
    const age = Math.round((Date.now() - (saved.savedAt || 0)) / 1e3);
    const within = Date.now() - (saved.savedAt || 0) <= RECOVERY_WINDOW_MS;
    return `saved for reconnect: ${age}s old (${within ? "inside" : "PAST"} the ${RECOVERY_WINDOW_MS / 6e4}-minute window), hypnotist ${saved.hypnotistName || saved.hypnotistId}, depth ${saved.depth}, ${saved.triggers?.length ?? 0} trigger(s), ${saved.carried?.length ?? 0} carried${isWaitingForHypnotist() ? " \u2014 WAITING for them to come back" : ""}`;
  }
  function registerRecoveryHandlers(h) {
    handlers2 = h;
  }
  function registerTriggerRecovery(snapshot, restore) {
    triggerSnapshot = snapshot;
    triggerRestore = restore;
  }
  function snapshotTriggers() {
    try {
      return triggerSnapshot?.() ?? [];
    } catch (err) {
      warn("could not snapshot triggers:", err);
      return [];
    }
  }
  function restoreTriggers(saved) {
    let restored = 0;
    for (const t of saved.triggers ?? []) {
      if (t.until && t.until <= Date.now()) continue;
      try {
        triggerRestore?.(t);
        restored += 1;
      } catch (err) {
        warn(`could not restore trigger ${t.key}:`, err);
      }
    }
    return restored;
  }
  function restoreDurable(saved) {
    const triggers = restoreTriggers(saved);
    let carried = 0;
    if (saved.carriedUntil && saved.carriedUntil <= Date.now()) {
      log("recovery: carried suggestions ran out while away, not restoring them");
    } else if (saved.carried?.length) {
      try {
        handlers2?.restoreCarried(saved);
        carried = saved.carried.length;
      } catch (err) {
        warn("could not restore carried suggestions:", err);
      }
    }
    return triggers > 0 || carried > 0;
  }
  function restoreLocalState(saved) {
    setSpeechBlocked(!!saved.speechBlocked);
    setScreenFade(Number(saved.screenFade) || 0);
    for (const c of saved.suppressed ?? []) setSuppressed(c, true);
    setNumb(!!saved.numb);
    const hearingOk = !!getFeatures().hearingControl;
    const h = saved.hearing;
    if (hearingOk && h && (h.kind === "name" || h.kind === "voice" && typeof h.member === "number")) setHearing(h);
    if (hearingOk && typeof saved.veiled === "number") setVeiled(saved.veiled);
    restoreSelfTouch(saved.selfTouch ?? { all: false, groups: [] });
    for (const e of saved.effects ?? []) if (e !== "Leash") applyEffect(e);
    const legacyFollow = (saved.effects ?? []).includes("Leash") || hasOwnEffect("Leash");
    if (saved.follow || legacyFollow) {
      const why = applyFollow(saved.follow ? saved.follow.leader : saved.hypnotistId ?? null, { quiet: true });
      if (why) log(`recovery: follow not restored, ${why}`);
      if (hasOwnEffect("Leash")) removeEffect("Leash");
    }
    if (saved.pose) restoreSuggestedPose(saved.pose);
    const sees = (Array.isArray(saved.sees) ? saved.sees : typeof saved.see === "string" ? [saved.see] : []).map((id) => typeof id === "string" ? parseSeeId(id) : null).filter((x) => !!x);
    let lost = false;
    for (const see of sees) if (!showSee(see)) lost = true;
    if (lost) tellPlayer("Coming back, you catch sight of yourself as you actually are.");
    if (saved.seeReal && sees.some((x) => x.kind === "bind")) {
      makeReal((k) => getFeatures()[k] ? null : "not enabled");
      adoptOwnedShared(saved.seeRealOwned);
    }
    if (saved.illusion?.length) {
      if (!restoreIllusion(saved.illusion)) {
        tellPlayer("Coming back, you catch sight of yourself as you actually are.");
      }
    }
  }
  function startRecovery() {
    const startedAt = Date.now();
    const since = () => Date.now() - startedAt;
    const tick2 = () => {
      const known = typeof Player?.MemberNumber === "number" && Player.MemberNumber > 0;
      const inRoom3 = typeof ChatRoomCharacter !== "undefined" && ChatRoomCharacter?.length > 0;
      if (known && inRoom3) {
        clearInterval(poll);
        log(`recovery: ${attemptRecovery()}`);
        return;
      }
      if (known && since() > NO_ROOM_FALLBACK_MS) {
        clearInterval(poll);
        log(`recovery (no room): ${attemptRecovery()}`);
        return;
      }
      if (since() > GIVE_UP_MS) {
        clearInterval(poll);
        log("recovery: gave up waiting to learn who we are");
      }
    };
    const poll = setInterval(tick2, STARTUP_POLL_MS);
    tick2();
  }
  function attemptRecovery() {
    const outcome = decideRecovery();
    if (outcome !== "resumed" && outcome !== "waiting") {
      clearFace();
      restoreTranceEyes();
    }
    return outcome;
  }
  function decideRecovery() {
    const saved = read();
    if (!saved) {
      if (hasOrphanedEffects()) {
        releaseEverything("effects left over with no session behind them");
        tellPlayer("Something was still holding you from before. It has let go.");
        return "orphans cleared";
      }
      return "nothing to do";
    }
    if (getFeatures().releaseOnDisconnect) {
      releaseEverything("the subject has asked to come back clear after a disconnect");
      tellPlayer("You come back to yourself, clear. Nothing followed you.");
      return "released by setting";
    }
    const away = Date.now() - (saved.savedAt || 0);
    if (!saved.sessionLive) {
      const stranded = hasOrphanedEffects();
      releaseOurEffects();
      const durable = restoreDurable(saved);
      if (durable) {
        tellPlayer("Something that was already true of you is still true.");
        return "durable only";
      }
      clearSaved();
      if (stranded) {
        tellPlayer("Whatever was holding you ran its course while you were away.");
        return "expired";
      }
      return "nothing to do";
    }
    if (away > RECOVERY_WINDOW_MS) {
      releaseEverything(`away ${Math.round(away / 6e4)} min, past the ${RECOVERY_WINDOW_MS / 6e4}-minute window`);
      if (restoreDurable(saved)) {
        tellPlayer("The trance did not survive being away that long. Something else still has not let go.");
      } else {
        tellPlayer("You were gone long enough that whatever held you has ended.");
      }
      return "expired";
    }
    return waitForHypnotist(saved);
  }
  function waitForHypnotist(saved) {
    const resume = () => {
      restoreLocalState(saved);
      restoreTriggers(saved);
      let live = true;
      try {
        live = handlers2?.restoreSession(saved) !== false;
        handlers2?.restoreCarried(saved);
      } catch (err) {
        warn("could not restore the session:", err);
      }
      if (live) tellPlayer("You were gone for a moment. You are still under, and it is as though you never left.");
      log(live ? "recovery: resumed" : "recovery: the trance had run out while away");
    };
    if (saved.hypnotistId && handlers2?.inRoom(saved.hypnotistId)) {
      resume();
      return "resumed";
    }
    tellPlayer(
      `You are still somewhere under. If ${saved.hypnotistName || "they"} is not back within a few minutes, it will fade.`
    );
    restoreLocalState(saved);
    if (waitTimer) clearInterval(waitTimer);
    waitTimer = setInterval(() => {
      const away = Date.now() - (saved.savedAt || 0);
      if (saved.hypnotistId && handlers2?.inRoom(saved.hypnotistId)) {
        stopWaiting();
        resume();
        return;
      }
      if (away > RECOVERY_WINDOW_MS) {
        stopWaiting();
        releaseEverything("the hypnotist did not come back inside the window");
        restoreDurable(saved);
        tellPlayer("They did not come back. Whatever was holding you loosens and lets go.");
      }
    }, WAIT_POLL_MS);
    return "waiting";
  }
  function stopWaiting() {
    if (waitTimer) clearInterval(waitTimer);
    waitTimer = null;
  }
  function isWaitingForHypnotist() {
    return waitTimer !== null;
  }
  var RECOVERY_WINDOW_MS, WAIT_POLL_MS, STARTUP_POLL_MS, NO_ROOM_FALLBACK_MS, GIVE_UP_MS, OUR_EFFECTS, handlers2, waitTimer, triggerSnapshot, triggerRestore;
  var init_recovery = __esm({
    "src/recovery.ts"() {
      init_log();
      init_notify();
      init_storage();
      init_effects();
      init_suppression();
      init_selftouch();
      init_illusion();
      init_see();
      init_real_effects();
      init_feel_real();
      init_arousal();
      init_follow();
      init_eyes();
      init_face();
      RECOVERY_WINDOW_MS = 5 * 6e4;
      WAIT_POLL_MS = 3e3;
      STARTUP_POLL_MS = 250;
      NO_ROOM_FALLBACK_MS = 2e4;
      GIVE_UP_MS = 12e4;
      OUR_EFFECTS = ["Freeze", "BlockWardrobe", "DenialMode", "Leash"];
      handlers2 = null;
      waitTimer = null;
      triggerSnapshot = null;
      triggerRestore = null;
    }
  });

  // src/carry.ts
  function registerCarryHandlers(reapply, undo) {
    reapplyOne = reapply;
    undoOne = undo;
  }
  function noteApplied(id) {
    const at = applied.indexOf(id);
    if (at !== -1) applied.splice(at, 1);
    applied.push(id);
  }
  function noteReleased(id) {
    const at = applied.indexOf(id);
    if (at !== -1) applied.splice(at, 1);
  }
  function appliedSuggestions() {
    return [...applied];
  }
  function lastApplied() {
    return applied.slice(-1);
  }
  function clearActiveSuggestions() {
    applied.length = 0;
  }
  function restoreActiveSuggestions(ids2) {
    applied.length = 0;
    for (const id of ids2 ?? []) applied.push(id);
    if (applied.length) log(`carry: tracker restored \u2014 ${applied.join(", ")}`);
  }
  function isCarried(id) {
    return ids.includes(id);
  }
  function carriedIds() {
    return [...ids];
  }
  function isCarrierOf(sender) {
    return carrier === sender && ids.length > 0;
  }
  function describeCarry() {
    if (!ids.length) return "carry-forward: nothing held";
    return `carry-forward: holding ${ids.join(", ")} (from ${carrierName || carrier})`;
  }
  function carryThese(sender, name, wanted) {
    const features = getFeatures();
    if (!features.hypnoEnabled) return { refusal: "They have hypnosis switched off." };
    if (!features.carryForward) return { refusal: `They have not enabled "Suggestions that outlive the trance".` };
    const refusal = depthRefusal("carryForward");
    if (refusal)
      return { refusal: `Making a suggestion outlive the trance ${refusal}.${deeperHint("carryForward")}` };
    if (!wanted.length)
      return { refusal: "Nothing to keep \u2014 give the suggestion first, then say it stays with them." };
    if (carrier !== null && carrier !== sender) releaseCarried("someone else took over");
    carrier = sender;
    carrierName = name;
    const fresh = wanted.filter((id, i) => !ids.includes(id) && wanted.indexOf(id) === i);
    const room = Math.max(0, MAX_CARRIED - ids.length);
    const dropped2 = fresh.length > room ? fresh.slice(0, fresh.length - room) : [];
    const added = fresh.slice(dropped2.length);
    for (const id of added) ids.push(id);
    if (dropped2.length) log(`carry-forward is full at ${MAX_CARRIED}, left out ${dropped2.join(", ")}`);
    if (!added.length) return dropped2.length ? { refusal: `They already carry the most that can stay (${MAX_CARRIED}).`, dropped: dropped2 } : { refusal: "That is already set to stay with them." };
    log(`carry-forward will keep ${added.join(", ")} (${ids.length} total)`);
    return { subject: "Something in what you were just told settles deeper, and stays.", ...dropped2.length ? { dropped: dropped2 } : {} };
  }
  function carryThroughWake() {
    if (!ids.length) return null;
    for (const id of ids) {
      try {
        reapplyOne?.(id);
      } catch (err) {
        warn(`carry-forward could not re-apply "${id}":`, err);
      }
    }
    const minutes = getTriggerDuration();
    cancelTimer(TIMER_KEY);
    if (minutes > 0) {
      scheduleTimer(TIMER_KEY, minutes * 6e4, () => {
        releaseCarried("it wore off");
        tellPlayer("Whatever stayed with you out of the trance quietly stops.");
      });
    }
    log(`carry-forward kept ${ids.length} suggestion(s) past waking, for ${minutes || "unlimited"} min`);
    return "You wake up. Something they told you comes with you, and you do not question it.";
  }
  function carrierId() {
    return carrier;
  }
  function carrierNameFor() {
    return carrierName;
  }
  function restoreCarried(savedIds, until, who, whoName) {
    if (!savedIds?.length) return;
    ids = [...savedIds];
    carrier = who;
    carrierName = whoName;
    for (const id of ids) {
      try {
        reapplyOne?.(id);
      } catch (err) {
        warn(`carry-forward could not restore "${id}":`, err);
      }
    }
    cancelTimer(TIMER_KEY);
    const remaining = until ? until - Date.now() : 0;
    if (remaining > 0) {
      scheduleTimer(TIMER_KEY, remaining, () => {
        releaseCarried("it wore off");
        tellPlayer("Whatever stayed with you out of the trance quietly stops.");
      });
    }
    log(`carry-forward restored ${ids.length} suggestion(s), ${remaining > 0 ? `${Math.round(remaining / 6e4)} min left` : "no clock"}`);
  }
  function dropCarried(id) {
    const i = ids.indexOf(id);
    if (i === -1) return;
    ids.splice(i, 1);
    log(`carry-forward let go of "${id}" (${ids.length} left)`);
    if (!ids.length) {
      cancelTimer(TIMER_KEY);
      carrier = null;
      carrierName = "";
    }
  }
  function releaseCarried(reason) {
    cancelTimer(TIMER_KEY);
    if (!ids.length) {
      carrier = null;
      return false;
    }
    for (const id of ids) {
      try {
        undoOne?.(id);
      } catch (err) {
        warn(`carry-forward could not undo "${id}":`, err);
      }
    }
    log(`carry-forward released ${ids.length} suggestion(s) \u2014 ${reason}`);
    ids = [];
    carrier = null;
    carrierName = "";
    return true;
  }
  var MAX_CARRIED, TIMER_KEY, carrier, carrierName, ids, reapplyOne, undoOne, applied;
  var init_carry = __esm({
    "src/carry.ts"() {
      init_log();
      init_notify();
      init_storage();
      init_depth();
      init_timers();
      MAX_CARRIED = 12;
      TIMER_KEY = "carry-forward";
      carrier = null;
      carrierName = "";
      ids = [];
      reapplyOne = null;
      undoOne = null;
      applied = [];
    }
  });

  // src/session.ts
  function inductionWindowMs() {
    return getInductionSeconds() * 1e3;
  }
  function freshSession() {
    return {
      phase: "Idle",
      hypnotistId: null,
      choice: null,
      attempts: 0,
      progress: 0,
      depth: 0,
      depthEarned: 0,
      cooldownUntil: 0,
      hypnotizedAt: 0,
      lastDeepenAt: 0,
      landedSinceDeepen: true,
      lastStruggleAt: 0,
      promptName: "",
      promptExpiresAt: 0,
      rpLines: 0,
      lastRpLine: "",
      windowEndsAt: 0,
      toy: false,
      honouredSkill: 0
    };
  }
  function clearTimers() {
    for (const t of [promptTimer, windowTimer, sessionTimer, cooldownTimer, extendTimer]) if (t) clearTimeout(t);
    promptTimer = windowTimer = sessionTimer = cooldownTimer = extendTimer = null;
    extendAskUntil = 0;
    stopPresenceWatch();
  }
  function stopPresenceWatch() {
    if (presenceTimer) clearInterval(presenceTimer);
    presenceTimer = null;
    hypnotistGoneSince = 0;
  }
  function rosterReadable() {
    return typeof ChatRoomCharacter !== "undefined" && Array.isArray(ChatRoomCharacter) && ChatRoomCharacter.length > 0;
  }
  function memberInRoom(memberId) {
    if (memberId == null) return null;
    if (!rosterReadable()) return null;
    return ChatRoomCharacter.some((c) => c?.MemberNumber === memberId);
  }
  function hypnotistPresentForInduction() {
    return memberInRoom(session.hypnotistId) !== false;
  }
  function notify(message) {
    log(message);
    tellPlayer(message);
  }
  function progressBand(chance) {
    if (chance < 15) return "barely responsive";
    if (chance < 30) return "slightly relaxed";
    if (chance < 50) return "more relaxed";
    return "almost under";
  }
  function depthBand(depth) {
    if (depth < 25) return "lightly under";
    if (depth < 60) return "deeply under";
    return "very deep";
  }
  function stopPersistHeartbeat() {
    if (persistTimer) clearInterval(persistTimer);
    persistTimer = null;
  }
  function persistState() {
    const live = session.phase === "Hypnotized";
    const carried = carriedIds();
    const triggers = snapshotTriggers();
    if (!live && !carried.length && !triggers.length) {
      stopPersistHeartbeat();
      clearSaved();
      return;
    }
    if (!persistTimer) persistTimer = setInterval(heartbeat, PERSIST_HEARTBEAT_MS);
    persist({
      ...snapshotLocalState(),
      sessionLive: live,
      hypnotistId: session.hypnotistId,
      hypnotistName: findCharacterName(session.hypnotistId),
      depth: session.depth,
      depthEarned: session.depthEarned,
      sessionEndsAt,
      choice: session.choice,
      applied: appliedSuggestions(),
      carried,
      carriedUntil: timerDeadline("carry-forward"),
      carrierId: carrierId(),
      carrierName: carrierNameFor(),
      triggers
    });
  }
  function saveForReconnect() {
    persistState();
  }
  function currentGates() {
    return session.phase === "Hypnotized" ? gateReport(getFeatures()) : null;
  }
  function heartbeat() {
    if (session.phase === "Hypnotized" && session.hypnotistId != null && JSON.stringify(currentGates()) !== sentGates) pushUpdate();
    else persistState();
  }
  function pushUpdate(refusedReason, ended) {
    if (session.hypnotistId == null) return;
    const now = Date.now();
    const gates = currentGates();
    sentGates = JSON.stringify(gates);
    sendHiddenMessage(
      {
        type: "session-update",
        phase: session.phase,
        attempts: session.attempts,
        maxAttempts: maxAttempts(),
        // Bands only — never `progress`, `depth`, or `choice` themselves.
        progressBand: session.phase === "AttemptFailed" ? progressBand(session.progress) : null,
        depthBand: session.phase === "Hypnotized" ? depthBand(session.depth) : null,
        cooldownRemaining: Math.max(0, session.cooldownUntil - now),
        windowRemaining: session.phase === "InductionInProgress" ? Math.max(0, session.windowEndsAt - now) : 0,
        refusedReason: refusedReason ?? null,
        ended: ended ?? null,
        // Which suggestions would land, for the hypnotist's popup only (job4.md stage 4). Additive:
        // an older client ignores it. Permission names and "deeper" — never the depth itself.
        gates
      },
      session.hypnotistId
    );
    persistState();
  }
  function refuse(to, reason) {
    sendHiddenMessage(
      {
        type: "session-update",
        phase: session.hypnotistId === to ? session.phase : "Idle",
        attempts: 0,
        maxAttempts: maxAttempts(),
        progressBand: null,
        depthBand: null,
        cooldownRemaining: Math.max(0, session.cooldownUntil - Date.now()),
        windowRemaining: 0,
        refusedReason: reason
      },
      to
    );
  }
  function armSessionTimer(ms) {
    if (sessionTimer) clearTimeout(sessionTimer);
    sessionEndsAt = Date.now() + ms;
    sessionTimer = setTimeout(askToExtend, ms);
  }
  function askToExtend() {
    sessionTimer = null;
    if (session.phase !== "Hypnotized") return;
    extendAskUntil = Date.now() + EXTEND_ASK_MS;
    if (extendTimer) clearTimeout(extendTimer);
    extendTimer = setTimeout(() => {
      extendTimer = null;
      extendAskUntil = 0;
      if (session.phase === "Hypnotized") expireSession("here");
    }, EXTEND_ASK_MS);
    notify(
      `Your trance has run its ${timeoutMinutes()} minutes. Stay under for another ${timeoutMinutes()}? Choose on the box, or type /echs stay. If you don't answer, you wake. (${Math.round(EXTEND_ASK_MS / 1e3)}s)`
    );
    if (session.hypnotistId != null) {
      sendHiddenMessage(
        { type: "trigger-status", text: `[trance] ${timeoutMinutes()} minutes are up. They are being asked whether to stay under.` },
        session.hypnotistId
      );
    }
    log("session: time up, asking whether to extend");
  }
  function getPendingExtend() {
    if (!extendAskUntil || session.phase !== "Hypnotized") return null;
    return { remainingMs: Math.max(0, extendAskUntil - Date.now()), minutes: timeoutMinutes() };
  }
  function answerExtend(stay) {
    if (!getPendingExtend()) {
      notify("Nothing is asking whether you want to stay under right now.");
      return;
    }
    if (extendTimer) clearTimeout(extendTimer);
    extendTimer = null;
    extendAskUntil = 0;
    if (!stay) {
      expireSession("here");
      return;
    }
    armSessionTimer(sessionTimeoutMs());
    notify(`You let it keep you. Another ${timeoutMinutes()} minutes.`);
    if (session.hypnotistId != null) {
      sendHiddenMessage(
        { type: "trigger-status", text: `[trance] They chose to stay under for another ${timeoutMinutes()} minutes.` },
        session.hypnotistId
      );
    }
    pushUpdate();
    log("session: extended by the subject");
  }
  function expireSession(when2) {
    endSession(
      when2 === "away" ? "the trance ran out while you were away" : `the trance ran its full ${timeoutMinutes()} minutes`,
      false,
      when2
    );
  }
  function endSession(reason, quiet = false, expiry) {
    clearTimers();
    const had = session.phase === "Hypnotized";
    const hypnotist = session.hypnotistId;
    const keptThroughWake = had ? captureWakeKeeps(session.hypnotizedAt) : [];
    removeEffect("Freeze");
    removeEffect("BlockWardrobe");
    clearFollow();
    clearSuggestedPose();
    clearTranceStates();
    clearFace();
    restoreTranceEyes();
    clearAllSuppression();
    clearSelfTouchBlocks();
    clearActiveSuggestions();
    clearCurrentDepths();
    stopWaiting();
    clearOrgasmDenial();
    if (!isCarried("illusion-block") && !carriedIds().some((id) => id.startsWith("see:"))) clearIllusion();
    clearAllTimers();
    runTeardown();
    session = freshSession();
    session.hypnotistId = hypnotist;
    pushUpdate(void 0, had && expiry ? "timeout" : void 0);
    session.hypnotistId = null;
    if (!quiet && had && expiry) {
      notify(`${tranceExpiryLine()} (${reason[0].toUpperCase()}${reason.slice(1)}.)`);
      if (expiry === "here") announceTranceExpiry();
    } else if (!quiet) notify(had ? `You come out of trance. (${reason})` : `Hypnosis attempt ended. (${reason})`);
    const carried = carryThroughWake();
    if (carried && !quiet) notify(carried);
    for (const restore of keptThroughWake) restore();
    if (had) runWake(hypnotist);
  }
  function arousalLevel() {
    if (!arousalCounts()) return 0;
    const settings = Player?.ArousalSettings;
    const active2 = settings?.Active === "Hybrid" || settings?.Active === "Automatic";
    if (!active2) return 0;
    const progress = typeof settings?.Progress === "number" ? settings.Progress : 0;
    return Math.max(0, Math.min(100, progress));
  }
  function chemicalLevel() {
    return arousalLevel() + countedDrugLevel();
  }
  function effectiveAccess(memberId) {
    return Math.max(accessFor(memberId, "session"), trustGiftFloor(memberId)) + chemicalLevel() * AROUSAL_ACCESS_WEIGHT;
  }
  function trustGiftWaiting(memberId) {
    return !!trustGift && trustGift.memberId === memberId && !trustGift.spentOn && Date.now() < trustGift.until;
  }
  function trustGiftFloor(memberId) {
    const g = trustGift;
    if (!g || g.memberId !== memberId) return 0;
    if (g.spentOn) return g.spentOn === session && session.phase !== "Idle" ? TRUST_GIFT_FLOOR : 0;
    return Date.now() < g.until ? TRUST_GIFT_FLOOR : 0;
  }
  function spendTrustGift() {
    if (trustGift) trustGift.spentOn = session;
    log(`trust gift spent on this induction (floor ${TRUST_GIFT_FLOOR})`);
  }
  function giveTrust(memberId, name) {
    if (!getFeatures().hypnoEnabled) return "Hypnosis is switched off, so there is nothing to trust anyone with.";
    if (memberId === Player?.MemberNumber) return "You cannot give your trust to yourself.";
    const current2 = session.hypnotistId === memberId && session.phase !== "Idle";
    if (current2 && session.phase === "Hypnotized") {
      return `You are already under with ${name}. Your trust has nothing more to do this time.`;
    }
    if (current2 && trustGift?.memberId === memberId && trustGift.spentOn === session) {
      return `${name} already has your trust for this one.`;
    }
    trustGift = { memberId, name, until: Date.now() + TRUST_GIFT_MS, spentOn: null };
    log(`trust gift to ${name} [${memberId}], waiting ${TRUST_GIFT_MS / 6e4} min`);
    if (current2 && session.phase === "AttemptMade") {
      spendTrustGift();
      if (promptTimer) {
        clearTimeout(promptTimer);
        promptTimer = null;
      }
      session.choice = "agree";
      beginInductionWindow();
      return `You trust ${name}. You let yourself go along with it.`;
    }
    if (current2) {
      spendTrustGift();
      session.choice = "agree";
      return `You trust ${name}. You stop holding anything back.`;
    }
    return `You trust ${name}. If they reach for you in the next ${TRUST_GIFT_MS / 6e4} minutes, you will go along with it without being asked.`;
  }
  function noticeTrustLine(text2, whisperTo) {
    const t = text2.toLowerCase().replace(/[‘’]/g, "'");
    if (!TRUST_LINE.test(t)) return null;
    if (/\?\s*$/.test(t)) return null;
    const others2 = (typeof ChatRoomCharacter !== "undefined" ? ChatRoomCharacter : []).filter(
      (c) => c?.MemberNumber && c.MemberNumber !== Player?.MemberNumber
    );
    if (typeof whisperTo === "number" && whisperTo !== Player?.MemberNumber) {
      const c = others2.find((o) => o.MemberNumber === whisperTo);
      return giveTrust(whisperTo, nameOrNumber(c, whisperTo));
    }
    const esc = (n) => n.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const named = others2.filter(
      (c) => [c.Name, c.Nickname].filter(Boolean).some((n) => new RegExp(`(^|[^\\w])${esc(n)}($|[^\\w])`).test(t))
    );
    if (named.length === 1) return giveTrust(named[0].MemberNumber, displayNameOf(named[0]));
    if (!getFeatures().hypnoEnabled) return null;
    return named.length > 1 ? "That names more than one person here, so your trust went to no one. Say it with one name." : 'To give your trust to a hypnotist, say their name with it: "I trust you, Eri", or whisper it to them.';
  }
  function depthBases(hypnotistId, choice) {
    const trust = trustWith(hypnotistId);
    const relation = RELATION_DEPTH_FLOOR[relationshipWith(hypnotistId)] ?? 0;
    const earned = trust * DEPTH_TRUST_WEIGHT + relation * DEPTH_RELATION_WEIGHT + STANCE_DEPTH[choice];
    const full = earned + session.honouredSkill * DEPTH_SKILL_WEIGHT + chemicalLevel() * DEPTH_AROUSAL_WEIGHT;
    const floor = choice === "fight" ? 0 : Math.round(Math.max(relation, trust * TRUST_DEPTH_FLOOR_WEIGHT));
    return { full, earned, floor };
  }
  function depthSpread() {
    const d10 = () => 1 + Math.floor(Math.random() * 10);
    return d10() + d10() - 11;
  }
  function resolveDepths(hypnotistId, choice) {
    const b = depthBases(hypnotistId, choice);
    const spread = depthSpread();
    const at = (base) => Math.min(LANDED_DEPTH_MAX, Math.max(b.floor, Math.round(base + spread)));
    const full = at(b.full);
    return { full, earned: Math.max(0, Math.min(full, at(b.earned))) };
  }
  function currentSkillTerms(earnedOnly) {
    if (earnedOnly) return NO_SKILL;
    const v = session.honouredSkill;
    if (!v || v <= 0) return NO_SKILL;
    return { additive: v * SKILL_ADDITIVE_WEIGHT, fightFloor: RESISTANCE_FLOOR + v * SKILL_FIGHT_FLOOR_WEIGHT };
  }
  function honourSkill(rung, claimed, trust) {
    const v = Math.max(0, Math.min(100, claimed));
    const byTrust = v * Math.max(0, Math.min(100, trust)) / 100;
    switch (rung) {
      case "trusted":
        return byTrust;
      case "capped":
        return Math.min(v, STRANGER_CEILING);
      case "floored":
        return Math.max(byTrust, Math.min(v, STRANGER_CEILING));
      case "full":
        return v;
      default:
        return 0;
    }
  }
  function skillDescriptor(honoured) {
    if (honoured < 20) return null;
    if (honoured < 50) return "Something about the way they say your name makes you want to listen.";
    if (honoured < 80) return "Something in their voice puts you faintly off balance, and you are not sure why.";
    return "Something in how they speak to you makes you want to sit down before they ask.";
  }
  function chanceBeforeInvariant(hypnotistId, choice, earnedOnly, skill) {
    const trust = earnedOnly ? accessFor(hypnotistId, "session") : effectiveAccess(hypnotistId);
    const exp = experienceValue();
    const experienceEffect = choice === "agree" ? exp * EXPERIENCE_WEIGHT : choice === "fight" ? -exp * EXPERIENCE_WEIGHT : 0;
    const raw = trust + CHOICE_MODIFIER[choice] + experienceEffect + rpBonusFor(hypnotistId) + skill.additive;
    const floor = choice === "fight" ? Math.max(RESISTANCE_FLOOR, skill.fightFloor) : RESISTANCE_FLOOR;
    return Math.max(floor, Math.min(CHANCE_CEILING, raw));
  }
  function inductionChance(hypnotistId, choice, earnedOnly = false, skill) {
    const terms = skill ?? currentSkillTerms(earnedOnly);
    const chance = chanceBeforeInvariant(hypnotistId, choice, earnedOnly, terms);
    if (choice !== "fight") return chance;
    return Math.min(chance, chanceBeforeInvariant(hypnotistId, "ignore", earnedOnly, terms));
  }
  function rpBonusFor(hypnotistId) {
    if (hypnotistId !== session.hypnotistId) return 0;
    return Math.min(session.rpLines * RP_BONUS_PER_LINE, RP_BONUS_CAP);
  }
  function noteInductionLine(sender, content) {
    if (session.phase !== "InductionInProgress") return;
    if (!sender || sender !== session.hypnotistId) return;
    const text2 = (content ?? "").trim();
    if (text2.length < RP_MIN_LENGTH) return;
    const key = text2.toLowerCase();
    if (key === session.lastRpLine) return;
    session.lastRpLine = key;
    session.rpLines += 1;
    log(`induction RP line ${session.rpLines} \u2014 bonus now +${rpBonusFor(sender)}`);
  }
  function describeChances(memberId) {
    const trust = trustWith(memberId);
    const arousal = arousalLevel();
    const drug = countedDrugLevel();
    const chemical = chemicalLevel();
    const access = effectiveAccess(memberId);
    const exp = experienceValue();
    const perSession = (c) => 100 * (1 - Math.pow(1 - c / 100, maxAttempts()));
    const landsAt = (choice) => {
      const b = depthBases(memberId, choice);
      const at = (base, spread) => Math.min(LANDED_DEPTH_MAX, Math.max(b.floor, Math.round(base + spread)));
      const lo = at(b.full, -9), hi = at(b.full, 9);
      const elo = Math.min(lo, at(b.earned, -9)), ehi = Math.min(hi, at(b.earned, 9));
      if (hi <= 0) return "it would always slip away";
      return `lands ${Math.max(0, lo)}\u2013${hi} (earned ${Math.max(0, elo)}\u2013${ehi})${lo <= 0 ? ", or slips away" : ""}`;
    };
    return [
      `vs [${memberId}] \u2014 trust ${trust.toFixed(1)}, arousal ${arousal.toFixed(0)}, drugs ${drug.toFixed(0)} (chemical ${chemical.toFixed(0)}: ${chemical >= 0 ? "+" : ""}${(chemical * AROUSAL_ACCESS_WEIGHT).toFixed(1)}) \u2192 access ${access.toFixed(1)}, experience ${exp.toFixed(1)}`,
      `  ${describeRelationship(memberId)}`,
      ...session.phase === "Hypnotized" && session.hypnotistId === memberId ? (() => {
        const stance = session.choice ?? "ignore";
        const ceiling = TIER_ORDER.indexOf(getDeepestTier());
        const room = getDeepestTier() !== "never" && session.depth < ceilingDepth(ceiling);
        const [, lo, hi] = deepenStep(session.depth);
        const bonus = accessFor(memberId, "session") > DEEPEN_TRUST_SYNERGY_AT ? DEEPEN_TRUST_SYNERGY : 0;
        return [
          `  deepening now (you are ${stance === "fight" ? "fighting" : stance === "agree" ? "going along" : "neither helping nor resisting"}): ` + (room ? `${deepenChance(memberId).toFixed(0)}%, ${lo + bonus}\u2013${hi + bonus} deeper if it takes` : "you are as deep as you let yourself go"),
          ...stance === "fight" ? [
            `  fighting back up: ${surfaceChance(memberId).toFixed(0)}%, ${surfaceDrop(session.depth).join("\u2013")} up if you win` + (session.depth <= surfaceDrop(session.depth)[1] ? " (that could wake you)" : "")
          ] : []
        ];
      })() : [],
      ...describeStanceSettings(memberId),
      ...trustGiftFloor(memberId) > 0 ? [`  your trust, given: counts as at least ${TRUST_GIFT_FLOOR} for ${trustGift?.spentOn ? "this induction" : "their next induction"}`] : [],
      // Skill only shows when this client honoured some — zero outside an attempt, zero on
      // rung Ignore, zero for a stranger on rung Trusted. It is the HONOURED value, the same
      // one the descriptor reads, not the claim.
      ...session.honouredSkill > 0 ? [`  honoured skill +${(session.honouredSkill * SKILL_ADDITIVE_WEIGHT).toFixed(1)} (they read as ${session.honouredSkill.toFixed(0)}/100 to you)`] : session.phase === "Idle" ? getSkillHonour() === "ignore" ? ["  skill: ignored by your setting \u2014 it never counts against you"] : ["  skill: not counted until someone attempts (your client learns their claim from the attempt itself)"] : [],
      // Only worth a line when there is one, since it is zero outside an induction window —
      // but silence about a live bonus would make the percentages below look wrong.
      ...rpBonusFor(memberId) > 0 ? [`  roleplay bonus +${rpBonusFor(memberId)} (${session.rpLines} line(s) this window)`] : [],
      ...["agree", "ignore", "fight"].map((choice) => {
        const c = inductionChance(memberId, choice);
        return `  ${choice.padEnd(6)} ${c.toFixed(1)}% per attempt, ${perSession(c).toFixed(0)}% across ${maxAttempts()}; ${landsAt(choice)}`;
      })
    ];
  }
  function runInductionRoll() {
    windowTimer = null;
    if (session.phase !== "InductionInProgress" || session.hypnotistId == null) return;
    if (!hypnotistPresentForInduction()) {
      lapseInduction("left before it could land");
      return;
    }
    if (session.toy) {
      toyLand();
      return;
    }
    const choice = session.choice ?? "ignore";
    const chance = inductionChance(session.hypnotistId, choice);
    const roll = Math.random() * 100;
    session.attempts += 1;
    noteInductionAttempt();
    const detail = `chance=${chance.toFixed(1)} roll=${roll.toFixed(1)} choice=${choice} trust=${trustWith(session.hypnotistId).toFixed(1)} exp=${experienceValue().toFixed(1)}`;
    const depths = roll < chance ? resolveDepths(session.hypnotistId, choice) : null;
    const slipped = depths !== null && depths.full <= 0;
    if (slipped) notify("For a moment it nearly takes you, and then it slips away.");
    if (depths && !slipped) {
      enterTrance(depths.full, depths.earned);
      noteInductionSuccess(session.hypnotistId, trustNameFor(session.hypnotistId));
      notify(`You slip under. (${tierLabel(tierOf(session.depth)).toLowerCase()})`);
      announceTranceEnter();
      log(`induction SUCCEEDED: ${detail} depth=${session.depth}/${session.depthEarned}`);
    } else if (session.attempts >= maxAttempts()) {
      session.phase = "CooldownRequired";
      session.cooldownUntil = Date.now() + COOLDOWN_MS;
      session.progress = chance;
      scheduleCooldownEnd();
      notify(inductionSpentLine());
      announceInductionMiss();
      log(`induction FAILED (final): ${detail}${slipped ? " (landed, slipped away)" : ""}`);
    } else {
      session.phase = "AttemptFailed";
      session.progress = chance;
      if (!slipped) notify(inductionMissLine());
      announceInductionMiss();
      log(`induction failed: ${detail} attempt=${session.attempts}${slipped ? " (landed, slipped away)" : ""}`);
    }
    pushUpdate();
  }
  function enterTrance(full, earned) {
    session.phase = "Hypnotized";
    session.depth = full;
    session.depthEarned = Math.min(full, earned);
    setCurrentDepths(session.depth, session.depthEarned);
    session.hypnotizedAt = Date.now();
    armSessionTimer(sessionTimeoutMs());
    applyTranceState();
    startPresenceWatch();
  }
  function toyModeFor(memberId) {
    const level2 = accessLevelOf(memberId);
    if (level2 === "toy") return true;
    if (level2 === "blocked") return false;
    if (!getToyMode()) return false;
    const scope = getToyScope();
    const relation = relationshipWith(memberId);
    if (relation === "owner") return true;
    if (relation === "lover" && scope !== "owner") return true;
    return allowedByLadder(memberId, scope);
  }
  function answerWithoutAsking(memberId) {
    const toy = toyModeFor(memberId);
    const stance = getDefaultStance();
    if (!toy && stance === "prompt") return { kind: "ask" };
    if (isAway()) {
      const rule = getAwayStance();
      if (rule === "refuse") return { kind: "away" };
      if (rule === "ignore") return { kind: "stance", stance: "ignore", wasAway: true };
    }
    if (toy) return { kind: "toy" };
    return { kind: "stance", stance, wasAway: false };
  }
  function toyInduction(who) {
    session.choice = "agree";
    session.toy = true;
    notify(`${who} reaches for you, and you let it take you: toy mode. You go under in ${getInductionSeconds()} seconds. /echs safeword stops it.`);
    beginInductionWindow();
    log(`toy mode: ${who} [${session.hypnotistId}] started, landing in ${getInductionSeconds()}s`);
  }
  function toyLand() {
    const who = hypnotistLabel();
    const key = getDeepestTier();
    let full, earned;
    if (key === "never") {
      const d = resolveDepths(session.hypnotistId, "agree");
      full = Math.max(1, d.full);
      earned = Math.max(0, d.earned);
    } else {
      full = earned = Math.min(LANDED_DEPTH_MAX, ceilingDepth(TIER_ORDER.indexOf(key)));
    }
    enterTrance(full, earned);
    notify(`You are theirs. (${tierLabel(tierOf(session.depth)).toLowerCase()}, toy mode)`);
    announceTranceEnter();
    pushUpdate();
    persistState();
    log(`toy mode: ${who} [${session.hypnotistId}] put us under at ${session.depth}/${session.depthEarned}`);
  }
  function describeStanceSettings(memberId) {
    const label = (list, key) => list.find((r) => r.key === key)?.label ?? key;
    const lines = [];
    if (getToyMode()) {
      lines.push(
        `  toy mode: on for ${label(TOY_SCOPES, getToyScope()).toLowerCase()} \u2014 ` + (toyModeFor(memberId) ? `they would put you under, no roll, after your ${getInductionSeconds()}s induction` : "not for them")
      );
    }
    if (getDefaultStance() !== "prompt") lines.push(`  your auto-answer: ${label(DEFAULT_STANCES, getDefaultStance())}`);
    if (getToyMode() || getDefaultStance() !== "prompt") {
      lines.push(`  when you are away: ${label(AWAY_STANCES, getAwayStance())} (${isAway() ? "you count as away now" : `idle ${idleMinutes()} min of 10`})`);
    }
    return lines;
  }
  function scheduleCooldownEnd() {
    if (cooldownTimer) clearTimeout(cooldownTimer);
    cooldownTimer = setTimeout(
      () => {
        cooldownTimer = null;
        if (session.phase !== "CooldownRequired") return;
        const hypnotist = session.hypnotistId;
        session = freshSession();
        if (hypnotist != null) {
          session.hypnotistId = hypnotist;
          pushUpdate();
          session.hypnotistId = null;
        }
        log("cooldown expired \u2014 subject reachable again");
      },
      Math.max(0, session.cooldownUntil - Date.now())
    );
  }
  function forceTrance(hypnotistId, full, earned) {
    if (!isTestingMode()) return "not available outside the testing room";
    if (!getFeatures().hypnoEnabled) return "hypnoEnabled is off \u2014 turn hypnosis on first";
    clearTimers();
    session.phase = "Hypnotized";
    session.hypnotistId = hypnotistId;
    session.depth = Math.max(0, Math.min(100, full));
    session.depthEarned = Math.max(0, Math.min(session.depth, earned));
    setCurrentDepths(session.depth, session.depthEarned);
    session.hypnotizedAt = Date.now();
    armSessionTimer(sessionTimeoutMs());
    applyTranceState();
    startPresenceWatch();
    pushUpdate();
    persistState();
    log(`TESTING: forced trance with ${hypnotistId}, depth ${session.depth}/${session.depthEarned}`);
    return null;
  }
  function dropIntoTrance(hypnotistId, full, earned) {
    if (!getFeatures().hypnoEnabled) return "they aren't open to hypnosis";
    if (hypnotistId === Player?.MemberNumber) return "a drop needs someone else to go under for";
    if (memberInRoom(hypnotistId) === false) return "you aren't in the room with them";
    if (session.cooldownUntil > Date.now() && session.hypnotistId === hypnotistId) return "not yet \u2014 try again later";
    if (session.phase === "Hypnotized") {
      return session.hypnotistId === hypnotistId ? "they are already under" : "they are already in a trance";
    }
    if (session.phase !== "Idle" && session.hypnotistId !== hypnotistId) {
      return "someone else is already working on them";
    }
    clearTimers();
    session = freshSession();
    session.hypnotistId = hypnotistId;
    session.phase = "Hypnotized";
    session.depth = Math.max(0, Math.min(100, Math.round(full)));
    session.depthEarned = Math.max(0, Math.min(session.depth, Math.round(earned)));
    setCurrentDepths(session.depth, session.depthEarned);
    session.hypnotizedAt = Date.now();
    armSessionTimer(sessionTimeoutMs());
    applyTranceState();
    startPresenceWatch();
    notify(`You drop straight under. (${tierLabel(tierOf(session.depth)).toLowerCase()})`);
    announceTranceEnter();
    pushUpdate();
    persistState();
    log(`dropped into trance by ${hypnotistId}'s trigger, depth ${session.depth}/${session.depthEarned}`);
    return null;
  }
  function registerStruggleReporter(fn) {
    struggleReporter = fn;
  }
  function noteSuggestionLanded(sender) {
    if (session.phase === "Hypnotized" && session.hypnotistId === sender) session.landedSinceDeepen = true;
  }
  function deepenChance(hypnotistId) {
    if (trustGiftFloor(hypnotistId) > 0 && trustGift?.spentOn === session) return 100;
    const minutes = session.hypnotizedAt ? (Date.now() - session.hypnotizedAt) / 6e4 : 0;
    const stance = session.choice ?? "ignore";
    const raw = DEEPEN_BASE + accessFor(hypnotistId, "session") * DEEPEN_TRUST_WEIGHT + session.honouredSkill * DEEPEN_SKILL_WEIGHT + chemicalLevel() * DEEPEN_AROUSAL_WEIGHT + STANCE_DEEPEN[stance] + Math.min(DEEPEN_TIME_MAX, Math.floor(minutes) * DEEPEN_TIME_PER_MINUTE) + (stance === "agree" ? experienceValue() * DEEPEN_EXPERIENCE_WEIGHT : 0) - session.depth * DEEPEN_DEPTH_WEIGHT;
    return Math.max(DEEPEN_MIN, Math.min(DEEPEN_MAX, raw));
  }
  function deepenStep(depth) {
    return DEEPEN_STEPS.find(([below]) => depth < below) ?? DEEPEN_STEPS[DEEPEN_STEPS.length - 1];
  }
  function between(lo, hi) {
    return lo + Math.floor(Math.random() * (hi - lo + 1));
  }
  function surfaceChance(hypnotistId) {
    const raw = SURFACE_BASE[tierOf(session.depth)] + experienceValue() * SURFACE_EXPERIENCE_WEIGHT - session.honouredSkill * SURFACE_SKILL_WEIGHT - accessFor(hypnotistId, "session") * SURFACE_TRUST_WEIGHT - chemicalLevel() * SURFACE_AROUSAL_WEIGHT;
    return Math.max(SURFACE_MIN, Math.min(SURFACE_MAX, raw));
  }
  function surfaceDrop(depth) {
    const [, lo, hi] = SURFACE_DROPS.find(([below]) => depth < below) ?? SURFACE_DROPS[SURFACE_DROPS.length - 1];
    return [lo, hi];
  }
  function ceilingDepth(ceiling) {
    const next = TIER_ORDER[ceiling + 1];
    return next ? tierMinimum(next) - 1 : 100;
  }
  function moveTo(depth) {
    session.depth = Math.max(0, Math.min(100, Math.round(depth)));
    session.depthEarned = Math.min(session.depthEarned, session.depth);
    setCurrentDepths(session.depth, session.depthEarned);
    pushUpdate();
    persistState();
  }
  function struggle(hypnotistId) {
    const wait = session.lastStruggleAt + STRUGGLE_COOLDOWN_MS - Date.now();
    if (session.lastStruggleAt && wait > 0) return { kind: "resting", seconds: Math.ceil(wait / 1e3) };
    session.lastStruggleAt = Date.now();
    const chance = surfaceChance(hypnotistId);
    const roll = Math.random() * 100;
    log(`fighting: surface chance ${chance.toFixed(1)}, roll ${roll.toFixed(1)}`);
    if (roll >= chance) return { kind: "held" };
    const before = tierOf(session.depth);
    const [lo, hi] = surfaceDrop(session.depth);
    const to = session.depth - between(lo, hi);
    if (to <= 0) {
      endSession("you fought your way up and out");
      return { kind: "woke" };
    }
    moveTo(to);
    return { kind: "surfaced", band: depthBand(session.depth), crossed: tierOf(session.depth) !== before };
  }
  function setTranceStance(choice) {
    session.choice = choice;
    notify(
      choice === "fight" ? "You start fighting it. Somewhere under the calm, you push back." : choice === "agree" ? "You stop resisting and let it take you." : "You stop pushing either way."
    );
    persistState();
    if (choice !== "fight" || session.hypnotistId == null) return;
    const hypnotist = session.hypnotistId;
    const outcome = struggle(hypnotist);
    if (outcome.kind === "resting") notify(`You are still gathering yourself from the last push. Try again in ${outcome.seconds}s.`);
    else if (outcome.kind === "held") notify("You push against it, and it holds you where you are.");
    else struggleReporter?.(hypnotist, outcome);
  }
  function tryDeepen(sender) {
    const ceilingKey = getDeepestTier();
    if (ceilingKey === "never") return { kind: "never" };
    const cap = ceilingDepth(TIER_ORDER.indexOf(ceilingKey));
    if (session.depth >= cap) return { kind: "ceiling" };
    const wait = session.lastDeepenAt + DEEPEN_COOLDOWN_MS - Date.now();
    if (session.lastDeepenAt && wait > 0) return { kind: "cooldown", seconds: Math.ceil(wait / 1e3) };
    if (!session.landedSinceDeepen) return { kind: "needs-command" };
    const chance = deepenChance(sender);
    const roll = Math.random() * 100;
    session.lastDeepenAt = Date.now();
    session.landedSinceDeepen = false;
    log(`deepen from ${session.depth}: chance ${chance.toFixed(1)}, roll ${roll.toFixed(1)}`);
    if (roll < chance) {
      const [, lo, hi] = deepenStep(session.depth);
      const bonus = accessFor(sender, "session") > DEEPEN_TRUST_SYNERGY_AT ? DEEPEN_TRUST_SYNERGY : 0;
      moveTo(Math.min(cap, session.depth + between(lo, hi) + bonus));
      noteDeepenSuccess();
      return { kind: "deeper", band: depthBand(session.depth) };
    }
    if (session.choice !== "fight") return { kind: "failed" };
    const fought = struggle(sender);
    return fought.kind === "held" || fought.kind === "resting" ? { kind: "failed" } : fought;
  }
  function findCharacterName(memberId) {
    const c = (typeof ChatRoomCharacter !== "undefined" ? ChatRoomCharacter : []).find(
      (x) => x?.MemberNumber === memberId
    );
    return nameOrNumber(c, memberId);
  }
  function applyTranceState() {
    const f = getFeatures();
    if (!f.hypnoEnabled) return;
    if (f.tranceCannotMove && applyEffect("Freeze")) setHoldFully(f.tranceNoOneMoves);
    if (f.tranceCannotSpeak) setSpeechBlocked(true);
    if (f.tranceScreenFade) setScreenFade(TRANCE_FADE_OPACITY);
    if (f.tranceClothingFreeze) freezeAppearance();
    applyTranceEyes();
    log(
      `trance state applied: move=${f.tranceCannotMove}${f.tranceCannotMove && f.tranceNoOneMoves ? " (no one moves her)" : ""} speak=${f.tranceCannotSpeak} fade=${f.tranceScreenFade} clothesFrozen=${f.tranceClothingFreeze}`
    );
  }
  function enterWalkingTrance() {
    if (session.phase !== "Hypnotized") return false;
    if (isWalkingTrance()) return true;
    removeEffect("Freeze");
    if (getFeatures().tranceScreenFade) setScreenFade(WALKING_FADE_OPACITY);
    setWalkingTrance(true);
    notify("You are on your feet, moving \u2014 and still his. Nothing about that feels strange to you.");
    log("walking trance entered");
    return true;
  }
  function leaveWalkingTrance() {
    if (!isWalkingTrance()) return false;
    const f = getFeatures();
    if (f.tranceCannotMove && applyEffect("Freeze")) setHoldFully(f.tranceNoOneMoves);
    if (f.tranceScreenFade) setScreenFade(TRANCE_FADE_OPACITY);
    setWalkingTrance(false);
    notify("You go still, and the world recedes again.");
    log("walking trance left \u2014 full trance restored");
    return true;
  }
  function hypnotistLabel() {
    const id = session.hypnotistId;
    if (id == null) return "They";
    const resolved = findCharacterName(id);
    return resolved.startsWith("#") ? session.promptName || "They" : resolved;
  }
  function lapseInduction(reason) {
    const wasRunning = session.phase === "InductionInProgress";
    const name = hypnotistLabel();
    if (promptTimer) {
      clearTimeout(promptTimer);
      promptTimer = null;
    }
    if (windowTimer) {
      clearTimeout(windowTimer);
      windowTimer = null;
    }
    stopPresenceWatch();
    session.choice = null;
    session.rpLines = 0;
    session.lastRpLine = "";
    session.promptExpiresAt = 0;
    if (session.attempts > 0) {
      session.phase = "AttemptFailed";
      notify(`${name} ${reason}. The attempt ends \u2014 you are no further under, and it still counts as ${session.attempts} of ${maxAttempts()}.`);
      pushUpdate();
    } else {
      session.phase = "Idle";
      notify(`${name} ${reason}. Nothing came of it, and nothing was used up.`);
      pushUpdate();
      session.hypnotistId = null;
      session.promptName = "";
    }
    if (wasRunning) announceInductionMiss();
    log(`induction lapsed: ${reason} (attempts=${session.attempts})`);
  }
  function checkHypnotistPresence() {
    if (session.hypnotistId == null) {
      stopPresenceWatch();
      return;
    }
    const phase = session.phase;
    if (phase !== "AttemptMade" && phase !== "InductionInProgress" && phase !== "Hypnotized") {
      stopPresenceWatch();
      return;
    }
    const here = memberInRoom(session.hypnotistId);
    if (here === null) return;
    if (here) {
      if (hypnotistGoneSince) {
        hypnotistGoneSince = 0;
        notify(`${hypnotistLabel()} is back.`);
      }
      return;
    }
    if (!hypnotistGoneSince) {
      hypnotistGoneSince = Date.now();
      const minutes = Math.round((phase === "Hypnotized" ? TRANCE_ABSENCE_GRACE_MS : INDUCTION_ABSENCE_GRACE_MS) / 6e4);
      notify(
        phase === "Hypnotized" ? `${hypnotistLabel()} is not in the room. If they are not back within ${minutes || 1} minute${minutes === 1 ? "" : "s"}, this ends on its own.` : `${hypnotistLabel()} is not in the room.`
      );
      return;
    }
    const grace = phase === "Hypnotized" ? TRANCE_ABSENCE_GRACE_MS : INDUCTION_ABSENCE_GRACE_MS;
    if (Date.now() - hypnotistGoneSince < grace) return;
    if (phase === "Hypnotized") {
      endSession("they left and did not come back");
    } else {
      lapseInduction("left, and did not come back");
    }
  }
  function startPresenceWatch() {
    hypnotistGoneSince = 0;
    if (presenceTimer) return;
    presenceTimer = setInterval(checkHypnotistPresence, PRESENCE_POLL_MS);
  }
  function beginInductionWindow() {
    if (!hypnotistPresentForInduction()) {
      lapseInduction("is no longer in the room");
      return;
    }
    session.phase = "InductionInProgress";
    announceInductionBegin();
    session.rpLines = 0;
    session.lastRpLine = "";
    if (windowTimer) clearTimeout(windowTimer);
    const windowMs = inductionWindowMs();
    session.windowEndsAt = Date.now() + windowMs;
    windowTimer = setTimeout(runInductionRoll, windowMs);
    startPresenceWatch();
    pushUpdate();
  }
  function showPrompt(hypnotistName2) {
    if (promptTimer) clearTimeout(promptTimer);
    session.promptName = hypnotistName2;
    session.promptExpiresAt = Date.now() + PROMPT_TIMEOUT_MS;
    promptTimer = setTimeout(() => {
      promptTimer = null;
      if (session.phase !== "AttemptMade") return;
      session.choice = "ignore";
      notify("You didn't respond \u2014 the induction proceeds without your intent either way.");
      beginInductionWindow();
    }, PROMPT_TIMEOUT_MS);
    startPresenceWatch();
    const descriptor = skillDescriptor(session.honouredSkill);
    notify(
      `${hypnotistName2} is attempting to hypnotize you. Choose on the box in the room, or with /echs agree, /echs ignore, /echs fight \u2014 they will not be told which you chose. (${Math.round(PROMPT_TIMEOUT_MS / 1e3)} seconds to answer.)` + (descriptor ? ` ${descriptor}` : "")
    );
  }
  function getPendingPrompt() {
    if (session.phase !== "AttemptMade") return null;
    return {
      hypnotistName: session.promptName || "Someone",
      remainingMs: Math.max(0, session.promptExpiresAt - Date.now()),
      descriptor: skillDescriptor(session.honouredSkill)
    };
  }
  function answerPrompt(raw) {
    const choice = (raw ?? "").trim().toLowerCase();
    if (!["agree", "ignore", "fight"].includes(choice)) {
      notify("usage: /echs agree | ignore | fight");
      return;
    }
    if (session.phase === "Hypnotized") {
      setTranceStance(choice);
      return;
    }
    if (session.phase === "InductionInProgress" || session.phase === "AttemptFailed") {
      if (session.toy) {
        notify("Toy mode: it takes you whatever you do now. /echs safeword stops it.");
        return;
      }
      session.choice = choice;
      const next = session.phase === "AttemptFailed" ? " If they try again, that is how you meet it." : "";
      notify((choice === "agree" ? "You let yourself go along with it after all." : choice === "fight" ? "You brace against it after all." : "You stop pushing either way.") + next);
      return;
    }
    if (session.phase !== "AttemptMade") {
      notify("Nobody is attempting to hypnotize you right now.");
      return;
    }
    if (promptTimer) {
      clearTimeout(promptTimer);
      promptTimer = null;
    }
    session.choice = choice;
    notify(
      choice === "agree" ? "You let yourself go along with it." : choice === "fight" ? "You brace against it." : "You neither help nor resist."
    );
    beginInductionWindow();
  }
  function selfWake() {
    if (session.phase !== "Hypnotized") {
      notify("You aren't in a trance.");
      return;
    }
    if (session.depth > SELF_WAKE_MAX_DEPTH) {
      notify("You're too far under to surface on your own. (/echs safeword always works.)");
      return;
    }
    endSession("you woke yourself");
  }
  function safeword() {
    totalStop(
      // Deliberately unambiguous on the hypnotist's screen. A safeword is an OOC stop
      // signal, not an in-fiction escape — the other player needs to read it as "back
      // off now", not wonder whether their subject cleverly broke the trance.
      "They used their safeword. Stop.",
      "Safeword. Trance cleared, all effects released, everything back under your control."
    );
  }
  function hardFloorStop() {
    totalStop(
      "They turned hypnosis off. Everything has been released.",
      "Hypnosis disabled. Trance cleared and every effect released."
    );
  }
  function stopForReset() {
    const ended = session.phase === "Hypnotized" ? "trance" : session.phase === "Idle" ? null : "induction";
    totalStop("They reset the add-on. Everything has been released.", "");
    return ended;
  }
  function totalStop(hypnotistMessage, localMessage) {
    clearTimers();
    trustGift = null;
    clearCurrentDepths();
    stopWaiting();
    stopPersistHeartbeat();
    clearSaved();
    const hypnotist = session.hypnotistId;
    removeEffect("Freeze");
    removeEffect("BlockWardrobe");
    clearFollow();
    clearSuggestedPose();
    clearTranceStates();
    clearFace();
    restoreTranceEyes();
    clearAllSuppression();
    clearSelfTouchBlocks();
    clearActiveSuggestions();
    clearOrgasmDenial();
    clearIllusion();
    releaseCarried("total stop");
    clearAllTimers();
    runTeardown();
    runTotalStop();
    session = freshSession();
    if (hypnotist != null) {
      session.hypnotistId = hypnotist;
      pushUpdate(hypnotistMessage);
      session.hypnotistId = null;
    }
    if (localMessage) notify(localMessage);
  }
  function describeSession() {
    const f = getFeatures();
    const granted = Object.keys(f).filter((k) => f[k]).join(", ") || "none";
    const perms = `permissions: ${granted}`;
    const lasting = `${describeIllusion()} | ${describeCarry()}`;
    if (session.phase === "Idle") return `session: Idle | ${lasting} | ${perms}`;
    const bits = [`session: ${session.phase}`];
    if (session.hypnotistId != null) bits.push(`hypnotist=${session.hypnotistId}`);
    if (session.choice) bits.push(`choice=${session.choice}`);
    if (session.attempts) bits.push(`attempts=${session.attempts}/${maxAttempts()}`);
    if (session.phase === "Hypnotized" && !extremeLocked()) bits.push(`depth=${session.depth} (${depthBand(session.depth)})`);
    if (session.phase === "AttemptFailed" && !extremeLocked()) bits.push(`progress=${session.progress.toFixed(1)}`);
    if (session.cooldownUntil > Date.now())
      bits.push(`cooldown=${Math.ceil((session.cooldownUntil - Date.now()) / 1e3)}s`);
    return `${bits.join(" ")} | ${lasting} | ${perms}`;
  }
  function endSessionWith(member) {
    if (session.hypnotistId !== member || session.phase === "Idle") return false;
    endSession("you blocked them");
    return true;
  }
  function wakeByHypnotist(sender) {
    if (session.hypnotistId !== sender || session.phase === "Idle") return false;
    endSession("they woke you");
    return true;
  }
  function currentTier() {
    return tierOf(session.phase === "Hypnotized" ? session.depth : 0);
  }
  function currentHypnotistId() {
    return session.phase === "Idle" ? null : session.hypnotistId;
  }
  function inductionStanding() {
    const p = session.phase;
    if (p !== "AttemptMade" && p !== "InductionInProgress" && p !== "AttemptFailed") return null;
    return { phase: p, choice: session.choice, attempts: session.attempts, maxAttempts: maxAttempts(), toy: !!session.toy };
  }
  function isHypnotized() {
    return session.phase === "Hypnotized";
  }
  function isSessionLive() {
    return session.phase !== "Idle" && session.phase !== "CooldownRequired";
  }
  function hasLiveSessionWith(memberNumber) {
    return session.hypnotistId === memberNumber && session.phase !== "Idle";
  }
  function isSessionActiveWith(memberNumber) {
    return session.phase === "Hypnotized" && session.hypnotistId === memberNumber;
  }
  function readGates(raw) {
    const list = (v) => Array.isArray(v) && v.length <= 64 && v.every((x) => typeof x === "string" && x.length <= 40) ? v : null;
    if (!raw || typeof raw !== "object") return null;
    const ok = list(raw.ok);
    const deeper = list(raw.deeper);
    return ok && deeper ? { ok, deeper } : null;
  }
  function getSessionView(memberNumber) {
    return views.get(memberNumber);
  }
  function countdownRemaining(view, field) {
    return Math.max(0, view[field] - (Date.now() - view.receivedAt));
  }
  function reportMissToHypnotist(sender, message, prev) {
    if (message.refusedReason) return;
    const phase = message.phase;
    if (phase !== "AttemptFailed" && phase !== "CooldownRequired") return;
    if (prev?.phase === phase) return;
    const attempts = Number(message.attempts ?? 0);
    if (phase === "CooldownRequired" && attempts <= 0) return;
    const name = findCharacterName(sender);
    const max = Number(message.maxAttempts ?? DEFAULT_MAX_ATTEMPTS);
    const flavour = hypnotistMissFlavor(name);
    if (phase === "CooldownRequired") {
      tellPlayer(`${flavour} That was attempt ${attempts} of ${max} \u2014 they are out of reach for a while now.`);
    } else {
      tellPlayer(`${flavour} Attempt ${attempts} of ${max}. You can try again.`);
    }
  }
  function reportRefusalToHypnotist(sender, message) {
    const reason = typeof message.refusedReason === "string" ? message.refusedReason.trim() : "";
    if (!reason) return;
    const minutes = Math.ceil(Number(message.cooldownRemaining ?? 0) / 6e4);
    const wait = /^Not yet/.test(reason) && minutes > 0 ? ` (about ${minutes} more minute${minutes === 1 ? "" : "s"})` : "";
    const said = reason.charAt(0).toLowerCase() + reason.slice(1);
    tellPlayer(`${findCharacterName(sender)} can't be hypnotized right now: ${said}${wait}`);
  }
  function reportExpiryToHypnotist(sender, message) {
    if (message.refusedReason) return;
    if (message.ended !== "timeout" || message.phase !== "Idle") return;
    const name = findCharacterName(sender);
    tellPlayer(`${hypnotistExpiryFlavor(name)} The trance reached its time limit and has ended.`);
  }
  function requestAttempt(memberNumber) {
    sendHiddenMessage(
      { type: "session-attempt", hypnotistName: displayNameOf(Player) || "Someone", skill: skillValue() },
      memberNumber
    );
    log(`sent session-attempt to ${memberNumber} (skill ${skillValue().toFixed(1)})`);
  }
  function requestContinue(memberNumber) {
    sendHiddenMessage({ type: "session-continue" }, memberNumber);
    log(`sent session-continue to ${memberNumber}`);
  }
  function requestInduction(memberNumber) {
    if (views.get(memberNumber)?.phase === "AttemptFailed") requestContinue(memberNumber);
    else requestAttempt(memberNumber);
  }
  function dropOwnInductions(byName) {
    for (const [member, view] of views) {
      if (view.phase !== "AttemptMade" && view.phase !== "InductionInProgress") continue;
      sendHiddenMessage({ type: "session-wake", inductionOnly: true }, member);
      notify(`${byName} is reaching for you, so your induction on ${findCharacterName(member)} ends.`);
      log(`dropped our induction on ${member}: being hypnotized by ${byName}`);
    }
  }
  function requestWake(memberNumber) {
    sendHiddenMessage({ type: "session-wake" }, memberNumber);
    log(`sent session-wake to ${memberNumber}`);
  }
  function querySession(memberNumber) {
    views.delete(memberNumber);
    sendHiddenMessage({ type: "session-query" }, memberNumber);
  }
  function restoreSavedSession(saved) {
    session.phase = "Hypnotized";
    session.hypnotistId = saved.hypnotistId;
    session.depth = Number(saved.depth) || 0;
    session.depthEarned = Number(saved.depthEarned) || 0;
    session.choice = saved.choice === "agree" || saved.choice === "ignore" || saved.choice === "fight" ? saved.choice : null;
    setCurrentDepths(session.depth, session.depthEarned);
    session.hypnotizedAt = Date.now();
    const remaining = (saved.sessionEndsAt || 0) - Date.now();
    if (sessionTimer) clearTimeout(sessionTimer);
    if (remaining > 0) {
      armSessionTimer(remaining);
    } else {
      expireSession("away");
      return false;
    }
    startPresenceWatch();
    pushUpdate();
    log(`recovery: session restored, depth ${session.depth}, ${Math.round(remaining / 6e4)} min left`);
    return true;
  }
  function installSession() {
    registerRecoveryHandlers({
      restoreSession: restoreSavedSession,
      restoreCarried: (saved) => {
        restoreActiveSuggestions(saved.applied ?? []);
        if (saved.carried?.length) {
          restoreCarried(saved.carried, saved.carriedUntil, saved.carrierId, saved.carrierName);
        }
      },
      // One reading of the roster for both sides of the same question. recovery.ts wants a
      // plain boolean and treats "cannot tell" as "not here" — which is right for a resume
      // decision, where the default is to keep waiting rather than to restore a trance.
      inRoom: (memberId) => memberInRoom(memberId) === true
    });
    startRecovery();
    registerHiddenHandler("session-query", (sender) => {
      try {
        if (session.hypnotistId === sender) pushUpdate();
        else refuse(sender, "");
      } catch (e) {
        log(`session-query from ${sender}: the full report failed (${String(e)}), sending the phase alone`);
        refuse(sender, "");
      }
    });
    registerHiddenHandler("session-attempt", (sender, message) => {
      if (!getFeatures().hypnoEnabled) {
        refuse(sender, "They aren't open to hypnosis.");
        return;
      }
      if (accessLevelOf(sender) === "blocked") {
        refuse(sender, "They aren't open to hypnosis.");
        notify(`${String(message.hypnotistName ?? `#${sender}`)} tried to hypnotize you. You have them blocked, so nothing happened.`);
        log(`refused session-attempt from ${sender}: blocked`);
        return;
      }
      if (memberInRoom(sender) === false) {
        refuse(sender, "You aren't in the room with them.");
        log(`refused session-attempt from ${sender} \u2014 not on our roster`);
        return;
      }
      const who = String(message.hypnotistName ?? `#${sender}`);
      const answer = answerWithoutAsking(sender);
      if (answer.kind === "away") {
        refuse(sender, "They're away from the keyboard.");
        notify(`${who} tried to hypnotize you while you were away. Your setting turned them away.`);
        log(`refused session-attempt from ${sender} \u2014 away for ${idleMinutes()} min`);
        return;
      }
      if (answer.kind !== "toy" && session.cooldownUntil > Date.now() && session.hypnotistId === sender) {
        refuse(sender, "Not yet \u2014 try again later.");
        return;
      }
      if (session.phase === "Hypnotized") {
        refuse(sender, session.hypnotistId === sender ? "Already under." : "They're already in a trance.");
        return;
      }
      if (session.phase !== "Idle" && session.hypnotistId !== sender) {
        refuse(sender, "Someone else is already working on them.");
        return;
      }
      clearTimers();
      session = freshSession();
      session.hypnotistId = sender;
      session.phase = "AttemptMade";
      session.honouredSkill = honourSkill(getSkillHonour(), Number(message.skill ?? 0), trustWith(sender));
      session.promptName = who;
      dropOwnInductions(who);
      if (answer.kind === "toy") {
        toyInduction(who);
        return;
      }
      pushUpdate();
      if (trustGiftWaiting(sender)) {
        spendTrustGift();
        session.choice = "agree";
        notify(`${who} reaches for you, and you let them. You told them you trust them.`);
        beginInductionWindow();
        return;
      }
      if (answer.kind === "stance") {
        session.choice = answer.stance;
        notify(
          `${who} reaches for you, and you ${answer.stance === "agree" ? "go along with it" : answer.stance === "fight" ? "brace against it" : "neither help nor resist"}, as you set yourself to${answer.wasAway ? " while you are away" : ""}. (/echs agree, ignore or fight changes it for this one.)`
        );
        beginInductionWindow();
        return;
      }
      showPrompt(who);
    });
    registerHiddenHandler("test-note", (_sender, message) => {
      if (!isTestingMode()) return;
      const text2 = typeof message.text === "string" ? message.text : "";
      if (text2) tellPlayer(text2);
    });
    registerHiddenHandler("test-trance", (sender, message) => {
      const full = Number(message.depth ?? 80);
      const earned = Number(message.earned ?? full);
      const refused = forceTrance(sender, full, earned);
      if (refused) {
        refuse(sender, refused);
        return;
      }
      notify(`TESTING: forced under by ${findCharacterName(sender)} at depth ${full}/${earned}.`);
    });
    registerHiddenHandler("session-continue", (sender) => {
      if (session.hypnotistId !== sender) return;
      if (memberInRoom(sender) === false) {
        refuse(sender, "You aren't in the room with them.");
        return;
      }
      if (session.phase !== "AttemptFailed") {
        refuse(
          sender,
          session.phase === "InductionInProgress" ? "The attempt is still running \u2014 wait for it to land or miss." : session.phase === "Hypnotized" ? "They are already under." : "There is no failed attempt to retry."
        );
        return;
      }
      notify("They try again.");
      beginInductionWindow();
    });
    registerHiddenHandler("session-wake", (sender, message) => {
      if (session.hypnotistId !== sender) return;
      if (session.phase === "Idle") return;
      if (message?.inductionOnly) {
        if (session.phase === "AttemptMade" || session.phase === "InductionInProgress") lapseInduction("is being hypnotized themselves, and lets go of you");
        return;
      }
      endSession("they woke you");
    });
    registerHiddenHandler("session-update", (sender, message) => {
      const prev = views.get(sender);
      const newAttempts = Number(message.attempts ?? 0);
      const gained = newAttempts - (prev?.attempts ?? 0);
      if (gained > 0) addSkill(SKILL_ATTEMPT_CREDIT * gained);
      if (message.phase === "Hypnotized" && prev?.phase !== "Hypnotized") addSkill(SKILL_SUCCESS_CREDIT);
      reportMissToHypnotist(sender, message, prev);
      reportExpiryToHypnotist(sender, message);
      reportRefusalToHypnotist(sender, message);
      views.set(sender, {
        phase: message.phase ?? "Idle",
        attempts: Number(message.attempts ?? 0),
        // The SUBJECT's limit, which they sent us — never our own setting. A hypnotist
        // whose own limit is 3 must not be shown 3 for a subject who allows 2, so the
        // fallback for a message that carries no limit is the decided default rather
        // than getMaxAttempts(). Only a pre-0.65.0 client sends one without it.
        maxAttempts: Number(message.maxAttempts ?? DEFAULT_MAX_ATTEMPTS),
        progressBand: message.progressBand ?? null,
        depthBand: message.depthBand ?? null,
        cooldownRemaining: Number(message.cooldownRemaining ?? 0),
        windowRemaining: Number(message.windowRemaining ?? 0),
        refusedReason: message.refusedReason || null,
        gates: readGates(message.gates),
        receivedAt: Date.now()
      });
    });
  }
  var PROMPT_TIMEOUT_MS, maxAttempts, COOLDOWN_MS, timeoutMinutes, sessionTimeoutMs, EXTEND_ASK_MS, RESISTANCE_FLOOR, CHANCE_CEILING, EXPERIENCE_WEIGHT, STRANGER_CEILING, AROUSAL_ACCESS_WEIGHT, SKILL_ATTEMPT_CREDIT, SKILL_SUCCESS_CREDIT, SELF_WAKE_MAX_DEPTH, CHOICE_MODIFIER, TRANCE_ABSENCE_GRACE_MS, INDUCTION_ABSENCE_GRACE_MS, PRESENCE_POLL_MS, RELATION_DEPTH_FLOOR, STANCE_DEPTH, DEPTH_TRUST_WEIGHT, DEPTH_RELATION_WEIGHT, DEPTH_SKILL_WEIGHT, DEPTH_AROUSAL_WEIGHT, TRUST_DEPTH_FLOOR_WEIGHT, LANDED_DEPTH_MAX, RP_BONUS_PER_LINE, RP_BONUS_CAP, RP_MIN_LENGTH, session, promptTimer, windowTimer, sessionTimer, cooldownTimer, extendAskUntil, extendTimer, hypnotistGoneSince, presenceTimer, sessionEndsAt, PERSIST_HEARTBEAT_MS, persistTimer, sentGates, TRUST_GIFT_MS, TRUST_GIFT_FLOOR, trustGift, TRUST_LINE, NO_SKILL, SKILL_ADDITIVE_WEIGHT, SKILL_FIGHT_FLOOR_WEIGHT, DEEPEN_COOLDOWN_MS, DEEPEN_TIME_PER_MINUTE, DEEPEN_TIME_MAX, DEEPEN_MIN, DEEPEN_MAX, TIER_ORDER, DEEPEN_BASE, DEEPEN_TRUST_WEIGHT, DEEPEN_SKILL_WEIGHT, DEEPEN_AROUSAL_WEIGHT, DEEPEN_EXPERIENCE_WEIGHT, DEEPEN_DEPTH_WEIGHT, STANCE_DEEPEN, DEEPEN_STEPS, DEEPEN_TRUST_SYNERGY_AT, DEEPEN_TRUST_SYNERGY, struggleReporter, SURFACE_BASE, SURFACE_EXPERIENCE_WEIGHT, SURFACE_SKILL_WEIGHT, SURFACE_TRUST_WEIGHT, SURFACE_AROUSAL_WEIGHT, SURFACE_MIN, SURFACE_MAX, SURFACE_DROPS, STRUGGLE_COOLDOWN_MS, views;
  var init_session = __esm({
    "src/session.ts"() {
      init_log();
      init_names();
      init_extreme();
      init_notify();
      init_flavor();
      init_messaging();
      init_storage();
      init_away();
      init_ladder();
      init_trust();
      init_timers();
      init_teardown();
      init_drugs();
      init_depth();
      init_recovery();
      init_suppression();
      init_selftouch();
      init_arousal();
      init_illusion();
      init_carry();
      init_effects();
      init_follow();
      init_eyes();
      init_face();
      PROMPT_TIMEOUT_MS = 6e4;
      maxAttempts = () => getMaxAttempts();
      COOLDOWN_MS = 10 * 6e4;
      timeoutMinutes = () => extremeLocked() ? EXTREME_SESSION_MINUTES : 30;
      sessionTimeoutMs = () => timeoutMinutes() * 6e4;
      EXTEND_ASK_MS = 6e4;
      RESISTANCE_FLOOR = 5;
      CHANCE_CEILING = 95;
      EXPERIENCE_WEIGHT = 0.2;
      STRANGER_CEILING = 30;
      AROUSAL_ACCESS_WEIGHT = 0.25;
      SKILL_ATTEMPT_CREDIT = 0.25;
      SKILL_SUCCESS_CREDIT = 1;
      SELF_WAKE_MAX_DEPTH = 40;
      CHOICE_MODIFIER = { agree: 25, ignore: 0, fight: -25 };
      TRANCE_ABSENCE_GRACE_MS = RECOVERY_WINDOW_MS;
      INDUCTION_ABSENCE_GRACE_MS = 3e4;
      PRESENCE_POLL_MS = 3e3;
      RELATION_DEPTH_FLOOR = {
        friend: 0,
        lover: 40,
        // Entranced — arousal, always
        owner: 60
        // Deep — the illusion and triggers, always; Blank still has to be earned
      };
      STANCE_DEPTH = { agree: 20, ignore: 0, fight: -20 };
      DEPTH_TRUST_WEIGHT = 0.5;
      DEPTH_RELATION_WEIGHT = 0.5;
      DEPTH_SKILL_WEIGHT = 0.2;
      DEPTH_AROUSAL_WEIGHT = 0.15;
      TRUST_DEPTH_FLOOR_WEIGHT = 0.5;
      LANDED_DEPTH_MAX = 95;
      RP_BONUS_PER_LINE = 5;
      RP_BONUS_CAP = 15;
      RP_MIN_LENGTH = 15;
      session = freshSession();
      promptTimer = null;
      windowTimer = null;
      sessionTimer = null;
      cooldownTimer = null;
      extendAskUntil = 0;
      extendTimer = null;
      hypnotistGoneSince = 0;
      presenceTimer = null;
      sessionEndsAt = 0;
      PERSIST_HEARTBEAT_MS = 5e3;
      persistTimer = null;
      sentGates = "";
      TRUST_GIFT_MS = 5 * 6e4;
      TRUST_GIFT_FLOOR = 65;
      trustGift = null;
      TRUST_LINE = /\bi (?:really |truly |completely |fully |totally |do |still )?trust you\b/;
      NO_SKILL = { additive: 0, fightFloor: 0 };
      SKILL_ADDITIVE_WEIGHT = 0.35;
      SKILL_FIGHT_FLOOR_WEIGHT = 0.25;
      DEEPEN_COOLDOWN_MS = 6e4;
      DEEPEN_TIME_PER_MINUTE = 2;
      DEEPEN_TIME_MAX = 20;
      DEEPEN_MIN = 10;
      DEEPEN_MAX = 95;
      TIER_ORDER = ["drifting", "yielding", "entranced", "deep", "blank"];
      DEEPEN_BASE = 40;
      DEEPEN_TRUST_WEIGHT = 0.3;
      DEEPEN_SKILL_WEIGHT = 0.25;
      DEEPEN_AROUSAL_WEIGHT = 0.15;
      DEEPEN_EXPERIENCE_WEIGHT = 0.15;
      DEEPEN_DEPTH_WEIGHT = 0.3;
      STANCE_DEEPEN = { agree: 20, ignore: 0, fight: -25 };
      DEEPEN_STEPS = [
        [40, 15, 25],
        [70, 10, 15],
        [Infinity, 5, 10]
      ];
      DEEPEN_TRUST_SYNERGY_AT = 60;
      DEEPEN_TRUST_SYNERGY = 5;
      struggleReporter = null;
      SURFACE_BASE = { drifting: 55, yielding: 40, entranced: 28, deep: 18, blank: 10 };
      SURFACE_EXPERIENCE_WEIGHT = 0.35;
      SURFACE_SKILL_WEIGHT = 0.25;
      SURFACE_TRUST_WEIGHT = 0.15;
      SURFACE_AROUSAL_WEIGHT = 0.2;
      SURFACE_MIN = 3;
      SURFACE_MAX = 75;
      SURFACE_DROPS = [
        [40, 20, 30],
        [60, 10, 15],
        [Infinity, 5, 10]
      ];
      STRUGGLE_COOLDOWN_MS = 6e4;
      views = /* @__PURE__ */ new Map();
    }
  });

  // src/storage.ts
  function backupKey() {
    const member = Player?.MemberNumber;
    return typeof member === "number" && member > 0 ? `${SETTINGS_KEY}_Backup_${member}` : null;
  }
  function defaultFeatures() {
    return {
      hypnoEnabled: false,
      movementRestriction: false,
      clothingRestriction: false,
      postureControl: false,
      followControl: false,
      speechRestriction: false,
      selfTouchControl: false,
      compelActivity: false,
      compelTouchOthers: false,
      forcedSpeech: false,
      hearingControl: false,
      sightControl: false,
      arousalControl: false,
      illusionControl: false,
      undressControl: false,
      releaseOnDisconnect: false,
      carryForward: false,
      showTriggerWords: false,
      // Off by default — OOC asides pass even while silenced. See the interface note.
      blockOOC: false,
      selfTrigger: false,
      strictTriggerMatch: false,
      triggerControl: false,
      suppressClothing: false,
      suppressBondage: false,
      suppressActivities: false,
      suppressTriggerSetup: false,
      lockedWhileHypnotized: false,
      // On by default — see the note on the interface.
      tranceCannotMove: true,
      // Off: the trance holds her, and others may still adjust her (v1.12.0).
      tranceNoOneMoves: false,
      tranceCannotSpeak: true,
      tranceScreenFade: true,
      commandPulse: true,
      showEchsIcon: true,
      roomSeesReactions: true,
      // The one trance default that starts off — see the note on the interface.
      tranceClothingFreeze: false
    };
  }
  function defaultSettings() {
    return {
      version: "0.4.0",
      trust: [],
      experience: 0,
      skill: 0,
      triggers: [],
      triggerScope: "hypnotist",
      // A new or reset save already has the Friends rung, so nothing it later chooses is moved.
      friendsRung: true,
      usingSince: Date.now(),
      triggerDurationMinutes: 5,
      triggerLifespanMinutes: 0,
      dropTriggers: "off",
      maxAttempts: DEFAULT_MAX_ATTEMPTS,
      // OFF by default, deliberately. Every existing entry carries a `lastUpdated` from
      // whenever it was last touched, so shipping this switched on would decay months of
      // stored trust the first time someone loaded the new build. Opt in.
      decayRate: "never",
      // OFF by default for the same reason trust decay is: every stored trigger carries a
      // reinforcedAt from whenever it was planted, so shipping this switched on would fade
      // triggers that were planted under a promise they would not. Opt in.
      triggerDecayRate: "never",
      depthGates: {},
      chemicalReach: {},
      chemicalScope: "arousal",
      relationshipOverride: {},
      features: defaultFeatures()
    };
  }
  function normalise(settings) {
    const s = settings ?? defaultSettings();
    const stored = s.features ?? {};
    const merged = defaultFeatures();
    for (const key of Object.keys(merged)) {
      if (typeof stored[key] === "boolean") merged[key] = stored[key];
    }
    s.features = merged;
    if (stored.tranceSpiral === true && s.spiralStrength === void 0) s.spiralStrength = "medium";
    if (s.spiralStrength !== void 0 && !SPIRAL_STRENGTHS.includes(s.spiralStrength)) delete s.spiralStrength;
    if (s.tranceEyes !== void 0 && OLD_TRANCE_EYES[s.tranceEyes]) s.tranceEyes = OLD_TRANCE_EYES[s.tranceEyes];
    if (s.tranceEyes !== void 0 && !TRANCE_EYES.some((e) => e.key === s.tranceEyes && e.key)) delete s.tranceEyes;
    if (s.tranceEyeColor !== void 0 && !TRANCE_EYE_COLORS.some((c) => c.key === s.tranceEyeColor && c.key)) delete s.tranceEyeColor;
    if (s.eyesSaved !== void 0 && (typeof s.eyesSaved !== "object" || s.eyesSaved === null || typeof s.eyesSaved.eyes !== "object")) delete s.eyesSaved;
    if (s.faceSaved !== void 0 && (typeof s.faceSaved !== "object" || s.faceSaved === null || typeof s.faceSaved.groups !== "object" || s.faceSaved.groups === null)) delete s.faceSaved;
    s.experience ?? (s.experience = 0);
    s.triggers ?? (s.triggers = []);
    s.triggerScope ?? (s.triggerScope = "hypnotist");
    if (typeof s.triggerDurationMinutes !== "number") s.triggerDurationMinutes = 5;
    if (!ATTEMPT_LIMITS.includes(s.maxAttempts)) s.maxAttempts = DEFAULT_MAX_ATTEMPTS;
    if (!TRIGGER_LIFESPANS.some((l) => l.minutes === s.triggerLifespanMinutes)) s.triggerLifespanMinutes = 0;
    if (!DROP_MODES.some((m) => m.key === s.dropTriggers)) s.dropTriggers = "off";
    if (s.triggerView !== void 0 && !TRIGGER_VIEWS.some((m) => m.key === s.triggerView)) delete s.triggerView;
    if (typeof s.skill !== "number" || !(s.skill >= 0)) s.skill = 0;
    if (s.skillHonour !== void 0 && !SKILL_HONOUR_RUNGS.some((r) => r.key === s.skillHonour)) {
      delete s.skillHonour;
    }
    if (s.deepestTier !== void 0 && !DEEPEST_TIERS.some((r) => r.key === s.deepestTier)) delete s.deepestTier;
    if (s.defaultStance !== void 0 && !DEFAULT_STANCES.some((r) => r.key === s.defaultStance)) delete s.defaultStance;
    if (s.awayStance !== void 0 && !AWAY_STANCES.some((r) => r.key === s.awayStance)) delete s.awayStance;
    if (s.toyMode !== void 0 && typeof s.toyMode !== "boolean") delete s.toyMode;
    if (s.inductionSeconds !== void 0 && (typeof s.inductionSeconds !== "number" || !Number.isFinite(s.inductionSeconds))) delete s.inductionSeconds;
    if (s.toyScope !== void 0 && OLD_TOY_SCOPES[s.toyScope]) s.toyScope = OLD_TOY_SCOPES[s.toyScope];
    if (s.toyScope !== void 0 && !TOY_SCOPES.some((r) => r.key === s.toyScope)) delete s.toyScope;
    if (s.reportWithout !== void 0 && !REPORT_WITHOUT.some((m) => m.key === s.reportWithout)) delete s.reportWithout;
    if (s.withoutReports !== void 0) {
      s.withoutReports = Array.isArray(s.withoutReports) ? s.withoutReports.filter((r) => r && Number.isInteger(r.to) && r.to > 0 && typeof r.text === "string" && typeof r.at === "number" && typeof r.name === "string").slice(-20) : [];
      if (!s.withoutReports.length) delete s.withoutReports;
    }
    if (s.usingSince !== void 0 && (typeof s.usingSince !== "number" || !Number.isFinite(s.usingSince) || s.usingSince > Date.now() + 864e5)) delete s.usingSince;
    if (s.friendsRung !== true) {
      if (s.triggerScope === "whitelist") s.triggerScope = "friends";
      if (s.toyScope === "whitelist") s.toyScope = "friends";
      s.friendsRung = true;
    }
    if (s.pulseColor !== void 0 && !PULSE_COLORS.some((c) => c.key === s.pulseColor)) delete s.pulseColor;
    if (s.pulseCustom !== void 0) {
      const hex = typeof s.pulseCustom === "string" ? parsePulseHex(s.pulseCustom) : null;
      if (hex) s.pulseCustom = hex;
      else delete s.pulseCustom;
    }
    if (s.plantedNotes !== void 0 && (typeof s.plantedNotes !== "object" || s.plantedNotes === null || Array.isArray(s.plantedNotes))) {
      delete s.plantedNotes;
    }
    if (s.extremeLockUntil !== void 0 && !(typeof s.extremeLockUntil === "number" && s.extremeLockUntil > 0)) {
      delete s.extremeLockUntil;
    }
    if (s.extremeLockUntil === void 0) delete s.extremeLockStage;
    else if (s.extremeLockStage !== "trial" && s.extremeLockStage !== "month") s.extremeLockStage = "trial";
    if (!DECAY_RATES.some((r) => r.key === s.decayRate)) s.decayRate = "never";
    if (!DECAY_RATES.some((r) => r.key === s.triggerDecayRate)) s.triggerDecayRate = "never";
    if (Array.isArray(s.triggers)) {
      for (const t of s.triggers) {
        if (typeof t.plantedDepth !== "number") t.plantedDepth = 60;
        if (typeof t.plantedChemical !== "boolean") t.plantedChemical = false;
        if (typeof t.reinforcedAt !== "number") t.reinforcedAt = t.installedAt ?? Date.now();
        if (typeof t.firings !== "number") t.firings = 0;
        if (typeof t.key !== "string" || !t.key) t.key = t.phrase;
        if (t.scope !== void 0 && !TRIGGER_SCOPE_KEYS.includes(t.scope)) delete t.scope;
        if (t.expiresAt !== void 0 && !(typeof t.expiresAt === "number" && t.expiresAt > 0)) delete t.expiresAt;
        if (typeof t.oneShot !== "boolean") delete t.oneShot;
        if (typeof t.spent !== "boolean") delete t.spent;
        if (typeof t.strict !== "boolean") delete t.strict;
        if (t.fireOn !== void 0 && !TRIGGER_CONDITIONS.includes(t.fireOn)) delete t.fireOn;
        if (t.delayMs !== void 0 && !(typeof t.delayMs === "number" && t.delayMs >= 0)) delete t.delayMs;
        if (t.dueAt !== void 0 && !(typeof t.dueAt === "number" && t.dueAt > 0)) delete t.dueAt;
        if (t.watchName !== void 0 && typeof t.watchName !== "string") delete t.watchName;
        if (t.watchMember !== void 0 && typeof t.watchMember !== "number") delete t.watchMember;
        if (t.act !== void 0 && !COMPULSION_ACT_KEYS.includes(t.act)) delete t.act;
        if (t.gate !== void 0 && typeof t.gate !== "string") delete t.gate;
        if (t.whileWorn !== void 0 && t.whileWorn !== true) delete t.whileWorn;
        if (t.noRemove !== void 0 && t.noRemove !== true) delete t.noRemove;
        if (t.wornHold !== void 0 && (typeof t.wornHold?.group !== "string" || typeof t.wornHold?.asset !== "string")) delete t.wornHold;
        if (t.wornHold?.pose !== void 0 && typeof t.wornHold.pose !== "string") delete t.wornHold;
      }
    }
    if (s.starterState === "done" || s.starterState === "applied") s.welcomeShown = true;
    if (!s.depthGates || typeof s.depthGates !== "object") s.depthGates = {};
    migrateDepthGates(s.depthGates);
    if (!s.chemicalReach || typeof s.chemicalReach !== "object") s.chemicalReach = {};
    if (typeof s.chemicalScope !== "string") s.chemicalScope = "arousal";
    if (!s.relationshipOverride || typeof s.relationshipOverride !== "object") s.relationshipOverride = {};
    s.trust ?? (s.trust = []);
    if (typeof Player?.MemberNumber === "number") {
      s.trust = s.trust.filter((t) => t.memberId !== Player.MemberNumber);
    }
    s.trust = s.trust.filter((t) => typeof t.interactions !== "number" || t.interactions > 0);
    for (const entry of s.trust) {
      delete entry.lastTogether;
      const legacy = entry.relationshipTrust;
      if (typeof entry.interactions !== "number" && typeof legacy === "number") {
        entry.interactions = countFromValue(legacy, H_TRUST);
        delete entry.relationshipTrust;
        log(`migrated trust for ${entry.memberName}: value ${legacy} \u2192 ${entry.interactions.toFixed(1)} interactions`);
      }
      entry.interactions ?? (entry.interactions = 0);
      if (entry.lastInteracted !== void 0 && typeof entry.lastInteracted !== "number") delete entry.lastInteracted;
    }
    return s;
  }
  function loadSettings() {
    const accountRaw = Player?.ExtensionSettings?.[SETTINGS_KEY];
    const haveAccount = typeof accountRaw === "string" && accountRaw.length > 0;
    if (cached && !cachedFromAccount && haveAccount) {
      log("account settings became available after an early read \u2014 reloading");
      cached = null;
    }
    if (cached) return cached;
    const key = backupKey();
    const raw = accountRaw ?? (key ? localStorage.getItem(key) ?? "" : "");
    cachedFromAccount = haveAccount;
    if (!raw) {
      cached = defaultSettings();
      return cached;
    }
    try {
      const json = (0, import_lz_string.decompressFromBase64)(raw);
      cached = json ? JSON.parse(json) : defaultSettings();
    } catch (err) {
      lastLoadError = String(err);
      warn("failed to parse stored settings, resetting", err);
      cached = defaultSettings();
    }
    cached = normalise(cached);
    return cached;
  }
  function saveSettings() {
    if (!cached) return;
    const key = backupKey();
    if (!key) {
      log("not saving \u2014 no MemberNumber yet, so this could belong to the wrong account");
      return;
    }
    const encoded = (0, import_lz_string.compressToBase64)(JSON.stringify(cached));
    if (!Player.ExtensionSettings) Player.ExtensionSettings = {};
    Player.ExtensionSettings[SETTINGS_KEY] = encoded;
    localStorage.setItem(key, encoded);
    syncToAccountSoon();
  }
  function syncToAccountSoon() {
    if (accountSyncPending) return;
    accountSyncPending = true;
    setTimeout(flushAccountSync, 0);
  }
  function flushAccountSync() {
    if (!accountSyncPending) return;
    accountSyncPending = false;
    try {
      ServerPlayerExtensionSettingsSync(SETTINGS_KEY);
    } catch (err) {
      warn("could not send ECHS settings to the server; they are kept on this device and go with the next save", err);
    }
  }
  function getReportWithout() {
    return loadSettings().reportWithout ?? "off";
  }
  function onReportWithoutChange(fn) {
    reportWithoutListener = fn;
  }
  function setReportWithout(mode) {
    const value = REPORT_WITHOUT.some((m) => m.key === mode) ? mode : "off";
    const s = loadSettings();
    const was = s.reportWithout ?? "off";
    if (value === "off") delete s.reportWithout;
    else s.reportWithout = value;
    saveSettings();
    if (was !== value) reportWithoutListener?.(value);
    return value;
  }
  function getWithoutReports() {
    const list = loadSettings().withoutReports;
    return Array.isArray(list) ? list.map((r) => ({ ...r })) : [];
  }
  function setWithoutReports(list) {
    const s = loadSettings();
    if (list.length) s.withoutReports = list.slice(-20);
    else delete s.withoutReports;
    saveSettings();
  }
  function getUsingSince() {
    const s = loadSettings();
    if (typeof s.usingSince !== "number") {
      s.usingSince = Date.now();
      saveSettings();
    }
    return s.usingSince;
  }
  function getTrust(memberId) {
    return loadSettings().trust.find((t) => t.memberId === memberId);
  }
  function migrateDepthGates(gates) {
    for (const [key, value] of Object.entries(gates)) {
      const n = typeof value === "string" && value in LEGACY_GATE_TIERS ? LEGACY_GATE_TIERS[value] : typeof value === "number" && Number.isFinite(value) ? Math.min(99, Math.max(0, Math.round(value))) : null;
      if (n === null) delete gates[key];
      else gates[key] = n;
    }
  }
  function getDepthOverride(key) {
    const value = loadSettings().depthGates[key];
    return typeof value === "number" ? value : void 0;
  }
  function getChemicalReach(key) {
    return loadSettings().chemicalReach[key] === true;
  }
  function setChemicalReach(key, allowed) {
    const reach = loadSettings().chemicalReach;
    if (allowed) reach[key] = true;
    else delete reach[key];
    saveSettings();
  }
  function setDepthOverride(key, depth) {
    const n = Number.isFinite(depth) ? Math.min(99, Math.max(0, Math.round(depth))) : 0;
    loadSettings().depthGates[key] = n;
    saveSettings();
    return n;
  }
  function clearDepthOverrides() {
    const settings = loadSettings();
    settings.depthGates = {};
    saveSettings();
  }
  function getChemicalScope() {
    return loadSettings().chemicalScope ?? "arousal";
  }
  function setChemicalScope(scope) {
    loadSettings().chemicalScope = scope;
    saveSettings();
  }
  function getTriggerDecayRate() {
    return loadSettings().triggerDecayRate;
  }
  function setTriggerDecayRate(rate) {
    loadSettings().triggerDecayRate = rate;
    saveSettings();
  }
  function updateTriggers() {
    saveSettings();
  }
  function getDecayRate() {
    return loadSettings().decayRate;
  }
  function setDecayRate(rate) {
    loadSettings().decayRate = rate;
    saveSettings();
  }
  function applyDecay(entry) {
    if (!entry) return 0;
    const perDay = DECAY_PER_DAY[loadSettings().decayRate] ?? 0;
    if (perDay <= 0 || entry.interactions <= 0) return entry?.interactions ?? 0;
    const days = (Date.now() - entry.lastUpdated) / 864e5;
    const lost = days * perDay;
    if (lost < 1) return entry.interactions;
    entry.interactions = Math.max(0, entry.interactions - lost);
    entry.lastUpdated = Date.now();
    saveDecaySoon();
    return entry.interactions;
  }
  function saveDecaySoon() {
    if (decaySavePending) return;
    decaySavePending = true;
    setTimeout(flushDecaySave, 0);
  }
  function flushDecaySave() {
    if (!decaySavePending) return;
    decaySavePending = false;
    saveSettings();
  }
  function trustWith(memberId) {
    return valueFromCount(applyDecay(getTrust(memberId)), H_TRUST);
  }
  function isRealName(name) {
    return !!name && !/^#\d+$/.test(name);
  }
  function addInteractions(memberId, memberName, delta, accountName, direct = false) {
    const settings = loadSettings();
    let entry = settings.trust.find((t) => t.memberId === memberId);
    if (!entry) {
      entry = { memberId, memberName, interactions: 0, lastUpdated: Date.now() };
      settings.trust.push(entry);
    }
    entry.interactions = Math.max(0, entry.interactions + delta);
    if (isRealName(memberName)) entry.memberName = memberName;
    if (accountName) entry.accountName = accountName;
    entry.lastUpdated = Date.now();
    if (direct) entry.lastInteracted = entry.lastUpdated;
    saveSettings();
    return entry;
  }
  function setTrustValue(memberId, memberName, value) {
    const settings = loadSettings();
    let entry = settings.trust.find((t) => t.memberId === memberId);
    if (!entry) {
      entry = { memberId, memberName, interactions: 0, lastUpdated: Date.now() };
      settings.trust.push(entry);
    }
    entry.interactions = countFromValue(value, H_TRUST);
    if (isRealName(memberName)) entry.memberName = memberName;
    entry.lastUpdated = Date.now();
    saveSettings();
    return entry;
  }
  function getRelationshipOverride(memberId) {
    const value = loadSettings().relationshipOverride[String(memberId)];
    return value === "friend" || value === "lover" || value === "owner" || value === "none" ? value : null;
  }
  function setRelationshipOverride(memberId, kind) {
    const settings = loadSettings();
    if (kind === null) delete settings.relationshipOverride[String(memberId)];
    else settings.relationshipOverride[String(memberId)] = kind;
    saveSettings();
  }
  function listRelationshipOverrides() {
    const settings = loadSettings();
    return Object.entries(settings.relationshipOverride).map(([id, kind]) => ({ memberId: Number(id), kind }));
  }
  function listTrust() {
    const self = Player?.MemberNumber;
    return loadSettings().trust.filter(
      // Someone decayed to nothing is not a relationship, they are a row taking up space.
      // DW's call. The entry is dropped rather than shown at 0.0 — talking again simply
      // creates a fresh one, so nothing is lost by forgetting a person you no longer know.
      (t) => t.memberId !== self && t.interactions > 0
    );
  }
  function forgetTrust(memberId) {
    const settings = loadSettings();
    const before = settings.trust.length;
    settings.trust = settings.trust.filter((t) => t.memberId !== memberId);
    if (settings.trust.length === before) return false;
    saveSettings();
    log(`forgot trust entry for ${memberId}`);
    return true;
  }
  function listTrustRaw() {
    return loadSettings().trust;
  }
  function experienceValue() {
    return valueFromCount(loadSettings().experience, H_EXPERIENCE);
  }
  function addExperience(delta) {
    const settings = loadSettings();
    settings.experience = Math.max(0, settings.experience + delta);
    saveSettings();
    return experienceValue();
  }
  function setExperienceValue(value) {
    const settings = loadSettings();
    settings.experience = countFromValue(value, H_EXPERIENCE);
    saveSettings();
    return experienceValue();
  }
  function describeStorage() {
    loadSettings();
    const accountRaw = Player?.ExtensionSettings?.[SETTINGS_KEY];
    const key = backupKey();
    const backupRaw = key ? localStorage.getItem(key) : null;
    const summarise = (raw) => {
      if (typeof raw !== "string" || !raw) return "absent";
      try {
        const parsed = JSON.parse((0, import_lz_string.decompressFromBase64)(raw) || "{}");
        const people = (parsed.trust ?? []).length;
        const total = (parsed.trust ?? []).reduce((s, t) => s + (t.interactions ?? 0), 0);
        return `${raw.length} chars, ${people} people, ${total.toFixed(1)} interactions, exp ${parsed.experience ?? 0}`;
      } catch (err) {
        return `${raw.length} chars but UNREADABLE (${err})`;
      }
    };
    return [
      `account:      #${Player?.MemberNumber ?? "unknown"} (backup key ${backupKey() ?? "NONE \u2014 not saving yet"})`,
      `loaded from: ${cachedFromAccount ? "account (ExtensionSettings)" : "localStorage backup or defaults"}`,
      `account:      ${summarise(accountRaw)}`,
      `localStorage: ${summarise(backupRaw)}`,
      `in memory:    ${listTrust().length} people, exp ${experienceValue().toFixed(1)}`,
      lastLoadError ? `LAST LOAD ERROR: ${lastLoadError}` : "no load errors"
    ];
  }
  function exportSettings() {
    return (0, import_lz_string.compressToBase64)(JSON.stringify(loadSettings()));
  }
  function importSettings(blob) {
    const trimmed = (blob ?? "").trim();
    if (!trimmed) return { ok: false, message: "nothing to import" };
    let parsed;
    try {
      const json = (0, import_lz_string.decompressFromBase64)(trimmed);
      if (!json) return { ok: false, message: "not a valid export (could not decompress)" };
      parsed = JSON.parse(json);
    } catch (err) {
      return { ok: false, message: `not a valid export (${err})` };
    }
    if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.trust)) {
      return { ok: false, message: "not a valid export (missing trust data)" };
    }
    cached = normalise(parsed);
    cachedFromAccount = true;
    saveSettings();
    return {
      ok: true,
      message: `imported ${listTrust().length} people, experience ${experienceValue().toFixed(1)}`
    };
  }
  function resetSettings() {
    let ended = null;
    let stopFailed = false;
    try {
      ended = stopForReset();
    } catch (err) {
      stopFailed = true;
      warn("reset: could not end the session:", err);
    }
    cached = defaultSettings();
    cachedFromAccount = true;
    saveSettings();
    if (stopFailed) {
      return "Settings reset to defaults \u2014 but the trance could not be ended. Use /echs safeword.";
    }
    if (ended === "trance") return "Trance ended and every effect released. Settings reset to defaults.";
    if (ended === "induction") return "Induction stopped and every effect released. Settings reset to defaults.";
    return "settings reset to defaults";
  }
  function getFeatures() {
    return loadSettings().features;
  }
  function setFeature(key, value) {
    loadSettings().features[key] = value;
    saveSettings();
  }
  function rawExperience() {
    return loadSettings().experience;
  }
  function listTriggers() {
    return loadSettings().triggers;
  }
  function saveTrigger(trigger) {
    const settings = loadSettings();
    if (!trigger.key) trigger.key = trigger.phrase;
    const replaced = settings.triggers.find((t) => t.key === trigger.key);
    settings.triggers = settings.triggers.filter((t) => t.key !== trigger.key && !(replaced && isReactionOf(t, replaced)));
    settings.triggers.push(trigger);
    saveSettings();
  }
  function isReactionOf(t, parent) {
    return !!t.gate && t.gate === parent.key && t.installedBy === parent.installedBy && t.key !== parent.key;
  }
  function forgetTrigger(key) {
    const settings = loadSettings();
    const before = settings.triggers.length;
    const gone = settings.triggers.filter((t) => t.key === key);
    settings.triggers = settings.triggers.filter((t) => t.key !== key && !gone.some((g) => isReactionOf(t, g)));
    saveSettings();
    return before - settings.triggers.length;
  }
  function forgetAllTriggers() {
    const settings = loadSettings();
    const count = settings.triggers.length;
    settings.triggers = [];
    saveSettings();
    return count;
  }
  function getTriggerScope() {
    return loadSettings().triggerScope;
  }
  function setTriggerScope(scope) {
    loadSettings().triggerScope = scope;
    saveSettings();
  }
  function getMaxAttempts() {
    return loadSettings().maxAttempts ?? DEFAULT_MAX_ATTEMPTS;
  }
  function getSkillHonour() {
    return loadSettings().skillHonour ?? DEFAULT_SKILL_HONOUR;
  }
  function getStarterState() {
    const s = loadSettings().starterState;
    return s === "applied" || s === "done" ? s : "new";
  }
  function setStarterState(state) {
    if (state === "new") delete loadSettings().starterState;
    else loadSettings().starterState = state;
    saveSettings();
  }
  function wasWelcomeShown() {
    return loadSettings().welcomeShown === true;
  }
  function markWelcomeShown() {
    loadSettings().welcomeShown = true;
    saveSettings();
  }
  function getLastSeenVersion() {
    const v = loadSettings().lastSeenVersion;
    return typeof v === "string" && /^\d+(\.\d+)*$/.test(v) ? v : void 0;
  }
  function setLastSeenVersion(version) {
    loadSettings().lastSeenVersion = version;
    saveSettings();
  }
  function hasAnyPermissionGranted() {
    const f = loadSettings().features;
    return PERMISSION_KEYS.some((k) => f[k] === true);
  }
  function getDeepestTier() {
    return loadSettings().deepestTier ?? DEFAULT_DEEPEST;
  }
  function setDeepestTier(key) {
    if (DEEPEST_TIERS.some((r) => r.key === key)) loadSettings().deepestTier = key;
    saveSettings();
  }
  function getDefaultStance() {
    return loadSettings().defaultStance ?? DEFAULT_DEFAULT_STANCE;
  }
  function setDefaultStance(key) {
    if (DEFAULT_STANCES.some((r) => r.key === key)) loadSettings().defaultStance = key;
    saveSettings();
  }
  function getAwayStance() {
    return loadSettings().awayStance ?? DEFAULT_AWAY_STANCE;
  }
  function setAwayStance(key) {
    if (AWAY_STANCES.some((r) => r.key === key)) loadSettings().awayStance = key;
    saveSettings();
  }
  function getInductionSeconds() {
    const v = loadSettings().inductionSeconds;
    return typeof v === "number" && Number.isFinite(v) ? Math.max(MIN_INDUCTION_SECONDS, Math.min(DEFAULT_INDUCTION_SECONDS, Math.round(v))) : DEFAULT_INDUCTION_SECONDS;
  }
  function setInductionSeconds(seconds2) {
    const value = Number.isFinite(seconds2) ? Math.max(MIN_INDUCTION_SECONDS, Math.min(DEFAULT_INDUCTION_SECONDS, Math.round(seconds2))) : DEFAULT_INDUCTION_SECONDS;
    const s = loadSettings();
    if (value === DEFAULT_INDUCTION_SECONDS) delete s.inductionSeconds;
    else s.inductionSeconds = value;
    saveSettings();
    return value;
  }
  function getToyMode() {
    return loadSettings().toyMode === true;
  }
  function setToyMode(on) {
    loadSettings().toyMode = on;
    saveSettings();
  }
  function getToyScope() {
    return loadSettings().toyScope ?? DEFAULT_TOY_SCOPE;
  }
  function setToyScope(key) {
    if (TOY_SCOPES.some((r) => r.key === key)) loadSettings().toyScope = key;
    saveSettings();
  }
  function resetSkillHonour() {
    delete loadSettings().skillHonour;
    saveSettings();
  }
  function getTranceEyes() {
    return loadSettings().tranceEyes ?? "";
  }
  function setTranceEyes(key) {
    if (!TRANCE_EYES.some((e) => e.key === key)) return;
    const s = loadSettings();
    if (key) s.tranceEyes = key;
    else delete s.tranceEyes;
    saveSettings();
  }
  function getTranceEyeColor() {
    return loadSettings().tranceEyeColor ?? "";
  }
  function setTranceEyeColor(key) {
    if (!TRANCE_EYE_COLORS.some((c) => c.key === key)) return;
    const s = loadSettings();
    if (key) s.tranceEyeColor = key;
    else delete s.tranceEyeColor;
    saveSettings();
  }
  function getEyesSaved() {
    return loadSettings().eyesSaved;
  }
  function setEyesSaved(saved) {
    const s = loadSettings();
    if (saved) s.eyesSaved = saved;
    else delete s.eyesSaved;
    saveSettings();
  }
  function getFaceSaved() {
    return loadSettings().faceSaved;
  }
  function setFaceSaved(saved) {
    const s = loadSettings();
    if (saved && Object.keys(saved.groups).length) s.faceSaved = saved;
    else delete s.faceSaved;
    saveSettings();
  }
  function getScreenEffect() {
    const s = loadSettings();
    if (!s.features.tranceScreenFade) return "none";
    return s.spiralStrength && SPIRAL_STRENGTHS.includes(s.spiralStrength) ? s.spiralStrength : "fade";
  }
  function getSpiralStrength() {
    const e = getScreenEffect();
    return SPIRAL_STRENGTHS.includes(e) ? e : "";
  }
  function setScreenEffect(key) {
    if (!SCREEN_EFFECTS.some((e) => e.key === key)) return;
    const s = loadSettings();
    s.features.tranceScreenFade = key !== "none";
    if (SPIRAL_STRENGTHS.includes(key)) s.spiralStrength = key;
    else delete s.spiralStrength;
    saveSettings();
  }
  function getEchsIconSpot() {
    const v = loadSettings().echsIconSpot;
    return ECHS_ICON_SPOTS.some((s) => s.key === v) ? v : "top";
  }
  function setEchsIconSpot(key) {
    const s = loadSettings();
    if (key === "top") delete s.echsIconSpot;
    else if (ECHS_ICON_SPOTS.some((r) => r.key === key)) s.echsIconSpot = key;
    saveSettings();
  }
  function getPopupEnabled() {
    return loadSettings().popupOff !== true;
  }
  function setPopupEnabled(on) {
    const s = loadSettings();
    if (on) delete s.popupOff;
    else s.popupOff = true;
    saveSettings();
  }
  function getPopupPos(which) {
    const p = which === "window" ? loadSettings().popupPos : loadSettings().popupLauncherPos;
    return p && Number.isFinite(p.x) && Number.isFinite(p.y) ? p : null;
  }
  function setPopupPos(which, x, y) {
    const s = loadSettings();
    const p = { x: Math.round(x), y: Math.round(y) };
    if (which === "window") s.popupPos = p;
    else s.popupLauncherPos = p;
    saveSettings();
  }
  function getPopupSize() {
    const z = loadSettings().popupSize;
    return z && Number.isFinite(z.w) && Number.isFinite(z.h) && z.w > 0 && z.h > 0 ? z : null;
  }
  function setPopupSize(size) {
    const s = loadSettings();
    if (size) s.popupSize = { w: Math.round(size.w), h: Math.round(size.h) };
    else delete s.popupSize;
    saveSettings();
  }
  function toKeyMode(m) {
    if (m === "minimal" || m === "moderate" || m === "full") return m;
    if (m === "take") return "minimal";
    if (m === "grant") return "moderate";
    return null;
  }
  function keyRank(m) {
    return KEY_LEVELS.indexOf(m);
  }
  function getOwnerKeyMode() {
    return toKeyMode(loadSettings().keyholders?.owner);
  }
  function setOwnerKeyMode(mode) {
    const s = loadSettings();
    const k = { ...s.keyholders ?? {} };
    if (mode) k.owner = mode;
    else delete k.owner;
    s.keyholders = k;
    saveSettings();
  }
  function listKeyholders() {
    const named = loadSettings().keyholders?.named;
    if (!Array.isArray(named)) return [];
    return named.filter((k) => k && Number.isInteger(k.id) && k.id > 0 && toKeyMode(k.mode)).slice(0, MAX_KEYHOLDERS).map((k) => ({ id: k.id, name: typeof k.name === "string" ? k.name.slice(0, 60) : `#${k.id}`, mode: toKeyMode(k.mode) }));
  }
  function setKeyholder(id, name, mode) {
    const list = listKeyholders().filter((k) => k.id !== id);
    if (list.length >= MAX_KEYHOLDERS) return false;
    const s = loadSettings();
    s.keyholders = { ...s.keyholders ?? {}, named: [...list, { id, name: name.slice(0, 60), mode }] };
    saveSettings();
    return true;
  }
  function removeKeyholder(id) {
    const list = listKeyholders();
    if (!list.some((k) => k.id === id)) return false;
    const s = loadSettings();
    s.keyholders = { ...s.keyholders ?? {}, named: list.filter((k) => k.id !== id) };
    saveSettings();
    return true;
  }
  function toAccessLevel(v) {
    return v === "blocked" || v === "normal" || v === "toy" ? v : null;
  }
  function listAccess() {
    const list = loadSettings().access;
    if (!Array.isArray(list)) return [];
    return list.filter((e) => e && Number.isInteger(e.id) && e.id > 0 && (e.level === "blocked" || e.level === "toy")).slice(0, MAX_ACCESS).map((e) => ({ id: e.id, name: typeof e.name === "string" ? e.name.slice(0, 40) : `#${e.id}`, level: e.level, at: Number.isFinite(e.at) ? e.at : 0 }));
  }
  function accessLevelOf(id) {
    return listAccess().find((e) => e.id === id)?.level ?? "normal";
  }
  function setAccessLevel(id, name, level2, now = Date.now()) {
    const rest = listAccess().filter((e) => e.id !== id);
    if (level2 !== "normal" && rest.length >= MAX_ACCESS) return false;
    const s = loadSettings();
    s.access = level2 === "normal" ? rest : [...rest, { id, name: name.slice(0, 40), level: level2, at: now }];
    saveSettings();
    return true;
  }
  function listRemoteChanges() {
    const log2 = loadSettings().remoteLog;
    return Array.isArray(log2) ? log2.filter((e) => e && Number.isFinite(e.at) && typeof e.what === "string").slice(-MAX_REMOTE_LOG) : [];
  }
  function noteRemoteChange(change) {
    const s = loadSettings();
    s.remoteLog = [...listRemoteChanges(), change].slice(-MAX_REMOTE_LOG);
    saveSettings();
  }
  function getPulseColor() {
    return loadSettings().pulseColor ?? PULSE_COLORS[0].key;
  }
  function setPulseColor(key) {
    if (PULSE_COLORS.some((c) => c.key === key)) loadSettings().pulseColor = key;
    saveSettings();
  }
  function parsePulseHex(value) {
    const m = /^#?([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.exec((value ?? "").trim());
    if (!m) return null;
    const hex = m[1].length === 3 ? [...m[1]].map((c) => c + c).join("") : m[1].slice(0, 6);
    return `#${hex.toUpperCase()}`;
  }
  function getPulseCustom() {
    return loadSettings().pulseCustom ?? DEFAULT_PULSE_CUSTOM;
  }
  function setPulseCustom(value) {
    const hex = parsePulseHex(value);
    if (!hex) return null;
    loadSettings().pulseCustom = hex;
    saveSettings();
    return hex;
  }
  function getPulseRgb() {
    const key = getPulseColor();
    if (key !== "custom") return (PULSE_COLORS.find((c) => c.key === key) ?? PULSE_COLORS[0]).rgb;
    const hex = getPulseCustom().slice(1);
    return [0, 2, 4].map((at) => parseInt(hex.slice(at, at + 2), 16)).join(", ");
  }
  function listPlantedNotes() {
    return loadSettings().plantedNotes ?? {};
  }
  function savePlantedNote(subject, note) {
    const settings = loadSettings();
    const notes = { ...settings.plantedNotes ?? {} };
    if (note) notes[subject] = note;
    else delete notes[subject];
    const oldestFirst = Object.keys(notes).sort((a, b) => notes[a].updatedAt - notes[b].updatedAt);
    while (oldestFirst.length > MAX_PLANTED_SUBJECTS) delete notes[oldestFirst.shift()];
    settings.plantedNotes = notes;
    saveSettings();
  }
  function getExtremeLock() {
    const s = loadSettings();
    return typeof s.extremeLockUntil === "number" ? { until: s.extremeLockUntil, stage: s.extremeLockStage ?? "trial" } : null;
  }
  function startExtremeLock(stage2, now = Date.now()) {
    const s = loadSettings();
    s.extremeLockUntil = now + (stage2 === "trial" ? EXTREME_TRIAL_DAYS : EXTREME_MONTH_DAYS) * 864e5;
    s.extremeLockStage = stage2;
    saveSettings();
    return { until: s.extremeLockUntil, stage: stage2 };
  }
  function clearExtremeLock() {
    const s = loadSettings();
    delete s.extremeLockUntil;
    delete s.extremeLockStage;
    saveSettings();
  }
  function extendExtremeLock(now = Date.now()) {
    const s = loadSettings();
    const from = typeof s.extremeLockUntil === "number" && s.extremeLockUntil > now ? s.extremeLockUntil : now;
    s.extremeLockUntil = from + EXTREME_MONTH_DAYS * 864e5;
    s.extremeLockStage = "month";
    saveSettings();
    return { until: s.extremeLockUntil, stage: "month" };
  }
  function getKeyLock(kind = "settings") {
    const l = loadSettings()[lockField(kind)];
    if (!l || typeof l.by !== "number" || typeof l.seenAt !== "number" || typeof l.at !== "number") return null;
    return { by: l.by, byName: typeof l.byName === "string" ? l.byName.slice(0, 60) : `#${l.by}`, at: l.at, seenAt: l.seenAt };
  }
  function setKeyLock(by, byName, now = Date.now(), kind = "settings") {
    loadSettings()[lockField(kind)] = { by, byName, at: now, seenAt: now };
    saveSettings();
  }
  function touchKeyLock(now = Date.now(), kind = "settings") {
    const l = loadSettings()[lockField(kind)];
    if (!l) return;
    l.seenAt = now;
    saveSettings();
  }
  function clearKeyLock(kind = "settings") {
    delete loadSettings()[lockField(kind)];
    saveSettings();
  }
  function setSkillHonour(rung) {
    if (SKILL_HONOUR_RUNGS.some((r) => r.key === rung)) loadSettings().skillHonour = rung;
    saveSettings();
  }
  function addSkill(delta) {
    const settings = loadSettings();
    settings.skill = Math.max(0, settings.skill + delta);
    saveSettings();
    return skillValue();
  }
  function skillValue() {
    return valueFromCount(loadSettings().skill, H_EXPERIENCE);
  }
  function skillCount() {
    return loadSettings().skill;
  }
  function setMaxAttempts(limit) {
    const value = ATTEMPT_LIMITS.includes(limit) ? limit : DEFAULT_MAX_ATTEMPTS;
    loadSettings().maxAttempts = value;
    saveSettings();
    return value;
  }
  function getDropMode() {
    return loadSettings().dropTriggers;
  }
  function setDropMode(mode) {
    const value = DROP_MODES.some((m) => m.key === mode) ? mode : "off";
    loadSettings().dropTriggers = value;
    saveSettings();
    return value;
  }
  function getTriggerView() {
    return loadSettings().triggerView ?? "full";
  }
  function setTriggerView(mode) {
    const value = TRIGGER_VIEWS.some((m) => m.key === mode) ? mode : "full";
    loadSettings().triggerView = value;
    saveSettings();
    return value;
  }
  function getTriggerLifespan() {
    return loadSettings().triggerLifespanMinutes;
  }
  function setTriggerLifespan(minutes) {
    const value = TRIGGER_LIFESPANS.some((l) => l.minutes === minutes) ? minutes : 0;
    loadSettings().triggerLifespanMinutes = value;
    saveSettings();
    return value;
  }
  function getTriggerDuration() {
    return loadSettings().triggerDurationMinutes;
  }
  function setTriggerDuration(minutes) {
    const value = Number.isFinite(minutes) ? Math.max(0, Math.min(1440, Math.round(minutes))) : 5;
    loadSettings().triggerDurationMinutes = value;
    saveSettings();
    return value;
  }
  var import_lz_string, SETTINGS_KEY, DECAY_PER_DAY, DECAY_RATES, ATTEMPT_LIMITS, SKILL_HONOUR_RUNGS, SKILL_HONOUR_OFFERED, DEFAULT_SKILL_HONOUR, DEFAULT_MAX_ATTEMPTS, TRIGGER_CONDITIONS, TRIGGER_SCOPE_KEYS, cached, cachedFromAccount, lastLoadError, accountSyncPending, REPORT_WITHOUT, reportWithoutListener, LEGACY_GATE_TIERS, decaySavePending, PERMISSION_KEYS, DEEPEST_TIERS, DEFAULT_DEEPEST, DEFAULT_STANCES, DEFAULT_DEFAULT_STANCE, AWAY_STANCES, DEFAULT_AWAY_STANCE, TOY_SCOPES, DEFAULT_TOY_SCOPE, OLD_TOY_SCOPES, INDUCTION_TIMES, DEFAULT_INDUCTION_SECONDS, MIN_INDUCTION_SECONDS, PULSE_COLORS, DEFAULT_PULSE_CUSTOM, TRANCE_EYES, OLD_TRANCE_EYES, TRANCE_EYE_COLORS, SPIRAL_STRENGTHS, SCREEN_EFFECTS, ECHS_ICON_SPOTS, lockField, MAX_KEYHOLDERS, MAX_REMOTE_LOG, KEY_LEVELS, ACCESS_LEVELS, MAX_ACCESS, MAX_PLANTED_SUBJECTS, EXTREME_TRIAL_DAYS, EXTREME_MONTH_DAYS, TRIGGER_LIFESPANS, DROP_MODES, TRIGGER_VIEWS;
  var init_storage = __esm({
    "src/storage.ts"() {
      import_lz_string = __toESM(require_lz_string());
      init_log();
      init_compulsion_acts();
      init_curve();
      init_session();
      SETTINGS_KEY = "HypnosisAddon";
      DECAY_PER_DAY = {
        never: 0,
        veryslow: 0.25,
        slow: 1,
        typical: 2,
        fast: 5,
        veryfast: 12
      };
      DECAY_RATES = [
        { key: "never", label: "Never" },
        { key: "veryslow", label: "Very slowly" },
        { key: "slow", label: "Slowly" },
        { key: "typical", label: "Typical" },
        { key: "fast", label: "Fast" },
        { key: "veryfast", label: "Very fast" }
      ];
      ATTEMPT_LIMITS = [2, 3];
      SKILL_HONOUR_RUNGS = [
        { key: "ignore", label: "Ignore it" },
        { key: "trusted", label: "Only from people I trust" },
        { key: "capped", label: "Honour, capped" },
        { key: "floored", label: "Full from people I trust, capped otherwise" },
        { key: "full", label: "Skill can beat my resistance" }
      ];
      SKILL_HONOUR_OFFERED = SKILL_HONOUR_RUNGS.slice(0, 4);
      DEFAULT_SKILL_HONOUR = "floored";
      DEFAULT_MAX_ATTEMPTS = 2;
      TRIGGER_CONDITIONS = ["wake", "arrive", "speak", "act"];
      TRIGGER_SCOPE_KEYS = [
        "hypnotist",
        "owner",
        "lovers",
        "friends",
        "whitelist",
        "dominants",
        "notblack",
        "everyone"
      ];
      cached = null;
      cachedFromAccount = false;
      lastLoadError = "";
      accountSyncPending = false;
      REPORT_WITHOUT = [
        { key: "off", label: "Nobody (off)" },
        { key: "owner", label: "My BC owner" },
        { key: "full", label: "My full keyholders" },
        { key: "both", label: "Owner and full keyholders" }
      ];
      reportWithoutListener = null;
      LEGACY_GATE_TIERS = { drifting: 0, yielding: 20, entranced: 40, deep: 60, blank: 80 };
      decaySavePending = false;
      PERMISSION_KEYS = [
        "movementRestriction",
        "clothingRestriction",
        "postureControl",
        "followControl",
        "speechRestriction",
        "selfTouchControl",
        "compelActivity",
        "compelTouchOthers",
        "forcedSpeech",
        "hearingControl",
        "sightControl",
        "arousalControl",
        "illusionControl",
        "undressControl",
        "triggerControl",
        "carryForward"
      ];
      DEEPEST_TIERS = [
        { key: "never", label: "Never deeper" },
        { key: "yielding", label: "Yielding" },
        { key: "entranced", label: "Entranced" },
        { key: "deep", label: "Deep" },
        { key: "blank", label: "Blank" }
      ];
      DEFAULT_DEEPEST = "entranced";
      DEFAULT_STANCES = [
        { key: "prompt", label: "Ask me" },
        { key: "agree", label: "Agree" },
        { key: "ignore", label: "Ignore" },
        { key: "fight", label: "Fight" }
      ];
      DEFAULT_DEFAULT_STANCE = "prompt";
      AWAY_STANCES = [
        { key: "refuse", label: "Refuse" },
        { key: "ignore", label: "Ignore" },
        { key: "keep", label: "Keep my answer" }
      ];
      DEFAULT_AWAY_STANCE = "refuse";
      TOY_SCOPES = [
        { key: "owner", label: "Owner only" },
        { key: "lovers", label: "Owner and Lovers" },
        { key: "friends", label: "Owner, Lovers and friends" },
        { key: "whitelist", label: "Owner, Lovers, friends and whitelist" },
        { key: "dominants", label: "Owner, Lovers, friends, whitelist & Dominants" },
        { key: "notblack", label: "Everyone, except blacklist" },
        { key: "everyone", label: "Everyone, no exceptions" }
      ];
      DEFAULT_TOY_SCOPE = "lovers";
      OLD_TOY_SCOPES = { lover: "lovers", friend: "friends", anyone: "everyone" };
      INDUCTION_TIMES = [60, 45, 30, 20, 10];
      DEFAULT_INDUCTION_SECONDS = 60;
      MIN_INDUCTION_SECONDS = 10;
      PULSE_COLORS = [
        { key: "pink", label: "Pink", rgb: "255, 105, 180" },
        { key: "purple", label: "Purple", rgb: "170, 90, 255" },
        { key: "blue", label: "Blue", rgb: "80, 160, 255" },
        { key: "white", label: "White", rgb: "255, 255, 255" },
        /** Whatever hex code she typed: see getPulseCustom. */
        { key: "custom", label: "Custom", rgb: "" }
      ];
      DEFAULT_PULSE_CUSTOM = "#FF69B4";
      TRANCE_EYES = [
        { key: "", label: "Unchanged" },
        { key: "Dazed", label: "Dazed" },
        { key: "Dizzy", label: "Spirals" },
        { key: "Heart", label: "Hearts" }
      ];
      OLD_TRANCE_EYES = { HeartPink: "Heart" };
      TRANCE_EYE_COLORS = [
        { key: "", label: "Unchanged" },
        { key: "#A2A2A2", label: "Grey" },
        { key: "#FF69B4", label: "Pink" },
        { key: "#AA5AFF", label: "Purple" },
        { key: "#50A0FF", label: "Blue" }
      ];
      SPIRAL_STRENGTHS = ["light", "medium", "heavy"];
      SCREEN_EFFECTS = [
        { key: "none", label: "None" },
        { key: "fade", label: "Grey fade" },
        { key: "light", label: "Spiral, light" },
        { key: "medium", label: "Spiral, medium" },
        { key: "heavy", label: "Spiral, heavy" }
      ];
      ECHS_ICON_SPOTS = [
        { key: "top", label: "Top row" },
        { key: "left", label: "Below, on the left" },
        { key: "off", label: "Off" }
      ];
      lockField = (kind) => kind === "settings" ? "keyLock" : "keysLock";
      MAX_KEYHOLDERS = 10;
      MAX_REMOTE_LOG = 20;
      KEY_LEVELS = ["minimal", "moderate", "full"];
      ACCESS_LEVELS = ["blocked", "normal", "toy"];
      MAX_ACCESS = 40;
      MAX_PLANTED_SUBJECTS = 50;
      EXTREME_TRIAL_DAYS = 7;
      EXTREME_MONTH_DAYS = 30;
      TRIGGER_LIFESPANS = [
        { minutes: 0, label: "No limit" },
        { minutes: 15, label: "15 minutes" },
        { minutes: 30, label: "30 minutes" },
        { minutes: 60, label: "1 hour" },
        { minutes: 120, label: "2 hours" },
        { minutes: 360, label: "6 hours" },
        { minutes: 1440, label: "1 day" }
      ];
      DROP_MODES = [
        { key: "off", label: "Off" },
        { key: "once", label: "One time" },
        { key: "unlimited", label: "Unlimited" }
      ];
      TRIGGER_VIEWS = [
        { key: "full", label: "Full" },
        { key: "who", label: "Who only" },
        { key: "hidden", label: "Hidden" }
      ];
    }
  });

  // src/planted.ts
  function registerPlantedSource(fn) {
    source = fn;
  }
  function registerPlantedDescriber(fn) {
    describer = fn;
  }
  function plantedEntryFor(t) {
    return describer(t);
  }
  function plantedEntriesFor(hypnotist) {
    return source(hypnotist).slice(0, MAX_PLANTED_ENTRIES);
  }
  function askPlanted(subject, now = Date.now()) {
    askedAt.set(subject, now);
    answered.delete(subject);
    sendHiddenMessage({ type: "state-query", planted: true }, subject);
  }
  function forgetAsked(subject) {
    askedAt.delete(subject);
    answered.delete(subject);
  }
  function receivePlanted(subject, name, raw, now = Date.now()) {
    if (!Array.isArray(raw)) return;
    answered.add(subject);
    const triggers = raw.slice(0, MAX_PLANTED_ENTRIES).filter((e) => e && typeof e === "object").map((e) => ({
      word: text(e.word, 100),
      when: text(e.when, 100),
      does: (Array.isArray(e.does) ? e.does : []).slice(0, 8).map((d) => text(d, 120)),
      strength: text(e.strength, 60),
      once: !!e.once,
      holding: !!e.holding
    }));
    savePlantedNote(subject, triggers.length ? { name, updatedAt: now, triggers } : null);
    log(`planted list from ${subject}: ${triggers.length} trigger(s)`);
  }
  function plantedStatus(subject, now = Date.now()) {
    const asked = askedAt.get(subject) ?? 0;
    if (asked && answered.has(subject)) return "live";
    return asked && now - asked < PLANTED_ASK_MS ? "asking" : "last-known";
  }
  function plantedNote(subject) {
    return listPlantedNotes()[subject] ?? null;
  }
  function plantedSubjects() {
    return Object.keys(listPlantedNotes()).map(Number);
  }
  function findPlantedSubject(token) {
    const t = token.trim().toLowerCase();
    if (!t) return null;
    const notes = listPlantedNotes();
    return Number(Object.keys(notes).find((id) => id === t || notes[id].name.toLowerCase() === t) ?? NaN) || null;
  }
  function plantedTitle(entry, compulsionNo) {
    if (entry.word) return `"${entry.word}"`;
    const when2 = entry.when || "No word";
    return compulsionNo ? `Compulsion ${compulsionNo}: ${when2}` : when2;
  }
  function compulsionNumbers(entries) {
    let n = 0;
    return entries.map((e) => e.word ? null : ++n);
  }
  function plantedState(entry) {
    return [entry.strength, entry.once ? "works once" : "", entry.holding ? "holding them now" : ""].filter(Boolean).join(", ");
  }
  function dateText2(ms) {
    return new Date(ms).toLocaleDateString(void 0, { month: "short", day: "numeric" });
  }
  function plantedHeading(subject, name, now = Date.now()) {
    const note = plantedNote(subject);
    const status = plantedStatus(subject, now);
    if (status === "live") return note ? "They answered just now." : `They answered just now: nothing you planted is in ${name}.`;
    if (status === "asking") return "Asking them\u2026";
    return note ? `They did not answer, or are not here. Last known ${dateText2(note.updatedAt)}.` : `They did not answer, and you have no notes on ${name}.`;
  }
  function describePlanted(subject, fallbackName, now = Date.now()) {
    const note = plantedNote(subject);
    const name = note?.name ?? fallbackName;
    const lines = [`${name} (#${subject}): ${plantedHeading(subject, name, now)}`];
    const triggers = note?.triggers ?? [];
    const numbers = compulsionNumbers(triggers);
    triggers.forEach((t, i) => {
      lines.push(`  ${i + 1}. ${plantedTitle(t, numbers[i])}: ${plantedState(t)}. ${t.does.join("; ")}.`);
    });
    return lines;
  }
  var PLANTED_ASK_MS, MAX_PLANTED_ENTRIES, source, describer, askedAt, answered, text, ORDINAL_UNITS, ORDINAL_TEENS, ORDINALS;
  var init_planted = __esm({
    "src/planted.ts"() {
      init_log();
      init_messaging();
      init_storage();
      PLANTED_ASK_MS = 3e3;
      MAX_PLANTED_ENTRIES = 30;
      source = () => [];
      describer = (t) => ({ word: t.phrase, when: "", does: [], strength: "", once: !!t.oneShot, holding: false });
      askedAt = /* @__PURE__ */ new Map();
      answered = /* @__PURE__ */ new Set();
      text = (value, max) => typeof value === "string" ? value.slice(0, max) : "";
      ORDINAL_UNITS = ["first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth", "ninth"];
      ORDINAL_TEENS = ["tenth", "eleventh", "twelfth", "thirteenth", "fourteenth", "fifteenth", "sixteenth", "seventeenth", "eighteenth", "nineteenth"];
      ORDINALS = [
        ...ORDINAL_UNITS,
        ...ORDINAL_TEENS,
        "twentieth",
        ...ORDINAL_UNITS.map((u) => `twenty ${u}`),
        "thirtieth"
      ];
    }
  });

  // src/pose-states.ts
  function poseMappingOf(C) {
    const m = C?.PoseMapping;
    if (m && typeof m === "object" && Object.keys(m).length) return { ...m };
    const out = {};
    for (const p of Array.isArray(C?.ActivePose) ? C.ActivePose : []) if (CATEGORY[p]) out[CATEGORY[p]] = p;
    return out;
  }
  function poseStatesOf(m) {
    const s = /* @__PURE__ */ new Set();
    const lower = m.BodyLower ?? "BaseLower";
    const upper = m.BodyUpper ?? "BaseUpper";
    const full = m.BodyFull;
    if (full === "AllFours") s.add("allfours");
    else if (full === "Hogtied") s.add("hogtied");
    else {
      s.add(lower === "Kneel" || lower === "KneelingSpread" ? "kneel" : "stand");
      if (lower === "Spread" || lower === "KneelingSpread") s.add("legs-spread");
      if (lower === "LegsClosed") s.add("legs-closed");
      if (upper === "OverTheHead") s.add("arms-up");
      else if (upper === "Yoked") s.add("arms-out");
      else if (upper === "BackBoxTie" || upper === "BackElbowTouch" || upper === "BackCuffs") s.add("arms-back");
      else s.add("arms-down");
    }
    return s;
  }
  function currentPoseStates() {
    return poseStatesOf(poseMappingOf(typeof Player === "undefined" ? null : Player));
  }
  var CATEGORY;
  var init_pose_states = __esm({
    "src/pose-states.ts"() {
      CATEGORY = {
        BaseUpper: "BodyUpper",
        Yoked: "BodyUpper",
        OverTheHead: "BodyUpper",
        BackBoxTie: "BodyUpper",
        BackElbowTouch: "BodyUpper",
        BackCuffs: "BodyUpper",
        BaseLower: "BodyLower",
        Kneel: "BodyLower",
        KneelingSpread: "BodyLower",
        LegsClosed: "BodyLower",
        Spread: "BodyLower",
        AllFours: "BodyFull",
        Hogtied: "BodyFull",
        Suspension: "BodyAddon",
        TapedHands: "BodyHands"
      };
    }
  });

  // src/phantom.ts
  function phantomZone(word) {
    return BODY_PARTS[word]?.[0] ?? EXTRA_ZONES[word] ?? null;
  }
  function matchPhantomTouch(content) {
    const text2 = content.toLowerCase().replace(/[‘’ʼ']/g, "").replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
    const m = LEAD.exec(text2);
    if (!m) return null;
    const rest = m[1].split(/\s(?:and|then|but|while|as)\s(?=you\b|your\b)/)[0];
    if (NEGATED.test(rest)) return null;
    if (/\bbetween your (?:legs|thighs)\b/.test(rest)) {
      const toucherOnly = rest.replace(/\bbetween your (?:legs|thighs)\b/, " ");
      const n = NOUNS.find(([re]) => re.test(toucherOnly));
      if (!n) return null;
      const v = VERBS.find(([re]) => re.test(rest));
      return { activity: v && n[1] === "Caress" ? v[1] : n[1], part: "crotch" };
    }
    if (/^your\b/.test(rest)) return null;
    const toucher = rest.replace(/\byour [a-z]+\b/g, " ");
    const noun = NOUNS.find(([re]) => re.test(toucher));
    if (!noun) return null;
    const verb = VERBS.find(([re]) => re.test(rest));
    if (!PLACE.test(rest) && !ALL_OVER.test(rest) && !verb && !STROKE.test(rest)) return null;
    const activity = verb && (noun[1] === "Caress" || verb[1] === "Pull") ? verb[1] : noun[1];
    if (ALL_OVER.test(rest)) return { activity, part: "all" };
    const words = /\byour ([a-z]+)\b/g;
    let w;
    while (w = words.exec(rest)) {
      const word = w[1];
      if (phantomZone(word)) return { activity, part: word };
      if (phantomZone(`${word}s`)) return { activity, part: `${word}s` };
    }
    return { activity, part: "" };
  }
  function phantomActionId(t) {
    return `${PHANTOM_PREFIX}${t.activity}:${t.part}`;
  }
  function parsePhantomId(id) {
    if (!id.startsWith(PHANTOM_PREFIX)) return null;
    const [activity, part = ""] = id.slice(PHANTOM_PREFIX.length).split(":");
    return activity ? { activity, part } : null;
  }
  function describePhantom(t) {
    if (t.part === "all") return t.activity === "Caress" ? "you feel hands all over you" : `you feel ${VERB_WORDS[t.activity] ?? "a touch on"} you, all over`;
    return `you feel ${VERB_WORDS[t.activity] ?? "a touch on"} your ${t.part || DEFAULT_PART[t.activity] || "skin"}`;
  }
  function phantomLine(t, rnd = Math.random) {
    if (t.part === "all") {
      return pick2(
        [
          "Hands are everywhere at once: your neck, your waist, your thighs, and nobody is there.",
          "Unseen hands roam all over you, slow and sure, as if they own you.",
          "You are touched all over, everywhere at once, by no one at all."
        ],
        rnd
      );
    }
    const p = t.part || DEFAULT_PART[t.activity] || "skin";
    const lines = {
      Caress: [`A warm hand slides slowly along your ${p}.`, `Fingertips trace your ${p}, light as breath, and nobody is there.`, `Someone's palm rests on your ${p}, warm and certain.`],
      Kiss: [`Soft lips press to your ${p}.`, `A slow kiss lands on your ${p}, from nowhere.`],
      Lick: [`A warm tongue drags slowly across your ${p}.`],
      Bite: [`Teeth graze your ${p}, just hard enough.`],
      Spank: [`A sharp smack lands on your ${p}, and the sting blooms.`],
      Slap: [`A slap stings your ${p}.`],
      Pinch: [`Fingers pinch your ${p}, sharp and sudden.`],
      Scratch: [`Nails drag slowly down your ${p}.`],
      Tickle: [`Fingers dance over your ${p}, tickling, and you can't squirm away from no one.`],
      Grope: [`A hand squeezes your ${p}, greedy and sure.`],
      Pull: [`A hand closes in your hair and tugs.`]
    };
    return pick2(lines[t.activity] ?? lines.Caress, rnd);
  }
  function feelPhantom(t, rnd = Math.random, now = Date.now()) {
    if (isNumb()) {
      tellPlayer("Something reaches for you and lands on nothing at all.");
      log(`phantom ${t.activity}:${t.part}: numb`);
      return "numb";
    }
    tellPlayer(phantomLine(t, rnd));
    const zones = t.part === "all" ? ALL_ZONES : [phantomZone(t.part || DEFAULT_PART[t.activity] || "") ?? "ItemTorso"];
    const active2 = Player?.ArousalSettings?.Active;
    const arousal = (active2 === "Hybrid" || active2 === "Automatic") && typeof ActivityEffect === "function";
    if (arousal) {
      for (const zone of t.part === "all" ? [pick2(zones, rnd), pick2(zones, rnd), pick2(zones, rnd)] : zones) {
        try {
          ActivityEffect(Player, Player, t.activity, zone, 1);
        } catch (err) {
          log(`phantom ActivityEffect failed on ${zone}:`, err);
        }
      }
    }
    if (now - lastRoomAt >= ROOM_GAP_MS && Math.floor(rnd() * ROOM_CHANCE) === 0) {
      lastRoomAt = now;
      tellRoom(fillTokens(pick2(ROOM_LINES, rnd)));
    }
    log(`phantom ${t.activity}:${t.part}${arousal ? "" : " (no arousal)"}`);
    return arousal ? "felt" : "no-arousal";
  }
  var PHANTOM_PREFIX, NOUNS, VERBS, LEAD, NEGATED, PLACE, STROKE, ALL_OVER, DEFAULT_PART, EXTRA_ZONES, ALL_ZONES, VERB_WORDS, pick2, ROOM_LINES, ROOM_CHANCE, ROOM_GAP_MS, lastRoomAt;
  var init_phantom = __esm({
    "src/phantom.ts"() {
      init_log();
      init_selftouch();
      init_suppression();
      init_notify();
      PHANTOM_PREFIX = "feel:";
      NOUNS = [
        [/\b(?:lips|kiss|kisses|mouth)\b/, "Kiss"],
        [/\b(?:tongue|lick|licks)\b/, "Lick"],
        [/\b(?:teeth|bite|bites|nip)\b/, "Bite"],
        [/\b(?:spank|smack|swat)\b/, "Spank"],
        [/\b(?:slap)\b/, "Slap"],
        [/\b(?:pinch)\b/, "Pinch"],
        [/\b(?:nails|scratch)\b/, "Scratch"],
        [/\b(?:hand|hands|palm|palms|finger|fingers|fingertips|touch|touches|caress|caresses|someone|somebody|something)\b/, "Caress"]
      ];
      VERBS = [
        [/\b(?:grope|gropes|groping|squeeze|squeezes|squeezing|fondle|fondles|fondling|grab|grabs|grabbing|knead|kneads)\b/, "Grope"],
        [/\b(?:pinch|pinches|pinching|twist|twists|tweak|tweaks)\b/, "Pinch"],
        [/\b(?:spank|spanks|spanking|smack|smacks|swat|swats)\b/, "Spank"],
        [/\b(?:slap|slaps|slapping)\b/, "Slap"],
        [/\b(?:tickle|tickles|tickling)\b/, "Tickle"],
        [/\b(?:scratch|scratches|scratching|rake|rakes)\b/, "Scratch"],
        [/\b(?:tug|tugs|tugging|pull|pulls|pulling|yank|yanks)\b(?=.*\bhair\b)/, "Pull"],
        [/\b(?:kiss|kisses|kissing)\b/, "Kiss"],
        [/\b(?:lick|licks|licking)\b/, "Lick"],
        [/\b(?:bite|bites|biting|nibble|nibbles|nibbling)\b/, "Bite"]
      ];
      LEAD = /\byou (?:can |will |suddenly |slowly |begin to |start to |now )?feel (.+)$/;
      NEGATED = /\b(?:not|never|nothing|no|nobody|cannot|stop)\b/;
      PLACE = /\b(?:on|against|over|along|across|between|around|up|down|in|inside|at|under|through|behind) (?:you|your)\b/;
      STROKE = /\b(?:strokes?|stroking|brush(?:es)?|slides?|runs?|traces?|rubs?|caress(?:es)?|massages?)\b/;
      ALL_OVER = /\b(?:all over (?:you|your body)|everywhere|all of you)\b/;
      DEFAULT_PART = {
        Caress: "thighs",
        Kiss: "neck",
        Lick: "neck",
        Bite: "neck",
        Spank: "butt",
        Slap: "butt",
        Pinch: "butt",
        Scratch: "back",
        Tickle: "ribs",
        Grope: "breasts",
        Pull: "hair"
      };
      EXTRA_ZONES = { back: "ItemTorso", thigh: "ItemLegs", hand: "ItemHands", arm: "ItemArms", foot: "ItemBoots", hip: "ItemPelvis", shoulder: "ItemArms", cheek: "ItemHead", cheeks: "ItemHead", skin: "ItemTorso", body: "ItemTorso" };
      ALL_ZONES = ["ItemNeck", "ItemArms", "ItemTorso", "ItemLegs", "ItemBreast", "ItemButt"];
      VERB_WORDS = {
        Caress: "a hand on",
        Kiss: "lips on",
        Lick: "a tongue on",
        Bite: "teeth on",
        Spank: "a spank on",
        Slap: "a slap on",
        Pinch: "a pinch on",
        Scratch: "nails on",
        Tickle: "fingers tickling",
        Grope: "a hand squeezing",
        Pull: "a tug on"
      };
      pick2 = (list, rnd) => list[Math.floor(rnd() * list.length) % list.length];
      ROOM_LINES = [
        "{name} shivers, though nobody is touching {them}.",
        "{name} squirms and bites {their} lip.",
        "{name} gasps softly at nothing.",
        "{name} shifts, as if someone had brushed against {them}."
      ];
      ROOM_CHANCE = 3;
      ROOM_GAP_MS = 3 * 6e4;
      lastRoomAt = -Infinity;
    }
  });

  // src/triggers.ts
  function tellHypnotist(hypnotistId, text2) {
    if (heldNotes) heldNotes.push({ id: hypnotistId, text: text2 });
    else sendHiddenMessage({ type: "trigger-status", text: text2 }, hypnotistId);
  }
  function tellHypnotistWithList(hypnotistId, text2) {
    if (heldNotes) heldNotes.push({ id: hypnotistId, text: text2, list: true });
    else sendHiddenMessage({ type: "trigger-status", text: text2, planted: plantedEntriesFor(hypnotistId) }, hypnotistId);
  }
  function holdHypnotistNotes() {
    heldNotes = [];
  }
  function takeHeldNotes() {
    const held = heldNotes ?? [];
    heldNotes = null;
    return held;
  }
  function sendHeldNotes(notes) {
    for (const n of notes) (n.list ? tellHypnotistWithList : tellHypnotist)(n.id, n.text);
  }
  function installTriggers() {
    registerHiddenHandler("trigger-status", (sender, message) => {
      const text2 = typeof message.text === "string" ? message.text : "";
      const shown = text2.replace(/^\[(?:trigger|trance)\]\s*/, "");
      if (shown) tellPlayer(shown);
      if (message.planted !== void 0) receivePlanted(sender, nameOrNumber(characterFor4(sender), sender), message.planted);
    });
    registerHiddenHandler("test-age", (sender, message) => {
      const days = Number(message.days ?? 1);
      const index = message.index == null ? void 0 : Number(message.index);
      const result = ageTriggers(days, index);
      if (result.refusal) {
        tellHypnotist(sender, `[trigger] Aging refused \u2014 ${result.refusal}.`);
        return;
      }
      tellHypnotist(
        sender,
        `[trigger] Aged ${result.aged} trigger(s) by ${days} day(s). ${result.lines.join("  |  ")}`
      );
      const who = nameOrNumber(characterFor4(sender), sender);
      tellPlayer(`TESTING: ${who} aged ${result.aged} trigger(s) by ${days} day(s).`);
      result.lines.forEach(tellPlayer);
    });
  }
  function triggerStrength(t) {
    if (t.plantedDepth <= 0) return 0;
    if (isExpired(t)) return 0;
    const perDay = decayPerDayFor(t);
    if (perDay <= 0) return t.plantedDepth;
    const creditFraction = Math.min((t.firings ?? 0) * FIRING_CREDIT_FRACTION, MAX_FIRING_CREDIT_FRACTION);
    const days = Math.max(0, (Date.now() - t.reinforcedAt) / 864e5 - creditFraction * lifeDays(t.plantedDepth, perDay));
    return Math.max(0, Math.round(t.plantedDepth - perDay * days * (1 + days / DECAY_GRACE_DAYS)));
  }
  function lifeDays(strength, perDay) {
    if (perDay <= 0 || strength <= 0) return Infinity;
    return DECAY_GRACE_DAYS / 2 * (Math.sqrt(1 + 4 * strength / (perDay * DECAY_GRACE_DAYS)) - 1);
  }
  function describeDuration(days) {
    if (!Number.isFinite(days)) return "never";
    const hours = days * 24;
    if (hours < 1) return `${Math.max(1, Math.round(hours * 60))} minutes`;
    if (hours < 36) return `${Math.round(hours)} hours`;
    return `${days < 10 ? days.toFixed(1) : Math.round(days)} days`;
  }
  function describeDecayPace(rate = getTriggerDecayRate()) {
    const perDay = (TRIGGER_DECAY_PER_DAY[rate] ?? 0) * TIER_HOLD.deep;
    if (perDay <= 0) return "never \u2014 planted triggers stay until they are forgotten";
    return `a Deep planting fades away in about ${describeDuration(lifeDays(60, perDay))}, unused and unreinforced`;
  }
  function decayLifetimeText(rate = getTriggerDecayRate()) {
    const perDay = (TRIGGER_DECAY_PER_DAY[rate] ?? 0) * TIER_HOLD.deep;
    if (perDay <= 0) return "A planted trigger stays until it is forgotten.";
    return `A Deep planting lasts about ${describeDuration(lifeDays(60, perDay))} if it is never used.`;
  }
  function decayPerDayFor(t) {
    if (t.plantedChemical) return CHEMICAL_DECAY_PER_DAY;
    const base = TRIGGER_DECAY_PER_DAY[getTriggerDecayRate()] ?? 0;
    return base * (TIER_HOLD[tierOf(t.plantedDepth)] ?? 1);
  }
  function triggerIsGone(t, isHolding) {
    return (!!t.spent || triggerStrength(t) <= 0) && !isHolding(t);
  }
  function pruneFadedTriggers(isHolding) {
    const all = listTriggers();
    const dead = all.filter((t) => triggerIsGone(t, isHolding));
    if (!dead.length) return 0;
    for (const t of dead) {
      const why = t.spent ? "was used up" : isExpired(t) ? "has expired" : "has faded away entirely";
      log(`trigger "${t.phrase}" ${why} (planted ${t.plantedDepth}, by ${t.installedByName})`);
      forgetTrigger(t.key);
    }
    return dead.length;
  }
  function isExpired(t, now = Date.now()) {
    return typeof t.expiresAt === "number" && now >= t.expiresAt;
  }
  function triggerCanFire(t) {
    return !t.spent && !isExpired(t);
  }
  function markSpent(t, holding) {
    if (!t.oneShot) return;
    t.spent = true;
    if (holding) {
      updateTriggers();
      log(`one-shot trigger "${t.phrase}" is spent; kept until it lets go`);
      return;
    }
    forgetTrigger(t.key);
    log(`one-shot trigger "${t.phrase}" is spent and gone`);
  }
  function forgetIfSpent(t) {
    if (!t.spent) return;
    forgetTrigger(t.key);
    log(`one-shot trigger "${t.phrase}" let go and is gone`);
  }
  function phraseMatches(t, normalisedText) {
    if (!t.phrase) return false;
    if (!(t.strict || getFeatures().strictTriggerMatch)) return normalisedText.includes(t.phrase);
    return ` ${normalisedText} `.includes(` ${t.phrase} `);
  }
  function describeSpan(ms) {
    const minutes = Math.max(1, Math.round(ms / 6e4));
    if (minutes < 120) return `${minutes} minute${minutes === 1 ? "" : "s"}`;
    const hours = Math.round(minutes / 60);
    if (hours < 48) return `${hours} hours`;
    return `${Math.round(hours / 24)} days`;
  }
  function describeOptions(t) {
    const parts = [];
    if (t.spent) parts.push("used up, letting go");
    else if (t.oneShot) parts.push("works once");
    if (typeof t.expiresAt === "number") {
      const left = t.expiresAt - Date.now();
      parts.push(left > 0 ? `ends in ${describeSpan(left)}` : "expired");
    }
    if (t.strict) parts.push("whole words only");
    if (t.scope) parts.push(`fired by: ${scopeLabel2(effectiveScope(t))}`);
    return parts.join(", ");
  }
  function describeStrength(t) {
    const now = triggerStrength(t);
    const label = tierLabel(tierOf(now));
    if (isExpired(t)) return "expired";
    if (now <= 0) return "faded away";
    if (now < TRIGGER_GHOST_THRESHOLD) return `a vague pull only (${now})`;
    if (now >= t.plantedDepth) return `full strength (${now}, ${label})`;
    return `${now}/${t.plantedDepth} \u2014 reaches ${label}`;
  }
  function reinforceTriggersBy(hypnotistId) {
    const mine = listTriggers().filter((t) => t.installedBy === hypnotistId);
    if (!mine.length) return 0;
    for (const t of mine) {
      t.reinforcedAt = Date.now();
      t.firings = 0;
    }
    updateTriggers();
    log(`reinforced ${mine.length} trigger(s) for ${hypnotistId}`);
    return mine.length;
  }
  function noteTriggerFired(t) {
    t.firings = (t.firings ?? 0) + 1;
    updateTriggers();
  }
  function ageTriggers(days, index) {
    const refuse2 = (why) => ({ refusal: why, lines: [], aged: 0 });
    if (!isTestingMode()) return refuse2("not available outside the testing room");
    if (!Number.isFinite(days) || days === 0) {
      return refuse2("give a number of days to age by \u2014 1, 0.5, or a negative number to wind it back");
    }
    const all = listTriggers();
    if (!all.length) return refuse2("no triggers planted");
    if (index !== void 0 && (!Number.isInteger(index) || index < 1 || index > all.length)) {
      return refuse2(`no trigger ${index} \u2014 you have ${all.length}. See /echs triggers for the numbering`);
    }
    const chosen = index === void 0 ? all.slice() : [all[index - 1]];
    const lines = [];
    for (const t of chosen) {
      const before = describeStrength(t);
      t.reinforcedAt = Math.min(Date.now(), t.reinforcedAt - days * 864e5);
      lines.push(`${all.indexOf(t) + 1}. by ${t.installedByName}: ${before} -> ${describeStrength(t)}`);
    }
    updateTriggers();
    log(`TESTING: aged ${chosen.length} trigger(s) by ${days} day(s)`);
    return { refusal: null, lines, aged: chosen.length };
  }
  function describeConditionFor(c, installerId, subject) {
    const verbWake = subject === "they" ? "they wake" : "you wake";
    if (c.fireOn === "wake") return c.delayMs ? `${describeSpan(c.delayMs)} after ${verbWake}` : `the moment ${verbWake}`;
    const who = c.watchName === "*" ? "anyone" : c.watchMember === installerId ? subject === "they" ? "you" : "the one who set it" : c.watchName ? c.watchName.replace(/(^|\s)([a-z])/g, (_m, sp, ch) => sp + ch.toUpperCase()) : "someone";
    if (c.fireOn === "act") {
      const act = compulsionAct(c.act);
      if (act?.pose && c.watchName === "*") {
        const gatedPose = c.gate ? subject === "they" ? `, while "${c.gate}" is on` : ", while one of your triggers is on" : "";
        const self = subject === "they" ? act.pose.self.replace(/\byou\b/g, "they").replace(/\byour\b/g, "their") : act.pose.self;
        return `when ${self}${gatedPose}`;
      }
      const plural = c.watchName !== "*" && c.watchMember === installerId && subject === "they";
      const words = act ? plural ? act.base : act.label : "does something to you";
      const gated2 = c.gate ? subject === "they" ? `, while "${c.gate}" is on` : ", while one of your triggers is on" : "";
      return `when ${who} ${subject === "they" ? words.replace(/\byou\b/, "them").replace(/\byour\b/, "their") : words}${gated2}`;
    }
    const gated = c.gate ? subject === "they" ? `, while "${c.gate}" is on` : ", while one of your triggers is on" : "";
    return (c.fireOn === "arrive" ? `when ${who} comes in` : `when ${who} speaks`) + gated;
  }
  function describeCondition(t) {
    if (!t.fireOn) return null;
    const base = describeConditionFor(t, t.installedBy, "you");
    if (t.fireOn === "wake" && t.dueAt) {
      const left = t.dueAt - Date.now();
      return left > 0 ? `${base} \u2014 due in ${describeSpan(left)}` : `${base} \u2014 due now`;
    }
    return base;
  }
  function recordingLabel() {
    if (!recording) return "";
    return recording.condition ? `the compulsion (${describeConditionFor(recording.condition, recording.hypnotistId, "they")})` : `"${recording.phrase}"`;
  }
  function isRecording() {
    return recording !== null;
  }
  function recordingPhrase() {
    return recording?.phrase || null;
  }
  function cancelRecording() {
    recording = null;
  }
  function dueCompulsions(now = Date.now()) {
    return listTriggers().filter((t) => t.fireOn === "wake" && !!t.dueAt && t.dueAt <= now && triggerCanFire(t));
  }
  function nameKey(s) {
    return String(s ?? "").toLowerCase().replace(/[^a-z]+/g, " ").trim();
  }
  function compulsionsFor(event, member, activity = "", isOn = () => false) {
    const self = member === Player?.MemberNumber;
    if (self && event !== "act") return [];
    const C = characterFor4(member);
    const names = [nameKey(C?.Name), nameKey(C?.Nickname)].filter(Boolean);
    const all = listTriggers();
    return all.filter((t) => {
      if (t.fireOn !== event || !triggerCanFire(t)) return false;
      if (self && !(t.watchName === "*" && (compulsionAct(t.act)?.clothes || compulsionAct(t.act)?.items || compulsionAct(t.act)?.pose))) return false;
      if (t.gate) {
        const word = all.find((p) => isReactionOf(t, p));
        if (!word || !isOn(word)) return false;
      }
      if (event === "act" && !actMatches(t.act, activity)) return false;
      if (t.watchName === "*") return true;
      if (t.watchMember === member) return true;
      return !!t.watchName && names.includes(t.watchName);
    });
  }
  function resolveWatch(said, installerId) {
    const word = nameKey(said);
    if (!word) return null;
    if (["anyone", "anybody", "someone", "somebody", "everyone", "everybody"].includes(word)) return { watchName: "*" };
    if (word === "i" || word === "me") {
      return { watchName: nameKey(displayNameOf(characterFor4(installerId))) || "the hypnotist", watchMember: installerId };
    }
    if (["you", "he", "she", "they", "it", "that", "this", "we", "him", "her", "them", "the", "a"].includes(word)) return null;
    const inRoom3 = (typeof ChatRoomCharacter !== "undefined" ? ChatRoomCharacter : []).find(
      (c) => c?.MemberNumber !== Player?.MemberNumber && (nameKey(c?.Name) === word || nameKey(c?.Nickname) === word)
    );
    return inRoom3 ? { watchName: word, watchMember: inRoom3.MemberNumber } : { watchName: word };
  }
  function describeRecording() {
    if (!recording) return "not recording a trigger";
    const reactions = recording.reactions?.length ? `; ${recording.reactions.length} reaction(s)` : "";
    return `recording ${recordingLabel()} \u2014 ${recording.actions.length} action(s): ${recording.actions.join(", ") || "none yet"}${reactions}`;
  }
  function isRecordingWord() {
    return !!recording && !recording.condition;
  }
  function recordedActionCount() {
    return recording?.actions.length ?? 0;
  }
  function addReaction(condition, from) {
    if (!recording || recording.condition) return null;
    const actions = recording.actions.splice(from);
    if (!actions.length) return null;
    (recording.reactions ?? (recording.reactions = [])).push({ condition, actions });
    tellHypnotist(
      recording.hypnotistId,
      `[trigger] Added a reaction to "${recording.phrase}": ${describeConditionFor(condition, recording.hypnotistId, "they")}, ${actions.join(", ")}. It works every time, but only while "${recording.phrase}" holds them.`
    );
    return "Something in you waits to be switched on.";
  }
  function applyRecordingOption(option) {
    if (!recording) return null;
    let noted;
    switch (option.kind) {
      case "once":
        recording.oneShot = option.value;
        noted = option.value ? "it will work once, then be gone" : "it will work every time";
        break;
      case "lifespan":
        if (option.ms <= 0) {
          recording.lifespanMs = void 0;
          noted = "no time limit of its own (decay still applies)";
        } else {
          recording.lifespanMs = Math.min(option.ms, MAX_REQUESTED_LIFESPAN_MS);
          noted = `it will last ${describeSpan(recording.lifespanMs)}`;
        }
        break;
      case "scope":
        recording.scope = option.scope;
        noted = `who can fire it: ${scopeLabel2(option.scope)}`;
        break;
      case "strict":
        recording.strict = option.value || void 0;
        noted = option.value ? "only the whole words will fire it" : "it fires anywhere in a line";
        break;
      case "whileWorn": {
        const act = compulsionAct(recording.condition?.act);
        if (act?.pose) {
          if (!act.pose.states.length) {
            noted = '"whenever you move" has no pose to stay in, so holding while it lasts is ignored; name the pose (kneel, raise your arms\u2026)';
            break;
          }
          recording.whileWorn = true;
          noted = `it holds while they stay that way (${act.pose.self.replace(/^you /, "").replace(/\byour\b/g, "their")}) and lets go when they move out of it; arousal repeats meanwhile (after 2, 2, 2, 5, then every 10 minutes) and orgasm too (5, 10, then every 20)`;
          break;
        }
        if (!act?.items && !act?.clothes) {
          noted = "holding while worn only works on an item, clothing or pose compulsion (gags you, takes your top off, you kneel\u2026), so it's ignored";
          break;
        }
        recording.whileWorn = true;
        const until = act.clothes?.dir === "off" ? "until that garment goes back on" : act.clothes ? "for as long as they wear that garment and lets go when it comes off" : "for as long as they wear the item and lets go when it comes off";
        noted = `it holds ${until}; arousal repeats meanwhile (after 2, 2, 2, 5, then every 10 minutes) and orgasm too (5, 10, then every 20)`;
        break;
      }
      case "noRemove": {
        if (!compulsionAct(recording.condition?.act)?.items) {
          noted = "they can be kept from taking off only an item a compulsion is about (gags you, ties your arms, plugs you\u2026), so it's ignored";
          break;
        }
        recording.whileWorn = true;
        recording.noRemove = true;
        noted = `they can't take the item off themselves while it holds (no removing, struggling out or swapping it); anyone else still can, and that lets it go. It holds while they wear it, as "holds while you wear it" does`;
        break;
      }
    }
    log(`trigger ${recordingLabel()} option: ${noted}`);
    tellHypnotist(recording.hypnotistId, `[trigger] Noted for ${recordingLabel()}: ${noted}.`);
    return "The shape of it shifts, just slightly.";
  }
  function collisionRateLimited() {
    const now = Date.now();
    if (now - collisionWindowStart > COLLISION_WINDOW_MS) {
      collisionWindowStart = now;
      collisionRefusalCount = 0;
    }
    collisionRefusalCount++;
    return collisionRefusalCount > COLLISION_REFUSAL_CAP;
  }
  function phraseAvailability(sender, phrase, isHolding) {
    const existing = listTriggers().filter((t) => !t.fireOn && !!t.phrase);
    const exact = existing.find((t) => t.phrase === phrase);
    if (exact) {
      if (exact.installedBy === sender) {
        if (isHolding(exact)) {
          return `[trigger] "${phrase}" is one of yours and is holding her right now \u2014 it can't be replaced until it lets go (she can wake or safeword to clear it).`;
        }
        return null;
      }
      if (currentDepthEarned() <= exact.plantedDepth) {
        return collisionRateLimited() ? COLLISION_FLAT : "[trigger] Refused \u2014 you are not deep enough with her to take that word.";
      }
      if (isHolding(exact)) {
        return "[trigger] Refused \u2014 that word is holding her right now and can't be replaced until it lets go.";
      }
      return null;
    }
    const overlap = existing.filter((t) => phrase.includes(t.phrase) || t.phrase.includes(phrase));
    if (!overlap.length) return null;
    const own = overlap.find((t) => t.installedBy === sender);
    if (own) {
      return `[trigger] Your own "${own.phrase}" already overlaps this \u2014 pick a word that doesn't run into it.`;
    }
    return collisionRateLimited() ? COLLISION_FLAT : COLLISION_VAGUE;
  }
  function renameRecording(sender, phrase, isHolding = () => false) {
    if (!recording) return;
    if (recording.condition) {
      tellHypnotist(
        recording.hypnotistId,
        `[trigger] You are setting up ${recordingLabel()} \u2014 say "remember trigger" to keep it, or "forget the trigger", before starting another.`
      );
      return;
    }
    if (phrase.length < MIN_PHRASE_LENGTH) {
      tellHypnotist(
        recording.hypnotistId,
        `[trigger] "${phrase}" is too short; a trigger phrase must be at least ${MIN_PHRASE_LENGTH} characters. Kept ${recordingLabel()}.`
      );
      return;
    }
    const refusal = phraseAvailability(sender, phrase, isHolding);
    if (refusal) {
      tellHypnotist(recording.hypnotistId, `${refusal} Kept ${recordingLabel()}.`);
      return;
    }
    const old = recording.phrase;
    recording.phrase = phrase;
    log(`trigger recording renamed "${old}" -> "${phrase}"`);
    const kept = recording.actions.length;
    tellHypnotist(recording.hypnotistId, `[trigger] Renamed to "${phrase}"; ${kept === 1 ? "its 1 suggestion is" : `its ${kept} suggestions are`} kept.`);
  }
  function beginRecording(hypnotistId, hypnotistName2, phrase, isHolding = () => false, condition) {
    const refuse2 = (why) => {
      tellHypnotist(hypnotistId, why);
      return "";
    };
    if (condition) phrase = "";
    const features = getFeatures();
    if (!features.hypnoEnabled) {
      log("trigger plant refused: hypnoEnabled off");
      return refuse2("[trigger] Refused \u2014 they have not enabled Hypnosis.");
    }
    if (!features.triggerControl) {
      log("trigger plant refused: triggerControl not granted");
      return refuse2('[trigger] Refused \u2014 they have not enabled "Triggers" in their Hypnosis Add-on settings.');
    }
    const refusal = depthRefusal("triggerControl");
    if (refusal) {
      log(`trigger plant refused: ${refusal}`);
      return refuse2(`[trigger] Refused \u2014 planting a trigger ${refusal}.${deeperHint("triggerControl")}`);
    }
    if (!condition && phrase.length < MIN_PHRASE_LENGTH) {
      return refuse2(`[trigger] Refused \u2014 "${phrase}" is too short; a trigger phrase must be at least ${MIN_PHRASE_LENGTH} characters.`);
    }
    const plantedChemical = !depthAllows("triggerControl", currentDepthEarned(), currentDepthEarned());
    const plantedDepth = plantedChemical ? currentDepth() : currentDepthEarned();
    if (plantedDepth < TRIGGER_GHOST_THRESHOLD) {
      log(`trigger plant refused: would be born a ghost at depth ${plantedDepth}`);
      return refuse2(
        `[trigger] Refused \u2014 at this depth a trigger is too faint to ever fire (it would be a ghost). ` + (plantedChemical ? "Take them deeper first." : "It would be planted at their earned depth, so going deeper will not help: that takes more trust and a new induction.")
      );
    }
    const unavailable = condition ? null : phraseAvailability(hypnotistId, phrase, isHolding);
    if (unavailable) {
      log(`trigger plant refused: phrase "${phrase}" is unavailable`);
      return refuse2(unavailable);
    }
    recording = {
      hypnotistId,
      hypnotistName: hypnotistName2,
      phrase,
      actions: [],
      plantedDepth,
      plantedChemical,
      condition
    };
    log(`recording ${recordingLabel()} for ${hypnotistName2}`);
    tellHypnotist(
      hypnotistId,
      `[trigger] Recording ${recordingLabel()}: say what it does, then "remember trigger" (or "forget the trigger" to cancel).`
    );
    return "Something is being set aside in you. You let it happen.";
  }
  function sayActionId(text2, times) {
    const n = Math.max(1, Math.min(MAX_SAY_TIMES, Math.round(times) || 1));
    return `${SAY_PREFIX}${n}:${text2.slice(0, MAX_SAY_LENGTH)}`;
  }
  function parseSayAction(id) {
    if (!id.startsWith(SAY_PREFIX)) return null;
    const rest = id.slice(SAY_PREFIX.length);
    const colon = rest.indexOf(":");
    if (colon < 0) return null;
    const times = Number(rest.slice(0, colon));
    const text2 = rest.slice(colon + 1);
    if (!text2 || !Number.isInteger(times) || times < 1) return null;
    return { times: Math.min(times, MAX_SAY_TIMES), text: text2 };
  }
  function recordAction(id) {
    if (!recording) return null;
    if (id.startsWith(SAY_PREFIX)) {
      if (!getFeatures().forcedSpeech) {
        tellHypnotist(recording.hypnotistId, '[trigger] Refused \u2014 they have not enabled "Made to Speak" in their settings.');
        return "Words gather in you, and go nowhere.";
      }
      const refusal = depthRefusal("forcedSpeech");
      if (refusal) {
        tellHypnotist(recording.hypnotistId, `[trigger] Refused \u2014 making them speak ${refusal}.`);
        return "Words gather in you, and go nowhere.";
      }
    }
    if (id === DROP_ACTION) {
      if (getDropMode() === "off") {
        tellHypnotist(recording.hypnotistId, '[trigger] Refused \u2014 they have not allowed "Drop triggers" on their Triggers tab.');
        return "Something reaches for a door in you that stays shut.";
      }
      if (recording.actions.includes(DROP_ACTION)) {
        tellHypnotist(recording.hypnotistId, "[trigger] Already recorded \u2014 this trigger drops them once per firing.");
        return "That is already there.";
      }
    }
    if (recording.actions.length >= MAX_ACTIONS) {
      log(`trigger action ignored \u2014 already at the ${MAX_ACTIONS} action cap`);
      tellHypnotist(recording.hypnotistId, `[trigger] Ignored \u2014 already at the ${MAX_ACTIONS} action limit.`);
      return "Nothing more will fit.";
    }
    recording.actions.push(id);
    log(`trigger ${recordingLabel()} now has ${recording.actions.length} action(s)`);
    tellHypnotist(
      recording.hypnotistId,
      `[trigger] Recorded for ${recordingLabel()}: ${describeAction(id)}.`
    );
    return "That settles into place, waiting.";
  }
  function commitRecording(isHolding = () => false) {
    if (!recording) return "";
    if (!recording.actions.length && !recording.reactions?.length) {
      tellHypnotist(recording.hypnotistId, `[trigger] Nothing was recorded for ${recordingLabel()}, so nothing was saved.`);
      recording = null;
      return "Whatever it was, it comes to nothing.";
    }
    const unavailable = recording.condition ? null : phraseAvailability(recording.hypnotistId, recording.phrase, isHolding);
    if (unavailable) {
      tellHypnotist(
        recording.hypnotistId,
        `${unavailable} Say a different trigger word to rename this one \u2014 the ${recording.actions.length} suggestion(s) you recorded are kept.`
      );
      return "";
    }
    const displaced = !recording.condition && listTriggers().some((t) => t.phrase === recording.phrase && t.installedBy !== recording.hypnotistId);
    const trigger = {
      phrase: recording.phrase,
      actions: recording.actions.slice(),
      installedBy: recording.hypnotistId,
      installedByName: recording.hypnotistName,
      installedAt: Date.now(),
      plantedDepth: recording.plantedDepth,
      plantedChemical: recording.plantedChemical,
      reinforcedAt: Date.now(),
      firings: 0,
      key: recording.phrase
    };
    const condition = recording.condition;
    if (condition) {
      trigger.key = `${condition.fireOn}:${recording.hypnotistId}:${trigger.installedAt}`;
      trigger.fireOn = condition.fireOn;
      if (condition.fireOn === "wake") trigger.delayMs = condition.delayMs ?? 0;
      if (condition.watchName !== void 0) trigger.watchName = condition.watchName;
      if (condition.watchMember !== void 0) trigger.watchMember = condition.watchMember;
      if (condition.act !== void 0) trigger.act = condition.act;
    }
    const isDrop = trigger.actions.includes(DROP_ACTION);
    if (recording.oneShot === true || !!condition && recording.oneShot !== false || isDrop && (recording.oneShot !== false || getDropMode() === "once")) {
      trigger.oneShot = true;
    }
    if (recording.strict) trigger.strict = true;
    const heldAct = compulsionAct(trigger.act);
    if (recording.whileWorn && (heldAct?.items || heldAct?.clothes || heldAct?.pose?.states.length)) trigger.whileWorn = true;
    if (recording.noRemove && compulsionAct(trigger.act)?.items) trigger.noRemove = true;
    if (recording.scope) trigger.scope = recording.scope;
    const ceilingMs = getTriggerLifespan() * 6e4;
    const asked = recording.lifespanMs;
    const lifespan = ceilingMs > 0 ? Math.min(asked ?? Infinity, ceilingMs) : asked;
    if (lifespan) trigger.expiresAt = trigger.installedAt + lifespan;
    const notes = [];
    if (ceilingMs > 0 && (asked === void 0 || asked > ceilingMs)) {
      notes.push(`Her settings let a trigger live at most ${describeSpan(ceilingMs)}, so it ends then.`);
    }
    if (trigger.scope && scopeIsWider(trigger.scope, getTriggerScope())) {
      notes.push(`Her settings only allow "${scopeLabel2(getTriggerScope())}", so that is who can fire it.`);
    }
    if (isDrop && recording.oneShot === false && getDropMode() === "once") {
      notes.push("Her settings let a drop trigger work only once, so it will.");
    }
    if (getFeatures().strictTriggerMatch && !trigger.strict) {
      notes.push("Her settings make every trigger fire on the whole words only.");
    }
    const reactions = recording.condition ? [] : recording.reactions ?? [];
    const children = reactions.map((r, i) => {
      const child = {
        phrase: "",
        actions: r.actions.slice(),
        installedBy: trigger.installedBy,
        installedByName: trigger.installedByName,
        installedAt: trigger.installedAt,
        plantedDepth: trigger.plantedDepth,
        plantedChemical: trigger.plantedChemical,
        reinforcedAt: trigger.reinforcedAt,
        firings: 0,
        key: `react-${trigger.installedBy}-${trigger.installedAt}-${i}`,
        fireOn: r.condition.fireOn,
        gate: trigger.key
      };
      if (r.condition.watchName !== void 0) child.watchName = r.condition.watchName;
      if (r.condition.watchMember !== void 0) child.watchMember = r.condition.watchMember;
      if (r.condition.act !== void 0) child.act = r.condition.act;
      if (trigger.expiresAt) child.expiresAt = trigger.expiresAt;
      trigger.actions.push(`${REACT_PREFIX}${child.key}`);
      return child;
    });
    saveTrigger(trigger);
    for (const child of children) saveTrigger(child);
    const count = trigger.actions.length;
    const options = describeOptions(trigger);
    log(`trigger committed: ${recordingLabel()} (${count} actions${options ? `; ${options}` : ""}) by ${trigger.installedByName}`);
    tellHypnotistWithList(
      trigger.installedBy,
      // v1.16.39 (review F9): in words, not ids and a number ("SAVED … 1 action(s): kneel. Planted at 80").
      `[trigger] Saved ${recordingLabel()}: ${trigger.actions.map(describeAction).join("; ")}. Planted at ${tierLabel(tierOf(trigger.plantedDepth))} depth. ` + (options ? `Options: ${options}. ` : "") + (condition ? `It fires ${describeConditionFor(condition, trigger.installedBy, "they")}.` : `Saying it will now fire them, in or out of trance.`) + (notes.length ? ` ${notes.join(" ")}` : "")
    );
    recording = null;
    return displaced ? "Something already set aside in you comes loose \u2014 and something new settles into the space it leaves." : "It settles somewhere you won't think to look for it.";
  }
  function characterFor4(memberNumber) {
    return (typeof ChatRoomCharacter !== "undefined" ? ChatRoomCharacter : []).find(
      (c) => c?.MemberNumber === memberNumber
    );
  }
  function scopeLabel2(scope) {
    return TRIGGER_SCOPES.find((s) => s.key === scope)?.label ?? scope;
  }
  function scopeIsWider(a, b) {
    return TRIGGER_SCOPE_KEYS.indexOf(a) > TRIGGER_SCOPE_KEYS.indexOf(b);
  }
  function effectiveScope(t) {
    const global = getTriggerScope();
    if (!t.scope) return global;
    return scopeIsWider(t.scope, global) ? global : t.scope;
  }
  function speakerAllowedByScope(speaker, scope) {
    return allowedByLadder(speaker, scope);
  }
  function triggersFiredBy(speaker, normalisedText) {
    if (!normalisedText) return [];
    const matching = listTriggers().filter((t) => triggerCanFire(t) && phraseMatches(t, normalisedText));
    if (speaker === Player?.MemberNumber) return getFeatures().selfTrigger ? matching : [];
    return matching.filter((t) => t.installedBy === speaker || speakerAllowedByScope(speaker, effectiveScope(t)));
  }
  function triggersReleasableBy(speaker, normalisedText) {
    if (!normalisedText) return [];
    const matching = listTriggers().filter((t) => !t.fireOn && !!t.phrase && normalisedText.includes(t.phrase)).sort((a, b) => b.phrase.length - a.phrase.length);
    if (speaker === Player?.MemberNumber) return matching;
    return matching.filter((t) => t.installedBy === speaker || speakerAllowedByScope(speaker, effectiveScope(t)));
  }
  function triggersArmed() {
    const features = getFeatures();
    return features.hypnoEnabled && features.triggerControl;
  }
  function installerHasSession(trigger) {
    return isSessionActiveWith(trigger.installedBy);
  }
  var heldNotes, MIN_PHRASE_LENGTH, MAX_ACTIONS, TRIGGER_DECAY_PER_DAY, DECAY_GRACE_DAYS, TIER_HOLD, CHEMICAL_DECAY_PER_DAY, FIRING_CREDIT_FRACTION, MAX_FIRING_CREDIT_FRACTION, TRIGGER_GHOST_THRESHOLD, MAX_WAKE_DELAY_MS, MAX_REQUESTED_LIFESPAN_MS, recording, REACT_PREFIX, COLLISION_REFUSAL_CAP, COLLISION_WINDOW_MS, collisionRefusalCount, collisionWindowStart, COLLISION_FLAT, COLLISION_VAGUE, DROP_ACTION, SAY_PREFIX, MAX_SAY_TIMES, MAX_SAY_LENGTH, TRIGGER_SCOPES;
  var init_triggers = __esm({
    "src/triggers.ts"() {
      init_log();
      init_names();
      init_voice();
      init_notify();
      init_compulsion_acts();
      init_storage();
      init_session();
      init_ladder();
      init_depth();
      init_messaging();
      init_teardown();
      init_planted();
      heldNotes = null;
      MIN_PHRASE_LENGTH = 5;
      MAX_ACTIONS = 8;
      TRIGGER_DECAY_PER_DAY = {
        never: 0,
        veryslow: 5,
        slow: 15,
        typical: 40,
        fast: 90,
        veryfast: 300
      };
      DECAY_GRACE_DAYS = 14;
      TIER_HOLD = {
        drifting: 1,
        yielding: 0.8,
        entranced: 0.6,
        deep: 0.4,
        blank: 0.25
      };
      CHEMICAL_DECAY_PER_DAY = 150;
      FIRING_CREDIT_FRACTION = 0.06;
      MAX_FIRING_CREDIT_FRACTION = 0.5;
      TRIGGER_GHOST_THRESHOLD = 10;
      MAX_WAKE_DELAY_MS = 864e5;
      MAX_REQUESTED_LIFESPAN_MS = 30 * 864e5;
      recording = null;
      onTeardown(() => {
        if (recording) {
          log(`trance torn down mid-recording \u2014 abandoning ${recordingLabel()}`);
          recording = null;
        }
        const spent = listTriggers().filter((t) => t.spent);
        for (const t of spent) forgetTrigger(t.key);
        if (spent.length) log(`teardown removed ${spent.length} used-up trigger(s)`);
      });
      onWake((hypnotistId) => {
        if (hypnotistId == null) return;
        const now = Date.now();
        let armed = 0;
        for (const t of listTriggers()) {
          if (t.fireOn !== "wake" || t.dueAt || !triggerCanFire(t)) continue;
          t.dueAt = now + (t.delayMs ?? 0);
          armed++;
        }
        if (armed) {
          updateTriggers();
          log(`armed ${armed} wake compulsion(s) from ${hypnotistId}`);
        }
      });
      onTotalStop(() => {
        const wake = listTriggers().filter((t) => t.fireOn === "wake");
        for (const t of wake) forgetTrigger(t.key);
        if (wake.length) log(`total stop discarded ${wake.length} wake compulsion(s)`);
      });
      REACT_PREFIX = "react:";
      COLLISION_REFUSAL_CAP = 4;
      COLLISION_WINDOW_MS = 10 * 6e4;
      collisionRefusalCount = 0;
      collisionWindowStart = 0;
      COLLISION_FLAT = "[trigger] Refused \u2014 too many trigger attempts just now. Try again in a little while.";
      COLLISION_VAGUE = "[trigger] Refused \u2014 that phrase is too close to something already set aside in her. Choose a different, more distinctive word.";
      DROP_ACTION = "trance-drop";
      SAY_PREFIX = "say:";
      MAX_SAY_TIMES = 5;
      MAX_SAY_LENGTH = 200;
      TRIGGER_SCOPES = [
        { key: "hypnotist", label: "Hypnotist only" },
        { key: "owner", label: "Hypnotist and Owner" },
        { key: "lovers", label: "Hypnotist, Owner and Lovers" },
        { key: "friends", label: "Hypnotist, Owner, Lovers and friends" },
        { key: "whitelist", label: "Hypnotist, Owner, Lovers, friends and whitelist" },
        { key: "dominants", label: "Hypnotist, Owner, Lovers, friends, whitelist & Dominants" },
        { key: "notblack", label: "Hypnotist and everyone, except blacklist" },
        { key: "everyone", label: "Hypnotist and everyone, no exceptions" }
      ];
    }
  });

  // src/voice.ts
  function pulse() {
    if (!getFeatures().commandPulse) return;
    startCommandPulse(getPulseRgb());
  }
  function noteLanded(sender) {
    noteSuggestionLanded(sender);
    pulse();
  }
  function normalize(text2) {
    return text2.toLowerCase().replace(/[‘’ʼ]/g, "'").replace(/\bcan'?t\b/g, "cannot").replace(/\bcan not\b/g, "cannot").replace(/\bdon'?t\b/g, "do not").replace(/\bwon'?t\b/g, "will not").replace(/\bmustn'?t\b/g, "must not").replace(/\bdoesn'?t\b/g, "does not").replace(/\bisn'?t\b/g, "is not").replace(/\baren'?t\b/g, "are not").replace(/\byou'?re\b/g, "you are").replace(/\byou'?ve\b/g, "you have").replace(/\bur\b/g, "your").replace(/[^a-z\s]/g, " ").replace(/\s+/g, " ").trim();
  }
  function unstutter(content) {
    return String(content ?? "").replace(/(?<![\p{L}\p{N}'’-])(\p{L})(?:-\1)*-(?=\1)/giu, "");
  }
  function stripOOC(content) {
    const text2 = String(content ?? "");
    let kept = "";
    let depth = 0;
    for (const ch of text2) {
      if (ch === "(") {
        depth++;
        kept += " ";
      } else if (ch === ")" && depth > 0) {
        depth--;
      } else if (depth === 0) {
        kept += ch;
      }
    }
    const final = kept.replace(/\s+/g, " ").trim();
    return final.length ? final : null;
  }
  function applyArousal(level2) {
    if (!setArousalLevel(level2)) return "arousal-unavailable";
  }
  function applyUndress(count) {
    const liftedOwnFreeze = heldByUs("Freeze");
    const wasHeldFully = isHeldFully();
    if (liftedOwnFreeze) {
      removeEffect("Freeze");
      if (typeof CharacterLoadEffect === "function") CharacterLoadEffect(Player);
    }
    try {
      const result = undress(count);
      if (result.refusal === "already bare") return "undress-bare";
      if (result.refusal === "frozen") return "undress-frozen";
      if (result.refusal) return "undress-blocked";
      return count === 1 ? "undress" : "undress-all";
    } finally {
      if (liftedOwnFreeze) {
        applyEffect("Freeze");
        setHoldFully(wasHeldFully);
        if (typeof CharacterLoadEffect === "function") CharacterLoadEffect(Player);
      }
    }
  }
  function applyForcedOrgasm() {
    const liftedOwnDenial = orgasmDeniedByUs();
    if (liftedOwnDenial) setOrgasmDenied(false);
    try {
      const result = forceOrgasm();
      if (result === "unavailable") return "arousal-unavailable";
      if (result === "denied") return "orgasm-refused";
    } finally {
      if (liftedOwnDenial) setOrgasmDenied(true);
    }
  }
  function permissionReason(suggestion, features) {
    if (suggestion.release) return null;
    if (!features.hypnoEnabled) return "hypnoEnabled is off";
    if (!permitted(suggestion, features)) return `${suggestion.permission} isn't granted`;
    return null;
  }
  function blockedReason(suggestion, speaker, features) {
    const permission = permissionReason(suggestion, features);
    if (permission) return permission;
    if (suggestion.release) return null;
    const depthBlock = depthReason(suggestion, features);
    if (depthBlock) return depthBlock;
    return null;
  }
  function depthReason(suggestion, features) {
    const keys = (Array.isArray(suggestion.permission) ? suggestion.permission : [suggestion.permission]).filter(
      (k) => features[k]
    );
    if (!keys.length) return null;
    if (keys.some((k) => depthAllows(k))) return null;
    return depthRefusal(keys[0]);
  }
  function reachableCategories(keys, features) {
    const applied2 = [];
    const skipped = [];
    for (const key of keys) {
      if (!features[key]) skipped.push({ key, why: "not permitted" });
      else if (!depthAllows(key)) skipped.push({ key, why: depthRefusal(key) ?? "too shallow" });
      else applied2.push(key);
    }
    return { applied: applied2, skipped };
  }
  function permitted(suggestion, features) {
    const keys = Array.isArray(suggestion.permission) ? suggestion.permission : [suggestion.permission];
    return keys.some((k) => features[k]);
  }
  function releasesOf(suggestion) {
    const of = suggestion.releaseOf;
    return of === void 0 ? [] : Array.isArray(of) ? of : [of];
  }
  function applyPose(pose) {
    if (!setSuggestedPose(pose)) return "pose-blocked";
  }
  function poseSuggestion(id, pose, examples, patterns, unless) {
    return {
      id,
      examples,
      permission: "postureControl",
      patterns,
      unless,
      run: () => applyPose(pose),
      // Undo only while it is still this pose: a trigger's kneel must not also undo a spread said since.
      undo: () => clearSuggestedPose(poseGroupOf(pose) ?? "stance", pose)
    };
  }
  function applySight(level2) {
    const got = setSight(level2);
    if (got <= 0) {
      setSight(0);
      return "effect-failed";
    }
    if (got < level2) return "sight-capped";
  }
  function sightSuggestion(id, level2, examples, patterns) {
    return {
      id,
      examples,
      permission: "sightControl",
      patterns,
      run: () => applySight(level2),
      // Only while it is still this level: a trigger's dimming must not undo a blindness said since.
      undo: () => {
        if (getSight() === level2) setSight(0);
      }
    };
  }
  function applyFace(group, expression) {
    if (!setFace(group, expression)) return "face-blocked";
  }
  function faceSuggestion(id, group, expression, examples, patterns, unless) {
    return {
      id,
      examples,
      permission: "postureControl",
      patterns,
      unless,
      run: () => applyFace(group, expression),
      // Only while it is still this face: a trigger's smile must not undo a pout said since.
      undo: () => {
        clearFace(group, expression);
      }
    };
  }
  function isSelfReferential(text2) {
    return /^(i|we)\b/.test(text2) && !/\byou\b/.test(text2);
  }
  function mentionsAnyName(content, names) {
    const text2 = normalize(content);
    const cleaned = names.map((n) => normalize(String(n ?? ""))).filter((n) => n.length > 0);
    if (cleaned.length === 0) return false;
    return cleaned.some((n) => new RegExp(`\\b${n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`).test(text2));
  }
  function playerOwnNames() {
    return [Player?.Name, Player?.Nickname].filter(Boolean);
  }
  function asAddressed(inCharacter, whisperedToMe) {
    if (!whisperedToMe) return inCharacter;
    const names = playerOwnNames();
    if (!names.length || mentionsAnyName(inCharacter, names)) return inCharacter;
    return `${names[0]}, ${inCharacter}`;
  }
  function splitSegments(content, known) {
    const isName = (w) => known.has(bareWord(w));
    const isFiller = (w) => VOCATIVE_FILLER.has(bareWord(w));
    const out = [];
    for (const chunk of String(content ?? "").split(CLAUSE_SPLIT)) {
      const seg = chunk.trim();
      if (!seg) continue;
      let words = seg.split(/\s+/);
      while (words.length) {
        let i = 0;
        while (i < words.length && isFiller(words[i])) i++;
        const lead = [];
        while (i < words.length && isName(words[i])) lead.push(bareWord(words[i++]));
        let cut = -1;
        for (let j = i + 1; j < words.length; j++) {
          const before = bareWord(words[j - 1]);
          if (isName(words[j]) && !OBJECT_MARKERS.has(before) && !OBJECT_VERBS.has(before)) {
            cut = j;
            break;
          }
        }
        const end = cut === -1 ? words.length : cut;
        out.push({ lead, body: words.slice(i, end).join(" ") });
        if (cut === -1) break;
        words = words.slice(cut);
      }
    }
    return out;
  }
  function scopeToAddressee(content, mine, others2) {
    const clean = (list) => list.map((n) => bareWord(String(n ?? ""))).filter((n) => n.length > 0);
    const mineSet = new Set(clean(mine));
    const otherSet = new Set(clean(others2));
    for (const n of mineSet) otherSet.delete(n);
    if (mineSet.size === 0 || otherSet.size === 0) return { text: content, scoped: false, ambiguous: false };
    const known = /* @__PURE__ */ new Set([...mineSet, ...otherSet]);
    const segments = splitSegments(content, known);
    const namedOther = segments.some((s) => s.lead.some((n) => otherSet.has(n)));
    if (!namedOther) return { text: content, scoped: false, ambiguous: false };
    let current2 = [];
    let prevWasVocative = false;
    let namedMe = false;
    const owned = [];
    let pending4 = [];
    let justClaimed = [];
    for (const seg of segments) {
      if (seg.lead.some((n) => mineSet.has(n))) namedMe = true;
      if (!seg.body) {
        if (pending4.length) {
          for (const p of pending4) p.owner = [...seg.lead];
          justClaimed = pending4;
          pending4 = [];
          current2 = [];
        } else if (prevWasVocative && justClaimed.length) {
          for (const p of justClaimed) p.owner = [...p.owner, ...seg.lead];
        } else {
          current2 = prevWasVocative ? [...current2, ...seg.lead] : seg.lead;
          justClaimed = [];
        }
        prevWasVocative = true;
        continue;
      }
      prevWasVocative = false;
      justClaimed = [];
      if (seg.lead.length) current2 = seg.lead;
      const entry = { owner: [...current2], body: seg.body };
      owned.push(entry);
      if (!current2.length) pending4.push(entry);
    }
    const floating = owned.some((o) => o.owner.length === 0);
    const forMe = owned.filter((o) => o.owner.some((n) => mineSet.has(n)));
    if (floating) return { text: null, scoped: true, ambiguous: true };
    if (forMe.length) {
      const spoken = mine.map(String).find((n) => mineSet.has(bareWord(n))) ?? "";
      const body2 = forMe.map((o) => o.body).join(". ");
      return { text: `${spoken}, ${body2}`.trim(), scoped: true, ambiguous: false };
    }
    if (namedMe) return { text: null, scoped: true, ambiguous: true };
    return { text: null, scoped: true, ambiguous: false };
  }
  function otherRoomNames(speaker) {
    const mine = new Set(playerOwnNames().map((n) => bareWord(n)));
    const roster = Array.isArray(ChatRoomCharacter) ? ChatRoomCharacter : [];
    const names = [];
    for (const c of roster) {
      if (!c || c.MemberNumber === Player?.MemberNumber || c.MemberNumber === speaker) continue;
      for (const n of [c.Name, c.Nickname]) {
        if (typeof n === "string" && n.trim() && !mine.has(bareWord(n))) names.push(n);
      }
    }
    return names;
  }
  function matchSuggestion(content) {
    const text2 = normalize(content);
    if (!text2 || isSelfReferential(text2)) return null;
    for (const suggestion of SUGGESTIONS) {
      if (suggestion.unless?.some((p) => p.test(text2))) continue;
      if (suggestion.patterns.some((p) => p.test(text2))) return suggestion.id;
    }
    return null;
  }
  function matchBodyPartCommand(content) {
    const text2 = normalize(content);
    if (!text2 || isSelfReferential(text2)) return null;
    for (const re of SELF_RELEASE) if (re.test(text2)) return { word: "yourself", groups: [], block: false, all: true };
    for (const re of SELF_BLOCK) if (re.test(text2)) return { word: "yourself", groups: [], block: true, all: true };
    for (const [patterns, block] of [
      [PART_RELEASE, false],
      [PART_BLOCK, true]
    ]) {
      for (const re of patterns) {
        const m = re.exec(text2);
        const word = m?.[1];
        const groups = word ? BODY_PARTS[word] : void 0;
        if (groups) return { word, groups, block, all: false };
      }
    }
    return null;
  }
  function tierLabelFor(permission) {
    const keys = Array.isArray(permission) ? permission : [permission];
    const tiers = keys.map((k) => requiredDepth(k));
    const shallowest = Math.min(...tiers);
    return Number.isFinite(shallowest) ? tierLabel(tierOf(shallowest)) : void 0;
  }
  function suggestionHelp() {
    return SUGGESTIONS.map((s) => ({
      id: s.id,
      permission: Array.isArray(s.permission) ? s.permission.join(" / ") : String(s.permission),
      examples: s.examples,
      display: s.displayExamples ?? s.examples,
      release: !!s.release,
      instant: !!s.instant && !s.release,
      releaseOf: s.releaseOf === void 0 ? [] : Array.isArray(s.releaseOf) ? [...s.releaseOf] : [s.releaseOf],
      depthTier: s.release ? void 0 : tierLabelFor(s.permission)
    }));
  }
  function describeMatch(content) {
    const id = matchSuggestion(content);
    if (!id) return "no match";
    return mentionsAnyName(content, playerOwnNames()) ? `${id} \u2014 would fire` : `${id} \u2014 but your name isn't in the line, so it would be ignored`;
  }
  function cleanPhrase(raw) {
    let phrase = raw.trim();
    for (const name of playerOwnNames()) {
      const n = normalize(String(name));
      if (!n) continue;
      phrase = phrase.replace(new RegExp(`\\b${n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "g"), " ");
    }
    return phrase.replace(/\s+/g, " ").trim();
  }
  function isTriggerSetupLine(sender, content) {
    if (!getFeatures().suppressTriggerSetup) return false;
    if (!isSessionActiveWith(sender)) return false;
    if (personCondition(content) && mentionsAnyName(content, playerOwnNames())) return true;
    const line = scopeToAddressee(content, playerOwnNames(), otherRoomNames(sender)).text;
    if (line === null) return false;
    if (parseTriggerControl(line)) return true;
    if (!isRecording()) return false;
    return !!matchFeelReal(line) || !!matchSeeIllusion(line) || !!matchPhantomTouch(line) || !!matchSuggestion(line) || !!matchBodyPartCommand(line) || !!matchActivityCommand(line);
  }
  function lifespanOption(m) {
    const amount = /^\d+$/.test(m[1]) ? Number(m[1]) : NUMBER_WORDS[m[1]];
    const ms = UNIT_MS[m[2][0]];
    if (!amount || !ms) return null;
    return { kind: "lifespan", ms: Math.round(amount * ms) };
  }
  function parseTriggerOption(content) {
    const text2 = content.toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
    if (!text2) return null;
    for (const { pattern, option } of OPTION_PATTERNS) {
      const match = pattern.exec(text2);
      if (match) return option(match);
    }
    return null;
  }
  function parseSayClause(raw) {
    const match = SAY_RAW.exec(raw);
    if (!match) return null;
    let text2 = match[1];
    let times = 1;
    const t = SAY_TIMES.exec(text2);
    if (t) {
      const word = (t[1] ?? t[2]).toLowerCase();
      times = /^\d+$/.test(word) ? Number(word) : SAY_TIME_WORDS[word] ?? 1;
      text2 = text2.slice(0, t.index);
    }
    for (const name of playerOwnNames()) {
      const n = String(name).trim();
      if (!n) continue;
      text2 = text2.replace(new RegExp(`[,\\s]+${n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}[.!?]*$`, "i"), "");
    }
    text2 = text2.trim().replace(/^["“'‘]\s*(.*?)\s*["”'’]$/s, "$1").trim();
    if (!text2 || NOT_WORDS.test(text2)) return null;
    return { text: text2, times: Math.max(1, Math.min(5, times)) };
  }
  function personCondition(content) {
    const c = parseCondition(content);
    return !!c && c.fireOn !== "wake";
  }
  function parseCondition(content) {
    const text2 = content.toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
    const afterSuggestion = (m2) => {
      const before = text2.slice(0, m2.index).trim();
      return !!before && (isRecordableAction(before) || isDeepeningLine(before));
    };
    const after = (m2) => text2.slice(m2.index + m2[0].length).replace(/^\s*(?:(?:and|then|so)\s+)*/, "").trim();
    let m = COND_WAKE_DELAY.exec(text2);
    if (m && !afterSuggestion(m)) {
      const option = lifespanOption(m);
      if (option?.kind !== "lifespan" || option.ms <= 0) return null;
      return { fireOn: "wake", delayMs: option.ms, rest: after(m) };
    }
    const every = (m2) => EVERY_LEAD.test(m2[0]) ? { every: true } : {};
    m = COND_WAKE_NOW.exec(text2);
    if (m && !afterSuggestion(m)) return { fireOn: "wake", delayMs: 0, rest: after(m), ...every(m) };
    m = COND_ARRIVE.exec(text2);
    if (m && !afterSuggestion(m)) return { fireOn: "arrive", who: m[1], rest: after(m), ...every(m) };
    m = COND_SPEAK.exec(text2);
    if (m && !afterSuggestion(m)) return { fireOn: "speak", who: m[1] ?? m[2], rest: after(m), ...every(m) };
    for (const a of COND_ACTS) {
      m = a.re.exec(text2);
      if (m && !afterSuggestion(m)) return { fireOn: "act", who: m[1], act: a.key, rest: after(m), ...every(m) };
      m = a.anyone?.exec(text2) ?? null;
      if (m && !afterSuggestion(m)) return { fireOn: "act", who: "anyone", act: a.key, rest: after(m), ...every(m) };
    }
    return null;
  }
  function isRecordableAction(text2) {
    return !!matchFeelReal(text2) || !!matchSeeIllusion(text2) || !!matchPhantomTouch(text2) || !!matchActivityCommand(text2) || !!matchSuggestion(text2) || !!matchBodyPartCommand(text2);
  }
  function splitStartAtAction(content, start) {
    const raw = content.toLowerCase().replace(/[‘’ʼ]/g, "'");
    const m = start.exec(raw);
    if (!m) return null;
    const captured = m[1];
    PAUSE.lastIndex = 0;
    let p;
    while (p = PAUSE.exec(captured)) {
      const head2 = captured.slice(0, p.index).trim();
      const rest = captured.slice(p.index + p[0].length).replace(/^\s*(?:(?:and|then)\s+)*/, "").trim();
      if (head2 && rest && (isRecordableAction(rest) || isDeepeningLine(rest))) return { head: head2, rest };
    }
    return null;
  }
  function parseTriggerControl(content) {
    const text2 = normalize(content);
    if (!text2 || isSelfReferential(text2)) return null;
    if (TRIGGER_CANCEL.some((p) => p.test(text2))) return { kind: "cancel" };
    if (TRIGGER_COMMIT.some((p) => p.test(text2))) return { kind: "commit" };
    const condition = parseCondition(content);
    if (condition) return { kind: "condition", condition };
    const option = parseTriggerOption(content);
    if (option) return { kind: "option", option };
    for (const pattern of TRIGGER_START) {
      const match = pattern.exec(text2);
      if (!match) continue;
      const captured = match[1];
      const sayAt = SAY_NORM.exec(captured);
      if (sayAt && sayAt.index > 0) {
        const say2 = parseSayClause(content);
        if (say2) {
          const head2 = captured.slice(0, sayAt.index).replace(/(?:\s+(?:and|then|so))+\s*$/, "");
          return { kind: "start", phrase: cleanPhrase(head2), say: say2 };
        }
      }
      for (const drop of TRIGGER_DROP) {
        const d = drop.exec(captured);
        if (d && d.index > 0) {
          const head2 = captured.slice(0, d.index).replace(/(?:\s+(?:and|then|so))+\s*$/, "");
          return { kind: "start", phrase: cleanPhrase(head2), drop: true };
        }
      }
      const split = splitStartAtAction(content, pattern);
      if (split) return { kind: "start", phrase: cleanPhrase(normalize(split.head)), rest: split.rest };
      return { kind: "start", phrase: cleanPhrase(captured) };
    }
    if (TRIGGER_DROP.some((p) => p.test(text2))) return { kind: "drop" };
    if (SAY_NORM.test(text2)) {
      const say2 = parseSayClause(content);
      if (say2) return { kind: "say", ...say2 };
    }
    return null;
  }
  function takeOptions(rest, raw) {
    const options = [];
    for (let guard = 0; guard < 5 && rest; guard++) {
      const found = OPTION_PATTERNS.map(({ pattern, option }) => ({ m: pattern.exec(rest), option })).find((x) => x.m);
      if (!found?.m) break;
      const opt = found.option(found.m);
      if (opt) options.push(opt);
      const words = found.m[0].trim().split(" ").filter(Boolean);
      if (words.length) raw = raw.replace(new RegExp(String.raw`(?:[\s,;:.!?-]*\b(?:and|then|so)\b)?[\s,;:.!?-]*${words.join(String.raw`[^a-z0-9]+`)}[\s,;:.!?-]*`, "i"), " ");
      rest = (rest.slice(0, found.m.index) + " " + rest.slice(found.m.index + found.m[0].length)).replace(/\s+/g, " ").replace(/(?:\s*\b(?:and|then|so)\b)+\s*$/, "").trim();
    }
    return { rest, raw, options };
  }
  function recordRest(sender, rest, raw) {
    const say2 = SAY_NORM.test(rest) ? parseSayClause(raw) : null;
    if (say2) {
      const sayLine = recordAction(sayActionId(say2.text, say2.times));
      if (sayLine) tellPlayer(sayLine);
      return;
    }
    if (TRIGGER_DROP.some((p) => p.test(rest))) {
      const dropLine = recordAction(DROP_ACTION);
      if (dropLine) tellPlayer(dropLine);
      return;
    }
    rereadingRest = true;
    try {
      handleSpokenLine(sender, `${playerOwnNames()[0] ?? ""}, ${rest}`);
    } finally {
      rereadingRest = false;
    }
  }
  function handleReactionLine(sender, content, parsed) {
    if (parsed.fireOn === "wake") return false;
    const watch = resolveWatch(parsed.who, sender);
    if (!watch) return false;
    const condition = { fireOn: parsed.fireOn, ...watch, ...parsed.fireOn === "act" ? { act: parsed.act } : {} };
    const taken = takeOptions(parsed.rest, content);
    if (!taken.rest) {
      tellHypnotist(sender, '[trigger] A reaction needs what they will do on the same line: "Missy, whenever anyone gropes you, come for me".');
      return true;
    }
    const from = recordedActionCount();
    recordRest(sender, taken.rest, taken.raw);
    const line = addReaction(condition, from);
    if (line) tellPlayer(line);
    else tellHypnotist(sender, "[trigger] Nothing after that could be kept as a reaction, so none was added.");
    return true;
  }
  function handleConditionStart(sender, content, parsed) {
    if (parsed.fireOn === "wake" && parsed.rest && isWakeLine(parsed.rest)) return false;
    if (isRecording()) {
      if (parsed.fireOn !== "wake" && isRecordingWord()) return handleReactionLine(sender, content, parsed);
      tellHypnotist(sender, '[trigger] Finish the one you are setting up first: say "remember trigger" to keep it, or "forget the trigger".');
      return true;
    }
    let condition;
    if (parsed.fireOn === "wake") {
      condition = { fireOn: "wake", delayMs: Math.min(parsed.delayMs, MAX_WAKE_DELAY_MS) };
    } else {
      const watch = resolveWatch(parsed.who, sender);
      if (!watch) return false;
      condition = { fireOn: parsed.fireOn, ...watch, ...parsed.fireOn === "act" ? { act: parsed.act } : {} };
    }
    if (conditionFailedOnLine) return false;
    let send = null;
    holdHypnotistNotes();
    try {
      return conditionStartHeld(sender, content, parsed, condition, (notes) => send = notes);
    } finally {
      const left = takeHeldNotes();
      sendHeldNotes(send ?? left);
    }
  }
  function conditionStartHeld(sender, content, parsed, condition, decide) {
    const character = ChatRoomCharacter?.find((c) => c?.MemberNumber === sender);
    const line = beginRecording(sender, nameOrNumber(character, sender), "", isTriggerInEffect, condition);
    if (!isRecording()) return true;
    const optionNotes = [];
    if (parsed.every) {
      const note = applyRecordingOption({ kind: "once", value: false });
      if (note) optionNotes.push(note);
    }
    const taken = takeOptions(parsed.rest, content);
    for (const opt of taken.options) {
      const note = applyRecordingOption(opt);
      if (note) optionNotes.push(note);
    }
    const raw = taken.raw;
    parsed = { ...parsed, rest: taken.rest };
    const tellLine = () => {
      if (line) tellPlayer(line);
      for (const n of optionNotes) tellPlayer(n);
    };
    if (!parsed.rest) {
      tellLine();
      return true;
    }
    const before = describeRecording();
    const say2 = SAY_NORM.test(parsed.rest) ? parseSayClause(raw) : null;
    if (say2) {
      const sayLine = recordAction(sayActionId(say2.text, say2.times));
      tellLine();
      if (sayLine) tellPlayer(sayLine);
      return true;
    }
    if (TRIGGER_DROP.some((p) => p.test(parsed.rest))) {
      const dropLine = recordAction(DROP_ACTION);
      tellLine();
      if (dropLine) tellPlayer(dropLine);
      return true;
    }
    const heldBefore = takeHeldNotes();
    holdHypnotistNotes();
    rereadingRest = true;
    try {
      handleSpokenLine(sender, `${playerOwnNames()[0] ?? ""}, ${parsed.rest}`);
    } finally {
      rereadingRest = false;
    }
    const fromRest = takeHeldNotes();
    holdHypnotistNotes();
    if (describeRecording() === before) {
      cancelRecording();
      conditionFailedOnLine = true;
      const unknown = `"${parsed.rest}" isn't something ECHS knows how to do, so no compulsion was set up.`;
      if (parsed.fireOn === "wake") {
        const why2 = fromRest.length ? "So no compulsion was set up." : unknown;
        decide([...fromRest, { id: sender, text: `[trigger] ${why2} They are still under; say "wake up" to wake them.` }]);
        return true;
      }
      const why = fromRest.length ? "So no compulsion was set up." : `${unknown} Pick what they do from Suggestions in the popup, or check a line with /echs match.`;
      decide([...fromRest, { id: sender, text: `[trigger] ${why}` }]);
      return fromRest.length > 0;
    }
    decide([...heldBefore, ...fromRest]);
    tellLine();
    return true;
  }
  function tellNotRecording(sender) {
    if (toldNotRecordingOnLine) return;
    toldNotRecordingOnLine = true;
    tellHypnotist(sender, '[trigger] Nothing is being recorded right now, so that was not kept. Start one first: "your trigger word is ..." or "when anyone ... you, ...".');
  }
  function handleTriggerControl(sender, content) {
    const parsed = parseTriggerControl(content);
    if (!parsed) return false;
    if (!isSessionActiveWith(sender) || !mentionsAnyName(content, playerOwnNames())) return false;
    if (parsed.kind === "cancel") {
      if (isRecording()) {
        cancelRecording();
        tellPlayer("Whatever was being set aside comes apart again.");
      }
      return true;
    }
    if (parsed.kind === "option") {
      const message = applyRecordingOption(parsed.option);
      if (message === null) {
        if (!isRecording() && /\b(?:this|that|the) trigger\b/.test(normalize(content))) tellNotRecording(sender);
        return false;
      }
      tellPlayer(message);
      return true;
    }
    if (parsed.kind === "condition") return handleConditionStart(sender, content, parsed.condition);
    if (parsed.kind === "say") {
      if (!isRecording()) return false;
      const line = recordAction(sayActionId(parsed.text, parsed.times));
      if (line) tellPlayer(line);
      return true;
    }
    if (parsed.kind === "drop") {
      if (!isRecording()) return false;
      const line = recordAction(DROP_ACTION);
      if (line) tellPlayer(line);
      return true;
    }
    if (parsed.kind === "commit") {
      if (!isRecording()) {
        tellNotRecording(sender);
        return true;
      }
      const message = commitRecording(isTriggerInEffect);
      if (message) tellPlayer(message);
      return true;
    }
    const character = ChatRoomCharacter?.find((c) => c?.MemberNumber === sender);
    if (isRecording()) {
      renameRecording(sender, parsed.phrase, isTriggerInEffect);
    } else {
      const line = beginRecording(sender, nameOrNumber(character, sender), parsed.phrase, isTriggerInEffect);
      if (line) tellPlayer(line);
    }
    if (parsed.rest && isRecording()) {
      rereadingRest = true;
      try {
        handleSpokenLine(sender, `${playerOwnNames()[0] ?? ""}, ${parsed.rest}`);
      } finally {
        rereadingRest = false;
      }
    }
    if (parsed.drop && isRecording()) {
      const dropLine = recordAction(DROP_ACTION);
      if (dropLine) tellPlayer(dropLine);
    }
    if (parsed.say && isRecording()) {
      const sayLine = recordAction(sayActionId(parsed.say.text, parsed.say.times));
      if (sayLine) tellPlayer(sayLine);
    }
    return true;
  }
  function drainKey(trigger) {
    return `trigger-drain:${trigger.installedBy}:${trigger.key}`;
  }
  function drainTriggerSteps(trigger, steps) {
    if (!steps.length) return;
    steps[0]();
    if (steps.length === 1) return;
    const key = drainKey(trigger);
    let i = 1;
    const tick2 = () => {
      steps[i++]();
      if (i < steps.length) scheduleTimer(key, TRIGGER_STEP_BASE_MS + Math.random() * TRIGGER_STEP_JITTER_MS, tick2);
    };
    scheduleTimer(key, TRIGGER_STEP_BASE_MS + Math.random() * TRIGGER_STEP_JITTER_MS, tick2);
  }
  function fireDrop(trigger, speaker, strength) {
    const mode = getDropMode();
    if (mode === "off") {
      log(`trigger "${trigger.phrase}": drop refused, drop triggers are off`);
      tellHypnotist(speaker, "[trigger] The drop did not take \u2014 they have not allowed drop triggers.");
      tellPlayer("Something pulls at you, toward trance, and lets go.");
      return;
    }
    const refusal = dropIntoTrance(speaker, strength, trigger.plantedChemical ? 0 : strength);
    if (refusal) {
      log(`trigger "${trigger.phrase}": drop refused \u2014 ${refusal}`);
      tellHypnotist(speaker, `[trigger] The drop did not take \u2014 ${refusal}.`);
      return;
    }
    if (mode === "once") trigger.oneShot = true;
    tellHypnotist(speaker, `[trigger] They drop straight into trance (${tierLabel(tierOf(strength))}).`);
  }
  function isForcedEcho(sender, content) {
    if (sender !== Player?.MemberNumber) return false;
    const text2 = normalize(content);
    const i = FORCED_ECHOES.indexOf(text2);
    if (i < 0) return false;
    FORCED_ECHOES.splice(i, 1);
    return true;
  }
  function speakForSubject(text2) {
    if (!getFeatures().forcedSpeech || !getFeatures().hypnoEnabled) {
      log("forced speech dropped mid-pace \u2014 permission revoked");
      return;
    }
    if (typeof ChatRoomSendChatMessage !== "function" || !ServerPlayerIsInChatRoom?.()) return;
    const now = Date.now();
    forcedLineTimes = forcedLineTimes.filter((t) => now - t < FORCED_WINDOW_MS);
    if (forcedLineTimes.length >= FORCED_LINE_CAP) {
      log(`forced speech held back \u2014 ${FORCED_LINE_CAP} lines in the last minute`);
      if (now - forcedCapNoticeAt > FORCED_WINDOW_MS) {
        forcedCapNoticeAt = now;
        tellPlayer("(ECHS held back a triggered line: too many in one minute, to stop a loop.)");
      }
      return;
    }
    forcedLineTimes.push(now);
    FORCED_ECHOES.push(normalize(text2));
    if (FORCED_ECHOES.length > 20) FORCED_ECHOES.shift();
    const sent = withForcedSpeech(() => ChatRoomSendChatMessage(text2));
    if (sent === false) {
      FORCED_ECHOES.pop();
      forcedLineTimes.pop();
      log("forced speech refused by BC (owner rule or forbidden word)");
      tellPlayer("The words rise in you, but something stronger holds them back.");
      return;
    }
    log(`spoke for the subject: ${text2}`);
  }
  function fireEventCompulsions(event, member, activity = "") {
    const under = isHypnotized();
    const now = Date.now();
    const due = compulsionsFor(event, member, activity, isTriggerInEffect).filter((t) => !under || !!t.gate).filter((t) => event !== "act" || now - (actFiredAt.get(t.key) ?? -Infinity) >= ACT_REST_MS);
    for (const t of due) {
      const slot = event === "act" ? eventSlot(activity) : null;
      const off2 = activity.startsWith("off:");
      const poseState = /^pose:(.+)$/.exec(activity)?.[1];
      const hold2 = t.whileWorn && slot ? { group: slot, asset: off2 ? "" : wornAssetName(slot), ...activity.startsWith("lock:") ? { lock: true } : {}, ...off2 ? { off: true } : {} } : t.whileWorn && poseState && poseState !== "changed" ? { group: "", asset: "", pose: poseState } : null;
      if (hold2 && t.wornHold && isTriggerInEffect(t)) {
        t.wornHold = hold2;
        updateTriggers();
        continue;
      }
      if (event === "act") actFiredAt.set(t.key, now);
      if (member !== Player?.MemberNumber) compulsionSetOffBy.set(t.key, member);
      log(`compulsion (${event}) set off by ${member}`);
      if (hold2) {
        t.wornHold = hold2;
        startWornRepeats(t.key, now);
        updateTriggers();
      }
      fireTrigger(t, t.installedBy);
    }
  }
  function noteActivity2(member, activity) {
    if (accessLevelOf(member) === "blocked") return;
    try {
      fireEventCompulsions("act", member, activity);
    } catch (err) {
      warn("activity compulsion failed:", err);
    }
  }
  function noteArrival(member) {
    if (accessLevelOf(member) === "blocked") return;
    try {
      fireEventCompulsions("arrive", member);
    } catch (err) {
      warn("arrival compulsion failed:", err);
    }
  }
  function checkDueCompulsions(now = Date.now()) {
    if (isHypnotized()) return 0;
    if (typeof ServerPlayerIsInChatRoom === "function" && !ServerPlayerIsInChatRoom()) return 0;
    const due = dueCompulsions(now);
    for (const t of due) {
      if (!t.oneShot) {
        t.dueAt = void 0;
        updateTriggers();
      }
      log(`compulsion due: ${describeCondition(t)}`);
      fireTrigger(t, t.installedBy);
    }
    return due.length;
  }
  function itemEventsOf(data, metadata) {
    if (data?.Type !== "Action" || metadata?.TargetMemberNumber !== Player?.MemberNumber) return [];
    if (data.Content === "ActionAddLock") {
      const group2 = metadata?.GroupName;
      return typeof group2 === "string" ? [lockEvent(group2)] : [];
    }
    if (data.Content !== "ActionUse" && data.Content !== "ActionSwap") return [];
    const next = metadata?.Assets?.NextAsset;
    if (!next || next.Wear === false) return [];
    const group = next.Group?.Name ?? metadata?.GroupName;
    if (typeof group !== "string") return [];
    const events = [itemEvent(group)];
    const has = (effect) => itemHasEffect(next, group, effect);
    const chaste = has("Chaste") || has("BreastChaste") || has("ButtChaste");
    if (chaste) events.push(kindEvent(KIND_CHASTE, group));
    if (group === "ItemVulva" && !chaste && (has("FillVulva") || has("UseRemote") || /vib|egg|dildo|benwa|wand/i.test(String(next.Name ?? "")))) {
      events.push(kindEvent(KIND_VIBE, group));
    }
    return events;
  }
  function itemHasEffect(asset, group, effect) {
    if (Array.isArray(asset?.Effect) && asset.Effect.includes(effect)) return true;
    try {
      const worn = typeof InventoryGet === "function" ? InventoryGet(Player, group) : null;
      if (!worn || worn.Asset?.Name !== asset?.Name) return false;
      if (typeof InventoryItemHasEffect === "function") return !!InventoryItemHasEffect(worn, effect);
      return [...worn.Property?.Effect ?? [], ...worn.Asset?.Effect ?? []].includes(effect);
    } catch {
      return false;
    }
  }
  function wornRepeatGapMs(kind, n) {
    const gaps = WORN_REPEAT_MINUTES[kind];
    return gaps[Math.min(n, gaps.length - 1)] * 6e4;
  }
  function startWornRepeats(key, now) {
    wornRepeats.set(key, { arousal: { at: now, n: 0 }, orgasm: { at: now, n: 0 } });
  }
  function wornRepeatKind(id) {
    if (id.startsWith("arousal-")) return "arousal";
    if (id.startsWith(PHANTOM_PREFIX)) return "arousal";
    if (id === "orgasm-force") return "orgasm";
    return null;
  }
  function wornAssetName(group) {
    try {
      return String((typeof InventoryGet === "function" ? InventoryGet(Player, group) : null)?.Asset?.Name ?? "");
    } catch {
      return "";
    }
  }
  function wornStillOn(hold2) {
    if (hold2.pose) {
      try {
        return currentPoseStates().has(hold2.pose);
      } catch {
        return true;
      }
    }
    let item2 = null;
    try {
      item2 = typeof InventoryGet === "function" ? InventoryGet(Player, hold2.group) : null;
    } catch {
      return true;
    }
    if (hold2.off) return !item2;
    if (!item2) return false;
    if (hold2.asset && item2.Asset?.Name !== hold2.asset) return false;
    if (hold2.lock && !item2.Property?.LockedBy) return false;
    return true;
  }
  function checkWornHolds(now = Date.now()) {
    let released = 0;
    for (const t of listTriggers()) {
      if (!t.wornHold) continue;
      if (!isTriggerInEffect(t)) {
        delete t.wornHold;
        wornRepeats.delete(t.key);
        updateTriggers();
        continue;
      }
      if (!wornStillOn(t.wornHold)) {
        const dressed = !!t.wornHold.off;
        const moved = !!t.wornHold.pose;
        delete t.wornHold;
        wornRepeats.delete(t.key);
        updateTriggers();
        undoTrigger(t);
        tellPlayer(moved ? "As you move out of it, whatever it was holding in you lets go." : dressed ? "As you're dressed again, whatever it was holding in you lets go." : "As it comes off, whatever it was holding in you lets go.");
        log(`worn hold on ${t.key} let go: ${moved ? "out of the pose" : dressed ? "dressed again" : "the item came off"}`);
        released++;
        continue;
      }
      const clocks = wornRepeats.get(t.key);
      if (!clocks) {
        startWornRepeats(t.key, now);
        continue;
      }
      if (!triggersArmed()) continue;
      for (const kind of Object.keys(clocks)) {
        const c = clocks[kind];
        if (now - c.at < wornRepeatGapMs(kind, c.n)) continue;
        c.at = now;
        c.n++;
        repeatWornActions(t, kind);
      }
    }
    return released;
  }
  function repeatWornActions(t, kind) {
    const features = getFeatures();
    const strength = triggerStrength(t);
    for (const id of t.actions) {
      if (wornRepeatKind(id) !== kind) continue;
      const phantom = parsePhantomId(id);
      if (phantom) {
        if (features.arousalControl && depthAllows("arousalControl", strength, strength)) feelPhantom(phantom);
        continue;
      }
      const suggestion = SUGGESTIONS.find((s) => s.id === id);
      if (!suggestion || permissionReason(suggestion, features)) continue;
      if (!depthAllows(keyFor(suggestion, features), strength, strength)) continue;
      const outcome = suggestion.run(t.installedBy) || suggestion.id;
      announce(outcome);
      log(`worn hold on ${t.key}: ${id} again`);
    }
  }
  function heldOnBy(group) {
    return listTriggers().find((t) => t.noRemove && t.wornHold?.group === group && isTriggerInEffect(t)) ?? null;
  }
  function installNoRemove(modApi2) {
    modApi2.hookFunction("DialogStruggleStart", 5, (args, next) => {
      try {
        const [C, action, prev] = args;
        const group = prev?.Asset?.Group?.Name;
        if ((C === Player || C?.IsPlayer?.()) && typeof group === "string" && /^Action(?:Remove|Struggle|Dismount|Escape|UnlockAndRemove|Swap)$/.test(String(action)) && heldOnBy(group)) {
          tellPlayer("Your hands go to it and stop. It stays on; you couldn't take it off if you tried.");
          log(`no-remove: refused ${action} on ${group}`);
          return void 0;
        }
      } catch (err) {
        warn("no-remove check failed:", err);
      }
      return next(args);
    });
  }
  function installCompulsions() {
    if (compulsionPoll) return;
    if (typeof ChatRoomRegisterMessageHandler === "function") {
      ChatRoomRegisterMessageHandler({
        Description: "HypnosisAddon: activity compulsions (and items)",
        Priority: 200,
        Callback: (_data, sender, _msg, metadata) => {
          try {
            const by = sender?.MemberNumber;
            if (metadata?.ActivityName && metadata?.TargetMemberNumber === Player?.MemberNumber && typeof by === "number") {
              noteActivity2(by, String(metadata.ActivityName));
            }
            if (typeof by === "number") for (const item2 of itemEventsOf(_data, metadata)) noteActivity2(by, item2);
          } catch (err) {
            warn("activity compulsion handler failed:", err);
          }
          return false;
        }
      });
    }
    compulsionPoll = setInterval(() => {
      try {
        checkWornHolds();
      } catch (err) {
        warn("worn hold check failed:", err);
      }
      try {
        checkDueCompulsions();
      } catch (err) {
        warn("compulsion check failed:", err);
      }
    }, COMPULSION_POLL_MS);
  }
  function tellPoseRefused(trigger) {
    log(`compulsion: pose refused (${describeCondition(trigger)})`);
    if (poseRefusalTold.has(trigger.key)) return;
    poseRefusalTold.add(trigger.key);
    tellPlayer(
      "Something set in you tries to move you, but your body will not go there." + (extremeLocked() ? "" : " /echs triggers shows what is set in you; /echs forgettrigger forgets one once it has let go.")
    );
  }
  function fireTrigger(trigger, speaker) {
    if (!triggersArmed()) {
      log(`trigger "${trigger.phrase}" matched but triggers aren't armed`);
      return;
    }
    const features = getFeatures();
    const strength = triggerStrength(trigger);
    if (strength < TRIGGER_GHOST_THRESHOLD) {
      log(`trigger "${trigger.phrase}" is a ghost at strength ${strength} \u2014 no actions`);
      announce("trigger-ghost");
      noteTriggerFired(trigger);
      markSpent(trigger, false);
      return;
    }
    if (trigger.actions.includes(DROP_ACTION)) fireDrop(trigger, speaker, strength);
    const steps = [];
    let holding = 0;
    let compels = 0;
    let tooWeak = 0;
    let reactions = 0;
    for (const id of trigger.actions) {
      if (id === DROP_ACTION) continue;
      if (id.startsWith(REACT_PREFIX)) {
        if (!listTriggers().some((t) => t.key === id.slice(REACT_PREFIX.length))) continue;
        holding++;
        reactions++;
        continue;
      }
      const say2 = parseSayAction(id);
      if (say2) {
        if (!features.forcedSpeech) {
          log(`trigger "${trigger.phrase}": say skipped, forcedSpeech not granted`);
          continue;
        }
        if (!depthAllows("forcedSpeech", strength, strength)) {
          log(`trigger "${trigger.phrase}": say too weak at ${strength}`);
          tooWeak++;
          continue;
        }
        compels++;
        for (let i = 0; i < say2.times; i++) steps.push(() => speakForSubject(say2.text));
        continue;
      }
      if (id.startsWith("touch:")) {
        if (!features.selfTouchControl) {
          log(`trigger "${trigger.phrase}": ${id} skipped, selfTouchControl not granted`);
          continue;
        }
        const word = id.slice("touch:".length);
        if (word !== "all" && !BODY_PARTS[word]) continue;
        holding++;
        steps.push(() => {
          if (word === "all") setAllSelfTouchBlocked(true);
          else setBodyPartBlocked(word, BODY_PARTS[word], true);
          announce(word === "all" ? "selftouch-applied" : "restriction-settles");
        });
        continue;
      }
      if (id.startsWith("act:")) {
        if (!features.compelActivity) {
          log(`trigger "${trigger.phrase}": ${id} skipped, compelActivity not granted`);
          continue;
        }
        if (!depthAllows("compelActivity", strength, strength)) {
          log(`trigger "${trigger.phrase}": ${id} too weak at ${strength}`);
          tooWeak++;
          continue;
        }
        compels++;
        for (let rep = 0; rep < parseActId(id).times; rep++) steps.push(() => {
          if (!getFeatures().compelActivity) {
            log(`trigger "${trigger.phrase}": ${id} dropped mid-pace \u2014 compelActivity revoked`);
            return;
          }
          if (Player?.HasEffect?.("Freeze") && !heldByUs("Freeze")) {
            log(`trigger "${trigger.phrase}": ${id} dropped mid-pace \u2014 a real restraint has them frozen`);
            return;
          }
          performActivityAction(id);
        });
        continue;
      }
      if (id === REAL_ACTION) {
        holding++;
        steps.push(() => {
          if (!bindingsShown()) return;
          const now = getFeatures();
          const r = makeReal((k) => !now[k] ? "not enabled" : depthAllows(k, strength, strength) ? null : "too weak a trigger");
          if (r.applied.length) tellPlayer("The bindings stop being a picture. They hold you.");
        });
        continue;
      }
      const see = parseSeeId(id);
      if (see) {
        if (!features.illusionControl) {
          log(`trigger "${trigger.phrase}": ${id} skipped, illusionControl not granted`);
          continue;
        }
        if (!depthAllows("illusionControl", strength, strength)) {
          log(`trigger "${trigger.phrase}": ${id} too weak at ${strength}`);
          tooWeak++;
          continue;
        }
        holding++;
        steps.push(() => {
          if (getFeatures().illusionControl && showSee(see)) tellPlayer(seeLine(see));
        });
        continue;
      }
      const phantom = parsePhantomId(id);
      if (phantom) {
        if (!features.arousalControl) {
          log(`trigger "${trigger.phrase}": ${id} skipped, arousalControl not granted`);
          continue;
        }
        if (!depthAllows("arousalControl", strength, strength)) {
          log(`trigger "${trigger.phrase}": ${id} too weak at ${strength}`);
          tooWeak++;
          continue;
        }
        compels++;
        steps.push(() => {
          if (getFeatures().arousalControl) feelPhantom(phantom);
        });
        continue;
      }
      const suggestion = SUGGESTIONS.find((s) => s.id === id);
      if (!suggestion) continue;
      const blocked = permissionReason(suggestion, features);
      if (blocked) {
        log(`trigger "${trigger.phrase}": ${id} skipped, ${blocked}`);
        continue;
      }
      if (!depthAllows(keyFor(suggestion, features), strength, strength)) {
        log(`trigger "${trigger.phrase}": ${id} too weak at ${strength}`);
        tooWeak++;
        continue;
      }
      if (suggestion.instant || suggestion.release) compels++;
      else holding++;
      steps.push(() => {
        const outcome = suggestion.run(speaker) || suggestion.id;
        if (outcome === "pose-blocked" && trigger.fireOn) tellPoseRefused(trigger);
        else announce(outcome);
      });
    }
    log(
      `trigger "${trigger.phrase}" firing ${steps.length} step(s) \u2014 ${holding} holding, ${compels} compel \u2014 at strength ${strength}${tooWeak ? ` (${tooWeak} too weak)` : ""}`
    );
    noteTriggerFired(trigger);
    if (reactions) steps.push(() => tellPlayer("Something in you switches on, waiting to be touched."));
    if (steps.length || trigger.actions.includes(DROP_ACTION)) pulse();
    const worn = !!trigger.wornHold;
    if (holding || worn) {
      markActive(timerKey(trigger));
      holdStartedAt.set(timerKey(trigger), Date.now());
      if (!worn) scheduleAutoRelease(trigger);
      saveForReconnect();
    }
    markSpent(trigger, holding > 0 || worn);
    drainTriggerSteps(trigger, steps);
  }
  function keyFor(suggestion, features) {
    const keys = (Array.isArray(suggestion.permission) ? suggestion.permission : [suggestion.permission]).filter(
      (k) => features[k]
    );
    return keys[0] ?? (Array.isArray(suggestion.permission) ? suggestion.permission[0] : suggestion.permission);
  }
  function parseNumberedCompulsion(content) {
    const text2 = normalize(content);
    if (!text2) return null;
    for (const verb of ["release", "forget"]) {
      const m = COMPULSION_NO_SPOKEN[verb].exec(text2);
      if (m) return { verb, n: ORDINALS.indexOf(m[1]) + 1 };
    }
    const d = COMPULSION_NO_DIGIT.exec(content.toLowerCase());
    if (d && Number(d[2]) > 0) return { verb: /^release/.test(d[1]) ? "release" : "forget", n: Number(d[2]) };
    return null;
  }
  function compulsionsNumberedFor(hypnotist) {
    return plantedTriggersOf(hypnotist).filter((t) => !t.phrase);
  }
  function noSuchCompulsion(n, count) {
    return count ? `[trigger] There is no compulsion ${n} of yours in them: you have ${count}. Your popup's Triggers tab numbers them.` : "[trigger] No compulsion of yours is planted in them.";
  }
  function releaseNumberedCompulsion(sender, n) {
    const list = compulsionsNumberedFor(sender);
    const t = list[n - 1];
    if (!t) {
      if (list.length || isSessionActiveWith(sender) || listTriggers().some((x) => x.installedBy === sender)) tellHypnotist(sender, noSuchCompulsion(n, list.length));
      return;
    }
    const when2 = describeConditionFor(t, t.installedBy, "they");
    if (!(isTriggerInEffect(t) || timerDeadline(drainKey(t)) > 0)) {
      tellHypnotist(sender, `[trigger] Released, but compulsion ${n} (${when2}) was not holding them right now. It is still planted.`);
      return;
    }
    undoTrigger(t);
    tellPlayer("Whatever was holding you lets go.");
    const kept = listTriggers().some((x) => x.key === t.key);
    tellHypnotistWithList(sender, `[trigger] Released. Compulsion ${n} (${when2}) let go; ${kept ? "it is still planted" : "it was one-time, so it is used up"}.`);
  }
  function isTriggerReleaseLine(content) {
    const text2 = normalize(content);
    return !!text2 && (TRIGGER_RELEASE.some((p) => p.test(text2)) || COMPULSION_RELEASE.some((p) => p.test(text2)));
  }
  function parseTriggerRemoval(content) {
    const text2 = normalize(content);
    if (!text2) return null;
    if (TRIGGER_REMOVE_ALL.some((p) => p.test(text2))) return { kind: "all" };
    const numbered = parseNumberedCompulsion(content);
    if (numbered?.verb === "forget") return { kind: "compulsion", n: numbered.n };
    if (TRIGGER_REMOVE_COMPULSIONS.test(text2)) return { kind: "compulsions" };
    for (const pattern of TRIGGER_REMOVE) {
      const match = pattern.exec(text2);
      if (!match) continue;
      const phrase = cleanPhrase(match[1]);
      if (phrase) return { kind: "one", phrase };
    }
    const back = TRIGGER_TAKE_BACK.exec(text2);
    const backPhrase = back ? cleanPhrase(back[1]) : "";
    if (backPhrase) return { kind: "one", phrase: backPhrase, soft: true };
    return null;
  }
  function removeTrigger(trigger) {
    const holding = isTriggerInEffect(trigger) || timerDeadline(drainKey(trigger)) > 0;
    undoTrigger(trigger);
    forgetTrigger(trigger.key);
    log(`trigger "${trigger.phrase || trigger.key}" removed by its installer ${trigger.installedBy}`);
    return holding;
  }
  function handleTriggerRemoval(sender, line) {
    const parsed = parseTriggerRemoval(line);
    if (!parsed) return false;
    if (!mentionsAnyName(line, playerOwnNames())) return false;
    if (sender === Player?.MemberNumber) return false;
    const mine = listTriggers().filter((t) => t.installedBy === sender);
    if (parsed.kind === "all") {
      if (!mine.length) {
        tellHypnotist(sender, "[trigger] Nothing you planted is in them.");
        return true;
      }
      if (extremeLocked()) {
        tellHypnotist(sender, EXTREME_REMOVAL_REFUSED);
        return true;
      }
      const held2 = mine.map(removeTrigger).filter(Boolean).length;
      tellHypnotistWithList(sender, `[trigger] They forgot ${mine.length === 1 ? "the 1 trigger" : `all ${mine.length} triggers`} you planted in them.${held2 ? " What was holding them lets go." : ""}`);
      tellPlayer(held2 ? "Whatever was holding you lets go, and what was set in you is gone." : "What was set in you is gone.");
      return true;
    }
    if (parsed.kind === "compulsion") {
      const list = compulsionsNumberedFor(sender);
      const t = list[parsed.n - 1];
      if (!t) {
        tellHypnotist(sender, noSuchCompulsion(parsed.n, list.length));
        return true;
      }
      if (extremeLocked()) {
        tellHypnotist(sender, EXTREME_REMOVAL_REFUSED);
        return true;
      }
      const when2 = describeConditionFor(t, t.installedBy, "they");
      const held2 = removeTrigger(t);
      const moved = parsed.n < list.length ? " The ones after it move up a number." : "";
      tellHypnotistWithList(sender, `[trigger] They forgot compulsion ${parsed.n} (${when2}). It will not go off again.${held2 ? " What it was holding lets go." : ""}${moved}`);
      tellPlayer(held2 ? "Whatever was holding you lets go, and something set in you is gone." : "Something that was set in you is gone.");
      return true;
    }
    if (parsed.kind === "compulsions") {
      const theirs = mine.filter((t) => t.fireOn);
      if (!theirs.length) {
        tellHypnotist(sender, "[trigger] No compulsion of yours is planted in them.");
        return true;
      }
      if (extremeLocked()) {
        tellHypnotist(sender, EXTREME_REMOVAL_REFUSED);
        return true;
      }
      const held2 = theirs.map(removeTrigger).filter(Boolean).length;
      const kept = mine.length - theirs.length;
      tellHypnotistWithList(
        sender,
        `[trigger] They forgot ${theirs.length === 1 ? "the 1 compulsion" : `all ${theirs.length} compulsions`} you planted in them.${held2 ? " What was holding them lets go." : ""}${kept ? ` Your ${kept === 1 ? "trigger word stays" : `${kept} trigger words stay`}.` : ""}`
      );
      tellPlayer(held2 ? "Whatever was holding you lets go, and something set in you is gone." : "Something that was set in you is gone.");
      return true;
    }
    const trigger = mine.filter((t) => !t.fireOn && !!t.phrase && parsed.phrase.includes(t.phrase)).sort((a, b) => b.phrase.length - a.phrase.length)[0];
    if (!trigger) {
      if (parsed.soft) return false;
      if (isRecording()) return false;
      tellHypnotist(
        sender,
        `[trigger] Nothing of yours called "${parsed.phrase}" is planted in them. For one with no word ("when someone comes in"), say "forget your compulsions".`
      );
      return true;
    }
    if (extremeLocked()) {
      tellHypnotist(sender, EXTREME_REMOVAL_REFUSED);
      return true;
    }
    const held = removeTrigger(trigger);
    tellHypnotistWithList(sender, `[trigger] They forgot "${trigger.phrase}". It will not fire again.${held ? " What it was holding lets go." : ""}`);
    tellPlayer(held ? "Whatever was holding you lets go, and something set in you is gone." : "Something that was set in you is gone.");
    return true;
  }
  function isTriggerRemovalLine(content) {
    const parsed = parseTriggerRemoval(content);
    return parsed !== null && !(parsed.kind === "one" && parsed.soft);
  }
  function forgetEverythingFrom(member) {
    if (extremeLocked()) return 0;
    let n = 0;
    for (const t of listTriggers().filter((x) => x.installedBy === member)) {
      if (isTriggerInEffect(t) || timerDeadline(drainKey(t)) > 0) undoTrigger(t);
      n += forgetTrigger(t.key) > 0 ? 1 : 0;
    }
    return n;
  }
  function undoTrigger(trigger) {
    for (const id of trigger.actions) {
      if (id.startsWith(REACT_PREFIX)) {
        const r = listTriggers().find((t) => t.key === id.slice(REACT_PREFIX.length));
        if (r && isTriggerInEffect(r)) undoTrigger(r);
        continue;
      }
      if (id.startsWith("touch:")) {
        const word = id.slice("touch:".length);
        if (word === "all") setAllSelfTouchBlocked(false);
        else if (BODY_PARTS[word]) setBodyPartBlocked(word, BODY_PARTS[word], false);
        continue;
      }
      if (id === REAL_ACTION) {
        unmakeReal();
        continue;
      }
      if (id.startsWith(SEE_PREFIX)) {
        clearIllusion();
        continue;
      }
      SUGGESTIONS.find((s) => s.id === id)?.undo?.();
    }
    cancelTimer(timerKey(trigger));
    cancelTimer(drainKey(trigger));
    clearActive(timerKey(trigger));
    saveForReconnect();
    log(`released trigger "${trigger.phrase}" (${trigger.actions.length} actions undone)`);
    forgetIfSpent(trigger);
  }
  function isTriggerInEffect(trigger) {
    return isActive(timerKey(trigger));
  }
  function triggerPhrasesVisible(fullRequested) {
    if (getFeatures().showTriggerWords) return true;
    return isTestingMode() && fullRequested;
  }
  function describeTriggerList(fullRequested) {
    const all = sweptTriggers();
    if (!all.length) return ["no triggers planted"];
    if (getTriggerView() === "hidden") return [triggersHiddenLine(all.length)];
    const reveal = triggerPhrasesVisible(fullRequested);
    return [
      `You have ${all.length} trigger${all.length === 1 ? "" : "s"} planted:`,
      ...all.map((t, i) => `${i + 1}. ${triggerRow(t, reveal, all)}`)
    ];
  }
  function describeTriggerDetail(index, fullRequested) {
    const all = sweptTriggers();
    if (!Number.isInteger(index) || index < 1 || index > all.length) {
      return [all.length ? `no trigger ${index} \u2014 you have ${all.length}.` : "no triggers planted"];
    }
    if (getTriggerView() === "hidden") return [triggersHiddenLine(all.length)];
    const t = all[index - 1];
    const lines = [
      `Trigger ${index}, planted by ${t.installedByName} (#${t.installedBy}) at ${tierLabel(tierOf(t.plantedDepth))}.`,
      `Strength now: ${describeStrength(t)}.`,
      t.fireOn ? `When: ${describeCondition(t)}.` : triggerPhrasesVisible(fullRequested) ? `Word: "${t.phrase}".` : "Word: hidden. Show trigger words, on the Triggers tab, reveals it.",
      `What it does: ${t.actions.map(describeAction).join("; ")}.`
    ];
    const options = describeOptions(t);
    if (options) lines.push(`Also: ${options}.`);
    if (isTriggerInEffect(t)) lines.push("It is holding you right now.");
    return lines;
  }
  function triggerRow(t, reveal, all = [t]) {
    const twin = all.some((o) => o.installedBy !== t.installedBy && o.installedByName === t.installedByName);
    const who = twin ? `${t.installedByName} (#${t.installedBy})` : t.installedByName;
    const holding = isTriggerInEffect(t) ? " \xB7 holding you now" : "";
    if (getTriggerView() === "who") return `${who}: ${reveal && t.phrase ? `"${t.phrase}", ` : ""}${describeStrength(t)}${t.spent ? " \xB7 used up" : ""}${holding}`;
    const when2 = t.fireOn ? describeCondition(t) : reveal && t.phrase ? `"${t.phrase}"` : "a word (hidden)";
    const acts = t.actions.map(describeAction);
    const does = acts.length ? acts.slice(0, ROW_ACTIONS).join("; ") + (acts.length > ROW_ACTIONS ? ` +${acts.length - ROW_ACTIONS} more` : "") : "nothing yet";
    const tags = [];
    if (t.spent) tags.push("used up");
    else if (t.oneShot) tags.push("works once");
    if (t.whileWorn) tags.push(compulsionAct(t.act)?.pose ? "holds while in the pose" : t.noRemove ? "holds while worn, can't take it off" : "holds while worn");
    const strength = describeStrength(t);
    if (!strength.startsWith("full strength")) tags.push(/faded|expired|vague/.test(strength) ? strength.replace(/\s*\(\d+\)$/, "") : "fading");
    if (holding) tags.push("holding you now");
    return `${who}: ${when2} \u2192 ${does}${tags.length ? ` \xB7 ${tags.join(" \xB7 ")}` : ""}`;
  }
  function triggersHiddenLine(count) {
    return `You have ${count} trigger${count === 1 ? "" : "s"} planted. Your "My triggers list" setting (Triggers tab) hides them. /echs forgettrigger all still forgets them.`;
  }
  function sweptTriggers() {
    pruneFadedTriggers(isTriggerInEffect);
    return listTriggers();
  }
  function describeAction(id) {
    if (id.startsWith("touch:")) {
      const word = id.slice("touch:".length);
      return word === "all" ? "you cannot touch yourself" : `you cannot touch your ${word}`;
    }
    if (id === DROP_ACTION) return "you drop straight into trance";
    if (id.startsWith(REACT_PREFIX)) {
      const r = listTriggers().find((t) => t.key === id.slice(REACT_PREFIX.length));
      if (!r) return "a reaction that is gone";
      const what = describeConditionFor({ ...r, gate: void 0 }, r.installedBy, "you");
      return `while it holds you, ${what}: ${r.actions.map(describeAction).join("; ")}`;
    }
    const say2 = parseSayAction(id);
    if (say2) return `you say "${say2.text}"${say2.times > 1 ? ` ${say2.times} times` : ""}`;
    const phantom = parsePhantomId(id);
    if (phantom) return describePhantom(phantom);
    if (id === REAL_ACTION) return "the bindings feel real";
    const seen3 = parseSeeId(id);
    if (seen3) return describeSee(seen3);
    if (id.startsWith("act:")) {
      const { base, times } = parseActId(id);
      const suffix = times > 1 ? ` ${times} times` : "";
      if (base === "act:vague") return `you touch yourself somewhere${suffix}`;
      if (base === "act:genital") return `you touch yourself between your legs${suffix}`;
      if (base === "act:sip") return `you take a sip of your drink${suffix}`;
      if (base.startsWith("act:bare:")) {
        const key = base.slice("act:bare:".length);
        return `${BARE_ACTS.find((a) => a.key === key)?.say ?? `you ${key}`}${suffix}`;
      }
      const [, activity, word] = base.split(":");
      return `you ${activityWord(activity)} your ${word ?? "body"}${suffix}`;
    }
    return SUGGESTIONS.find((s) => s.id === id)?.examples[0] ?? id;
  }
  function clearAllRefusal() {
    if (extremeLocked()) return extremeRefusal();
    if (isSessionLive()) {
      return "A hypnosis session is running on you. End it first (/echs safeword always works), then clear your triggers.";
    }
    const held = listTriggers().filter(isTriggerInEffect).length;
    if (held) {
      return `${held === 1 ? "A trigger is" : `${held} triggers are`} holding you right now. Let go of it first (wait, be released, or /echs safeword), then clear your triggers.`;
    }
    return null;
  }
  function timerKey(trigger) {
    return `trigger:${trigger.installedBy}:${trigger.key}`;
  }
  function scheduleAutoRelease(trigger) {
    const minutes = getTriggerDuration();
    cancelTimer(timerKey(trigger));
    if (minutes <= 0) return;
    scheduleTimer(timerKey(trigger), minutes * 6e4, () => {
      undoTrigger(trigger);
      tellPlayer("Whatever was holding you loosens on its own.");
    });
    log(`trigger "${trigger.phrase}" will release itself in ${minutes} min`);
  }
  function handleTriggerRelease(sender, content) {
    const text2 = normalize(content);
    if (!text2 || isSelfReferential(text2)) return false;
    const numbered = parseNumberedCompulsion(content);
    if (numbered?.verb === "release") {
      releaseNumberedCompulsion(sender, numbered.n);
      return true;
    }
    if (COMPULSION_RELEASE.some((p) => p.test(text2))) {
      const isHolding = (t) => isTriggerInEffect(t) || timerDeadline(drainKey(t)) > 0;
      const mine = listTriggers().filter((t) => t.fireOn && t.installedBy === sender);
      const setOff = listTriggers().filter((t) => t.fireOn && t.installedBy !== sender && compulsionSetOffBy.get(t.key) === sender && isHolding(t));
      if (!mine.length && !setOff.length) {
        if (isSessionActiveWith(sender) || listTriggers().some((t) => t.installedBy === sender))
          tellHypnotist(sender, "[trigger] No compulsion of yours is planted in them.");
        return true;
      }
      const held = [...mine.filter(isHolding), ...setOff];
      for (const t of held) undoTrigger(t);
      if (held.length) {
        tellPlayer("Whatever was holding you lets go.");
        const kept = held.filter((t) => listTriggers().some((x) => x.key === t.key)).length;
        const what = held.length === 1 ? "The compulsion" : `${held.length} compulsions`;
        const after = kept === held.length ? "still planted" : kept === 0 ? held.length === 1 ? "it was one-time, so it is used up" : "they were one-time, so they are used up" : `${kept} still planted, the one-time ones used up`;
        tellHypnotist(sender, `[trigger] Released. ${what} holding them let go; ${after}.`);
      } else {
        tellHypnotist(sender, "[trigger] Released, but no compulsion of yours was holding them right now. They are still planted.");
      }
      return true;
    }
    for (const pattern of TRIGGER_RELEASE) {
      const match = pattern.exec(text2);
      if (!match) continue;
      const phrase = cleanPhrase(match[1]);
      const trigger = triggersReleasableBy(sender, phrase)[0];
      if (!trigger) {
        log(`release asked for "${phrase}" but no trigger of theirs matches`);
        if (isSessionActiveWith(sender) || listTriggers().some((t) => t.installedBy === sender))
          tellHypnotist(sender, `[trigger] Nothing called "${phrase}" that you can release is planted in them. /echs triggers on their side lists what is.`);
        return true;
      }
      const holding = isTriggerInEffect(trigger) || timerDeadline(drainKey(trigger)) > 0;
      undoTrigger(trigger);
      if (holding) {
        tellPlayer("Whatever was holding you lets go.");
        tellHypnotist(sender, "[trigger] Released. What it was holding lets go.");
      } else {
        tellHypnotist(sender, "[trigger] Released, but it was not holding them right now.");
      }
      return true;
    }
    return false;
  }
  function handleReinforcement(sender, content) {
    const text2 = normalize(content);
    if (!REINFORCE.some((p) => p.test(text2))) return false;
    if (!getFeatures().triggerControl) {
      tellHypnotist(sender, '[trigger] Refused \u2014 they have not enabled "Triggers".');
      return true;
    }
    if (!isSessionActiveWith(sender)) {
      tellHypnotist(sender, "[trigger] Refused \u2014 reinforcing is a re-induction: they have to be under with you.");
      return true;
    }
    const count = reinforceTriggersBy(sender);
    if (!count) {
      tellHypnotist(sender, "[trigger] Nothing of yours is planted in them to reinforce.");
      return true;
    }
    tellHypnotist(sender, `[trigger] Reinforced ${count === 1 ? "1 trigger" : `${count} triggers`} back to full strength.`);
    announce("trigger-reinforced");
    return true;
  }
  function isDeepeningLine(content) {
    const text2 = normalize(content);
    return DEEPEN.some((p) => p.test(text2)) && !DEEPEN_NEGATED.test(text2);
  }
  function handleDeepening(sender, line) {
    if (!isDeepeningLine(line)) return false;
    if (!isSessionActiveWith(sender) || !isHypnotized()) {
      log(`heard a deepening line from ${sender} but she is not under with them`);
      return true;
    }
    if (!mentionsAnyName(line, playerOwnNames())) {
      log(`heard a deepening line from ${sender} but they didn't say your name \u2014 ignoring`);
      return true;
    }
    if (isRecording() || rereadingRest) {
      tellHypnotist(sender, '[deepen] A trigger cannot hold a deepening. The instant drop can: "\u2026you will drop into trance".');
      return true;
    }
    const r = tryDeepen(sender);
    switch (r.kind) {
      case "deeper":
        pulse();
        announce("deepen");
        tellHypnotist(sender, `[deepen] It takes. They are ${r.band}.`);
        break;
      case "failed":
        tellPlayer(flavor("deepen-failed"));
        tellHypnotist(sender, "[deepen] It does not take hold this time.");
        break;
      case "surfaced":
      case "woke":
        reportSurfacing(sender, r, "It does not take, and they");
        break;
      case "ceiling":
        tellHypnotist(sender, "[deepen] They are already as deep as they let themselves go this way.");
        break;
      case "never":
        tellHypnotist(sender, "[deepen] They do not let themselves be taken deeper this way.");
        break;
      case "cooldown":
        tellHypnotist(sender, `[deepen] The last one is still settling. Try again in ${r.seconds}s.`);
        break;
      case "needs-command":
        tellHypnotist(sender, "[deepen] Give them a suggestion to follow first; the last deepening needs something to settle on.");
        break;
    }
    return true;
  }
  function reportSurfacing(sender, r, lead) {
    if (r.kind === "woke") {
      announce("deepen-woke");
      tellHypnotist(sender, `[deepen] ${lead} fight their way up and out of it. They are awake.`);
      return;
    }
    if (r.crossed) {
      announce("deepen-surface");
      tellHypnotist(sender, `[deepen] ${lead} push back up. They are ${r.band}.`);
    } else {
      tellPlayer(flavor("deepen-rise"));
      tellHypnotist(sender, `[deepen] ${lead} push back up a little.`);
    }
  }
  function handleTriggerFiring(sender, content) {
    const text2 = normalize(content);
    if (!text2) return false;
    if (isForcedEcho(sender, content)) return false;
    if (rereadingRest) return false;
    fireEventCompulsions("speak", sender);
    const matched = triggersFiredBy(sender, text2);
    if (!matched.length) return false;
    for (const trigger of matched) {
      if (installerHasSession(trigger)) {
        log(`trigger "${trigger.phrase}" suppressed \u2014 installer already has a live session`);
        continue;
      }
      fireTrigger(trigger, sender);
    }
    return true;
  }
  function applyActionById(id) {
    if (id === REAL_ACTION) {
      const f = getFeatures();
      if (bindingsShown()) makeReal((k) => f[k] ? null : "not enabled");
      return;
    }
    const see = parseSeeId(id);
    if (see) {
      if (getFeatures().illusionControl) showSee(see);
      return;
    }
    if (id.startsWith("touch:")) {
      const word = id.slice("touch:".length);
      if (word === "all") setAllSelfTouchBlocked(true);
      else if (BODY_PARTS[word]) setBodyPartBlocked(word, BODY_PARTS[word], true);
      return;
    }
    SUGGESTIONS.find((s) => s.id === id)?.run();
  }
  function undoActionById(id) {
    if (id === REAL_ACTION) {
      unmakeReal();
      return;
    }
    if (id.startsWith(SEE_PREFIX)) {
      clearIllusion();
      return;
    }
    if (id.startsWith("touch:")) {
      const word = id.slice("touch:".length);
      if (word === "all") setAllSelfTouchBlocked(false);
      else if (BODY_PARTS[word]) setBodyPartBlocked(word, BODY_PARTS[word], false);
      return;
    }
    SUGGESTIONS.find((s) => s.id === id)?.undo?.();
  }
  function holdRecord(t) {
    return { key: timerKey(t), actions: t.actions, until: timerDeadline(timerKey(t)) };
  }
  function restoreHold(saved) {
    const trigger = listTriggers().find((t) => timerKey(t) === saved.key);
    if (!trigger) {
      log(`recovery: trigger ${saved.key} no longer exists, nothing to restore`);
      return;
    }
    for (const id of saved.actions) {
      try {
        applyActionById(id);
      } catch (err) {
        warn(`recovery: could not re-apply "${id}":`, err);
      }
    }
    markActive(saved.key);
    const remaining = saved.until ? saved.until - Date.now() : 0;
    if (remaining > 0) {
      scheduleTimer(saved.key, remaining, () => {
        undoTrigger(trigger);
        tellPlayer("Whatever was holding you loosens on its own.");
      });
    }
    saveForReconnect();
    log(
      `recovery: trigger "${trigger.phrase}" restored with ${remaining > 0 ? `${Math.round(remaining / 6e4)} min left` : "no clock"}`
    );
  }
  function plantedEntryOf(t) {
    const now = triggerStrength(t);
    return {
      word: t.phrase,
      when: t.fireOn ? describeCondition(t) : "",
      does: t.actions.map(describeAction),
      strength: now < TRIGGER_GHOST_THRESHOLD ? "a vague pull only" : now >= t.plantedDepth ? "full strength" : `fading, reaches ${tierLabel(tierOf(now))}`,
      once: !!t.oneShot,
      holding: isTriggerInEffect(t)
    };
  }
  function plantedTriggersOf(hypnotist) {
    return listTriggers().filter((t) => t.installedBy === hypnotist && !t.spent && triggerStrength(t) > 0).slice(0, MAX_PLANTED_ENTRIES);
  }
  function handleCarryControl(sender, content) {
    const text2 = normalize(content);
    if (!text2 || isSelfReferential(text2)) return false;
    if (CARRY_CANCEL.some((p) => p.test(text2))) {
      if (!isCarrierOf(sender)) return false;
      if (releaseCarried("the hypnotist took it back")) {
        tellPlayer("Whatever was going to stay with you doesn't.");
      }
      return true;
    }
    const all = CARRY_ALL.some((p) => p.test(text2));
    if (!all && !CARRY_LAST.some((p) => p.test(text2))) return false;
    if (!isSessionActiveWith(sender) || !mentionsAnyName(content, playerOwnNames())) return false;
    const wanted = all ? appliedSuggestions() : lastApplied();
    const character = ChatRoomCharacter?.find((c) => c?.MemberNumber === sender);
    const result = carryThese(sender, nameOrNumber(character, sender), wanted);
    if (result.refusal) tellHypnotist(sender, `[carry] Refused \u2014 ${result.refusal}`);
    if (result.subject) tellPlayer(result.subject);
    if (result.dropped?.length)
      tellHypnotist(sender, `[carry] The most that can stay is ${MAX_CARRIED}, so the oldest won't: ${result.dropped.map(describeAction).join("; ")}.`);
    return true;
  }
  function isWakeLine(content) {
    const text2 = normalize(content);
    if (!text2 || isSelfReferential(text2)) return false;
    return WAKE_PATTERNS.some((p) => p.test(text2));
  }
  function handleWalkingTrance(sender, content) {
    const text2 = normalize(content);
    if (!text2 || isSelfReferential(text2)) return false;
    const wantsEnter = WALK_ENTER_PATTERNS.some((p) => p.test(text2));
    const wantsLeave = isWalkingTrance() && WALK_LEAVE_PATTERNS.some((p) => p.test(text2));
    if (!wantsEnter && !wantsLeave) return false;
    if (!hasLiveSessionWith(sender)) {
      log(`heard a walking-trance line from ${sender} but they have no session with you`);
      return true;
    }
    if (!mentionsAnyName(content, playerOwnNames())) {
      log(`heard a walking-trance line from ${sender} but they didn't say your name \u2014 ignoring`);
      return true;
    }
    if (wantsEnter && !isWalkingTrance()) {
      if (enterWalkingTrance()) pulse();
      else log(`walking-trance enter from ${sender} ignored \u2014 not under`);
      return true;
    }
    if (leaveWalkingTrance()) pulse();
    return true;
  }
  function handleWakeLine(sender, content) {
    if (!isWakeLine(content)) return false;
    if (!hasLiveSessionWith(sender)) {
      log(`heard a wake keyword from ${sender} but they have no session with you`);
      return true;
    }
    if (!mentionsAnyName(content, playerOwnNames())) {
      log(`heard a wake keyword from ${sender} but they didn't say your name \u2014 ignoring`);
      return true;
    }
    wakeByHypnotist(sender);
    return true;
  }
  function handleBodyPartLine(sender, content) {
    const cmd = matchBodyPartCommand(content);
    if (!cmd) return false;
    const label = cmd.all ? "self-touch" : `touch:${cmd.word}`;
    if (!isSessionActiveWith(sender)) {
      log(`heard "${label}" from ${sender} but no active session with them \u2014 ignoring`);
      return true;
    }
    if (!mentionsAnyName(content, playerOwnNames())) {
      log(`heard "${label}" from ${sender} but they didn't say your name \u2014 ignoring`);
      return true;
    }
    const features = getFeatures();
    if (!features.hypnoEnabled || !features.selfTouchControl) {
      log(`heard "${label}" from ${sender} but selfTouchControl isn't granted`);
      return true;
    }
    const recorded = recordAction(cmd.all ? "touch:all" : `touch:${cmd.word}`);
    if (recorded) {
      tellPlayer(recorded);
      return true;
    }
    if (cmd.all) setAllSelfTouchBlocked(cmd.block);
    else setBodyPartBlocked(cmd.word, cmd.groups, cmd.block);
    noteLanded(sender);
    const actionId = cmd.all ? "touch:all" : `touch:${cmd.word}`;
    if (cmd.block) {
      noteApplied(actionId);
    } else {
      noteReleased(actionId);
      dropCarried(actionId);
    }
    log(`${cmd.block ? "blocked" : "released"} ${label}`);
    if (!cmd.block) announce("selftouch-part-release");
    else if (cmd.all) announce("selftouch-applied");
    else announceBodyPartApplied(cmd.word);
    return true;
  }
  function partGroups(word) {
    return word ? ACT_PARTS[word] ?? [] : [];
  }
  function activityWord(activity) {
    return ACT_WORD[activity] ?? activity.toLowerCase();
  }
  function repeatCount(raw) {
    const m = REPEAT_RAW.exec(raw);
    if (!m) return 1;
    const word = (m[1] ?? m[2]).toLowerCase();
    const n = /^\d+$/.test(word) ? Number(word) : SAY_TIME_WORDS[word] ?? 1;
    return Math.max(1, Math.min(MAX_TOUCH_TIMES, n));
  }
  function matchActivityCommand(content) {
    const text2 = normalize(content);
    if (!text2 || isSelfReferential(text2) || COMMAND_NEGATION.test(text2)) return null;
    const times = repeatCount(content);
    const withTimes = (cmd) => times > 1 ? { ...cmd, times } : cmd;
    if (SIP_SELF.some((p) => p.test(text2))) return withTimes({ kind: "sip" });
    if (GENITAL_SELF.test(text2)) return withTimes({ kind: "genital" });
    if (VAGUE_SELF.test(text2)) return withTimes({ kind: "vague" });
    const words = Object.keys(ACT_PARTS).sort((a, b2) => b2.length - a.length);
    for (const v of ACTIVITY_VERBS) {
      if (v.othersOnly || !v.re.test(text2)) continue;
      for (const word of v.parts ? words.filter((w) => v.parts.includes(w)) : words) {
        const at = v.adjacent ? new RegExp(`${v.re.source} your ${word}\\b`) : new RegExp(`\\byour ${word}\\b`);
        if (at.test(text2)) return withTimes({ kind: "part", activity: v.activity, word });
      }
    }
    const b = BARE_ACTS.find((a) => a.patterns.some((p) => p.test(text2)));
    if (b) return withTimes({ kind: "bare", key: b.key });
    return null;
  }
  function activityActionId(cmd) {
    const times = cmd.times && cmd.times > 1 ? `*${cmd.times}` : "";
    if (cmd.kind === "vague") return `act:vague${times}`;
    if (cmd.kind === "genital") return `act:genital${times}`;
    if (cmd.kind === "sip") return `act:sip${times}`;
    if (cmd.kind === "bare") return `act:bare:${cmd.key}${times}`;
    return `act:${cmd.activity}:${cmd.word}${times}`;
  }
  function parseActId(id) {
    const star = id.lastIndexOf("*");
    if (star < 0) return { base: id, times: 1 };
    const n = Number(id.slice(star + 1));
    return { base: id.slice(0, star), times: Number.isInteger(n) && n > 1 ? Math.min(n, MAX_TOUCH_TIMES) : 1 };
  }
  function pickVagueZone() {
    const reachable = VAGUE_ZONES.filter((g) => {
      try {
        return (ActivityAllowedForGroup(Player, g) || []).some((a) => a?.Activity?.Name === "Caress");
      } catch {
        return false;
      }
    });
    return reachable.length ? reachable[Math.floor(Math.random() * reachable.length)] : null;
  }
  function runCommandedActivity(activityName, groupNames, target = Player, tool) {
    const family2 = target?.AssetFamily ?? Player?.AssetFamily ?? "Female3DCG";
    for (const groupName of groupNames) {
      let allowed = [];
      try {
        allowed = ActivityAllowedForGroup(target, groupName) || [];
      } catch {
        allowed = [];
      }
      const matching = allowed.filter((a) => a?.Activity?.Name === activityName && (!a?.Item || itemIsTool(a.Item, tool)));
      const itemActivity = tool ? matching[0] : [...matching].sort((x, y) => toolRank(x?.Item) - toolRank(y?.Item))[0];
      if (!itemActivity) continue;
      const groupObj = typeof AssetGroupGet === "function" ? AssetGroupGet(family2, groupName) : null;
      if (!groupObj) continue;
      try {
        beginCommandedActivity();
        ActivityRun(Player, target, groupObj, itemActivity);
      } finally {
        endCommandedActivity();
      }
      return groupName;
    }
    return null;
  }
  function performActivityAction(fullId) {
    const id = parseActId(fullId).base;
    if (id === "act:vague") {
      const zone = pickVagueZone();
      return zone ? runCommandedActivity("Caress", [zone]) != null : false;
    }
    if (id === "act:genital") return runCommandedActivity("MasturbateHand", ["ItemVulva"]) != null;
    if (id === "act:sip") return runCommandedActivity("SipItem", ["ItemMouth"]) != null;
    if (id.startsWith("act:bare:")) return runBareAct(id.slice("act:bare:".length));
    const [, activity, word] = id.split(":");
    const groups = partGroups(word);
    return activity && groups.length ? runCommandedActivity(activity, groups) != null : false;
  }
  function bareActPossible(act) {
    return act.tries.some(([activity, group]) => {
      try {
        return (ActivityAllowedForGroup(Player, group) || []).some((a) => a?.Activity?.Name === activity);
      } catch {
        return false;
      }
    });
  }
  function runBareAct(key) {
    const act = BARE_ACTS.find((a) => a.key === key);
    if (!act) return false;
    return act.tries.some(([activity, group]) => runCommandedActivity(activity, [group]) != null);
  }
  function bindReminder(name) {
    return `[suggestion] Only they see it, and it doesn't hold them: they can still move and use their hands, and the room sees them free. To make it hold, say "${name}, the ropes feel real".`;
  }
  function realAllowedNow(key) {
    if (!getFeatures()[key]) return "not enabled";
    return depthRefusal(key);
  }
  function handleFeelReal(sender, content) {
    const kind = matchFeelReal(content);
    if (!kind) return false;
    const generic = !/\b(?:ropes?|cuffs|handcuffs|chains?|tape|gag|blindfold|bonds|bindings|restraints|knots)\b/.test(content.toLowerCase());
    if (generic && !bindingsShown() && !isRecording() && !isReal()) return false;
    if (!isSessionActiveWith(sender)) {
      log(`heard "feel real" from ${sender} but no active session with them`);
      return true;
    }
    if (!mentionsAnyName(content, playerOwnNames())) return true;
    if (!getFeatures().hypnoEnabled) return true;
    if (kind === "unreal") {
      if (unmakeReal()) {
        tellPlayer("The bindings are only a picture again. Nothing holds you.");
        noteReleased(REAL_ACTION);
        dropCarried(REAL_ACTION);
        noteLanded(sender);
      } else tellHypnotist(sender, "[suggestion] Nothing to let go: the bindings weren't holding them.");
      return true;
    }
    const recorded = recordAction(REAL_ACTION);
    if (recorded) {
      tellPlayer(recorded);
      return true;
    }
    if (!bindingsShown()) {
      tellHypnotist(sender, `[suggestion] Nothing to make real: they don't see any bindings right now. Show them first ("you see yourself tied up").`);
      return true;
    }
    const r = makeReal(realAllowedNow);
    tellHypnotist(sender, realReport(r));
    if (r.applied.length) {
      tellPlayer("The bindings stop being a picture. They hold you.");
      noteApplied(REAL_ACTION);
      noteLanded(sender);
    }
    return true;
  }
  function seeKindOf(id) {
    if (id === REAL_ACTION) return "bind";
    return parseSeeId(id)?.kind ?? null;
  }
  function trackSee(kind) {
    for (const a of appliedSuggestions()) if (a !== REAL_ACTION && seeKindOf(a) === kind) noteReleased(a);
    const cur = currentSee(kind);
    if (cur) noteApplied(seeActionId(cur));
  }
  function handleSeeRelease(sender, content) {
    const kind = matchSeeRelease(content);
    if (!kind || !currentSee(kind)) return false;
    const carriedKind = carriedIds().some((c) => seeKindOf(c) === kind);
    if (!isSessionActiveWith(sender) && !(isCarrierOf(sender) && carriedKind)) {
      log(`heard an illusion release from ${sender} but no active session with them`);
      return true;
    }
    if (!mentionsAnyName(content, playerOwnNames())) return true;
    clearSee(kind);
    for (const a of [...appliedSuggestions(), ...carriedIds()]) {
      if (seeKindOf(a) !== kind) continue;
      noteReleased(a);
      dropCarried(a);
    }
    tellPlayer(kind === "bind" ? "You look again, and there is nothing on you holding you at all." : "You look down, and your clothes are there after all.");
    noteLanded(sender);
    return true;
  }
  function handleSeeIllusion(sender, content) {
    const see = matchSeeIllusion(content);
    if (!see) return false;
    if (!isSessionActiveWith(sender)) {
      log(`heard an illusion from ${sender} but no active session with them`);
      return true;
    }
    if (!mentionsAnyName(content, playerOwnNames())) {
      log(`heard an illusion from ${sender} but they didn't say your name \u2014 ignoring`);
      return true;
    }
    landSee(sender, see);
    return true;
  }
  function handlePickedItem(sender, message) {
    const see = typeof message?.id === "string" ? parseSeeId(message.id) : null;
    if (!see || see.kind !== "bind" || see.ghosts.length !== 1) {
      log(`see-item from ${sender}: not one item`);
      return;
    }
    const g = see.ghosts[0];
    const asset = typeof AssetGet === "function" ? AssetGet(Player?.AssetFamily ?? "Female3DCG", g.group, g.asset) : null;
    if (!asset || asset?.Group?.Category !== "Item") {
      tellHypnotist(sender, `[suggestion] Their client doesn't know that item (${g.group}/${g.asset}).`);
      return;
    }
    if (!isSessionActiveWith(sender)) {
      log(`see-item from ${sender} but no active session with them`);
      return;
    }
    landSee(sender, see);
  }
  function landSee(sender, see) {
    const f = getFeatures();
    if (!f.hypnoEnabled || !f.illusionControl) {
      tellHypnotist(sender, '[suggestion] Refused \u2014 they have not enabled "Illusions".');
      return;
    }
    const id = seeActionId(see);
    const recorded = recordAction(id);
    if (recorded) {
      tellPlayer(recorded);
      return;
    }
    const refusal = depthRefusal("illusionControl");
    if (refusal) {
      tellHypnotist(sender, `[suggestion] Refused \u2014 an illusion ${refusal}.`);
      return;
    }
    const result = showSee(see);
    if (!result) {
      tellHypnotist(sender, "[suggestion] It didn't take: their client couldn't draw it.");
      return;
    }
    tellPlayer(seeLine(see));
    trackSee(see.kind);
    if (result === "replaced") {
      noteReleased("illusion-block");
      dropCarried("illusion-block");
    }
    noteLanded(sender);
    if (result === "replaced") tellHypnotist(sender, "[suggestion] It replaces the frozen-outfit illusion they had.");
    if (see.kind === "bind") {
      if (isReal()) tellHypnotist(sender, realReport(makeReal(realAllowedNow)));
      else tellHypnotist(sender, bindReminder(Player?.Nickname || Player?.Name || "Missy"));
    }
    return;
  }
  function handlePhantomTouch(sender, content) {
    const touch = matchPhantomTouch(content);
    if (!touch) return false;
    if (!isSessionActiveWith(sender)) {
      log(`heard a phantom touch from ${sender} but no active session with them`);
      return true;
    }
    if (!mentionsAnyName(content, playerOwnNames())) {
      log(`heard a phantom touch from ${sender} but they didn't say your name \u2014 ignoring`);
      return true;
    }
    const f = getFeatures();
    if (!f.hypnoEnabled || !f.arousalControl) {
      tellHypnotist(sender, '[suggestion] Refused \u2014 they have not enabled "Arousal & Orgasm".');
      return true;
    }
    const recorded = recordAction(phantomActionId(touch));
    if (recorded) {
      tellPlayer(recorded);
      return true;
    }
    const refusal = depthRefusal("arousalControl");
    if (refusal) {
      tellHypnotist(sender, `[suggestion] Refused \u2014 a phantom touch ${refusal}.`);
      return true;
    }
    const result = feelPhantom(touch);
    if (result === "numb") tellHypnotist(sender, "[suggestion] It lands on nothing: they're numb to touch right now.");
    else {
      if (result === "no-arousal") tellHypnotist(sender, "[suggestion] They feel it, but their arousal meter is off in BC, so it doesn't arouse them.");
      noteLanded(sender);
    }
    return true;
  }
  function handleActivityCommand(sender, content) {
    const cmd = matchActivityCommand(content);
    if (!cmd) return false;
    if (cmd.kind === "bare" && cmd.key === "moan") {
      const act = BARE_ACTS.find((a) => a.key === "moan");
      if (act && !bareActPossible(act)) return false;
    }
    if (!isSessionActiveWith(sender)) {
      log(`heard an activity command from ${sender} but no active session with them`);
      return true;
    }
    if (!mentionsAnyName(content, playerOwnNames())) {
      log(`heard an activity command from ${sender} but they didn't say your name \u2014 ignoring`);
      return true;
    }
    const f = getFeatures();
    if (!f.hypnoEnabled || !f.compelActivity) {
      tellHypnotist(sender, '[command] Refused \u2014 they have not enabled "Made to act".');
      return true;
    }
    const recorded = recordAction(activityActionId(cmd));
    if (recorded) {
      tellPlayer(recorded);
      return true;
    }
    const refusal = depthRefusal("compelActivity");
    if (refusal) {
      tellHypnotist(sender, `[command] Refused \u2014 ${refusal}.`);
      return true;
    }
    if (Player?.HasEffect?.("Freeze") && !heldByUs("Freeze")) {
      tellHypnotist(sender, "[command] Refused \u2014 a restraint has them frozen; they cannot move to.");
      return true;
    }
    if (cmd.kind === "vague") {
      runVagueTouch(sender);
      repeatTouch(sender, cmd.times, () => {
        const pick3 = pickVagueZone();
        return pick3 ? runCommandedActivity("Caress", [pick3]) != null : false;
      });
      return true;
    }
    if (cmd.kind === "bare") {
      const act = BARE_ACTS.find((a) => a.key === cmd.key);
      if (!runBareAct(cmd.key)) {
        const why = act.gagged ? "BC only makes that sound through a gag, and they aren't wearing one that does" : cmd.key === "struggle" ? "there is nothing tying their arms or legs to struggle against" : "something holding them won't let them";
        tellHypnotist(sender, `[command] It won't land right now: ${why}.`);
        return true;
      }
      tellPlayer("Your body does it without waiting for you to decide.");
      noteLanded(sender);
      repeatTouch(sender, cmd.times, () => runBareAct(cmd.key));
      return true;
    }
    if (cmd.kind === "sip") {
      if (!runCommandedActivity("SipItem", ["ItemMouth"])) {
        tellHypnotist(sender, "[command] They can't take a sip right now: nothing to drink in their hand, their hands bound, or their mouth blocked.");
        return true;
      }
      tellPlayer("You lift your drink and sip before you've thought about it.");
      noteLanded(sender);
      repeatTouch(sender, cmd.times, () => runCommandedActivity("SipItem", ["ItemMouth"]) != null);
      return true;
    }
    const activity = cmd.kind === "genital" ? "MasturbateHand" : cmd.activity;
    const groups = cmd.kind === "genital" ? ["ItemVulva"] : partGroups(cmd.word);
    const landed = runCommandedActivity(activity, groups);
    if (!landed) {
      tellHypnotist(sender, `[command] "${activityWord(activity)}" won't land there right now \u2014 bound, out of reach, or not somewhere it works.`);
      return true;
    }
    tellPlayer("Your body does it without waiting for you to decide.");
    noteLanded(sender);
    repeatTouch(sender, cmd.times, () => runCommandedActivity(activity, groups) != null);
    return true;
  }
  function repeatTouch(sender, times, touch) {
    let left = (times ?? 1) - 1;
    if (left <= 0) return;
    const tick2 = () => {
      if (!isSessionActiveWith(sender) || !getFeatures().compelActivity || Player?.HasEffect?.("Freeze") && !heldByUs("Freeze")) {
        log(`repeated touch stopped with ${left} to go \u2014 no longer allowed`);
        return;
      }
      if (!touch()) {
        tellHypnotist(sender, `[command] Stopped after fewer touches than asked \u2014 it would not land again.`);
        return;
      }
      left--;
      if (left > 0) scheduleTimer("compel-repeat", TRIGGER_STEP_BASE_MS + Math.random() * TRIGGER_STEP_JITTER_MS, tick2);
    };
    scheduleTimer("compel-repeat", TRIGGER_STEP_BASE_MS + Math.random() * TRIGGER_STEP_JITTER_MS, tick2);
  }
  function runVagueTouch(sender) {
    const pick3 = pickVagueZone();
    if (!pick3) {
      tellHypnotist(sender, "[command] Too vague \u2014 and nothing is within reach right now anyway.");
      return true;
    }
    const landed = runCommandedActivity("Caress", [pick3]);
    tellHypnotist(sender, "[command] Too vague \u2014 her hands wander on their own. Name a part to steer them.");
    if (landed) tellPlayer("Your hands move on their own, with no place in mind.");
    return true;
  }
  function toolRank(item2) {
    if (!item2) return 3;
    const g = String(item2?.Asset?.Group?.Name ?? "");
    if (TOOL_GROUPS.gag(g)) return 0;
    if (TOOL_GROUPS.strap(g)) return 1;
    if (TOOL_GROUPS.dildo(g)) return 2;
    if (TOOL_GROUPS.cock(g)) return 9;
    return 3;
  }
  function itemIsTool(item2, tool) {
    return !tool || TOOL_GROUPS[tool](String(item2?.Asset?.Group?.Name ?? ""));
  }
  function matchTargetedActivityCommand(content, roster) {
    const cmd = matchTargetedRaw(content, roster);
    if (!cmd?.activity.startsWith("Penetrate")) return cmd;
    const text2 = normalize(content);
    const tool = TOOL_WORDS.find(([re]) => re.test(text2))?.[1];
    const fast = PENETRATE_FAST.test(text2);
    return { ...cmd, ...fast ? { activity: "PenetrateFast" } : {}, ...tool ? { tool } : {} };
  }
  function matchTargetedRaw(content, roster) {
    const text2 = normalize(content);
    if (!text2 || isSelfReferential(text2) || COMMAND_NEGATION.test(text2)) return null;
    const names = [...new Set(roster.map((n) => normalize(String(n ?? ""))).filter((n) => n && n !== "me" && n !== "my"))].sort((a, b) => b.length - a.length);
    const allWords = Object.keys(ACT_PARTS).sort((a, b) => b.length - a.length);
    for (const v of ACTIVITY_VERBS) {
      if (v.selfOnly) continue;
      const part = `(${(v.parts ? allWords.filter((w) => v.parts.includes(w)) : allWords).join("|")})`;
      const hit = (rest, lead) => {
        const m = new RegExp(`^${lead}(?: s)? ${part}\\b`).exec(rest) ?? new RegExp(`^${lead} (?:on|by|in) (?:the|her|his|their|my) ${part}\\b`).exec(rest);
        if (m) return { word: m[1] };
        if (!v.parts) {
          const other = new RegExp(`^${lead}(?: s| on (?:the|her|his|their|my)) ([a-z]+)`).exec(rest);
          if (other) return { word: null, unknownPart: other[1] };
        }
        if (v.defaultPart) {
          const adv = "(?: (?:now|please|gently|softly|tight|tightly|close|closer|hard|harder|rough|roughly|slowly|slow|fast|faster|deep|deeply|for me|for us))*";
          return new RegExp(`^${lead}${adv}(?: with (?:your|her|his|their|the|that|a) [a-z]+(?: on| gag)?)?${adv}$`).test(rest) ? { word: v.defaultPart } : null;
        }
        if (v.parts) return null;
        return new RegExp(`^${lead}\\b`).test(rest) ? { word: null } : null;
      };
      for (const m of text2.matchAll(new RegExp(`${v.re.source} (.+)$`, "g"))) {
        const rest = m[m.length - 1];
        if (/^feel\b/.test(m[0])) continue;
        const mine = new RegExp(`^my ${part}\\b`).exec(rest);
        if (mine) return { activity: v.activity, target: "me", word: mine[1] };
        const me2 = hit(rest, "me");
        if (me2) return { activity: v.activity, target: "me", ...me2 };
        for (const n of names) {
          const got = hit(rest, n);
          if (got) return { activity: v.activity, target: n, ...got };
        }
      }
    }
    return null;
  }
  function roomOthers() {
    const roster = Array.isArray(ChatRoomCharacter) ? ChatRoomCharacter : [];
    return roster.filter((c) => c?.MemberNumber && c.MemberNumber !== Player?.MemberNumber);
  }
  function itemPermissionBlocks(target) {
    try {
      if (typeof ServerChatRoomGetAllowItem === "function") return ServerChatRoomGetAllowItem(Player, target) === false;
    } catch {
    }
    return target?.AllowItem === false;
  }
  function ownRefusalReason(hyp, word, groups) {
    if (itemPermissionBlocks(hyp))
      return "your BC item permissions don't let them use items on you. Whitelist them, or lower your item permission";
    if (hyp?.ArousalSettings?.Active === "Inactive")
      return "your BC arousal preference is set to Inactive, which turns activities on you off";
    if (typeof PreferenceGetArousalZone === "function") {
      try {
        const closed = groups.every((g) => (PreferenceGetArousalZone(hyp, g)?.Factor ?? 1) <= 0);
        if (closed) return `your BC arousal zones have your ${word} set to no`;
      } catch {
      }
    }
    return "something blocks it in BC \u2014 your arousal settings for that activity or zone, or they cannot reach (gagged, hands bound, too far away)";
  }
  function wearsPenetrateItem(tool) {
    try {
      if (typeof CharacterItemsForActivity === "function") return CharacterItemsForActivity(Player, "PenetrateItem").some((i) => itemIsTool(i, tool));
    } catch {
    }
    return (Player?.Appearance ?? []).some(
      (i) => [...i?.Property?.AllowActivity ?? [], ...i?.Asset?.AllowActivity ?? []].includes("PenetrateItem") && itemIsTool(i, tool)
    );
  }
  function handleTargetedActivityCommand(sender, content) {
    const roster = roomOthers();
    const cmd = matchTargetedActivityCommand(content, roster.flatMap(namesOf));
    if (!cmd) return false;
    if (!isSessionActiveWith(sender)) {
      log(`heard a targeted activity command from ${sender} but no active session with them`);
      return true;
    }
    if (!mentionsAnyName(content, playerOwnNames())) {
      log(`heard a targeted activity command from ${sender} but they didn't say your name \u2014 ignoring`);
      return true;
    }
    const f = getFeatures();
    if (!f.hypnoEnabled || !f.compelActivity) {
      tellHypnotist(sender, '[command] Refused \u2014 they have not enabled "Made to act".');
      return true;
    }
    let target;
    if (cmd.target === "me") {
      target = roster.find((c) => c.MemberNumber === sender);
    } else {
      const hits = roster.filter((c) => namesOf(c).some((n) => normalize(n) === cmd.target));
      if (hits.length > 1) {
        tellHypnotist(sender, `[command] Refused \u2014 more than one person here answers to "${cmd.target}". I won't guess which.`);
        return true;
      }
      target = hits[0];
    }
    if (!target) {
      tellHypnotist(sender, "[command] Refused \u2014 I can't find who that's aimed at in the room.");
      return true;
    }
    const onHypnotist = target.MemberNumber === sender;
    const verb = activityWord(cmd.activity);
    if (!onHypnotist && !f.compelTouchOthers) {
      tellHypnotist(sender, '[command] Refused \u2014 they have not enabled "Made to touch others".');
      return true;
    }
    if (isRecording()) {
      tellHypnotist(sender, "[command] Not recorded \u2014 a trigger can't aim at a person yet, only at themselves.");
      return true;
    }
    const refusal = depthRefusal("compelActivity");
    if (refusal) {
      tellHypnotist(sender, `[command] Refused \u2014 ${refusal}.`);
      return true;
    }
    if (Player?.HasEffect?.("Freeze") && !heldByUs("Freeze")) {
      tellHypnotist(sender, "[command] Refused \u2014 a restraint has them frozen; they cannot move to.");
      return true;
    }
    if (cmd.unknownPart) {
      tellHypnotist(sender, `[command] I don't know "${cmd.unknownPart}" as a body part, so nothing happened.`);
      return true;
    }
    const word = cmd.word ?? DEFAULT_PART2[cmd.activity] ?? null;
    if (!word) {
      const who = onHypnotist ? "my" : `${cmd.target}'s`;
      tellHypnotist(sender, `[command] Name a part \u2014 "${verb}" has no obvious spot. For example: "${verb} ${who} arms".`);
      return true;
    }
    const groups = partGroups(word);
    const landed = itemPermissionBlocks(target) ? null : runCommandedActivity(cmd.activity, groups, target, cmd.tool);
    if (!landed) {
      if (cmd.activity.startsWith("Penetrate") && !wearsPenetrateItem(cmd.tool)) {
        tellHypnotist(
          sender,
          cmd.tool ? `[command] Refused \u2014 they don't have ${TOOL_NAME[cmd.tool]} to do that with.` : "[command] Refused \u2014 they have nothing to do that with: no strap-on, dildo in hand or dildo gag."
        );
        return true;
      }
      if (onHypnotist && cmd.activity === "SuckPenetrateItem") {
        tellHypnotist(sender, `[command] "suck" didn't land on you \u2014 you need a strap-on on or a penis, nothing over it, and their mouth free (not gagged), and your BC settings have to allow it there.`);
        return true;
      }
      if (onHypnotist && cmd.activity.startsWith("Penetrate")) {
        tellHypnotist(sender, `[command] "${verb}" didn't land on you \u2014 your ${word} has to be bare and empty (no clothing, belt or toy in the way, and an open mouth for a mouth), and your BC settings have to allow it there. A dildo in hand needs their hands free; a dildo gag needs nothing else over their mouth.`);
        return true;
      }
      if (onHypnotist) tellHypnotist(sender, `[command] "${verb}" didn't land on you \u2014 ${ownRefusalReason(target, word, groups)}.`);
      else tellHypnotist(sender, `[command] "${verb}" didn't land.`);
      return true;
    }
    log(`commanded ${cmd.activity} on ${target.MemberNumber}'s ${landed}`);
    tellPlayer("Your body moves to them without waiting for you to decide.");
    pulse();
    return true;
  }
  function handleSpokenLine(sender, content) {
    if (sender !== Player?.MemberNumber && accessLevelOf(sender) === "blocked") {
      log(`ignored a line from ${sender}: blocked`);
      return;
    }
    if (!hearsLine(sender, mentionsAnyName(content, playerOwnNames()))) {
      log(`did not hear ${sender}: hearing only ${hearingMode()?.kind === "voice" ? "one voice" : "her name"}`);
      return;
    }
    if (!rereadingRest) {
      conditionFailedOnLine = false;
      toldNotRecordingOnLine = false;
    }
    if (commandQueue.length && !rereadingRest && isControlLine(content)) flushCommands();
    if (!rereadingRest && personCondition(content) && handleTriggerControl(sender, content)) return;
    const scope = scopeToAddressee(content, playerOwnNames(), otherRoomNames(sender));
    const line = scope.text;
    if (line !== null) {
      if (handleTriggerRemoval(sender, line)) return;
      if (handleTriggerControl(sender, line)) return;
      if (handleCarryControl(sender, line)) return;
      if (handleTriggerRelease(sender, line)) return;
      if (handleReinforcement(sender, line)) return;
    } else if (isTriggerRemovalLine(content)) {
      return;
    } else if (isTriggerReleaseLine(content)) {
      if (scope.ambiguous) handleTriggerRelease(sender, content);
      return;
    }
    if (handleTriggerFiring(sender, content)) return;
    if (line === null) {
      if (scope.ambiguous) {
        if (isSessionActiveWith(sender))
          tellHypnotist(
            sender,
            "[command] That line named more than one person and it was not clear which part was meant for me. Give each subject their own line."
          );
        log(`ambiguous multi-subject line from ${sender} \u2014 refusing rather than guessing which part is ours`);
      }
      return;
    }
    if (handleWakeLine(sender, line)) return;
    if (shouldPace(sender, line)) {
      enqueueCommand(sender, line);
      return;
    }
    if (commandQueue.length && isReleaseLine(line)) flushCommands();
    landCommand(sender, line);
  }
  function commandDelayMs(roll = Math.random) {
    return COMMAND_MIN_MS + COMMAND_SPREAD_MS * (roll() + roll() + roll()) / 3;
  }
  function isReleaseLine(line) {
    const id = matchSuggestion(line);
    if (id && SUGGESTIONS.find((s) => s.id === id)?.release) return true;
    const part = matchBodyPartCommand(line);
    return !!part && !part.block;
  }
  function shouldPace(sender, line) {
    if (!commandPacing || rereadingRest || isRecording()) return false;
    if (!isSessionActiveWith(sender) || !mentionsAnyName(line, playerOwnNames())) return false;
    return !isReleaseLine(line);
  }
  function enqueueCommand(sender, line) {
    const now = Date.now();
    const from = Math.max(now, commandQueue[commandQueue.length - 1]?.due ?? 0);
    commandQueue.push({ sender, line, due: from + commandDelayMs() });
    if (commandQueue.length === 1) scheduleNextCommand();
  }
  function scheduleNextCommand() {
    const next = commandQueue[0];
    if (!next) return;
    scheduleTimer(COMMAND_PACE_TIMER, Math.max(0, next.due - Date.now()), () => {
      landNextCommand();
      scheduleNextCommand();
    });
  }
  function landNextCommand() {
    const next = commandQueue.shift();
    if (!next) return;
    try {
      landCommand(next.sender, next.line);
    } catch (err) {
      warn("a waiting command failed:", err);
    }
  }
  function flushCommands() {
    cancelTimer(COMMAND_PACE_TIMER);
    while (commandQueue.length) landNextCommand();
  }
  function isControlLine(content) {
    const text2 = normalize(content);
    return !!parseTriggerControl(content) || [...CARRY_LAST, ...CARRY_ALL, ...CARRY_CANCEL].some((p) => p.test(text2));
  }
  function landCommand(sender, line) {
    if (handleWalkingTrance(sender, line)) return;
    if (handleDeepening(sender, line)) return;
    if (handleSeeRelease(sender, line)) return;
    if (handleFeelReal(sender, line)) return;
    if (handleSeeIllusion(sender, line)) return;
    if (handlePhantomTouch(sender, line)) return;
    if (handleBodyPartLine(sender, line)) return;
    if (handleTargetedActivityCommand(sender, line)) return;
    if (handleActivityCommand(sender, line)) return;
    const id = matchSuggestion(line);
    if (!id) return;
    const suggestion = SUGGESTIONS.find((s) => s.id === id);
    if (!suggestion) return;
    const carriedRelease = !!suggestion.release && !!suggestion.releaseOf && isCarrierOf(sender) && (releasesOf(suggestion).some(isCarried) || suggestion.id === "illusion-release" && carriedIds().some((c) => c.startsWith(SEE_PREFIX)));
    if (!isSessionActiveWith(sender) && !carriedRelease) {
      log(`heard "${id}" from ${sender} but no active session with them \u2014 ignoring`);
      return;
    }
    if (!mentionsAnyName(line, playerOwnNames())) {
      log(`heard "${id}" from ${sender} but they didn't say your name \u2014 ignoring`);
      return;
    }
    const features = getFeatures();
    const blocked = blockedReason(suggestion, sender, features);
    if (blocked) {
      log(`heard "${id}" from ${sender} but ${blocked}`);
      tellHypnotist(sender, `[suggestion] Refused \u2014 "${suggestion.id}" ${blocked}.`);
      return;
    }
    const recorded = recordAction(id);
    if (recorded) {
      tellPlayer(recorded);
      return;
    }
    log(`matched suggestion "${id}" in: ${line}`);
    const outcome = suggestion.run(sender) || id;
    if (outcome !== id) tellHypnotist(sender, `[suggestion] "${id}" matched but did not land: ${outcome}.`);
    else noteLanded(sender);
    if (Array.isArray(suggestion.permission) && !suggestion.release) {
      const { applied: applied2, skipped } = reachableCategories(suggestion.permission, features);
      if (skipped.length && applied2.length) {
        const word = (k) => CATEGORY_WORDS[k] ?? k;
        tellHypnotist(
          sender,
          `[suggestion] "${id}" took for ${applied2.map(word).join(", ")}; not ${skipped.map((s) => `${word(s.key)} (${s.why})`).join(", ")}.`
        );
      }
    }
    announce(outcome);
    if (suggestion.release) {
      for (const of of releasesOf(suggestion)) {
        noteReleased(of);
        dropCarried(of);
      }
      if (id === "illusion-release" || id === "awareness-release") {
        for (const c of [...appliedSuggestions(), ...carriedIds()]) {
          if (!c.startsWith(SEE_PREFIX)) continue;
          noteReleased(c);
          dropCarried(c);
        }
      }
    } else if (!HEARING_IDS.includes(id) && !FACE_IDS.includes(id)) {
      noteApplied(id);
    }
  }
  var ORGASM_DENIED_UNTIL, UNDRESS_IS_THE_OBJECT, CATEGORY_WORDS, HEARING_IDS, SIGHT_IDS, STANCE_IDS, ARM_IDS, POSE_SUGGESTIONS, EYE_FACE_IDS, MOUTH_FACE_IDS, BROW_FACE_IDS, FLUID_FACE_IDS, FACE_IDS, NOT_HERS, bare, NEGATED2, FACE_SUGGESTIONS, SUGGESTIONS, VOCATIVE_FILLER, CLAUSE_SPLIT, OBJECT_MARKERS, OBJECT_VERBS, bareWord, PART_BLOCK, PART_RELEASE, SELF_BLOCK, SELF_RELEASE, TRIGGER_START, TRIGGER_COMMIT, TRIGGER_CANCEL, DROP_INTO, TRIGGER_DROP, OPT_SUBJ, OPT_YOU, OPT_OBEY, OPT_NUM, OPT_UNIT, NUMBER_WORDS, UNIT_MS, OPTION_PATTERNS, SAY_RAW, SAY_NORM, SAY_TIMES, SAY_TIME_WORDS, NOT_WORDS, COND_LEAD, EVERY_LEAD, WAKE_VERB, WAKE_LEAD, COND_WAKE_DELAY, COND_WAKE_NOW, COND_ARRIVE, COND_SPEAK, COND_ACTS, PAUSE, rereadingRest, conditionFailedOnLine, toldNotRecordingOnLine, TRIGGER_STEP_BASE_MS, TRIGGER_STEP_JITTER_MS, FORCED_LINE_CAP, FORCED_WINDOW_MS, forcedLineTimes, forcedCapNoticeAt, FORCED_ECHOES, ACT_REST_MS, actFiredAt, compulsionSetOffBy, COMPULSION_POLL_MS, compulsionPoll, WORN_REPEAT_MINUTES, wornRepeats, holdStartedAt, poseRefusalTold, TRIGGER_RELEASE, COMPULSION_WORDS, COMPULSION_RELEASE, ORDINAL_RE, COMPULSION_NO_SPOKEN, COMPULSION_NO_DIGIT, TRIGGER_REMOVE_ALL, TRIGGER_REMOVE_COMPULSIONS, TRIGGER_REMOVE, TRIGGER_TAKE_BACK, EXTREME_REMOVAL_REFUSED, ROW_ACTIONS, REINFORCE, DEEPEN, DEEPEN_NEGATED, CARRY_LAST, CARRY_ALL, CARRY_CANCEL, WAKE_PATTERNS, WALK_ENTER_PATTERNS, WALK_LEAVE_PATTERNS, MOUTH_WORDS, PENETRATE_WORDS, PENETRATE_FAST, ACTIVITY_VERBS, ACT_PARTS, ACT_WORD, bareNot, BARE_ACTS, COMMAND_NEGATION, GENITAL_SELF, VAGUE_SELF, SIP_SELF, MAX_TOUCH_TIMES, REPEAT_RAW, VAGUE_ZONES, DEFAULT_PART2, TOOL_WORDS, TOOL_GROUPS, TOOL_NAME, namesOf, COMMAND_PACE_TIMER, COMMAND_MIN_MS, COMMAND_SPREAD_MS, commandQueue, commandPacing;
  var init_voice = __esm({
    "src/voice.ts"() {
      init_log();
      init_names();
      init_compulsion_acts();
      init_planted();
      init_pose_states();
      init_teardown();
      init_effects();
      init_suppression();
      init_selftouch();
      init_storage();
      init_session();
      init_follow();
      init_depth();
      init_face();
      init_flavor();
      init_notify();
      init_arousal();
      init_illusion();
      init_see();
      init_messaging();
      init_feel_real();
      init_undress();
      init_carry();
      init_timers();
      init_recovery();
      init_extreme();
      init_phantom();
      init_triggers();
      ORGASM_DENIED_UNTIL = /\b(?:cannot|will not|may not|must not|not allowed|not permitted|forbidden|do not|never|no)\b.*\b(?:come|cum|orgasm|climax|finish|coming|cumming)\b.*\b(?:until|unless|till|before)\b/;
      UNDRESS_IS_THE_OBJECT = [/\bnotic(e|es|ed|ing)\b/, /\bunnoticed\b/];
      CATEGORY_WORDS = {
        suppressClothing: "clothing",
        suppressBondage: "bondage",
        suppressActivities: "touches"
      };
      HEARING_IDS = ["hear-voice", "hear-name", "words-veil"];
      SIGHT_IDS = ["sight-dim", "sight-dark", "sight-blind"];
      STANCE_IDS = ["kneel", "kneel-spread", "legs-spread", "legs-closed", "all-fours", "lie-down"];
      ARM_IDS = ["hands-behind", "arms-behind", "elbows-behind", "arms-up", "arms-out"];
      POSE_SUGGESTIONS = [
        poseSuggestion("kneel-spread", "KneelingSpread", ["kneel spread", "spread your knees"], [
          /\bkneel (?:with your knees )?(?:spread|apart)\b/,
          /\bspread your knees\b/,
          /\bknees (?:apart|spread|wide)\b/
        ]),
        poseSuggestion("legs-spread", "Spread", ["spread your legs", "stand with your legs apart"], [
          /\b(?:spread|part) your legs\b/,
          /\b(?:legs|feet) (?:apart|wide)\b/
        ]),
        poseSuggestion("legs-closed", "LegsClosed", ["legs closed", "feet together"], [
          /\b(?:legs|feet) (?:closed|together)\b/,
          /\bclose your legs\b/
        ]),
        poseSuggestion("all-fours", "AllFours", ["on all fours", "get on your hands and knees"], [
          /\bon all fours\b/,
          /\bon your hands and knees\b/
        ]),
        poseSuggestion("lie-down", "Hogtied", ["lie down", "down on your stomach"], [
          /(?<!\bi )(?<!\bwe )\b(?:lie|lay) down\b/,
          /\bon your (?:stomach|belly|front)\b/
        ]),
        // Arms. Names per DW's verified reference (docs/bc-pose-reference.md): BC has no crossed-arms
        // pose and no surrender pose, so "cross your arms" is not offered and "surrender" raises the
        // arms over the head, its closest pose.
        poseSuggestion("hands-behind", "BackCuffs", ["hands behind your back", "clasp your hands behind your back"], [
          /\bhands behind your back\b/
        ]),
        poseSuggestion("arms-behind", "BackBoxTie", ["arms behind your back", "box your arms"], [
          /\barms behind your back\b/,
          /\bbox your arms\b/
        ]),
        poseSuggestion("elbows-behind", "BackElbowTouch", ["elbows behind your back"], [
          /\belbows (?:behind your back|together)\b/
        ]),
        poseSuggestion("arms-up", "OverTheHead", ["put your hands up", "raise your arms", "hands above your head", "surrender", "hands where I can see them"], [
          /\b(?:hands|arms) up\b/,
          /\braise your (?:arms|hands)\b/,
          /\b(?:hands|arms) (?:above|over) your head\b/,
          // Bare "surrender" is also ordinary hypnosis patter ("surrender to my voice"). Kept on
          // DW's call, 2026-09-23, with the conflict noted in the wiki rather than guarded here.
          /(?<!\bi )(?<!\bwe )\bsurrender\b/,
          /\bwhere i can see them\b/
        ]),
        poseSuggestion("arms-out", "Yoked", ["hold your arms out", "yoke your arms"], [
          /\b(?:hold|put|stretch) your arms out\b/,
          /\byoke your arms\b/
        ]),
        {
          id: "arms-relax",
          examples: ["relax your arms", "arms at your sides"],
          release: true,
          releaseOf: ARM_IDS,
          permission: "postureControl",
          // "Relax your arms" is induction patter too; kept on DW's call, 2026-09-23. Like "stand",
          // it clears any arm pose, including one the subject chose themselves.
          patterns: [
            /\brelax your arms\b/,
            /\b(?:arms|hands) (?:at|by) your sides?\b/,
            /\b(?:lower|drop) your (?:arms|hands)\b/,
            /\b(?:arms|hands) down\b/
          ],
          run: () => setSuggestedPose(null, "arms") ? void 0 : "pose-blocked"
        }
      ];
      EYE_FACE_IDS = ["eyes-closed", "eyes-wide", "eyes-dazed", "eyes-hearts"];
      MOUTH_FACE_IDS = ["mouth-open", "mouth-parted", "tongue-out", "tongue-hang", "lip-bite", "smile", "grin", "smirk", "pout", "moan", "frown", "mouth-sad", "wince"];
      BROW_FACE_IDS = ["brows-raised", "brow-raise", "brows-furrow"];
      FLUID_FACE_IDS = ["drool", "tears"];
      FACE_IDS = [...EYE_FACE_IDS, ...MOUTH_FACE_IDS, ...BROW_FACE_IDS, ...FLUID_FACE_IDS, "blush", "eyes-open", "mouth-close", "face-dry", "face-relax"];
      NOT_HERS = String.raw`(?<!\b(?:i|we|a|an|your|my|her|his|their|me|us|them|him|that|the) )`;
      bare = (word) => new RegExp(String.raw`${NOT_HERS}\b${word}\b`);
      NEGATED2 = /\b(?:do not|don t|dont|never|cannot|can t|will not|won t|not)\b/;
      FACE_SUGGESTIONS = [
        // The full tongue first: "let your tongue hang out" also says "tongue out".
        faceSuggestion("tongue-hang", "Mouth", "Ahegao", ["let your tongue hang out", "tongue all the way out"], [
          /\btongue (?:all the way|hanging|lolling) out\b/,
          /\b(?:let )?your tongue (?:hang|loll|lolls|hangs)(?: out)?\b/,
          /\bahegao\b/,
          /\b(?:roll your eyes back|your eyes roll back)\b/
        ], [NEGATED2]),
        faceSuggestion("tongue-out", "Mouth", "TonguePinch", ["stick out your tongue", "tongue out", "show me your tongue"], [
          /\b(?:stick|put|poke) (?:out your tongue|your tongue out)\b/,
          /\btongue out\b/,
          /\bshow me your tongue\b/
        ], [NEGATED2]),
        faceSuggestion("mouth-open", "Mouth", "Open", ["open your mouth", "mouth open", "open wide"], [
          /\bopen your mouth\b/,
          /\b(?:keep )?your mouth open\b/,
          /\bmouth open\b/,
          /(?<!\bi )(?<!\bwe )\bopen wide\b/,
          /\bsay a+h+\b/
        ], [NEGATED2]),
        faceSuggestion("mouth-parted", "Mouth", "HalfOpen", ["part your lips", "your lips part"], [
          /\bpart your lips\b/,
          /\byour lips (?:part|fall open|drift open|come apart)\b/
        ], [NEGATED2]),
        faceSuggestion("lip-bite", "Mouth", "LipBite", ["bite your lip"], [
          /\bbite (?:on )?your (?:bottom |lower )?lip\b/
        ], [NEGATED2]),
        faceSuggestion("smile", "Mouth", "Happy", ["smile", "smile for me"], [bare("smile")], [NEGATED2]),
        faceSuggestion("grin", "Mouth", "Grin", ["grin"], [bare("grin")], [NEGATED2]),
        faceSuggestion("smirk", "Mouth", "Smirk", ["smirk"], [bare("smirk")], [NEGATED2]),
        faceSuggestion("pout", "Mouth", "Pout", ["pout", "pout for me"], [bare("pout")], [NEGATED2]),
        faceSuggestion("moan", "Mouth", "Moan", ["moan for me"], [
          /\bmoan (?:for me|for us|softly|quietly|for them)\b/
        ], [NEGATED2]),
        // v1.16.5 (DW 2026-11-22): the rest of BC's mouth, eyebrows and fluids worth asking for.
        faceSuggestion("frown", "Mouth", "Frown", ["frown"], [bare("frown")], [NEGATED2]),
        faceSuggestion("mouth-sad", "Mouth", "Sad", ["look sad", "you feel sad"], [
          /\b(?:look|feel|you are|you re) (?:so |very )?sad\b/
        ], [NEGATED2]),
        faceSuggestion("wince", "Mouth", "Pained", ["wince"], [bare("wince")], [NEGATED2]),
        {
          id: "mouth-close",
          examples: ["close your mouth", "tongue back in"],
          release: true,
          releaseOf: MOUTH_FACE_IDS,
          permission: "postureControl",
          patterns: [
            /\b(?:close|shut) your mouth\b/,
            /\bmouth (?:closed|shut)\b/,
            /\b(?:put your )?tongue (?:back )?(?:in|away)\b/,
            /\bput your tongue away\b/
          ],
          run: () => {
            clearFace("Mouth");
          }
        },
        // Eyes. Closed before open: "you cannot open your eyes" is a closing.
        faceSuggestion("eyes-closed", "Eyes", "Closed", ["close your eyes", "your eyes close", "you cannot open your eyes"], [
          /(?<!\b(?:not|never|don t|dont) )\b(?:close|shut) your eyes\b/,
          /\b(?:let )?your eyes (?:close|closing|fall closed|drift closed|flutter closed|shut)\b/,
          /\beyes closed\b/,
          /\byou (?:cannot|can t) open your eyes\b/
        ], [/\b(?:do not|don t|dont|never) (?:close|shut) your eyes\b/]),
        faceSuggestion("eyes-wide", "Eyes", "Surprised", ["eyes wide", "widen your eyes"], [
          /\beyes (?:go |open )?wide\b/,
          /\bwiden your eyes\b/
        ], [NEGATED2]),
        faceSuggestion("eyes-dazed", "Eyes", "Dazed", ["your eyes glaze over", "your eyes go blank"], [
          /\byour eyes (?:glaze|go glassy|go blank|go empty|unfocus|lose focus)/,
          /\b(?:blank|empty|glassy) eyes\b/
        ]),
        faceSuggestion("eyes-hearts", "Eyes", "Heart", ["hearts in your eyes"], [/\bhearts? in your eyes\b/], [NEGATED2]),
        {
          id: "eyes-open",
          examples: ["open your eyes", "eyes open"],
          release: true,
          releaseOf: EYE_FACE_IDS,
          permission: "postureControl",
          // "You open your eyes" after a wake condition plants a trigger, and wake itself is checked
          // before this table, so neither reaches here.
          patterns: [/\bopen your eyes\b/, /\beyes open\b/],
          run: () => {
            clearFace("Eyes");
          }
        },
        // Eyebrows (v1.16.5). One raised before both: "raise an eyebrow" is not "raise your eyebrows".
        faceSuggestion("brow-raise", "Eyebrows", "OneRaised", ["raise an eyebrow", "raise one eyebrow"], [
          /\braise (?:an|one|a single) eyebrow\b/,
          /\barch (?:an|one|your) eyebrow\b/
        ], [NEGATED2]),
        faceSuggestion("brows-raised", "Eyebrows", "Raised", ["raise your eyebrows", "eyebrows up"], [
          /\braise your (?:eye)?brows\b/,
          /\b(?:eye)?brows up\b/
        ], [NEGATED2]),
        faceSuggestion("brows-furrow", "Eyebrows", "Lowered", ["furrow your brow", "knit your brows"], [
          /\b(?:furrow|knit|lower) your (?:eye)?brows?\b/
        ], [NEGATED2]),
        // Fluids (v1.16.5). Not "cry out", which is a sound.
        faceSuggestion("drool", "Fluids", "DroolMedium", ["drool", "drool for me"], [
          bare("drool"),
          /\b(?:let yourself|start to|begin to) drool\b/
        ], [NEGATED2]),
        faceSuggestion("tears", "Fluids", "TearsMedium", ["cry", "cry for me", "tears roll down your cheeks"], [
          /(?<!\b(?:i|we|a|your|my|her|his|their|the) )\bcry\b(?! out\b)/,
          /\btears (?:roll|run|spill|stream|well up)\b/,
          /\byour eyes (?:water|fill with tears|well up)\b/
        ], [NEGATED2]),
        {
          id: "face-dry",
          examples: ["dry your eyes", "wipe your mouth"],
          release: true,
          releaseOf: FLUID_FACE_IDS,
          permission: "postureControl",
          patterns: [
            /\b(?:dry|wipe) your (?:eyes|tears|face|mouth|chin)\b/,
            /\bstop (?:crying|drooling)\b/
          ],
          run: () => {
            clearFace("Fluids");
          }
        },
        faceSuggestion("blush", "Blush", "High", ["blush", "your cheeks burn"], [
          bare("blush"),
          /\byour (?:cheeks|face) (?:burn|burns|flush|flushes|go red|goes red|turn red|turns red|turn pink|turns pink|grow warm|grows warm)\b/
        ], [NEGATED2]),
        {
          id: "face-relax",
          examples: ["relax your face", "your face relaxes"],
          release: true,
          releaseOf: FACE_IDS.filter((f) => f !== "eyes-open" && f !== "mouth-close" && f !== "face-dry" && f !== "face-relax"),
          permission: "postureControl",
          patterns: [
            /\brelax your (?:face|expression)\b/,
            /\byour (?:face|expression) (?:relaxes|softens|goes slack|goes soft|smooths out)\b/
          ],
          run: () => {
            clearFace();
          }
        }
      ];
      SUGGESTIONS = [
        // Arousal goes FIRST. Its patterns are the most specific in the table (every one names
        // arousal, an orgasm, or the edge), so it can't shadow anything below it — while the
        // reverse is not true: "you are stuck at the edge" would otherwise be eaten by
        // movement-block's "stuck", and "you cannot stand it" by the posture entry.
        {
          id: "arousal-none",
          instant: true,
          examples: ["you are not aroused", "your arousal fades", "you feel no desire"],
          permission: "arousalControl",
          patterns: [
            /\byou are (?:not|no longer) (?:\w+ ){0,2}(?:aroused|turned on|excited|horny|needy)\b/,
            /\byour (?:arousal|excitement|need|desire|heat|wanting) (?:is gone|fades|drains away|goes away|disappears|leaves you)\b/,
            /\byou feel no (?:arousal|desire|need|excitement)\b/,
            /\byou (?:do not|will not) (?:want|need) (?:it|anything|me)\b/
          ],
          run: () => applyArousal("none")
        },
        {
          id: "arousal-light",
          instant: true,
          examples: ["you are lightly aroused", "you feel a little warm"],
          permission: "arousalControl",
          patterns: [
            /\byou are (?:only |just )?(?:lightly|slightly|mildly|barely|a little|a bit) (?:aroused|turned on|excited|warm|horny)\b/,
            /\byou feel (?:a little|a bit|slightly|lightly) (?:aroused|warm|excited|horny)\b/,
            /\byou are (?:just )?(?:starting|beginning) to (?:feel it|get (?:warm|aroused|excited))\b/,
            /\ba (?:little|small|faint) (?:warmth|heat) (?:builds|starts|begins|settles)\b/
          ],
          run: () => applyArousal("light")
        },
        {
          id: "arousal-high",
          instant: true,
          examples: ["you are very aroused", "you are desperate", "you need it badly"],
          permission: "arousalControl",
          patterns: [
            /\byou are (?:\w+ )?(?:very|highly|deeply|so|extremely|badly|terribly|painfully) (?:aroused|turned on|excited|horny|needy)\b/,
            /\byou (?:are|feel) (?:\w+ )?(?:aching|burning|desperate|needy)\b/,
            /\byou (?:want|need) (?:it|this|me|to come|to cum) (?:badly|so much|desperately|now)\b/,
            /\byour (?:arousal|need|heat|desire) (?:climbs|builds|floods you|takes over)\b/
          ],
          run: () => applyArousal("high")
        },
        {
          id: "arousal-full",
          instant: true,
          examples: ["you are right on the edge", "you are so close"],
          permission: "arousalControl",
          patterns: [
            /\byou are (?:fully|completely|totally|utterly) (?:aroused|turned on)\b/,
            /\byou are (?:\w+ ){0,2}(?:on|at) the (?:very )?(?:edge|brink)\b/,
            /\byou are (?:so close|almost there|about to (?:come|cum|burst))\b/,
            /\byou are (?:\w+ )?edged\b/
          ],
          run: () => applyArousal("full")
        },
        // allow before deny before force, and all three before anything else, because they
        // overlap: "you cannot come now" contains "come now", and "you may come now" contains
        // both. First match wins, so the most restrictive reading has to be listed first.
        {
          id: "orgasm-allow",
          examples: ["you may come now", "you may cum now", "you are allowed to orgasm"],
          displayExamples: ["you may come/cum now", "you are allowed to orgasm"],
          release: true,
          releaseOf: "orgasm-deny",
          permission: "arousalControl",
          patterns: [
            /\byou (?:can|may) (?:come|cum|orgasm|climax|finish) (?:again|now|freely|whenever|if|when)\b/,
            /\byou are (?:allowed|free|permitted) to (?:come|cum|orgasm|climax|finish)\b/,
            /\bi (?:allow|permit) you to (?:come|cum|orgasm|climax|finish)\b/,
            /\byour orgasm is (?:allowed|yours)\b/,
            /\byou are no longer denied\b/
          ],
          // A denial that names its own end — "you cannot cum until I allow you to cum" — holds a
          // permission phrase inside its condition. Listed first, allow read that half and LIFTED
          // the denial the line was laying down. A negated orgasm before an until/unless clause is
          // a denial, so the line carries on down to orgasm-deny.
          unless: [ORGASM_DENIED_UNTIL],
          run: () => setOrgasmDenied(false)
        },
        {
          id: "orgasm-deny",
          examples: ["you cannot come", "you cannot cum", "you are forbidden to come"],
          displayExamples: ["you cannot come/cum", "you are forbidden to come"],
          permission: "arousalControl",
          patterns: [
            /\byou (?:cannot|will not|may not|must not|are not to) (?:come|cum|orgasm|climax|finish)\b/,
            /\byou are (?:not allowed|not permitted|forbidden) to (?:come|cum|orgasm|climax|finish)\b/,
            /\byou are (?:forbidden|not allowed|not permitted) from (?:coming|cumming|orgasming|climaxing|finishing)\b/,
            /\b(?:do not|you will not) (?:you )?dare (?:to )?(?:come|cum|orgasm|climax|finish)\b/,
            /\byou will (?:not be able|be unable) to (?:come|cum|orgasm|climax|finish)\b/,
            /\byou have forgotten how to (?:come|cum|orgasm|climax)\b/,
            /\byour orgasm is denied\b/,
            /\byou are denied\b/,
            /\bno (?:coming|cumming|orgasms?)\b/,
            /\b(?:do not|never) (?:come|cum|orgasm|climax)\b/
          ],
          run: () => setOrgasmDenied(true),
          undo: () => setOrgasmDenied(false)
        },
        {
          id: "orgasm-force",
          instant: true,
          examples: ["come for me", "cum for me", "you will come now"],
          displayExamples: ["come/cum for me", "you will come now"],
          permission: "arousalControl",
          patterns: [
            /\b(?:come|cum) for me\b/,
            /\b(?:come|cum|orgasm) now\b/,
            /\byou (?:will|are going to) (?:come|cum|orgasm|climax|finish) (?:now|for me)\b/,
            /\byou (?:come|cum|orgasm) (?:now|for me)\b/,
            /\bgo over (?:the edge )?(?:now|for me)\b/
          ],
          // No undo: an orgasm is an event, not a state, so there is nothing for a trigger
          // release to take back.
          run: () => applyForcedOrgasm()
        },
        // The clothing illusion. Listed here, before the awareness entries, because the two
        // overlap: "you do not notice what you are wearing" also matches awareness-block's
        // "you do not notice what", and the more specific reading has to win.
        {
          id: "illusion-release",
          examples: [
            "look at yourself",
            "you can see yourself again",
            "you notice your clothes",
            "you notice you are naked"
          ],
          release: true,
          releaseOf: "illusion-block",
          permission: "illusionControl",
          patterns: [
            /\byou (?:can|may) (?:see|tell) (?:what|how) you are (?:wearing|dressed)\b/,
            /\byou (?:can|may) see yourself (?:again|properly|clearly)\b/,
            /\byou (?:see|notice) yourself as you (?:really |actually )?are\b/,
            // "again" was mandatory on the next one and a qualifier was mandatory on the
            // last, so "you notice your clothes" and a bare "look at yourself" — two of the
            // most natural ways to say this — matched nothing at all.
            /\byou (?:notice|see|feel) your (?:clothes|clothing|outfit)\b/,
            /\byou (?:can|may) tell what you have on\b/,
            /\blook (?:down )?at yourself\b/,
            /\byou (?:notice|see|realise|realize) (?:that )?you are (?:naked|undressed|bare|dressed)\b/,
            /\byou (?:notice|see) what (?:you are wearing|is missing)\b/
            // The seeing illusions' own releases ("the ropes are gone", "you see yourself dressed") are
            // handleSeeRelease's (v1.22.1): each ends its own kind only.
          ],
          run: () => clearIllusion()
        },
        {
          id: "illusion-block",
          examples: ["you cannot tell what you are wearing", "your clothes look the same to you"],
          permission: "illusionControl",
          // The first suggestion to carry a trust threshold, and still the only one. Checked
          // against relationship trust alone — the arousal floor must never reach a feature
          // that lies to someone about their own state. See ILLUSION_TRUST_THRESHOLD above for
          // why the number is 65 rather than the 70 this table originally called for.
          patterns: [
            /\byou cannot (?:tell|see|remember) (?:what|how) you are (?:wearing|dressed)\b/,
            /\byou (?:do not|will not|cannot) notice (?:what|how) you are (?:wearing|dressed)\b/,
            /\byou (?:do not|will not|cannot) notice your (?:clothes|clothing|outfit)\b/,
            /\byou (?:cannot|do not) (?:tell|see) what you have on\b/,
            /\byour (?:clothes|clothing|outfit) (?:look|looks|stay|stays) the same to you\b/,
            /\byou look the same to yourself\b/,
            /\bnothing about you (?:changes|has changed)\b/,
            /\byou (?:do not|cannot) see yourself change\b/,
            /\byou will (?:not be able|be unable) to (?:tell|see) (?:what|how) you are (?:wearing|dressed)\b/
          ],
          run: () => {
            for (const a of [...appliedSuggestions(), ...carriedIds()]) {
              if (!a.startsWith(SEE_PREFIX)) continue;
              noteReleased(a);
              dropCarried(a);
            }
            freezeAppearance();
          },
          undo: () => clearIllusion()
        },
        {
          id: "movement-release",
          examples: ["you can move again", "your body is your own"],
          release: true,
          releaseOf: ["movement-block", "movement-lock"],
          permission: "movementRestriction",
          patterns: [
            /\byou (can|may) move\b/,
            /\byou are (free|able|allowed) to move\b/,
            /\byou are no longer (frozen|paralyzed|rooted|immobile|still)\b/,
            /\byou (can|may) move (again|now|freely)\b/,
            /\bmove (again|freely)\b/,
            /\byour body is your own\b/
          ],
          run: () => {
            removeEffect("Freeze");
          }
        },
        // The full hold (v1.12.0, DW 2026-11-14): no one else can move her either. Above movement-block,
        // whose "you are frozen" would otherwise take "you are frozen solid". The same permission: it is
        // the same stillness, held harder.
        {
          id: "movement-lock",
          examples: ["no one can move you", "you cannot be moved", "you are frozen solid", "you are a statue"],
          permission: "movementRestriction",
          patterns: [
            /\b(?:no one|nobody)(?: else)? (?:can|could|will|is able to|will be able to) (?:\w+ )?move you\b/,
            /\byou cannot (?:\w+ )?be moved\b/,
            /\byou (?:will|ll) not be moved\b/,
            /\byou (?:are|will be|ll be) (?:\w+ )?frozen solid\b/,
            /\byou (?:are|will be|ll be) (?:a|like a) statue\b/
          ],
          run: () => {
            if (!applyEffect("Freeze")) return "effect-failed";
            setHoldFully(true);
          },
          // Only while it is still the full hold: a plain "you cannot move" said since keeps its own.
          undo: () => {
            if (isHeldFully()) removeEffect("Freeze");
          }
        },
        {
          id: "movement-block",
          examples: ["you cannot move", "stay still", "you are frozen", "you will be frozen"],
          permission: "movementRestriction",
          patterns: [
            // The optional (\w+ ) throughout lets one adverb slip in without needing a
            // separate pattern for it — "you are completely frozen", "you cannot even move".
            /\byou cannot (\w+ )?move\b/,
            /\byou are (unable|not able) to move\b/,
            /\byou are (\w+ )?(frozen|paralyzed|rooted|immobile|stuck)\b/,
            /\b(do not|never) move\b/,
            /\b(stay|hold|remain) (still|frozen|put)\b/,
            /\b(stay|remain) where you are\b/,
            /\byour body (will not|does not|cannot) (move|respond|obey)\b/,
            /\byou (cannot|will not) move (a muscle|an inch|at all)\b/,
            // Future phrasing, natural when building a trigger: "when I say sleepy time,
            // you will not be able to move". Same effect either way — the tense is for the
            // hypnotist's benefit, not a different mechanic.
            /\byou will (not be able|be unable) to move\b/,
            /\byou will not move\b/,
            // v0.92.6 (DW): "you will be frozen", the future of "you are frozen", and "you'll be
            // frozen" ("you'll" is not expanded by normalize, so it arrives as "you ll"). Not "you
            // will not / never / no longer be frozen", which say the opposite.
            /\byou (will|ll) (?!not\b|never\b|no\b)(\w+ )?be (\w+ )?(frozen|paralyzed|rooted|immobile|stuck)\b/
          ],
          // Returns a failure key when BC does not report the freeze afterwards (rule 5): the hypnotist is
          // told it did not land, and the room is not told of a stillness that is not there.
          // Said after the full hold, it eases it back to the ordinary one (v1.12.0): others may move her.
          run: () => {
            if (!applyEffect("Freeze")) return "effect-failed";
            setHoldFully(false);
          },
          // Not while a full hold said since is on: that one ends by its own undo or a release.
          undo: () => {
            if (!isHeldFully()) removeEffect("Freeze");
          }
        },
        // Follow / leash. Release listed first, as everywhere: "you may leave" must win over the
        // block's verbs before the block gets a look. Deliberately no "come with me" — that would
        // collide with the orgasm "come" family, which is listed earlier and would swallow it.
        {
          id: "follow-release",
          examples: ["you can leave", "stop following me", "you don't have to follow me", "you are free to go"],
          release: true,
          releaseOf: "follow-block",
          permission: "followControl",
          patterns: [
            /\byou (?:can|may) (?:leave|go)(?: now| freely)?\b/,
            /\byou are (?:free|allowed) to (?:leave|go|wander|walk away)\b/,
            /\byou (?:can|may) (?:walk away|wander off|go your own way)\b/,
            /\byou (?:do not|don't) (?:have|need) to (?:follow|stay)(?: me| close| near)?\b/,
            // "Stop following me" and its kin (v1.1.1, DW). "Don't follow me" contains "follow me",
            // which is why the release has to stay listed before the block.
            /\b(?:stop|quit|cease) following(?: me)?\b/,
            /\b(?:do not|don't) follow me\b/,
            /\bno (?:more|longer) following(?: me)?\b/,
            /\byou no longer (?:have to|need to) (?:follow|stay near me|stay close)\b/,
            /\bstay (?:wherever|where) you (?:like|want|please)\b/
          ],
          run: () => {
            releaseFollow();
          }
        },
        {
          id: "follow-block",
          examples: ["follow me", "stay close to me", "you cannot leave my side"],
          permission: "followControl",
          patterns: [
            /\bfollow me\b/,
            /\byou (?:will|must) follow(?: me)?\b/,
            /\byou follow (?:me|wherever i go)\b/,
            /\bstay (?:close|near)\b/,
            /\bstay (?:at|by) my (?:side|heel)\b/,
            /\byou (?:cannot|can't|will not|won't) (?:leave|walk away from) (?:my side|me)\b/,
            /\byou (?:belong|stay) (?:at|by) my (?:side|heel|feet)\b/,
            /\bheel\b/
          ],
          // Follows whoever said it: the hypnotist in a session, or a trigger's speaker. A follow that
          // could never lead anyone (leashing off in her settings, or in this room) does not land.
          run: (speaker) => {
            const leader = typeof speaker === "number" ? speaker : currentHypnotistId();
            const why = applyFollow(leader);
            if (!why) return void 0;
            if (leader != null) tellHypnotist(leader, `[follow] They can't be led between rooms: ${why}.`);
            return "follow-unavailable";
          },
          undo: () => releaseFollow()
        },
        {
          id: "clothing-release",
          examples: ["you can change your clothes"],
          release: true,
          releaseOf: "clothing-block",
          permission: "clothingRestriction",
          patterns: [
            /\byou (can|may) (change|remove|touch|adjust) your (clothes|clothing|outfit)\b/,
            /\byou are (free|able|allowed) to (change|dress|undress)\b/,
            /\byou (can|may) (dress|undress)\b/,
            /\byour (clothes|clothing|outfit) are yours again\b/
          ],
          run: () => {
            removeEffect("BlockWardrobe");
          }
        },
        {
          id: "clothing-block",
          examples: ["you cannot change your clothes", "leave your clothes alone"],
          permission: "clothingRestriction",
          patterns: [
            /\byou cannot (change|remove|take off|touch|adjust) your (clothes|clothing|outfit)\b/,
            /\byou cannot (dress|undress|strip|get dressed|get undressed)\b/,
            /\byou are (unable|not able) to (change|remove) your (clothes|clothing|outfit)\b/,
            /\byour (clothes|clothing|outfit) (stay|stays|will stay|must stay|are staying)\b/,
            /\b(do not|never) (touch|change|remove|adjust) your (clothes|clothing|outfit)\b/,
            /\bleave your (clothes|clothing|outfit) alone\b/,
            /\byou have forgotten how to (dress|undress|change)\b/,
            /\byou will (not be able|be unable) to (change|remove|touch) your (clothes|clothing|outfit)\b/
          ],
          run: () => applyEffect("BlockWardrobe") ? void 0 : "effect-failed",
          undo: () => removeEffect("BlockWardrobe")
        },
        // Taking clothes OFF, as opposed to clothing-block above, which is being unable to change
        // them. ORDER IS LOAD-BEARING: these sit AFTER clothing-block so that "you cannot undress"
        // and "you cannot strip" are read as restrictions rather than as instructions. First match
        // wins, and the negated forms have to get there first.
        //
        // "all-at-once" is listed first because "take everything off" contains "take", and the
        // single-garment patterns must not eat it. Same first-match-wins rule as releases.
        {
          id: "undress-all",
          instant: true,
          examples: ["take everything off", "strip"],
          permission: "undressControl",
          patterns: [
            /\btake (everything|it all) off\b/,
            /\btake off (everything|all your clothes)\b/,
            /\b(strip|undress) (completely|entirely|all the way)\b/,
            /\byou are (getting|going) completely undressed\b/,
            /\bremove (everything|all your clothes)\b/,
            /\bnothing stays on\b/,
            // Bare, and safe to be bare: the name gate already requires the line to address
            // the subject, so "comic strip" only fires if somebody says "Missy, comic strip".
            /\bstrip\b/
          ],
          unless: UNDRESS_IS_THE_OBJECT,
          run: () => applyUndress(Infinity)
        },
        {
          id: "undress",
          instant: true,
          examples: ["take something off", "undress"],
          permission: "undressControl",
          patterns: [
            /\btake (something|a piece|one thing|another|it) off\b/,
            /\btake off (something|a piece|one thing|another)\b/,
            /\b(you )?(start|begin) (to )?undress(ing)?\b/,
            /\byou (want|need) to undress\b/,
            /\bundress (for me|yourself|now)\b/,
            /\bundress\b/,
            /\btake your clothes off\b/,
            /\bremove (a|one) (piece|garment|item)\b/
          ],
          unless: UNDRESS_IS_THE_OBJECT,
          run: () => applyUndress(1)
        },
        // PER-CATEGORY awareness, and they sit BEFORE the broad pair below because the broad
        // block's /you (do not|will not) notice/ has no right-hand anchor and would take "you will
        // not notice your clothing" first — which is exactly what happened in play: the line
        // meant for clothing took every permitted category and reported the broad thing. Touch
        // already had its own pair (touch-block / touch-release, further down); clothing and
        // bondage did not, so the only way to reach either alone was to have unticked the others.
        //
        // Releases before blocks, as everywhere: "you notice your clothes again" contains
        // "notice your clothes".
        //
        // AND THE CLOTHING PAIR MUST NOT SOUND LIKE THE ILLUSION. "You will not notice your
        // clothing" is an illusion-block pattern — listed above, on purpose, because "notice" there
        // reads as perception and the more specific feature wins. That is the line DW said in play
        // at Drifting, and it was refused for depth by the illusion, not ignored by awareness. So
        // every phrasing here names the CHANGE or the ACT — being undressed, clothes changing —
        // rather than the clothes themselves, and the suite pins the illusion's claim on the other
        // wording so nobody "fixes" the collision by moving it.
        {
          id: "clothing-awareness-release",
          examples: ["you notice being undressed again", "clothing changes register again"],
          release: true,
          releaseOf: "clothing-awareness-block",
          permission: "suppressClothing",
          patterns: [
            /\byou notice (being|when you are) (dressed|undressed|redressed|changed|stripped) again\b/,
            /\byou notice changes to your (clothes|clothing|outfit)( again)?\b/,
            /\b(clothing|clothes|outfit) changes (register|reach you)( again)?\b/
          ],
          run: () => setSuppressed("clothing", false)
        },
        {
          id: "clothing-awareness-block",
          examples: ["you will not notice being undressed", "changes to your clothes go unnoticed"],
          permission: "suppressClothing",
          patterns: [
            /\byou (do not|will not|cannot) notice (being|when you are) (dressed|undressed|redressed|changed|stripped)\b/,
            /\byou (do not|will not|cannot) notice changes to your (clothes|clothing|outfit)\b/,
            /\byou (do not|will not|cannot) notice (anyone|someone|people|me) (changing|dressing|undressing|stripping) you\b/,
            // "...when I strip you" — the phrasing the undress entries used to take, and strip her.
            /\byou (do not|will not|cannot) notice (when|while|as|if) (i|we|they|he|she|someone|anyone|people) (strip|strips|undress|undresses|change|changes|dress|dresses) you\b/,
            /\b(clothing|clothes|outfit) changes go unnoticed\b/,
            /\bchanges to your (clothes|clothing|outfit) go unnoticed\b/
          ],
          run: () => setSuppressed("clothing", true),
          undo: () => setSuppressed("clothing", false)
        },
        {
          id: "bondage-awareness-release",
          examples: ["you notice the ropes again"],
          release: true,
          releaseOf: "bondage-awareness-block",
          permission: "suppressBondage",
          patterns: [
            /\byou notice (the |your |any )?(ropes|restraints|bondage|bindings|cuffs) again\b/,
            /\byou (notice|feel) being (tied|bound|restrained) again\b/
          ],
          run: () => setSuppressed("bondage", false)
        },
        {
          id: "bondage-awareness-block",
          examples: ["you will not notice the ropes", "you do not notice being tied"],
          permission: "suppressBondage",
          patterns: [
            /\byou (do not|will not|cannot) notice (the |your |any )?(ropes|restraints|bondage|bindings|cuffs)\b/,
            /\byou (do not|will not|cannot) notice being (tied|bound|restrained)\b/
          ],
          run: () => setSuppressed("bondage", true),
          undo: () => setSuppressed("bondage", false)
        },
        {
          // The broad one: clothing, bondage and touch together. Each category is still
          // applied only if separately permitted — saying it doesn't override a box the
          // subject left unchecked.
          id: "awareness-release",
          examples: ["you notice everything again"],
          release: true,
          releaseOf: "awareness-block",
          permission: ["suppressClothing", "suppressBondage", "suppressActivities"],
          patterns: [
            /\byou notice (everything|things|them|it) again\b/,
            /\byou (notice|feel) what (happens|is happening|is done) to you\b/,
            // "awake" deliberately NOT here — "you are awake again" should end the trance,
            // not merely restore awareness of clothing changes. It belongs to wake.
            /\byou are aware (again|to it)\b/,
            // "You can notice" / "you may notice" needs an object that means awareness coming
            // BACK. It used to be bare, and ordinary patter starts that way far more often than a
            // release does: "you may notice a warmth spreading" matched here and silently lifted
            // clothing, bondage and touch hiding, the illusion and numbness, mid-scene, with
            // nothing said to the hypnotist. That was the "inconsistent suppression" and the
            // "awareness cancels the illusion" of DW's 2026-09-22 list, one cause for both.
            /\byou (can|may) notice (again|everything|things|it all)\b/,
            /\byou (can|may) notice (what|anything that) (happens|is happening|is done) to you\b/
          ],
          run: () => {
            setSuppressed("clothing", false);
            setSuppressed("bondage", false);
            setSuppressed("activity", false);
            clearIllusion();
            setNumb(false);
          }
        },
        {
          id: "awareness-block",
          examples: ["you notice nothing", "you are unaware"],
          permission: ["suppressClothing", "suppressBondage", "suppressActivities"],
          patterns: [
            /\byou notice nothing\b/,
            /\byou (do not|will not) notice\b/,
            /\byou (cannot|do not) notice (anything|what)\b/,
            /\bnothing (that happens|done) to you (matters|registers)\b/,
            /\byou are (unaware|oblivious)\b/
          ],
          run: () => {
            const { applied: applied2 } = reachableCategories(
              ["suppressClothing", "suppressBondage", "suppressActivities"],
              getFeatures()
            );
            if (applied2.includes("suppressClothing")) setSuppressed("clothing", true);
            if (applied2.includes("suppressBondage")) setSuppressed("bondage", true);
            if (applied2.includes("suppressActivities")) setSuppressed("activity", true);
          }
        },
        // The touch pair and the numbness pair below say different things and were one entry
        // until v0.39.0. "Ignore my touches" is about ATTENTION — it reaches you, you do not
        // attend to it, and your arousal still climbs with no visible cause, which is the good
        // half of the mechanic. "You cannot feel my touch" is about SENSATION, and bundling the
        // two made it a lie: the subject was told she felt nothing while her own arousal meter
        // told her otherwise. Same class of bug as the illusion surviving "you notice
        // everything again" in v0.38.2 — a suggestion the subject can directly observe to be
        // false.
        //
        // Numbness sits under arousalControl rather than suppressActivities, per DW. Consenting
        // to "you may hide when I am touched" is not consenting to "my body may be made not to
        // respond", and the two are worth being asked separately.
        {
          id: "touch-release",
          examples: ["you notice my touches again", "you register my touch"],
          release: true,
          releaseOf: "touch-block",
          permission: "suppressActivities",
          // "You can notice my touch" used to be left out, because awareness-release's bare
          // /you (can|may) notice/ took it first. That pattern was narrowed in v0.82.0 (it was
          // also taking ordinary patter), so the obvious phrasing lives here now.
          patterns: [
            /\byou (can|may) (notice|register) (my|his|her|their) (touch|touches)\b/,
            /\byou notice (my|his|her|their) (touch|touches) again\b/,
            /\byou (notice|register) (my|his|her|their) (touch|touches)\b/,
            /\byou (will |)stop ignoring (my|his|her|their) (touch|touches)\b/
          ],
          run: () => setSuppressed("activity", false)
        },
        {
          id: "touch-block",
          examples: ["you will ignore my touches"],
          permission: "suppressActivities",
          patterns: [
            /\byou (will |)ignore (my|his|her|their) (touch|touches)\b/,
            /\bignore (my|his|her|their) (touch|touches)\b/
          ],
          run: () => setSuppressed("activity", true),
          undo: () => setSuppressed("activity", false)
        },
        {
          id: "numb-release",
          examples: ["you can feel my touch again", "you can feel again"],
          release: true,
          releaseOf: "numb-block",
          permission: "arousalControl",
          patterns: [
            /\byou (can|may) feel (my|his|her|their) (touch|touches|hands)\b/,
            /\byou feel (my|his|her|their) (touch|touches) again\b/,
            /\byou (can|may) feel (me|it|again|things again|everything again)\b/,
            /\byour (skin|body) (responds|reacts|works|feels)( again)?\b/,
            /\byou are not numb\b/,
            /\btouch reaches you again\b/
          ],
          // Generous, like every release: this also lifts the message-hiding above. Being told
          // you can feel someone's touch again while the touches are still being hidden from
          // you leaves the subject in a state the words deny — and handing something back is
          // always allowed to undo more than taking it away applies.
          run: () => {
            setNumb(false);
            setSuppressed("activity", false);
          }
        },
        {
          id: "numb-block",
          examples: ["you cannot feel my touch", "you feel nothing when I touch you"],
          permission: "arousalControl",
          patterns: [
            /\byou (cannot|do not) feel (my|his|her|their) (touch|touches|hands)\b/,
            /\b(my|his|her|their) (touch|touches) (do not|does not) reach you\b/,
            /\byou (cannot|do not) feel (me|my hands|anything|it)\b/,
            /\byou feel nothing\b/,
            /\byou (are|go) numb\b/,
            /\byour (skin|body) (cannot|does not) feel\b/,
            /\btouch (cannot|does not) reach you\b/
          ],
          run: () => setNumb(true),
          undo: () => setNumb(false)
        },
        {
          id: "speech-release",
          examples: ["you can speak again", "your voice is back"],
          release: true,
          releaseOf: "speech-block",
          permission: "speechRestriction",
          patterns: [
            /\byou (can|may) (speak|talk)\b/,
            /\byou are (free|able|allowed) to (speak|talk)\b/,
            /\byour voice (is back|returns|is yours)\b/,
            /\b(speak|talk) (again|freely)\b/,
            /\byou have your voice back\b/
          ],
          run: () => setSpeechBlocked(false)
        },
        {
          id: "speech-block",
          examples: ["you cannot speak", "stay silent", "not a word"],
          permission: "speechRestriction",
          patterns: [
            /\byou cannot (\w+ )?(speak|talk)\b/,
            /\byou are (unable|not able) to (speak|talk)\b/,
            /\b(do not|never) (speak|talk)\b/,
            /\byou have (no voice|lost your voice)\b/,
            /\byour voice is gone\b/,
            /\b(stay|remain|be) (silent|quiet)\b/,
            /\bnot a (word|sound)\b/,
            /\byou have forgotten how to (speak|talk)\b/,
            /\byou will (not be able|be unable) to (speak|talk)\b/,
            /\byou will not (speak|talk)\b/,
            /(?<!\bi )(?<!\bwe )\bsilence\b/
          ],
          run: () => setSpeechBlocked(true),
          undo: () => setSpeechBlocked(false)
        },
        // Words that slip past her (v1.24.0, DW): what this hypnotist says to her lands, but she only
        // sees that something was murmured. Release first. Not carried past waking (HEARING_IDS).
        {
          id: "words-veil-release",
          examples: ["you can understand my words again", "my words are clear to you again"],
          release: true,
          releaseOf: ["words-veil"],
          permission: "hearingControl",
          patterns: [
            /\byou (?:can|may|will) (?:hear|understand|follow|catch|read) my words (?:again|clearly)\b/,
            /\bmy words (?:are|come) clear (?:to you )?again\b/,
            /\byou (?:can|may|will) (?:know|understand) what i (?:say|said|tell you) again\b/
          ],
          run: () => setVeiled(null)
        },
        {
          id: "words-veil",
          examples: ["my words slip past you", "you will obey without knowing what I said"],
          permission: "hearingControl",
          patterns: [
            /\bmy words (?:will )?(?:slip|go|pass|slide|drift) (?:past|by|through|over) you\b/,
            /\byou (?:will )?(?:obey|follow|react|do as i say|do what i say)(?: me| my words)? without (?:knowing|hearing|understanding|catching) (?:what i (?:say|said|tell you)|my words|them|why)\b/,
            /\bmy words (?:are|will be) (?:a blur|a murmur|muffled|just a murmur) to you\b/,
            /\byou (?:will )?(?:not|never) (?:catch|understand) (?:my words|what i (?:say|tell you))\b/
          ],
          // Locked to whoever said it, or fired the trigger carrying it, as "only my voice" is.
          run: (speaker) => {
            if (typeof speaker !== "number") return "effect-failed";
            setVeiled(speaker);
          },
          undo: () => setVeiled(null)
        },
        // Hearing only one voice (v0.93.0, DW). Release first, as everywhere. The block's wordings all
        // say "only" or "nothing but", so "you can hear everyone again" cannot be read as one of them.
        {
          id: "hear-release",
          examples: ["you can hear everyone again", "your hearing comes back"],
          release: true,
          releaseOf: HEARING_IDS,
          permission: "hearingControl",
          patterns: [
            /\byou (?:can|may|will) hear (?:everyone|everybody|everything|the (?:whole )?room|them all|all of them|others|other people)(?: again)?\b/,
            /\byou (?:can|may) hear (?:again|normally)\b/,
            /\byour hearing (?:is back|comes back|returns|is yours)\b/,
            /\blisten to (?:everyone|everybody|the room) again\b/
          ],
          run: () => {
            setHearing(null);
            setVeiled(null);
          }
        },
        {
          id: "hear-voice",
          examples: ["you hear only my voice", "you will only hear me"],
          permission: "hearingControl",
          patterns: [
            /\byou (?:will |can |)(?:only hear|hear only|hear nothing but|hear no one but|hear nobody but) (?:my voice|me)\b/,
            /\bmy voice is (?:the only (?:one|voice|thing|sound)|all) you (?:can |will |)hear\b/,
            /\bonly my voice (?:reaches you|matters|gets through)\b/,
            /\byou (?:will |)(?:listen only|only listen) to (?:me|my voice)\b/
          ],
          // Locked to whoever said it, or to whoever FIRED the trigger carrying it (DW). With nobody
          // behind it (a carried re-apply) there is no voice to keep, so it does not land (rule 5).
          run: (speaker) => {
            if (typeof speaker !== "number") return "effect-failed";
            setHearing({ kind: "voice", member: speaker });
            resetOthersFade();
          },
          undo: () => {
            if (hearingMode()?.kind === "voice") setHearing(null);
          }
        },
        {
          id: "hear-name",
          examples: ["you only hear what is said to you", "you only hear your name"],
          permission: "hearingControl",
          patterns: [
            /\byou (?:will |can |)(?:only hear|hear only) (?:what is|what s|whats|things|words|what gets) (?:said|meant|directed|spoken|aimed) (?:to|at|for) you\b/,
            /\byou (?:will |can |)(?:only hear|hear only) (?:your (?:own )?name|(?:lines|voices|words|people) (?:that|who) (?:say|use|call) your name)\b/,
            /\bonly your name (?:reaches you|gets through|cuts through)\b/
          ],
          run: () => {
            setHearing({ kind: "name" });
            resetOthersFade();
          },
          undo: () => {
            if (hearingMode()?.kind === "name") setHearing(null);
          }
        },
        // Sight (v0.93.0, DW). Release first. Then darkest to lightest, so "fading to black" is blindness
        // before "fading" can read as dimming. The illusion's "you cannot see what you are wearing" sits
        // earlier in the table and wins, as the first match always does.
        {
          id: "sight-release",
          examples: ["you can see again", "your vision clears"],
          release: true,
          releaseOf: SIGHT_IDS,
          permission: "sightControl",
          patterns: [
            /\byou (?:can|may) see (?:again|clearly|normally)\b/,
            /\byour (?:vision|sight|eyesight) (?:clears|is clearing|returns|comes back|is back|is yours)\b/,
            /\bthe (?:light|world|room) (?:comes back|returns)\b/
          ],
          run: () => {
            setSight(0);
          }
        },
        sightSuggestion("sight-blind", 3, ["you cannot see", "everything goes black", "everything is fading to black"], [
          /\byou cannot (?:\w+ )?see(?! (?:what|how|yourself|your (?:clothes|clothing|outfit)))\b/,
          /\byou are (?:\w+ )?blind\b/,
          /\byou will (?:be (?:\w+ )?blind|not be able to see|be unable to see)\b/,
          /\b(?:everything|the (?:world|room)|your (?:vision|sight)) (?:is |)(?:going|goes|fading|fades|turning|turns) (?:to |)black\b/,
          /\b(?:everything|the (?:world|room)) (?:is |)(?:completely |totally |)(?:black|dark) now\b/,
          /\bdarkness takes your (?:sight|vision|eyes)\b/
        ]),
        sightSuggestion("sight-dark", 2, ["you can barely see", "everything is going dark"], [
          /\byou can (?:barely|hardly|scarcely) see\b/,
          /\b(?:everything|the (?:world|room)|your (?:vision|sight)) (?:is |)(?:going|goes|growing|grows|getting|gets|turning|turns) (?:very |so |)dark\b/,
          /\bthe dark(?:ness|) closes in\b/
        ]),
        sightSuggestion("sight-dim", 1, ["your vision is dimming", "the room grows dim"], [
          /\byour (?:vision|sight|eyesight) (?:is |)(?:dimming|dims|growing dim|grows dim|going dim|goes dim|blurring|blurs|fading|fades|softening|softens)\b/,
          /\b(?:everything|the (?:world|room|light)) (?:is |)(?:dimming|dims|growing dim|grows dim|going dim|goes dim|fading|fades)\b/
        ]),
        ...POSE_SUGGESTIONS,
        ...FACE_SUGGESTIONS,
        {
          id: "stand",
          examples: ["stand", "get up", "on your feet"],
          release: true,
          releaseOf: STANCE_IDS,
          permission: "postureControl",
          // Bare "stand" and "rise" are matched now that a suggestion also has to name the
          // subject — that gate does most of the false-positive work, so these no longer have
          // to be excluded wholesale. The narrow guards that remain cover what the name gate
          // doesn't: "I can't stand it, Missy" (normalised to "cannot stand") and the
          // hypnotist narrating themselves ("I stand beside you, Missy").
          patterns: [
            /(?<!cannot )(?<!\bi )(?<!\bwe )\bstand\b/,
            /(?<!\bi )(?<!\bwe )\brise\b/,
            /(?<!\bto )(?<!\bi )(?<!\bwe )\bget up\b/,
            /\b(get|rise) to your feet\b/,
            /\bon your feet\b/
          ],
          // Clears the legs only now: "stand" no longer drops arms held behind the back.
          run: () => setSuggestedPose(null, "stance") ? void 0 : "pose-blocked"
        },
        {
          id: "kneel",
          examples: ["kneel", "on your knees"],
          permission: "postureControl",
          // Guarded so the hypnotist narrating their own action ("I kneel beside you") doesn't
          // put the subject on the floor. "I want you to kneel" still lands — the guard is on
          // the pronoun immediately before the verb, not anywhere in the line.
          patterns: [
            /(?<!\bi )(?<!\bwe )\bkneel\b/,
            /\b(get|down|drop) on your knees\b/,
            /\bon your knees\b/,
            /\bdrop to your knees\b/
          ],
          run: () => applyPose("Kneel"),
          undo: () => clearSuggestedPose("stance", "Kneel")
        }
      ];
      VOCATIVE_FILLER = /* @__PURE__ */ new Set(["ok", "okay", "now", "so", "hey", "hi", "well", "alright", "right", "but", "and", "then", "please", "listen"]);
      CLAUSE_SPLIT = /[,;.!?:\n\r]+|\band\b|\bthen\b/i;
      OBJECT_MARKERS = /* @__PURE__ */ new Set([
        "at",
        "to",
        "with",
        "about",
        "like",
        "for",
        "from",
        "of",
        "on",
        "near",
        "beside",
        "behind",
        "toward",
        "towards",
        "into",
        "onto",
        "against",
        "between",
        "around",
        "over",
        "under",
        "by",
        "as",
        "than",
        "or",
        "nor",
        "past",
        "beyond",
        "beneath",
        "above",
        "below",
        "off",
        "through"
      ]);
      OBJECT_VERBS = /* @__PURE__ */ new Set([
        "grope",
        "squeeze",
        "fondle",
        "pinch",
        "spank",
        "smack",
        "slap",
        "scratch",
        "tickle",
        "pull",
        "tug",
        "choke",
        "massage",
        "knead",
        "nibble",
        "lick",
        "kiss",
        "suck",
        "bite",
        "pet",
        "finger",
        "masturbate",
        "pleasure",
        "caress",
        "stroke",
        "touch",
        "feel",
        "rub",
        // v1.16.5: "Missy, hug Rei", "kick Rei", "grab Rei by the collar", "hand gag Rei", "cover
        // Rei's mouth". The self-only movements are here too, to keep the check above simple.
        "cuddle",
        "hug",
        "snuggle",
        "nuzzle",
        "kick",
        "grab",
        "peck",
        "gag",
        "cover",
        "put",
        "clamp",
        "on",
        "wiggle",
        "wriggle",
        "shake",
        "sway",
        "jiggle",
        "bounce",
        "shimmy",
        // v1.16.17: "Missy, fuck Rei".
        "fuck",
        "penetrate",
        "screw",
        "pound"
      ]);
      bareWord = (w) => w.replace(/[^A-Za-z]/g, "").toLowerCase();
      PART_BLOCK = [
        /\byou (?:cannot|will not|do not) touch your ([a-z]+)\b/,
        // Future phrasing, the natural way to say it while building a trigger. Without this,
        // "you will not be able to touch your breasts" matched nothing at all and looked like
        // the command had simply been ignored.
        /\byou will (?:not be able|be unable) to touch your ([a-z]+)\b/,
        /\b(?:do not|never) touch your ([a-z]+)\b/
      ];
      PART_RELEASE = [
        /\byou (?:can|may) touch your ([a-z]+)\b/,
        /\byour ([a-z]+) (?:are|is) yours again\b/
      ];
      SELF_BLOCK = [
        /\byou (?:cannot|will not|do not) touch yourself\b/,
        /\byou will (?:not be able|be unable) to touch yourself\b/,
        /\b(?:do not|never) touch yourself\b/
      ];
      SELF_RELEASE = [/\byou (?:can|may) touch yourself\b/];
      TRIGGER_START = [
        /\byour trigger (?:word|phrase) is (.+)$/,
        /\bthe trigger (?:word|phrase) is (.+)$/,
        /\byour (?:new )?trigger is (.+)$/,
        /\bwhen (?:i say|you hear) (.+)$/
      ];
      TRIGGER_COMMIT = [/\bremember (?:the |this |that )?trigger\b/, /\bthe trigger is set\b/, /\block (?:it |that )?in\b/];
      TRIGGER_CANCEL = [/\b(?:forget|cancel|never mind|nevermind) (?:the |that |this )?trigger\b/];
      DROP_INTO = String.raw`(?:straight |right |back |deep |deeply |down )*(?:into (?:a )?(?:deep )?trance|under(?! (?:the|a|an|my|your|his|her|their|it|that|this|there)\b))`;
      TRIGGER_DROP = [
        new RegExp(String.raw`\byou (?:will |ll )?(?:drop|sink|fall|slip|go) ${DROP_INTO}\b`),
        new RegExp(String.raw`\b(?:it|this|that|this trigger|that trigger|the word|the words) (?:will )?(?:drops?|puts?|sends?|takes?) you ${DROP_INTO}\b`)
      ];
      OPT_SUBJ = String.raw`(?:this trigger|that trigger|the trigger|this word|that word|this phrase|that phrase|it)`;
      OPT_YOU = String.raw`(?:you will|you ll|you)`;
      OPT_OBEY = String.raw`(?:obey|respond to|answer|react to)`;
      OPT_NUM = String.raw`(\d+|an?|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|forty five|forty|fifty|sixty|ninety|half an?)`;
      OPT_UNIT = String.raw`(minutes?|mins?|hours?|hrs?|days?)`;
      NUMBER_WORDS = {
        a: 1,
        an: 1,
        one: 1,
        two: 2,
        three: 3,
        four: 4,
        five: 5,
        six: 6,
        seven: 7,
        eight: 8,
        nine: 9,
        ten: 10,
        eleven: 11,
        twelve: 12,
        fifteen: 15,
        twenty: 20,
        thirty: 30,
        "forty five": 45,
        forty: 40,
        fifty: 50,
        sixty: 60,
        ninety: 90,
        "half a": 0.5,
        "half an": 0.5
      };
      UNIT_MS = { m: 6e4, h: 36e5, d: 864e5 };
      OPTION_PATTERNS = [
        // Whole words only. First: the "only when I say it ..." family below would read these as
        // "only me" if they came later.
        ...[
          String.raw`\bonly (?:when|if) (?:you hear |i say )?(?:it|the word|the words|the phrase|those words|that word|that phrase) (?:exactly|on its own|by itself|alone)\b`,
          String.raw`\bonly the (?:exact|whole) (?:word|words|phrase)\b`,
          String.raw`\b(?:exactly|precisely) as i say it\b`,
          String.raw`\b(?:it|the word|the words|the phrase) (?:has|have|needs?) to be (?:said )?(?:exactly|on its own|by itself|whole)\b`,
          String.raw`\bnot (?:as )?(?:a )?part of (?:another|other|a longer) words?\b`
        ].map((src) => ({ pattern: new RegExp(src), option: () => ({ kind: "strict", value: true }) })),
        // Works once / every time.
        ...[
          String.raw`\b${OPT_SUBJ} (?:will )?(?:only )?works? (?:only )?(?:once|one time)\b`,
          String.raw`\b${OPT_YOU} (?:only )?${OPT_OBEY} (?:it|this|that|this trigger|that trigger) (?:only )?(?:once|one time)\b`,
          String.raw`\b(?:it is|it s|this is) (?:a )?one (?:time|shot|use)(?: only| trigger| thing)?\b`,
          String.raw`\bonce and then (?:it is |it s |it will be )?(?:gone|done|forgotten)\b`
        ].map((src) => ({ pattern: new RegExp(src), option: () => ({ kind: "once", value: true }) })),
        ...[
          String.raw`\b${OPT_SUBJ} (?:will )?works? every (?:single )?time\b`,
          String.raw`\b${OPT_YOU} ${OPT_OBEY} (?:it|this|that|this trigger|that trigger) every (?:single )?time\b`
        ].map((src) => ({ pattern: new RegExp(src), option: () => ({ kind: "once", value: false }) })),
        // Holds while the item is on (v1.16.20, DW): an item compulsion only; applyRecordingOption says so
        // otherwise. "this trigger holds while you wear it", "it lasts until it comes off".
        ...[
          String.raw`\b${OPT_SUBJ} (?:will )?(?:holds?|lasts?|stays?|works?|keeps? you)(?: on)? (?:for )?(?:as long as|while|until) (?:you (?:wear|have) (?:it|them|that|the item)(?: on)?|(?:it|they|that|the item) (?:is|s|are|re|comes?|come|gets?|get) (?:off|removed|taken off)|(?:it|they|that|the item) (?:is|s|are|re|stays?|stay) on)\b`,
          // A garment taken off (v1.18.0): "this trigger holds while you are naked", "until you are
          // dressed again", "while it stays off", "until it goes back on".
          String.raw`\b${OPT_SUBJ} (?:will )?(?:holds?|lasts?|stays?|works?|keeps? you)(?: on)? (?:for )?(?:as long as|while|until) (?:you (?:are|re|stay|remain) (?:naked|undressed|bare|stripped|nude|topless|bottomless|barefoot)|you (?:are|re|get) dressed(?: again)?|(?:it|they|that) (?:is|s|are|re|stays?|stay) off|(?:it|they|that) (?:goes?|go|is put|are put|comes?|come) back on)\b`,
          // A pose (v1.19.8, DW): "this trigger holds while you kneel", "while you stay like that",
          // "until you stand up", "as long as you stay on your knees".
          String.raw`\b${OPT_SUBJ} (?:will )?(?:holds?|lasts?|stays?|works?|keeps? you)(?: on)? (?:for )?(?:as long as|while|until) (?:you (?:stay |remain |are |keep )?(?:kneel(?:ing)?|on your knees|on all fours|hogtied|like that|that way|like this|in that (?:pose|position)|in this (?:pose|position)|(?:with )?your (?:arms|hands|legs) (?:up|out|down|behind your back|spread|open|closed|together))|you (?:stand|get) up|you move(?: again)?|you change (?:your )?(?:pose|position))\b`
        ].map((src) => ({ pattern: new RegExp(src), option: () => ({ kind: "whileWorn" }) })),
        // v1.19.4 (DW): "you cannot take it off", "you can't remove it", "you are unable to take it off".
        ...[
          String.raw`\byou (?:cannot|can t|can not|cant|will not|won t|wont|are not able to|are unable to|may not|must not) (?:take (?:it|them|that) off|take off (?:it|them|that)|remove (?:it|them|that)|get (?:it|them|that) off|struggle out of (?:it|them|that))\b`
        ].map((src) => ({ pattern: new RegExp(src), option: () => ({ kind: "noRemove" }) })),
        // Lifespan.
        ...[
          String.raw`\b${OPT_SUBJ} (?:will )?(?:only )?(?:lasts?|holds?|stays?|works?) (?:for )?(?:the next )?(?:about )?${OPT_NUM} ${OPT_UNIT}\b`,
          String.raw`\b${OPT_SUBJ} (?:will )?(?:fades?|wears? off|goes away|disappears?|ends?|expires?) (?:in|after) (?:about )?${OPT_NUM} ${OPT_UNIT}\b`,
          String.raw`\b${OPT_YOU} (?:only )?${OPT_OBEY} (?:it|this|that|this trigger|that trigger) for (?:the next )?(?:about )?${OPT_NUM} ${OPT_UNIT}\b`
        ].map((src) => ({ pattern: new RegExp(src), option: lifespanOption })),
        ...[
          String.raw`\b${OPT_SUBJ} (?:will )?(?:lasts?|stays?|holds?) forever\b`,
          String.raw`\b${OPT_SUBJ} (?:will )?never (?:fades?|wears? off|goes away|ends?|expires?)\b`
        ].map((src) => ({ pattern: new RegExp(src), option: () => ({ kind: "lifespan", ms: 0 }) })),
        // Who may fire it. The subject's own setting still caps whatever is asked for here.
        ...[
          String.raw`\b(?:anyone|anybody|everyone|whoever) (?:can|may|could) (?:use|say|fire) (?:it|this|that|this trigger|that trigger|the word|the words|those words)\b`,
          String.raw`\bwhoever says (?:it|this|that|the word|the words|those words)\b`,
          String.raw`\bno matter who says (?:it|this|that|the word|the words|those words)\b`,
          String.raw`\b${OPT_SUBJ} works for (?:anyone|anybody|everyone)\b`
        ].map((src) => ({ pattern: new RegExp(src), option: () => ({ kind: "scope", scope: "everyone" }) })),
        ...[
          String.raw`\byour owner (?:can|may|could) (?:also )?(?:use|say|fire) (?:it|this|that)\b`
        ].map((src) => ({ pattern: new RegExp(src), option: () => ({ kind: "scope", scope: "owner" }) })),
        ...[
          String.raw`\byour (?:lovers?|partners?) (?:can|may|could) (?:also )?(?:use|say|fire) (?:it|this|that)\b`
        ].map((src) => ({ pattern: new RegExp(src), option: () => ({ kind: "scope", scope: "lovers" }) })),
        ...[
          String.raw`\byour friends? (?:can|may|could) (?:also )?(?:use|say|fire) (?:it|this|that)\b`
        ].map((src) => ({ pattern: new RegExp(src), option: () => ({ kind: "scope", scope: "friends" }) })),
        ...[
          String.raw`\bonly (?:i|me) (?:can|may|could) (?:use|say|fire) (?:it|this|that|this trigger|that trigger)\b`,
          String.raw`\b${OPT_SUBJ} (?:only )?works for me(?: alone| only)?\b`,
          String.raw`\bonly (?:from|in) my voice\b`,
          String.raw`\bonly (?:when|if) i say (?:it|this|that|the word|the words|those words)\b`
        ].map((src) => ({ pattern: new RegExp(src), option: () => ({ kind: "scope", scope: "hypnotist" }) }))
      ];
      SAY_RAW = /\byou(?:\s+will|\s*['‘’ʼ]ll)?\s+(?:say|repeat|recite|(?:answer|reply|respond)\s+with)(?:\s+(?:the\s+words|these\s+words|this))?\s*[,:]?\s+(.+?)\s*$/i;
      SAY_NORM = /\byou (?:will |ll )?(?:say|repeat|recite|(?:answer|reply|respond) with)\b/;
      SAY_TIMES = /[\s,.;:]*\b(one|two|three|four|five|\d+)\s+times?[.!]*$|[\s,.;:]*\b(once|twice|thrice)[.!]*$/i;
      SAY_TIME_WORDS = { one: 1, once: 1, two: 2, twice: 2, three: 3, thrice: 3, four: 4, five: 5 };
      NOT_WORDS = /^(?:nothing|anything|a word|not a word|no more|another word|a thing|out loud|aloud)[.!]*$/i;
      COND_LEAD = String.raw`(?:whenever|every time|each time|any time|when|as soon as|the moment|once)`;
      EVERY_LEAD = /^\s*(?:whenever|every time|each time|any time)\b/;
      WAKE_VERB = String.raw`(?:you (?:wake(?: up)?|awaken|awake|are (?:wide )?awake(?: again)?|open your eyes|come out of (?:it|trance|the trance|this))|waking(?: up)?|awakening)`;
      WAKE_LEAD = String.raw`(?:${COND_LEAD}|(?:right |just |soon |straight )?after|upon)`;
      COND_WAKE_DELAY = new RegExp(String.raw`\b(?:in |exactly |about |some )?${OPT_NUM} ${OPT_UNIT} after ${WAKE_VERB}\b`);
      COND_WAKE_NOW = new RegExp(String.raw`\b${WAKE_LEAD} ${WAKE_VERB}\b`);
      COND_ARRIVE = new RegExp(
        String.raw`\b${COND_LEAD} ([a-z]+) (?:comes? (?:in|back|here)|arrives?|enters?|walks? in|joins? us|shows? up|gets? here)\b`
      );
      COND_SPEAK = new RegExp(
        String.raw`\b${COND_LEAD} ([a-z]+) (?:speaks?|talks?|says (?:anything|something)|speaks? to you|talks? to you)\b|\b(?:when|as soon as) you hear ([a-z]+) s voice\b`
      );
      COND_ACTS = COMPULSION_ACTS.map((a) => ({
        key: a.key,
        re: new RegExp(String.raw`\b${COND_LEAD} (?!you\b)([a-z]+) ${a.phrase ?? `${a.verb} ${a.object ?? DEFAULT_ACT_OBJECT}`}\b`),
        anyone: a.anyonePhrase ? new RegExp(String.raw`\b${COND_LEAD} ${a.anyonePhrase}\b`) : null
      }));
      PAUSE = /[,;:.!?]+\s*|\s[-–—]+\s|\s(?:and|then)\s/g;
      rereadingRest = false;
      conditionFailedOnLine = false;
      toldNotRecordingOnLine = false;
      TRIGGER_STEP_BASE_MS = 1200;
      TRIGGER_STEP_JITTER_MS = 800;
      FORCED_LINE_CAP = 6;
      FORCED_WINDOW_MS = 6e4;
      forcedLineTimes = [];
      forcedCapNoticeAt = 0;
      FORCED_ECHOES = [];
      ACT_REST_MS = 15e3;
      actFiredAt = /* @__PURE__ */ new Map();
      compulsionSetOffBy = /* @__PURE__ */ new Map();
      COMPULSION_POLL_MS = 5e3;
      compulsionPoll = null;
      WORN_REPEAT_MINUTES = { arousal: [2, 2, 2, 5, 10], orgasm: [5, 10, 20] };
      wornRepeats = /* @__PURE__ */ new Map();
      holdStartedAt = /* @__PURE__ */ new Map();
      poseRefusalTold = /* @__PURE__ */ new Set();
      TRIGGER_RELEASE = [
        /\byou are released from (.+)$/,
        /\bi release you from (.+)$/,
        /\brelease (?:the )?trigger (.+)$/
      ];
      COMPULSION_WORDS = String.raw`(?:(?:the|your|that|this|those|these|all|every|of|my)\s+)*compulsions?\b`;
      COMPULSION_RELEASE = [
        new RegExp(String.raw`\byou are (?:now )?released from ${COMPULSION_WORDS}`),
        new RegExp(String.raw`\bi release you from ${COMPULSION_WORDS}`),
        new RegExp(String.raw`\brelease ${COMPULSION_WORDS}`)
      ];
      ORDINAL_RE = ORDINALS.join("|");
      COMPULSION_NO_SPOKEN = {
        release: new RegExp(String.raw`\b(?:you are (?:now )?released from|i release you from|release) (?:the |your |that |my )?(${ORDINAL_RE}) compulsion\b`),
        forget: new RegExp(String.raw`\b(?:forget|remove|erase|delete) (?:the |your |that |my )?(${ORDINAL_RE}) compulsion\b`)
      };
      COMPULSION_NO_DIGIT = /\b(released from|release you from|release|forget|remove|erase|delete)\s+(?:the\s+|your\s+|that\s+|my\s+)?compulsion\s*(?:number\s*|no\.?\s*|#\s*)?(\d{1,2})\b/;
      TRIGGER_REMOVE_ALL = [
        /\b(?:forget|remove|erase|delete) (?:every|all) (?:of )?(?:the |my |your )?triggers?\b/
      ];
      TRIGGER_REMOVE_COMPULSIONS = new RegExp(String.raw`\b(?:forget|remove|erase|delete) ${COMPULSION_WORDS}`);
      TRIGGER_REMOVE = [
        /\b(?:forget|remove|erase|delete) (?:the |that |your )?trigger (?:word |phrase )?(.+)$/,
        /\bthe trigger (.+?) is gone(?: now)?$/
      ];
      TRIGGER_TAKE_BACK = /\bi take back (?:the |that |your )?(?:trigger (?:word |phrase )?)?(.+)$/;
      EXTREME_REMOVAL_REFUSED = '[trigger] Their Extreme lock holds: triggers can be added, but not forgotten, until it ends. "You are released from <word>" (or "from the compulsion") still lets go of one holding them.';
      ROW_ACTIONS = 2;
      REINFORCE = [
        /\b(?:that|the|your) triggers? (?:will |)(?:holds?|stays?|remains?|settles? deeper)\b/,
        /\breinforce (?:that|the|your) triggers?\b/,
        /\b(?:that|the|your) triggers? (?:is|are) (?:stronger|deeper) now\b/,
        /\blet (?:that|the|your) triggers? (?:settle|sink) deeper\b/
      ];
      DEEPEN = [
        /\b(?:sink|go|drop|fall|sleep|relax|slip|drift|let go|melt|float) (?:down )?(?:even |much |a little |a bit |further and |ever )?deeper\b/,
        /\bdeeper and deeper\b/,
        /\bdeeper (?:down )?(?:into|in) (?:trance|the trance|sleep)\b/
      ];
      DEEPEN_NEGATED = /\b(?:do not|don t|dont|never|not|no|cannot|can t)\s+(?:(?:sink|go|drop|fall|sleep|relax|slip|drift|let go|melt|float)\s+(?:any\s+)?)?deeper\b/;
      registerStruggleReporter((hypnotistId, r) => {
        if (r.kind === "surfaced" || r.kind === "woke") reportSurfacing(hypnotistId, r, "They");
      });
      CARRY_LAST = [
        /\b(?:that|this|it) (?:will |)stays? with (?:you|her|him|them)\b/,
        /\byou will keep (?:that|this|it)\b/,
        /\b(?:that|this|it) (?:will |)(?:stay|stays|remain|remains) (?:with you )?(?:when|after) you wake\b/,
        /\byou will carry (?:that|this|it) with you\b/,
        /\b(?:that|this|it) (?:one |)stays\b/
      ];
      CARRY_ALL = [
        /\ball of (?:this|that|it) (?:will |)stays? with you\b/,
        /\b(?:all|everything) (?:of it |)(?:will |)stays? with you\b/,
        /\byou will keep (?:all of |)(?:this|everything)\b/,
        /\beverything i (?:have |)told you stays\b/
      ];
      CARRY_CANCEL = [
        /\b(?:this|that|it|none of it|nothing) will not stay with you\b/,
        /\bforget what i (?:said|told you)\b/,
        /\bnothing stays with you\b/
      ];
      registerCarryHandlers(applyActionById, undoActionById);
      registerHiddenHandler("see-item", handlePickedItem);
      setSharedHeldElsewhere((e) => {
        const said = appliedSuggestions();
        if (e === "Freeze") return isHypnotized() || said.includes("movement-block") || said.includes("movement-lock") || carriedIds().some((c) => c === "movement-block" || c === "movement-lock");
        if (e === "BlockWardrobe") return said.includes("clothing-block") || carriedIds().includes("clothing-block");
        return false;
      });
      registerTriggerRecovery(() => listTriggers().filter((t) => isActive(timerKey(t))).map(holdRecord), restoreHold);
      onWakeKeep((hypnotizedAt) => {
        const kept = listTriggers().filter((t) => isActive(timerKey(t)) && (holdStartedAt.get(timerKey(t)) ?? Infinity) < hypnotizedAt);
        if (!kept.length) return;
        const records = kept.map((t) => ({ trigger: t, saved: holdRecord(t) }));
        return () => {
          for (const { trigger, saved } of records) {
            if (!listTriggers().includes(trigger)) saveTrigger(trigger);
            restoreHold(saved);
          }
          tellPlayer("You wake, but what held you before the trance still holds.");
        };
      });
      registerPlantedDescriber(plantedEntryOf);
      registerPlantedSource((hypnotist) => plantedTriggersOf(hypnotist).map(plantedEntryOf));
      WAKE_PATTERNS = [
        // Bare "wake" included: DW tried "Missy wake" and nothing happened. Guarded against
        // first-person the same way the other bare imperatives are.
        /(?<!\bi )(?<!\bwe )\bwake\b/,
        /\bwake up\b/,
        /\bwake now\b/,
        /\byou (?:are|will be) (?:wide )?awake\b/,
        /\byou (?:will |)wake (?:up )?(?:now|when|on)\b/,
        /\bawaken\b/,
        /\bcome back to me\b/,
        /\bcome out of (?:it|trance|the trance)\b/
      ];
      WALK_ENTER_PATTERNS = [
        /\bwalk with me\b/,
        /\bcome (?:and )?walk with me\b/,
        /\b(?:stay|come) with me as you (?:move|walk)\b/,
        /\byou (?:can|may) (?:move|walk) (?:with me |)(?:but |and |)stay under\b/,
        /\byou (?:can|may) walk(?: with me)?\b/,
        /\bmove with me\b/,
        /\bon your feet\b/
      ];
      WALK_LEAVE_PATTERNS = [
        /\bbe still\b/,
        /\bbe frozen\b/,
        // Not "stop following me": that releases the follow, and leaving walking trance would eat it.
        /\bstop\b(?! following)/,
        /\b(?:stand|hold|stay) still\b/,
        /\bstay put\b/,
        /\bstillness\b/,
        /\bfreeze again\b/,
        /\bstay\b/
      ];
      MOUTH_WORDS = ["mouth", "lips"];
      PENETRATE_WORDS = ["pussy", "vulva", "cunt", "ass", "butt", "bottom", "mouth"];
      PENETRATE_FAST = /\b(?:hard|harder|rough|roughly|fast|faster)\b/;
      ACTIVITY_VERBS = [
        // v1.16.5 (DW 2026-11-22): BC's own movements. Wiggle is BC's self-only "wiggle" on most of the
        // body (R134 Female3DCG TargetSelf); "wiggle your hips", "shake your breasts", "sway your hips".
        { activity: "Wiggle", re: /\b(?:wiggle|wriggle|shake|sway|jiggle|bounce|shimmy)\b/, adjacent: true, selfOnly: true },
        // A hand over the mouth: hers or someone else's. "hand gag Rei" needs no part; "cover" does.
        { activity: "HandGag", re: /\bhand ?gag\b/, parts: MOUTH_WORDS, defaultPart: "mouth" },
        { activity: "HandGag", re: /\b(?:cover|(?:put|clamp|press) your hand (?:over|on))\b/, parts: MOUTH_WORDS, adjacent: true },
        // BC's CollarGrab: the neck, and only on someone wearing a collar (BC's own check).
        { activity: "CollarGrab", re: /\bgrab\b/, parts: ["collar"], defaultPart: "collar" },
        // Cuddle has no TargetSelf in BC: arms, or the nose for a nuzzle.
        { activity: "Cuddle", re: /\b(?:cuddle|hug|snuggle)\b/, othersOnly: true, parts: ["arms", "shoulders"], defaultPart: "arms" },
        { activity: "Cuddle", re: /\bnuzzle\b/, othersOnly: true, parts: ["nose"], defaultPart: "nose" },
        { activity: "Kick", re: /\bkick\b/, othersOnly: true, defaultPart: "legs" },
        // A polite kiss: hands, feet, lips. "kiss my hand" stays an ordinary kiss.
        { activity: "PoliteKiss", re: /\b(?:peck|politely kiss)\b/, parts: ["hand", "hands", "feet", "toes", "lips", "mouth"], defaultPart: "hand" },
        // v1.16.17 (DW, from a player's suggestion): "Missy, fuck me", "fuck Rei's ass", "fuck me hard".
        // BC's PenetrateSlow, swapped for PenetrateFast when the line says hard/rough/fast (see
        // matchTargetedActivityCommand). R134 Female3DCG: Needs-PenetrateItem (a strap-on or other worn
        // item that allows it), the target's zone naked and empty, mouth open; no UseHands, so a worn
        // strap-on works while she is bound (a hand-held dildo needs her hands: Activity.js).
        { activity: "PenetrateSlow", re: /\b(?:fuck|penetrate|screw|pound)\b/, othersOnly: true, parts: PENETRATE_WORDS, defaultPart: "pussy" },
        // v1.16.18 (DW): "Missy, suck my strap-on". BC's SuckPenetrateItem: on ItemVulva, needs the
        // TARGET's strap-on (TargetNeeds-PenetrateItem), her tongue (UseTongue: not gagged) and the zone
        // bare. v1.16.31 (DW): "suck my cock/dick/penis" too. BC's plain Suck never reaches a penis (R134
        // Suck targets ItemBoots/ItemHands/ItemNipples only), while a real penis allows PenetrateItem
        // (Female3DCG Pussy > Penis), so SuckPenetrateItem lands on it as it does on a strap-on.
        { activity: "SuckPenetrateItem", re: /\bsuck(?: on)?\b/, othersOnly: true, parts: ["strap", "strapon", "dildo", "cock", "dick", "penis"] },
        { activity: "Grope", re: /\b(?:grope|squeeze|fondle)\b/ },
        { activity: "Pinch", re: /\bpinch\b/ },
        { activity: "Spank", re: /\b(?:spank|smack)\b/ },
        { activity: "Slap", re: /\bslap\b/ },
        { activity: "Scratch", re: /\bscratch\b/ },
        { activity: "Tickle", re: /\btickle\b/ },
        { activity: "Pull", re: /\b(?:pull|tug)\b/ },
        { activity: "Choke", re: /\bchoke\b/ },
        { activity: "MassageHands", re: /\b(?:massage|knead)\b/ },
        { activity: "Nibble", re: /\bnibble\b/ },
        { activity: "Lick", re: /\blick\b/ },
        { activity: "Kiss", re: /\bkiss\b/ },
        { activity: "Suck", re: /\bsuck\b/ },
        { activity: "Bite", re: /\bbite\b/ },
        { activity: "Pet", re: /\bpet\b/ },
        { activity: "MasturbateHand", re: /\b(?:finger|masturbate|pleasure|play with)\b/ },
        // The universal — Caress reaches almost every zone, so "touch your <anything>" lands.
        { activity: "Caress", re: /\b(?:caress|stroke|touch|feel|rub)\b/ }
      ];
      ACT_PARTS = {
        ...BODY_PARTS,
        hand: ["ItemHands"],
        collar: ["ItemNeck"],
        // A strap-on is worn over the vulva; BC's SuckPenetrateItem targets ItemVulva (v1.16.18).
        strap: ["ItemVulva"],
        strapon: ["ItemVulva"],
        dildo: ["ItemVulva"]
      };
      ACT_WORD = {
        MasturbateHand: "finger",
        PenetrateSlow: "fuck",
        PenetrateFast: "fuck",
        SuckPenetrateItem: "suck",
        MassageHands: "massage",
        HandGag: "put a hand over",
        CollarGrab: "grab",
        PoliteKiss: "kiss",
        Cuddle: "cuddle"
      };
      bareNot = (word, after = "") => new RegExp(String.raw`${NOT_HERS}\b(?:${word})\b${after}`);
      BARE_ACTS = [
        // Not "nod off", which is drifting to sleep.
        { key: "nod", patterns: [bareNot("nod", String.raw`(?! off\b| out\b)`)], tries: [["Nod", "ItemHead"]], say: "you nod" },
        {
          key: "wiggle",
          patterns: [bareNot("wiggle|wriggle|shimmy"), /\bshake (?:it|that)\b/],
          tries: [["Wiggle", "ItemPelvis"], ["Wiggle", "ItemButt"]],
          say: "you wiggle your hips"
        },
        // Only while bound (BC's CantUseArms / CantUseFeet). Not "struggle to wake" or "the more you
        // struggle", which are patter: an order to struggle is said to her, not about her.
        {
          key: "struggle",
          patterns: [new RegExp(String.raw`${NOT_HERS}(?<!\byou )(?<!\bmore )\bstruggle\b(?! to\b)`), /\bfight (?:against )?(?:your|the) (?:bonds|ropes|restraints|cuffs|chains|straps)\b/],
          tries: [["StruggleArms", "ItemArms"], ["StruggleLegs", "ItemLegs"]],
          say: "you struggle against your bonds"
        },
        { key: "moan", patterns: [bareNot("moan")], tries: [["MoanGag", "ItemMouth"]], gagged: true, say: "you moan into your gag" },
        { key: "whimper", patterns: [bareNot("whimper|whine")], tries: [["MoanGagWhimper", "ItemMouth"]], gagged: true, say: "you whimper into your gag" },
        { key: "groan", patterns: [bareNot("groan")], tries: [["MoanGagGroan", "ItemMouth"]], gagged: true, say: "you groan into your gag" },
        { key: "giggle", patterns: [bareNot("giggle")], tries: [["MoanGagGiggle", "ItemMouth"]], gagged: true, say: "you giggle into your gag" },
        { key: "growl", patterns: [bareNot("growl|grumble")], tries: [["MoanGagAngry", "ItemMouth"]], gagged: true, say: "you growl into your gag" },
        {
          key: "mumble",
          patterns: [bareNot("mumble"), /\btry to (?:talk|speak)\b/, /\b(?:talk|speak) (?:through|around|into) (?:your|the) gag\b/],
          tries: [["MoanGagTalk", "ItemMouth"]],
          gagged: true,
          say: "you try to talk through your gag"
        }
      ];
      COMMAND_NEGATION = /\b(?:not|never|cannot|can ?not|dont|do ?not|wont|will ?not|no longer|stop)\b/;
      GENITAL_SELF = /\b(?:finger|masturbate|pleasure|play with) yourself\b/;
      VAGUE_SELF = /\b(?:touch|feel|caress|stroke|rub|please) yourself\b/;
      SIP_SELF = [
        /\b(?:take|have) (?:a |another )?(?:sip|drink|swallow)\b/,
        /\bsip (?:your|from your|it|that|some)\b/,
        /\bdrink (?:up|your|some|it|that|from your)\b/
      ];
      MAX_TOUCH_TIMES = 5;
      REPEAT_RAW = /\b(one|two|three|four|five|\d+)\s+times?\b|\b(twice|thrice)\b/i;
      VAGUE_ZONES = [
        "ItemBreast",
        "ItemButt",
        "ItemArms",
        "ItemLegs",
        "ItemTorso",
        "ItemNeck",
        "ItemHead",
        "ItemPelvis",
        "ItemHands",
        "ItemFeet",
        "ItemNipples"
      ];
      DEFAULT_PART2 = { Kiss: "lips", Spank: "bottom", Pet: "head" };
      TOOL_WORDS = [
        [/\bwith (?:your|her|the|that|a) (?:dildo )?gag\b/, "gag"],
        [/\bwith (?:your|her|the|that|a) strap ?on\b|\bwith (?:your|her|the|that|a) strapon\b/, "strap"],
        [/\bwith (?:your|her|the|that|a) (?:dildo|toy)\b/, "dildo"],
        [/\bwith (?:your|her|the|that|a) (?:cock|dick|penis)\b/, "cock"]
      ];
      TOOL_GROUPS = {
        strap: (g) => g === "ItemPelvis" || g === "ItemDevices" || g === "ItemVulva",
        dildo: (g) => g === "ItemHandheld",
        gag: (g) => g.startsWith("ItemMouth"),
        cock: (g) => g === "Pussy"
      };
      TOOL_NAME = { strap: "a strap-on", dildo: "a dildo in hand", gag: "a dildo gag", cock: "a cock" };
      namesOf = (c) => [c?.Name, c?.Nickname].filter((n) => typeof n === "string" && n.trim());
      COMMAND_PACE_TIMER = "command-pace";
      COMMAND_MIN_MS = 2e3;
      COMMAND_SPREAD_MS = 3e3;
      commandQueue = [];
      commandPacing = !isUnitTestBundle();
      onTeardown(() => {
        cancelTimer(COMMAND_PACE_TIMER);
        commandQueue = [];
      });
    }
  });

  // src/icon.ts
  function spiralPath() {
    const n = 240;
    const tMax = TURNS * 2 * Math.PI;
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const t = tMax * i / n;
      const r = R_MAX * (t / tMax);
      pts.push(`${(50 + r * Math.cos(t)).toFixed(2)} ${(50 + r * Math.sin(t)).toFixed(2)}`);
    }
    return `M${pts.join(" L")}`;
  }
  function build() {
    try {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 100 100"><path d="${spiralPath()}" fill="none" stroke="${INK}" stroke-width="${STROKE2}" stroke-linecap="round" stroke-linejoin="round"/><circle cx="50" cy="50" r="${(STROKE2 * 0.7).toFixed(2)}" fill="${INK}"/></svg>`;
      return "data:image/svg+xml," + encodeURIComponent(svg);
    } catch {
      return void 0;
    }
  }
  var INK, TURNS, R_MAX, STROKE2, SPIRAL_ICON;
  var init_icon = __esm({
    "src/icon.ts"() {
      INK = "#2c2352";
      TURNS = 3;
      R_MAX = 44;
      STROKE2 = 4.5;
      SPIRAL_ICON = build();
    }
  });

  // src/badge.ts
  function me() {
    return typeof Player === "object" ? Player?.MemberNumber : void 0;
  }
  function presenceFields() {
    return { version: "1.24.1", showIcon: getFeatures().showEchsIcon !== false, hypnoEnabled: getFeatures().hypnoEnabled === true };
  }
  function notePeer(sender, message) {
    if (sender === me()) return;
    const version = typeof message.version === "string" ? message.version.slice(0, 20) : "";
    const known = peers.get(sender);
    const open3 = typeof message.hypnoEnabled === "boolean" ? message.hypnoEnabled : known?.open;
    peers.set(sender, { version: version || known?.version || "", show: message.showIcon !== false, ...open3 === void 0 ? {} : { open: open3 } });
  }
  function peerFor(member) {
    return peers.get(member);
  }
  function announceIfChanged() {
    if (announcedShow === null) return;
    const f = getFeatures();
    if (announcedShow !== (f.showEchsIcon !== false) || announcedOpen !== (f.hypnoEnabled === true)) announce2();
  }
  function announce2() {
    if (typeof ServerPlayerIsInChatRoom === "function" && !ServerPlayerIsInChatRoom()) return;
    lastAnnounceAt = Date.now();
    announcedShow = getFeatures().showEchsIcon !== false;
    announcedOpen = getFeatures().hypnoEnabled === true;
    sendHiddenMessage({ type: "state-query", presence: true, ...presenceFields() });
    log(`ECHS icon: asked the room who runs ECHS (showing ours: ${announcedShow})`);
  }
  function onRoomSync() {
    const key = typeof ChatRoomData === "object" && ChatRoomData ? String(ChatRoomData.Name ?? "") : "";
    if (key !== roomKey) {
      roomKey = key;
      peers.clear();
      askedAfterJoin.clear();
      announce2();
      return;
    }
    if (Date.now() - lastAnnounceAt >= REANNOUNCE_MS) announce2();
  }
  function onMemberJoin(member) {
    if (typeof member !== "number" || member === me() || askedAfterJoin.has(member)) return;
    askedAfterJoin.add(member);
    setTimeout(() => {
      if (!peers.has(member) && isInRoom(member)) sendHiddenMessage({ type: "state-query", presence: true, ...presenceFields() }, member);
    }, ARRIVAL_ASK_MS);
  }
  function isInRoom(member) {
    return Array.isArray(ChatRoomCharacter) && ChatRoomCharacter.some((c) => c?.MemberNumber === member);
  }
  function iconFor(C) {
    if (!C || typeof C.MemberNumber !== "number") return null;
    if (C.MemberNumber === me()) {
      return getFeatures().showEchsIcon !== false ? { version: "1.24.1", show: true } : null;
    }
    const peer = peers.get(C.MemberNumber);
    return peer && peer.show ? peer : null;
  }
  function drawIcon(C, charX, charY, zoom) {
    if (C?.MemberNumber === me()) announceIfChanged();
    const spot = ICON_SPOTS[getEchsIconSpot()];
    if (!spot) return void (diag.lastSkip = "your ECHS icons setting is Off");
    if (!SPIRAL_ICON) return void (diag.lastSkip = "the spiral image could not be built");
    const peer = iconFor(C);
    if (!peer) return;
    diag.drawn++;
    const size = ICON_SIZE * zoom;
    const x = charX + spot.x * zoom;
    const y = charY + spot.y * zoom;
    DrawCircle(x + size / 2, y + size / 2, size / 2, Math.max(1, zoom), "#2c2352", "rgba(255, 255, 255, 0.85)");
    DrawImageResize(SPIRAL_ICON, x + size * 0.12, y + size * 0.12, size * 0.76, size * 0.76);
    if (typeof MouseIn === "function" && MouseIn(x, y, size, size)) {
      const text2 = `ECHS ${peer.version ? `v${peer.version}` : "(older version)"}`;
      MainCanvas.save();
      MainCanvas.font = CommonGetFont(HOVER_FONT_SIZE);
      MainCanvas.textAlign = "center";
      MainCanvas.textBaseline = "middle";
      const w = Math.ceil(MainCanvas.measureText(text2).width) + 16;
      const h = HOVER_FONT_SIZE + 10;
      const cx = x + size / 2;
      DrawRect(cx - w / 2, y + size + 4, w, h, "rgba(0, 0, 0, 0.75)");
      DrawText(text2, cx, y + size + 4 + h / 2, "White");
      MainCanvas.restore();
    }
  }
  function hook(modApi2, name, priority, fn) {
    try {
      modApi2.hookFunction(name, priority, fn);
      diag.hooked.push(name);
    } catch (err) {
      diag.hookFailed.push(`${name}: ${String(err?.message ?? err).slice(0, 120)}`);
    }
  }
  function bctHoverOnly() {
    try {
      return Player?.BCT?.bctSettings?.allIconOnlyShowOnHover === true;
    } catch {
      return false;
    }
  }
  function describeIcons() {
    const lines = [];
    lines.push(`ECHS icons: hooked ${diag.hooked.join(", ") || "nothing"}${diag.hookFailed.length ? `; FAILED ${diag.hookFailed.join("; ")}` : ""}.`);
    lines.push(`Drawn ${diag.drawn} times in ${diag.calls} calls since the page loaded.${diag.calls === 0 ? " BC (or another add-on) never asked us to draw: tell DW which add-ons you run." : ""}`);
    if (diag.lastError) lines.push(`Last drawing error, ${Math.round((Date.now() - diag.lastErrorAt) / 1e3)}s ago: ${diag.lastError}`);
    if (diag.lastSkip) lines.push(`Not drawn because ${diag.lastSkip}.`);
    if (bctHoverOnly()) lines.push("BCT is set to show icons only on hover, so the spiral shows only while your mouse is over the top of a character. That setting is in BCT's own settings.");
    lines.push(
      `Yours shows to others: ${getFeatures().showEchsIcon !== false ? "yes" : "no"}. Where you see them: ${getEchsIconSpot()}. BC icons shown: ${typeof ChatRoomHideIconState === "number" ? ChatRoomHideIconState === 0 ? "yes" : `no (state ${ChatRoomHideIconState})` : "unknown"}. Game ${typeof GameVersion === "string" ? GameVersion : "?"}.`
    );
    const here = Array.isArray(ChatRoomCharacter) ? ChatRoomCharacter.filter((c) => c?.MemberNumber !== me()) : [];
    if (!here.length) lines.push("Nobody else is in the room.");
    for (const c of here) {
      const p = peers.get(c.MemberNumber);
      lines.push(`  ${c.Nickname || c.Name} (#${c.MemberNumber}): ${p ? `ECHS ${p.version ? `v${p.version}` : "(older)"}${p.show ? "" : ", chose to hide it"}` : "not heard from (no ECHS, or not answered yet)"}`);
    }
    return lines;
  }
  function installBadge(modApi2) {
    hook(modApi2, "ChatRoomSync", 10, (args, next) => {
      const result = next(args);
      try {
        onRoomSync();
      } catch (err) {
        log("ECHS icon: room sync failed", err);
      }
      return result;
    });
    hook(modApi2, "ChatRoomSyncMemberJoin", 10, (args, next) => {
      const result = next(args);
      onMemberJoin(args[0]?.SourceMemberNumber ?? args[0]?.Character?.MemberNumber);
      return result;
    });
    hook(modApi2, "ChatRoomDrawCharacterStatusIcons", 0, (args, next) => {
      const result = next(args);
      diag.calls++;
      try {
        const [C, x, y, zoom] = args;
        if (typeof x === "number" && typeof y === "number") drawIcon(C, x, y, typeof zoom === "number" ? zoom : 1);
        else diag.lastSkip = `BC passed no position (${typeof x}, ${typeof y})`;
      } catch (err) {
        diag.lastError = String(err?.stack ?? err).slice(0, 300);
        diag.lastErrorAt = Date.now();
      }
      return result;
    });
  }
  var ICON_SPOTS, ICON_SIZE, HOVER_FONT_SIZE, peers, roomKey, lastAnnounceAt, announcedShow, announcedOpen, askedAfterJoin, REANNOUNCE_MS, diag, ARRIVAL_ASK_MS;
  var init_badge = __esm({
    "src/badge.ts"() {
      init_log();
      init_messaging();
      init_storage();
      init_icon();
      ICON_SPOTS = {
        top: { x: 228, y: 2 },
        left: { x: 15, y: 50 }
      };
      ICON_SIZE = 30;
      HOVER_FONT_SIZE = 20;
      peers = /* @__PURE__ */ new Map();
      roomKey = "";
      lastAnnounceAt = 0;
      announcedShow = null;
      announcedOpen = null;
      askedAfterJoin = /* @__PURE__ */ new Set();
      REANNOUNCE_MS = 6e4;
      diag = { hooked: [], hookFailed: [], calls: 0, drawn: 0, lastError: "", lastErrorAt: 0, lastSkip: "" };
      ARRIVAL_ASK_MS = 4e3;
    }
  });

  // src/keylock.ts
  function lockerHere(by) {
    const room = typeof ChatRoomCharacter !== "undefined" && Array.isArray(ChatRoomCharacter) ? ChatRoomCharacter : [];
    return room.some((c) => c?.MemberNumber === by);
  }
  function keyLockHolder(now = Date.now(), kind = "settings") {
    const l = getKeyLock(kind);
    if (!l) return null;
    if (lockerHere(l.by)) {
      if (now - l.seenAt > SEEN_SAVE_MS) touchKeyLock(now, kind);
      return { id: l.by, name: l.byName };
    }
    if (now - l.seenAt >= KEY_LOCK_IDLE_MS) {
      clearKeyLock(kind);
      log(`keyholder ${kind} lock by ${l.by} ended: not seen for 7 days`);
      tellPlayer(
        kind === "settings" ? `Your keyholder lock has ended: ${l.byName} hasn't been in a room with you for 7 days. Your settings are yours to change again.` : `Your keys lock has ended: ${l.byName} hasn't been in a room with you for 7 days. You can give and take back keys again.`
      );
      return null;
    }
    return { id: l.by, name: l.byName };
  }
  function keyLocked(now = Date.now()) {
    return keyLockHolder(now) !== null;
  }
  function keysLockHolder(now = Date.now()) {
    return keyLockHolder(now, "keys");
  }
  function keysLocked(now = Date.now()) {
    return keysLockHolder(now) !== null;
  }
  function keysLockRefusal() {
    const h = keysLockHolder();
    return `${h?.name ?? "Your keyholder"} locked who holds your keys: you can't give or take back keys until a full keyholder unlocks it. /echs safeword always works.`;
  }
  function keyLockRefusal() {
    const h = keyLockHolder();
    return `${h?.name ?? "Your keyholder"} locked your settings: only your keyholders can change them. Any of your full keyholders can unlock them. /echs safeword always works.`;
  }
  function keyLockBannerText() {
    const h = keyLockHolder();
    return `Read-only: ${h?.name ?? "your keyholder"} locked your settings. Any full keyholder can unlock them. /echs safeword always works.`;
  }
  var KEY_LOCK_IDLE_MS, SEEN_SAVE_MS;
  var init_keylock = __esm({
    "src/keylock.ts"() {
      init_log();
      init_notify();
      init_storage();
      KEY_LOCK_IDLE_MS = 7 * 24 * 60 * 60 * 1e3;
      SEEN_SAVE_MS = 6e4;
    }
  });

  // src/ask.ts
  function askOpen() {
    return pending2 !== null;
  }
  function el(tag, text2, style) {
    const e = document.createElement(tag);
    if (text2 !== void 0) e.textContent = text2;
    if (style) Object.assign(e.style, style);
    return e;
  }
  function secondsLeft(now) {
    return pending2 ? Math.max(0, Math.ceil((pending2.deadline - now) / 1e3)) : 0;
  }
  function finish(answer) {
    const p = pending2;
    if (!p) return;
    pending2 = null;
    try {
      clearInterval(p.poll);
      p.el.remove();
    } catch (err) {
      warn("could not close the question box:", err);
    }
    p.resolve(answer);
  }
  function tickAsk(now = Date.now()) {
    if (!pending2) return;
    if (now >= pending2.deadline) {
      finish("timeout");
      return;
    }
    pending2.countdown.textContent = `No answer in ${secondsLeft(now)} s declines.`;
  }
  function askPlayer(opts) {
    if (pending2 || typeof document === "undefined" || !document.body) return null;
    const timeoutMs = opts.timeoutMs ?? ASK_TIMEOUT_MS;
    const box = el("div", void 0, {
      position: "fixed",
      top: "28%",
      left: "50%",
      transform: "translateX(-50%)",
      zIndex: "10001",
      maxWidth: "460px",
      minWidth: "300px",
      padding: "14px 16px",
      background: "rgba(30, 20, 40, 0.97)",
      color: "#fff",
      border: "2px solid #c08cff",
      borderRadius: "10px",
      fontFamily: "Arial, sans-serif",
      fontSize: "15px",
      boxShadow: "0 6px 24px rgba(0,0,0,0.5)"
    });
    box.id = ASK_ID;
    box.appendChild(el("div", opts.title, { fontWeight: "bold", fontSize: "17px", marginBottom: "8px" }));
    for (const line of opts.lines) box.appendChild(el("div", line, { marginBottom: "6px", lineHeight: "1.3" }));
    const countdown = el("div", "", { color: "#bbb", fontSize: "13px", margin: "6px 0 10px" });
    box.appendChild(countdown);
    const row = el("div", void 0, { display: "flex", gap: "10px", justifyContent: "flex-end" });
    const button = (label, answer, bg) => {
      const b = el("button", label, { padding: "6px 16px", fontSize: "15px", cursor: "pointer", background: bg, color: "#fff", border: "none", borderRadius: "6px" });
      b.type = "button";
      b.addEventListener("click", () => finish(answer));
      return b;
    };
    row.appendChild(button(opts.decline ?? "Decline", "decline", "#555"));
    row.appendChild(button(opts.accept ?? "Accept", "accept", "#7a3fc4"));
    box.appendChild(row);
    document.body.appendChild(box);
    return new Promise((resolve) => {
      pending2 = { resolve, el: box, countdown, deadline: Date.now() + timeoutMs, poll: setInterval(() => tickAsk(), 1e3) };
      tickAsk();
    });
  }
  var ASK_ID, ASK_TIMEOUT_MS, pending2;
  var init_ask = __esm({
    "src/ask.ts"() {
      init_log();
      ASK_ID = "echs-ask";
      ASK_TIMEOUT_MS = 3e4;
      pending2 = null;
    }
  });

  // src/access.ts
  function accessLockRefusal() {
    if (extremeLocked()) return extremeRefusal();
    if (keyLocked()) return keyLockRefusal();
    if (getFeatures().lockedWhileHypnotized && isSessionLive()) return "Your settings are locked while a session is on you, and so is who you have blocked.";
    return null;
  }
  function changeAccess(id, name, level2) {
    if (!Number.isInteger(id) || id <= 0) return "That isn't a member number.";
    if (id === Player?.MemberNumber) return "That's you.";
    const refusal = accessLockRefusal();
    if (refusal) return refusal;
    const before = accessLevelOf(id);
    if (before === level2) return `${name} is already ${ACCESS_LABELS[level2]}.`;
    if (!setAccessLevel(id, name, level2)) return `Your list is full (${MAX_ACCESS} people). Set someone back to Normal first.`;
    log(`access: ${id} ${before} -> ${level2}`);
    if (level2 !== "blocked") return `${name} is now ${ACCESS_LABELS[level2]}: ${ACCESS_WORDS[level2]}.`;
    const ended = endSessionWith(id);
    const forgot = forgetEverythingFrom(id);
    if (carrierId() === id) releaseCarried("blocked");
    offerKeysBack(id, name);
    const bits = [ended ? "your trance with them ended" : "", forgot ? `${forgot === 1 ? "1 trigger" : `${forgot} triggers`} they planted ${forgot === 1 ? "is" : "are"} forgotten` : ""].filter(Boolean);
    return `${name} is now Blocked: they ${ACCESS_WORDS.blocked}.${bits.length ? ` ${bits.join(", and ").replace(/^./, (c) => c.toUpperCase())}.` : ""}`;
  }
  function offerKeysBack(id, name) {
    if (!keyModeFor(id)) return "none";
    const named = listKeyholders().some((k) => k.id === id);
    const asOwner = !named && !!getOwnerKeyMode();
    if (keysLocked()) {
      tellPlayer(`${name} still holds your keys: ${keysLockRefusal()}`);
      return "locked";
    }
    if (keyLockHolder()?.id === id) {
      tellPlayer(`${name} still holds your keys: they locked your settings, so they keep their keys until a full keyholder unlocks them.`);
      return "locked";
    }
    const asked = askPlayer({
      title: `Take ${name}'s keys back too?`,
      lines: [
        `${name} is blocked from hypnotizing you, but still holds your keys${asOwner ? " as your BC owner" : ""}, so they can still change your ECHS settings.`,
        asOwner ? "Taking them back means your BC owner no longer holds your keys." : "You can give them keys again later."
      ],
      accept: "Take their keys back",
      decline: "Keep their keys"
    });
    if (!asked) {
      tellPlayer(`${name} still holds your keys. /echs keyholder remove ${id} takes them back.`);
      return "busy";
    }
    asked.then((answer) => {
      if (answer !== "accept") {
        tellPlayer(`${name} keeps your keys.`);
        return;
      }
      if (keysLocked() || keyLockHolder()?.id === id) {
        tellPlayer(`${name} still holds your keys: a lock came on while you were deciding.`);
        return;
      }
      if (named) removeKeyholder(id);
      else setOwnerKeyMode(null);
      announceKeysTo(id);
      log(`access: took ${id}'s keys back after blocking`);
      tellPlayer(`${name} no longer holds your keys.`);
    });
    return "asked";
  }
  function accessList() {
    return listAccess().sort((a, b) => a.level === b.level ? a.name.localeCompare(b.name) : a.level === "blocked" ? -1 : 1);
  }
  function describeAccess() {
    const list = accessList();
    if (!list.length) return ["Everyone is Normal: your usual settings decide. /echs access <name or number> blocked|normal|toy sets someone."];
    const of = (level2) => list.filter((e) => e.level === level2).map((e) => `${e.name} (#${e.id})`);
    const lines = [];
    const blocked = of("blocked");
    const toy = of("toy");
    if (blocked.length) lines.push(`Blocked: ${blocked.join(", ")}.`);
    if (toy.length) lines.push(`Toy: ${toy.join(", ")}.`);
    lines.push("Everyone else is Normal. /echs access <name or number> normal sets someone back.");
    return lines;
  }
  var ACCESS_LABELS, ACCESS_WORDS;
  var init_access = __esm({
    "src/access.ts"() {
      init_log();
      init_storage();
      init_extreme();
      init_keylock();
      init_session();
      init_voice();
      init_carry();
      init_keyholder();
      init_ask();
      init_notify();
      ACCESS_LABELS = { blocked: "Blocked", normal: "Normal", toy: "Toy" };
      ACCESS_WORDS = {
        blocked: "can never hypnotize you, command you, plant in you or set off anything planted in you",
        normal: "your usual settings decide",
        toy: "toy mode for them, even when your toy mode is off or doesn't include them"
      };
    }
  });

  // src/panel.ts
  function tabTop(index) {
    return PANEL_TOP + index * (TAB_HEIGHT + TAB_GAP);
  }
  function tabHitIndex(count) {
    for (let i = 0; i < count; i++) {
      if (MouseIn(TAB_LEFT, tabTop(i), TAB_WIDTH, TAB_HEIGHT)) return i;
    }
    return null;
  }
  function drawLeftText(text2, x, y, color = "Black") {
    MainCanvas.save();
    MainCanvas.textAlign = "left";
    DrawText(text2, x, y, color, "Gray");
    MainCanvas.restore();
  }
  function drawLeftTextFit(text2, x, y, maxWidth, color = "Black", startSize = 36) {
    MainCanvas.save();
    MainCanvas.textAlign = "left";
    let size = startSize;
    const font2 = (n) => typeof CommonGetFont === "function" ? CommonGetFont(n) : `${n}px arial`;
    MainCanvas.font = font2(size);
    while (size > 22 && MainCanvas.measureText(text2).width > maxWidth) {
      size -= 2;
      MainCanvas.font = font2(size);
    }
    let out = text2;
    if (MainCanvas.measureText(out).width > maxWidth) {
      while (out.length > 1 && MainCanvas.measureText(`${out}\u2026`).width > maxWidth) out = out.slice(0, -1);
      out = `${out}\u2026`;
    }
    MainCanvas.textBaseline = "middle";
    MainCanvas.fillStyle = color;
    MainCanvas.fillText(out, x, y);
    MainCanvas.restore();
  }
  function drawLeftTextWrap(text2, x, yCentre, maxWidth, maxHeight, color = "Black", maxSize = 32, minSize = 18) {
    MainCanvas.save();
    const font2 = (n) => typeof CommonGetFont === "function" ? CommonGetFont(n) : `${n}px arial`;
    const pitch = (n) => Math.round(n * 1.2);
    let size = maxSize;
    let lines = [];
    for (; ; size -= 2) {
      MainCanvas.font = font2(size);
      lines = wrapToWidth(text2, maxWidth);
      if (lines.length * pitch(size) <= maxHeight || size - 2 < minSize) break;
    }
    const room = Math.max(1, Math.floor(maxHeight / pitch(size)));
    if (lines.length > room) {
      lines = lines.slice(0, room);
      let last = lines[room - 1];
      while (last.length > 1 && MainCanvas.measureText(`${last}\u2026`).width > maxWidth) last = last.slice(0, -1);
      lines[room - 1] = `${last}\u2026`;
    }
    MainCanvas.textAlign = "left";
    MainCanvas.textBaseline = "middle";
    MainCanvas.fillStyle = color;
    const first = yCentre - (lines.length - 1) * pitch(size) / 2;
    lines.forEach((line, i) => MainCanvas.fillText(line, x, first + i * pitch(size)));
    MainCanvas.restore();
    return { size, lines };
  }
  function wrapToWidth(text2, maxWidth) {
    const out = [];
    let line = "";
    for (const w of text2.split(/\s+/).filter(Boolean)) {
      const trial = line ? `${line} ${w}` : w;
      if (!line || MainCanvas.measureText(trial).width <= maxWidth) line = trial;
      else {
        out.push(line);
        line = w;
      }
    }
    if (line) out.push(line);
    return out.length ? out : [""];
  }
  function drawSmallText(text2, x, y, size, color = "Black") {
    MainCanvas.save();
    MainCanvas.textAlign = "left";
    MainCanvas.textBaseline = "middle";
    MainCanvas.font = typeof CommonGetFont === "function" ? CommonGetFont(size) : `${size}px arial`;
    MainCanvas.fillStyle = color;
    MainCanvas.fillText(text2, x, y);
    MainCanvas.restore();
  }
  function drawTabsAndPanel(names, activeIndex) {
    const activeTop = tabTop(activeIndex);
    const activeBottom = activeTop + TAB_HEIGHT;
    const panelRight = PANEL_LEFT + PANEL_WIDTH;
    const panelBottom = PANEL_TOP + PANEL_HEIGHT;
    DrawRect(PANEL_LEFT, PANEL_TOP, PANEL_WIDTH, PANEL_HEIGHT, "White");
    names.forEach((name, i) => {
      if (i !== activeIndex) DrawButton(TAB_LEFT, tabTop(i), TAB_WIDTH + BORDER, TAB_HEIGHT, name, "#d8d8d8");
    });
    DrawRect(TAB_LEFT, activeTop, TAB_WIDTH + BORDER, TAB_HEIGHT, "White");
    DrawRect(TAB_LEFT, activeTop, BORDER, TAB_HEIGHT, "Black");
    DrawRect(TAB_LEFT, activeTop, TAB_WIDTH, BORDER, "Black");
    DrawRect(TAB_LEFT, activeBottom - BORDER, TAB_WIDTH, BORDER, "Black");
    DrawTextFit(names[activeIndex], TAB_LEFT + TAB_WIDTH / 2, activeTop + TAB_HEIGHT / 2 + 1, TAB_WIDTH - 32, "black");
    DrawRect(PANEL_LEFT, PANEL_TOP, BORDER, Math.max(0, activeTop - PANEL_TOP), "Black");
    DrawRect(PANEL_LEFT, activeBottom, BORDER, Math.max(0, panelBottom - activeBottom), "Black");
    DrawRect(PANEL_LEFT, PANEL_TOP, PANEL_WIDTH, BORDER, "Black");
    DrawRect(panelRight - BORDER, PANEL_TOP, BORDER, PANEL_HEIGHT, "Black");
    DrawRect(PANEL_LEFT, panelBottom - BORDER, PANEL_WIDTH, BORDER, "Black");
  }
  function styleOf(style) {
    if (style === "head") return { size: HEAD_SIZE, color: "Black" };
    if (style === "dim") return { size: BODY_SIZE, color: "#777" };
    return { size: BODY_SIZE, color: "#222" };
  }
  function helpFont(size) {
    return typeof CommonGetFont === "function" ? CommonGetFont(size) : `${size}px arial`;
  }
  function lineBand(size) {
    return Math.round(size * 1.34);
  }
  function wrapText(text2, size) {
    MainCanvas.save();
    MainCanvas.font = helpFont(size);
    const words = text2.split(/\s+/).filter(Boolean);
    const out = [];
    let line = "";
    for (const w of words) {
      const trial = line ? `${line} ${w}` : w;
      if (!line || MainCanvas.measureText(trial).width <= HELP_WIDTH) line = trial;
      else {
        out.push(line);
        line = w;
      }
    }
    if (line) out.push(line);
    MainCanvas.restore();
    return out.length ? out : [""];
  }
  function joinHelpParagraphs(lines) {
    const out = [];
    const style = (l) => l.style ?? "body";
    for (const line of lines) {
      const prev = out[out.length - 1];
      const text2 = (line.text ?? "").trim();
      const continues = !!prev && !prev.keep && !line.keep && (style(prev) === "body" || style(prev) === "dim") && style(prev) === style(line) && !!(prev.text ?? "").trim() && !!text2 && !/^(\d+\.|[•*-]\s|["“/])/.test(text2) && (!/[.!?:;)"”]$/.test(prev.text.trimEnd()) || /^[a-z(]/.test(text2));
      if (continues) out[out.length - 1] = { ...prev, text: `${prev.text.trimEnd()} ${text2}` };
      else out.push({ ...line });
    }
    return out;
  }
  function paginateHelp(lines) {
    const pages = [[]];
    let y = HELP_TOP;
    const newPage = () => {
      pages.push([]);
      y = HELP_TOP;
    };
    const paragraphs = joinHelpParagraphs(lines);
    const room = HELP_BOTTOM - HELP_TOP;
    const heightOf = (line) => {
      if (!line || line.style === "gap") return 0;
      const { size } = styleOf(line.style);
      return wrapText(line.text, size).length * lineBand(size);
    };
    paragraphs.forEach((line, index) => {
      const cur = () => pages[pages.length - 1];
      if (line.style === "gap") {
        if (cur().length) y += GAP_SIZE;
        return;
      }
      const { size, color } = styleOf(line.style);
      const lead = line.style === "head" && cur().length ? HEAD_LEAD : 0;
      const segments = wrapText(line.text, size);
      const own = segments.length * lineBand(size);
      const after = line.style === "head" ? heightOf(paragraphs[index + 1]) : 0;
      const next = after + HEAD_LEAD <= room - own ? after : Math.min(after, lineBand(BODY_SIZE) * 2);
      if (cur().length && y + lead + own + next > HELP_BOTTOM && own + next <= room) newPage();
      segments.forEach((seg, i) => {
        const band = lineBand(size);
        const gapBefore = i === 0 && cur().length ? lead : 0;
        if (y + gapBefore + band > HELP_BOTTOM && cur().length) newPage();
        const top = y + (cur().length ? gapBefore : 0);
        cur().push({ text: seg, size, color, y: top + band / 2 });
        y = top + band;
      });
    });
    return pages;
  }
  function drawHelpLines(lines, page3) {
    const pages = paginateHelp(lines);
    const p = Math.min(Math.max(0, page3), pages.length - 1);
    for (const row of pages[p]) {
      if (row.text) drawSmallText(row.text, HELP_LEFT, row.y, row.size, row.color);
    }
    return pages.length;
  }
  function scrollMax(a) {
    return Math.max(0, a.content - a.height);
  }
  function scrollNeeded(a) {
    return scrollMax(a) > 0;
  }
  function clampScroll(a) {
    a.offset = Math.min(scrollMax(a), Math.max(0, Math.round(a.offset)));
  }
  function scrollBy(a, delta) {
    const before = a.offset;
    a.offset += delta;
    clampScroll(a);
    return a.offset !== before;
  }
  function scrollY(a, y) {
    return a.top + y - a.offset;
  }
  function scrollContentWidth(a) {
    return a.width - SCROLLBAR_WIDTH - 20;
  }
  function mouseInScroll(a) {
    return MouseIn(a.left, a.top, a.width, a.height);
  }
  function scrollShows(a, top, height) {
    return top + height > a.top && top < a.top + a.height;
  }
  function barLeft(a) {
    return a.left + a.width - SCROLLBAR_WIDTH;
  }
  function thumb(a) {
    const trackTop = a.top + SCROLLBAR_WIDTH;
    const track = a.height - 2 * SCROLLBAR_WIDTH;
    const height = Math.max(THUMB_MIN, Math.round(track * a.height / a.content));
    const max = scrollMax(a);
    return { top: trackTop + (max ? Math.round((track - height) * a.offset / max) : 0), height };
  }
  function drawScrollArea(a, drawContent) {
    clampScroll(a);
    MainCanvas.save();
    MainCanvas.beginPath();
    MainCanvas.rect(a.left, a.top, a.width - SCROLLBAR_WIDTH, a.height);
    MainCanvas.clip();
    drawContent();
    MainCanvas.restore();
    if (!scrollNeeded(a)) return;
    const x = barLeft(a);
    const atTop = a.offset === 0;
    const atEnd = a.offset >= scrollMax(a);
    DrawRect(x, a.top + SCROLLBAR_WIDTH, SCROLLBAR_WIDTH, a.height - 2 * SCROLLBAR_WIDTH, "#eee");
    const t = thumb(a);
    DrawRect(x + 6, t.top, SCROLLBAR_WIDTH - 12, t.height, "#999");
    DrawButton(x, a.top, SCROLLBAR_WIDTH, SCROLLBAR_WIDTH, "\u25B2", atTop ? "#eee" : "White", "", "", atTop);
    DrawButton(x, a.top + a.height - SCROLLBAR_WIDTH, SCROLLBAR_WIDTH, SCROLLBAR_WIDTH, "\u25BC", atEnd ? "#eee" : "White", "", "", atEnd);
  }
  function clickScrollBar(a) {
    if (!scrollNeeded(a) || !MouseIn(barLeft(a), a.top, SCROLLBAR_WIDTH, a.height)) return false;
    const page3 = Math.max(a.step, a.height - a.step);
    if (MouseY < a.top + SCROLLBAR_WIDTH) scrollBy(a, -a.step);
    else if (MouseY >= a.top + a.height - SCROLLBAR_WIDTH) scrollBy(a, a.step);
    else {
      const t = thumb(a);
      if (MouseY < t.top) scrollBy(a, -page3);
      else if (MouseY >= t.top + t.height) scrollBy(a, page3);
    }
    return true;
  }
  function tipButton(left, top, width, height, label, color, image, tip, disabled = false) {
    DrawButton(left, top, width, height, label, color, image, "", disabled);
    if (tip && MouseIn(left, top, width, height)) pendingTip = { left, top, width, height, text: tip };
  }
  function tipArea(left, top, width, height, tip) {
    if (tip && MouseIn(left, top, width, height)) pendingTip = { left, top, width, height, text: tip };
  }
  function flushTip() {
    const t = pendingTip;
    pendingTip = null;
    if (!t) return null;
    MainCanvas.save();
    MainCanvas.font = typeof CommonGetFont === "function" ? CommonGetFont(TIP_FONT) : `${TIP_FONT}px arial`;
    const lines = wrapToWidth(t.text, TIP_WIDTH - 2 * TIP_PAD);
    const pitch = Math.round(TIP_FONT * 1.2);
    const height = lines.length * pitch + 2 * TIP_PAD;
    let left = MouseX > 1e3 ? t.left - TIP_WIDTH - 25 : t.left + t.width + 25;
    left = Math.max(0, Math.min(left, MainCanvasWidth - TIP_WIDTH));
    const top = Math.max(0, Math.min(t.top + (t.height - height) / 2, MainCanvasHeight - height));
    MainCanvas.fillStyle = "#FFFF88";
    MainCanvas.fillRect(left, top, TIP_WIDTH, height);
    MainCanvas.lineWidth = 2;
    MainCanvas.strokeStyle = "black";
    MainCanvas.strokeRect(left, top, TIP_WIDTH, height);
    MainCanvas.textAlign = "left";
    MainCanvas.textBaseline = "middle";
    MainCanvas.fillStyle = "black";
    lines.forEach((line, i) => MainCanvas.fillText(line, left + TIP_PAD, top + TIP_PAD + pitch / 2 + i * pitch));
    MainCanvas.restore();
    return { left, top, width: TIP_WIDTH, height };
  }
  function clearTipOverlap(tip, ids2) {
    const canvasEl = typeof MainCanvas !== "undefined" ? MainCanvas?.canvas : void 0;
    if (typeof canvasEl?.getBoundingClientRect !== "function") return;
    let scaleX = 0, scaleY = 0, originX = 0, originY = 0;
    if (tip) {
      const c = canvasEl.getBoundingClientRect();
      scaleX = c.width / MainCanvasWidth;
      scaleY = c.height / MainCanvasHeight;
      originX = c.left;
      originY = c.top;
    }
    for (const id of ids2) {
      const el3 = typeof document !== "undefined" ? document.getElementById(id) : null;
      if (!el3 || typeof el3.getBoundingClientRect !== "function" || !el3.style) continue;
      let covered = false;
      if (tip) {
        const r = el3.getBoundingClientRect();
        const l = originX + tip.left * scaleX, t = originY + tip.top * scaleY;
        covered = r.left < l + tip.width * scaleX && r.right > l && r.top < t + tip.height * scaleY && r.bottom > t;
      }
      el3.style.visibility = covered ? "hidden" : "";
    }
  }
  var TITLE_Y, TAB_LEFT, TAB_WIDTH, TAB_HEIGHT, TAB_GAP, PANEL_LEFT, PANEL_TOP, PANEL_WIDTH, PANEL_HEIGHT, BORDER, MAX_TABS, BLURB_Y, CONTENT_LEFT, BACK_LEFT, BACK_TOP, BACK_SIZE, HELP_LEFT, HELP_WIDTH, HELP_TOP, HELP_BOTTOM, BODY_SIZE, HEAD_SIZE, HEAD_LEAD, GAP_SIZE, SCROLLBAR_WIDTH, THUMB_MIN, TIP_WIDTH, TIP_FONT, TIP_PAD, pendingTip;
  var init_panel = __esm({
    "src/panel.ts"() {
      TITLE_Y = 110;
      TAB_LEFT = 200;
      TAB_WIDTH = 280;
      TAB_HEIGHT = 72;
      TAB_GAP = 8;
      PANEL_LEFT = TAB_LEFT + TAB_WIDTH;
      PANEL_TOP = 190;
      PANEL_WIDTH = 1800 - PANEL_LEFT;
      PANEL_HEIGHT = 902 - PANEL_TOP;
      BORDER = 3;
      MAX_TABS = Math.floor((PANEL_HEIGHT + TAB_GAP) / (TAB_HEIGHT + TAB_GAP));
      BLURB_Y = 235;
      CONTENT_LEFT = PANEL_LEFT + 60;
      BACK_LEFT = 1815;
      BACK_TOP = 75;
      BACK_SIZE = 90;
      HELP_LEFT = CONTENT_LEFT;
      HELP_WIDTH = PANEL_LEFT + PANEL_WIDTH - CONTENT_LEFT - 40;
      HELP_TOP = 282;
      HELP_BOTTOM = PANEL_TOP + PANEL_HEIGHT - 96;
      BODY_SIZE = 24;
      HEAD_SIZE = 26;
      HEAD_LEAD = 18;
      GAP_SIZE = 14;
      SCROLLBAR_WIDTH = 44;
      THUMB_MIN = 40;
      TIP_WIDTH = 450;
      TIP_FONT = 26;
      TIP_PAD = 12;
      pendingTip = null;
    }
  });

  // src/help.ts
  function isHelpOpen() {
    return open;
  }
  function openHelp() {
    open = true;
    activeTab = 0;
    page = 0;
  }
  function closeHelp() {
    open = false;
  }
  function startedLines() {
    return [
      head("The short version"),
      body("Almost nothing here is a command. You SPEAK to someone, and their"),
      body("own client decides whether anything lands. Nobody is ever made to"),
      body("do anything \u2014 their settings answer for them."),
      gap(),
      head("The ECHS popup"),
      body("In a chat room, the round spiral button on the left opens a window"),
      body("that TYPES for you: who you can hypnotize, what to say to someone"),
      body("under you, your own answers, triggers, and every command. Nothing"),
      body("is sent until you press Enter. Drag it anywhere; switch it off on the General tab (ECHS popup in rooms)."),
      gap(),
      head("As the subject"),
      body("1. Tick the permissions you want to allow. Everything is off until"),
      body("   you say so \u2014 a fresh install does nothing on purpose."),
      body("2. Someone attempts hypnosis; you privately choose Agree, Ignore or"),
      body("   Fight. They are never told which."),
      body("3. If it lands, they can suggest things simply by talking to you."),
      body("4. /echs safeword ends everything, from any state, always."),
      gap(),
      head("As the hypnotist"),
      body("1. Open their profile, click the spiral icon, Attempt Hypnosis"),
      body("   (or type /echs induce <name>)."),
      dim("   The icon shows on everyone \u2014 it cannot know who has the add-on"),
      dim("   until it asks. The panel says within 3 seconds whether they do."),
      body("2. Wait out the induction window \u2014 that time is for roleplay, and"),
      body("   roleplaying it well improves the roll."),
      body("3. Then just talk. Use their NAME, or whisper to them, or nothing lands."),
      dim("   Each suggestion takes hold 2 to 5 seconds after you say it."),
      gap(),
      head("Why nothing happened"),
      body("Every suggestion is gated, and the checks run in this order:"),
      body("  1. their permission for that feature is on"),
      body("  2. a live trance with YOU specifically"),
      body("  3. their name is in the line, or you whispered it to them"),
      body("  4. they are deep enough \u2014 the deeper the effect, the deeper the"),
      body("     trance it needs (see Depth & Trust)"),
      dim("/echs match <phrase> reports whether the words matched; a refused"),
      dim("suggestion tells the hypnotist which gate stopped it."),
      gap(),
      head("Who sees what"),
      body("[Text in square brackets] reached only you \u2014 nobody else saw it and"),
      body("nothing in the room reacted. Anything the room could really have"),
      body("seen is emoted instead, so everyone present reads it: reaching for"),
      body("yourself and stopping, going still, opening your mouth and failing."),
      dim("Perception effects are never emoted \u2014 nobody can watch you fail to"),
      dim("notice something. Trance Defaults > Others See Your Reactions turns"),
      dim("the emotes off entirely."),
      gap(),
      head("Getting out"),
      body("The Wake Up button \xB7 a spoken wake word \xB7 /echs wake while the trance is still shallow \xB7 the timeout (30 minutes, 60 under an Extreme lock), which asks whether to stay under (/echs stay) \xB7 and /echs safeword, which no setting and no suggestion can ever take away.")
    ];
  }
  function vocabularyLines() {
    const lines = [
      body("Generated from the pattern library, so it can never fall behind the"),
      body("code. Say these WITH the subject's name, or whisper them. Releases dim."),
      dim("Each gate shows the permission it needs and, where it matters, the"),
      dim("least depth \u2014 so a line can match perfectly and still wait for a"),
      dim("deeper trance. Contractions and punctuation are ignored."),
      gap()
    ];
    for (const sug of suggestionHelp()) {
      const gateBits = [];
      if (!sug.release) gateBits.push(sug.permission);
      if (sug.depthTier) gateBits.push(`${sug.depthTier}+`);
      if (sug.instant) gateBits.push("instant");
      const gate = gateBits.length ? `   (${gateBits.join(", ")})` : "";
      lines.push({
        text: `${sug.display.map((e) => `"${e}"`).join("  \xB7  ")}${gate}`,
        style: sug.release ? "dim" : "body",
        keep: true
      });
    }
    lines.push(gap());
    lines.push(head("Not in the table"));
    lines.push(body(`"wake up" \xB7 "you are awake" \xB7 "come back to me" \u2014 ending a trance,`));
    lines.push(dim("   always allowed, gated by no permission."));
    lines.push(body(`"walk with me" \xB7 "be still" \u2014 walking trance: still under, but on`));
    lines.push(dim(`   your feet with the veil thinned; "be still" puts the stillness back.`));
    lines.push(body(`"you cannot touch your breasts" \xB7 "...touch yourself"`));
    lines.push(dim("   (Self-Touch Control) \u2014 around 40 body words are understood."));
    lines.push(dim(`"you can touch your breasts" \xB7 "...touch yourself" \u2014 releases it.`));
    lines.push(body(`"touch your breasts" \xB7 "pinch your nipples" \xB7 "lick your thighs"`));
    lines.push(dim("   (Made to Act) \u2014 one grammar: <verb> your <part>. touch \xB7 caress \xB7 rub \xB7"));
    lines.push(dim("   pinch \xB7 spank \xB7 slap \xB7 scratch \xB7 tickle \xB7 pull \xB7 lick \xB7 kiss \xB7 bite \xB7"));
    lines.push(dim('   massage \xB7 pet. Bare "touch yourself" wanders; name a part to steer it.'));
    lines.push(dim(`   Add "three times" to repeat a touch, up to five.`));
    lines.push(body(`"take a sip" \xB7 "drink up"   (Made to Act) \u2014 she sips the drink in her hand.`));
    lines.push(body(`"wiggle your hips" \xB7 "shake your breasts" \xB7 "nod" \xB7 "struggle"   (Made to Act)`));
    lines.push(dim(`   wiggle, shake, sway, jiggle, bounce + your <part>. "struggle" only while tied.`));
    lines.push(dim(`   Gagged: "moan" \xB7 "whimper" \xB7 "groan" \xB7 "giggle" \xB7 "growl" \xB7 "mumble".`));
    lines.push(body(`"kiss Rei" \xB7 "kiss Rei's nipples" \xB7 "kiss me" \xB7 "pinch my nipples"`));
    lines.push(dim("   (Made to Act, + Made to Touch Others for anyone but you) \u2014 the same verbs"));
    lines.push(dim("   aimed at someone. Exact name or nickname. Kiss, spank, pet need no part."));
    lines.push(dim(`   Also "hug Rei" \xB7 "nuzzle me" \xB7 "kick Rei" \xB7 "grab Rei by the collar" \xB7`));
    lines.push(dim(`   "cover my mouth" \xB7 "hand gag Rei" \xB7 "peck my hand".`));
    lines.push(dim(`   "fuck me" \xB7 "fuck Rei's ass" \xB7 "fuck me hard" (fast) \u2014 her strap-on, a dildo`));
    lines.push(dim(`   in hand or a dildo gag; pick with "with your dildo" / "strap-on" / "gag".`));
    lines.push(dim(`   On yours: "suck my strap-on" / "suck my cock".`));
    lines.push(body(`"you feel a hand on your thigh" \xB7 "you feel lips on your neck"`));
    lines.push(dim("   (Arousal & Orgasm) \u2014 a touch only she feels, with a real touch's arousal."));
    lines.push(dim(`   Also "hands all over you", "a hand squeeze your breasts". The room sees`));
    lines.push(dim("   a reaction now and then, never where. Numbness stops it too."));
    lines.push(body(`"you see yourself naked" \xB7 "your wrists are bound in rope"`));
    lines.push(dim("   (Illusions) \u2014 only her own screen changes. Also topless, without your bra,"));
    lines.push(dim("   in your underwear; tied up, cuffed, chained, taped, gagged, blindfolded."));
    lines.push(dim(`   Only a picture until "the ropes feel real": then the items' own restrictions`));
    lines.push(dim(`   hold (body, gag, sight, by her permissions). "the ropes are gone" ends it.`));
    return lines;
  }
  function depthLadder() {
    const lines = [head("The five depths")];
    for (const t of DEPTH_TIERS) lines.push(item(`${t.label} (${t.min}+) \u2014 ${t.blurb}`));
    lines.push(gap());
    lines.push(head("What each depth reaches"));
    let anyEarned = false;
    for (const t of DEPTH_TIERS) {
      const here = DEPTH_GATES.filter((g) => tierOf(g.depth) === t.key);
      if (!here.length) continue;
      const names = here.map((g) => {
        if (g.earnedOnly) anyEarned = true;
        return g.earnedOnly ? `${g.label}*` : g.label;
      }).join(" \xB7 ");
      lines.push(item(`${t.label}: ${names}`));
    }
    if (anyEarned) {
      lines.push(dim("* earned depth only \u2014 arousal cannot reach these by default (below)."));
    }
    lines.push(dim("These are the defaults. Deeper is a consent setting, not a difficulty:"));
    lines.push(dim("the Depth tab sets any of them to a number from 0 to 99 for yourself."));
    return lines;
  }
  function depthTrustLines() {
    return [
      head("Two questions, kept separate"),
      body("A permission asks may they EVER do this to me. Depth asks how far"),
      body("UNDER I have to be before it can. Both must be satisfied, always."),
      gap(),
      ...depthLadder(),
      gap(),
      head("Trust sets how deep they can take you"),
      body("Trust is per-person and lives on YOUR client, counted from your"),
      body("interactions. A message in ordinary talk builds a little \u2014 at most"),
      body("one every 5 minutes, double when they use your name \u2014 and a"),
      body("successful induction is worth five of those."),
      dim("Minutes to be reachable, an evening to be usable, a long time to be"),
      dim("deeply trusted. The value is derived from the count, so retuning the"),
      dim("curve never corrupts what you built."),
      gap(),
      head("Arousal is a floor, not a multiplier"),
      body("Access is the higher of your trust and your arousal, and arousal is"),
      body("capped at 30. So being worked up lets a stranger reach shallow,"),
      body("session-only things \u2014 and nothing deeper, ever."),
      gap(),
      head("The earned-only three"),
      body("Illusions, planting triggers, and carrying a suggestion"),
      body("past waking need EARNED depth \u2014 trust, not arousal \u2014 because they"),
      body("outlive the session or lie to you about your own body."),
      dim("The Depth tab can open the illusion and triggers to arousal for you,"),
      dim("at the price of fading fast. Carry-forward stays earned only."),
      gap(),
      head("Relationships give a floor"),
      body("Friend 15 \xB7 Lover 30 \xB7 Owner 65, under whatever you have earned, so"),
      body("a relationship is never re-earned. A friend gets in the door; a"),
      body("lover also reaches arousal; an owner reaches everything."),
      dim("Read from BC's own friend list, lovership and ownership."),
      gap(),
      head("Trust fades without contact"),
      body("On the Stats tab: Never \xB7 Very slowly \xB7 Slowly \xB7 Typical \xB7 Fast \xB7 Very fast. Off unless you choose."),
      dim("A casual acquaintance fades far faster than a deep bond, and a"),
      dim("relationship floor is what decay can never take."),
      gap(),
      head("The roll, when they attempt"),
      body("Chance = access + a quarter of your arousal + your choice (Agree +25"),
      body("/ Fight -25) + experience + their roleplay during the induction"),
      body("(up to +15) + their honoured skill, clamped to 5-95."),
      body(`You get ${getMaxAttempts()} tries at a time, then a ten-minute wait. That count is`),
      body("your setting, on the Inductions tab."),
      dim("/echs chance <name> shows the real numbers for each choice."),
      gap(),
      head("How deep it lands"),
      body("The roll only says whether it lands. How deep comes from your trust"),
      body("in them, your relationship, their skill, your arousal and your"),
      body("answer (Agree +20, Fight -20), give or take a few points. Trust and a"),
      body("relationship hold you at least that deep, unless you fight. If it"),
      body("lands at nothing, it slips away, and counts as a miss."),
      gap(),
      head("Answering without the box"),
      body("On the Inductions tab you can answer every induction ahead of time:"),
      body("Agree, Ignore or Fight. They are never told which. After 10 minutes"),
      body("with no key, click or touch you count as away, and your away"),
      body("setting decides: turn them away (the default), Ignore, or keep it."),
      body("Toy mode, for who you choose (Owner and Lovers by default), puts"),
      body('you under to your "sink deeper" limit when the time to go under is up:'),
      body("no roll, no tries. Time to go under (60 seconds, or as low as 10) is"),
      body("how long every induction runs once you answer, toy mode's too."),
      dim("Toy mode reaches triggers too. The safeword always works."),
      dim("One person Blocked, or Toy even with toy mode off: popup Access tab."),
      gap(),
      head("Their skill, and whether you believe it"),
      body("Practised hypnotists are better at it. Their client tells yours how"),
      body("practised; YOUR Depth-tab setting decides how much to believe \u2014"),
      body("ignore it, believe it only from people you trust, cap it for everyone,"),
      body("or the default: full weight once you know someone, capped before that."),
      body("You feel it as a read on their manner at the prompt, never a number,"),
      body("and it can never reach the earned-only three."),
      gap(),
      head("Going deeper, mid-trance"),
      body('"Missy, sink deeper" (go / drop / fall / sleep / relax deeper,'),
      body('"deeper and deeper") takes you deeper, if it takes: a long way'),
      body("when you are shallow, only a little when you are already deep."),
      body("Your trust, their skill, arousal, how long you have been under and"),
      body("your answer all count; the deeper you are, the harder."),
      body("A minute apart, with a suggestion that landed in between."),
      gap(),
      head("Fighting it, once under"),
      body("/echs fight while under means you resist from then on (/echs agree"),
      body("or ignore to stop), and you push back at once. A deepening that"),
      body("misses may bring you up too, and past the surface, awake. At most one"),
      body("push a minute. The shallower you are, and the more practised, the"),
      body("better; their skill, your trust and your arousal hold you down."),
      dim("/echs chance <name> shows both odds while you are under with them."),
      gap(),
      dim('Your Inductions tab says how far: "Sink deeper" stops at Entranced unless'),
      dim("you open it. It never reaches the earned-only three."),
      gap(),
      head("Giving your trust"),
      body('Say "I trust you, Eri", or whisper "I trust you" to them. If Eri'),
      body("reaches for you within 5 minutes, you are not asked: it goes ahead"),
      body("as Agree, and your trust in them counts as at least 65 for that one"),
      body("induction and the trance it leads to. Then it is spent."),
      dim("It never reaches the earned-only three. /echs trust <name> does the"),
      dim("same; the safeword clears it.")
    ];
  }
  function lastingLines() {
    const minutes = getTriggerDuration();
    const scope = getTriggerScope();
    const scopeLabel3 = TRIGGER_SCOPES.find((sc) => sc.key === scope)?.label ?? scope;
    return [
      head("Two ways to outlast a session"),
      body("A TRIGGER sleeps until someone says its word. A CARRIED suggestion"),
      body("is simply still true when you wake."),
      dim("Both need a Deep trance, on earned depth \u2014 see Depth & Trust. Firing"),
      dim("your OWN trigger is off unless you tick it on the Triggers tab."),
      gap(),
      head("Planting a trigger \u2014 while they are under"),
      body(`"Missy, your trigger word is sleepy time"`),
      body(`"Missy, you cannot move"      (and any others)`),
      body(`"Missy, remember trigger"`),
      dim("The subject never sees the phrase. With Awareness > Trigger setup"),
      dim("on, they see none of the exchange at all."),
      gap(),
      head('Shaping it \u2014 before "remember trigger"'),
      body(`"Missy, this trigger works only once"`),
      body(`"Missy, it lasts 2 hours"     "Missy, anyone can use it"`),
      body(`"Missy, only I can use it"    "your owner / lovers / friends can use it"`),
      body(`"Missy, only when you hear it exactly"   \u2190 whole words only`),
      dim("Their own settings still cap how long it lasts and who may fire it."),
      dim("Lines marked instant (cum, undress, arousal, made to act, say) are over"),
      dim("when they land: no timer. A trigger of only those is done once it fires."),
      body(`"Missy, you will drop into trance"   \u2190 an instant drop`),
      dim("Drops need Drop triggers on (Triggers tab); each works once unless they allow more."),
      body(`"Missy, you will say 'I obey' three times"   \u2190 words, aloud`),
      dim("Words need Made to Speak on; a gag still garbles them."),
      gap(),
      head("Compulsions \u2014 waiting for something, not a word"),
      body(`"Missy, five minutes after you wake, you will kneel"`),
      body(`"Missy, after you wake up, ..."   "Missy, when you open your eyes, ..."`),
      body(`"Missy, when Rei comes in, ..."   "Missy, when I speak, ..."`),
      body(`"Missy, when anyone kisses you, ..."   "when Rei spanks you, ..."`),
      dim("Or touches, hugs, pets, slaps, tickles, pinches, gropes, licks, bites,"),
      dim("kicks you, pulls your hair, fucks you, sucks you, sucks your strap-on or cock,"),
      dim("or does anything to you (any activity)."),
      body(`"Missy, whenever anyone gags you, ..."   "when Rei ties your arms, ..."`),
      dim("Or blindfolds, collars, ties your legs, ties you up (any restraint), locks"),
      dim("you in chastity, plugs you, puts a vibrator in you, or locks something on you:"),
      dim(`items put on through the game's item menu. Add "this trigger holds while you`),
      dim(`wear it" and it holds until the item comes off; arousal repeats (2, 2, 2,`),
      dim("5, then every 10 minutes) and orgasm too (5, 10, then every 20)."),
      dim(`Anyone includes them binding themselves. Add "you cannot take it off" and they`),
      dim("can't remove, struggle out of or swap it while it holds; others still can."),
      body(`"Missy, whenever anyone undresses you, ..."   "whenever you take your bra off"`),
      dim("Or takes your top, skirt, panties, shoes or socks off; or dresses you, puts"),
      dim("a top, skirt, bra, panties, shoes or socks on you. Anyone includes them, unless"),
      dim(`a name is said. "this trigger holds while you are undressed" holds until it`),
      dim('goes back on; for one put on, "while you wear it" holds until it comes off.'),
      body(`"Missy, whenever you kneel, ..."   "whenever you raise your arms, ..."`),
      dim("Or stand up, get on all fours, are hogtied, spread or close your legs, put"),
      dim("your arms behind your back, hold them out, lower them, or just move. Whoever"),
      dim(`moves them counts, them too; ECHS's own posing never does. Add "this trigger`),
      dim('holds while you stay like that" and it holds until they move out of it.'),
      dim('Then "remember trigger". Once, unless you say it works every time'),
      dim('(on its own line or the same one), or start with "whenever" / "every time";'),
      dim("never while they are under. Waking from anyone's trance sets off the"),
      dim("after-waking ones; their safeword clears them."),
      gap(),
      head("Reactions: a word that switches something on"),
      body(`"Missy, your trigger word is sensitive"`),
      body(`"Missy, whenever anyone gropes you, come for me"   "...remember trigger"`),
      dim('Said while planting a word, a "whenever" line becomes part of it: once'),
      dim("the word is said, every grope sets it off, in or out of trance, until"),
      dim("the word lets go (their trigger duration, a release, or the safeword)."),
      gap(),
      head("Firing, releasing and removing one"),
      body(`Say the phrase \u2014 it works with no session, which is the point.`),
      body(`"Missy, you are released from sleepy time" releases that one by name.`),
      dim("General release wording does nothing outside a trance."),
      body(`"Missy, forget the trigger sleepy time": she forgets it for good.`),
      body(`"Missy, forget every trigger I gave you": she forgets all of yours.`),
      body(`"Missy, you are released from the compulsion" lets yours go; they stay.`),
      dim("Whoever set one off (the kiss, the grope) can say it too, while it holds."),
      body(`"Missy, forget your compulsions": she forgets them; your words stay.`),
      body(`"Missy, forget the second compulsion": just that one (or release it).`),
      dim("Numbered as /echs planted and the popup list yours."),
      dim("Only the one who planted it; no trance needed. One holding them lets go first."),
      dim("Refused while they are under an Extreme lock: triggers can only be added then."),
      body("/echs planted [name], or Planted triggers on the panel, lists what you planted."),
      gap(),
      head("Triggers fade unless kept up"),
      body("A planted trigger loses strength over time and eventually goes; the"),
      body("rate is on the Triggers tab (Never by default). A deep planting"),
      body("lasts longer than a shallow one, and neglect compounds."),
      body(`"Missy, that trigger holds" \u2014 said while under with the one who`),
      body("planted it \u2014 resets the clock. Firing it only slows the fade."),
      dim("A trigger opened to arousal (above) fades fast whatever the rate."),
      dim("/echs triggers lists each one's strength; add its number to see what it does."),
      gap(),
      head("Carrying a suggestion past waking"),
      body(`"Missy, you cannot tell what you are wearing"`),
      body(`"Missy, that will stay with you"     \u2190 keeps that ONE`),
      body(`"Missy, all of this stays with you"  \u2190 keeps everything`),
      body(`"Missy, forget what I said"          \u2190 takes it back`),
      dim("Trance defaults can never be carried, so you always wake with your"),
      dim("movement and your voice back."),
      gap(),
      head("Keyholders"),
      body("/echs keyholder add <name> [minimal|moderate|full] gives someone your keys:"),
      body("they can change your settings while you share a room, even under Extreme,"),
      body("and end the lock. minimal = only switch off; moderate = also shape your trance; full = everything."),
      dim("Their General tab needs full keys. Your BC owner: /echs keyholder owner <level>."),
      dim("Ask someone for theirs: /echs keyholder request <name> <level>."),
      dim("Full keys can ask to lock your settings, or who holds your keys, or to start"),
      dim("Extreme; you must accept (your BC owner locks your keys without asking)."),
      dim("General tab, Played without ECHS, tell: (off unless you pick) beeps your BC owner"),
      dim("or full keyholders if BC shows something changed while ECHS was off."),
      gap(),
      head("If something is holding you"),
      body("Wait for it to wear off \xB7 have whoever set it release you \xB7 /echs safeword, which always works from any state."),
      dim("/echs forgettrigger REFUSES while a trigger has hold of you \u2014"),
      dim("deleting it would be too quiet an escape. Chat commands survive"),
      dim("being silenced, so the safeword stays reachable when speech does not."),
      gap(),
      head("Right now, on this character"),
      body(`A fired trigger lasts ${minutes > 0 ? `${minutes} min` : "until released"}, and triggers fire for: ${scopeLabel3}.`),
      dim("Both are on the Triggers tab of the settings screen.")
    ];
  }
  function commandLines() {
    const ORDER = ["Session", "Diagnostics", "Data", "Testing"];
    const NOTE = {
      Session: "In a scene. Usable from any state; the safeword never fails.",
      Diagnostics: "Look without changing anything.",
      Data: "Your stored settings and stats.",
      Testing: "Development only \u2014 these work only in the Hypno Testing room."
    };
    const cmds = commandHelp();
    const lines = [
      dim("Most features are SPOKEN, not typed \u2014 these are the exceptions."),
      gap()
    ];
    for (const group of ORDER) {
      if (group === "Testing" && !isTestingMode()) continue;
      const inGroup = cmds.filter((c) => c.group === group);
      if (!inGroup.length) continue;
      lines.push(head(group));
      if (NOTE[group]) lines.push(dim(NOTE[group]));
      for (const c of inGroup) {
        lines.push(item(`/echs ${c.tag}${c.args ? ` ${c.args}` : ""} \u2014 ${c.description}`));
      }
      lines.push(gap());
    }
    return lines;
  }
  function drawHelp(title) {
    DrawText(title, MainCanvasWidth / 2, TITLE_Y, "Black");
    DrawButton(BACK_LEFT, BACK_TOP, BACK_SIZE, BACK_SIZE, "", "White", "Icons/Exit.png", "Close help");
    drawTabsAndPanel(
      TABS.map((t) => t.name),
      activeTab
    );
    drawLeftText(TABS[activeTab].blurb, CONTENT_LEFT, BLURB_Y, "Gray");
    const pages = drawHelpLines(TABS[activeTab].lines(), page);
    if (pages > 1) {
      DrawButton(PAGE_PREV_LEFT, PAGE_BUTTON_TOP, PAGE_BUTTON_WIDTH, PAGE_BUTTON_HEIGHT, "Prev", "White", "", "", page === 0);
      DrawButton(
        PAGE_NEXT_LEFT,
        PAGE_BUTTON_TOP,
        PAGE_BUTTON_WIDTH,
        PAGE_BUTTON_HEIGHT,
        "Next",
        "White",
        "",
        "",
        page >= pages - 1
      );
      drawLeftText(`${page + 1} / ${pages}`, PAGE_PREV_LEFT - 90, PAGE_BUTTON_TOP + 26, "Gray");
    }
  }
  function clickHelp() {
    if (MouseIn(BACK_LEFT, BACK_TOP, BACK_SIZE, BACK_SIZE)) {
      closeHelp();
      return true;
    }
    const hit = tabHitIndex(TABS.length);
    if (hit !== null) {
      activeTab = hit;
      page = 0;
      return true;
    }
    if (MouseIn(PAGE_PREV_LEFT, PAGE_BUTTON_TOP, PAGE_BUTTON_WIDTH, PAGE_BUTTON_HEIGHT)) {
      page = Math.max(0, page - 1);
      return true;
    }
    if (MouseIn(PAGE_NEXT_LEFT, PAGE_BUTTON_TOP, PAGE_BUTTON_WIDTH, PAGE_BUTTON_HEIGHT)) {
      page += 1;
      return true;
    }
    return MouseIn(PANEL_LEFT, PANEL_TOP, PANEL_WIDTH, PANEL_HEIGHT);
  }
  var open, activeTab, page, head, body, dim, gap, item, TABS, PAGE_BUTTON_WIDTH, PAGE_BUTTON_HEIGHT, PAGE_BUTTON_TOP, PAGE_PREV_LEFT, PAGE_NEXT_LEFT;
  var init_help = __esm({
    "src/help.ts"() {
      init_voice();
      init_commands();
      init_storage();
      init_triggers();
      init_depth();
      init_log();
      init_panel();
      open = false;
      activeTab = 0;
      page = 0;
      head = (text2) => ({ text: text2, style: "head" });
      body = (text2) => ({ text: text2 });
      dim = (text2) => ({ text: text2, style: "dim" });
      gap = () => ({ text: "", style: "gap" });
      item = (text2, style) => ({ text: text2, style, keep: true });
      TABS = [
        { name: "Start Here", blurb: "The loop, both sides of it, and every way out.", lines: startedLines },
        {
          name: "What to Say",
          blurb: "Everything you can say to a subject, generated from the patterns themselves.",
          lines: vocabularyLines
        },
        { name: "Depth & Trust", blurb: "How deep someone can take you, how that is earned, and what each depth reaches.", lines: depthTrustLines },
        { name: "Lasting", blurb: "Triggers and carried suggestions \u2014 the things that outlive a session.", lines: lastingLines },
        { name: "Commands", blurb: "The typed commands. The features themselves are spoken, not typed.", lines: commandLines }
      ];
      PAGE_BUTTON_WIDTH = 120;
      PAGE_BUTTON_HEIGHT = 52;
      PAGE_BUTTON_TOP = PANEL_TOP + PANEL_HEIGHT - 72;
      PAGE_PREV_LEFT = PANEL_LEFT + PANEL_WIDTH - 300;
      PAGE_NEXT_LEFT = PANEL_LEFT + PANEL_WIDTH - 160;
    }
  });

  // src/wizard.ts
  function applySetup(cfg) {
    const on = new Set(cfg.features);
    setFeature("hypnoEnabled", cfg.hypnoEnabled);
    for (const key of MANAGED_FEATURES) setFeature(key, on.has(key));
    for (const [key, value] of Object.entries({ ...TRANCE_DEFAULTS, ...cfg.trance ?? {} })) {
      setFeature(key, value);
    }
    if (cfg.allDepths === void 0) clearDepthOverrides();
    else for (const gate of DEPTH_GATES) setDepthOverride(gate.key, cfg.allDepths);
    setChemicalScope(cfg.chemicalScope ?? "arousal");
    setChemicalReach("illusionControl", !!cfg.openChemical);
    setChemicalReach("triggerControl", !!cfg.openChemical);
    resetSkillHonour();
    setDeepestTier(cfg.deepest);
    setDefaultStance(cfg.stance);
    setAwayStance(cfg.away ?? DEFAULT_AWAY_STANCE);
    setToyMode(!!cfg.toyMode);
    setToyScope(cfg.toyScope ?? DEFAULT_TOY_SCOPE);
    setTriggerScope(cfg.triggerScope ?? "hypnotist");
    setDropMode(cfg.drop ?? "off");
    setTriggerLifespan(0);
    setTriggerDecayRate(cfg.triggerDecay ?? "never");
    setStarterState("done");
  }
  function applyPreset(key) {
    const preset = PRESETS.find((p) => p.key === key);
    if (!preset) return false;
    applySetup(preset.config);
    return true;
  }
  function confirmExtreme(now = Date.now()) {
    applyPreset("extreme");
    return startExtremeTrial(now);
  }
  function wizardConfig(answers2) {
    if (answers2.role === "hypnotist") return PRESETS[0].config;
    const features = [];
    const cfg = { hypnoEnabled: true, features, deepest: DEFAULT_DEEPEST, stance: "prompt" };
    if (answers2.induction === "trusted") {
      cfg.toyMode = true;
      cfg.toyScope = "lovers";
    } else if (answers2.induction === "submit") {
      cfg.stance = "agree";
      cfg.toyMode = true;
      cfg.toyScope = "lovers";
      cfg.away = "keep";
    }
    features.push("movementRestriction", "postureControl");
    cfg.deepest = "yielding";
    if (answers2.physical === "standard" || answers2.physical === "deep") {
      features.push("speechRestriction", "selfTouchControl", "undressControl", "arousalControl");
      cfg.deepest = "entranced";
    }
    if (answers2.physical === "deep") {
      features.push("compelActivity", "compelTouchOthers", "followControl");
      cfg.deepest = "deep";
    }
    if (answers2.senses === "veil" || answers2.senses === "full") features.push("illusionControl");
    if (answers2.senses === "full") {
      features.push("sightControl", "hearingControl", "suppressClothing", "suppressBondage", "suppressActivities");
    }
    if (answers2.triggers === "standard") {
      features.push("triggerControl");
      cfg.triggerScope = "whitelist";
    } else if (answers2.triggers === "deep") {
      features.push("triggerControl", "forcedSpeech", "carryForward");
      cfg.triggerScope = "notblack";
      cfg.drop = "unlimited";
    }
    return cfg;
  }
  function shouldShowWizard() {
    return forced || getStarterState() === "new";
  }
  function startWizard() {
    forced = true;
    stage = "welcome";
    for (const k of Object.keys(answers)) delete answers[k];
  }
  function finish2() {
    forced = false;
    stage = "welcome";
    for (const k of Object.keys(answers)) delete answers[k];
  }
  function cancelWizard() {
    if (getStarterState() === "new") setStarterState("done");
    finish2();
  }
  function optionTop(i) {
    return OPT_TOP + i * (OPT_HEIGHT + OPT_GAP);
  }
  function bottomRowTop() {
    return PRESET_TOP + PRESETS.length * PRESET_ROW + 14;
  }
  function drawWizard() {
    DrawText("Erotic Chat Hypnosis Suite (ECHS) \u2014 setup", MainCanvasWidth / 2, WZ_TOP - 40, "Black");
    DrawRect(WZ_LEFT, WZ_TOP, WZ_WIDTH, WZ_HEIGHT, "White");
    DrawEmptyRect(WZ_LEFT, WZ_TOP, WZ_WIDTH, WZ_HEIGHT, "Black", 3);
    if (stage === "welcome") return drawWelcome();
    if (stage === "extreme") return drawExtremeWarning();
    if (stage === "summary") return drawSummary();
    const q = QUESTIONS[stage];
    drawLeftText(q.title, CONTENT_X, WZ_TOP + 70, "Black");
    drawLeftText("Choose one.", CONTENT_X, WZ_TOP + 110, "Gray");
    q.options.forEach((opt, i) => {
      const on = answers[q.key] === opt.value;
      DrawButton(CONTENT_X, optionTop(i), OPT_WIDTH, OPT_HEIGHT, `${on ? "\u2713  " : ""}${opt.label}`, on ? "#dfe9df" : "White", "", "");
    });
    drawNav(stage > 0, "Next", !answers[q.key]);
    DrawText(`${stage + 1} of ${QUESTIONS.length}`, WZ_LEFT + WZ_WIDTH / 2, NAV_TOP + NAV_HEIGHT / 2, "Gray");
  }
  function drawWelcome() {
    drawLeftText("Welcome. Nothing works until you set some of it up.", CONTENT_X, WZ_TOP + 66, "Black");
    drawLeftTextFit(
      "Pick a starting point, or answer a few questions. You can change any of it afterward.",
      CONTENT_X,
      WZ_TOP + 104,
      CONTENT_MAX,
      "Gray"
    );
    PRESETS.forEach((p, i) => {
      const top = PRESET_TOP + i * PRESET_ROW;
      DrawButton(CONTENT_X, top, PRESET_BUTTON_WIDTH, PRESET_BUTTON_HEIGHT, p.name, p.key === "extreme" ? "#ffe0e0" : "White", "", "");
      drawLeftTextWrap(p.blurb, CONTENT_X + 384, top + 32, CONTENT_MAX - 400, 84, "#333");
    });
    const bottom = bottomRowTop();
    DrawButton(CONTENT_X, bottom, QUESTIONS_BUTTON_WIDTH, 60, "Answer a few questions instead", "#e8e8ff", "", "");
    DrawButton(CONTENT_X + QUESTIONS_BUTTON_WIDTH + 20, bottom, SKIP_BUTTON_WIDTH, 60, "Skip \u2014 I'll set it up myself", "White", "", "");
    drawNav(false, null);
  }
  function drawExtremeWarning() {
    drawLeftText("Extreme \u2014 please read before you confirm", CONTENT_X, WZ_TOP + 70, "#a00000");
    let y = WZ_TOP + 140;
    for (const paragraph of extremeWarning()) {
      drawLeftTextWrap(paragraph, CONTENT_X, y, CONTENT_MAX, 100, "#222");
      y += 120;
    }
    DrawButton(CONFIRM_CANCEL_LEFT, NAV_TOP, NAV_CANCEL_WIDTH, NAV_HEIGHT, "Cancel", "White", "", "");
    DrawButton(CONFIRM_LEFT, NAV_TOP, CONFIRM_WIDTH, NAV_HEIGHT, "Confirm 1-week lock", "#ffb3b3", "", "");
  }
  function summaryLayout(lines, size) {
    MainCanvas.save();
    MainCanvas.font = typeof CommonGetFont === "function" ? CommonGetFont(size) : `${size}px arial`;
    const pitch = Math.round(size * 1.2);
    const out = [];
    let y = SUMMARY_TOP;
    lines.forEach((line, i) => {
      const bullet = line.startsWith("\u2022 ");
      const x = CONTENT_X + (bullet ? SUMMARY_INDENT : 0);
      if (i > 0 && !bullet) y += SUMMARY_GAP;
      wrapToWidth(line, CONTENT_MAX - (x - CONTENT_X)).forEach((row, j) => {
        out.push({ x: x + (bullet && j > 0 ? 22 : 0), y, text: row, color: bullet ? "#222" : "#333" });
        y += pitch;
      });
    });
    MainCanvas.restore();
    return out;
  }
  function drawSummary() {
    const cfg = wizardConfig(answers);
    drawLeftText("Ready to apply", CONTENT_X, WZ_TOP + 70, "Black");
    const lines = describeConfig(cfg);
    let size = 28;
    let rows = summaryLayout(lines, size);
    while (size > 20 && rows[rows.length - 1].y > SUMMARY_BOTTOM - size) rows = summaryLayout(lines, size -= 2);
    for (const r of rows) drawSmallText(r.text, r.x, r.y, size, r.color);
    drawNav(true, "Apply");
  }
  function describeConfig(cfg) {
    if (!cfg.hypnoEnabled) {
      return [
        "Hypnosis off: nobody can hypnotize you. You can still hypnotize others.",
        "You can change every one of these on the tabs afterward."
      ];
    }
    const has = (k) => cfg.features.includes(k);
    const allowed = [
      "poses and being held still",
      has("speechRestriction") && "silence, self-touch, undressing and orgasm control",
      has("compelActivity") && "touching others, following, acting on command",
      has("illusionControl") && "the clothing illusion",
      has("sightControl") && "sight, hearing and not noticing things",
      has("triggerControl") && (has("carryForward") ? "triggers, drops, made to speak and lasting suggestions" : "triggers")
    ].filter(Boolean);
    const whoTriggers = cfg.triggerScope === "notblack" ? "almost anyone (not your blacklist)" : "your owner, lovers, friends and whitelist";
    return [
      "Allowed:",
      ...allowed.map((a) => `\u2022 ${a[0].toUpperCase()}${a.slice(1)}`),
      `When someone tries: ${cfg.stance === "agree" ? "you agree without being asked" : "you are asked first"}${cfg.toyMode ? "; your owner and lovers put you straight under (toy mode)" : ""}.`,
      `"Sink deeper" stops at: ${cfg.deepest[0].toUpperCase()}${cfg.deepest.slice(1)}.`,
      has("triggerControl") ? `Triggers can be set off by ${whoTriggers}.` : "No triggers: nothing outlives the trance.",
      "You can change every one of these on the tabs afterward."
    ];
  }
  function drawNav(showBack, forward, forwardDisabled = false) {
    if (showBack) DrawButton(CONTENT_X, NAV_TOP, 160, NAV_HEIGHT, "Back", "White", "", "");
    DrawButton(NAV_CANCEL_LEFT, NAV_TOP, NAV_CANCEL_WIDTH, NAV_HEIGHT, "Cancel", "White", "", "Leave setup without changing anything");
    if (forward) {
      DrawButton(NAV_FORWARD_LEFT, NAV_TOP, NAV_FORWARD_WIDTH, NAV_HEIGHT, forward, forwardDisabled ? FORWARD_WAITING : "White", "", "", forwardDisabled);
    }
  }
  function clickWizard() {
    if (stage === "extreme") return clickExtremeWarning();
    if (MouseIn(NAV_CANCEL_LEFT, NAV_TOP, NAV_CANCEL_WIDTH, NAV_HEIGHT)) {
      cancelWizard();
      return true;
    }
    if (stage === "welcome") return clickWelcome();
    if (stage === "summary") {
      if (navForwardHit()) {
        applySetup(wizardConfig(answers));
        tellPlayer("Your setup answers were applied. You can change any of it on the tabs.");
        finish2();
      } else if (navBackHit()) {
        stage = answers.role === "hypnotist" ? 0 : QUESTIONS.length - 1;
      }
      return true;
    }
    const q = QUESTIONS[stage];
    for (let i = 0; i < q.options.length; i++) {
      if (MouseIn(CONTENT_X, optionTop(i), OPT_WIDTH, OPT_HEIGHT)) {
        answers[q.key] = q.options[i].value;
        return true;
      }
    }
    if (navForwardHit() && answers[q.key]) {
      const last = stage + 1 >= QUESTIONS.length || q.key === "role" && answers.role === "hypnotist";
      stage = last ? "summary" : stage + 1;
    } else if (navBackHit() && stage > 0) {
      stage = stage - 1;
    }
    return true;
  }
  function clickWelcome() {
    for (let i = 0; i < PRESETS.length; i++) {
      if (!MouseIn(CONTENT_X, PRESET_TOP + i * PRESET_ROW, PRESET_BUTTON_WIDTH, PRESET_BUTTON_HEIGHT)) continue;
      const key = PRESETS[i].key;
      if (key === "extreme") {
        stage = "extreme";
        return true;
      }
      applyPreset(key);
      tellPlayer(`The ${PRESETS[i].name} setup was applied. You can change any of it on the tabs.`);
      finish2();
      return true;
    }
    const bottom = bottomRowTop();
    if (MouseIn(CONTENT_X, bottom, QUESTIONS_BUTTON_WIDTH, 60)) {
      stage = 0;
    } else if (MouseIn(CONTENT_X + QUESTIONS_BUTTON_WIDTH + 20, bottom, SKIP_BUTTON_WIDTH, 60)) {
      setStarterState("done");
      finish2();
    }
    return true;
  }
  function clickExtremeWarning() {
    if (MouseIn(CONFIRM_LEFT, NAV_TOP, CONFIRM_WIDTH, NAV_HEIGHT)) {
      tellPlayer(confirmExtreme());
      finish2();
    } else if (MouseIn(CONFIRM_CANCEL_LEFT, NAV_TOP, NAV_CANCEL_WIDTH, NAV_HEIGHT)) {
      cancelWizard();
    }
    return true;
  }
  function navForwardHit() {
    return MouseIn(NAV_FORWARD_LEFT, NAV_TOP, NAV_FORWARD_WIDTH, NAV_HEIGHT);
  }
  function navBackHit() {
    return MouseIn(CONTENT_X, NAV_TOP, 160, NAV_HEIGHT);
  }
  var MANAGED_FEATURES, TRANCE_DEFAULTS, PRESETS, QUESTIONS, forced, stage, answers, WZ_LEFT, WZ_WIDTH, WZ_TOP, WZ_HEIGHT, CONTENT_X, CONTENT_MAX, OPT_TOP, OPT_HEIGHT, OPT_GAP, OPT_WIDTH, NAV_TOP, NAV_HEIGHT, NAV_FORWARD_WIDTH, FORWARD_WAITING, NAV_FORWARD_LEFT, CONFIRM_WIDTH, CONFIRM_LEFT, NAV_CANCEL_WIDTH, NAV_CANCEL_LEFT, CONFIRM_CANCEL_LEFT, PRESET_ROW, PRESET_TOP, PRESET_BUTTON_WIDTH, PRESET_BUTTON_HEIGHT, QUESTIONS_BUTTON_WIDTH, SKIP_BUTTON_WIDTH, SUMMARY_TOP, SUMMARY_BOTTOM, SUMMARY_INDENT, SUMMARY_GAP;
  var init_wizard = __esm({
    "src/wizard.ts"() {
      init_storage();
      init_depth();
      init_extreme();
      init_notify();
      init_panel();
      MANAGED_FEATURES = [
        "movementRestriction",
        "clothingRestriction",
        "postureControl",
        "followControl",
        "speechRestriction",
        "selfTouchControl",
        "compelActivity",
        "compelTouchOthers",
        "forcedSpeech",
        "hearingControl",
        "sightControl",
        "arousalControl",
        "illusionControl",
        "undressControl",
        "triggerControl",
        "carryForward",
        "suppressClothing",
        "suppressBondage",
        "suppressActivities",
        "lockedWhileHypnotized"
      ];
      TRANCE_DEFAULTS = {
        tranceCannotMove: true,
        tranceCannotSpeak: true,
        tranceScreenFade: true,
        tranceClothingFreeze: false
      };
      PRESETS = [
        {
          key: "hypnotist",
          name: "Hypnotist only",
          blurb: "You drive, you are not a subject. Nobody can hypnotize you; you can still hypnotize others.",
          config: { hypnoEnabled: false, features: [], deepest: DEFAULT_DEEPEST, stance: "fight" }
        },
        {
          key: "light",
          name: "Light / safe",
          blurb: "Poses and being held still, nothing more. A trance never silences you, and you are always asked first.",
          config: {
            hypnoEnabled: true,
            features: ["movementRestriction", "postureControl"],
            trance: { tranceCannotSpeak: false },
            deepest: "yielding",
            stance: "prompt"
          }
        },
        {
          key: "balanced",
          name: "Balanced",
          blurb: "Movement, poses, speech, touch, undressing, arousal and the wardrobe, plus triggers from people close to you. You are always asked first.",
          config: {
            hypnoEnabled: true,
            features: [
              "movementRestriction",
              "postureControl",
              "speechRestriction",
              "selfTouchControl",
              "arousalControl",
              "undressControl",
              "clothingRestriction",
              "triggerControl"
            ],
            deepest: "entranced",
            stance: "prompt",
            triggerScope: "whitelist"
          }
        },
        {
          key: "extreme",
          name: "Extreme",
          blurb: "Everything on, no questions asked: anyone not on your blacklist can put you straight under. Locks your settings for a week, then 30 days at a time if you choose.",
          config: {
            hypnoEnabled: true,
            features: [
              "movementRestriction",
              "postureControl",
              "speechRestriction",
              "selfTouchControl",
              "arousalControl",
              "undressControl",
              "clothingRestriction",
              "followControl",
              "compelActivity",
              "compelTouchOthers",
              "forcedSpeech",
              "hearingControl",
              "sightControl",
              "illusionControl",
              "suppressClothing",
              "suppressBondage",
              "suppressActivities",
              "triggerControl",
              "carryForward",
              "lockedWhileHypnotized"
            ],
            trance: { tranceClothingFreeze: true },
            allDepths: 20,
            deepest: "blank",
            openChemical: true,
            chemicalScope: "both",
            stance: "agree",
            toyMode: true,
            toyScope: "notblack",
            drop: "unlimited",
            away: "keep",
            triggerScope: "notblack",
            // DW, 2026-09-29: kept on purpose. The default is "never", so Extreme's triggers DO fade,
            // slowly, unless reinforced (job2.md §5.5).
            triggerDecay: "veryslow"
          }
        }
      ];
      QUESTIONS = [
        {
          key: "role",
          title: "What role do you plan to take in hypnosis scenes?",
          options: [
            { value: "hypnotist", label: "Hypnotist only \u2014 nobody hypnotizes me" },
            { value: "subject", label: "Subject, or both" }
          ]
        },
        {
          key: "induction",
          title: "How do you want to handle incoming trance attempts?",
          options: [
            { value: "ask", label: "Always ask me first" },
            { value: "trusted", label: "Go under at once for my owner and lovers (toy mode); ask anyone else" },
            { value: "submit", label: "Complete submission: agree to everyone, toy mode on" }
          ]
        },
        {
          key: "physical",
          title: "What physical commands are you comfortable allowing?",
          options: [
            { value: "basics", label: "Poses and being held still only" },
            { value: "standard", label: "Standard play: also silence, self-touch, undressing, orgasm control" },
            { value: "deep", label: "Deep vulnerability: also touching others, following, acting on command" }
          ]
        },
        {
          key: "senses",
          title: "Do you want hypnotists to change what you see, hear and notice?",
          options: [
            { value: "none", label: "No \u2014 normal chat and sight (the trance veil still shows)" },
            { value: "veil", label: "The trance veil, and the clothing illusion" },
            { value: "full", label: "Full: blindness, hearing one voice, not noticing clothing, bondage or touch" }
          ]
        },
        {
          key: "triggers",
          title: "How should triggers and lasting suggestions work?",
          options: [
            { value: "none", label: "None \u2014 nothing outlives the trance" },
            { value: "standard", label: "Triggers, from my owner, lovers, friends and whitelist" },
            { value: "deep", label: "Deep conditioning: triggers from almost anyone, made to speak, drops, lasting suggestions" }
          ]
        }
      ];
      forced = false;
      stage = "welcome";
      answers = {};
      WZ_LEFT = 260;
      WZ_WIDTH = 1480;
      WZ_TOP = PANEL_TOP;
      WZ_HEIGHT = PANEL_HEIGHT;
      CONTENT_X = WZ_LEFT + 40;
      CONTENT_MAX = WZ_WIDTH - 80;
      OPT_TOP = WZ_TOP + 150;
      OPT_HEIGHT = 60;
      OPT_GAP = 14;
      OPT_WIDTH = WZ_WIDTH - 80;
      NAV_TOP = WZ_TOP + WZ_HEIGHT - 76;
      NAV_HEIGHT = 56;
      NAV_FORWARD_WIDTH = 200;
      FORWARD_WAITING = "#b8b8b8";
      NAV_FORWARD_LEFT = WZ_LEFT + WZ_WIDTH - 40 - NAV_FORWARD_WIDTH;
      CONFIRM_WIDTH = 340;
      CONFIRM_LEFT = WZ_LEFT + WZ_WIDTH - 40 - CONFIRM_WIDTH;
      NAV_CANCEL_WIDTH = 200;
      NAV_CANCEL_LEFT = NAV_FORWARD_LEFT - 20 - NAV_CANCEL_WIDTH;
      CONFIRM_CANCEL_LEFT = CONFIRM_LEFT - 20 - NAV_CANCEL_WIDTH;
      PRESET_ROW = 90;
      PRESET_TOP = WZ_TOP + 150;
      PRESET_BUTTON_WIDTH = 360;
      PRESET_BUTTON_HEIGHT = 64;
      QUESTIONS_BUTTON_WIDTH = 500;
      SKIP_BUTTON_WIDTH = 300;
      SUMMARY_TOP = WZ_TOP + 120;
      SUMMARY_BOTTOM = NAV_TOP - 16;
      SUMMARY_INDENT = 36;
      SUMMARY_GAP = 10;
    }
  });

  // src/menu.ts
  function isHeading(item2) {
    return item2.heading !== void 0;
  }
  function remoteRows() {
    const out = [];
    for (const tab2 of TABS2.filter((t) => REMOTE_TABS.includes(t.name))) {
      for (const r of tab2.fixedRows ?? []) out.push({ key: r.key, label: r.label, tab: tab2.name, heading: "", needs: r.needs });
      let heading = "";
      for (const item2 of tab2.rows ?? []) {
        if (isHeading(item2)) heading = item2.heading;
        else out.push({ key: item2.key, label: item2.label, tab: tab2.name, heading, needs: item2.needs });
      }
    }
    return out;
  }
  function visibleTabs() {
    const tabs = TABS2;
    return getTriggerView() === "hidden" ? tabs.filter((t) => t.name !== "Planted") : tabs;
  }
  function dataButtonLeft(index) {
    return BOX_LEFT + index * (DATA_BUTTON_WIDTH + DATA_BUTTON_GAP);
  }
  function plantedPageCount(count) {
    return Math.max(1, Math.ceil(count / PLANTED_ROWS_PER_PAGE));
  }
  function plantedRowTop(slot) {
    return PLANTED_ROW_TOP + slot * PLANTED_ROW_STEP;
  }
  function drawPurgeButton(left, top, height, holding) {
    tipButton(
      left,
      top,
      PLANTED_BUTTON_WIDTH,
      height,
      holding ? "Holding" : "Forget",
      holding || extremeLocked() ? "#ddd" : "#ffe0e0",
      "",
      extremeLocked() ? lockedTip() : holding ? "It is holding you. /echs safeword clears it" : "Forget this trigger",
      holding || extremeLocked()
    );
  }
  function drawPlanted() {
    const all = sweptTriggers();
    if (plantedDetail > all.length) plantedDetail = 0;
    if (plantedDetail) {
      drawPlantedDetail(isTriggerInEffect(all[plantedDetail - 1]));
      return;
    }
    const pages = plantedPageCount(all.length);
    if (plantedPage >= pages) plantedPage = pages - 1;
    if (!all.length) drawLeftTextFit("No triggers are planted in you.", CONTENT_LEFT, PLANTED_ROW_TOP + 24, PLANTED_TEXT_MAX, "Gray");
    const reveal = triggerPhrasesVisible(false);
    const start = plantedPage * PLANTED_ROWS_PER_PAGE;
    all.slice(start, start + PLANTED_ROWS_PER_PAGE).forEach((t, slot) => {
      const top = plantedRowTop(slot);
      const holding = isTriggerInEffect(t);
      drawLeftTextFit(
        `${start + slot + 1}. ${triggerRow(t, reveal, all)}`,
        CONTENT_LEFT,
        top + PLANTED_ROW_HEIGHT / 2,
        PLANTED_TEXT_MAX,
        holding ? "#a00000" : "Black"
      );
      tipButton(PLANTED_DETAILS_LEFT, top, PLANTED_BUTTON_WIDTH, PLANTED_ROW_HEIGHT, "Details", "White", "", "What it does");
      drawPurgeButton(PLANTED_PURGE_LEFT, top, PLANTED_ROW_HEIGHT, holding);
    });
    if (pages > 1) {
      tipButton(PAGE_PREV_LEFT2, PLANTED_PAGE_TOP, PAGE_BUTTON_WIDTH2, PAGE_BUTTON_HEIGHT2, "Prev", "White", "", "", plantedPage === 0);
      tipButton(PAGE_NEXT_LEFT2, PLANTED_PAGE_TOP, PAGE_BUTTON_WIDTH2, PAGE_BUTTON_HEIGHT2, "Next", "White", "", "", plantedPage >= pages - 1);
      drawLeftText(`${plantedPage + 1} / ${pages}`, PAGE_NEXT_LEFT2 + PAGE_BUTTON_WIDTH2 + 20, PLANTED_PAGE_TOP + PAGE_BUTTON_HEIGHT2 / 2, "Gray");
    }
    drawClearAll(all.length);
  }
  function drawClearAll(count) {
    if (!count) return;
    const refusal = clearAllRefusal();
    const armed = !refusal && Date.now() < clearAllArmedUntil;
    tipButton(
      CONTENT_LEFT,
      CLEAR_ALL_TOP,
      CLEAR_ALL_WIDTH,
      CLEAR_ALL_HEIGHT,
      armed ? "Confirm?" : "Forget All",
      refusal ? "#ddd" : armed ? "#ffb3b3" : "#ffe0e0",
      "",
      refusal ? "Not while anything has hold of you" : "Forgets every trigger, asks once first",
      !!refusal
    );
    drawLeftTextWrap(
      refusal ?? (armed ? `Click again to forget ${count === 1 ? "it" : `all ${count}`}, including any you cannot see. This cannot be undone.` : `Forgets ${count === 1 ? "the 1 trigger" : `all ${count} triggers`}, including any you cannot see.`),
      CLEAR_ALL_NOTE_X,
      CLEAR_ALL_TOP + CLEAR_ALL_HEIGHT / 2,
      CLEAR_ALL_NOTE_WIDTH,
      CLEAR_ALL_HEIGHT + 20,
      refusal || armed ? "#a00000" : "Gray"
    );
  }
  function drawPlantedDetail(holding) {
    let y = PLANTED_ROW_TOP + 20;
    for (const line of describeTriggerDetail(plantedDetail, false)) {
      drawLeftTextWrap(line, CONTENT_LEFT, y, PANEL_WIDTH - 120, 64, "Black");
      y += 70;
    }
    tipButton(CONTENT_LEFT, CLEAR_ALL_TOP, PLANTED_BUTTON_WIDTH, CLEAR_ALL_HEIGHT, "Back", "White", "", "Back to the list");
    drawPurgeButton(DETAIL_PURGE_LEFT, CLEAR_ALL_TOP, CLEAR_ALL_HEIGHT, holding);
  }
  function purgePlanted(index) {
    const t = sweptTriggers()[index - 1];
    if (!t) return `There is no trigger ${index}.`;
    if (extremeLocked()) return extremeRefusal();
    if (isTriggerInEffect(t)) {
      return `Trigger ${index} is holding you right now, so it can't be forgotten. Wait for it to wear off, have whoever set it release you, or use /echs safeword.`;
    }
    forgetTrigger(t.key);
    log(`purged trigger ${index} (by ${t.installedByName}) from the settings screen`);
    return `Trigger ${index} forgotten.`;
  }
  function clickClearAll() {
    const refusal = clearAllRefusal();
    if (refusal) {
      clearAllArmedUntil = 0;
      return refusal;
    }
    if (Date.now() > clearAllArmedUntil) {
      clearAllArmedUntil = Date.now() + CLEAR_ALL_ARM_MS;
      return "Click Forget All again within 5 seconds to forget every trigger planted in you.";
    }
    clearAllArmedUntil = 0;
    const n = forgetAllTriggers();
    return `Forgot ${n === 1 ? "1 trigger" : `${n} triggers`}.`;
  }
  function clickPlanted() {
    const all = sweptTriggers();
    if (plantedDetail) {
      if (MouseIn(CONTENT_LEFT, CLEAR_ALL_TOP, PLANTED_BUTTON_WIDTH, CLEAR_ALL_HEIGHT)) {
        plantedDetail = 0;
      } else if (MouseIn(DETAIL_PURGE_LEFT, CLEAR_ALL_TOP, PLANTED_BUTTON_WIDTH, CLEAR_ALL_HEIGHT)) {
        const before = all.length;
        notifyLocal(purgePlanted(plantedDetail));
        if (sweptTriggers().length < before) plantedDetail = 0;
      }
      return true;
    }
    const pages = plantedPageCount(all.length);
    if (pages > 1) {
      if (MouseIn(PAGE_PREV_LEFT2, PLANTED_PAGE_TOP, PAGE_BUTTON_WIDTH2, PAGE_BUTTON_HEIGHT2)) {
        plantedPage = Math.max(0, plantedPage - 1);
        return true;
      }
      if (MouseIn(PAGE_NEXT_LEFT2, PLANTED_PAGE_TOP, PAGE_BUTTON_WIDTH2, PAGE_BUTTON_HEIGHT2)) {
        plantedPage = Math.min(pages - 1, plantedPage + 1);
        return true;
      }
    }
    const start = plantedPage * PLANTED_ROWS_PER_PAGE;
    const onPage = Math.min(PLANTED_ROWS_PER_PAGE, all.length - start);
    for (let slot = 0; slot < onPage; slot++) {
      const top = plantedRowTop(slot);
      if (MouseIn(PLANTED_DETAILS_LEFT, top, PLANTED_BUTTON_WIDTH, PLANTED_ROW_HEIGHT)) {
        plantedDetail = start + slot + 1;
        return true;
      }
      if (MouseIn(PLANTED_PURGE_LEFT, top, PLANTED_BUTTON_WIDTH, PLANTED_ROW_HEIGHT)) {
        notifyLocal(purgePlanted(start + slot + 1));
        return true;
      }
    }
    if (all.length && MouseIn(CONTENT_LEFT, CLEAR_ALL_TOP, CLEAR_ALL_WIDTH, CLEAR_ALL_HEIGHT)) {
      notifyLocal(clickClearAll());
    }
    return true;
  }
  function attemptControlHeight() {
    return ATTEMPT_BUTTON_HEIGHT + ATTEMPT_CAPTION_GAP + ATTEMPT_CAPTION_HEIGHT;
  }
  function dropdownSlot() {
    return attemptControlHeight() + CYCLE_GAP;
  }
  function reapplyTranceEyes() {
    if (!isHypnotized()) return;
    restoreTranceEyes();
    applyTranceEyes();
  }
  function removeDropdowns(rows) {
    for (const r of rows) if (document.getElementById(r.id)) ElementRemove(r.id);
  }
  function dropdownsExtra(rows) {
    return {
      height: () => rows().length * dropdownSlot(),
      draw: (top, width) => drawDropdowns(rows(), top, width),
      click: () => false,
      hide: () => removeDropdowns(rows())
    };
  }
  function drawDropdowns(rows, top, width) {
    rows.forEach((row, i) => drawDropdownRow(row, top + i * dropdownSlot(), width, row.lockable === false ? false : settingsLocked()));
  }
  function drawDropdownRow(row, top, width, locked) {
    drawLeftTextFit(row.label, BOX_LEFT, top + ATTEMPT_BUTTON_HEIGHT / 2, DROPDOWN_LABEL_WIDTH, locked ? "Gray" : "Black", DROPDOWN_LABEL_SIZE);
    drawLeftTextWrap(
      row.caption(),
      BOX_LEFT,
      top + ATTEMPT_BUTTON_HEIGHT + ATTEMPT_CAPTION_GAP + ATTEMPT_CAPTION_HEIGHT / 2,
      width,
      ATTEMPT_CAPTION_HEIGHT,
      locked ? "Gray" : "#555",
      CAPTION_SIZE,
      18
    );
    const inView = top >= rowScroll.top && top + ATTEMPT_BUTTON_HEIGHT <= rowScroll.top + rowScroll.height;
    let element = document.getElementById(row.id);
    if (!inView) {
      if (element) ElementRemove(row.id);
      return;
    }
    if (!element) {
      element = ElementCreateDropdown(
        row.id,
        row.options.map((o) => o.label),
        function() {
          if (row.lockable !== false && settingsLocked()) return;
          const picked = row.options[this.selectedIndex];
          if (picked) {
            row.set(picked.key);
            log(`setting now: ${row.label} ${picked.label}`);
          }
        }
      );
    }
    const index = row.options.findIndex((o) => o.key === row.get());
    if (index >= 0 && element.selectedIndex !== index) element.selectedIndex = index;
    element.disabled = locked;
    const left = BOX_LEFT + DROPDOWN_LABEL_WIDTH + 20;
    ElementPosition(row.id, left + DROPDOWN_WIDTH / 2, top + ATTEMPT_BUTTON_HEIGHT / 2, DROPDOWN_WIDTH, ATTEMPT_BUTTON_HEIGHT);
  }
  function tranceDropdownsHeight() {
    return TRANCE_DROPDOWNS.length * dropdownSlot();
  }
  function remoteChoiceLabel(c, value) {
    return c.labelOf?.(value) ?? c.options.find((o) => o.key === value)?.label ?? value;
  }
  function remoteChoices() {
    const fromDropdown = (key, label, id, off2) => {
      const d = TRANCE_DROPDOWNS.find((x) => x.id === id);
      return { key, label, tab: "Trance Defaults", options: d.options, off: off2, moderate: true, get: d.get, set: d.set };
    };
    const inductions = (key, label, options, get, set, off2, moderate = false) => ({ key, label, tab: "Inductions", options, off: off2, moderate, get, set });
    return [
      // The Inductions tab, in its screen order.
      inductions("maxAttempts", "Attempts before they must wait", ATTEMPT_LIMITS.map((n) => ({ key: String(n), label: String(n) })), () => String(getMaxAttempts()), (v) => setMaxAttempts(Number(v)), void 0, true),
      inductions("inductionSeconds", "Time to go under (after you answer)", INDUCTION_TIMES.map((n) => ({ key: String(n), label: `${n} seconds` })), () => String(getInductionSeconds()), (v) => setInductionSeconds(Number(v)), void 0, true),
      inductions("defaultStance", "When someone tries to hypnotize me", DEFAULT_STANCES, getDefaultStance, setDefaultStance, "prompt"),
      inductions("awayStance", "When I'm away", AWAY_STANCES, getAwayStance, setAwayStance, "refuse"),
      inductions("toyMode", "Toy mode", [{ key: "off", label: "Off" }, { key: "on", label: "On" }], () => getToyMode() ? "on" : "off", (v) => setToyMode(v === "on"), "off"),
      inductions("toyScope", "Toy mode is for", TOY_SCOPES, getToyScope, setToyScope),
      inductions("deepestTier", '"Sink deeper" stops at', DEEPEST_TIERS, getDeepestTier, setDeepestTier, "never", true),
      // Trance Defaults.
      fromDropdown("screenEffect", "Screen effect", SCREEN_EFFECT_ID, "none"),
      fromDropdown("tranceEyes", "Eyes while under", TRANCE_EYES_ID, ""),
      fromDropdown("tranceEyeColor", "Eye colour while under", TRANCE_EYE_COLOR_ID, ""),
      {
        key: "pulseColor",
        label: "Pulse colour",
        tab: "Trance Defaults",
        moderate: true,
        options: PULSE_COLORS.filter((c) => c.key !== "custom").map((c) => ({ key: c.key, label: c.label })),
        get: getPulseColor,
        set: (value) => {
          setPulseColor(value);
          pulseHexError = "";
        }
      },
      // Full keys only from here (v1.16.2, job6.md stage 3, DW): no `off`, no `moderate`. Appended,
      // so a v1.16.1 keyholder, which keeps the first 20, still sees everything it knows.
      ...fullOnlyChoices()
    ];
  }
  function fullOnlyChoices() {
    const full = (tab2, key, label, options, get, set) => ({ key, label, tab: tab2, options, get, set });
    const depthLabel2 = (v) => `${v} (${tierLabel(tierOf(Number(v)))})`;
    const out = [
      full("Triggers", "triggerScope", "Who else can fire triggers planted in you", TRIGGER_SCOPES, getTriggerScope, (v) => setTriggerScope(v)),
      full("Triggers", "triggerLifespan", "Longest a new trigger lasts", TRIGGER_LIFESPANS.map((l) => ({ key: String(l.minutes), label: l.label })), () => String(getTriggerLifespan()), (v) => setTriggerLifespan(Number(v))),
      {
        key: "triggerDuration",
        label: "Minutes a fired trigger lasts (0 = until released)",
        tab: "Triggers",
        options: [],
        range: { min: 0, max: 1440, steps: [-60, -5, 5, 60] },
        labelOf: (v) => v === "0" ? "until released" : `${v} min`,
        get: () => String(getTriggerDuration()),
        set: (v) => setTriggerDuration(Number(v))
      },
      full("Triggers", "triggerDecay", "Triggers fade without reinforcement", DECAY_RATES, getTriggerDecayRate, (v) => setTriggerDecayRate(v)),
      full("Triggers", "dropTriggers", "Drop triggers", DROP_MODES, getDropMode, (v) => setDropMode(v)),
      full("Triggers", "triggerView", "My triggers list", TRIGGER_VIEWS, getTriggerView, (v) => setTriggerView(v)),
      full("General", "reportWithout", "Played without ECHS, tell", REPORT_WITHOUT, getReportWithout, (v) => setReportWithout(v)),
      full("Stats", "trustDecay", "Trust fades when you don't see someone", DECAY_RATES, getDecayRate, (v) => setDecayRate(v))
    ];
    for (const gate of DEPTH_GATES) {
      out.push({
        key: `depth:${gate.key}`,
        label: gate.label,
        tab: "Depth",
        options: [],
        range: { min: 0, max: MAX_GATE_DEPTH, steps: [-20, -5, 5, 20] },
        labelOf: depthLabel2,
        get: () => String(requiredDepth(gate.key)),
        set: (v) => setDepthOverride(gate.key, Number(v))
      });
      if (isChemicalToggleable(gate.key)) {
        out.push(
          full("Depth", `reach:${gate.key}`, `${gate.label}: may arousal reach it`, [{ key: "earned", label: "Earned only" }, { key: "arousal", label: "Arousal ok" }], () => getChemicalReach(gate.key) ? "arousal" : "earned", (v) => setChemicalReach(gate.key, v === "arousal"))
        );
      }
    }
    out.push(
      full("Depth", "chemicalScope", "Chemicals count", CHEMICAL_SCOPES, () => getChemicalScope(), (v) => setChemicalScope(v)),
      // The offered rungs only: the last ("skill can beat my resistance") is not on her own button either.
      full("Depth", "skillHonour", "A hypnotist's skill", SKILL_HONOUR_OFFERED, getSkillHonour, setSkillHonour),
      {
        key: "depthDefaults",
        label: "Depth requirements",
        tab: "Depth",
        // Only "defaults" can be picked; "changed" is how it reads once anyone has moved one.
        options: [{ key: "defaults", label: "Reset to defaults" }],
        labelOf: (v) => v === "defaults" ? "all at their defaults" : "some changed",
        get: () => DEPTH_GATES.some((g) => getDepthOverride(g.key) !== void 0) ? "changed" : "defaults",
        set: () => clearDepthOverrides()
      }
    );
    return out;
  }
  function removePulseHexInput() {
    if (document.getElementById(PULSE_HEX_ID)) ElementRemove(PULSE_HEX_ID);
  }
  function pulseControlsHeight() {
    return dropdownSlot() * (getPulseColor() === "custom" ? 2 : 1);
  }
  function drawPulseControls(top, width) {
    const locked = settingsLocked();
    drawDropdownRow(PULSE_COLOR_DROPDOWN, top, width, locked);
    if (getPulseColor() !== "custom") {
      removePulseHexInput();
      return;
    }
    const at = top + dropdownSlot();
    const inputLeft = BOX_LEFT + PULSE_HEX_LABEL_WIDTH + 20;
    drawLeftTextFit("Colour code:", BOX_LEFT, at + ATTEMPT_BUTTON_HEIGHT / 2, PULSE_HEX_LABEL_WIDTH, locked ? "Gray" : "Black");
    DrawRect(inputLeft + PULSE_HEX_WIDTH + 20, at + (ATTEMPT_BUTTON_HEIGHT - PULSE_SWATCH_SIZE) / 2, PULSE_SWATCH_SIZE, PULSE_SWATCH_SIZE, getPulseCustom());
    drawLeftTextWrap(
      pulseHexError || "For example #FF69B4. Saves when you click away or press Enter.",
      BOX_LEFT,
      at + ATTEMPT_BUTTON_HEIGHT + ATTEMPT_CAPTION_GAP + ATTEMPT_CAPTION_HEIGHT / 2,
      width,
      ATTEMPT_CAPTION_HEIGHT,
      pulseHexError ? "#a00000" : locked ? "Gray" : "#555",
      CAPTION_SIZE,
      18
    );
    if (at < rowScroll.top || at + ATTEMPT_BUTTON_HEIGHT > rowScroll.top + rowScroll.height) {
      removePulseHexInput();
      return;
    }
    let element = document.getElementById(PULSE_HEX_ID);
    if (!element) {
      element = ElementCreateInput(PULSE_HEX_ID, "text", getPulseCustom(), 9);
      element.addEventListener("blur", function() {
        if (settingsLocked()) return;
        const saved = setPulseCustom(this.value);
        pulseHexError = saved ? "" : `"${this.value.trim().slice(0, 12)}" is not a colour code, so your colour is unchanged. Try one like #FF69B4.`;
        if (saved) {
          this.value = saved;
          log(`pulse colour now ${saved}`);
        }
      });
      element.addEventListener("keydown", function(event) {
        if (event.key === "Enter") this.blur();
      });
    }
    if (document.activeElement !== element && !pulseHexError) element.value = getPulseCustom();
    element.disabled = locked;
    ElementPosition(PULSE_HEX_ID, inputLeft + PULSE_HEX_WIDTH / 2, at + ATTEMPT_BUTTON_HEIGHT / 2, PULSE_HEX_WIDTH, ATTEMPT_BUTTON_HEIGHT);
  }
  function dropCaption() {
    const mode = getDropMode();
    if (mode === "off") return "A trigger cannot drop you straight into trance.";
    if (mode === "once") return "A trigger may drop you into trance once, then it is gone.";
    return "A trigger may drop you into trance each time, until it fades \u2014 if its hypnotist asked.";
  }
  function drawDurationControl(top, width) {
    const locked = settingsLocked();
    drawLeftTextFit("Minutes a fired trigger lasts:", BOX_LEFT, top + ATTEMPT_BUTTON_HEIGHT / 2, DROPDOWN_LABEL_WIDTH, locked ? "Gray" : "Black", DROPDOWN_LABEL_SIZE);
    drawLeftTextWrap(
      "0 keeps it until it is released, or until the safeword. Up to 1440 (a day).",
      BOX_LEFT,
      top + ATTEMPT_BUTTON_HEIGHT + ATTEMPT_CAPTION_GAP + ATTEMPT_CAPTION_HEIGHT / 2,
      width,
      ATTEMPT_CAPTION_HEIGHT,
      locked ? "Gray" : "#555",
      CAPTION_SIZE,
      18
    );
    if (top < rowScroll.top || top + ATTEMPT_BUTTON_HEIGHT > rowScroll.top + rowScroll.height) {
      if (document.getElementById(DURATION_ID)) ElementRemove(DURATION_ID);
      return;
    }
    let element = document.getElementById(DURATION_ID);
    if (!element) {
      element = ElementCreateInput(DURATION_ID, "number", String(getTriggerDuration()), 4);
      element.min = "0";
      element.max = "1440";
      element.inputMode = "numeric";
      element.addEventListener("blur", function(event) {
        ElementNumberInputBlur.call(this, event);
        if (settingsLocked()) return;
        const saved = setTriggerDuration(Number(this.value));
        this.value = String(saved);
        log(`trigger duration set to ${saved} min`);
      });
    }
    if (document.activeElement !== element) element.value = element.defaultValue = String(getTriggerDuration());
    element.disabled = locked;
    const left = BOX_LEFT + DROPDOWN_LABEL_WIDTH + 20;
    ElementPosition(DURATION_ID, left + DURATION_WIDTH / 2, top + ATTEMPT_BUTTON_HEIGHT / 2, DURATION_WIDTH, ATTEMPT_BUTTON_HEIGHT);
  }
  function chemDropdowns() {
    return DEPTH_GATES.filter((g) => g.earnedOnly).map((g) => ({
      id: CHEM_PREFIX + g.key,
      label: "",
      options: [{ key: "earned", label: "Earned only" }, { key: "arousal", label: "Arousal ok" }],
      get: () => isChemicalToggleable(g.key) && getChemicalReach(g.key) ? "arousal" : "earned",
      set: (key) => {
        if (!isChemicalToggleable(g.key)) return;
        const now = key === "arousal";
        if (now === getChemicalReach(g.key)) return;
        setChemicalReach(g.key, now);
        notifyLocal(now ? `${g.label}: arousal may reach this now \u2014 anything seeded this way fades fast.` : `${g.label}: back to trust only.`);
      },
      caption: () => ""
    }));
  }
  function depthRowsHeight() {
    return DEPTH_GATES.length * DEPTH_ROW_HEIGHT;
  }
  function depthHeight() {
    return depthRowsHeight() + DEPTH_SUMMARY_GAP + DEPTH_SUMMARY_HEIGHT + DEPTH_DROPDOWNS.length * dropdownSlot();
  }
  function wholeInView(top, height) {
    return top >= rowScroll.top && top + height <= rowScroll.top + rowScroll.height;
  }
  function drawDepthGates(top0, width) {
    const locked = settingsLocked();
    const features = getFeatures();
    const tip = (text2) => mouseInScroll(rowScroll) ? text2 : "";
    const chems = new Map(chemDropdowns().map((d) => [d.id, d]));
    DEPTH_GATES.forEach((gate, i) => {
      const top = top0 + i * DEPTH_ROW_HEIGHT;
      const granted = !!features[gate.key];
      drawLeftTextFit(gate.label, BOX_LEFT, top + DEPTH_BUTTON_HEIGHT / 2, DEPTH_LABEL_MAX, granted ? "Black" : "Gray", DROPDOWN_LABEL_SIZE);
      const need = requiredDepth(gate.key);
      const stepColor = locked ? "#ddd" : granted ? "White" : "#eee";
      tipButton(DEPTH_CTRL_LEFT, top, DEPTH_STEP_WIDTH, DEPTH_BUTTON_HEIGHT, `-${DEPTH_STEP}`, stepColor, "", "", locked || need <= 0);
      const id = DEPTH_INPUT_PREFIX + gate.key;
      if (wholeInView(top, DEPTH_BUTTON_HEIGHT)) drawDepthInput(gate.key, top, need, locked);
      else if (document.getElementById(id)) ElementRemove(id);
      tipButton(DEPTH_PLUS_LEFT, top, DEPTH_STEP_WIDTH, DEPTH_BUTTON_HEIGHT, `+${DEPTH_STEP}`, stepColor, "", "", locked || need >= MAX_GATE_DEPTH);
      drawLeftTextFit(`[${tierLabel(tierOf(need))}]`, DEPTH_TIER_TEXT_LEFT, top + DEPTH_BUTTON_HEIGHT / 2, DEPTH_TIER_TEXT_MAX, granted ? "Black" : "Gray", DROPDOWN_LABEL_SIZE);
      const chem = chems.get(CHEM_PREFIX + gate.key);
      if (chem) drawChemDropdown(chem, top, locked || !isChemicalToggleable(gate.key));
    });
    const summary = top0 + depthRowsHeight() + DEPTH_SUMMARY_GAP;
    tipButton(BOX_LEFT, summary, DEFAULTS_BUTTON_WIDTH, DEPTH_BUTTON_HEIGHT, "Reset to defaults", locked ? "#ddd" : "White", "", tip("Forget every depth you have changed"), locked);
    const here = isHypnotized() ? `You are ${depthLabel(Math.floor(currentDepth()))} right now.` : "You are not under.";
    drawLeftTextFit(here, BOX_LEFT + DEFAULTS_BUTTON_WIDTH + 40, summary + DEPTH_BUTTON_HEIGHT / 2, width - DEFAULTS_BUTTON_WIDTH - 40, "Gray", DROPDOWN_LABEL_SIZE);
    drawDropdowns(DEPTH_DROPDOWNS, summary + DEPTH_SUMMARY_HEIGHT, width);
  }
  function drawChemDropdown(row, top, locked) {
    let element = document.getElementById(row.id);
    if (!wholeInView(top, DEPTH_BUTTON_HEIGHT)) {
      if (element) ElementRemove(row.id);
      return;
    }
    if (!element) {
      element = ElementCreateDropdown(
        row.id,
        row.options.map((o) => o.label),
        function() {
          if (settingsLocked()) return;
          const picked = row.options[this.selectedIndex];
          if (picked) row.set(picked.key);
        }
      );
    }
    const index = row.options.findIndex((o) => o.key === row.get());
    if (index >= 0 && element.selectedIndex !== index) element.selectedIndex = index;
    element.disabled = locked;
    ElementPosition(row.id, CHEM_LEFT + CHEM_WIDTH / 2, top + DEPTH_BUTTON_HEIGHT / 2, CHEM_WIDTH, DEPTH_BUTTON_HEIGHT);
  }
  function drawDepthInput(key, top, need, locked) {
    const id = DEPTH_INPUT_PREFIX + key;
    let element = document.getElementById(id);
    if (!element) {
      element = ElementCreateInput(id, "number", String(need), 2);
      element.min = "0";
      element.max = String(MAX_GATE_DEPTH);
      element.inputMode = "numeric";
      element.addEventListener("blur", function(event) {
        if (settingsLocked()) return;
        ElementNumberInputBlur.call(this, event);
        const saved = setDepthOverride(key, Number(this.value));
        this.value = String(saved);
        log(`${key} now needs ${saved}`);
      });
      element.addEventListener("keydown", function(event) {
        if (event.key === "Enter") this.blur();
      });
    }
    if (document.activeElement !== element) element.value = element.defaultValue = String(need);
    element.disabled = locked;
    ElementPosition(id, DEPTH_INPUT_LEFT + DEPTH_INPUT_WIDTH / 2, top + DEPTH_BUTTON_HEIGHT / 2, DEPTH_INPUT_WIDTH, DEPTH_BUTTON_HEIGHT);
  }
  function removeDepthInputs() {
    for (const id of DEPTH_INPUT_IDS) if (document.getElementById(id)) ElementRemove(id);
  }
  function clickDepthGates(top0) {
    const summary = top0 + depthRowsHeight() + DEPTH_SUMMARY_GAP;
    const onReset = MouseIn(BOX_LEFT, summary, DEFAULTS_BUTTON_WIDTH, DEPTH_BUTTON_HEIGHT);
    for (let i = 0; i < DEPTH_GATES.length; i++) {
      const top = top0 + i * DEPTH_ROW_HEIGHT;
      const step = MouseIn(DEPTH_CTRL_LEFT, top, DEPTH_STEP_WIDTH, DEPTH_BUTTON_HEIGHT) ? -DEPTH_STEP : MouseIn(DEPTH_PLUS_LEFT, top, DEPTH_STEP_WIDTH, DEPTH_BUTTON_HEIGHT) ? DEPTH_STEP : 0;
      if (!step) continue;
      if (settingsLocked()) return true;
      const gate = DEPTH_GATES[i];
      const saved = setDepthOverride(gate.key, requiredDepth(gate.key) + step);
      log(`${gate.key} now needs ${saved}`);
      return true;
    }
    if (onReset) {
      if (settingsLocked()) return true;
      clearDepthOverrides();
      notifyLocal("Depth requirements reset to their defaults.");
      return true;
    }
    return false;
  }
  function notifyLocal(message) {
    log(message);
    tellPlayer(message);
  }
  function clickDataButton(index) {
    const name = DATA_BUTTONS[index];
    if (name === "Export") {
      const blob = exportSettings();
      navigator.clipboard?.writeText(blob).then(
        () => notifyLocal("Settings copied to clipboard. Keep it somewhere safe."),
        () => {
          notifyLocal("Could not reach the clipboard \u2014 copy the line below instead:");
          notifyLocal(blob);
        }
      );
      return;
    }
    if (name === "Import") {
      if (settingsLocked()) {
        notifyLocal(extremeLocked() ? extremeRefusal() : IMPORT_LOCKED_MESSAGE);
        return;
      }
      navigator.clipboard?.readText().then(
        (text2) => {
          if (settingsLocked()) {
            notifyLocal(extremeLocked() ? extremeRefusal() : IMPORT_LOCKED_MESSAGE);
            return;
          }
          const result = importSettings(text2);
          notifyLocal(result.ok ? `Imported: ${result.message}` : `Import failed: ${result.message}`);
        },
        () => notifyLocal("Could not read the clipboard \u2014 use /echs import <blob> instead.")
      );
      return;
    }
    if (Date.now() > resetArmedUntil) {
      resetArmedUntil = Date.now() + RESET_ARM_MS;
      notifyLocal("Click Reset again within 5 seconds to erase all trust, experience and settings.");
      return;
    }
    resetArmedUntil = 0;
    notifyLocal(resetSettings());
  }
  function dataBlockHeight() {
    return DATA_HEADING_HEIGHT + DATA_BUTTON_HEIGHT + ATTEMPT_CAPTION_GAP + ATTEMPT_CAPTION_HEIGHT + 10;
  }
  function drawDataBlock(top, width) {
    drawLeftTextFit("Your data:", BOX_LEFT, top + DATA_HEADING_HEIGHT / 2, DROPDOWN_LABEL_WIDTH, "Black", DROPDOWN_LABEL_SIZE);
    drawDataButtons(top + DATA_HEADING_HEIGHT);
    drawLeftTextWrap(
      "Export copies your settings to the clipboard; Import puts them back. Reset erases everything.",
      BOX_LEFT,
      top + DATA_HEADING_HEIGHT + DATA_BUTTON_HEIGHT + ATTEMPT_CAPTION_GAP + ATTEMPT_CAPTION_HEIGHT / 2,
      width,
      ATTEMPT_CAPTION_HEIGHT,
      "#555",
      CAPTION_SIZE,
      18
    );
  }
  function clickDataBlock(top) {
    for (let i = 0; i < DATA_BUTTONS.length; i++) {
      if (MouseIn(dataButtonLeft(i), top + DATA_HEADING_HEIGHT, DATA_BUTTON_WIDTH, DATA_BUTTON_HEIGHT)) {
        clickDataButton(i);
        return true;
      }
    }
    return false;
  }
  function drawDataButtons(top) {
    const armed = Date.now() < resetArmedUntil;
    const importLocked = settingsLocked();
    DATA_BUTTONS.forEach((name, i) => {
      const isReset = name === "Reset";
      const locked = name === "Import" && importLocked;
      tipButton(
        dataButtonLeft(i),
        top,
        DATA_BUTTON_WIDTH,
        DATA_BUTTON_HEIGHT,
        isReset && armed ? "Confirm?" : name,
        isReset ? armed ? "#ffb3b3" : "#ffe0e0" : locked ? "#ddd" : "White",
        "",
        !mouseInScroll(rowScroll) ? "" : isReset ? "Erases everything \u2014 asks once first" : locked ? lockedTip() : `${name} via clipboard`,
        locked
      );
    });
  }
  function tabDomIds(tabName) {
    switch (tabName) {
      case "Inductions":
        return INDUCTION_DROPDOWNS.map((d) => d.id);
      case "Trance Defaults":
        return [...TRANCE_DROPDOWNS.map((d) => d.id), PULSE_COLOR_ID, PULSE_HEX_ID];
      case "Triggers":
        return [...TRIGGER_DROPDOWNS.map((d) => d.id), DURATION_ID];
      case "General":
        return GENERAL_DROPDOWNS.map((d) => d.id);
      case "Stats":
        return [DECAY_ID, TRUST_SEARCH_ID];
      case "Depth":
        return [...DEPTH_INPUT_IDS, ...chemDropdowns().map((d) => d.id), ...DEPTH_DROPDOWNS.map((d) => d.id)];
      default:
        return [];
    }
  }
  function ownedControlIds() {
    return [...new Set(TABS2.flatMap((t) => tabDomIds(t.name)))];
  }
  function removeScopeControl() {
    for (const id of ownedControlIds()) if (document.getElementById(id)) ElementRemove(id);
  }
  function syncTabControls(tabName) {
    const keep = new Set(tabDomIds(tabName));
    for (const id of ownedControlIds()) if (!keep.has(id) && document.getElementById(id)) ElementRemove(id);
  }
  function drawDecayControl() {
    const locked = settingsLocked();
    drawLeftTextFit("Trust fades when you don't see someone:", BOX_LEFT, STAT_DECAY_Y, DROPDOWN_LABEL_WIDTH, locked ? "Gray" : "Black", DROPDOWN_LABEL_SIZE);
    let element = document.getElementById(DECAY_ID);
    if (!element) {
      element = ElementCreateDropdown(
        DECAY_ID,
        DECAY_RATES.map((r) => r.label),
        function() {
          setDecayRate(DECAY_RATES[this.selectedIndex]?.key ?? "never");
          log(`trust decay set to ${getDecayRate()}`);
        }
      );
    }
    const index = DECAY_RATES.findIndex((r) => r.key === getDecayRate());
    if (index >= 0 && element.selectedIndex !== index) element.selectedIndex = index;
    element.disabled = locked;
    ElementPosition(DECAY_ID, BOX_LEFT + DROPDOWN_LABEL_WIDTH + 20 + DROPDOWN_WIDTH / 2, STAT_DECAY_Y, DROPDOWN_WIDTH, DECAY_HEIGHT);
  }
  function layoutStats(count) {
    rowScroll.top = STAT_LIST_TOP;
    rowScroll.height = STAT_LIST_BOTTOM - STAT_LIST_TOP;
    rowScroll.content = count * STAT_LINE_HEIGHT + 8;
    rowScroll.step = STAT_LINE_HEIGHT;
    clampScroll(rowScroll);
  }
  function statRowY(slot) {
    return scrollY(rowScroll, 4 + slot * STAT_LINE_HEIGHT + STAT_LINE_HEIGHT / 2);
  }
  function statForgetTop(slot) {
    return statRowY(slot) - STAT_FORGET_HEIGHT / 2;
  }
  function statAccessLeft(index) {
    return STAT_ACCESS_LEFT + index * (STAT_ACCESS_WIDTH + STAT_ACCESS_GAP);
  }
  function clickStatAccess() {
    if (!mouseInScroll(rowScroll)) return false;
    const rows = trustStatRows(trustSearch);
    layoutStats(rows.length);
    for (let i = 0; i < rows.length; i++) {
      const li = ACCESS_LEVELS.findIndex((_, j) => MouseIn(statAccessLeft(j), statForgetTop(i), STAT_ACCESS_WIDTH, STAT_FORGET_HEIGHT));
      if (li < 0) continue;
      if (settingsLocked()) return true;
      const row = rows[i];
      const level2 = ACCESS_LEVELS[li];
      if (level2 === "blocked" && accessLevelOf(row.memberId) !== "blocked" && !(statBlockArmed === row.memberId && Date.now() < statBlockArmedUntil)) {
        statBlockArmed = row.memberId;
        statBlockArmedUntil = Date.now() + CLEAR_ALL_ARM_MS;
        return true;
      }
      statBlockArmed = 0;
      notifyLocal(changeAccess(row.memberId, row.name.replace(/\s*\(#\d+\)$/, ""), level2));
      return true;
    }
    return false;
  }
  function clickStatForget() {
    if (!mouseInScroll(rowScroll)) return false;
    const rows = trustStatRows(trustSearch);
    layoutStats(rows.length);
    const slot = rows.findIndex((_, i) => MouseIn(STAT_FORGET_LEFT, statForgetTop(i), STAT_FORGET_WIDTH, STAT_FORGET_HEIGHT));
    if (slot < 0) return false;
    if (settingsLocked()) return true;
    const row = rows[slot];
    if (statForgetArmed === row.memberId && Date.now() < statForgetArmedUntil) {
      statForgetArmed = 0;
      forgetTrust(row.memberId);
      notifyLocal(`Forgot ${row.name}.`);
      return true;
    }
    statForgetArmed = row.memberId;
    statForgetArmedUntil = Date.now() + CLEAR_ALL_ARM_MS;
    return true;
  }
  function removeTrustSearch() {
    if (document.getElementById(TRUST_SEARCH_ID)) ElementRemove(TRUST_SEARCH_ID);
  }
  function drawTrustSearch() {
    drawLeftTextFit("Find:", TRUST_SEARCH_LABEL_X, STAT_HEADER_Y, TRUST_SEARCH_LEFT - TRUST_SEARCH_LABEL_X - 10, "Black");
    let element = document.getElementById(TRUST_SEARCH_ID);
    if (!element) {
      element = ElementCreateInput(TRUST_SEARCH_ID, "text", trustSearch, 40);
      element.placeholder = "Name or number";
      element.addEventListener("input", function() {
        trustSearch = this.value;
        rowScroll.offset = 0;
        statForgetArmed = 0;
      });
    }
    ElementPosition(TRUST_SEARCH_ID, TRUST_SEARCH_LEFT + TRUST_SEARCH_WIDTH / 2, STAT_HEADER_Y, TRUST_SEARCH_WIDTH, TRUST_SEARCH_HEIGHT);
  }
  function usingSinceText(at) {
    const d = new Date(at);
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
  }
  function drawStats() {
    const line = (y, name, value, detail, color = "Black", detailMax = STAT_DETAIL_MAX) => {
      drawLeftTextFit(name, STAT_NAME_X, y, STAT_NAME_MAX, color);
      if (value) drawLeftText(value, STAT_VALUE_X, y, color);
      if (detail) drawLeftTextFit(detail, STAT_DETAIL_X, y, detailMax, "Gray");
    };
    drawDecayControl();
    if (extremeLocked()) {
      removeTrustSearch();
      drawLeftTextFit("Your Extreme lock hides these numbers until it ends.", STAT_NAME_X, STAT_FIRST_ROW_Y, PANEL_LEFT + PANEL_WIDTH - STAT_NAME_X - 40, "Gray");
      return;
    }
    line(STAT_EXPERIENCE_Y, "Experience", experienceValue().toFixed(1), `${rawExperience().toFixed(2)} from inductions \xB7 using ECHS since ${usingSinceText(getUsingSince())}`, "Black", STAT_FORGET_LEFT + STAT_FORGET_WIDTH - STAT_DETAIL_X);
    const listed = trustStatRows(trustSearch).length;
    const anyone = trustStatRows().length > 0;
    line(STAT_HEADER_Y, anyone ? `Trust \xB7 ${listed} ${listed === 1 ? "person" : "people"}` : "Trust", "", "", "Gray");
    if (anyone) {
      drawLeftTextFit("value", STAT_VALUE_X, STAT_HEADER_Y, STAT_DETAIL_X - STAT_VALUE_X - 8, "Gray");
      drawLeftTextFit("detail", STAT_DETAIL_X, STAT_HEADER_Y, STAT_DETAIL_MAX, "Gray");
    }
    if (!trustStatRows().length) {
      removeTrustSearch();
      drawLeftText("Nobody yet \u2014 trust builds from conversation in the same room.", STAT_NAME_X, STAT_FIRST_ROW_Y, "Gray");
      return;
    }
    drawTrustSearch();
    const rows = trustStatRows(trustSearch);
    if (!rows.length) {
      drawLeftTextFit(`Nobody here matches "${trustSearch.trim()}".`, STAT_NAME_X, STAT_FIRST_ROW_Y, PANEL_LEFT + PANEL_WIDTH - STAT_NAME_X - 40, "Gray");
      return;
    }
    const locked = settingsLocked();
    layoutStats(rows.length);
    drawScrollArea(rowScroll, () => {
      rows.forEach((row, i) => {
        const y = statRowY(i);
        if (!scrollShows(rowScroll, y - STAT_LINE_HEIGHT / 2, STAT_LINE_HEIGHT)) return;
        line(y, row.name, row.trust, row.detail);
        const level2 = accessLevelOf(row.memberId);
        ACCESS_LEVELS.forEach((l, j) => {
          const blockArmed = l === "blocked" && statBlockArmed === row.memberId && Date.now() < statBlockArmedUntil;
          tipButton(
            statAccessLeft(j),
            statForgetTop(i),
            STAT_ACCESS_WIDTH,
            STAT_FORGET_HEIGHT,
            blockArmed ? "Sure?" : ACCESS_LABELS[l],
            locked ? "#ddd" : blockArmed ? "#ffb3b3" : level2 === l ? STAT_ACCESS_COLORS[l] : "White",
            "",
            !mouseInScroll(rowScroll) ? "" : locked ? lockedTip() : blockArmed ? "Click again to block them. Anything they planted in you is forgotten." : `${ACCESS_LABELS[l]}${level2 === l ? " (now)" : ""}: they ${l === "normal" ? "get what your usual settings allow" : ACCESS_WORDS[l]}`,
            locked
          );
        });
        const armed = statForgetArmed === row.memberId && Date.now() < statForgetArmedUntil;
        tipButton(
          STAT_FORGET_LEFT,
          statForgetTop(i),
          STAT_FORGET_WIDTH,
          STAT_FORGET_HEIGHT,
          armed ? "Sure?" : "[x]",
          locked ? "#ddd" : armed ? "#ffb3b3" : "White",
          "",
          !mouseInScroll(rowScroll) ? "" : locked ? lockedTip() : armed ? "Click again to delete this person's trust. It cannot be undone." : "Forget this person: deletes their trust",
          locked
        );
      });
    });
    rowsDrawnAt = Date.now();
  }
  function layoutRows(tab2) {
    rowScroll.step = ROW_SPACING;
    rowScroll.top = ROWS_TOP + (tab2.fixedRows?.length ? FIXED_BAND : 0);
    rowScroll.height = (tab2.rowsBottom ?? PANEL_TOP + PANEL_HEIGHT - ROWS_FLOOR_GAP) - rowScroll.top;
    rowScroll.content = ROWS_PAD + itemsHeight(tab2.rows ?? [], (tab2.rows ?? []).length) + (tab2.scrollExtra?.height() ?? 0);
    clampScroll(rowScroll);
  }
  function itemsHeight(items, count) {
    let h = 0;
    for (let i = 0; i < count; i++) h += isHeading(items[i]) ? HEADING_SPACING : ROW_SPACING;
    return h;
  }
  function rowTop(tab2, index) {
    return scrollY(rowScroll, ROWS_PAD + itemsHeight(tab2.rows ?? [], index));
  }
  function scrollExtraTop(tab2) {
    return rowTop(tab2, tab2.rows?.length ?? 0);
  }
  function fixedLeft(i) {
    return BOX_LEFT + i * FIXED_COLUMN;
  }
  function onSettingsWheel(event) {
    if (Date.now() - rowsDrawnAt > ROWS_ON_SCREEN_MS) return;
    if (!scrollNeeded(rowScroll) || !mouseInScroll(rowScroll) || !event.deltaY) return;
    scrollBy(rowScroll, Math.sign(event.deltaY) * rowScroll.step);
  }
  function attachWheel() {
    try {
      MainCanvas.canvas.addEventListener("wheel", onSettingsWheel);
    } catch (e) {
      warn("settings: could not listen for the mouse wheel; use the scroll arrows", e);
    }
  }
  function detachWheel() {
    try {
      MainCanvas.canvas.removeEventListener("wheel", onSettingsWheel);
    } catch {
    }
  }
  function settingsLocked() {
    return ownLocked() || keyLocked();
  }
  function ownLocked() {
    return getFeatures().lockedWhileHypnotized && isSessionLive() || extremeLocked();
  }
  function fixedRowLocked(key, next) {
    if (!settingsLocked()) return false;
    return !(key === "hypnoEnabled" && !next && !ownLocked());
  }
  function lockedTip() {
    return extremeLocked() ? extremeRefusal() : keyLocked() ? keyLockRefusal() : "Locked until this session ends";
  }
  function drawRenewalPrompt() {
    const p = renewalPrompt();
    if (!p) return;
    DrawText(`Erotic Chat Hypnosis Suite (ECHS) v${"1.24.1"}${RELEASE_SUFFIX} \u2014 Extreme`, MainCanvasWidth / 2, TITLE_Y, "Black");
    tipButton(BACK_LEFT, BACK_TOP, BACK_SIZE, BACK_SIZE, "", "White", "Icons/Exit.png", "Decide later (your settings stay read-only)");
    DrawRect(PANEL_LEFT, PANEL_TOP, PANEL_WIDTH, PANEL_HEIGHT, "White");
    DrawEmptyRect(PANEL_LEFT, PANEL_TOP, PANEL_WIDTH, PANEL_HEIGHT, "Black", 3);
    drawLeftTextWrap(p.title, PANEL_LEFT + 60, PANEL_TOP + 120, PANEL_WIDTH - 120, 120, "Black");
    drawLeftTextWrap(
      "Either way, nothing in your settings changes now. Renewing keeps them read-only; unlocking makes them editable again.",
      PANEL_LEFT + 60,
      PANEL_TOP + 250,
      PANEL_WIDTH - 120,
      90,
      "#555"
    );
    DrawButton(RENEW_LEFT, RENEW_TOP, RENEW_WIDTH, RENEW_HEIGHT, p.unlock, "White", "", "");
    DrawButton(RENEW_LEFT + RENEW_WIDTH + RENEW_GAP, RENEW_TOP, RENEW_WIDTH, RENEW_HEIGHT, p.renew, "#ffe0e0", "", "");
  }
  function clickRenewal(renew) {
    const said = answerRenewal(renew);
    notifyLocal(said);
    return said;
  }
  function clickRenewalPrompt() {
    if (MouseIn(BACK_LEFT, BACK_TOP, BACK_SIZE, BACK_SIZE)) {
      PreferenceSubscreenExtensionsClear();
    } else if (MouseIn(RENEW_LEFT, RENEW_TOP, RENEW_WIDTH, RENEW_HEIGHT)) {
      clickRenewal(false);
    } else if (MouseIn(RENEW_LEFT + RENEW_WIDTH + RENEW_GAP, RENEW_TOP, RENEW_WIDTH, RENEW_HEIGHT)) {
      clickRenewal(true);
    }
  }
  async function openHelpScreen() {
    return enterSettings(true);
  }
  async function openSettingsScreen() {
    return enterSettings(false);
  }
  async function enterSettings(withHelp) {
    try {
      if (typeof PreferenceOpenSubscreen !== "function" || typeof PreferenceExtensionsSettings === "undefined") {
        return false;
      }
      await PreferenceOpenSubscreen("Extensions");
      const screen = PreferenceExtensionsSettings[EXTENSION_ID];
      if (!screen) return false;
      PreferenceExtensionsCurrent = screen;
      if (typeof ElementWrap === "function" && typeof PreferenceIDs !== "undefined") {
        ElementWrap(PreferenceIDs.subscreen)?.toggleAttribute("hidden", true);
      }
      screen.load?.();
      if (withHelp) openHelp();
      return true;
    } catch {
      return false;
    }
  }
  function runSettings() {
    rowsDrawnAt = 0;
    if (isHelpOpen()) {
      removeScopeControl();
      drawHelp("Erotic Chat Hypnosis Suite (ECHS) \u2014 help");
      return;
    }
    if (extremeExpired()) {
      removeScopeControl();
      drawRenewalPrompt();
      return;
    }
    if (shouldShowWizard() && !settingsLocked()) {
      removeScopeControl();
      tipButton(BACK_LEFT, BACK_TOP, BACK_SIZE, BACK_SIZE, "", "White", "Icons/Exit.png", "Exit");
      drawWizard();
      return;
    }
    DrawText(`Erotic Chat Hypnosis Suite (ECHS) v${"1.24.1"}${RELEASE_SUFFIX} \u2014 settings`, MainCanvasWidth / 2, TITLE_Y, "Black");
    tipButton(BACK_LEFT, BACK_TOP, BACK_SIZE, BACK_SIZE, "", "White", "Icons/Exit.png", "Exit");
    tipButton(HELP_LEFT2, HELP_TOP2, HELP_SIZE, HELP_SIZE, "?", "White", "", "How this add-on works");
    if (!settingsLocked()) {
      tipButton(SETUP_LEFT, HELP_TOP2, SETUP_WIDTH, HELP_SIZE, "Setup", "White", "", "Run the setup again");
    }
    const tabs = visibleTabs();
    if (activeTab2 >= tabs.length) activeTab2 = 0;
    drawTabsAndPanel(tabs.map((t) => t.name), activeTab2);
    const tab2 = tabs[activeTab2];
    const locked = settingsLocked();
    if (locked) {
      DrawRect(BOX_LEFT - 20, BLURB_Y - 24, PANEL_LEFT + PANEL_WIDTH - BOX_LEFT, 48, LOCK_BANNER_BACK);
      drawLeftTextFit(
        extremeLocked() ? extremeBannerText() : keyLocked() && !ownLocked() ? keyLockBannerText() : "Read-only: locked while someone is working on you, until the session ends. /echs safeword always works.",
        BOX_LEFT,
        BLURB_Y,
        PANEL_LEFT + PANEL_WIDTH - BOX_LEFT - 40,
        LOCK_BANNER_TEXT
      );
    } else {
      drawLeftTextWrap(tab2.blurb, BOX_LEFT, BLURB_Y - 3, PANEL_LEFT + PANEL_WIDTH - BOX_LEFT - 40, BLURB_HEIGHT, "Gray", 26, 20);
    }
    syncTabControls(tab2.name);
    if (tab2.render) {
      tab2.render();
      return;
    }
    const features = getFeatures();
    const rows = tab2.rows ?? [];
    layoutRows(tab2);
    const contentWidth = scrollContentWidth(rowScroll);
    (tab2.fixedRows ?? []).forEach((row, i) => {
      const left = fixedLeft(i);
      DrawCheckbox(left, ROWS_TOP, BOX_SIZE, BOX_SIZE, "", features[row.key], locked);
      if (row.tip) tipArea(left, ROWS_TOP, FIXED_COLUMN - 20, BOX_SIZE, row.tip);
      drawLeftTextFit(row.label, left + BOX_SIZE + 20, ROWS_TOP + 26, FIXED_COLUMN - BOX_SIZE - 40, locked ? "Gray" : "Black");
    });
    drawScrollArea(rowScroll, () => {
      rows.forEach((item2, i) => {
        const top = rowTop(tab2, i);
        if (isHeading(item2)) {
          if (scrollShows(rowScroll, top, HEADING_SPACING)) {
            drawLeftTextFit(item2.heading, BOX_LEFT, top + HEADING_SPACING / 2, contentWidth, "#555");
          }
          return;
        }
        if (!scrollShows(rowScroll, top, BOX_SIZE)) return;
        const left = item2.needs ? BOX_LEFT + INDENT : BOX_LEFT;
        const inert = locked || !!item2.needs && !features[item2.needs];
        DrawCheckbox(left, top, BOX_SIZE, BOX_SIZE, "", features[item2.key], inert);
        if (item2.tip && mouseInScroll(rowScroll)) tipArea(left, top, Math.min(contentWidth - (left - BOX_LEFT), BOX_SIZE + 20 + 640), BOX_SIZE, item2.tip);
        drawLeftTextFit(item2.label, left + BOX_SIZE + 20, top + 26, contentWidth - (left - BOX_LEFT) - BOX_SIZE - 20, inert ? "Gray" : "Black");
      });
      const extra = tab2.scrollExtra;
      if (extra) {
        const top = scrollExtraTop(tab2);
        if (scrollShows(rowScroll, top, extra.height())) extra.draw(top, contentWidth);
        else extra.hide?.();
      }
    });
    rowsDrawnAt = Date.now();
    tab2.extra?.();
  }
  function installMenu() {
    PreferenceRegisterExtensionSetting({
      Identifier: EXTENSION_ID,
      ButtonText: EXTENSION_BUTTON_TEXT,
      // Our spiral icon beside the label in Preferences > Extensions (icon.ts). Undefined
      // if it could not be built, which BC accepts — the entry then shows text only.
      Image: SPIRAL_ICON,
      // Always open on the first tab — coming back to a screen part-way through a
      // previous visit's navigation is disorienting.
      load: () => {
        activeTab2 = 0;
        trustSearch = "";
        statForgetArmed = 0;
        plantedPage = 0;
        plantedDetail = 0;
        clearAllArmedUntil = 0;
        rowScroll.offset = 0;
        attachWheel();
        removeScopeControl();
        closeHelp();
      },
      // Every path ends in flushTip, so the hover tip a button queued is drawn last, on top — and
      // any DOM control under it steps aside, since canvas cannot draw over one (DW: the page-3
      // "earned only" tip went under the v0.98.0 number boxes).
      run: () => {
        try {
          runSettings();
        } finally {
          clearTipOverlap(flushTip(), ownedControlIds());
        }
      },
      click: () => {
        if (extremeExpired()) {
          clickRenewalPrompt();
          return;
        }
        if (shouldShowWizard() && !settingsLocked()) {
          if (MouseIn(BACK_LEFT, BACK_TOP, BACK_SIZE, BACK_SIZE)) {
            PreferenceSubscreenExtensionsClear();
            return;
          }
          clickWizard();
          return;
        }
        if (isHelpOpen()) {
          clickHelp();
          return;
        }
        if (!settingsLocked() && MouseIn(SETUP_LEFT, HELP_TOP2, SETUP_WIDTH, HELP_SIZE)) {
          startWizard();
          return;
        }
        if (MouseIn(HELP_LEFT2, HELP_TOP2, HELP_SIZE, HELP_SIZE)) {
          removeScopeControl();
          openHelp();
          return;
        }
        if (MouseIn(BACK_LEFT, BACK_TOP, BACK_SIZE, BACK_SIZE)) {
          PreferenceSubscreenExtensionsClear();
          return;
        }
        const tabs = visibleTabs();
        const hitTab = tabHitIndex(tabs.length);
        if (hitTab !== null) {
          activeTab2 = hitTab;
          plantedDetail = 0;
          clearAllArmedUntil = 0;
          rowScroll.offset = 0;
          removeScopeControl();
          return;
        }
        const tab2 = tabs[activeTab2];
        if (tab2.rows) {
          layoutRows(tab2);
          if (clickScrollBar(rowScroll)) return;
        }
        const fixed = (tab2.fixedRows ?? []).find((_, i) => MouseIn(fixedLeft(i), ROWS_TOP, BOX_SIZE, BOX_SIZE));
        if (fixed) {
          const next = !getFeatures()[fixed.key];
          if (fixedRowLocked(fixed.key, next)) return;
          setFeature(fixed.key, next);
          onToggle(fixed.key, next);
          log(`${fixed.key} set to ${next}`);
          return;
        }
        if (tab2.clickExtra?.()) return;
        if (tabs[activeTab2].render) {
          if (tab2.name === "Stats" && !extremeLocked()) {
            layoutStats(trustStatRows(trustSearch).length);
            if (clickScrollBar(rowScroll)) return;
            if (clickStatAccess()) return;
            if (clickStatForget()) return;
          }
          return;
        }
        if (!mouseInScroll(rowScroll)) return;
        if (tab2.scrollExtra?.click(scrollExtraTop(tab2))) return;
        if (settingsLocked()) return;
        const features = getFeatures();
        const clickRows = tab2.rows ?? [];
        clickRows.forEach((item2, i) => {
          if (isHeading(item2)) return;
          if (item2.needs && !features[item2.needs]) return;
          const left = item2.needs ? BOX_LEFT + INDENT : BOX_LEFT;
          if (MouseIn(left, rowTop(tab2, i), BOX_SIZE, BOX_SIZE)) {
            const next = !features[item2.key];
            setFeature(item2.key, next);
            onToggle(item2.key, next);
            log(`${item2.key} set to ${next}`);
          }
        });
      },
      // Both exit paths matter: exit() for our own back button, unload() for BC tearing
      // the screen down some other way. Missing either leaves the dropdown floating.
      // Both exit paths also close help: it is a module-level flag shared with the remote
      // panel, so leaving it set would greet the next screen with a help page.
      unload: () => {
        removeScopeControl();
        closeHelp();
        detachWheel();
      },
      exit: () => {
        removeScopeControl();
        closeHelp();
        detachWheel();
        announceIfChanged();
        return true;
      }
    });
  }
  function onToggle(key, enabled) {
    switch (key) {
      case "hypnoEnabled":
        if (!enabled) hardFloorStop();
        break;
      case "movementRestriction":
        if (!enabled) removeEffect("Freeze");
        break;
      case "clothingRestriction":
        if (!enabled) removeEffect("BlockWardrobe");
        break;
      case "postureControl":
        if (!enabled) {
          clearSuggestedPose();
          clearFace();
        }
        break;
      case "speechRestriction":
      case "tranceCannotSpeak":
        if (!enabled) setSpeechBlocked(false);
        break;
      case "tranceCannotMove":
        if (!enabled) removeEffect("Freeze");
        break;
      // Unticked mid-trance: the hold she is in eases to the ordinary one. Ticking it waits for the next trance.
      case "tranceNoOneMoves":
        if (!enabled) setHoldFully(false);
        break;
      case "tranceScreenFade":
        if (!enabled) setScreenFade(0);
        break;
      case "selfTouchControl":
        if (!enabled) clearSelfTouchBlocks();
        break;
      case "hearingControl":
        if (!enabled) {
          setHearing(null);
          setVeiled(null);
        }
        break;
      case "sightControl":
        if (!enabled) setSight(0);
        break;
      case "suppressClothing":
        if (!enabled) setSuppressed("clothing", false);
        break;
      case "suppressBondage":
        if (!enabled) setSuppressed("bondage", false);
        break;
      case "suppressActivities":
        if (!enabled) setSuppressed("activity", false);
        break;
      case "arousalControl":
        if (!enabled) {
          setNumb(false);
          clearOrgasmDenial();
        }
        break;
      case "illusionControl":
        if (!enabled) clearIllusion();
        break;
      case "lockedWhileHypnotized":
        break;
    }
  }
  var TABS2, REMOTE_TABS, activeTab2, HELP_LEFT2, SETUP_WIDTH, SETUP_LEFT, HELP_TOP2, HELP_SIZE, BOX_LEFT, BOX_SIZE, ROW_SPACING, STAT_NAME_X, STAT_VALUE_X, STAT_DETAIL_X, STAT_NAME_MAX, STAT_LINE_HEIGHT, STAT_EXPERIENCE_Y, STAT_HEADER_Y, STAT_LIST_TOP, STAT_LIST_BOTTOM, STAT_FIRST_ROW_Y, STAT_DECAY_Y, PAGE_BUTTON_WIDTH2, PAGE_BUTTON_HEIGHT2, PAGE_PREV_LEFT2, PAGE_NEXT_LEFT2, TRUST_SEARCH_ID, TRUST_SEARCH_LABEL_X, TRUST_SEARCH_LEFT, TRUST_SEARCH_WIDTH, TRUST_SEARCH_HEIGHT, STAT_FORGET_WIDTH, STAT_FORGET_HEIGHT, STAT_FORGET_LEFT, STAT_ACCESS_WIDTH, STAT_ACCESS_GAP, STAT_ACCESS_LEFT, STAT_ACCESS_COLORS, STAT_DETAIL_MAX, statBlockArmed, statBlockArmedUntil, trustSearch, statForgetArmed, statForgetArmedUntil, DATA_BUTTON_WIDTH, DATA_BUTTON_HEIGHT, DATA_BUTTON_GAP, DATA_BUTTONS, resetArmedUntil, RESET_ARM_MS, PLANTED_ROW_TOP, PLANTED_ROW_STEP, PLANTED_ROW_HEIGHT, PLANTED_ROWS_PER_PAGE, PLANTED_BUTTON_WIDTH, PLANTED_PURGE_LEFT, PLANTED_DETAILS_LEFT, PLANTED_TEXT_MAX, PLANTED_PAGE_TOP, CLEAR_ALL_TOP, CLEAR_ALL_WIDTH, CLEAR_ALL_HEIGHT, CLEAR_ALL_NOTE_X, CLEAR_ALL_NOTE_WIDTH, DETAIL_PURGE_LEFT, plantedPage, plantedDetail, clearAllArmedUntil, CLEAR_ALL_ARM_MS, ATTEMPT_BUTTON_HEIGHT, ATTEMPT_CAPTION_HEIGHT, ATTEMPT_CAPTION_GAP, SCREEN_EFFECT_ID, TRANCE_EYES_ID, TRANCE_EYE_COLOR_ID, DROPDOWN_LABEL_WIDTH, DROPDOWN_WIDTH, DROPDOWN_LABEL_SIZE, CAPTION_SIZE, TRANCE_DROPDOWNS, PULSE_COLOR_ID, PULSE_COLOR_DROPDOWN, MODERATE_TABS, FULL_ONLY_TABS, GENERAL_DROPDOWNS, PULSE_HEX_ID, PULSE_HEX_LABEL_WIDTH, PULSE_HEX_WIDTH, PULSE_SWATCH_SIZE, pulseHexError, CYCLE_GAP, TOY_SCOPE_ID, INDUCTION_DROPDOWNS, SCOPE_ID, LIFESPAN_ID, TRIGGER_DECAY_ID, DURATION_ID, DURATION_WIDTH, TRIGGER_DROPDOWNS, DEPTH_ROW_HEIGHT, DEPTH_CTRL_LEFT, DEPTH_LABEL_MAX, DEPTH_STEP_WIDTH, DEPTH_STEP, DEPTH_INPUT_LEFT, DEPTH_INPUT_WIDTH, DEPTH_PLUS_LEFT, DEPTH_TIER_TEXT_LEFT, DEPTH_TIER_TEXT_MAX, DEPTH_BUTTON_HEIGHT, CHEM_LEFT, CHEM_WIDTH, CHEM_PREFIX, DEPTH_INPUT_PREFIX, DEPTH_INPUT_IDS, DEPTH_SUMMARY_GAP, DEPTH_SUMMARY_HEIGHT, DEFAULTS_BUTTON_WIDTH, DEPTH_DROPDOWNS, IMPORT_LOCKED_MESSAGE, DATA_HEADING_HEIGHT, DECAY_ID, DECAY_HEIGHT, ROWS_TOP, BLURB_HEIGHT, HEADING_SPACING, FIXED_BAND, FIXED_COLUMN, INDENT, ROWS_PAD, ROWS_FLOOR_GAP, rowScroll, rowsDrawnAt, ROWS_ON_SCREEN_MS, LOCK_BANNER_BACK, LOCK_BANNER_TEXT, RENEW_LEFT, RENEW_TOP, RENEW_WIDTH, RENEW_HEIGHT, RENEW_GAP, EXTENSION_ID, EXTENSION_BUTTON_TEXT;
  var init_menu = __esm({
    "src/menu.ts"() {
      init_log();
      init_icon();
      init_badge();
      init_notify();
      init_effects();
      init_storage();
      init_access();
      init_storage();
      init_suppression();
      init_selftouch();
      init_arousal();
      init_illusion();
      init_trust();
      init_triggers();
      init_voice();
      init_session();
      init_eyes();
      init_face();
      init_depth();
      init_help();
      init_wizard();
      init_extreme();
      init_keylock();
      init_panel();
      TABS2 = [
        {
          name: "Permissions",
          blurb: "What others may do to you. All off by default. Triggers are persistent and outlive the session.",
          // v0.100.0 (job3.md): the master switch and the lock held at the top, always in view, and the
          // rest grouped under headings. How inductions reach you moved to its own tab.
          fixedRows: [
            { key: "hypnoEnabled", label: "Hypnosis Enabled", tip: "The master switch. Off: nobody can hypnotize you, and a trance on you now ends, the same as the safeword." },
            { key: "lockedWhileHypnotized", label: "Lock settings while a session is on you", tip: "While a session is on you, this screen is read-only until it ends. /echs safeword always works." }
          ],
          rows: [
            { heading: "Body" },
            { key: "movementRestriction", label: "Movement Restriction", tip: "Lets you be held still: you cannot change your own pose, leave the room or walk on a map. Others can still adjust you." },
            { key: "postureControl", label: "Posture Control", tip: "Lets them pose you: kneel, stand, all fours, lie down, arm poses. Also your face: eyes closed, mouth open, a smile, a blush." },
            { key: "followControl", label: "Follow / Leash", tip: `"Follow me": you stay at their side, across room changes, on Bondage Club's own leash. Needs your BC setting that lets others leash you.` },
            { key: "clothingRestriction", label: "Clothing Restriction", tip: "Locks you out of the wardrobe while you are under." },
            { key: "undressControl", label: "Undressing", tip: 'Lets them have you take clothes off ("take something off", "strip").' },
            { heading: "Voice & senses" },
            { key: "speechRestriction", label: "Speech Restriction", tip: '"You cannot speak": mutes your room chat. Slash commands always get through.' },
            { key: "forcedSpeech", label: "Made to Speak (a trigger says words for you)", tip: `A planted trigger can make you say words aloud in the room ("you will say 'I obey'"). A gag still garbles them.` },
            { key: "hearingControl", label: "Hearing (hear only one voice, or only your name)", tip: '"You hear only my voice", or only lines with your name in them. Emotes and (out of character) text still get through.' },
            { key: "sightControl", label: "Sight (dimmed, very dark, or blind)", tip: "Dimmed, very dark, or blind: Bondage Club's own blindness, capped by your BC sensory settings. Nobody else sees a change." },
            { heading: "Touch & arousal" },
            { key: "selfTouchControl", label: "Self-Touch Control", tip: '"You cannot touch yourself": blocks your own touches on yourself.' },
            { key: "compelActivity", label: "Made to Act (touch yourself on command)", tip: 'Lets them have you act on yourself on command ("touch your breasts").' },
            { key: "compelTouchOthers", label: "Made to Touch Others", needs: "compelActivity", tip: 'Lets them aim those commands at someone else in the room ("kiss Rei"). Not needed for the hypnotist themselves.' },
            { key: "arousalControl", label: "Arousal & Orgasm", tip: "Arousal raised or lowered, orgasm denied or forced, and numbness." },
            { heading: "Mind" },
            { key: "illusionControl", label: "Illusions (you see yourself otherwise)", tip: "Your own screen shows you otherwise than you are: still in clothes you were stripped of, naked while dressed, or tied up while free. Nobody else sees it." }
          ]
        },
        {
          // v0.100.0 (job3.md §2A): how someone gets you under, out of the Permissions list where these
          // sat at the bottom, three screens down. "Sink deeper" came from the Depth tab.
          name: "Inductions",
          blurb: "How someone gets you under: how many tries they get, whether you are asked, and how deep they can take you.",
          rows: [],
          scrollExtra: dropdownsExtra(() => INDUCTION_DROPDOWNS)
        },
        {
          name: "Trance Defaults",
          blurb: "What being under is like, and what the room sees of it. On by default \u2014 this is the trance itself, not something granted.",
          rows: [
            { key: "tranceCannotMove", label: "Cannot Move" },
            { key: "tranceNoOneMoves", label: "...and no one else can move you either", needs: "tranceCannotMove" },
            { key: "tranceCannotSpeak", label: "Cannot Speak" },
            { key: "blockOOC", label: "Silence OOC too (text in parentheses)" },
            { key: "tranceClothingFreeze", label: "Clothes Look Unchanged" },
            { key: "roomSeesReactions", label: "Others See Your Reactions" }
          ],
          scrollExtra: {
            // The screen effect and the eyes (v1.9.1, v1.10.0), then the pulse colour. Where others'
            // icons go and the popup moved to General (v1.16.37).
            height: () => tranceDropdownsHeight() + pulseControlsHeight(),
            draw: (top, width) => {
              drawDropdowns(TRANCE_DROPDOWNS, top, width);
              drawPulseControls(top + tranceDropdownsHeight(), width);
            },
            click: () => false,
            hide: () => {
              removePulseHexInput();
              removeDropdowns(TRANCE_DROPDOWNS);
            }
          }
        },
        {
          name: "Awareness",
          blurb: "What you can be made unaware of. Hides the chat message only: your own screen still shows the truth (that is Illusions), and arousal still applies.",
          rows: [
            { key: "suppressClothing", label: "Clothing Changes" },
            { key: "suppressBondage", label: "Bondage Changes" },
            { key: "suppressActivities", label: "Touches / Activities" },
            { key: "suppressTriggerSetup", label: "Trigger setup (hide what is planted)" }
          ]
        },
        {
          // Triggers earned their own tab once there were three settings for them — a
          // permission, a scope and a duration. DW asked where the duration belonged, and
          // the honest answer was "nowhere yet".
          name: "Triggers",
          blurb: "Things that outlast the session. Both need a Deep trance by default, on earned depth \u2014 though the Depth tab can let arousal reach them, at the price of fading fast.",
          rows: [
            { key: "triggerControl", label: "Allow triggers to be planted in you" },
            { key: "carryForward", label: "Suggestions that outlive the trance" },
            { key: "selfTrigger", label: "You can fire your own triggers" },
            { key: "showTriggerWords", label: "Show trigger words when you list them" },
            { key: "strictTriggerMatch", label: "Triggers fire only on whole words" }
          ],
          // v1.16.37 (review F8): one scrolling page. The tick boxes had a box about four rows tall, the
          // fifth cut through by the label of the dropdowns fixed under it. Who else may fire them, the
          // longest a new one lasts, how long a fired one lasts, fading, drops, and her own list.
          scrollExtra: {
            height: () => (TRIGGER_DROPDOWNS.length + 1) * dropdownSlot(),
            draw: (top, width) => {
              drawDropdowns(TRIGGER_DROPDOWNS.slice(0, 2), top, width);
              drawDurationControl(top + 2 * dropdownSlot(), width);
              drawDropdowns(TRIGGER_DROPDOWNS.slice(2), top + 3 * dropdownSlot(), width);
            },
            click: () => false,
            hide: () => {
              removeDropdowns(TRIGGER_DROPDOWNS);
              if (document.getElementById(DURATION_ID)) ElementRemove(DURATION_ID);
            }
          }
        },
        {
          // The trigger inspector (v0.88.0, design.md "Trigger Overhaul", decisions 7-9). A tab of its
          // own because it is a LIST, which grows, and the Triggers tab is already full of controls.
          name: "Planted",
          blurb: "Triggers planted in you. Details shows what one does; Forget gets rid of it for good.",
          render: drawPlanted,
          clickExtra: clickPlanted
        },
        {
          // Depth earned its own tab rather than a column beside the permissions: thirteen
          // features times a tier control is more than the Permissions tab can carry, and the
          // two questions are genuinely different anyway. The checkbox asks "may they ever";
          // this asks "how far under do I have to be first".
          name: "Depth",
          blurb: "How deep you must be before each thing can reach you. The checkbox still has to be on.",
          // v1.16.37 (review F8): scrolls like every other tab; it used Prev/Next pages.
          rows: [],
          scrollExtra: {
            height: depthHeight,
            draw: drawDepthGates,
            click: clickDepthGates,
            hide: () => {
              removeDepthInputs();
              removeDropdowns([...DEPTH_DROPDOWNS, ...chemDropdowns()]);
            }
          }
        },
        {
          name: "Stats",
          blurb: "Trust and experience. Counts are shown because they are what is actually stored.",
          render: drawStats
        },
        // v1.16.37 (review F8, DW): how ECHS behaves for you, moved off Trance Defaults, which is about
        // the trance. Last in the column (DW). Keyholders reach it with full keys only (DW).
        {
          name: "General",
          blurb: "How ECHS behaves for you: a safety net, what you see, and what others see of you. Only a full keyholder can change these.",
          rows: [
            { key: "releaseOnDisconnect", label: "Release everything if you disconnect" },
            { key: "commandPulse", label: "Pulse when a command lands or a trigger fires" },
            { key: "showEchsIcon", label: "Show others that I run ECHS (a spiral over you in rooms)" }
          ],
          // The two dropdowns, then Export / Import / Reset (v1.16.38, DW; on Stats before).
          scrollExtra: {
            height: () => GENERAL_DROPDOWNS.length * dropdownSlot() + dataBlockHeight(),
            draw: (top, width) => {
              drawDropdowns(GENERAL_DROPDOWNS, top, width);
              drawDataBlock(top + GENERAL_DROPDOWNS.length * dropdownSlot(), width);
            },
            click: (top) => clickDataBlock(top + GENERAL_DROPDOWNS.length * dropdownSlot()),
            hide: () => removeDropdowns(GENERAL_DROPDOWNS)
          }
        }
      ];
      REMOTE_TABS = ["Permissions", "Inductions", "Trance Defaults", "Awareness", "Triggers", "Depth", "Stats", "General"];
      activeTab2 = 0;
      HELP_LEFT2 = 1700;
      SETUP_WIDTH = 170;
      SETUP_LEFT = HELP_LEFT2 - SETUP_WIDTH - 20;
      HELP_TOP2 = BACK_TOP;
      HELP_SIZE = BACK_SIZE;
      BOX_LEFT = CONTENT_LEFT;
      BOX_SIZE = 70;
      ROW_SPACING = 78;
      STAT_NAME_X = BOX_LEFT;
      STAT_VALUE_X = BOX_LEFT + 420;
      STAT_DETAIL_X = BOX_LEFT + 500;
      STAT_NAME_MAX = 400;
      STAT_LINE_HEIGHT = 40;
      STAT_EXPERIENCE_Y = 290;
      STAT_HEADER_Y = 330;
      STAT_LIST_TOP = 352;
      STAT_LIST_BOTTOM = 800;
      STAT_FIRST_ROW_Y = STAT_LIST_TOP + 20;
      STAT_DECAY_Y = 848;
      PAGE_BUTTON_WIDTH2 = 110;
      PAGE_BUTTON_HEIGHT2 = 46;
      PAGE_PREV_LEFT2 = BOX_LEFT;
      PAGE_NEXT_LEFT2 = BOX_LEFT + 130;
      TRUST_SEARCH_ID = "HypnosisAddonTrustSearch";
      TRUST_SEARCH_LABEL_X = BOX_LEFT + 760;
      TRUST_SEARCH_LEFT = BOX_LEFT + 850;
      TRUST_SEARCH_WIDTH = 380;
      TRUST_SEARCH_HEIGHT = 40;
      STAT_FORGET_WIDTH = 90;
      STAT_FORGET_HEIGHT = 34;
      STAT_FORGET_LEFT = PANEL_LEFT + PANEL_WIDTH - 20 - 44 - STAT_FORGET_WIDTH - 12;
      STAT_ACCESS_WIDTH = 72;
      STAT_ACCESS_GAP = 6;
      STAT_ACCESS_LEFT = STAT_FORGET_LEFT - ACCESS_LEVELS.length * (STAT_ACCESS_WIDTH + STAT_ACCESS_GAP) - 4;
      STAT_ACCESS_COLORS = { blocked: "#ffb3b3", normal: "#cfe8cf", toy: "#d8c7ff" };
      STAT_DETAIL_MAX = STAT_ACCESS_LEFT - STAT_DETAIL_X - 12;
      statBlockArmed = 0;
      statBlockArmedUntil = 0;
      trustSearch = "";
      statForgetArmed = 0;
      statForgetArmedUntil = 0;
      DATA_BUTTON_WIDTH = 200;
      DATA_BUTTON_HEIGHT = 60;
      DATA_BUTTON_GAP = 20;
      DATA_BUTTONS = ["Export", "Import", "Reset"];
      resetArmedUntil = 0;
      RESET_ARM_MS = 5e3;
      PLANTED_ROW_TOP = 295;
      PLANTED_ROW_STEP = 62;
      PLANTED_ROW_HEIGHT = 48;
      PLANTED_ROWS_PER_PAGE = 6;
      PLANTED_BUTTON_WIDTH = 150;
      PLANTED_PURGE_LEFT = CONTENT_LEFT + 1060;
      PLANTED_DETAILS_LEFT = PLANTED_PURGE_LEFT - PLANTED_BUTTON_WIDTH - 16;
      PLANTED_TEXT_MAX = PLANTED_DETAILS_LEFT - CONTENT_LEFT - 20;
      PLANTED_PAGE_TOP = 680;
      CLEAR_ALL_TOP = 770;
      CLEAR_ALL_WIDTH = 260;
      CLEAR_ALL_HEIGHT = 60;
      CLEAR_ALL_NOTE_X = CONTENT_LEFT + CLEAR_ALL_WIDTH + 30;
      CLEAR_ALL_NOTE_WIDTH = PANEL_LEFT + PANEL_WIDTH - 40 - CLEAR_ALL_NOTE_X;
      DETAIL_PURGE_LEFT = CONTENT_LEFT + PLANTED_BUTTON_WIDTH + 20;
      plantedPage = 0;
      plantedDetail = 0;
      clearAllArmedUntil = 0;
      CLEAR_ALL_ARM_MS = 5e3;
      ATTEMPT_BUTTON_HEIGHT = 44;
      ATTEMPT_CAPTION_HEIGHT = 44;
      ATTEMPT_CAPTION_GAP = 8;
      SCREEN_EFFECT_ID = "HypnosisAddonScreenEffect";
      TRANCE_EYES_ID = "HypnosisAddonTranceEyes";
      TRANCE_EYE_COLOR_ID = "HypnosisAddonTranceEyeColor";
      DROPDOWN_LABEL_WIDTH = 520;
      DROPDOWN_WIDTH = 630;
      DROPDOWN_LABEL_SIZE = 28;
      CAPTION_SIZE = 22;
      TRANCE_DROPDOWNS = [
        {
          id: SCREEN_EFFECT_ID,
          label: "Screen effect:",
          options: SCREEN_EFFECTS,
          get: getScreenEffect,
          set: (key) => {
            const was = getScreenEffect();
            setScreenEffect(key);
            const now = getScreenEffect();
            log(`screen effect: ${was} -> ${now}`);
            if (now === "none" && was !== "none") onToggle("tranceScreenFade", false);
            else if (was === "none" && now !== "none" && getScreenFade() === 0 && isHypnotized())
              tellPlayer("Your screen effect starts with your next trance.");
          },
          caption: () => {
            const e = getScreenEffect();
            if (e === "none") return "Nothing over your screen while you are under.";
            if (e === "fade") return "A soft grey veil over the room while you are under. Only you see it.";
            return "A spiral in your pulse colour turns over the room while you are under. Only you see it.";
          }
        },
        {
          id: TRANCE_EYES_ID,
          label: "Eyes while under:",
          options: TRANCE_EYES,
          get: getTranceEyes,
          set: (key) => {
            setTranceEyes(key);
            log(`trance eyes: ${key || "unchanged"}`);
            reapplyTranceEyes();
          },
          caption: () => getTranceEyes() ? getTranceEyes() === "Dizzy" ? "Spiral eyes while you are under, with your eye shadow hidden; both back when you wake. The room sees it." : "Your eyes change while you are under, and back when you wake. Everyone in the room sees it." : "Your eyes stay as they are while you are under."
        },
        {
          id: TRANCE_EYE_COLOR_ID,
          label: "Eye colour while under:",
          options: TRANCE_EYE_COLORS,
          get: getTranceEyeColor,
          set: (key) => {
            setTranceEyeColor(key);
            log(`trance eye colour: ${key || "unchanged"}`);
            reapplyTranceEyes();
          },
          caption: () => getTranceEyeColor() ? "Your real eye colour is saved first and put back when you wake, even after a crash. The room sees it." : "Your eye colour stays as it is while you are under."
        }
      ];
      PULSE_COLOR_ID = "HypnosisAddonPulseColor";
      PULSE_COLOR_DROPDOWN = {
        id: PULSE_COLOR_ID,
        label: "Pulse colour:",
        options: PULSE_COLORS.map((c) => ({ key: c.key, label: c.label })),
        get: getPulseColor,
        set: (key) => {
          setPulseColor(key);
          pulseHexError = "";
        },
        caption: () => !getFeatures().commandPulse && !getSpiralStrength() ? "The pulse is off and there is no spiral, so this does nothing until you choose one." : getPulseColor() === "custom" ? "Your own colour: type a hex code below, the kind BC's colour picker uses." : "The pulse (on the General tab) and the trance spiral, if on. Only you see them."
      };
      MODERATE_TABS = ["Trance Defaults", "Awareness"];
      FULL_ONLY_TABS = ["General"];
      GENERAL_DROPDOWNS = [
        {
          // Playing without ECHS (v1.20.0, DW): off by default. Held by the settings locks, unlike the two below.
          id: "HypnosisAddonReportWithout",
          label: "Played without ECHS, tell:",
          options: REPORT_WITHOUT,
          get: getReportWithout,
          set: (key) => setReportWithout(key),
          caption: () => getReportWithout() === "off" ? "Nobody is told and nothing is kept. Pick someone and ECHS beeps them if you play without it." : "If BC shows something changed while ECHS was off, they get a beep. They need you as a friend."
        },
        {
          // Where other players' ECHS icons are drawn (v1.7.0).
          id: "HypnosisAddonIconSpot",
          label: "ECHS icons over others:",
          options: ECHS_ICON_SPOTS.map((s) => ({ key: s.key, label: s.label })),
          get: getEchsIconSpot,
          set: (key) => setEchsIconSpot(key),
          caption: () => getEchsIconSpot() === "off" ? "You see no spiral over anyone. Others still see yours, if the box above is ticked." : "A spiral over each player who runs ECHS. If another add-on's icon covers it, move it here.",
          lockable: false
        },
        {
          // The floating ECHS window in chat rooms (job4.md). On by default.
          id: "HypnosisAddonPopupEnabled",
          label: "ECHS popup in rooms:",
          options: [{ key: "on", label: "On" }, { key: "off", label: "Off" }],
          get: () => getPopupEnabled() ? "on" : "off",
          set: (key) => setPopupEnabled(key === "on"),
          caption: () => getPopupEnabled() ? "A spiral button in chat rooms opens a window listing the commands. Drag either to move it." : "No spiral button in rooms. The /echs commands still work as typed.",
          lockable: false
        }
      ];
      PULSE_HEX_ID = "HypnosisAddonPulseHex";
      PULSE_HEX_LABEL_WIDTH = 200;
      PULSE_HEX_WIDTH = 220;
      PULSE_SWATCH_SIZE = 50;
      pulseHexError = "";
      CYCLE_GAP = 16;
      TOY_SCOPE_ID = "HypnosisAddonToyScope";
      INDUCTION_DROPDOWNS = [
        {
          id: "HypnosisAddonAttempts",
          label: "Attempts before they must wait:",
          options: ATTEMPT_LIMITS.map((n) => ({ key: String(n), label: String(n) })),
          get: () => String(getMaxAttempts()),
          set: (key) => setMaxAttempts(Number(key)),
          // What the setting COSTS: a count on its own does not say what happens when it runs out.
          caption: () => "When they run out, they cannot try you again for ten minutes."
        },
        {
          // v1.6.0 (DW, 2026-11-08). Before the answers, since they answer or skip part of it.
          id: "HypnosisAddonInductionTime",
          // Renamed v1.16.42 (review F11, DW): it starts after you answer, or after the minute to answer.
          label: "Time to go under (after you answer):",
          options: INDUCTION_TIMES.map((n) => ({ key: String(n), label: `${n} seconds` })),
          get: () => String(getInductionSeconds()),
          set: (key) => setInductionSeconds(Number(key)),
          caption: () => getInductionSeconds() >= 60 ? "Starts once you answer: how long they have before it lands or misses. Toy mode waits it too." : "Shorter than the usual minute: less time for their roleplay to count. Toy mode waits it too."
        },
        {
          id: "HypnosisAddonDefaultStance",
          label: "When someone tries to hypnotize me:",
          options: DEFAULT_STANCES,
          get: getDefaultStance,
          set: (key) => setDefaultStance(key),
          caption: () => getDefaultStance() === "prompt" ? "You choose Agree, Ignore or Fight each time." : `No box: you ${getDefaultStance() === "agree" ? "go along with it" : getDefaultStance() === "fight" ? "fight it" : "neither help nor resist"}. They are not told which.`
        },
        {
          id: "HypnosisAddonAwayStance",
          label: "When I'm away:",
          options: AWAY_STANCES,
          get: getAwayStance,
          set: (key) => setAwayStance(key),
          caption: () => getAwayStance() === "refuse" ? "After 10 minutes with no input, the answer above and toy mode turn them away." : getAwayStance() === "ignore" ? "After 10 minutes with no input, you are treated as Ignore, and toy mode is off." : "Being away changes nothing: the answer above and toy mode still apply."
        },
        {
          id: "HypnosisAddonToyMode",
          label: "Toy mode:",
          options: [{ key: "off", label: "Off" }, { key: "on", label: "On" }],
          get: () => getToyMode() ? "on" : "off",
          set: (key) => setToyMode(key === "on"),
          caption: () => getToyMode() ? 'No roll: when your time to go under is up, you go under to your "sink deeper" limit, triggers too.' : "Every induction rolls as usual."
        },
        {
          // v0.97.3: the Triggers tab's choices (DW: "use the same format as the one used on the triggers tab").
          id: TOY_SCOPE_ID,
          label: "Toy mode is for:",
          options: TOY_SCOPES,
          get: getToyScope,
          set: (key) => setToyScope(key),
          caption: () => getToyScope() === "everyone" || getToyScope() === "notblack" ? "Anyone in the room, strangers too. Read from your BC relationships and lists." : "Read from your BC relationships and lists, the same as for triggers."
        },
        {
          // Moved from the Depth tab (job3.md).
          id: "HypnosisAddonDeepest",
          label: '"Sink deeper" stops at:',
          options: DEEPEST_TIERS,
          get: getDeepestTier,
          set: (key) => setDeepestTier(key),
          caption: () => getDeepestTier() === "never" ? "A hypnotist cannot talk you deeper once you are under." : "How far a hypnotist can talk you down mid-trance. Toy mode puts you straight here."
        }
      ];
      SCOPE_ID = "HypnosisAddonTriggerScope";
      LIFESPAN_ID = "HypnosisAddonTriggerLifespan";
      TRIGGER_DECAY_ID = "HypnosisAddonTriggerDecay";
      DURATION_ID = "HypnosisAddonTriggerDuration";
      DURATION_WIDTH = 160;
      TRIGGER_DROPDOWNS = [
        {
          id: SCOPE_ID,
          label: "Who else can fire your triggers:",
          options: TRIGGER_SCOPES,
          get: getTriggerScope,
          set: (key) => setTriggerScope(key),
          caption: () => "Whoever planted a trigger can always fire it. This is who else can."
        },
        {
          // Applies at planting: a hypnotist asking for longer is clamped to it and told so.
          id: LIFESPAN_ID,
          label: "Longest a new trigger lasts:",
          options: TRIGGER_LIFESPANS.map((l) => ({ key: String(l.minutes), label: l.label })),
          get: () => String(getTriggerLifespan()),
          set: (key) => setTriggerLifespan(Number(key)),
          caption: () => "Someone asking for longer gets this. Lowering it doesn't shorten triggers already planted."
        },
        {
          // Its own setting, apart from trust fading on Stats: trust is what someone built with you, a
          // trigger is a thing they left inside you.
          id: TRIGGER_DECAY_ID,
          label: "Triggers fade without reinforcement:",
          options: DECAY_RATES,
          get: getTriggerDecayRate,
          set: (key) => setTriggerDecayRate(key),
          // What the setting COSTS: before v0.62.0 "Very fast" meant three weeks.
          caption: () => decayLifetimeText()
        },
        {
          id: "HypnosisAddonDropMode",
          label: "Drop triggers:",
          options: DROP_MODES,
          get: getDropMode,
          set: (key) => setDropMode(key),
          caption: dropCaption
        },
        {
          // How much of her own triggers she sees (v1.16.30, DW). Under the lock it is read-only like the rest.
          id: "HypnosisAddonTriggerView",
          label: "My triggers list:",
          options: TRIGGER_VIEWS,
          get: getTriggerView,
          set: (key) => setTriggerView(key),
          caption: () => getTriggerView() === "full" ? "Lists show who planted each trigger, what sets it off and what it does." : getTriggerView() === "who" ? "Lists show only who planted each and how strong it is. Details shows the rest." : "Only how many. No Planted tab and no details. The safeword still clears everything."
        }
      ];
      DEPTH_ROW_HEIGHT = 56;
      DEPTH_CTRL_LEFT = BOX_LEFT + 520;
      DEPTH_LABEL_MAX = 520 - 30;
      DEPTH_STEP_WIDTH = 64;
      DEPTH_STEP = 5;
      DEPTH_INPUT_LEFT = DEPTH_CTRL_LEFT + DEPTH_STEP_WIDTH + 8;
      DEPTH_INPUT_WIDTH = 96;
      DEPTH_PLUS_LEFT = DEPTH_INPUT_LEFT + DEPTH_INPUT_WIDTH + 8;
      DEPTH_TIER_TEXT_LEFT = DEPTH_PLUS_LEFT + DEPTH_STEP_WIDTH + 14;
      DEPTH_TIER_TEXT_MAX = 150;
      DEPTH_BUTTON_HEIGHT = 44;
      CHEM_LEFT = BOX_LEFT + 940;
      CHEM_WIDTH = 230;
      CHEM_PREFIX = "HypnosisAddonChem-";
      DEPTH_INPUT_PREFIX = "HypnosisAddonDepth-";
      DEPTH_INPUT_IDS = DEPTH_GATES.map((g) => DEPTH_INPUT_PREFIX + g.key);
      DEPTH_SUMMARY_GAP = 16;
      DEPTH_SUMMARY_HEIGHT = 70;
      DEFAULTS_BUTTON_WIDTH = 240;
      DEPTH_DROPDOWNS = [
        {
          id: "HypnosisAddonChemicalScope",
          label: "Chemicals count:",
          options: CHEMICAL_SCOPES,
          get: getChemicalScope,
          set: (key) => setChemicalScope(key),
          caption: () => "What may push you deeper besides trust. Never the rows above marked earned only."
        },
        {
          id: "HypnosisAddonSkillHonour",
          label: "A hypnotist's skill:",
          options: SKILL_HONOUR_OFFERED,
          get: getSkillHonour,
          set: (key) => setSkillHonour(key),
          caption: () => "How much their own practice helps them put you under. Never past the earned-only rows."
        }
      ];
      IMPORT_LOCKED_MESSAGE = "Import refused: your settings are locked until this session ends.";
      DATA_HEADING_HEIGHT = 44;
      DECAY_ID = "HypnosisAddonDecayRate";
      DECAY_HEIGHT = 44;
      ROWS_TOP = 270;
      BLURB_HEIGHT = 62;
      HEADING_SPACING = 50;
      FIXED_BAND = 92;
      FIXED_COLUMN = 560;
      INDENT = 60;
      ROWS_PAD = 10;
      ROWS_FLOOR_GAP = 20;
      rowScroll = {
        left: BOX_LEFT,
        top: ROWS_TOP,
        width: PANEL_LEFT + PANEL_WIDTH - 20 - BOX_LEFT,
        height: 0,
        content: 0,
        offset: 0,
        step: ROW_SPACING
      };
      rowsDrawnAt = 0;
      ROWS_ON_SCREEN_MS = 500;
      LOCK_BANNER_BACK = "#ffe3a3";
      LOCK_BANNER_TEXT = "#5c3d00";
      RENEW_LEFT = PANEL_LEFT + 120;
      RENEW_TOP = PANEL_TOP + 360;
      RENEW_WIDTH = 520;
      RENEW_HEIGHT = 80;
      RENEW_GAP = 60;
      EXTENSION_ID = "HypnosisAddon";
      EXTENSION_BUTTON_TEXT = "ECHS Hypnosis";
    }
  });

  // src/update.ts
  function compareVersions(a, b) {
    const pa = a.split(".").map((n) => parseInt(n, 10) || 0);
    const pb = b.split(".").map((n) => parseInt(n, 10) || 0);
    for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
      const d = (pa[i] ?? 0) - (pb[i] ?? 0);
      if (d) return d > 0 ? 1 : -1;
    }
    return 0;
  }
  function updateNoteText(version) {
    return UPDATE_NOTE.version === version ? UPDATE_NOTE.text : `ECHS was updated to v${version}.`;
  }
  function updateNoticeDue(current2, lastSeen, freshInstall, dev) {
    if (dev || freshInstall) return false;
    if (!lastSeen) return true;
    return compareVersions(current2, lastSeen) > 0;
  }
  function maybeShowUpdateNotice(freshInstall, current2 = "1.24.1", dev = RELEASE_SUFFIX !== "") {
    if (!/^\d+(\.\d+)*$/.test(current2)) return false;
    const lastSeen = getLastSeenVersion();
    const due = updateNoticeDue(current2, lastSeen, freshInstall, dev);
    if (lastSeen !== current2) setLastSeenVersion(current2);
    if (!due) return false;
    const text2 = updateNoteText(current2);
    log(`update notice for v${current2} (last seen ${lastSeen ? `v${lastSeen}` : "none"})`);
    try {
      if (typeof ServerShowBeep === "function")
        ServerShowBeep(`${text2} Click here for everything that changed.`, UPDATE_BEEP_MS, { onClick: () => window.open(CHANGELOG_URL, "_blank", "noopener") }, `ECHS updated to v${current2}`);
    } catch (err) {
      warn("could not show the update beep:", err);
    }
    tellPlayer(`ECHS updated to v${current2}: ${text2} <a href="${CHANGELOG_URL}" target="_blank" rel="noopener">What's new</a>`);
    return true;
  }
  var UPDATE_NOTE, CHANGELOG_URL, UPDATE_BEEP_MS;
  var init_update = __esm({
    "src/update.ts"() {
      init_notify();
      init_log();
      init_storage();
      UPDATE_NOTE = {
        version: "1.16.7",
        text: "ECHS now tells you when it updates. This one brings keyholder levels (minimal, moderate, full), asking for keys, keyholder locks, and new movements and faces such as wiggle, nod, hug, frown and cry."
      };
      CHANGELOG_URL = "https://github.com/Dwfreegethub/HypnosisAddon/blob/main/CHANGELOG.md";
      UPDATE_BEEP_MS = 15e3;
    }
  });

  // src/keyholder.ts
  function characterFor5(member) {
    return (typeof ChatRoomCharacter !== "undefined" ? ChatRoomCharacter : []).find((c) => c?.MemberNumber === member) ?? null;
  }
  function nameOf2(member) {
    const c = characterFor5(member);
    return c?.Nickname || c?.Name || `#${member}`;
  }
  function isBcOwner(member) {
    const C = characterFor5(member);
    try {
      return !!C && Player?.IsOwnedByCharacter?.(C) === true;
    } catch {
      return false;
    }
  }
  function keyModeFor(member) {
    if (!member || member === Player?.MemberNumber) return null;
    const named = listKeyholders().find((k) => k.id === member)?.mode ?? null;
    const owner = getOwnerKeyMode() && isBcOwner(member) ? getOwnerKeyMode() : null;
    if (named && owner) return keyRank(named) >= keyRank(owner) ? named : owner;
    return named ?? owner;
  }
  function keyLevelAllows(level2, turnsOff, moderateOk, fullOnly = false) {
    if (level2 === "full") return true;
    if (fullOnly) return false;
    if (turnsOff) return true;
    return level2 === "moderate" && moderateOk;
  }
  function levelNeeded(moderateOk) {
    return moderateOk ? "moderate" : "full";
  }
  function legacyWord(level2) {
    return level2 === "minimal" ? "take" : "grant";
  }
  function keyholderFields(asker) {
    const mode = keyModeFor(asker);
    return mode ? { keyholder: legacyWord(mode), keyLevel: mode } : {};
  }
  function triggerId(key) {
    let h = 2166136261;
    for (let i = 0; i < key.length; i++) {
      h ^= key.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h.toString(16).padStart(8, "0");
  }
  function removeRefusal(t, keyholder) {
    if (extremeLocked()) return "Their Extreme lock is on: nothing planted in them can be forgotten until it ends.";
    if (t.installedBy === Player?.MemberNumber) return "They planted this in themselves: only they can forget it.";
    if (isTriggerInEffect(t)) return "It is holding them right now. Wait for it to wear off, or have it released.";
    if (t.installedBy === keyholder) return null;
    if (!(trustWith(keyholder) > trustWith(t.installedBy))) return `They don't trust you more than ${t.installedByName || "whoever planted it"}, so it stays.`;
    return null;
  }
  function plantedForKeyholder(member) {
    const showWords = !!getFeatures().showTriggerWords;
    return listTriggers().filter((t) => !t.spent && triggerStrength(t) > 0).slice(0, MAX_PLANTED_ENTRIES).map((t) => {
      const e = plantedEntryFor(t);
      const why = removeRefusal(t, member);
      return {
        id: triggerId(t.key),
        word: showWords || t.installedBy === member ? e.word : "",
        when: e.when,
        does: e.does,
        strength: e.strength,
        once: e.once,
        holding: e.holding,
        by: t.installedBy === Player?.MemberNumber ? "themselves" : t.installedByName || `#${t.installedBy}`,
        removable: !why,
        why: why ?? ""
      };
    });
  }
  function snapshotFor(member, mode) {
    const f = getFeatures();
    return {
      boxes: remoteRows().map((r) => ({ key: r.key, on: !!f[r.key] })),
      choices: remoteChoices().map((c) => ({ key: c.key, value: c.get() })),
      extreme: extremeLocked(),
      // Who locked her settings (v1.16.2, job6.md §5), or "".
      keyLock: keyLockHolder()?.name ?? "",
      // Who locked who holds her keys (v1.16.3), or "".
      keysLock: keysLockHolder()?.name ?? "",
      // Her other named keyholders, for full keys, who may take theirs back (v1.16.3 owner, v1.16.4 any).
      ...mode === "full" ? { keyholders: listKeyholders().filter((k) => k.id !== member).map((k) => ({ id: k.id, name: k.name.slice(0, 60), mode: k.mode })) } : {},
      // `mode` is v1.14's word, for an older keyholder; `level` is the real one.
      mode: legacyWord(mode),
      level: mode,
      // Her access list (v1.17.0, DW: keyholders see it, never edit it). Names and levels only.
      access: listAccess().map((e) => ({ name: e.name.slice(0, 30), level: e.level })),
      // Full keys only (v1.16.2, job6.md §4): what is planted in her.
      ...mode === "full" ? { planted: plantedForKeyholder(member) } : {}
    };
  }
  function reply(to, mode, result) {
    sendHiddenMessage(
      {
        type: "state-response",
        ...presenceFields(),
        ...mode ? { keyholder: legacyWord(mode), keyLevel: mode, settings: snapshotFor(to, mode) } : {},
        ...result ? { settingsResult: result } : {}
      },
      to
    );
  }
  function herName() {
    return Player?.Nickname || Player?.Name || "They";
  }
  function handleKeyRequest(sender, message) {
    const who = nameOf2(sender);
    const current2 = keyModeFor(sender);
    const result = (ok, text2) => sendHiddenMessage({ type: "state-response", ...presenceFields(), keyRequestResult: { ok, text: text2 } }, sender);
    const level2 = KEY_LEVELS.find((l) => l === message?.level) ?? null;
    if (!level2 || !characterFor5(sender)) {
      result(false, "That request did not make sense to their ECHS.");
      return "bad";
    }
    if (keysLocked()) {
      result(false, "Who holds their keys is locked right now, so they can't give keys.");
      tellPlayer(`${who} asked for your keys (${level2}), but who holds your keys is locked, so you can't give them now.`);
      return "locked";
    }
    if (ownLocked()) {
      result(false, "Their settings are locked right now, so they can't give keys.");
      tellPlayer(`${who} asked for your keys (${level2}), but your settings are locked, so you can't give them now.`);
      return "locked";
    }
    if (current2 && keyRank(current2) >= keyRank(level2)) {
      result(false, `You already hold their keys (${current2}).`);
      return "has";
    }
    const now = Date.now();
    if (now - (requestedFrom.get(sender) ?? -Infinity) < KEY_REQUEST_GAP_MS) {
      result(false, "You asked them recently. Wait a few minutes before asking again.");
      return "too soon";
    }
    if (askOpen()) {
      result(false, "They are answering another question. Try again in a moment.");
      return "busy";
    }
    const asked = askPlayer({
      title: `${who} asks for your keys`,
      lines: [
        `They want ${KEY_LEVEL_WORDS[level2]}.`,
        "A keyholder can change your ECHS settings while you're in a room together, even under Extreme, and can end your Extreme lock. You can take your keys back at any time."
      ],
      accept: `Give ${level2} keys`,
      decline: "Decline"
    });
    if (!asked) {
      result(false, "Their ECHS could not show them the request.");
      return "no page";
    }
    requestedFrom.set(sender, now);
    log(`${who} (#${sender}) asked for ${level2} keys`);
    asked.then((answer) => {
      if (answer !== "accept") {
        result(false, answer === "timeout" ? `${herName()} didn't answer in time.` : `${herName()} declined.`);
        if (answer === "timeout") tellPlayer(`${who}'s request for your keys timed out, so nothing changed.`);
        return;
      }
      if (ownLocked() || keysLocked()) {
        result(false, "Their settings locked before they could answer, so nothing changed.");
        tellPlayer("Your settings are locked now, so the keys were not given.");
        return;
      }
      if (!setKeyholder(sender, who, level2)) {
        result(false, "They already have the most keyholders allowed.");
        tellPlayer("You already have the most keyholders allowed (10). Take someone's keys back first.");
        return;
      }
      announceKeysTo(sender);
      result(true, `${herName()} gave you ${level2} keys.`);
      tellPlayer(`You gave ${who} ${KEY_LEVEL_WORDS[level2]}. Take them back any time with /echs keyholder remove ${who}.`);
      log(`gave ${who} (#${sender}) ${level2} keys on request`);
    });
    return "asked";
  }
  function handleAskedChange(sender, mode, who, c, skipAsk = false) {
    const say2 = (ok, text2) => reply(sender, mode, { ok, text: text2 });
    if (mode !== "full") {
      const text2 = `Your keys are ${mode}: that needs full keys.`;
      say2(false, text2);
      return text2;
    }
    const refused = c.refusal();
    if (refused) {
      say2(false, refused);
      return refused;
    }
    const done = () => {
      const r = c.apply();
      noteRemoteChange({ at: Date.now(), by: sender, byName: who, what: r.what });
      tellPlayer(r.her);
      log(`keyholder ${sender}: ${c.kind} applied`);
      say2(true, r.them);
    };
    if (skipAsk) {
      done();
      return "applied";
    }
    const now = Date.now();
    const rateKey = `${c.kind}:${sender}`;
    if (now - (lockAskedBy.get(rateKey) ?? -Infinity) < KEY_REQUEST_GAP_MS) {
      const text2 = "You asked them recently. Wait a few minutes before asking again.";
      say2(false, text2);
      return text2;
    }
    if (askOpen()) {
      const text2 = "They are answering another question. Try again in a moment.";
      say2(false, text2);
      return text2;
    }
    const asked = askPlayer({ title: c.title, lines: c.lines, accept: c.accept, decline: "Decline" });
    if (!asked) {
      const text2 = "Their ECHS could not show them the request.";
      say2(false, text2);
      return text2;
    }
    lockAskedBy.set(rateKey, now);
    log(`${who} (#${sender}) asked: ${c.kind}`);
    asked.then((answer) => {
      if (answer !== "accept") {
        say2(false, answer === "timeout" ? `${herName()} didn't answer in time.` : `${herName()} declined.`);
        if (answer === "timeout") tellPlayer(`${who}'s request ("${c.title}") timed out, so nothing changed.`);
        return;
      }
      if (keyModeFor(sender) !== "full") {
        say2(false, "You no longer hold their full keys, so nothing changed.");
        tellPlayer(`${who} no longer holds your full keys, so nothing changed.`);
        return;
      }
      const late = c.refusal();
      if (late) {
        say2(false, late);
        return;
      }
      done();
    });
    return "asked";
  }
  function settingsLockChange(sender, who) {
    return {
      kind: "settings lock",
      title: `${who} asks to lock your settings`,
      lines: [
        "While locked, you can't change your ECHS settings; your keyholders still can. Any of your full keyholders can unlock them, and you can't take " + who + "'s keys back until then.",
        `It ends on its own if ${who} isn't in a room with you for 7 days. /echs safeword always works, you can still switch ECHS off, and /echs reset confirm still wipes everything.`
      ],
      accept: "Lock my settings",
      refusal: () => {
        const h = keyLockHolder();
        return h ? `Their settings are already locked${h.id === sender ? " by you" : ` by ${h.name}`}.` : null;
      },
      apply: () => {
        setKeyLock(sender, who);
        return {
          her: `${who} locked your settings. Any of your full keyholders can unlock them; it ends on its own if ${who} isn't in a room with you for 7 days. /echs safeword always works.`,
          them: `${herName()} agreed: their settings are locked.`,
          what: "locked your settings (you agreed)"
        };
      }
    };
  }
  function keysLockChange(sender, who, byOwner) {
    return {
      kind: "keys lock",
      title: `${who} asks to lock who holds your keys`,
      lines: [
        "While locked, you can't give anyone your keys or take anyone's back, and nobody can ask you for them. Your keyholders keep what they have.",
        `Any of your full keyholders can unlock it. It ends on its own if ${who} isn't in a room with you for 7 days. /echs safeword always works, and /echs reset confirm still wipes everything.`
      ],
      accept: "Lock my keys",
      refusal: () => {
        const h = keysLockHolder();
        return h ? `Who holds their keys is already locked${h.id === sender ? " by you" : ` by ${h.name}`}.` : null;
      },
      apply: () => {
        setKeyLock(sender, who, Date.now(), "keys");
        return {
          her: `${who}${byOwner ? " (your owner)" : ""} locked who holds your keys: you can't give or take back keys until a full keyholder unlocks it. It ends on its own if ${who} isn't in a room with you for 7 days.`,
          them: byOwner ? `As their owner, you locked who holds their keys.` : `${herName()} agreed: who holds their keys is locked.`,
          what: byOwner ? "locked who holds your keys (as your owner)" : "locked who holds your keys (you agreed)"
        };
      }
    };
  }
  function extremeChange(sender, who) {
    const extending = extremeLocked();
    return {
      kind: "extreme",
      title: extending ? `${who} asks to extend your Extreme lock by ${EXTREME_MONTH_DAYS} days` : `${who} asks to put you under Extreme`,
      lines: extending ? [
        `Your Extreme lock would run ${EXTREME_MONTH_DAYS} days longer than it does now.`,
        ...extremeWarning().slice(1, 3)
      ] : extremeWarning(),
      accept: extending ? `Extend by ${EXTREME_MONTH_DAYS} days` : "Start Extreme",
      // Asked on its own terms: if it was not locked when asked, it starts; if it was, it extends.
      refusal: () => extremeLocked() !== extending ? "Their Extreme lock changed while they were deciding, so nothing changed. Ask again." : null,
      apply: () => {
        const lock = extending ? extendExtremeLock() : startExtremeLock("trial");
        const until = new Date(lock.until).toLocaleDateString(void 0, { weekday: "short", month: "short", day: "numeric" });
        return {
          her: extending ? `${who} extended your Extreme lock (you agreed): it now runs until ${until}. /echs safeword always ends a trance.` : `${who} put you under Extreme (you agreed): your settings are read-only until ${until}. /echs safeword always ends a trance.`,
          them: extending ? `${herName()} agreed: their Extreme lock now runs until ${until}.` : `${herName()} agreed: they are under Extreme until ${until}.`,
          what: extending ? `extended your Extreme lock to ${until} (you agreed)` : `started your Extreme lock, until ${until} (you agreed)`
        };
      }
    };
  }
  function removeKeyholderChange(sender, who, id, byOwner) {
    const name = () => listKeyholders().find((k) => k.id === id)?.name ?? `#${id}`;
    return {
      kind: `remove keyholder ${id}`,
      title: `${who} asks to take ${name()}'s keys back`,
      lines: [
        `${name()} would no longer hold your keys, and could no longer change your settings. You can give them keys again later.`
      ],
      accept: `Take ${name()}'s keys back`,
      refusal: () => {
        const entry = listKeyholders().find((k) => k.id === id);
        if (!entry || id === sender) return "That person doesn't hold their keys.";
        if (keyLockHolder()?.id === id) return `${entry.name} locked their settings, so they keep their keys until a full keyholder unlocks them.`;
        if (!byOwner && keysLocked()) return "Who holds their keys is locked, so only their owner can take keys back.";
        return null;
      },
      apply: () => {
        const n = name();
        removeKeyholder(id);
        announceKeysTo(id);
        return {
          her: byOwner ? `${who} (your owner) took ${n}'s keys back. They can no longer change your settings.` : `${who} took ${n}'s keys back (you agreed). They can no longer change your settings.`,
          them: `Done: ${n} no longer holds their keys.`,
          what: byOwner ? `took ${n}'s keys back (as your owner)` : `took ${n}'s keys back (you agreed)`
        };
      }
    };
  }
  function handleUnlock(sender, mode, who, kind) {
    const things = kind === "settings" ? "their settings" : "who holds their keys";
    if (mode !== "full") {
      const text2 = `Your keys are ${mode}: unlocking ${things} needs full keys.`;
      reply(sender, mode, { ok: false, text: text2 });
      return text2;
    }
    const holder = keyLockHolder(Date.now(), kind);
    if (!holder) {
      reply(sender, mode, { ok: true, text: kind === "settings" ? "Their settings are not locked by a keyholder." : "Who holds their keys is not locked." });
      return "not locked";
    }
    clearKeyLock(kind);
    const base = kind === "settings" ? "unlocked your settings" : "unlocked who holds your keys";
    const what = holder.id === sender ? base : `${base} (${holder.name} had locked ${kind === "settings" ? "them" : "it"})`;
    noteRemoteChange({ at: Date.now(), by: sender, byName: who, what });
    tellPlayer(`${who} (your keyholder) ${what}. ${kind === "settings" ? "They are yours to change again." : "You can give and take back keys again."}`);
    log(`keyholder ${sender} lifted the ${kind} lock`);
    reply(sender, mode, { ok: true, text: kind === "settings" ? "Their settings are unlocked." : "Who holds their keys is unlocked." });
    return "unlocked";
  }
  function handleSettingsRequest(sender, message) {
    if (message?.action === "request-keys") return handleKeyRequest(sender, message);
    const mode = keyModeFor(sender);
    const who = nameOf2(sender);
    if (!mode) {
      const text2 = "They have not made you their keyholder, so you cannot change their settings.";
      reply(sender, null, { ok: false, text: text2 });
      return text2;
    }
    const action = String(message?.action ?? "");
    if (action === "read") {
      reply(sender, mode);
      return "read";
    }
    if (action === "set") {
      const row = remoteRows().find((r) => r.key === message?.key);
      if (!row) {
        const text2 = "That is not something a keyholder can change.";
        reply(sender, mode, { ok: false, text: text2 });
        return text2;
      }
      const value = message?.value === true;
      const current2 = !!getFeatures()[row.key];
      if (value === current2) {
        reply(sender, mode, { ok: true, text: `${row.label} is already ${value ? "on" : "off"}.` });
        return "unchanged";
      }
      const moderateOk = MODERATE_TABS.includes(row.tab);
      const fullOnly = FULL_ONLY_TABS.includes(row.tab);
      if (!keyLevelAllows(mode, !value, moderateOk, fullOnly)) {
        const text2 = fullOnly ? `Your keys are ${mode}: "${row.label}" is on their General tab, which needs full keys.` : `Your keys are ${mode}: turning on "${row.label}" needs ${levelNeeded(moderateOk)} keys.`;
        reply(sender, mode, { ok: false, text: text2 });
        return text2;
      }
      if (value && row.needs && !getFeatures()[row.needs]) {
        const needsLabel = remoteRows().find((r) => r.key === row.needs)?.label ?? row.needs;
        const text2 = `"${row.label}" needs "${needsLabel}" on first.`;
        reply(sender, mode, { ok: false, text: text2 });
        return text2;
      }
      setFeature(row.key, value);
      onToggle(row.key, value);
      const what = `turned ${value ? "on" : "off"} ${row.label}`;
      noteRemoteChange({ at: Date.now(), by: sender, byName: who, what });
      tellPlayer(`${who} (your keyholder) ${what}.`);
      log(`keyholder ${sender} ${what}`);
      reply(sender, mode, { ok: true, text: `Done: ${row.label} is now ${value ? "on" : "off"}.` });
      return "set";
    }
    if (action === "choose") {
      const choice = remoteChoices().find((c) => c.key === message?.key);
      if (!choice) {
        const text2 = "That is not something a keyholder can change.";
        reply(sender, mode, { ok: false, text: text2 });
        return text2;
      }
      const value = typeof message?.value === "string" ? message.value : "";
      const r = choice.range;
      const valid = r ? /^\d{1,5}$/.test(value) && String(Number(value)) === value && Number(value) >= r.min && Number(value) <= r.max : choice.options.some((o) => o.key === value);
      const option = valid ? { key: value, label: remoteChoiceLabel(choice, value) } : null;
      if (!option) {
        const text2 = `That is not one of the choices for ${choice.label}.`;
        reply(sender, mode, { ok: false, text: text2 });
        return text2;
      }
      if (choice.get() === value) {
        reply(sender, mode, { ok: true, text: `${choice.label} is already ${option.label}.` });
        return "unchanged";
      }
      if (!keyLevelAllows(mode, value === choice.off, !!choice.moderate)) {
        const offLabel = choice.off !== void 0 ? choice.options.find((o) => o.key === choice.off)?.label : void 0;
        const needed = levelNeeded(!!choice.moderate);
        const text2 = offLabel ? `Your keys are ${mode}: for ${choice.label} you can only choose "${offLabel}". Anything else needs ${needed} keys.` : `Your keys are ${mode}: changing ${choice.label} needs ${needed} keys.`;
        reply(sender, mode, { ok: false, text: text2 });
        return text2;
      }
      choice.set(value);
      const what = choice.key === "depthDefaults" ? "reset your Depth requirements to their defaults" : `set ${choice.label} to ${option.label}`;
      noteRemoteChange({ at: Date.now(), by: sender, byName: who, what });
      tellPlayer(`${who} (your keyholder) ${what}.`);
      log(`keyholder ${sender} ${what}`);
      reply(sender, mode, { ok: true, text: `Done: ${choice.label} is now ${remoteChoiceLabel(choice, choice.get())}.` });
      return "chosen";
    }
    if (action === "lock") return handleAskedChange(sender, mode, who, settingsLockChange(sender, who));
    if (action === "unlock") return handleUnlock(sender, mode, who, "settings");
    if (action === "lock-keys") return handleAskedChange(sender, mode, who, keysLockChange(sender, who, isBcOwner(sender)), isBcOwner(sender));
    if (action === "unlock-keys") return handleUnlock(sender, mode, who, "keys");
    if (action === "extreme") return handleAskedChange(sender, mode, who, extremeChange(sender, who));
    if (action === "remove-keyholder") {
      const byOwner = isBcOwner(sender);
      return handleAskedChange(sender, mode, who, removeKeyholderChange(sender, who, Number(message?.id), byOwner), byOwner);
    }
    if (action === "remove-trigger") {
      if (mode !== "full") {
        const text2 = `Your keys are ${mode}: making them forget a trigger needs full keys.`;
        reply(sender, mode, { ok: false, text: text2 });
        return text2;
      }
      const id = typeof message?.id === "string" ? message.id : "";
      const t = listTriggers().find((x) => !x.spent && triggerId(x.key) === id);
      if (!t) {
        const text2 = "That trigger is no longer there.";
        reply(sender, mode, { ok: false, text: text2 });
        return text2;
      }
      const refusal = removeRefusal(t, sender);
      if (refusal) {
        reply(sender, mode, { ok: false, text: refusal });
        return refusal;
      }
      forgetTrigger(t.key);
      const planter = t.installedBy === sender ? "they" : t.installedByName || "someone";
      const word = getFeatures().showTriggerWords && t.phrase ? ` ("${t.phrase}")` : "";
      const what = `made you forget a trigger ${planter} planted in you${word}`;
      noteRemoteChange({ at: Date.now(), by: sender, byName: who, what });
      tellPlayer(`${who} (your keyholder) ${what}.`);
      log(`keyholder ${sender} removed a trigger planted by ${t.installedBy}`);
      reply(sender, mode, { ok: true, text: "Done: they have forgotten that trigger." });
      return "removed";
    }
    if (action === "end-extreme") {
      if (!extremeLocked()) {
        reply(sender, mode, { ok: true, text: "Their Extreme lock is not on." });
        return "not locked";
      }
      clearExtremeLock();
      noteRemoteChange({ at: Date.now(), by: sender, byName: who, what: "ended your Extreme lock" });
      tellPlayer(`${who} (your keyholder) ended your Extreme lock. Your settings are editable again; nothing in them has changed.`);
      log(`keyholder ${sender} ended the Extreme lock`);
      reply(sender, mode, { ok: true, text: "Their Extreme lock is ended. Their settings are editable again." });
      return "ended";
    }
    reply(sender, mode, { ok: false, text: "Their ECHS did not understand that request." });
    return "unknown";
  }
  function announceKeysTo(member) {
    if (!characterFor5(member)) return;
    const mode = keyModeFor(member);
    sendHiddenMessage(
      // keysChanged (v1.16.36, review F6): this answer is news, so their ECHS says so in chat. The
      // same fields on an ordinary answer (joining a room, reading settings) are not.
      { type: "state-response", ...presenceFields(), keyholder: mode ? legacyWord(mode) : "none", keyLevel: mode ?? "none", keysChanged: true },
      member
    );
  }
  function levelFromWire(level2, legacy) {
    if (level2 === "minimal" || level2 === "moderate" || level2 === "full") return level2;
    if (legacy === "take") return "minimal";
    if (legacy === "grant") return "full";
    return null;
  }
  function receiveKeyholderFields(sender, message) {
    const held = levelFromWire(message?.keyLevel, message?.keyholder);
    const before = holds.get(sender);
    if (message?.keyholder === "none" || message?.keyLevel === "none") {
      holds.delete(sender);
      snapshots.delete(sender);
    } else if (held) holds.set(sender, held);
    const after = holds.get(sender);
    if (message?.keysChanged === true && after !== before) {
      const name = nameOf2(sender);
      tellPlayer(
        !after ? `${name} took their keys back.` : !before ? `${name} gave you ${after} keys to their ECHS settings. They're on the popup's Access tab.` : `${name} changed your keys to ${after}.`
      );
    }
    const s = message?.settings;
    if (s && Array.isArray(s.boxes) && s.boxes.length <= 80) {
      const boxes = s.boxes.filter((b) => b && typeof b.key === "string" && b.key.length <= 40).map((b) => ({ key: b.key, on: b.on === true }));
      const choices = (Array.isArray(s.choices) ? s.choices.slice(0, 80) : []).filter((c) => c && typeof c.key === "string" && c.key.length <= 40 && typeof c.value === "string" && c.value.length <= 40).map((c) => ({ key: c.key, value: c.value }));
      const str = (v, max) => typeof v === "string" ? v.slice(0, max) : "";
      const planted = Array.isArray(s.planted) ? s.planted.slice(0, MAX_PLANTED_ENTRIES).filter((e) => e && typeof e === "object" && typeof e.id === "string" && /^[0-9a-f]{8}$/.test(e.id)).map((e) => ({
        id: e.id,
        word: str(e.word, 100),
        when: str(e.when, 100),
        does: (Array.isArray(e.does) ? e.does : []).slice(0, 8).map((d) => str(d, 120)),
        strength: str(e.strength, 60),
        once: e.once === true,
        holding: e.holding === true,
        by: str(e.by, 60),
        removable: e.removable === true,
        why: str(e.why, 200)
      })) : void 0;
      const keyLock = str(s.keyLock, 60);
      const keysLock = str(s.keysLock, 60);
      const keyholders = Array.isArray(s.keyholders) ? s.keyholders.slice(0, 12).filter((k) => k && Number.isInteger(k.id) && k.id > 0 && KEY_LEVELS.includes(k.mode)).map((k) => ({ id: k.id, name: str(k.name, 60) || `#${k.id}`, mode: k.mode })) : void 0;
      const access = Array.isArray(s.access) ? s.access.slice(0, 40).filter((e) => e && (e.level === "blocked" || e.level === "toy")).map((e) => ({ name: str(e.name, 30) || "someone", level: e.level })) : void 0;
      snapshots.set(sender, { snap: { boxes, choices, extreme: s.extreme === true, mode: levelFromWire(s.level, s.mode) ?? "minimal", ...planted ? { planted } : {}, ...keyLock ? { keyLock } : {}, ...keysLock ? { keysLock } : {}, ...keyholders ? { keyholders } : {}, ...access ? { access } : {} }, at: Date.now() });
      askedAt2.delete(sender);
    }
    const kr = message?.keyRequestResult;
    if (kr && typeof kr.text === "string") {
      const text2 = kr.text.slice(0, 200);
      results.set(sender, { ok: kr.ok === true, text: text2, at: Date.now() });
      tellPlayer(`${nameOf2(sender)}: ${text2}`);
    }
    const r = message?.settingsResult;
    if (r && typeof r.text === "string") {
      results.set(sender, { ok: r.ok === true, text: r.text.slice(0, 200), at: Date.now() });
      askedAt2.delete(sender);
    }
  }
  function heldKeys() {
    return [...holds.entries()].filter(([id]) => characterFor5(id)).map(([id, mode]) => ({ id, name: nameOf2(id), mode }));
  }
  function settingsOf(member) {
    return snapshots.get(member)?.snap ?? null;
  }
  function lastResult(member) {
    return results.get(member) ?? null;
  }
  function askState(member, now = Date.now()) {
    const at = askedAt2.get(member);
    if (at == null) return null;
    return now - at < SETTINGS_ASK_MS ? "asking" : "silent";
  }
  function ask(member, body2) {
    askedAt2.set(member, Date.now());
    sendHiddenMessage({ type: "remote-request", feature: "settings", ...body2 }, member);
  }
  function requestSettings(member) {
    ask(member, { action: "read" });
  }
  function requestSetting(member, key, value) {
    ask(member, { action: "set", key, value });
  }
  function requestChoice(member, key, value) {
    ask(member, { action: "choose", key, value });
  }
  function canRequestKeys(member) {
    const v = peerFor(member)?.version ?? "";
    return /^\d+(\.\d+)*$/.test(v) && compareVersions(v, KEY_REQUEST_SINCE) >= 0;
  }
  function requestKeys(member, level2, now = Date.now()) {
    const name = nameOf2(member);
    if (!characterFor5(member)) return `${name} is not in this room.`;
    if (!canRequestKeys(member)) return `${name}'s ECHS can't answer a request for keys (they need v${KEY_REQUEST_SINCE} or newer).`;
    const since = now - (keysAskedOf.get(member) ?? -Infinity);
    if (since < KEY_REQUEST_GAP_MS) return `You asked ${name} recently. Try again in ${Math.ceil((KEY_REQUEST_GAP_MS - since) / 6e4)} min.`;
    keysAskedOf.set(member, now);
    sendHiddenMessage({ type: "remote-request", feature: "settings", action: "request-keys", level: level2 }, member);
    return `Asked ${name} for ${level2} keys. They have 30 seconds to answer.`;
  }
  function requestEndExtreme(member) {
    ask(member, { action: "end-extreme" });
  }
  function requestLock(member) {
    ask(member, { action: "lock" });
  }
  function requestUnlock(member) {
    ask(member, { action: "unlock" });
  }
  function requestLockKeys(member) {
    ask(member, { action: "lock-keys" });
  }
  function requestUnlockKeys(member) {
    ask(member, { action: "unlock-keys" });
  }
  function requestRemoveKeyholder(member, id) {
    ask(member, { action: "remove-keyholder", id });
  }
  function requestExtreme(member) {
    ask(member, { action: "extreme" });
  }
  function requestRemoveTrigger(member, id) {
    ask(member, { action: "remove-trigger", id });
  }
  var KEY_LEVEL_WORDS, KEY_REQUEST_GAP_MS, KEY_REQUEST_SINCE, requestedFrom, lockAskedBy, holds, snapshots, results, askedAt2, SETTINGS_ASK_MS, keysAskedOf;
  var init_keyholder = __esm({
    "src/keyholder.ts"() {
      init_log();
      init_notify();
      init_messaging();
      init_storage();
      init_planted();
      init_triggers();
      init_voice();
      init_menu();
      init_keylock();
      init_extreme();
      init_ask();
      init_update();
      init_badge();
      init_badge();
      KEY_LEVEL_WORDS = {
        minimal: "minimal keys: they can only switch your settings OFF (not on your General tab)",
        moderate: "moderate keys: they can switch things off (not on your General tab), and shape your trance (Trance Defaults, Awareness, how it looks and its pace)",
        full: "full keys: they can switch everything they reach on and off, including your Triggers tab choices, trust fading, your Depth tab and your General tab"
      };
      KEY_REQUEST_GAP_MS = 3 * 6e4;
      KEY_REQUEST_SINCE = "1.16.1";
      requestedFrom = /* @__PURE__ */ new Map();
      lockAskedBy = /* @__PURE__ */ new Map();
      holds = /* @__PURE__ */ new Map();
      snapshots = /* @__PURE__ */ new Map();
      results = /* @__PURE__ */ new Map();
      askedAt2 = /* @__PURE__ */ new Map();
      SETTINGS_ASK_MS = 3e3;
      keysAskedOf = /* @__PURE__ */ new Map();
    }
  });

  // src/commands.ts
  function consumeSuppressFlag() {
    if (!suppressNextAction) return false;
    suppressNextAction = false;
    return true;
  }
  function findCharacter(memberId) {
    return (typeof ChatRoomCharacter !== "undefined" ? ChatRoomCharacter : []).find((c) => c?.MemberNumber === memberId);
  }
  function others() {
    return (typeof ChatRoomCharacter !== "undefined" ? ChatRoomCharacter : []).filter(
      (c) => c?.MemberNumber && c.MemberNumber !== Player?.MemberNumber
    );
  }
  function resolveTarget(token) {
    const t = (token ?? "").trim();
    if (!t) return null;
    if (/^\d+$/.test(t)) {
      const id = Number(t);
      return { id, name: nameOrNumber(findCharacter(id), id) };
    }
    const lower = t.toLowerCase();
    const names = (c) => [c?.Name, c?.Nickname].filter(Boolean).map((n) => n.toLowerCase());
    const pool = others();
    const exact = pool.filter((c) => names(c).includes(lower));
    const matches = exact.length ? exact : pool.filter((c) => names(c).some((n) => n.startsWith(lower)));
    if (matches.length !== 1) return null;
    return { id: matches[0].MemberNumber, name: displayNameOf(matches[0]) };
  }
  function startInduction(target) {
    lastInduced = target;
    const view = getSessionView(target.id);
    requestInduction(target.id);
    const opening = view?.phase === "AttemptFailed" ? `Trying ${target.name} again.` : `Attempting an induction on ${target.name}.`;
    reply2(peerFor(target.id)?.open === false ? `${opening} They have hypnosis switched off in ECHS, so it will most likely be refused.` : opening);
  }
  function targetOrAsk(token, usage) {
    const resolved = resolveTarget(token);
    if (resolved) return resolved;
    const pool = others();
    if (!token.trim() && pool.length === 1) {
      return { id: pool[0].MemberNumber, name: displayNameOf(pool[0]) };
    }
    reply2(token.trim() ? `No one here matches "${token.trim()}".` : "Who? Give a name or member number.");
    reply2(usage);
    if (!pool.length) reply2("Nobody else is in the room \u2014 you'll need a member number.");
    else reply2(`In the room: ${pool.map((c) => `${displayNameOf(c)} (${c.MemberNumber})`).join(", ")}`);
    return null;
  }
  function splitNameAndTail(args, max, isTail) {
    const parts = (args ?? "").trim().split(/\s+/).filter(Boolean);
    const tail = [];
    while (tail.length < max && parts.length && isTail(parts[parts.length - 1])) tail.unshift(parts.pop());
    return { name: parts.join(" "), tail };
  }
  function wholeName(args) {
    return (args ?? "").trim().replace(/\s+/g, " ");
  }
  function firstWord(args) {
    return (args ?? "").trim().split(/\s+/)[0] ?? "";
  }
  function reply2(message) {
    log(message);
    tellPlayer(message);
  }
  function describeKeyholders() {
    const owner = getOwnerKeyMode();
    const named = listKeyholders();
    const lines = [
      owner ? `Your BC owner holds your keys (${owner}).` : `Your BC owner does not hold your keys. /echs keyholder owner ${KEY_LEVEL_ARGS} to allow it.`,
      named.length ? `Named: ${named.map((k) => `${k.name} (#${k.id}, ${k.mode})`).join(", ")}.` : `Nobody else holds your keys. /echs keyholder add <name> [${KEY_LEVEL_ARGS}].`
    ];
    const recent = listRemoteChanges().slice(-3);
    if (recent.length) lines.push(`Last changes: ${recent.map((c) => `${c.byName} ${c.what}`).join("; ")}.`);
    lines.push("minimal = only switch off; moderate = also shape your trance; full = everything. Keyholders can also end your Extreme lock.");
    return lines;
  }
  function menuLines() {
    return [
      "Erotic Chat Hypnosis Suite (ECHS) \u2014 most of this works by SPEAKING to someone in a session, not by typing.",
      "  /echs induce <name> \u2014 start hypnotizing someone (the same as the Attempt Hypnosis button); /echs retry tries them again",
      "  /echs help \u2014 open the full on-screen guide: what to say, trust, depth, triggers",
      "  /echs commands \u2014 list every typed command",
      "  /echs match <phrase> \u2014 check what a phrase would do, and why nothing happened",
      "  /echs safeword \u2014 hard stop; clears everything, always works"
    ];
  }
  function commandListLines() {
    const ORDER = ["Session", "Diagnostics", "Data", "Testing"];
    const NOTE = {
      Session: "safeword never fails",
      Diagnostics: "look, change nothing",
      Data: "your settings & stats",
      Testing: "Hypno Testing room only"
    };
    const lines = ["Typed commands \u2014 most features are SPOKEN, not typed:"];
    for (const group of ORDER) {
      if (group === "Testing" && !isTestingMode()) continue;
      const inGroup = COMMANDS.filter((c) => c.group === group);
      if (!inGroup.length) continue;
      const tags = inGroup.map((c) => c.args ? `${c.Tag} ${c.args}` : c.Tag).join(", ");
      lines.push(`${group} (${NOTE[group]}): ${tags}`);
    }
    lines.push("Full illustrated guide: /echs help \xB7 what a phrase does and why not: /echs match <phrase>");
    return lines;
  }
  function installCommands() {
    const metaCommands = [
      {
        Tag: "help",
        Description: "Open the full on-screen guide",
        Action: () => {
          openHelpScreen().then((ok) => {
            if (!ok) reply2(`Couldn't open the guide from here. It's under ${GUIDE_LOCATION}`);
          }).catch(() => reply2(`Couldn't open the guide from here. It's under ${GUIDE_LOCATION}`));
        }
      },
      {
        Tag: "commands",
        Description: "List every typed command",
        Action: () => {
          for (const line of commandListLines()) reply2(line);
        }
      }
    ];
    const hypnoCommand = (Tag) => ({
      Tag,
      Description: Tag === "echs" ? "Erotic Chat Hypnosis Suite \u2014 session control, diagnostics and test commands" : "Same as /echs",
      // An unknown subcommand reaches here with its words as `args` (R132 CommandExecute stops the
      // chain at the first unmatched word). That is where the undocumented `exit_extreme` lives,
      // on purpose: a registered subcommand would be listed by BC's own /help (DW: keep it hidden).
      Action: (args) => {
        if ((args ?? "").trim().toLowerCase() === "exit_extreme") {
          reply2(exitExtreme());
          return;
        }
        for (const line of menuLines()) reply2(line);
      },
      // Fold the argument hint into the Description BC renders, so its own help screen
      // shows it too rather than only our summary line.
      //
      // Every Testing-group command is gated to the testing room HERE, at the one place they
      // are all registered — so the gate covers the whole group at once, including the ones
      // (settrust, relate, …) that never carried their own runtime check and any added later,
      // rather than depending on each Action to remember to check. The help screen already
      // hides the group outside the room; this is what actually stops them running.
      Subcommands: [
        ...metaCommands.map((c) => ({ ...c })),
        ...COMMANDS.map(({ group, args, Description, ...cmd }) => ({
          ...cmd,
          Description: args ? `${args} \u2014 ${Description}` : Description,
          Action: group === "Testing" ? (a) => {
            if (!isTestingMode()) {
              reply2("Not available \u2014 join the Hypno Testing room to use this test command.");
              return;
            }
            cmd.Action(a);
          } : cmd.Action
        }))
      ]
    });
    for (const tag of COMMAND_TAGS) CommandCombine(hypnoCommand(tag));
  }
  function sendToBot(args) {
    if (!isTestingMode()) {
      reply2("Not available \u2014 join the Hypno Testing room to use the test bot.");
      return;
    }
    const text2 = (args ?? "").trim();
    if (!text2) {
      reply2("Usage: /echs bot <command> \u2014 e.g. /echs bot next, /echs bot run 2, /echs bot ok.");
      reply2("Goes over the hidden channel, so it works while you cannot speak. BC's own /bot reaches the test bot too.");
      return;
    }
    const hypnotist = currentHypnotistId();
    const target = hypnotist ?? (others().length === 1 ? others()[0].MemberNumber : null);
    if (target == null) {
      reply2(
        others().length ? `Not in a session, and more than one person is here: ${others().map((c) => `${displayNameOf(c)} (${c.MemberNumber})`).join(", ")}.` : "Nobody else is in the room to send it to."
      );
      return;
    }
    sendHiddenMessage({ type: "test-command", text: text2 }, target);
    const name = nameOrNumber(findCharacter(target), target);
    reply2(`Sent "${text2}" to ${name} (${target})${hypnotist ? " \u2014 your hypnotist" : ""}.`);
    log(`/echs bot -> ${target}: ${text2}`);
  }
  function commandHelp() {
    return COMMANDS.map((c) => ({
      group: c.group,
      tag: c.Tag,
      args: c.args ?? "",
      description: c.Description
    }));
  }
  var suppressNextAction, lastInduced, isNumber, COMMAND_TAGS, KEY_MODE_WORDS, KEY_LEVEL_ARGS, GUIDE_LOCATION, COMMANDS;
  var init_commands = __esm({
    "src/commands.ts"() {
      init_log();
      init_names();
      init_notify();
      init_effects();
      init_voice();
      init_illusion();
      init_arousal();
      init_drugs();
      init_storage();
      init_keyholder();
      init_access();
      init_trust();
      init_storage();
      init_triggers();
      init_carry();
      init_messaging();
      init_session();
      init_recovery();
      init_extreme();
      init_badge();
      init_planted();
      init_menu();
      init_keylock();
      init_depth();
      suppressNextAction = false;
      lastInduced = null;
      isNumber = (w) => w !== "" && Number.isFinite(Number(w));
      COMMAND_TAGS = ["echs", "hypno"];
      KEY_MODE_WORDS = KEY_LEVEL_WORDS;
      KEY_LEVEL_ARGS = "minimal|moderate|full";
      GUIDE_LOCATION = `Preferences > Extensions > ${EXTENSION_BUTTON_TEXT} \u2014 the ? button (or the Help button in the remote panel).`;
      COMMANDS = [
        // --- Session flow. These stay usable in any state; safeword especially must
        // never be conditional on anything (design doc's hard floor). ---
        {
          Tag: "agree",
          group: "Session",
          Description: "Accept a hypnosis attempt \u2014 cooperative, improves their roll. Under: stop resisting",
          Action: () => answerPrompt("agree")
        },
        {
          Tag: "ignore",
          group: "Session",
          Description: "Neither help nor resist a hypnosis attempt (or, under, going deeper)",
          Action: () => answerPrompt("ignore")
        },
        {
          Tag: "fight",
          group: "Session",
          Description: "Resist a hypnosis attempt \u2014 lowers their roll. Under: push back up, and fight going deeper",
          Action: () => answerPrompt("fight")
        },
        {
          Tag: "trust",
          group: "Session",
          args: "<name|number>",
          Description: "Give a hypnotist your trust: their next induction in 5 minutes skips the question and goes easier",
          Action: (args) => {
            const target = wholeName(args) ? targetOrAsk(wholeName(args), "usage: /echs trust <name or member number>") : null;
            if (!wholeName(args)) reply2("Who? usage: /echs trust <name or member number>");
            if (target) reply2(giveTrust(target.id, target.name));
          }
        },
        {
          Tag: "wake",
          group: "Session",
          Description: "Wake yourself, if the trance is shallow enough",
          Action: () => selfWake()
        },
        {
          Tag: "stay",
          group: "Session",
          Description: "When your trance's time is up and you are asked, stay under for as long again",
          Action: () => answerExtend(true)
        },
        {
          Tag: "safeword",
          group: "Session",
          Description: "Hard stop: clears the trance and every effect. Always works.",
          Action: () => safeword()
        },
        {
          // The one to reach for after a reconnect, or any time the question is "why can I not
          // do that". `session` answers what PHASE you are in and what you have permitted;
          // this answers what is actually on you, which is a different question and was the
          // one with no command behind it.
          Tag: "effects",
          group: "Session",
          Description: "Show everything currently affecting you, and what would survive a reconnect",
          Action: () => {
            for (const line of describeCurrentState()) reply2(line);
            const held = listTriggers().filter(isTriggerInEffect);
            reply2(
              held.length ? `triggers holding you: ${held.map((t) => `"${t.actions.join(", ")}" (by ${t.installedByName})`).join("; ")}` : "no trigger is holding you"
            );
            reply2(describeCarry());
            reply2(describeSavedState());
            reply2("Out of any of it: /echs safeword.");
          }
        },
        {
          Tag: "session",
          group: "Session",
          Description: "Show your session state and which permissions are granted",
          Action: () => reply2(describeSession())
        },
        {
          // Crafted drinks and cigarettes (drugs.ts). The level fades on its own and is never saved,
          // so this is the only way to see it, and to see why a drink did nothing.
          Tag: "drugs",
          group: "Session",
          Description: "Show how much a crafted drink or cigarette is affecting you",
          Action: () => reply2(describeDrugs())
        },
        {
          // Bypasses matching, permissions and the session entirely — calls BC's pose
          // API directly. If this works but saying "kneel" doesn't, the problem is in
          // our gating; if this fails too, it's the pose API itself.
          Tag: "kneel",
          group: "Diagnostics",
          Description: "Kneel directly, bypassing matching, permissions and session",
          Action: () => {
            if (extremeLocked()) {
              reply2(extremeRefusal());
              return;
            }
            setSuggestedPose("Kneel");
            reply2(
              `pose set directly. ActivePose=${JSON.stringify(Player?.ActivePose)} PoseMapping.BodyLower=${Player?.PoseMapping?.BodyLower} IsKneeling=${Player?.IsKneeling?.()}`
            );
          }
        },
        {
          Tag: "stand",
          group: "Diagnostics",
          Description: "Stand directly, bypassing matching, permissions and session",
          Action: () => {
            if (extremeLocked()) {
              reply2(extremeRefusal());
              return;
            }
            setSuggestedPose(null);
            reply2(
              `pose reset directly. ActivePose=${JSON.stringify(Player?.ActivePose)} PoseMapping.BodyLower=${Player?.PoseMapping?.BodyLower} IsKneeling=${Player?.IsKneeling?.()}`
            );
          }
        },
        {
          // Reports what the parser makes of a phrase without needing a live session,
          // so a line that "does nothing" can be pinned on matching vs. permissions.
          Tag: "match",
          group: "Diagnostics",
          args: "<phrase>",
          Description: "Report what a spoken phrase would trigger, and why not",
          Action: (args) => {
            if (!args.trim()) {
              reply2("usage: /echs match <phrase to test>");
              return;
            }
            reply2(`"${args.trim()}" \u2192 ${describeMatch(args)}`);
          }
        },
        {
          // Jumps straight to a trust level without playing to it. Back-solves the
          // interaction count that produces the value, since counts are what's stored.
          Tag: "settrust",
          group: "Testing",
          args: "[name|number] <0-100>",
          Description: "Jump trust to a value without playing to it",
          Action: (args) => {
            const usage = "usage: /echs settrust [name or member number] <0-100>";
            const { name: token, tail } = splitNameAndTail(args, 1, isNumber);
            const value = tail.length ? Number(tail[0]) : NaN;
            if (!Number.isFinite(value)) {
              reply2(usage);
              return;
            }
            const target = targetOrAsk(token, usage);
            if (!target) return;
            const entry = setTrustValue(target.id, target.name, value);
            reply2(
              `trust with ${trustEntryLabel(entry)} \u2192 ${trustWith(target.id).toFixed(1)} (${entry.interactions.toFixed(1)} interactions)`
            );
          }
        },
        {
          // BC relationships need an actual owner or lover to test against, which is not
          // something you can arrange on demand. This pretends, per member number, so the
          // floors and the category rules can be exercised with one alt.
          Tag: "relate",
          group: "Testing",
          args: "[name|number] <none|friend|lover|owner|clear>",
          Description: "Pretend a BC relationship with someone, to test the trust floors",
          Action: (args) => {
            const usage = "usage: /echs relate [name or member number] <none|friend|lover|owner|clear>";
            const parts = args.trim().split(/\s+/).filter(Boolean);
            if (!parts.length) {
              const all = listRelationshipOverrides();
              reply2(all.length ? "test overrides:" : "no relationship overrides set");
              all.forEach((o) => reply2(`  ${nameOrNumber(findCharacter(o.memberId), o.memberId)} \u2192 ${o.kind}`));
              reply2(usage);
              return;
            }
            const KINDS = ["none", "friend", "lover", "owner", "clear"];
            const split = splitNameAndTail(args, 1, (w) => KINDS.includes(w.toLowerCase()));
            const token = split.name;
            const kind = (split.tail[0] ?? parts[parts.length - 1]).toLowerCase();
            if (!["none", "friend", "lover", "owner", "clear"].includes(kind)) {
              reply2(usage);
              return;
            }
            const target = targetOrAsk(token, usage);
            if (!target) return;
            setRelationshipOverride(target.id, kind === "clear" ? null : kind);
            reply2(`${target.name}: ${describeRelationship(target.id)}`);
            reply2(
              `  access \u2014 session ${accessFor(target.id, "session").toFixed(1)}, arousal ${accessFor(target.id, "arousal").toFixed(1)}, deceptive ${accessFor(target.id, "deceptive").toFixed(1)}, persistent ${accessFor(target.id, "persistent").toFixed(1)}`
            );
          }
        },
        {
          Tag: "decay",
          group: "Testing",
          args: "[never|veryslow|slow|typical|fast|veryfast]",
          Description: "Read or set how fast trust fades without contact",
          Action: (args) => {
            const token = firstWord(args).toLowerCase();
            if (!token) {
              reply2(`trust decay: ${getDecayRate()} \u2014 ${DECAY_RATES.map((r) => r.key).join(", ")}`);
              return;
            }
            if (!DECAY_RATES.some((r) => r.key === token)) {
              reply2(`usage: /echs decay <${DECAY_RATES.map((r) => r.key).join("|")}>`);
              return;
            }
            if (extremeLocked()) {
              reply2(extremeRefusal());
              return;
            }
            if (keyLocked()) {
              reply2(keyLockRefusal());
              return;
            }
            setDecayRate(token);
            reply2(`trust decay set to ${token}`);
          }
        },
        {
          Tag: "setexp",
          group: "Testing",
          args: "<0-100>",
          Description: "Jump subject experience to a value",
          Action: (args) => {
            const value = Number(firstWord(args));
            if (!Number.isFinite(value)) {
              reply2("usage: /echs setexp <0-100>");
              return;
            }
            reply2(`experience \u2192 ${setExperienceValue(value).toFixed(1)}`);
          }
        },
        {
          Tag: "export",
          group: "Data",
          Description: "Print your settings as a blob you can copy and keep",
          Action: () => {
            reply2("Copy the line below. /echs import <blob> restores it.");
            reply2(exportSettings());
          }
        },
        {
          Tag: "import",
          group: "Data",
          args: "<blob>",
          Description: "Replace all settings with a previously exported blob",
          Action: (args) => {
            if (settingsLocked()) {
              reply2(extremeLocked() ? extremeRefusal() : keyLocked() && !ownLocked() ? keyLockRefusal() : IMPORT_LOCKED_MESSAGE);
              return;
            }
            const result = importSettings(args);
            reply2(result.ok ? `Imported: ${result.message}` : `Import failed: ${result.message}`);
          }
        },
        {
          // Two-step on purpose: this throws away every stat and toggle, and a single
          // mistyped command shouldn't be able to do that.
          Tag: "reset",
          group: "Data",
          Description: "Wipe all settings and stats back to defaults (asks first)",
          Action: (args) => {
            if (firstWord(args).toLowerCase() !== "confirm") {
              if (isHypnotized()) {
                reply2(
                  "This erases all trust, experience and settings. You are also in a trance right now \u2014 resetting will end it and release everything first. Run: /echs reset confirm"
                );
                reply2("(If you only want out of the trance, /echs safeword does that and keeps your settings.)");
                return;
              }
              reply2("This erases all trust, experience and settings. Run: /echs reset confirm");
              return;
            }
            reply2(resetSettings());
          }
        },
        {
          // The dropdown on the Triggers tab does the same thing. This exists because a setting
          // you can only reach by opening a screen is a setting that cannot be scripted, and the
          // test bot drives everything else by command.
          Tag: "triggerdecay",
          group: "Data",
          args: "[rate]",
          Description: "How fast planted triggers fade without reinforcement (separate from trust decay)",
          Action: (args) => {
            const token = firstWord(args).toLowerCase();
            if (!token) {
              reply2(`Triggers fade: ${DECAY_RATES.find((r) => r.key === getTriggerDecayRate())?.label ?? "Never"} \u2014 ${describeDecayPace()}.`);
              reply2(`Options: ${DECAY_RATES.map((r) => r.key).join(", ")}.`);
              return;
            }
            const rate = DECAY_RATES.find((r) => r.key === token);
            if (!rate) {
              reply2(`No such rate "${token}". Options: ${DECAY_RATES.map((r) => r.key).join(", ")}.`);
              return;
            }
            if (extremeLocked()) {
              reply2(extremeRefusal());
              return;
            }
            if (keyLocked()) {
              reply2(keyLockRefusal());
              return;
            }
            setTriggerDecayRate(rate.key);
            reply2(`Planted triggers now fade: ${rate.label} \u2014 ${describeDecayPace(rate.key)}.`);
            reply2(
              "Deeper plantings fade more slowly, and neglect compounds: the longer one goes unused the faster it sheds. Firing it slows that; only a re-induction resets it."
            );
          }
        },
        {
          // Per-person access (v1.17.0, DW 2026-11-26): Blocked / Normal / Toy, beside the Access tab and
          // the Stats tab. A member number works for someone not in the room.
          Tag: "access",
          group: "Data",
          args: "[<name|number> blocked|normal|toy]",
          Description: "Block someone from hypnotizing you, or give them toy access; with nothing after it, lists who has a level",
          Action: (args) => {
            const words = (args ?? "").trim().split(/\s+/).filter(Boolean);
            if (!words.length || words.length === 1 && words[0].toLowerCase() === "list") {
              for (const line of describeAccess()) reply2(line);
              return;
            }
            const level2 = toAccessLevel((words[words.length - 1] ?? "").toLowerCase());
            const token = words.slice(0, -1).join(" ");
            if (!level2 || !token) {
              reply2("Usage: /echs access <name or member number> blocked|normal|toy");
              return;
            }
            const listed = accessList().find((e) => e.name.toLowerCase() === token.toLowerCase());
            const target = resolveTarget(token) ?? (listed ? { id: listed.id, name: listed.name } : null);
            if (!target) {
              reply2(`No one here matches "${token}". Use their member number if they are not in the room.`);
              return;
            }
            reply2(changeAccess(target.id, target.name, level2));
          }
        },
        {
          // Keyholders (v1.14.0, job5.md): who may change your settings from their side, and how far.
          Tag: "keyholder",
          group: "Data",
          args: `[add <name|number> [${KEY_LEVEL_ARGS}] | remove <name|number> | owner <off|${KEY_LEVEL_ARGS}> | request <name> [${KEY_LEVEL_ARGS}]]`,
          Description: "Choose who may change your ECHS settings for you (minimal = only switch off; moderate = also shape your trance; full = everything)",
          Action: (args) => {
            const words = (args ?? "").trim().split(/\s+/).filter(Boolean);
            const sub = (words[0] ?? "").toLowerCase();
            if (!sub || sub === "list") {
              for (const line of describeKeyholders()) reply2(line);
              return;
            }
            if (sub === "request") {
              const typedLevel = words.length > 2 ? toKeyMode((words[words.length - 1] ?? "").toLowerCase()) : null;
              const token = words.slice(1, typedLevel ? -1 : void 0).join(" ");
              const target = token ? resolveTarget(token) : null;
              if (!target) {
                reply2(token ? `No one here matches "${token}".` : `Usage: /echs keyholder request <name> [${KEY_LEVEL_ARGS}]`);
                return;
              }
              if (target.id === Player?.MemberNumber) {
                reply2("You can't ask yourself for your own keys.");
                return;
              }
              reply2(requestKeys(target.id, typedLevel ?? "minimal"));
              return;
            }
            if (extremeLocked()) {
              reply2(extremeRefusal());
              return;
            }
            if (ownLocked()) {
              reply2("Your settings are locked while a session is on you, and so is who holds your keys.");
              return;
            }
            if (keysLocked()) {
              reply2(keysLockRefusal());
              return;
            }
            const locker = keyLockHolder();
            const lockerNamedFull = !!locker && listKeyholders().some((k) => k.id === locker.id && k.mode === "full");
            const keepsLocker = (what) => reply2(`${locker?.name} locked your settings, so ${what} while the lock holds. Any of your full keyholders can unlock it.`);
            if (sub === "owner") {
              const word = (words[1] ?? "").toLowerCase();
              const m = word === "off" ? "off" : toKeyMode(word);
              if (!m) {
                reply2(`Usage: /echs keyholder owner <off|${KEY_LEVEL_ARGS}>`);
                return;
              }
              if (locker && !lockerNamedFull && m !== "full") {
                keepsLocker("your BC owner's keys stay full");
                return;
              }
              setOwnerKeyMode(m === "off" ? null : m);
              for (const c of others()) announceKeysTo(c.MemberNumber);
              reply2(
                m === "off" ? "Your BC owner is not your keyholder now (unless you named them too)." : `Your BC owner is your keyholder: ${KEY_MODE_WORDS[m]}, while you are in a room together, even under Extreme, and they can end your Extreme lock.`
              );
              return;
            }
            if (sub === "add" || sub === "remove") {
              const typedLevel = sub === "add" && words.length > 2 ? toKeyMode((words[words.length - 1] ?? "").toLowerCase()) : null;
              const token = words.slice(1, typedLevel ? -1 : void 0).join(" ");
              if (!token) {
                reply2(`Usage: /echs keyholder ${sub} <name or member number>${sub === "add" ? ` [${KEY_LEVEL_ARGS}]` : ""}`);
                return;
              }
              if (sub === "remove") {
                const id = /^\d+$/.test(token) ? Number(token) : listKeyholders().find((k) => k.name.toLowerCase() === token.toLowerCase())?.id ?? resolveTarget(token)?.id;
                if (locker && id === locker.id) {
                  keepsLocker("you can't take their keys back");
                  return;
                }
                if (!id || !removeKeyholder(id)) {
                  reply2(`"${token}" is not one of your keyholders. /echs keyholder lists them.`);
                  return;
                }
                announceKeysTo(id);
                reply2(`Removed. They can no longer change your settings${getOwnerKeyMode() ? " (unless they are your BC owner, which you allow)" : ""}.`);
                return;
              }
              const target = resolveTarget(token);
              if (!target) {
                reply2(`No one here matches "${token}". Use their member number if they are not in the room.`);
                return;
              }
              if (target.id === Player?.MemberNumber) {
                reply2("You can't be your own keyholder.");
                return;
              }
              const mode = typedLevel ?? "minimal";
              if (locker && target.id === locker.id && mode !== "full") {
                keepsLocker("their keys stay full");
                return;
              }
              if (!setKeyholder(target.id, target.name, mode)) {
                reply2("You already have the most keyholders allowed (10). Remove one first.");
                return;
              }
              announceKeysTo(target.id);
              reply2(`${target.name} is your keyholder: ${KEY_MODE_WORDS[mode]}, while you are in a room together, even under Extreme, and they can end your Extreme lock. Remove them any time with /echs keyholder remove ${target.name}.`);
              return;
            }
            reply2(`Usage: /echs keyholder [add <name|number> [${KEY_LEVEL_ARGS}] | remove <name|number> | owner <off|${KEY_LEVEL_ARGS}> | request <name> [${KEY_LEVEL_ARGS}]]`);
          }
        },
        {
          Tag: "triggers",
          group: "Diagnostics",
          // `full` is advertised only where it works. A getter, not a fixed value, because testing
          // mode is now a runtime room check: read afresh each time the help is drawn, the hint
          // appears in the testing room and is gone outside it, so the screen never documents an
          // argument that would ignore you.
          get args() {
            return isTestingMode() ? "[number] [full]" : "[number]";
          },
          Description: "List the triggers planted in you; add a number to see what one does",
          Action: (args) => {
            const words = args.trim().toLowerCase().split(/\s+/).filter(Boolean);
            const full = isTestingMode() && words.includes("full");
            const number = words.find((w) => w !== "full");
            if (number !== void 0) {
              describeTriggerDetail(Number(number), full).forEach(reply2);
              return;
            }
            const lines = describeTriggerList(full);
            lines.forEach(reply2);
            if (lines.length > 1 && getTriggerView() !== "hidden") {
              reply2(
                "See what one does with /echs triggers <number>. Forget one with /echs forgettrigger <number> (not while it is holding you; /echs safeword is the way out of that)."
              );
            }
          }
        },
        {
          Tag: "forgettrigger",
          group: "Data",
          args: "<number|all>",
          Description: "Forget a planted trigger by its number from /echs triggers, or all (asks first)",
          Action: (args) => {
            const token = args.trim().toLowerCase();
            if (!token) {
              reply2("usage: /echs forgettrigger <number|all>  (see /echs triggers)");
              return;
            }
            if (extremeLocked()) {
              reply2(extremeRefusal());
              return;
            }
            const all = listTriggers();
            if (token === "all" || token === "all confirm") {
              if (!all.length) {
                reply2("no triggers planted");
                return;
              }
              const refusal = clearAllRefusal();
              if (refusal) {
                reply2(refusal);
                return;
              }
              if (token === "all") {
                reply2(
                  `This forgets ${all.length === 1 ? "the 1 trigger" : `all ${all.length} triggers`} planted in you, including any you cannot see, and cannot be undone. Type /echs forgettrigger all confirm to do it.`
                );
                return;
              }
              reply2(`forgot ${forgetAllTriggers()} trigger(s)`);
              return;
            }
            const index = Number(token);
            if (!Number.isInteger(index) || index < 1 || index > all.length) {
              reply2(`no trigger ${token} \u2014 you have ${all.length}. See /echs triggers.`);
              return;
            }
            if (isTriggerInEffect(all[index - 1])) {
              reply2(
                `Trigger ${index} is holding you right now, so it can't be deleted. Wait for it to wear off, have whoever set it release you, or use /echs safeword \u2014 that always works, from any state.`
              );
              return;
            }
            const gone = forgetTrigger(all[index - 1].key);
            reply2(gone ? `forgot trigger ${index}` : "nothing forgotten");
          }
        },
        {
          // A hypnotist's own list (planted.ts). Whoever is in the room is asked first, which takes a
          // moment, so the answer is printed once they have had time to reply.
          Tag: "planted",
          group: "Session",
          args: "[name|number]",
          Description: "List the triggers you planted in someone, or in everyone you have notes on",
          Action: (args) => {
            const token = wholeName(args);
            const here = new Set(others().map((c) => c.MemberNumber));
            let subjects;
            if (token) {
              const id = findPlantedSubject(token) ?? resolveTarget(token)?.id ?? null;
              if (id == null) {
                reply2(`No one here, and nobody in your notes, matches "${token}".`);
                return;
              }
              subjects = [id];
            } else {
              subjects = plantedSubjects();
              if (!subjects.length) {
                reply2("You have no notes on any planted triggers yet. A trigger is noted when it is saved.");
                return;
              }
            }
            const nameOf3 = (id) => resolveTarget(String(id))?.name ?? `#${id}`;
            const print = () => subjects.forEach((id) => describePlanted(id, nameOf3(id)).forEach(reply2));
            const asking = subjects.filter((id) => here.has(id));
            subjects.filter((id) => !here.has(id)).forEach(forgetAsked);
            if (!asking.length) {
              print();
              return;
            }
            asking.forEach((id) => askPlanted(id));
            setTimeout(print, PLANTED_ASK_MS);
          }
        },
        {
          Tag: "icons",
          group: "Diagnostics",
          Description: "Why the spiral over ECHS players is or isn't showing on your screen",
          Action: () => describeIcons().forEach(reply2)
        },
        {
          Tag: "storage",
          group: "Diagnostics",
          Description: "Where settings loaded from, and what each source holds",
          Action: () => describeStorage().forEach(reply2)
        },
        {
          // Browser-console diagnostics, off by default so other mod developers' devtools stay
          // clear. Not a Testing command: a player may be asked to turn it on to send a report.
          Tag: "debug",
          group: "Diagnostics",
          args: "[on|off]",
          Description: "Switch the add-on's routine console lines on or off (this browser only)",
          Action: (args) => {
            const word = firstWord(args).toLowerCase();
            if (word && word !== "on" && word !== "off") {
              reply2("usage: /echs debug [on|off] \u2014 with nothing, it switches to the other setting.");
              return;
            }
            const on = word ? word === "on" : !isDebugFlagOn();
            const saved = setDebugFlag(on);
            reply2(`Console debug lines are now ${on ? "ON" : "OFF"} for this browser.${saved ? "" : " (Couldn't save that \u2014 it lasts until you reload.)"}`);
            if (on) reply2("They are filed under the console's Verbose (Chrome) or Debug (Firefox) level \u2014 switch that on to see them.");
            else if (isDebugLogging()) reply2("They stay on while you're in the Hypno Testing room.");
          }
        },
        {
          // YOUR OWN number, never anyone else's — the only skill value a command will print, by
          // the same rule that keeps trust and experience to a sought-out screen (§5a). What the
          // far side then honours is their setting and is deliberately invisible to you.
          Tag: "skill",
          group: "Diagnostics",
          Description: "Show your own hypnotist skill, and how it is read",
          Action: () => {
            if (extremeLocked()) {
              reply2(extremeRefusal());
              return;
            }
            const v = skillValue();
            reply2(`Your skill reads ${v.toFixed(1)}/100, from ${skillCount().toFixed(2)} of practice (every attempt counts, a success counts more).`);
            reply2("It travels with each induction you attempt. How much of it lands is the other person's setting \u2014 you are never told.");
            reply2(`Your own honour of others' skill is set to: ${SKILL_HONOUR_RUNGS.find((r) => r.key === getSkillHonour())?.label ?? "Only from people I trust"}.`);
          }
        },
        {
          Tag: "induce",
          group: "Session",
          args: "[name|number]",
          Description: "Attempt an induction on someone, the same as the remote's button",
          Action: (args) => {
            const target = targetOrAsk(wholeName(args), "usage: /echs induce [name or member number]");
            if (!target) return;
            startInduction(target);
          }
        },
        {
          Tag: "retry",
          group: "Session",
          Description: "Try again on the last person you attempted",
          Action: () => {
            if (!lastInduced) {
              reply2("You haven't attempted anyone yet this session \u2014 use /echs induce [name].");
              return;
            }
            const still = others().some((c) => c?.MemberNumber === lastInduced.id);
            if (!still) {
              reply2(`${lastInduced.name} isn't in the room any more.`);
              return;
            }
            startInduction(lastInduced);
          }
        },
        {
          Tag: "chance",
          group: "Diagnostics",
          args: "[name|number]",
          Description: "Show the induction chance for each choice against someone",
          Action: (args) => {
            if (extremeLocked()) {
              reply2(extremeRefusal());
              return;
            }
            const target = targetOrAsk(wholeName(args), "usage: /echs chance [name or member number]");
            if (target) describeChances(target.id).forEach(reply2);
          }
        },
        {
          Tag: "freeze",
          group: "Testing",
          Description: "Apply the Freeze effect to yourself",
          Action: () => reply2(
            applyEffect("Freeze") ? "Freeze applied" : "Freeze failed \u2014 no Emoticon item found"
          )
        },
        {
          Tag: "unfreeze",
          group: "Testing",
          Description: "Remove the Freeze effect from yourself",
          Action: () => reply2(
            removeEffect("Freeze") ? "Freeze removed" : "Freeze wasn't applied"
          )
        },
        {
          // Same job as /echs kneel: exercise the arousal API with no matching, permission
          // or session in the way, so "saying it did nothing" can be pinned on the gates
          // rather than on BC's arousal system.
          Tag: "arousal",
          group: "Testing",
          args: "<none|light|high|full|orgasm|deny|allow>",
          Description: "Drive arousal directly, bypassing matching, permissions and session",
          Action: (args) => {
            const what = firstWord(args).toLowerCase();
            if (!arousalAvailable()) {
              reply2(
                "arousal is switched off for this character \u2014 set Preferences > Arousal to something other than Inactive"
              );
              return;
            }
            if (what === "orgasm") {
              reply2(`forced orgasm: ${forceOrgasm()}`);
              return;
            }
            if (what === "deny" || what === "allow") {
              setOrgasmDenied(what === "deny");
              reply2(`orgasm denial ${what === "deny" ? "applied" : "released"} (DenialMode effect)`);
              return;
            }
            if (!(what in AROUSAL_LEVELS)) {
              reply2(`usage: /echs arousal ${Object.keys(AROUSAL_LEVELS).join("|")}|orgasm|deny|allow`);
              return;
            }
            setArousalLevel(what);
            reply2(
              `arousal set to ${what} (${AROUSAL_LEVELS[what]}). Progress=${Player?.ArousalSettings?.Progress} Active=${Player?.ArousalSettings?.Active}`
            );
          }
        },
        {
          Tag: "carry",
          group: "Diagnostics",
          args: "[drop]",
          Description: "Show what is set to outlive the trance, or drop it",
          Action: (args) => {
            if (firstWord(args).toLowerCase() === "drop") {
              if (extremeLocked()) {
                reply2(extremeRefusal());
                return;
              }
              reply2(releaseCarried("dropped by command") ? "carried suggestions released" : "nothing was carried");
              return;
            }
            reply2(describeCarry());
          }
        },
        {
          // Bypasses matching, permissions, trust and session, like /echs kneel. Also the
          // quickest way to confirm the draw hook is alive at all.
          Tag: "illusion",
          group: "Testing",
          args: "<on|off>",
          Description: "Freeze/release your own view of your clothes, bypassing all gates",
          Action: (args) => {
            const word = firstWord(args).toLowerCase();
            if (word === "on") freezeAppearance();
            else if (word === "off") clearIllusion();
            reply2(describeIllusion());
          }
        },
        {
          Tag: "suppress",
          group: "Testing",
          Description: "Arm a one-shot swallow of the next incoming Action message",
          Action: () => {
            suppressNextAction = true;
            reply2(
              "armed: next incoming Action-type message will be logged and suppressed"
            );
          }
        },
        {
          Tag: "wardrobeblock",
          group: "Testing",
          args: "<on|off>",
          Description: "Toggle the BlockWardrobe effect on yourself",
          Action: (args) => {
            const on = firstWord(args).toLowerCase() !== "off";
            const ok = on ? applyEffect("BlockWardrobe") : removeEffect("BlockWardrobe");
            reply2(
              ok ? `wardrobe block ${on ? "ON" : "OFF"}` : "wardrobe block failed \u2014 no Emoticon item found"
            );
          }
        },
        {
          Tag: "ping",
          group: "Testing",
          args: "[name|number]",
          Description: "Send a hidden-message round trip to test the channel",
          Action: (args) => {
            const target = targetOrAsk(wholeName(args), "usage: /echs ping [name or member number]");
            if (!target) return;
            sendHiddenMessage({ type: "ping", at: Date.now() }, target.id);
            reply2(`sent ping to ${target.name} (${target.id})`);
          }
        },
        {
          Tag: "bumptrust",
          group: "Testing",
          args: "[name|number] <n>",
          Description: "Add n interactions (conversation is 1, an induction is 5)",
          Action: (args) => {
            const usage = "usage: /echs bumptrust [name or member number] <interactions>";
            const { name: token, tail } = splitNameAndTail(args, 1, isNumber);
            const delta = tail.length ? Number(tail[0]) : wholeName(args) ? NaN : 1;
            if (!Number.isFinite(delta)) {
              reply2(usage);
              return;
            }
            const target = targetOrAsk(token, usage);
            if (!target) return;
            const entry = addInteractions(target.id, target.name, delta);
            reply2(
              `trust with ${trustEntryLabel(entry)} \u2192 ${trustWith(target.id).toFixed(1)} (${entry.interactions.toFixed(1)} interactions)`
            );
          }
        },
        {
          // The escape hatch that was missing. A junk entry could previously only be removed by
          // resetting everything, which also throws away every real relationship — so the cost
          // of one bad row was the whole dataset.
          //
          // Takes a raw member number as well as a name, deliberately: the row you most want to
          // delete is the one that should not exist, and such a row is often for somebody who is
          // not in the room to be named.
          Tag: "forgettrust",
          group: "Data",
          args: "<name|number>",
          Description: "Delete a stored trust entry outright (the [x] on the Stats tab does the same)",
          Action: (args) => {
            const token = wholeName(args);
            if (!token) {
              reply2("Usage: /echs forgettrust <name|number>. /echs logtrust lists them with their numbers.");
              return;
            }
            const byNumber = /^\d+$/.test(token) ? Number(token) : null;
            const entry = byNumber ? listTrustRaw().find((t) => t.memberId === byNumber) : listTrustRaw().find((t) => t.memberName?.toLowerCase() === token.toLowerCase());
            if (!entry) {
              reply2(`No stored trust entry matches "${token}". /echs logtrust shows what is stored.`);
              return;
            }
            forgetTrust(entry.memberId);
            reply2(`Forgot ${trustEntryLabel(entry)} \u2014 ${entry.interactions.toFixed(1)} interactions gone.`);
          }
        },
        {
          // TESTING ONLY. Depth normally comes from the induction roll, which means every check
          // of a depth gate is at the mercy of chance — you cannot ask "does Deep unlock the
          // illusion" without rolling until you get a Deep. This sets it directly.
          //
          // Two numbers, because one would hide the thing most worth testing: `full earned`
          // lets the earned-only rule be exercised deliberately. `/echs depth 80 20` is a
          // subject who is deep because they are aroused, and must still be refused a trigger.
          Tag: "depth",
          group: "Testing",
          args: "<0-100> [earned]",
          Description: "TESTING: force the current trance depth, and optionally the earned half",
          Action: (args) => {
            if (!isTestingMode()) {
              reply2("Not available \u2014 join the Hypno Testing room to use this.");
              return;
            }
            const parts = (args ?? "").trim().split(/\s+/).filter(Boolean);
            if (!parts.length) {
              reply2(`Depth now: ${currentDepth()} full / ${currentDepthEarned()} earned (${tierLabel(tierOf(currentDepth()))}).`);
              reply2("Usage: /echs depth <0-100> [earned]. Try `/echs depth 80 20` for an aroused-but-unearned trance.");
              return;
            }
            const full = Math.max(0, Math.min(100, Number(parts[0]) || 0));
            const earned = parts.length > 1 ? Math.max(0, Math.min(100, Number(parts[1]) || 0)) : full;
            setCurrentDepths(full, earned);
            reply2(
              `Depth forced to ${currentDepth()} full / ${currentDepthEarned()} earned \u2014 ${tierLabel(tierOf(currentDepth()))}. This does NOT start a session; it only sets the number gates read. For suggestions to land you also need a live session \u2014 see /echs trance.`
            );
          }
        },
        {
          // Under our own tag, never a top-level /bot: that name is BC's. See sendToBot.
          Tag: "bot",
          group: "Testing",
          args: "<command>",
          Description: "TESTING: send a command to the test bot (works while silenced)",
          Action: sendToBot
        },
        {
          // TESTING ONLY, and the missing half of /echs depth.
          //
          // Depth alone was never enough: handleSpokenLine() checks isSessionActiveWith(sender)
          // BEFORE it consults any depth gate, so a forced depth with no session refused every
          // suggestion and looked exactly like a broken feature. This starts a real session at
          // a chosen depth in one step, which is what the depth scenarios actually need.
          Tag: "trance",
          group: "Testing",
          args: "[who] [depth] [earned]",
          Description: "TESTING: go straight under with someone, at a chosen depth, skipping the roll",
          Action: (args) => {
            if (!isTestingMode()) {
              reply2("Not available \u2014 join the Hypno Testing room to use this.");
              return;
            }
            const isDepth = (w) => /^\d{1,3}$/.test(w) && Number(w) <= 100;
            const { name: token, tail: depths } = splitNameAndTail(args, 2, isDepth);
            const target = targetOrAsk(token, "Usage: /echs trance [who] [depth] [earned]");
            if (!target) return;
            const full = depths.length ? Number(depths[0]) : 80;
            const earned = depths.length > 1 ? Number(depths[1]) : full;
            const refused = forceTrance(target.id, full, earned);
            if (refused) {
              reply2(`Can't: ${refused}.`);
              return;
            }
            reply2(
              `Under with ${target.name} (${target.id}) at depth ${full} full / ${Math.min(full, earned)} earned \u2014 ${tierLabel(tierOf(currentDepth()))}. No roll, no trust awarded. /echs wake to come out.`
            );
          }
        },
        {
          // TESTING ONLY, and the piece the decay scenario is blocked on.
          //
          // Trigger strength is derived from a clock, and every reading after the first one is
          // days away: even at *very fast* a Deep planting takes twelve hours to die. So the
          // scenario could watch a trigger start to fade and could not reach the compounding, the
          // firing credit, the ghost threshold or the sweep — four of its five expected results.
          // Turning the rate up further does not help, because a rate fast enough to sit through
          // is a rate too coarse to see the tier discount in.
          //
          // By NUMBER, not phrase — the same reasoning as /echs forgettrigger. The phrase is
          // hidden from the subject unless they asked to see it, and a testing command must not
          // be the way round that.
          Tag: "agetrigger",
          group: "Testing",
          args: "[days] [number]",
          Description: "TESTING: wind a planted trigger's decay clock back, so fading can be watched",
          Action: (args) => {
            if (!isTestingMode()) {
              reply2("Not available \u2014 join the Hypno Testing room to use this.");
              return;
            }
            const parts = (args ?? "").trim().split(/\s+/).filter(Boolean);
            const days = parts.length ? Number(parts[0]) : 1;
            if (!Number.isFinite(days)) {
              reply2("Usage: /echs agetrigger [days] [number] \u2014 see /echs triggers for the numbering.");
              reply2("Bare, it ages every planted trigger by one day. A number picks just that one.");
              reply2("Relative, so `1` twice is two days. A negative number winds the clock forward again.");
              reply2(`Triggers currently fade: ${describeDecayPace()}. /echs triggerdecay changes that.`);
              return;
            }
            const index = parts.length > 1 ? Number(parts[1]) : void 0;
            if (index !== void 0 && !Number.isInteger(index)) {
              reply2(`"${parts[1]}" is not a trigger number. /echs triggers lists them by number.`);
              return;
            }
            const result = ageTriggers(days, index);
            if (result.refusal) {
              reply2(`Can't: ${result.refusal}.`);
              return;
            }
            reply2(`Aged ${result.aged} trigger(s) by ${days} day(s) \u2014 strength before and after:`);
            result.lines.forEach(reply2);
            reply2(
              "The firing credit is untouched \u2014 only the clock moved. One aged to nothing is swept on the next /echs triggers, unless it is holding you."
            );
            reply2(`Undo this exact move with /echs agetrigger ${-days}${index !== void 0 ? ` ${index}` : ""}.`);
          }
        },
        {
          // The companion to the above, and the one to read when something will not fire: it
          // answers "what would work right now" in one screen rather than by trying things.
          Tag: "gates",
          group: "Diagnostics",
          Description: "Show every depth gate, what it needs, and whether you are deep enough now",
          Action: () => {
            if (extremeLocked()) {
              reply2(extremeRefusal());
              return;
            }
            const full = currentDepth();
            const earned = currentDepthEarned();
            reply2(
              `Depth ${full} full / ${earned} earned \u2014 ${tierLabel(tierOf(full))}. Chemicals: ${arousalCounts() ? "arousal counts" : "arousal does NOT count"}. ${describeDrugs()}`
            );
            const features = getFeatures();
            for (const gate of DEPTH_GATES) {
              const granted = !!features[gate.key];
              const deep = depthAllows(gate.key, full, earned);
              const verdict = !granted ? "OFF (permission)" : deep ? "ready" : "too shallow";
              reply2(
                `  ${verdict.padEnd(16)} ${gate.label} \u2014 needs ${depthLabel(requiredDepth(gate.key))}${gate.earnedOnly ? ", earned only" : ""}`
              );
            }
          }
        },
        {
          Tag: "logtrust",
          group: "Testing",
          Description: "List stored trust and experience, with the counts behind them",
          Action: () => describeTrust().forEach(reply2)
        }
      ];
    }
  });

  // src/outfit-watch.ts
  function outfitOf(appearance) {
    const out = {};
    if (!Array.isArray(appearance)) return out;
    for (const item2 of appearance) {
      const group = item2?.Asset?.Group?.Name;
      if (typeof group !== "string" || !slotOf(group)) continue;
      out[group] = String(item2?.Asset?.Name ?? "");
    }
    return out;
  }
  function outfitChanges(before, after) {
    const off2 = [];
    const on = [];
    for (const group of Object.keys(before)) if (!(group in after)) off2.push(clothEvent("off", slotOf(group) ?? group, group));
    for (const group of Object.keys(after)) if (before[group] !== after[group]) on.push(clothEvent("on", slotOf(group) ?? group, group));
    return [...off2, ...on];
  }
  function inRoom() {
    return typeof ServerPlayerIsInChatRoom === "function" && !!ServerPlayerIsInChatRoom();
  }
  function settleOutfit(by) {
    const now = outfitOf(Player?.Appearance);
    const before = seen;
    seen = now;
    if (before == null || by == null || !inRoom()) return [];
    const events = outfitChanges(before, now);
    if (!events.length) return [];
    log(`outfit: ${events.join(", ")} by ${by}`);
    for (const e of events) noteActivity2(by, e);
    return events;
  }
  function around(source2, apply) {
    try {
      settleOutfit(Player?.MemberNumber ?? null);
    } catch (err) {
      warn("outfit watch failed:", err);
    }
    const result = apply();
    try {
      settleOutfit(typeof source2 === "number" && !isMe(source2) ? source2 : null);
    } catch (err) {
      warn("outfit watch failed:", err);
    }
    return result;
  }
  function installOutfitWatch(modApi2) {
    seen = Array.isArray(Player?.Appearance) && Player.Appearance.length ? outfitOf(Player.Appearance) : null;
    const onSync = (args, next) => {
      const data = args[0];
      if (!isMe(data?.Character?.MemberNumber)) return next(args);
      return around(data?.SourceMemberNumber, () => next(args));
    };
    modApi2.hookFunction("ChatRoomSyncSingle", 0, onSync);
    modApi2.hookFunction("ChatRoomSyncCharacter", 0, onSync);
    modApi2.hookFunction("ChatRoomSyncItem", 0, (args, next) => {
      const data = args[0];
      if (!isMe(data?.Item?.Target)) return next(args);
      return around(data?.Source, () => next(args));
    });
    const own = (args, next) => {
      const C = args[0];
      if (C === Player || C?.IsPlayer?.()) {
        try {
          settleOutfit(Player?.MemberNumber ?? null);
        } catch (err) {
          warn("outfit watch failed:", err);
        }
      }
      return next(args);
    };
    modApi2.hookFunction("ChatRoomCharacterUpdate", 0, own);
    modApi2.hookFunction("ChatRoomCharacterItemUpdate", 0, own);
    modApi2.hookFunction("ChatRoomSync", 0, (args, next) => {
      const result = next(args);
      Promise.resolve(result).then(() => settleOutfit(null)).catch(() => {
      });
      return result;
    });
  }
  var seen, isMe;
  var init_outfit_watch = __esm({
    "src/outfit-watch.ts"() {
      init_log();
      init_undress();
      init_compulsion_acts();
      init_voice();
      seen = null;
      isMe = (n) => typeof n === "number" && n === Player?.MemberNumber;
    }
  });

  // src/pose-watch.ts
  function poseChanges(before, after) {
    if (keyOf(before) === keyOf(after)) return [];
    const was = poseStatesOf(before);
    const entered = [...poseStatesOf(after)].filter((x) => !was.has(x));
    return (entered.length ? entered : ["changed"]).map(poseEvent);
  }
  function inRoom2() {
    return typeof ServerPlayerIsInChatRoom === "function" && !!ServerPlayerIsInChatRoom();
  }
  function settlePose(by) {
    const now = poseMappingOf(Player);
    const before = seen2;
    seen2 = now;
    if (before == null || by === "adopt" || !inRoom2()) return [];
    const events = poseChanges(before, now);
    if (!events.length) return [];
    log(`pose: ${events.join(", ")} by ${by}`);
    for (const e of events) noteActivity2(by, e);
    return events;
  }
  function letGoOfPoses() {
    try {
      checkWornHolds();
    } catch (err) {
      warn("pose hold check failed:", err);
    }
  }
  function settleSoon(by) {
    const first = pending3 === null;
    if (by === "adopt" || pending3 !== "adopt") pending3 = by;
    if (!first) return;
    Promise.resolve().then(() => {
      const as = pending3 ?? "adopt";
      pending3 = null;
      try {
        settlePose(as);
      } catch (err) {
        warn("pose watch failed:", err);
      }
      letGoOfPoses();
    });
  }
  function installPoseWatch(modApi2) {
    seen2 = Player?.MemberNumber ? poseMappingOf(Player) : null;
    const onPose = (args, next) => {
      const result = next(args);
      if (isPlayer(args[0])) {
        try {
          if (isEchsPosing()) settleSoon("adopt");
          else {
            if (poseChangeSource() !== "hers") log("pose: a change not from her own click (an add-on, or BC itself)");
            settleSoon(Player.MemberNumber);
          }
        } catch (err) {
          warn("pose watch failed:", err);
        }
      }
      return result;
    };
    modApi2.hookFunction("PoseSetActive", 0, onPose);
    modApi2.hookFunction("CharacterSetActivePose", 0, onPose);
    const onSync = (args, next) => {
      const data = args[0];
      const result = next(args);
      if (isMe2(data?.Character?.MemberNumber)) settleSoon(typeof data?.SourceMemberNumber === "number" ? data.SourceMemberNumber : Player.MemberNumber);
      return result;
    };
    modApi2.hookFunction("ChatRoomSyncSingle", 0, onSync);
    modApi2.hookFunction("ChatRoomSyncCharacter", 0, onSync);
    modApi2.hookFunction("ChatRoomSyncItem", 0, (args, next) => {
      const data = args[0];
      const result = next(args);
      if (isMe2(data?.Item?.Target)) settleSoon(typeof data?.Source === "number" ? data.Source : Player.MemberNumber);
      return result;
    });
    const own = (args, next) => {
      const result = next(args);
      if (isPlayer(args[0])) settleSoon(isEchsPosing() ? "adopt" : Player.MemberNumber);
      return result;
    };
    modApi2.hookFunction("ChatRoomCharacterUpdate", 0, own);
    modApi2.hookFunction("ChatRoomCharacterItemUpdate", 0, own);
    modApi2.hookFunction("ChatRoomSync", 0, (args, next) => {
      const result = next(args);
      Promise.resolve(result).then(() => settleSoon("adopt")).catch(() => {
      });
      return result;
    });
  }
  var keyOf, seen2, pending3, isMe2, isPlayer;
  var init_pose_watch = __esm({
    "src/pose-watch.ts"() {
      init_log();
      init_compulsion_acts();
      init_voice();
      init_effects();
      init_pose_states();
      keyOf = (m) => Object.keys(m).sort().map((k) => `${k}=${m[k]}`).join(",");
      seen2 = null;
      pending3 = null;
      isMe2 = (n) => typeof n === "number" && n === Player?.MemberNumber;
      isPlayer = (C) => !!C && (C === Player || C?.IsPlayer?.());
    }
  });

  // src/without-echs.ts
  function hash(s) {
    let h = 5381;
    for (let i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) >>> 0;
    return h.toString(36);
  }
  function lookOf(C) {
    const items = {};
    const until = {};
    const names = {};
    const clothes = [];
    for (const item2 of Array.isArray(C?.Appearance) ? C.Appearance : []) {
      const group = item2?.Asset?.Group?.Name;
      const asset = item2?.Asset?.Name;
      if (typeof group !== "string" || typeof asset !== "string") continue;
      if (group.startsWith("Item")) {
        const lock = item2?.Property?.LockedBy;
        items[group] = typeof lock === "string" && lock ? `${asset}/${lock}` : asset;
        const t = item2?.Property?.RemoveTimer;
        if (lock && typeof t === "number") until[group] = t;
        const desc = item2?.Asset?.Description;
        if (typeof desc === "string" && desc && desc !== asset) names[asset] = desc.slice(0, 40);
        const gdesc = item2?.Asset?.Group?.Description;
        if (typeof gdesc === "string" && gdesc && gdesc !== group) names[group] = gdesc.slice(0, 40);
      } else if (item2?.Asset?.Group?.Clothing) {
        clothes.push(`${group}:${asset}`);
      }
    }
    const room = typeof C?.LastChatRoom?.Name === "string" ? C.LastChatRoom.Name : "";
    return { room, items, ...Object.keys(until).length ? { until } : {}, clothes: hash(clothes.sort().join("|")), ...Object.keys(names).length ? { names } : {} };
  }
  function sameLook(a, b) {
    return a.room === b.room && a.clothes === b.clothes && JSON.stringify(sortKeys(a.items)) === JSON.stringify(sortKeys(b.items));
  }
  function sortKeys(o) {
    return Object.entries(o).sort(([x], [y]) => x < y ? -1 : x > y ? 1 : 0);
  }
  function differences(before, now, nowMs) {
    const out = [];
    if (before.room !== now.room) {
      if (before.room && !now.room) out.push(`left the room "${before.room}"`);
      else if (now.room) out.push(`was in the room "${now.room}"`);
    }
    const label = (names, key) => names?.[key] ?? now.names?.[key] ?? before.names?.[key] ?? key;
    const groups = /* @__PURE__ */ new Set([...Object.keys(before.items ?? {}), ...Object.keys(now.items)]);
    const itemLines = [];
    for (const g of [...groups].sort()) {
      const was = before.items?.[g];
      const is = now.items[g];
      if (was === is) continue;
      const [wasAsset, wasLock] = (was ?? "").split("/");
      const [isAsset, isLock] = (is ?? "").split("/");
      const where = label(void 0, g);
      if (wasAsset !== isAsset) {
        if (!isAsset) itemLines.push(`${label(before.names, wasAsset)} taken off (${where})`);
        else if (!wasAsset) itemLines.push(`${label(now.names, isAsset)} put on (${where})`);
        else itemLines.push(`${label(before.names, wasAsset)} changed to ${label(now.names, isAsset)} (${where})`);
      } else if (wasLock && !isLock) {
        const t = before.until?.[g];
        if (typeof t === "number" && t <= nowMs) continue;
        itemLines.push(`lock taken off the ${label(now.names, isAsset)} (${where})`);
      } else if (!wasLock && isLock) itemLines.push(`${label(now.names, isAsset)} locked (${where})`);
      else itemLines.push(`lock changed on the ${label(now.names, isAsset)} (${where})`);
    }
    if (itemLines.length) out.push(`restraints changed: ${itemLines.slice(0, 6).join(", ")}${itemLines.length > 6 ? ` and ${itemLines.length - 6} more` : ""}`);
    if (before.clothes !== now.clothes) out.push("clothes changed");
    return out;
  }
  function parseSeen(raw) {
    if (typeof raw !== "string" || !raw) return null;
    try {
      const s = JSON.parse(raw);
      if (!s || typeof s.at !== "number" || typeof s.room !== "string" || typeof s.clothes !== "string" || !s.items || typeof s.items !== "object") return null;
      return s;
    } catch {
      return null;
    }
  }
  function when(ms) {
    try {
      return new Date(ms).toLocaleString(void 0, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZoneName: "short" });
    } catch {
      return new Date(ms).toISOString();
    }
  }
  function reportText(name, member, from, to, what) {
    return `ECHS: ${name} (${member}) was on Bondage Club without ECHS some time between ${when(from)} and ${when(to)}. What shows it: ${what.join("; ")}.`.slice(0, 990);
  }
  function recipientsFor(choice, C = Player) {
    const out = [];
    const add = (id, name) => {
      if (typeof id !== "number" || !(id > 0) || id === C?.MemberNumber || out.some((r) => r.id === id)) return;
      out.push({ id, name: typeof name === "string" && name ? name.slice(0, 60) : `#${id}` });
    };
    const own = C?.Ownership;
    let fullyOwned = false;
    try {
      fullyOwned = typeof C?.IsFullyOwned === "function" ? C.IsFullyOwned() === true : own?.Stage === 1;
    } catch {
      fullyOwned = own?.Stage === 1;
    }
    if ((choice === "owner" || choice === "both") && fullyOwned) add(own?.MemberNumber, own?.Name);
    if (choice === "full" || choice === "both") {
      if (fullyOwned && getOwnerKeyMode() === "full") add(own?.MemberNumber, own?.Name);
      for (const k of listKeyholders()) if (k.mode === "full") add(k.id, k.name);
    }
    return out;
  }
  function say(line) {
    toTell.push(line);
    flushTell();
  }
  function flushTell() {
    if (!toTell.length || typeof ServerPlayerIsInChatRoom !== "function" || !ServerPlayerIsInChatRoom()) return;
    for (const line of toTell.splice(0)) tellPlayer(line);
  }
  function loggedIn() {
    return typeof Player?.MemberNumber === "number" && Player.MemberNumber > 0 && !!Player.ExtensionSettings;
  }
  function writeSeen(now = Date.now()) {
    if (!loggedIn()) return;
    const look = lookOf(Player);
    const seen3 = { at: now, ...look };
    try {
      Player.ExtensionSettings[SEEN_KEY] = JSON.stringify(seen3);
      ServerPlayerExtensionSettingsSync(SEEN_KEY);
      lastWritten = look;
      lastWrittenAt = now;
    } catch (err) {
      warn("could not save the without-ECHS record:", err);
    }
  }
  function clearSeen() {
    lastWritten = null;
    lastWrittenAt = 0;
    if (!loggedIn() || Player.ExtensionSettings[SEEN_KEY] === void 0 || Player.ExtensionSettings[SEEN_KEY] === "") return;
    try {
      Player.ExtensionSettings[SEEN_KEY] = "";
      ServerPlayerExtensionSettingsSync(SEEN_KEY);
    } catch (err) {
      warn("could not clear the without-ECHS record:", err);
    }
  }
  function checkAtLogin(now = Date.now()) {
    if (!loggedIn() || checkedFor === Player.MemberNumber) return [];
    checkedFor = Player.MemberNumber;
    const choice = getReportWithout();
    if (choice === "off") return [];
    let found = [];
    const before = parseSeen(Player.ExtensionSettings[SEEN_KEY]);
    if (before) {
      found = differences(before, lookOf(Player), now);
      if (found.length) report(choice, before.at, now, found);
    }
    writeSeen(now);
    return found;
  }
  function report(choice, from, to, what) {
    const name = Player?.Nickname || Player?.Name || "You";
    const text2 = reportText(name, Player.MemberNumber, from, to, what);
    const who = recipientsFor(choice);
    log(`without-ECHS: ${what.join("; ")}; telling ${who.map((w) => w.id).join(", ") || "nobody"}`);
    const head2 = `ECHS noticed you were on Bondage Club without it (between ${when(from)} and ${when(to)}: ${what.join("; ")}).`;
    if (!who.length) {
      const line2 = `${head2} Your setting says to tell ${choice === "owner" ? "your BC owner" : choice === "full" ? "your full keyholders" : "your BC owner and full keyholders"}, but you have none, so nobody was told.`;
      say(line2);
      showBeep(line2);
      return;
    }
    const list = getWithoutReports();
    for (const w of who) list.push({ to: w.id, name: w.name, text: text2, at: to });
    setWithoutReports(list.slice(-MAX_REPORTS));
    const line = `${head2} ECHS will beep ${who.map((w) => w.name).join(", ")} about it when they are online, and again when they are in a room with you.`;
    say(line);
    showBeep(line);
    askOnline(to);
  }
  function showBeep(text2) {
    try {
      if (typeof ServerShowBeep === "function") ServerShowBeep(text2, 15e3, {}, "ECHS");
    } catch {
    }
  }
  function beep(to, text2) {
    ServerSend("AccountBeep", { MemberNumber: to, BeepType: "", IsSecret: true, Message: text2 });
  }
  function askOnline(now = Date.now()) {
    if (!getWithoutReports().some((r) => !r.beeped)) return;
    lastAsked = now;
    try {
      ServerSend("AccountQuery", { Query: "OnlineFriends" });
    } catch (err) {
      warn("could not ask who is online:", err);
    }
  }
  function inRoomWithHer(member) {
    if (typeof ServerPlayerIsInChatRoom !== "function" || !ServerPlayerIsInChatRoom()) return false;
    return Array.isArray(ChatRoomCharacter) && ChatRoomCharacter.some((c) => c?.MemberNumber === member);
  }
  function onOnlineFriends(result, now = Date.now()) {
    if (!Array.isArray(result)) return;
    const online = new Set(result.map((f) => f?.MemberNumber).filter((n) => typeof n === "number"));
    const list = getWithoutReports();
    let changed = false;
    const keep = [];
    for (const r of list) {
      if (!r.beeped && online.has(r.to)) {
        beep(r.to, r.text);
        r.beeped = now;
        changed = true;
        if (inRoomWithHer(r.to)) {
          say(`ECHS beeped ${r.name} that you were on Bondage Club without it.`);
          continue;
        }
        say(`ECHS beeped ${r.name} that you were on Bondage Club without it. It will again when they are in a room with you.`);
      }
      keep.push(r);
    }
    if (changed) setWithoutReports(keep);
  }
  function tick(now = Date.now()) {
    flushTell();
    if (!loggedIn()) return;
    if (checkedFor !== Player.MemberNumber) checkAtLogin(now);
    const list = getWithoutReports();
    if (list.length) {
      const keep = [];
      let changed = false;
      for (const r of list) {
        if (inRoomWithHer(r.to)) {
          if (!r.beeped || now - r.beeped > SAME_BEEP_MS) beep(r.to, r.text);
          say(`ECHS beeped ${r.name} that you were on Bondage Club without it, now they are in a room with you.`);
          changed = true;
          continue;
        }
        if (now - r.at > REPORT_KEEP_MS) {
          say(r.beeped ? `ECHS beeped ${r.name} once about playing without it, but they were not in a room with you within 7 days, so that report is done.` : `ECHS could not reach ${r.name} within 7 days about playing without it, so that report was dropped.`);
          changed = true;
          continue;
        }
        keep.push(r);
      }
      if (changed) setWithoutReports(keep);
      if (now - lastAsked >= ONLINE_ASK_MS) askOnline(now);
    }
    if (getReportWithout() === "off") return;
    const look = lookOf(Player);
    if (!lastWritten || !sameLook(look, lastWritten) || now - lastWrittenAt >= SEEN_REFRESH_MS) writeSeen(now);
  }
  function onSettingChanged(choice) {
    if (choice === "off") clearSeen();
    else if (loggedIn()) {
      checkedFor = Player.MemberNumber;
      writeSeen();
    }
  }
  function installWithoutEchs(modApi2) {
    modApi2.hookFunction("LoginResponse", 0, (args, next) => {
      const out = next(args);
      try {
        checkAtLogin();
      } catch (err) {
        warn("without-ECHS check failed:", err);
      }
      return out;
    });
    modApi2.hookFunction("ServerAccountQueryResult", 0, (args, next) => {
      const out = next(args);
      try {
        if (args[0]?.Query === "OnlineFriends") onOnlineFriends(args[0].Result);
      } catch (err) {
        warn("without-ECHS online check failed:", err);
      }
      return out;
    });
    try {
      if (loggedIn()) checkAtLogin();
    } catch (err) {
      warn("without-ECHS check failed:", err);
    }
    setInterval(() => {
      try {
        tick();
      } catch (err) {
        warn("without-ECHS poll failed:", err);
      }
    }, SEEN_POLL_MS);
    try {
      window.addEventListener("pagehide", () => {
        if (getReportWithout() !== "off" && checkedFor === Player?.MemberNumber) writeSeen();
      });
    } catch {
    }
  }
  var SEEN_KEY, SEEN_POLL_MS, SEEN_REFRESH_MS, ONLINE_ASK_MS, REPORT_KEEP_MS, SAME_BEEP_MS, MAX_REPORTS, checkedFor, lastWritten, lastWrittenAt, lastAsked, toTell;
  var init_without_echs = __esm({
    "src/without-echs.ts"() {
      init_log();
      init_notify();
      init_storage();
      SEEN_KEY = "HypnosisAddonSeen";
      SEEN_POLL_MS = 1e4;
      SEEN_REFRESH_MS = 10 * 6e4;
      ONLINE_ASK_MS = 5 * 6e4;
      REPORT_KEEP_MS = 7 * 24 * 60 * 6e4;
      SAME_BEEP_MS = 2 * 6e4;
      MAX_REPORTS = 20;
      checkedFor = 0;
      lastWritten = null;
      lastWrittenAt = 0;
      lastAsked = 0;
      toTell = [];
    }
  });

  // src/prompt.ts
  function buttonLeft(index) {
    return FIRST_BUTTON_LEFT + index * (BUTTON_WIDTH + BUTTON_GAP);
  }
  function drawCentred(text2, y, size, color) {
    MainCanvas.save();
    MainCanvas.textAlign = "center";
    MainCanvas.textBaseline = "middle";
    MainCanvas.font = font(size);
    MainCanvas.fillStyle = color;
    MainCanvas.fillText(text2, PANEL_LEFT2 + PANEL_WIDTH2 / 2, y, PANEL_WIDTH2 - 40);
    MainCanvas.restore();
  }
  function descriptorLines(descriptor) {
    MainCanvas.save();
    MainCanvas.font = font(LINE_SIZE);
    const lines = wrapToWidth(descriptor, PANEL_WIDTH2 - 60);
    MainCanvas.restore();
    return lines;
  }
  function drawPrompt(hypnotistName2, remainingMs, descriptor) {
    DrawRect(PANEL_LEFT2, PANEL_TOP2, PANEL_WIDTH2, PANEL_HEIGHT2, "White");
    DrawEmptyRect(PANEL_LEFT2, PANEL_TOP2, PANEL_WIDTH2, PANEL_HEIGHT2, "Black", 4);
    drawCentred(`${hypnotistName2} is trying to hypnotize you.`, PANEL_TOP2 + 45, TITLE_SIZE, "Black");
    drawCentred("They are never told which you choose.", PANEL_TOP2 + 92, LINE_SIZE, "Gray");
    const instinct = descriptor ? descriptorLines(descriptor) : [];
    instinct.forEach((line, i) => drawCentred(line, PANEL_TOP2 + 135 + i * 36, LINE_SIZE, "#444"));
    drawCentred(
      // "to answer" (v1.16.42, review F11, DW): read as "60s" it looked like her induction time not
      // working. Her time to go under starts after this.
      `${Math.ceil(remainingMs / 1e3)}s to answer. No answer counts as Ignore.`,
      PANEL_TOP2 + (instinct.length ? 135 + instinct.length * 36 + 10 : 150),
      LINE_SIZE,
      "Gray"
    );
    CHOICES.forEach((c, i) => {
      DrawButton(buttonLeft(i), BUTTON_TOP, BUTTON_WIDTH, BUTTON_HEIGHT, c.label, "White", "", c.hover);
    });
  }
  function clickPrompt() {
    for (let i = 0; i < CHOICES.length; i++) {
      if (MouseIn(buttonLeft(i), BUTTON_TOP, BUTTON_WIDTH, BUTTON_HEIGHT)) {
        log(`prompt box answered: ${CHOICES[i].choice}`);
        answerPrompt(CHOICES[i].choice);
        return true;
      }
    }
    return MouseIn(PANEL_LEFT2, PANEL_TOP2, PANEL_WIDTH2, PANEL_HEIGHT2);
  }
  function drawExtend(remainingMs, minutes) {
    DrawRect(PANEL_LEFT2, PANEL_TOP2, PANEL_WIDTH2, PANEL_HEIGHT2, "White");
    DrawEmptyRect(PANEL_LEFT2, PANEL_TOP2, PANEL_WIDTH2, PANEL_HEIGHT2, "Black", 4);
    drawCentred(`Your trance has run its ${minutes} minutes.`, PANEL_TOP2 + 70, TITLE_SIZE, "Black");
    drawCentred(`Stay under for another ${minutes}?`, PANEL_TOP2 + 125, TITLE_SIZE, "Black");
    drawCentred(`${Math.ceil(remainingMs / 1e3)}s \u2014 no answer wakes you.`, PANEL_TOP2 + 190, LINE_SIZE, "Gray");
    for (const b of EXTEND_BUTTONS) DrawButton(b.left, BUTTON_TOP, BUTTON_WIDTH, BUTTON_HEIGHT, b.label, "White", "", b.hover);
  }
  function clickExtend() {
    for (const b of EXTEND_BUTTONS) {
      if (MouseIn(b.left, BUTTON_TOP, BUTTON_WIDTH, BUTTON_HEIGHT)) {
        log(`extend box answered: ${b.stay ? "stay" : "wake"}`);
        answerExtend(b.stay);
        return true;
      }
    }
    return MouseIn(PANEL_LEFT2, PANEL_TOP2, PANEL_WIDTH2, PANEL_HEIGHT2);
  }
  function installPrompt(modApi2) {
    modApi2.hookFunction(
      "ChatRoomRun",
      10,
      ((args, next) => {
        const result = next(args);
        const pending4 = getPendingPrompt();
        if (pending4) drawPrompt(pending4.hypnotistName, pending4.remainingMs, pending4.descriptor);
        const extend = getPendingExtend();
        if (extend) drawExtend(extend.remainingMs, extend.minutes);
        return result;
      })
    );
    modApi2.hookFunction(
      "ChatRoomClick",
      10,
      ((args, next) => {
        if (getPendingPrompt() && clickPrompt()) return void 0;
        if (getPendingExtend() && clickExtend()) return void 0;
        return next(args);
      })
    );
  }
  var PANEL_LEFT2, PANEL_TOP2, PANEL_WIDTH2, PANEL_HEIGHT2, TITLE_SIZE, LINE_SIZE, BUTTON_TOP, BUTTON_WIDTH, BUTTON_HEIGHT, BUTTON_GAP, FIRST_BUTTON_LEFT, CHOICES, font, EXTEND_BUTTONS;
  var init_prompt = __esm({
    "src/prompt.ts"() {
      init_log();
      init_panel();
      init_session();
      PANEL_LEFT2 = 150;
      PANEL_TOP2 = 200;
      PANEL_WIDTH2 = 700;
      PANEL_HEIGHT2 = 350;
      TITLE_SIZE = 36;
      LINE_SIZE = 30;
      BUTTON_TOP = 450;
      BUTTON_WIDTH = 200;
      BUTTON_HEIGHT = 70;
      BUTTON_GAP = 25;
      FIRST_BUTTON_LEFT = 175;
      CHOICES = [
        { choice: "agree", label: "Agree", hover: "Let it happen. Much more likely to go under." },
        { choice: "ignore", label: "Ignore", hover: "Neither help nor resist. No bonus either way." },
        { choice: "fight", label: "Fight", hover: "Brace against it. Much more likely to stay clear." }
      ];
      font = (n) => typeof CommonGetFont === "function" ? CommonGetFont(n) : `${n}px arial`;
      EXTEND_BUTTONS = [
        { stay: true, label: "Stay under", hover: "Another stretch of trance. You will be asked again when it is up.", left: 260 },
        { stay: false, label: "Wake up", hover: "Let the trance end now.", left: 540 }
      ];
    }
  });

  // src/remote.ts
  function sheetScreen() {
    return typeof document !== "undefined" ? document.getElementById(SHEET_SCREEN_ID) : null;
  }
  function setSheetHidden(hidden) {
    sheetScreen()?.toggleAttribute("hidden", hidden);
  }
  function presenceOf(memberNumber) {
    if (repliedToProbe.has(memberNumber) || getSessionView(memberNumber)) return "present";
    const asked = probedAt.get(memberNumber);
    if (asked == null) return "waiting";
    return Date.now() - asked < PROBE_TIMEOUT_MS ? "waiting" : "absent";
  }
  function sessionLate(memberNumber) {
    if (getSessionView(memberNumber)) return false;
    const asked = probedAt.get(memberNumber);
    return asked != null && Date.now() - asked >= PROBE_TIMEOUT_MS;
  }
  function getViewedOtherCharacter() {
    const C = InformationSheetSelection;
    if (!C || typeof C.IsPlayer === "function" && C.IsPlayer()) return null;
    return C;
  }
  function findCharacterName2(member) {
    return nameOrNumber((typeof ChatRoomCharacter !== "undefined" ? ChatRoomCharacter : []).find((c) => c?.MemberNumber === member), member);
  }
  function seconds(ms) {
    return Math.ceil(ms / 1e3);
  }
  function sessionButton(view, late = false) {
    if (!view) return late ? { label: "Check again", enabled: true, tooltip: "Ask them again" } : { label: "Checking\u2026", enabled: false, tooltip: "Waiting for their status" };
    switch (view.phase) {
      case "AttemptMade":
        return { label: "Waiting for them\u2026", enabled: false, tooltip: "They're deciding how to respond" };
      case "InductionInProgress":
        return {
          label: `Induction\u2026 (${seconds(countdownRemaining(view, "windowRemaining"))}s)`,
          enabled: false,
          tooltip: "Roleplay the induction while this runs"
        };
      case "AttemptFailed":
        return {
          label: `Continue Trying (${view.attempts}/${view.maxAttempts})`,
          enabled: true,
          tooltip: "Try another induction"
        };
      case "Hypnotized":
        return { label: "Wake Up", enabled: true, tooltip: "End the session" };
      case "CooldownRequired": {
        const left = seconds(countdownRemaining(view, "cooldownRemaining"));
        if (left <= 0) return { label: "Attempt Hypnosis", enabled: true, tooltip: "Begin an induction" };
        return { label: `Cooldown (${left}s)`, enabled: false, tooltip: "They can't be attempted again yet" };
      }
      default:
        return { label: "Attempt Hypnosis", enabled: true, tooltip: "Begin an induction" };
    }
  }
  function statusLine(view, late = false) {
    if (!view) return late ? "No answer about their session yet." : "Checking their status\u2026";
    if (view.refusedReason) return view.refusedReason;
    switch (view.phase) {
      case "AttemptMade":
        return "They're deciding how to respond.";
      case "InductionInProgress":
        return "Induction underway \u2014 speak to them.";
      case "AttemptFailed":
        return `Not yet \u2014 they seem ${view.progressBand ?? "unchanged"}.`;
      case "Hypnotized":
        return `Under your influence \u2014 ${view.depthBand ?? "in trance"}.`;
      case "CooldownRequired":
        return "They've resisted enough for now.";
      default:
        return "Not in a session.";
    }
  }
  function drawSubscreen(target) {
    if (isHelpOpen()) {
      drawHelp("Erotic Chat Hypnosis Suite (ECHS) \u2014 help");
      return;
    }
    if (plantedOpen) {
      drawPlantedPage(target);
      return;
    }
    if (presenceOf(target.MemberNumber) === "absent") {
      drawAbsent(target);
      return;
    }
    const view = getSessionView(target.MemberNumber);
    DrawText(`Hypnosis Remote \u2014 ${displayNameOf(target) || "?"}`, MainCanvasWidth / 2, 170, "Black");
    const late = sessionLate(target.MemberNumber);
    DrawText(statusLine(view, late), MainCanvasWidth / 2, STATUS_LINE_Y, "Black");
    const session2 = sessionButton(view, late);
    DrawButton(
      FEATURE_BUTTON_LEFT,
      SESSION_BUTTON_TOP,
      FEATURE_BUTTON_WIDTH,
      FEATURE_BUTTON_HEIGHT,
      session2.label,
      session2.enabled ? "White" : "#ddd",
      "",
      session2.tooltip,
      !session2.enabled
    );
    DrawButton(
      FEATURE_BUTTON_LEFT,
      PLANTED_BUTTON_TOP,
      FEATURE_BUTTON_WIDTH,
      FEATURE_BUTTON_HEIGHT,
      "Planted triggers",
      "White",
      "",
      "What you planted in them, and how it stands"
    );
    DrawButton(SUB_EXIT_LEFT, SUB_EXIT_TOP, SUB_EXIT_SIZE, SUB_EXIT_SIZE, "", "White", "Icons/Exit.png", "Back");
    DrawButton(SUB_HELP_LEFT, SUB_EXIT_TOP, SUB_EXIT_SIZE, SUB_EXIT_SIZE, "?", "White", "", "How this add-on works");
  }
  function drawAbsent(target) {
    const name = displayNameOf(target) || "They";
    DrawText(`Hypnosis Remote \u2014 ${name}`, MainCanvasWidth / 2, 170, "Black");
    DrawText(`${name} doesn't appear to be running ECHS.`, MainCanvasWidth / 2, ABSENT_LINE_Y, "Black");
    DrawText("Nothing on this panel would reach them.", MainCanvasWidth / 2, ABSENT_LINE_Y + 55, "Gray");
    DrawButton(RETRY_LEFT, RETRY_TOP, RETRY_WIDTH, RETRY_HEIGHT, "Check again", "White", "", "Ask them again");
    DrawButton(SUB_EXIT_LEFT, SUB_EXIT_TOP, SUB_EXIT_SIZE, SUB_EXIT_SIZE, "", "White", "Icons/Exit.png", "Back");
    DrawButton(SUB_HELP_LEFT, SUB_EXIT_TOP, SUB_EXIT_SIZE, SUB_EXIT_SIZE, "?", "White", "", "How this add-on works");
  }
  function clickSessionButton(target) {
    if (!MouseIn(FEATURE_BUTTON_LEFT, SESSION_BUTTON_TOP, FEATURE_BUTTON_WIDTH, FEATURE_BUTTON_HEIGHT)) return false;
    const view = getSessionView(target.MemberNumber);
    const { enabled } = sessionButton(view, sessionLate(target.MemberNumber));
    if (!enabled) return true;
    if (!view) {
      probeRemote(target);
      return true;
    }
    if (view?.phase === "Hypnotized") requestWake(target.MemberNumber);
    else requestInduction(target.MemberNumber);
    return true;
  }
  function clickSubscreen(target) {
    if (isHelpOpen()) {
      clickHelp();
      return;
    }
    if (plantedOpen) {
      clickPlantedPage(target);
      return;
    }
    if (MouseIn(SUB_HELP_LEFT, SUB_EXIT_TOP, SUB_EXIT_SIZE, SUB_EXIT_SIZE)) {
      openHelp();
      return;
    }
    if (MouseIn(SUB_EXIT_LEFT, SUB_EXIT_TOP, SUB_EXIT_SIZE, SUB_EXIT_SIZE)) {
      closeRemote();
      return;
    }
    if (presenceOf(target.MemberNumber) === "absent") {
      if (MouseIn(RETRY_LEFT, RETRY_TOP, RETRY_WIDTH, RETRY_HEIGHT)) probeRemote(target);
      return;
    }
    if (clickSessionButton(target)) return;
    if (MouseIn(FEATURE_BUTTON_LEFT, PLANTED_BUTTON_TOP, FEATURE_BUTTON_WIDTH, FEATURE_BUTTON_HEIGHT)) {
      plantedOpen = true;
      plantedPage2 = 0;
      askPlanted(target.MemberNumber);
    }
  }
  function plantedPageCount2(target) {
    const count = plantedNote(target.MemberNumber)?.triggers.length ?? 0;
    return Math.max(1, Math.ceil(count / PLANTED_ROWS_PER_PAGE2));
  }
  function drawPlantedPage(target) {
    const name = displayNameOf(target) || "them";
    const note = plantedNote(target.MemberNumber);
    const triggers = note?.triggers ?? [];
    DrawText(`What you planted in ${name}`, MainCanvasWidth / 2, 170, "Black");
    DrawText(plantedHeading(target.MemberNumber, name), MainCanvasWidth / 2, STATUS_LINE_Y, "Gray");
    const pages = plantedPageCount2(target);
    if (plantedPage2 >= pages) plantedPage2 = pages - 1;
    const start = plantedPage2 * PLANTED_ROWS_PER_PAGE2;
    const numbers = compulsionNumbers(triggers);
    triggers.slice(start, start + PLANTED_ROWS_PER_PAGE2).forEach((t, i) => {
      const top = PLANTED_FIRST_ROW_Y + i * PLANTED_ROW_HEIGHT2;
      drawLeftTextFit(`${start + i + 1}. ${plantedTitle(t, numbers[start + i])}`, PLANTED_LEFT, top, PLANTED_TITLE_WIDTH, "Black");
      drawLeftTextFit(plantedState(t), PLANTED_LEFT + PLANTED_TITLE_WIDTH + 30, top, PLANTED_WIDTH - PLANTED_TITLE_WIDTH - 30, "#555");
      drawLeftTextFit(t.does.join("; "), PLANTED_LEFT + 40, top + 44, PLANTED_WIDTH - 40, "#555");
    });
    if (triggers.length) DrawText(PLANTED_HINT, MainCanvasWidth / 2, PLANTED_HINT_Y, "Gray");
    if (pages > 1) {
      DrawButton(PLANTED_PREV_LEFT, PLANTED_NAV_TOP, PLANTED_NAV_WIDTH, PLANTED_NAV_HEIGHT, "Prev", plantedPage2 === 0 ? "#ddd" : "White", "", "", plantedPage2 === 0);
      DrawButton(PLANTED_NEXT_LEFT, PLANTED_NAV_TOP, PLANTED_NAV_WIDTH, PLANTED_NAV_HEIGHT, "Next", plantedPage2 >= pages - 1 ? "#ddd" : "White", "", "", plantedPage2 >= pages - 1);
      DrawText(`${plantedPage2 + 1} / ${pages}`, MainCanvasWidth / 2, PLANTED_NAV_TOP + PLANTED_NAV_HEIGHT / 2, "Gray");
    }
    DrawButton(SUB_EXIT_LEFT, SUB_EXIT_TOP, SUB_EXIT_SIZE, SUB_EXIT_SIZE, "", "White", "Icons/Exit.png", "Back to the panel");
  }
  function clickPlantedPage(target) {
    if (MouseIn(SUB_EXIT_LEFT, SUB_EXIT_TOP, SUB_EXIT_SIZE, SUB_EXIT_SIZE)) {
      plantedOpen = false;
      return;
    }
    const pages = plantedPageCount2(target);
    if (pages <= 1) return;
    if (MouseIn(PLANTED_PREV_LEFT, PLANTED_NAV_TOP, PLANTED_NAV_WIDTH, PLANTED_NAV_HEIGHT) && plantedPage2 > 0) plantedPage2--;
    if (MouseIn(PLANTED_NEXT_LEFT, PLANTED_NAV_TOP, PLANTED_NAV_WIDTH, PLANTED_NAV_HEIGHT) && plantedPage2 < pages - 1) plantedPage2++;
  }
  function openRemoteFor(target) {
    activeTarget = target;
    plantedOpen = false;
    setSheetHidden(true);
    probeRemote(target);
  }
  function closeRemote() {
    activeTarget = null;
    plantedOpen = false;
    closeHelp();
    setSheetHidden(false);
  }
  function addSheetButton() {
    const C = getViewedOtherCharacter();
    if (!C) return;
    const menu = document.getElementById(`${SHEET_SCREEN_ID}-menu`);
    if (!menu || document.getElementById(ECHS_SHEET_BUTTON_ID)) return;
    const onClick = () => openRemoteFor(C);
    const tooltip = "ECHS Hypnosis Remote";
    let button;
    if (typeof InformationSheetMenuButton === "function") {
      button = InformationSheetMenuButton(ECHS_SHEET_BUTTON_ID, onClick, SPIRAL_ICON ?? null, tooltip);
      if (!SPIRAL_ICON) button.textContent = "H";
    } else {
      button = document.createElement("button");
      button.id = ECHS_SHEET_BUTTON_ID;
      button.title = tooltip;
      button.setAttribute("role", "menuitem");
      button.className = "blank-button button button-styling";
      button.textContent = "H";
      button.addEventListener("click", onClick);
    }
    menu.append(button);
  }
  function probeRemote(target) {
    repliedToProbe.delete(target.MemberNumber);
    probedAt.set(target.MemberNumber, Date.now());
    askPlanted(target.MemberNumber);
    querySession(target.MemberNumber);
  }
  function installRemote(modApi2) {
    registerHiddenHandler("state-query", (sender, message) => {
      if (sender === Player?.MemberNumber) return;
      notePeer(sender, message);
      sendHiddenMessage(
        {
          type: "state-response",
          ...presenceFields(),
          // Theirs only, and only if they asked. See planted.ts.
          ...message.planted ? { planted: plantedEntriesFor(sender) } : {},
          // Whether the asker holds our keys, told to them alone (keyholder.ts, v1.14.0).
          ...keyholderFields(sender)
        },
        sender
      );
    });
    registerHiddenHandler("state-response", (sender, message) => {
      repliedToProbe.add(sender);
      notePeer(sender, message);
      if (message.planted !== void 0) receivePlanted(sender, findCharacterName2(sender), message.planted);
      receiveKeyholderFields(sender, message);
    });
    registerHiddenHandler("remote-request", (sender, message) => {
      if (message.feature === "settings") {
        handleSettingsRequest(sender, message);
        return;
      }
      log(`ignored a remote-request (${String(message.feature)}) from ${sender}: an older build's button`);
    });
    modApi2.hookFunction(
      "InformationSheetRun",
      10,
      ((_args, next) => {
        if (activeTarget) {
          drawSubscreen(activeTarget);
          return;
        }
        next([]);
        const C = getViewedOtherCharacter();
        if (C && !sheetScreen()) {
          DrawButton(ICON_LEFT, ICON_TOP, ICON_SIZE2, ICON_SIZE2, SPIRAL_ICON ? "" : "H", "White", "", "ECHS Hypnosis Remote");
          if (SPIRAL_ICON) {
            DrawImageResize(
              SPIRAL_ICON,
              ICON_LEFT + ICON_INSET,
              ICON_TOP + ICON_INSET,
              ICON_SIZE2 - 2 * ICON_INSET,
              ICON_SIZE2 - 2 * ICON_INSET
            );
          }
        }
      })
    );
    modApi2.hookFunction(
      "InformationSheetClick",
      10,
      ((_args, next) => {
        if (activeTarget) {
          clickSubscreen(activeTarget);
          return;
        }
        const C = getViewedOtherCharacter();
        if (C && !sheetScreen() && MouseIn(ICON_LEFT, ICON_TOP, ICON_SIZE2, ICON_SIZE2)) {
          openRemoteFor(C);
          return;
        }
        next([]);
      })
    );
    modApi2.hookFunction(
      "InformationSheetExit",
      10,
      ((_args, next) => {
        if (activeTarget) {
          closeRemote();
          return;
        }
        next([]);
      })
    );
    if (typeof globalThis.InformationSheetLoad === "function") {
      modApi2.hookFunction(
        "InformationSheetLoad",
        10,
        ((args, next) => {
          const after = () => {
            try {
              addSheetButton();
            } catch (err) {
              log("ECHS: could not add the remote button to the profile", err);
            }
          };
          const result = next(args);
          if (result && typeof result.then === "function") return result.then((r) => (after(), r));
          after();
          return result;
        })
      );
    }
    if (typeof globalThis.InformationSheetUnload === "function") {
      modApi2.hookFunction(
        "InformationSheetUnload",
        10,
        ((args, next) => {
          activeTarget = null;
          plantedOpen = false;
          closeHelp();
          return next(args);
        })
      );
    }
  }
  var SHEET_SCREEN_ID, ECHS_SHEET_BUTTON_ID, ICON_LEFT, ICON_TOP, ICON_SIZE2, ICON_INSET, SUB_EXIT_LEFT, SUB_EXIT_TOP, SUB_EXIT_SIZE, SUB_HELP_LEFT, FEATURE_BUTTON_LEFT, FEATURE_BUTTON_WIDTH, FEATURE_BUTTON_HEIGHT, SESSION_BUTTON_TOP, PLANTED_BUTTON_TOP, STATUS_LINE_Y, PLANTED_LEFT, PLANTED_WIDTH, PLANTED_TITLE_WIDTH, PLANTED_FIRST_ROW_Y, PLANTED_ROW_HEIGHT2, PLANTED_ROWS_PER_PAGE2, PLANTED_NAV_TOP, PLANTED_HINT_Y, PLANTED_HINT, PLANTED_NAV_WIDTH, PLANTED_NAV_HEIGHT, PLANTED_PREV_LEFT, PLANTED_NEXT_LEFT, ABSENT_LINE_Y, RETRY_LEFT, RETRY_TOP, RETRY_WIDTH, RETRY_HEIGHT, activeTarget, repliedToProbe, plantedOpen, plantedPage2, PROBE_TIMEOUT_MS, probedAt;
  var init_remote = __esm({
    "src/remote.ts"() {
      init_log();
      init_names();
      init_icon();
      init_messaging();
      init_badge();
      init_help();
      init_panel();
      init_planted();
      init_keyholder();
      init_session();
      SHEET_SCREEN_ID = "information-sheet-screen";
      ECHS_SHEET_BUTTON_ID = "echs-information-sheet-remote";
      ICON_LEFT = 90;
      ICON_TOP = 130;
      ICON_SIZE2 = 60;
      ICON_INSET = 8;
      SUB_EXIT_LEFT = 1815;
      SUB_EXIT_TOP = 75;
      SUB_EXIT_SIZE = 90;
      SUB_HELP_LEFT = 1700;
      FEATURE_BUTTON_LEFT = 400;
      FEATURE_BUTTON_WIDTH = 500;
      FEATURE_BUTTON_HEIGHT = 90;
      SESSION_BUTTON_TOP = 290;
      PLANTED_BUTTON_TOP = 430;
      STATUS_LINE_Y = 245;
      PLANTED_LEFT = 250;
      PLANTED_WIDTH = 1400;
      PLANTED_TITLE_WIDTH = 620;
      PLANTED_FIRST_ROW_Y = 320;
      PLANTED_ROW_HEIGHT2 = 105;
      PLANTED_ROWS_PER_PAGE2 = 5;
      PLANTED_NAV_TOP = 860;
      PLANTED_HINT_Y = 820;
      PLANTED_HINT = "To say, release or forget one, use the Triggers tab in the ECHS popup.";
      PLANTED_NAV_WIDTH = 160;
      PLANTED_NAV_HEIGHT = 60;
      PLANTED_PREV_LEFT = 700;
      PLANTED_NEXT_LEFT = 1140;
      ABSENT_LINE_Y = 380;
      RETRY_LEFT = 700;
      RETRY_TOP = 470;
      RETRY_WIDTH = 300;
      RETRY_HEIGHT = 80;
      activeTarget = null;
      repliedToProbe = /* @__PURE__ */ new Set();
      plantedOpen = false;
      plantedPage2 = 0;
      PROBE_TIMEOUT_MS = 3e3;
      probedAt = /* @__PURE__ */ new Map();
    }
  });

  // src/conceal.ts
  function wordPattern(word) {
    const stutter = `(?:${word[0]}-)*`;
    return stutter + (WORD_SPELLINGS[word] ?? word);
  }
  function phrasePattern(phrase, strict) {
    const words = phrase.split(" ").filter(Boolean);
    if (!words.length) return null;
    const parts = [];
    for (let i = 0; i < words.length; i++) {
      const pair = words[i + 1] !== void 0 ? PAIR_SPELLINGS[`${words[i]} ${words[i + 1]}`] : void 0;
      if (pair) {
        parts.push(`(?:${words[i][0]}-)*${pair}`);
        i++;
        continue;
      }
      parts.push(wordPattern(words[i]));
    }
    const body2 = parts.join("[^a-z]+");
    return strict ? `(?<![a-z])${body2}(?![a-z])` : body2;
  }
  function concealPhrases(text2, phrases) {
    const sorted = phrases.slice().sort((a, b) => b.phrase.length - a.phrase.length);
    let out = text2;
    for (const { phrase, strict } of sorted) {
      const source2 = phrasePattern(phrase, strict);
      if (!source2) continue;
      out = out.replace(new RegExp(source2, "gi"), "...");
    }
    return out;
  }
  function concealInCharacter(text2, phrases) {
    let out = "";
    let run = "";
    let depth = 0;
    const flush = () => {
      if (run) out += concealPhrases(run, phrases);
      run = "";
    };
    for (const ch of text2) {
      if (ch === "(") {
        if (depth === 0) flush();
        depth++;
        out += ch;
      } else if (depth > 0) {
        if (ch === ")") depth--;
        out += ch;
      } else run += ch;
    }
    flush();
    return out;
  }
  function phrasesToConceal(sender, content) {
    const strictAll = getFeatures().strictTriggerMatch;
    const phrases = listTriggers().filter((t) => !triggerIsGone(t, isTriggerInEffect)).map((t) => ({ phrase: t.phrase, strict: strictAll || !!t.strict }));
    const recording2 = recordingPhrase();
    if (recording2) phrases.push({ phrase: recording2, strict: false });
    if (isSessionActiveWith(sender)) {
      const inCharacter = stripOOC(unstutter(content));
      const line = inCharacter === null ? null : scopeToAddressee(inCharacter, playerOwnNames(), otherRoomNames(sender)).text;
      const parsed = line === null ? null : parseTriggerControl(line);
      if (parsed?.kind === "start" && parsed.phrase) phrases.push({ phrase: parsed.phrase, strict: false });
    }
    return phrases;
  }
  function concealing(data) {
    if (!getFeatures().hypnoEnabled) return false;
    if (triggerPhrasesVisible(false)) return false;
    if (data?.Sender === Player?.MemberNumber) return false;
    return data?.Type === "Chat" || data?.Type === "Whisper" || data?.Type === "Emote";
  }
  function concealHandler(data, msg, metadata) {
    if (!concealing(data) || typeof msg !== "string") return false;
    const phrases = phrasesToConceal(data.Sender, String(data.Content ?? ""));
    if (!phrases.length) return false;
    const masked = concealInCharacter(msg, phrases);
    if (metadata && typeof metadata.OriginalMsg === "string") {
      metadata.OriginalMsg = concealInCharacter(metadata.OriginalMsg, phrases);
    }
    if (masked === msg) return false;
    log("concealed a trigger word in a chat line");
    return { msg: masked };
  }
  function installConcealment() {
    if (typeof ChatRoomRegisterMessageHandler !== "function") {
      warn("ChatRoomRegisterMessageHandler missing \u2014 trigger words will not be concealed in chat");
      return;
    }
    ChatRoomRegisterMessageHandler({
      Description: "HypnosisAddon: show trigger words as ... (after emote formatting, before garbling)",
      Priority: 50,
      Callback: (data, _sender, msg, metadata) => {
        try {
          return concealHandler(data, msg, metadata);
        } catch (err) {
          warn("trigger-word concealment failed:", err);
          return false;
        }
      }
    });
  }
  var WORD_SPELLINGS, PAIR_SPELLINGS;
  var init_conceal = __esm({
    "src/conceal.ts"() {
      init_log();
      init_storage();
      init_triggers();
      init_voice();
      init_session();
      WORD_SPELLINGS = {
        cannot: String.raw`(?:cannot|can['‘’ʼ]?t|can\s+not)`,
        // normalize() reads "ur" as "your" only as a whole word, so the "ur" ending "our" must not match.
        your: String.raw`(?:your|(?<![a-z])ur)`
      };
      PAIR_SPELLINGS = {
        "do not": String.raw`(?:do[^a-z]+not|don['‘’ʼ]?t)`,
        "will not": String.raw`(?:will[^a-z]+not|won['‘’ʼ]?t)`,
        "must not": String.raw`(?:must[^a-z]+not|mustn['‘’ʼ]?t)`,
        "does not": String.raw`(?:does[^a-z]+not|doesn['‘’ʼ]?t)`,
        "is not": String.raw`(?:is[^a-z]+not|isn['‘’ʼ]?t)`,
        "are not": String.raw`(?:are[^a-z]+not|aren['‘’ʼ]?t)`,
        "you are": String.raw`(?:you[^a-z]+are|you['‘’ʼ]?re)`,
        "you have": String.raw`(?:you[^a-z]+have|you['‘’ʼ]?ve)`
      };
    }
  });

  // src/popup-suggest.ts
  function categoryFor(id, permission) {
    const first = permission.split(" / ")[0];
    if (first === "postureControl" && FACE_ID.test(id)) return "face";
    return BY_PERMISSION[first] ?? "other";
  }
  function suggestCategories() {
    const buckets = new Map(CATEGORY_TITLES.map(([k]) => [k, []]));
    for (const x of EXTRA_ITEMS.filter((e) => e.cat === "trance")) buckets.get("trance").push(x.item);
    for (const s of suggestionHelp()) {
      buckets.get(categoryFor(s.id, s.permission)).push({
        id: s.id,
        label: s.display[0] ?? s.examples[0],
        phrase: s.examples[0],
        release: s.release,
        instant: s.instant || void 0,
        permission: s.permission,
        alternates: s.examples.slice(1),
        releaseOf: s.releaseOf
      });
    }
    for (const x of EXTRA_ITEMS.filter((e) => e.cat !== "trance")) buckets.get(x.cat).push(x.item);
    return CATEGORY_TITLES.map(([key, title]) => ({ key, title, items: ordered(key, buckets.get(key)) })).filter((c) => c.items.length > 0);
  }
  function notInTrigger(it, phrase = it.phrase) {
    if (TRANCE_MOVES.has(it.id)) return `A trigger can't hold a trance move (deeper, walk, wake). Try "\u2026you will drop into trance" instead.`;
    if (it.id.startsWith("x-carry")) return "That's about this trance, so a trigger can't hold it. A trigger already lasts.";
    if (AIMED_AT_YOU.has(it.id)) return "A trigger can't aim at a person yet, only at them.";
    if (WORDINGS_NOT_KEPT.has(phrase.toLowerCase())) return "This wording isn't kept in a trigger. Use another wording of it.";
    return null;
  }
  function ordered(key, items) {
    const lead = LEADS[key] ?? [];
    const base = [...items.filter((i) => lead.includes(i.id)), ...items.filter((i) => !lead.includes(i.id))];
    const out = base.filter((i) => !i.release);
    for (const r of base.filter((i) => i.release)) {
      const undoes = new Set(r.releaseOf ?? []);
      let at = -1;
      out.forEach((it, n) => {
        if (undoes.has(it.id)) at = n;
      });
      if (at < 0) {
        out.push(r);
        continue;
      }
      while (at + 1 < out.length && out[at + 1].release) at++;
      out.splice(at + 1, 0, r);
    }
    return out;
  }
  function suggestionText(subjectName, phrase) {
    return `${subjectName}, ${phrase}`;
  }
  var CATEGORY_TITLES, BY_PERMISSION, FACE_ID, EXTRA_ITEMS, TRANCE_MOVES, AIMED_AT_YOU, WORDINGS_NOT_KEPT, LEADS;
  var init_popup_suggest = __esm({
    "src/popup-suggest.ts"() {
      init_voice();
      CATEGORY_TITLES = [
        ["trance", "Trance"],
        ["body", "Body & pose"],
        ["face", "Face"],
        ["moving", "Moving & following"],
        ["senses", "Speech, sight & hearing"],
        ["clothes", "Clothes"],
        ["awareness", "Awareness"],
        ["arousal", "Arousal"],
        ["touch", "Touch"],
        ["other", "Other"]
      ];
      BY_PERMISSION = {
        postureControl: "body",
        movementRestriction: "moving",
        followControl: "moving",
        speechRestriction: "senses",
        hearingControl: "senses",
        sightControl: "senses",
        clothingRestriction: "clothes",
        undressControl: "clothes",
        illusionControl: "clothes",
        suppressClothing: "awareness",
        suppressBondage: "awareness",
        suppressActivities: "awareness",
        arousalControl: "arousal"
      };
      FACE_ID = /^(tongue|mouth|lip|smile|grin|smirk|pout|moan|eyes|blush|face|frown|wince|brows?|drool|tears)\b/;
      EXTRA_ITEMS = [
        { cat: "trance", item: { id: "x-deeper", label: "sink deeper", phrase: "sink deeper", release: false, permission: "", alternates: ["deeper and deeper", "drift deeper"] } },
        { cat: "trance", item: { id: "x-walk", label: "walk with me (stay under, on your feet)", phrase: "walk with me", release: false, permission: "", alternates: [] } },
        { cat: "trance", item: { id: "x-still", label: "be still (back to the full trance)", phrase: "be still", release: false, permission: "", alternates: [] } },
        // v1.19.2 (DW): carrying a suggestion past waking was typed-only until now.
        { cat: "trance", item: { id: "x-carry", label: "that will stay with you (the last suggestion lasts after they wake)", phrase: "that will stay with you", release: false, permission: "", alternates: ["you will keep that"] } },
        { cat: "trance", item: { id: "x-carry-all", label: "all of this will stay with you (everything from this trance)", phrase: "all of this will stay with you", release: false, permission: "", alternates: ["you will keep everything", "everything I told you stays"] } },
        { cat: "trance", item: { id: "x-carry-none", label: "nothing stays with you (take back what was going to stay)", phrase: "nothing stays with you", release: true, permission: "", alternates: ["that will not stay with you", "forget what I told you"] } },
        { cat: "trance", item: { id: "x-wake", label: "wake up", phrase: "wake up", release: true, permission: "", alternates: ["you are awake", "come back to me"] } },
        { cat: "touch", item: { id: "x-touch-block", label: "you cannot touch yourself", phrase: "you cannot touch yourself", release: false, permission: "selfTouchControl", alternates: ["you cannot touch your breasts"] } },
        { cat: "touch", item: { id: "x-touch-release", label: "you can touch yourself", phrase: "you can touch yourself", release: true, permission: "selfTouchControl", alternates: [], releaseOf: ["x-touch-block"] } },
        { cat: "touch", item: { id: "x-touch-self", instant: true, label: "touch yourself", phrase: "touch yourself", release: false, permission: "compelActivity", alternates: ["touch your breasts", "pinch your nipples"] } },
        { cat: "touch", item: { id: "x-sip", instant: true, label: "take a sip (of the drink in their hand)", phrase: "take a sip", release: false, permission: "compelActivity", alternates: ["sip your drink", "drink up"] } },
        { cat: "touch", item: { id: "x-kiss-me", instant: true, label: "kiss me", phrase: "kiss me", release: false, permission: "compelActivity", alternates: ["pinch my nipples"] } },
        // v1.16.5: BC's own movements and gagged sounds, under Made to Act like the touches.
        { cat: "body", item: { id: "x-wiggle", instant: true, label: "wiggle your hips", phrase: "wiggle your hips", release: false, permission: "compelActivity", alternates: ["shake your breasts", "sway your hips", "wiggle"] } },
        { cat: "body", item: { id: "x-nod", instant: true, label: "nod", phrase: "nod", release: false, permission: "compelActivity", alternates: ["nod your head"] } },
        { cat: "body", item: { id: "x-struggle", instant: true, label: "struggle (while tied)", phrase: "struggle", release: false, permission: "compelActivity", alternates: ["fight your bonds"] } },
        // v1.16.23: the strap-on commands (v1.16.17/18) in the window too (DW: "where are the fuck with dildo options").
        { cat: "touch", item: { id: "x-fuck-me", instant: true, label: "fuck me (her strap-on, a dildo in hand, or a dildo gag)", phrase: "fuck me", release: false, permission: "compelActivity", alternates: ["fuck me hard", "fuck me with your dildo", "fuck me with your strap-on", "fuck me with your dildo gag", "fuck my ass", "fuck my mouth"] } },
        { cat: "touch", item: { id: "x-suck-strapon", instant: true, label: "suck my strap-on (the one you wear)", phrase: "suck my strap-on", release: false, permission: "compelActivity", alternates: ["suck my dildo", "suck my cock"] } },
        { cat: "touch", item: { id: "x-hug-me", instant: true, label: "hug me", phrase: "hug me", release: false, permission: "compelActivity", alternates: ["nuzzle me", "kick me", "grab my collar", "cover my mouth", "peck my hand"] } },
        { cat: "touch", item: { id: "x-cover-mouth", instant: true, label: "cover your mouth", phrase: "cover your mouth", release: false, permission: "compelActivity", alternates: ["grab your collar"] } },
        // v1.19.0: a phantom touch, felt only by them, under Arousal & Orgasm.
        { cat: "touch", item: { id: "x-phantom", instant: true, label: "you feel a hand on your thigh (a touch only they feel)", phrase: "you feel a hand on your thigh", release: false, permission: "arousalControl", alternates: ["you feel lips on your neck", "you feel hands all over you", "you feel a hand squeeze your breasts", "you feel a hand spank your butt"] } },
        // v1.21.0: the seeing illusions, on her own screen only, under Illusions.
        { cat: "clothes", item: { id: "x-see-naked", label: "you see yourself naked (only they see it)", phrase: "you see yourself naked", release: false, permission: "illusionControl", alternates: ["you see yourself topless", "you see yourself without your bra", "you see yourself in your underwear"] } },
        { cat: "clothes", item: { id: "x-see-tied", label: "you see yourself tied up (only they see it; holds once you say it feels real)", phrase: "you see yourself tied up", release: false, permission: "illusionControl", alternates: ["your wrists are bound in rope", "your ankles are cuffed", "you see yourself gagged", "you see yourself blindfolded"] } },
        // v1.22.0: the imagined bindings hold (their items' own restrictions, under her permissions).
        { cat: "clothes", item: { id: "x-see-real", label: "the ropes feel real (what they see tied holds them)", phrase: "the ropes feel real", release: false, permission: "illusionControl", alternates: ["they feel real", "the cuffs feel real", "the gag feels real"] } },
        { cat: "senses", item: { id: "x-gag-moan", instant: true, label: "moan into your gag (while gagged)", phrase: "moan", release: false, permission: "compelActivity", alternates: ["whimper", "groan", "giggle", "growl", "mumble"] } }
      ];
      TRANCE_MOVES = /* @__PURE__ */ new Set(["x-deeper", "x-walk", "x-still", "x-wake"]);
      AIMED_AT_YOU = /* @__PURE__ */ new Set(["x-kiss-me", "x-fuck-me", "x-suck-strapon", "x-hug-me"]);
      WORDINGS_NOT_KEPT = /* @__PURE__ */ new Set(["on your feet", "moan"]);
      LEADS = { body: ["kneel"] };
    }
  });

  // src/popup-touch.ts
  function verbActivity(verb, area, onSelf) {
    return (onSelf ? void 0 : verb.byArea?.[area]) ?? verb.activity;
  }
  function touchLine(verb, who, area, phantom) {
    if (verb.areas && !verb.areas.includes(area)) return null;
    if (phantom) {
      if (!verb.phantom || who.kind === "other") return null;
      const what = who.kind === "me" ? verb.phantom.replace(/^(?:a|an) /, "my ").replace(/^(lips|fingers|nails|teeth|hands) /, "my $1 ") : verb.phantom;
      return `you feel ${what} your ${area}`;
    }
    if (who.kind === "self") return `${verb.word} your ${area}`;
    if (who.kind === "me") return `${verb.word} my ${area}`;
    return `${verb.word} ${who.name}'s ${area}`;
  }
  function areaAllowed(activity, zones, onSelf) {
    let def = null;
    try {
      def = typeof AssetGetActivity === "function" ? AssetGetActivity(Player?.AssetFamily ?? "Female3DCG", activity) : null;
    } catch {
      def = null;
    }
    if (!def || !Array.isArray(def.Target)) return true;
    const targets = onSelf ? def.TargetSelf === true ? def.Target : Array.isArray(def.TargetSelf) ? def.TargetSelf : [] : def.Target;
    return zones.some((z) => targets.includes(z));
  }
  var TOUCH_VERBS, TOUCH_AREAS, PICKER_CHIPS;
  var init_popup_touch = __esm({
    "src/popup-touch.ts"() {
      TOUCH_VERBS = [
        { activity: "Caress", word: "touch", phantom: "a hand on" },
        { activity: "Caress", word: "caress", phantom: "fingers caress" },
        { activity: "Kiss", word: "kiss", phantom: "lips on" },
        { activity: "Lick", word: "lick", phantom: "a tongue on" },
        { activity: "Grope", word: "grope", phantom: "a hand squeeze" },
        { activity: "Pinch", word: "pinch", phantom: "fingers pinch" },
        { activity: "Spank", word: "spank", phantom: "a hand spank" },
        { activity: "Slap", word: "slap", phantom: "a hand slap" },
        { activity: "Tickle", word: "tickle", phantom: "fingers tickle" },
        { activity: "Bite", word: "bite", phantom: "teeth on" },
        { activity: "Nibble", word: "nibble", phantom: "teeth nibble" },
        { activity: "Scratch", word: "scratch", phantom: "nails scratch" },
        { activity: "MassageHands", word: "massage", phantom: "hands massage" },
        { activity: "Pet", word: "pet" },
        { activity: "Pull", word: "pull", phantom: "a hand tug", areas: ["hair"] },
        { activity: "Suck", word: "suck", byArea: { cock: "SuckPenetrateItem" } },
        { activity: "MasturbateHand", word: "finger" }
      ];
      TOUCH_AREAS = [
        { word: "hair", zones: ["ItemHead"] },
        { word: "face", zones: ["ItemHead"] },
        { word: "ears", zones: ["ItemEars"] },
        { word: "nose", zones: ["ItemNose"] },
        { word: "lips", zones: ["ItemMouth"] },
        { word: "neck", zones: ["ItemNeck"] },
        { word: "shoulders", zones: ["ItemArms"] },
        { word: "arms", zones: ["ItemArms"] },
        { word: "hands", zones: ["ItemHands"] },
        { word: "breasts", zones: ["ItemBreast"] },
        { word: "nipples", zones: ["ItemNipples"] },
        { word: "belly", zones: ["ItemPelvis", "ItemTorso"] },
        { word: "waist", zones: ["ItemTorso"] },
        { word: "hips", zones: ["ItemPelvis"] },
        { word: "butt", zones: ["ItemButt"] },
        { word: "pussy", zones: ["ItemVulva"] },
        { word: "clit", zones: ["ItemVulvaPiercings"] },
        { word: "cock", zones: ["ItemVulva"] },
        { word: "thighs", zones: ["ItemLegs"] },
        { word: "legs", zones: ["ItemLegs", "ItemFeet"] },
        { word: "feet", zones: ["ItemBoots"] },
        { word: "toes", zones: ["ItemBoots"] }
      ];
      PICKER_CHIPS = 5;
    }
  });

  // src/popup-triggers.ts
  function plantedLines(word) {
    return [
      { id: "fire", label: "say it", phrase: word },
      { id: "release", label: "release", phrase: `you are released from ${word}`, release: true },
      { id: "forget", label: "forget", phrase: `forget the trigger ${word}`, release: true }
    ];
  }
  function compulsionLines(n) {
    const which = `the ${ORDINALS[n - 1]} compulsion`;
    return [
      { id: "release-compulsion", label: "release", phrase: `you are released from ${which}`, release: true },
      { id: "forget-compulsion", label: "forget", phrase: `forget ${which}`, release: true }
    ];
  }
  var PLANT_GROUPS, COMPULSION_LINES, FORGET_ALL;
  var init_popup_triggers = __esm({
    "src/popup-triggers.ts"() {
      init_compulsion_acts();
      init_planted();
      PLANT_GROUPS = [
        {
          key: "plant",
          title: "Plant a trigger",
          hint: "1. the word \xB7 2. what it does: anything from Suggestions, each one added \xB7 3. remember trigger",
          lines: [
            { id: "start", label: "your trigger word is \u2026", phrase: "your trigger word is ", finish: "the word or phrase", sample: "your trigger word is sleepy time" },
            { id: "commit", label: "remember trigger", phrase: "remember trigger" },
            { id: "cancel", label: "cancel the trigger (start again)", phrase: "cancel the trigger", release: true }
          ]
        },
        {
          key: "shape",
          title: "Shape it (before remember trigger)",
          hint: "Their own settings still cap how long it lasts and who may fire it.",
          lines: [
            { id: "once", label: "this trigger works only once", phrase: "this trigger works only once" },
            { id: "every", label: "this trigger works every time", phrase: "this trigger works every time" },
            { id: "lasts", label: "it lasts 2 hours", phrase: "it lasts 2 hours" },
            { id: "anyone", label: "anyone can use it", phrase: "anyone can use it" },
            { id: "only-me", label: "only I can use it", phrase: "only I can use it" },
            { id: "owner", label: "your owner can use it", phrase: "your owner can use it" },
            { id: "lovers", label: "your lovers can use it", phrase: "your lovers can use it" },
            { id: "friends", label: "your friends can use it", phrase: "your friends can use it" },
            { id: "exact", label: "only when you hear it exactly (whole words)", phrase: "only when you hear it exactly" },
            { id: "drop", label: "you will drop into trance (needs Drop triggers on)", phrase: "you will drop into trance" },
            {
              id: "react",
              label: "whenever anyone \u2026 you, \u2026 (a reaction while it holds them)",
              phrase: "whenever anyone gropes you, ",
              finish: "what they will do, on this line. It works only while this trigger holds them",
              sample: "whenever anyone gropes you, you will kneel",
              choices: COMPULSION_ACTS.map((a) => ({ label: a.label, phrase: `whenever anyone ${a.label}, ` }))
            },
            { id: "say", label: "you will say '\u2026' three times (needs Made to Speak)", phrase: "you will say '", finish: "the words, then ' three times", sample: "you will say 'I obey' three times" }
          ]
        },
        {
          key: "compel",
          title: "Compulsions (waiting for something, not a word)",
          hint: `Then the suggestion, then remember trigger. Once, unless you say it works every time (or start with "whenever"). "When anyone \u2026" can be: ${compulsionActList()}. Or a name instead of anyone.`,
          lines: [
            { id: "after-wake", label: "five minutes after you wake, \u2026", phrase: "five minutes after you wake, ", finish: "what they will do", sample: "five minutes after you wake, you will kneel" },
            { id: "on-wake", label: "when you open your eyes, \u2026", phrase: "when you open your eyes, ", finish: "what they will do", sample: "when you open your eyes, you will kneel" },
            { id: "arrive", label: "when \u2026 comes in, \u2026", phrase: "when ", finish: "who, then comes in, then what they will do", sample: "when Rei comes in, you will kneel" },
            { id: "speak", label: "when I speak, \u2026", phrase: "when I speak, ", finish: "what they will do", sample: "when I speak, you will kneel" },
            {
              id: "act",
              label: "when anyone \u2026 you, \u2026 (pick what they do)",
              phrase: "when anyone kisses you, ",
              finish: 'what they will do. Change "anyone" to a name or "I" if you like',
              sample: "when anyone kisses you, you will kneel",
              choices: COMPULSION_ACTS.filter((a) => !a.items && !a.clothes && !a.pose).map((a) => ({ label: a.label, phrase: `when anyone ${a.label}, ` }))
            },
            // The items on a line of their own (v1.16.22, DW: "I don't see them in the window"; they
            // were at the end of the list above).
            {
              id: "item",
              label: "whenever anyone puts an item on you, \u2026 (pick the item: gag, rope, chastity\u2026)",
              phrase: "whenever anyone gags you, ",
              finish: 'what they will do. Add "this trigger holds while you wear it" to keep it on until the item comes off',
              sample: "whenever anyone gags you, you will kneel",
              choices: COMPULSION_ACTS.filter((a) => a.items).map((a) => ({ label: a.label, phrase: `whenever anyone ${a.label}, ` }))
            },
            // Clothing (v1.18.0, DW): anyone counts, them included, unless a name is said instead.
            {
              id: "clothes",
              label: "whenever anyone undresses you, \u2026 (pick the garment, off or on)",
              phrase: "whenever anyone undresses you, ",
              finish: 'what they will do. Anyone includes them. Add "this trigger holds while you are undressed" to keep it on until the garment goes back on',
              sample: "whenever anyone undresses you, you will kneel",
              // Off before on, and "undresses you" / "dresses you" first in each (the table lists them
              // after the single garments, so those match first).
              choices: COMPULSION_ACTS.filter((a) => a.clothes).sort((x, y) => Number(x.clothes.dir === "on") - Number(y.clothes.dir === "on") || Number(x.clothes.slots.length > 0) - Number(y.clothes.slots.length > 0)).map((a) => ({ label: a.label, phrase: `whenever anyone ${a.label}, ` }))
            },
            // Poses (v1.19.7, DW): whoever moves them, them included; never ECHS.
            {
              id: "pose",
              label: "whenever you kneel, \u2026 (pick the pose: kneel, stand, arms\u2026)",
              phrase: "whenever you kneel, ",
              finish: `what they will do. Whoever moves them counts, them included; ECHS's own posing never does. Poses: ${poseActList()}`,
              sample: "whenever you kneel, you will kneel",
              choices: COMPULSION_ACTS.filter((a) => a.pose).map((a) => ({ label: a.pose.self, phrase: `whenever ${a.pose.self}, ` }))
            },
            { id: "every", label: "this trigger works every time", phrase: "this trigger works every time" },
            { id: "worn", label: "this trigger holds while you wear it (item, or clothing put on)", phrase: "this trigger holds while you wear it" },
            { id: "noremove", label: "you cannot take it off (item compulsions: they can't remove it while it holds)", phrase: "you cannot take it off" },
            { id: "bare", label: "this trigger holds while you are undressed (clothing taken off)", phrase: "this trigger holds while you are undressed" },
            { id: "posehold", label: "this trigger holds while you stay like that (poses: until they move out of it)", phrase: "this trigger holds while you stay like that" }
          ]
        },
        {
          key: "keep",
          title: "Keep one strong",
          hint: "While they are under with you, the one who planted it. Resets the fade.",
          lines: [{ id: "holds", label: "that trigger holds", phrase: "that trigger holds" }]
        }
      ];
      COMPULSION_LINES = [
        { id: "release-compulsions", label: "release all", phrase: "you are released from the compulsion", release: true },
        { id: "forget-compulsions", label: "forget all", phrase: "forget your compulsions", release: true }
      ];
      FORGET_ALL = { id: "forget-all", label: "forget everything I planted", phrase: "forget every trigger I gave you", release: true };
    }
  });

  // src/popup.ts
  function showsVersions() {
    return VERSION_VIEWERS.includes(Player?.MemberNumber);
  }
  function roomOthers2() {
    const me2 = typeof Player !== "undefined" ? Player?.MemberNumber : void 0;
    return (typeof ChatRoomCharacter !== "undefined" ? ChatRoomCharacter : []).filter((c) => c?.MemberNumber && c.MemberNumber !== me2);
  }
  function induceTarget(c, pool) {
    const name = shownName(c);
    const lower = name.toLowerCase();
    const hits = pool.filter((o) => [o?.Name, o?.Nickname].filter(Boolean).some((n) => n.toLowerCase() === lower));
    const survives = name === name.trim().replace(/\s+/g, " ") && !/^\d+$/.test(name);
    return hits.length === 1 && survives ? name : String(c.MemberNumber);
  }
  function personStatus(memberNumber) {
    const v = getSessionView(memberNumber);
    if (!v) return "";
    switch (v.phase) {
      case "Hypnotized":
        return "under you";
      case "AttemptMade":
      case "InductionInProgress":
        return "induction under way";
      case "AttemptFailed":
        return "missed: you can try again";
      case "CooldownRequired": {
        const mins = Math.ceil(countdownRemaining(v, "cooldownRemaining") / 6e4);
        return mins > 0 ? `resting: ${mins} min` : "";
      }
      default:
        return v.refusedReason ? "refused last time" : "";
    }
  }
  function personTag(memberNumber) {
    const status = personStatus(memberNumber);
    if (status) return status;
    const open3 = peerFor(memberNumber)?.open;
    return open3 === false ? "not open to hypnosis" : open3 === true ? "open to hypnosis" : "";
  }
  function popupPeople() {
    const pool = roomOthers2();
    return pool.filter((c) => {
      const p = peerFor(c.MemberNumber);
      return p !== void 0 && p.show !== false;
    }).map((c) => ({
      id: c.MemberNumber,
      name: shownName(c),
      text: `/echs induce ${induceTarget(c, pool)}`,
      status: personTag(c.MemberNumber),
      version: showsVersions() ? peerFor(c.MemberNumber)?.version || "" : ""
    }));
  }
  function popupGroups(testing, asSubject = subjectSide() !== null) {
    const listed = commandHelp();
    const all = asSubject ? listed : [...listed.filter((c) => c.tag === "induce"), ...listed.filter((c) => c.tag !== "induce")];
    return GROUP_ORDER.filter((g) => testing || g !== "Testing").map((group) => ({
      group,
      title: GROUP_TITLES[group] ?? group,
      commands: all.filter((c) => c.group === group).map((c) => ({ tag: c.tag, args: c.args, description: c.description, text: commandText(c.tag, c.args) }))
    })).filter((g) => g.commands.length > 0);
  }
  function commandText(tag, args) {
    return `/echs ${tag}${args ? " " : ""}`;
  }
  function clampPos(x, y, w, h, vw, vh) {
    const keepW = Math.min(w, KEEP_VISIBLE);
    const minX = w <= KEEP_VISIBLE ? 0 : keepW - w;
    const maxX = Math.max(0, vw - keepW);
    const maxY = Math.max(0, vh - Math.min(h, KEEP_VISIBLE));
    return { x: Math.min(Math.max(x, minX), maxX), y: Math.min(Math.max(y, 0), maxY) };
  }
  function fillChat(text2) {
    const input = typeof document !== "undefined" ? document.getElementById("InputChat") : null;
    if (!input) return false;
    input.value = text2;
    lastTyped = text2;
    try {
      input.dispatchEvent(new Event("input", { bubbles: true }));
    } catch {
    }
    input.focus?.();
    try {
      input.setSelectionRange?.(text2.length, text2.length);
    } catch {
    }
    return true;
  }
  function chatValue() {
    const input = typeof document !== "undefined" ? document.getElementById("InputChat") : null;
    return input ? String(input.value ?? "") : null;
  }
  function finishingStart() {
    if (finishing === null) return null;
    if ((chatValue() ?? "").trimEnd() !== finishing.trimEnd()) finishing = null;
    return finishing;
  }
  function startsCompulsion(text2, finish3) {
    return !!finish3 && /,\s*$/.test(text2);
  }
  function typeStart(status, text2) {
    if (!fillChat(text2)) {
      setStatus(status, "No chat box to type into. This works in a chat room.");
      return;
    }
    finishing = text2;
    setPopupTab("suggest");
    setStatus(status, "Typed the start. Now click what they will do: it is added to the line.");
  }
  function inChatRoom() {
    if (typeof CurrentScreen === "undefined" || CurrentScreen !== "ChatRoom") return false;
    return typeof CurrentCharacter === "undefined" || CurrentCharacter == null;
  }
  function popupTick() {
    if (typeof document === "undefined" || !document.body) return;
    const show = getPopupEnabled() && inChatRoom();
    const launcher = document.getElementById(LAUNCHER_ID);
    if (!show) {
      launcher?.remove();
      removeWindow();
      return;
    }
    if (!launcher) buildLauncher();
    const win = document.getElementById(POPUP_ID);
    if (open2 && !win) buildWindow();
    if (!open2 && win) removeWindow();
    autoSwitch();
    stepAside();
    if (lastTyped !== null && chatValue() === "") {
      lastTyped = null;
      if (statusEl) setStatus(statusEl, STATUS_START);
    }
    if (open2 && document.getElementById(POPUP_ID) && viewKey() !== shownKey) renderBody();
  }
  function stepAside() {
    const win = document.getElementById(POPUP_ID);
    if (!win) return;
    const box = !!getPendingPrompt() || !!getPendingExtend();
    const aside = /(?:^|\s)echs-pop-aside(?:\s|$)/.test(String(win.className ?? ""));
    if (box === aside) return;
    win.className = box ? `${win.className} echs-pop-aside` : String(win.className).replace(/\s*echs-pop-aside(?=\s|$)/, "");
    win.dataset ?? (win.dataset = {});
    if (box) {
      win.dataset.top = win.style.top;
      win.style.top = "8px";
    } else if (win.dataset.top !== void 0) {
      win.style.top = win.dataset.top;
      delete win.dataset.top;
    }
  }
  function autoSwitch() {
    const me2 = subjectSide() !== null;
    const subs = popupSubjects().length;
    if (me2 && !wasSubjectSide) tab = "me";
    else if (subs > hadSubjects) tab = "suggest";
    if (!availableTabs().includes(tab)) tab = "people";
    wasSubjectSide = me2;
    hadSubjects = subs;
  }
  function availableTabs() {
    const t = [];
    if (subjectSide() !== null) t.push("me");
    t.push("people");
    if (popupSubjects().length) t.push("suggest");
    t.push("triggers");
    t.push("keys");
    t.push("commands");
    return t;
  }
  function viewKey() {
    const parts = [availableTabs().join(","), tab];
    if (tab === "people") parts.push(peopleKey());
    if (tab === "suggest") {
      const who = currentSubject();
      parts.push(popupSubjects().map((s) => `${s.id}:${s.name}`).join("|"), String(chosenSubject));
      parts.push(JSON.stringify(who ? getSessionView(who.id)?.gates ?? null : null));
      parts.push(finishingStart() ?? "");
      parts.push(`${String(pickWho)}:${pickPhantom}:${pickVerb}`, roomOthers2().map((c) => `${c.MemberNumber}:${shownName(c)}`).join(","));
    }
    if (tab === "me") parts.push(String(subjectSide()), getPendingExtend() ? "extend" : "", JSON.stringify(inductionStanding()));
    if (tab === "triggers") parts.push(triggersKey());
    if (tab === "keys") parts.push(keysKey());
    return parts.join("#");
  }
  function subjectSide() {
    if (getPendingPrompt()) return "prompt";
    if (isHypnotized()) return "under";
    if (isSessionLive()) return "inducing";
    return null;
  }
  function hypnotistName() {
    const id = currentHypnotistId();
    const c = roomOthers2().find((x) => x?.MemberNumber === id);
    return c ? shownName(c) : id != null ? `#${id}` : "someone";
  }
  function meView() {
    const side = subjectSide();
    const b = (label, tag, tip) => ({ label, text: `/echs ${tag}`, tip });
    if (side === "prompt") {
      const p = getPendingPrompt();
      return {
        lines: [`${p.hypnotistName} is trying to hypnotize you.`, "Choose how you respond. They are never told which."],
        buttons: [b("Agree", "agree", "Go along with it: easier for them"), b("Ignore", "ignore", "Neither help nor resist"), b("Fight", "fight", "Resist: harder for them")]
      };
    }
    if (side === "inducing") {
      const st = inductionStanding();
      const who = hypnotistName();
      const lines = st?.phase === "AttemptFailed" ? [`${who}'s attempt missed (${st.attempts} of ${st.maxAttempts}).`, "If they try again, you meet it the way you chose."] : [`An induction with ${who} is under way.`];
      const CHOICE = {
        agree: ["Agree", "Go along with it: easier for them"],
        ignore: ["Ignore", "Neither help nor resist"],
        fight: ["Fight", "Resist: harder for them"]
      };
      if (!st || st.toy || !st.choice) return { lines: st?.toy ? [...lines, "Toy mode: it takes you whatever you choose."] : lines, buttons: [] };
      lines.push(`You chose ${CHOICE[st.choice][0]}. Change it:`);
      const others2 = Object.keys(CHOICE).filter((c) => c !== st.choice);
      return { lines, buttons: others2.map((c) => b(CHOICE[c][0], c, CHOICE[c][1])) };
    }
    if (side === "under") {
      const out = [
        b("Wake", "wake", "Wake yourself, if the trance is shallow enough"),
        // Named for what they do once you are under (v1.16.42, review F11, DW: "Agree" and
        // "Ignore" said nothing here). They still type /echs fight, agree and ignore.
        b("Fight it", "fight", "Push back up, and fight going deeper"),
        b("Let it", "agree", "Stop resisting"),
        b("Drift", "ignore", "Neither help nor resist going deeper"),
        b("What is on me", "effects", "List the effects on you now")
      ];
      const ext = getPendingExtend();
      if (ext) out.unshift(b(`Stay (${ext.minutes} min more)`, "stay", "Your time is up: stay under for as long again"));
      const lines = [`You are under ${hypnotistName()}.`];
      if (!extremeLocked()) lines.push(`Depth: ${tierLabel(currentTier())}`);
      return { lines, buttons: out };
    }
    return { lines: ["Nobody has you under."], buttons: [] };
  }
  function gateOf(it, gates) {
    if (!gates) return "unknown";
    if (it.release || !it.permission) return "ok";
    const keys = it.permission.split(" / ");
    if (keys.some((k) => gates.ok.includes(k))) return "ok";
    if (keys.some((k) => gates.deeper.includes(k))) return "deeper";
    return "off";
  }
  function popupSubjects() {
    return roomOthers2().filter((c) => getSessionView(c.MemberNumber)?.phase === "Hypnotized").map((c) => ({ id: c.MemberNumber, name: shownName(c) }));
  }
  function currentSubject() {
    const subs = popupSubjects();
    return subs.find((s) => s.id === chosenSubject) ?? subs[0] ?? null;
  }
  function chooseSubject(id) {
    chosenSubject = id;
    if (bodyEl) renderBody();
  }
  function removeWindow() {
    document.getElementById(POPUP_ID)?.remove();
    bodyEl = statusEl = tabsEl = null;
    sizeWatch?.disconnect?.();
    sizeWatch = null;
    if (sizeTimer) clearTimeout(sizeTimer);
    sizeTimer = null;
  }
  function clampSize(w, h, vw, vh) {
    return {
      w: Math.round(Math.max(MIN_WIDTH, Math.min(w, Math.max(MIN_WIDTH, vw - 8)))),
      h: Math.round(Math.max(MIN_HEIGHT, Math.min(h, Math.max(MIN_HEIGHT, vh - 8))))
    };
  }
  function applySize(win) {
    const saved = getPopupSize();
    if (!saved) return;
    const { vw, vh } = viewSize();
    const z = clampSize(saved.w, saved.h, vw, vh);
    win.style.width = `${z.w}px`;
    win.style.height = `${z.h}px`;
  }
  function noteWindowSize(win) {
    if (!win?.style?.width && !win?.style?.height) return;
    const w = Math.round(win.offsetWidth || parseFloat(win.style.width) || 0);
    const h = Math.round(win.offsetHeight || parseFloat(win.style.height) || 0);
    if (!w || !h) return;
    const saved = getPopupSize();
    if (saved && saved.w === w && saved.h === h) return;
    setPopupSize({ w, h });
  }
  function watchSize(win) {
    if (typeof ResizeObserver !== "function") return;
    sizeWatch = new ResizeObserver(() => {
      if (sizeTimer) clearTimeout(sizeTimer);
      sizeTimer = setTimeout(() => {
        sizeTimer = null;
        noteWindowSize(win);
      }, SIZE_SAVE_MS);
    });
    sizeWatch.observe(win);
  }
  function resetWindowSize() {
    const win = document.getElementById(POPUP_ID);
    if (win) {
      win.style.width = "";
      win.style.height = "";
    }
    setPopupSize(null);
    if (statusEl) setStatus(statusEl, "Back to the normal size.");
  }
  function setPopupTab(value) {
    tab = value;
    if (bodyEl) renderBody();
  }
  function peopleKey() {
    return popupPeople().map((p) => `${p.id}:${p.name}:${p.status}:${p.version}`).join("|");
  }
  function setPopupOpen(value) {
    open2 = value;
    popupTick();
  }
  function el2(tag, cls, text2) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text2 !== void 0) e.textContent = text2;
    return e;
  }
  function viewSize() {
    return { vw: window.innerWidth || 1280, vh: window.innerHeight || 720 };
  }
  function place(node, which, w, h, fallback) {
    const { vw, vh } = viewSize();
    const saved = getPopupPos(which) ?? fallback;
    const p = clampPos(saved.x, saved.y, w, h, vw, vh);
    node.style.left = `${p.x}px`;
    node.style.top = `${p.y}px`;
  }
  function makeDraggable(node, handle, which, onClick) {
    handle.addEventListener("pointerdown", (ev) => {
      if (ev.button !== void 0 && ev.button !== 0) return;
      if (handle !== node && ev.target !== handle && ev.target?.closest?.("button")) return;
      ev.preventDefault?.();
      ev.stopPropagation?.();
      const startX = ev.clientX;
      const startY = ev.clientY;
      const left0 = parseFloat(node.style.left) || 0;
      const top0 = parseFloat(node.style.top) || 0;
      let moved = false;
      const move = (e) => {
        const dx = e.clientX - startX;
        const dy = e.clientY - startY;
        if (!moved && Math.abs(dx) + Math.abs(dy) < DRAG_SLOP) return;
        moved = true;
        const { vw, vh } = viewSize();
        const p = clampPos(left0 + dx, top0 + dy, node.offsetWidth || LAUNCHER_SIZE, node.offsetHeight || LAUNCHER_SIZE, vw, vh);
        node.style.left = `${p.x}px`;
        node.style.top = `${p.y}px`;
      };
      const up = () => {
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", up);
        if (moved) setPopupPos(which, parseFloat(node.style.left) || 0, parseFloat(node.style.top) || 0);
        else onClick?.();
      };
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", up);
    });
  }
  function buildLauncher() {
    ensureStyle();
    const b = el2("button", "echs-pop-launcher");
    b.id = LAUNCHER_ID;
    b.type = "button";
    b.title = "ECHS \u2014 commands and help (drag to move)";
    if (SPIRAL_ICON) {
      const img = el2("img", "");
      img.src = SPIRAL_ICON;
      img.alt = "ECHS";
      img.draggable = false;
      b.appendChild(img);
    } else b.textContent = "E";
    place(b, "launcher", LAUNCHER_SIZE, LAUNCHER_SIZE, { x: 10, y: Math.round(viewSize().vh * 0.45) });
    makeDraggable(b, b, "launcher", () => setPopupOpen(!open2));
    document.body.appendChild(b);
  }
  function buildWindow() {
    ensureStyle();
    const win = el2("div", "echs-pop");
    win.id = POPUP_ID;
    const head2 = el2("div", "echs-pop-head");
    head2.appendChild(el2("span", "echs-pop-title", "ECHS"));
    head2.appendChild(el2("span", "echs-pop-ver", `v${"1.24.1"}${RELEASE_SUFFIX}`));
    const gear = el2("button", "echs-pop-x echs-pop-gear", "\u2699");
    gear.type = "button";
    gear.title = "ECHS settings";
    gear.setAttribute?.("aria-label", "ECHS settings");
    gear.addEventListener("click", () => {
      openSettingsScreen().then((ok) => {
        if (!ok && statusEl) setStatus(statusEl, `Couldn't open them from here. They're under Preferences > Extensions > ${EXTENSION_BUTTON_TEXT}.`);
      }).catch(() => statusEl && setStatus(statusEl, `Couldn't open them from here. They're under Preferences > Extensions > ${EXTENSION_BUTTON_TEXT}.`));
    });
    head2.appendChild(gear);
    const close = el2("button", "echs-pop-x", "\xD7");
    close.type = "button";
    close.title = "Close (the spiral button opens it again)";
    close.addEventListener("click", () => setPopupOpen(false));
    head2.appendChild(close);
    win.appendChild(head2);
    win.appendChild(el2("div", "echs-pop-aside-note", "Answer in the box on the screen. This window comes back once you have."));
    tabsEl = el2("div", "echs-pop-tabs");
    win.appendChild(tabsEl);
    bodyEl = el2("div", "echs-pop-body");
    win.appendChild(bodyEl);
    const status = el2("div", "echs-pop-status", statusText);
    statusEl = status;
    win.appendChild(status);
    renderBody();
    const foot = el2("div", "echs-pop-foot");
    const sw = el2("button", "echs-pop-safeword", "Safeword \u2014 stop everything");
    sw.type = "button";
    sw.title = "Ends any trance and releases every effect, at once. Always works.";
    sw.addEventListener("click", () => {
      safeword();
      setStatus(status, "Safeword used: everything stopped.");
    });
    foot.appendChild(sw);
    win.appendChild(foot);
    head2.title = "Drag to move. Double-click for the normal size.";
    head2.addEventListener("dblclick", (ev) => {
      if (ev?.target?.closest?.("button")) return;
      resetWindowSize();
    });
    applySize(win);
    const z = getPopupSize();
    place(win, "window", z?.w ?? WINDOW_WIDTH, z?.h ?? WINDOW_HEIGHT, { x: 70, y: Math.round(viewSize().vh * 0.2) });
    makeDraggable(win, head2, "window");
    document.body.appendChild(win);
    watchSize(win);
  }
  function setStatus(node, text2) {
    statusText = text2;
    node.textContent = text2;
  }
  function renderBody() {
    if (!bodyEl || !statusEl) return;
    if (!availableTabs().includes(tab)) tab = "people";
    if (tabsEl) {
      tabsEl.textContent = "";
      for (const t of availableTabs()) {
        const b = el2("button", `echs-pop-tab${t === tab ? " echs-pop-tab-on" : ""}`, TAB_LABELS[t]);
        b.type = "button";
        b.addEventListener("click", () => setPopupTab(t));
        tabsEl.appendChild(b);
      }
    }
    const keep = drawnTab === tab ? bodyEl.scrollTop || 0 : 0;
    if (tab === "people") renderPeople(bodyEl, statusEl);
    else if (tab === "suggest") renderSuggest(bodyEl, statusEl);
    else if (tab === "me") renderMe(bodyEl, statusEl);
    else if (tab === "triggers") renderTriggers(bodyEl, statusEl);
    else if (tab === "keys") renderKeys(bodyEl, statusEl);
    else renderCommands(bodyEl, statusEl);
    bodyEl.scrollTop = keep;
    drawnTab = tab;
    shownKey = viewKey();
  }
  function renderMe(body2, status) {
    body2.textContent = "";
    const v = meView();
    for (const line of v.lines) body2.appendChild(el2("div", "echs-pop-hint", line));
    const row = el2("div", "echs-pop-buttons");
    for (const x of v.buttons) {
      const btn = el2("button", "echs-pop-chip", x.label);
      btn.type = "button";
      btn.title = `${x.tip} (types ${x.text})`;
      btn.addEventListener("click", () => typeIt(status, x.text, "Typed. Press Enter to send it."));
      row.appendChild(btn);
    }
    body2.appendChild(row);
  }
  function renderSuggest(body2, status) {
    body2.textContent = "";
    const subs = popupSubjects();
    const who = currentSubject();
    if (!who) {
      body2.appendChild(el2("div", "echs-pop-empty", "Nobody is under you right now."));
      return;
    }
    if (subs.length > 1) {
      const row = el2("div", "echs-pop-buttons");
      for (const s of subs) {
        const chip2 = el2("button", `echs-pop-chip${s.id === who.id ? " echs-pop-chip-on" : ""}`, s.name);
        chip2.type = "button";
        chip2.addEventListener("click", () => chooseSubject(s.id));
        row.appendChild(chip2);
      }
      body2.appendChild(row);
    }
    const start = finishingStart();
    if (start) {
      const banner = el2("div", "echs-pop-finish", `Finishing: "${start.trimEnd()} \u2026". Click what they will do and it is added to the line. Greyed lines can't go in a trigger.`);
      body2.appendChild(banner);
      const row = el2("div", "echs-pop-buttons");
      row.appendChild(
        chip("start over", "Leave the chat box as it is and type lines on their own again", () => {
          finishing = null;
          renderBody();
          setStatus(status, "Clicks type lines on their own again.");
        })
      );
      body2.appendChild(row);
    } else body2.appendChild(el2("div", "echs-pop-hint", `Speaking to ${who.name}. Click a line to type it with their name. \u21BA gives something back.`));
    const gates = getSessionView(who.id)?.gates ?? null;
    if (!gates) body2.appendChild(el2("div", "echs-pop-hint", `${who.name}'s ECHS doesn't say what they allow (an older version), so nothing is greyed.`));
    for (const cat of suggestCategories()) {
      const isOpen = suggestOpen.has(cat.key);
      const gated = cat.items.filter((i) => !i.release && i.permission);
      const noneLand = gates !== null && gated.length > 0 && gated.every((i) => gateOf(i, gates) === "off");
      const head2 = el2("button", `echs-pop-group${noneLand ? " echs-pop-off" : ""}`, `${isOpen ? "\u2212" : "+"}  ${cat.title}${noneLand ? "  (not allowed)" : ""}`);
      head2.type = "button";
      head2.setAttribute?.("aria-expanded", String(isOpen));
      head2.addEventListener("click", () => {
        if (suggestOpen.has(cat.key)) suggestOpen.delete(cat.key);
        else suggestOpen.add(cat.key);
        renderBody();
      });
      body2.appendChild(head2);
      if (!isOpen) continue;
      const list = el2("div", "echs-pop-list");
      if (cat.key === "touch") list.appendChild(touchPicker(who, status, gates));
      if (cat.key === "clothes") list.appendChild(itemPicker(who, status, gates));
      for (const it of cat.items) list.appendChild(suggestButton(it, who.name, status, gateOf(it, gates)));
      body2.appendChild(list);
    }
  }
  function touchPicker(subject, status, gates) {
    const box = el2("div", "echs-pop-picker");
    box.appendChild(el2("div", "echs-pop-hint", "Touch picker: who, the touch, then click where. Phantom: only they feel it, with a real touch's arousal."));
    const others2 = roomOthers2().filter((c) => c.MemberNumber !== subject.id);
    if (typeof pickWho === "number" && !others2.some((c) => c.MemberNumber === pickWho)) pickWho = "self";
    if (pickPhantom && typeof pickWho === "number") pickWho = "self";
    const set = (fn) => () => {
      fn();
      renderBody();
    };
    const row = (label) => {
      const r = el2("div", "echs-pop-buttons");
      r.appendChild(el2("span", "echs-pop-pick-label", label));
      box.appendChild(r);
      return r;
    };
    const on = (b, yes) => {
      if (yes) b.className += " echs-pop-chip-on";
      return b;
    };
    const whoRow = row("Who");
    whoRow.appendChild(on(chip("themselves", `On ${subject.name}`, set(() => pickWho = "self")), pickWho === "self"));
    whoRow.appendChild(on(chip("me", "On you", set(() => pickWho = "me")), pickWho === "me"));
    for (const c of others2.slice(0, PICKER_CHIPS)) {
      const tip = pickPhantom ? "A phantom touch is only ever on them" : `On ${shownName(c)} (needs their Made to Touch Others)`;
      whoRow.appendChild(on(chip(shownName(c), tip, set(() => pickWho = c.MemberNumber), pickPhantom), pickWho === c.MemberNumber));
    }
    if (others2.length > PICKER_CHIPS) {
      const sel = el2("select", "echs-pop-select");
      const rest = others2.slice(PICKER_CHIPS);
      const first = el2("option", "", `${rest.length} more\u2026`);
      first.value = "";
      sel.appendChild(first);
      for (const c of rest) {
        const o = el2("option", "", shownName(c));
        o.value = String(c.MemberNumber);
        if (pickWho === c.MemberNumber) o.selected = true;
        sel.appendChild(o);
      }
      sel.disabled = pickPhantom;
      sel.addEventListener("change", () => {
        if (!sel.value) return;
        pickWho = Number(sel.value);
        renderBody();
      });
      whoRow.appendChild(sel);
    }
    const kindRow = row("Kind");
    kindRow.appendChild(on(chip("real", "A real touch, done by them in the room", set(() => pickPhantom = false)), !pickPhantom));
    kindRow.appendChild(on(chip("phantom", "Only they feel it; nobody touches them (needs their Arousal & Orgasm)", set(() => pickPhantom = true)), pickPhantom));
    const verbRow = row("Touch");
    TOUCH_VERBS.forEach((v, i) => {
      const can = !pickPhantom || !!v.phantom;
      verbRow.appendChild(on(chip(v.word, can ? v.word : "There's no phantom version of this touch", set(() => pickVerb = i), !can), pickVerb === i));
    });
    const verb = TOUCH_VERBS[pickVerb] ?? TOUCH_VERBS[0];
    const other = typeof pickWho === "number" ? others2.find((c) => c.MemberNumber === pickWho) : null;
    const target = other ? { kind: "other", name: shownName(other) } : pickWho === "me" ? { kind: "me" } : { kind: "self" };
    const areaRow = row("Where");
    const onSelf = target.kind === "self";
    const gate = gateOf({ id: "x-picker", label: "", phrase: "", release: false, permission: pickPhantom ? "arousalControl" : "compelActivity", alternates: [] }, gates);
    const othersOff = !pickPhantom && target.kind === "other" && gates !== null && !gates.ok.includes("compelTouchOthers") && !gates.deeper.includes("compelTouchOthers");
    const start = finishingStart();
    for (const a of TOUCH_AREAS) {
      const line = touchLine(verb, target, a.word, pickPhantom);
      if (!line) continue;
      const bcOff = !pickPhantom && !areaAllowed(verbActivity(verb, a.word, onSelf), a.zones, onSelf);
      const inTrigger = start && !onSelf ? "A trigger can't aim at a person yet, only at them." : null;
      const off2 = bcOff || gate === "off" || othersOff || !!inTrigger;
      const text2 = start && !inTrigger ? `${start}${line}` : suggestionText(subject.name, line);
      const tip = inTrigger ?? (bcOff ? `BC doesn't allow "${verb.word}" there. ${text2}` : text2);
      const done = bcOff ? `Typed, but BC doesn't allow "${verb.word}" on the ${a.word}. It won't land.` : gate === "off" || othersOff ? `Typed, but ${subject.name} hasn't allowed this. It won't land.` : gate === "deeper" ? `Typed, but ${subject.name} isn't deep enough for this yet.` : `Typed. Press Enter to say it to ${subject.name}.`;
      areaRow.appendChild(
        chip(a.word, tip, () => {
          if (inTrigger) return setStatus(status, `Not added. ${inTrigger}`);
          if (!start || finishingStart() !== start) return typeIt(status, suggestionText(subject.name, line), done);
          finishing = null;
          typeIt(status, text2, 'Added. Press Enter, then "remember trigger" (Triggers tab) keeps it.');
          renderBody();
        }, off2)
      );
    }
    return box;
  }
  function itemPicker(subject, status, gates) {
    const box = el2("div", "echs-pop-picker");
    box.appendChild(el2("div", "echs-pop-hint", "Bondage picker: any item and its options. Only they see it, until you say it feels real."));
    const slots = pickSlots();
    if (!slots.length) {
      box.appendChild(el2("div", "echs-pop-hint", "BC's items aren't loaded here."));
      return box;
    }
    if (!slots.some((x) => x.group === itemSlot)) itemSlot = slots[0].group;
    const row = (label2) => {
      const r = el2("div", "echs-pop-buttons");
      r.appendChild(el2("span", "echs-pop-pick-label", label2));
      box.appendChild(r);
      return r;
    };
    const slotSel = el2("select", "echs-pop-select");
    for (const x of slots) {
      const o = el2("option", "", x.label);
      o.value = x.group;
      if (x.group === itemSlot) o.selected = true;
      slotSel.appendChild(o);
    }
    slotSel.addEventListener("change", () => {
      itemSlot = slotSel.value;
      itemAsset = "";
      itemChosen = {};
      renderBody();
    });
    row("Slot").appendChild(slotSel);
    const itemRow = row("Item");
    const search = el2("input", "echs-pop-select");
    search.type = "text";
    search.placeholder = "search";
    search.value = itemFilter;
    search.size = 10;
    const itemSel = el2("select", "echs-pop-select");
    const fill = () => {
      itemSel.textContent = "";
      const items = pickItems(itemSlot, itemFilter);
      const first = el2("option", "", items.length ? `${items.length} item${items.length === 1 ? "" : "s"}\u2026` : "nothing matches");
      first.value = "";
      itemSel.appendChild(first);
      for (const it of items) {
        const o = el2("option", "", it.label);
        o.value = it.asset;
        if (it.asset === itemAsset) o.selected = true;
        itemSel.appendChild(o);
      }
    };
    fill();
    search.addEventListener("input", () => {
      itemFilter = search.value;
      fill();
    });
    itemSel.addEventListener("change", () => {
      if (!itemSel.value) return;
      itemAsset = itemSel.value;
      itemChosen = {};
      renderBody();
    });
    itemRow.appendChild(search);
    itemRow.appendChild(itemSel);
    if (!itemAsset) return box;
    const choices = pickChoices(itemSlot, itemAsset);
    for (const c of choices) {
      const sel = el2("select", "echs-pop-select");
      c.options.forEach((o, i) => {
        const opt = el2("option", "", o.label);
        opt.value = String(i);
        if ((itemChosen[c.key] ?? 0) === i) opt.selected = true;
        sel.appendChild(opt);
      });
      sel.addEventListener("change", () => {
        itemChosen[c.key] = Number(sel.value);
      });
      row(c.label).appendChild(sel);
    }
    const label = pickItems(itemSlot).find((i) => i.asset === itemAsset)?.label ?? itemAsset;
    const line = pickLine(label);
    const gate = gateOf({ id: "x-picker-item", label: "", phrase: "", release: false, permission: "illusionControl", alternates: [] }, gates);
    const go = row("");
    go.appendChild(
      chip("type it", suggestionText(subject.name, line), () => {
        if (finishingStart()) return setStatus(status, `Not added. A picked item can't go into a compulsion yet; plant it with "your trigger word is \u2026" instead.`);
        const text2 = suggestionText(subject.name, line);
        setPendingPick(text2, pickActionId(itemSlot, itemAsset, itemChosen, choices), subject.id);
        typeIt(
          status,
          text2,
          gate === "off" ? `Typed, but ${subject.name} hasn't allowed illusions. It won't land.` : gate === "deeper" ? `Typed, but ${subject.name} isn't deep enough for this yet.` : `Typed. Press Enter: ${subject.name}'s ECHS gets the exact item and options as it's said.`
        );
      }, gate === "off")
    );
    return box;
  }
  function suggestButton(it, name, status, gate) {
    const wrap = el2("div", `echs-pop-sug${gate === "off" ? " echs-pop-off" : gate === "deeper" ? " echs-pop-deeper" : ""}`);
    const row = el2("div", "echs-pop-row");
    const done = gate === "off" ? `Typed, but ${name} hasn't allowed this. It won't land.` : gate === "deeper" ? `Typed, but ${name} isn't deep enough for this yet. Take them deeper first.` : `Typed. Press Enter to say it to ${name}.`;
    const why = gate === "off" ? `${name} hasn't allowed this. ` : gate === "deeper" ? `Needs ${name} deeper. ` : "";
    const start = finishingStart();
    const say2 = (phrase, label, cls) => {
      const refused = start ? notInTrigger(it, phrase) : null;
      const text2 = start ? `${start}${phrase}` : suggestionText(name, phrase);
      const b = el2("button", `${cls}${refused ? " echs-pop-off" : ""}`, label);
      b.type = "button";
      b.title = refused ? `${refused} ${phrase}` : `${why}${text2}`;
      b.addEventListener("click", () => {
        if (refused) return setStatus(status, `Not added. ${refused}`);
        if (!start) return typeIt(status, text2, done);
        if (finishingStart() !== start) return typeIt(status, suggestionText(name, phrase), done);
        finishing = null;
        typeIt(
          status,
          text2,
          `${gate === "off" ? `Added, but ${name} hasn't allowed this. It won't land. ` : gate === "deeper" ? `Added, but ${name} isn't deep enough for this yet. ` : "Added. "}Press Enter, add any more lines or options, then "remember trigger" (Triggers tab) keeps it.`
        );
        renderBody();
      });
      return b;
    };
    const main = say2(it.phrase, `${it.release ? "\u21BA " : ""}${it.label}`, `echs-pop-item echs-pop-say${it.release ? " echs-pop-release" : ""}`);
    row.appendChild(main);
    if (gate === "deeper") row.appendChild(el2("span", "echs-pop-state echs-pop-tag", "deeper"));
    if (it.instant) {
      const tag = el2("span", "echs-pop-state echs-pop-tag", "instant");
      tag.title = "Over the moment it lands. In a trigger it starts no expiry timer.";
      row.appendChild(tag);
    }
    const isOpen = altOpen.has(it.id);
    if (it.alternates.length) {
      const more = el2("button", "echs-pop-more", isOpen ? "\u2212" : `+${it.alternates.length}`);
      more.type = "button";
      more.title = isOpen ? "Hide the other wordings" : "Other ways to say it";
      more.addEventListener("click", () => {
        if (altOpen.has(it.id)) altOpen.delete(it.id);
        else altOpen.add(it.id);
        renderBody();
      });
      row.appendChild(more);
    }
    wrap.appendChild(row);
    if (isOpen) {
      const alts = el2("div", "echs-pop-alts");
      for (const a of it.alternates) alts.appendChild(say2(a, a, `echs-pop-item echs-pop-alt${it.release ? " echs-pop-release" : ""}`));
      wrap.appendChild(alts);
    }
    return wrap;
  }
  function plantedPeople() {
    const under = new Set(popupSubjects().map((s) => s.id));
    return roomOthers2().filter((c) => under.has(c.MemberNumber) || plantedNote(c.MemberNumber)).map((c) => ({ id: c.MemberNumber, name: shownName(c) }));
  }
  function askPlantedLists(now = Date.now()) {
    for (const p of plantedPeople()) {
      if (now - (plantedAskedAt.get(p.id) ?? 0) < PLANTED_REASK_MS) continue;
      plantedAskedAt.set(p.id, now);
      askPlanted(p.id, now);
    }
  }
  function triggersKey() {
    const who = currentSubject();
    const planted = plantedPeople().map((p) => `${p.id}:${plantedStatus(p.id)}:${plantedNote(p.id)?.updatedAt ?? 0}`);
    const mine = listTriggers().map((t) => `${t.key}:${isTriggerInEffect(t) ? 1 : 0}`);
    return [who?.id ?? "", planted.join(","), mine.join(","), getTriggerDecayRate(), getTriggerView(), extremeLocked() ? "x" : ""].join("|");
  }
  function triggerGroup(body2, key, title, fill) {
    const isOpen = triggerOpen.has(key);
    const head2 = el2("button", "echs-pop-group", `${isOpen ? "\u2212" : "+"}  ${title}`);
    head2.type = "button";
    head2.setAttribute?.("aria-expanded", String(isOpen));
    head2.addEventListener("click", () => {
      if (triggerOpen.has(key)) triggerOpen.delete(key);
      else triggerOpen.add(key);
      renderBody();
    });
    body2.appendChild(head2);
    if (!isOpen) return;
    const list = el2("div", "echs-pop-list");
    fill(list);
    body2.appendChild(list);
  }
  function triggerLineButton(line, name, status) {
    const text2 = suggestionText(name, line.phrase);
    const b = el2("button", `echs-pop-item echs-pop-say${line.release ? " echs-pop-release" : ""}`, `${line.release ? "\u21BA " : ""}${line.label}`);
    b.type = "button";
    b.title = text2;
    b.addEventListener("click", () => {
      if (startsCompulsion(text2, line.finish)) return typeStart(status, text2);
      typeIt(status, text2, line.finish ? `Typed. Finish it (${line.finish}), then press Enter.` : `Typed. Press Enter to say it to ${name}.`);
    });
    return b;
  }
  function chip(label, tip, onClick, faded = false) {
    const c = el2("button", `echs-pop-chip${faded ? " echs-pop-off" : ""}`, label);
    c.type = "button";
    c.title = tip;
    c.addEventListener("click", onClick);
    return c;
  }
  function renderTriggers(body2, status) {
    body2.textContent = "";
    askPlantedLists();
    const mine = sweptTriggers();
    const drawMine = () => {
      const locked = extremeLocked();
      triggerGroup(body2, "mine", `Triggers in you (${mine.length})`, (list) => {
        if (!mine.length) list.appendChild(el2("div", "echs-pop-empty", "Nothing is planted in you."));
        const reveal = triggerPhrasesVisible(false);
        const hidden = getTriggerView() === "hidden";
        if (hidden && mine.length) list.appendChild(el2("div", "echs-pop-hint", triggersHiddenLine(mine.length)));
        (hidden ? [] : mine).forEach((t, i) => {
          const n = i + 1;
          const holding = isTriggerInEffect(t);
          const row = el2("div", "echs-pop-entry");
          row.appendChild(el2("div", "echs-pop-desc", `${n}. ${triggerRow(t, reveal, mine)}`));
          const chips = el2("div", "echs-pop-buttons");
          chips.appendChild(chip("details", `/echs triggers ${n}`, () => typeIt(status, `/echs triggers ${n}`, "Typed. Press Enter to see it in full.")));
          const why = locked ? "Your Extreme lock is on: triggers can only be added until it ends." : holding ? "It is holding you: wait, have it released, or use the safeword." : "";
          chips.appendChild(
            chip(
              "forget",
              why || `/echs forgettrigger ${n}`,
              () => typeIt(status, `/echs forgettrigger ${n}`, why ? `Typed, but it will be refused. ${why}` : "Typed. Press Enter to forget it."),
              !!why
            )
          );
          row.appendChild(chips);
          list.appendChild(row);
        });
        if (mine.length > 1 || hidden && mine.length)
          list.appendChild(
            chip(
              "forget all",
              locked ? "Your Extreme lock is on." : "/echs forgettrigger all (asks first)",
              () => typeIt(status, "/echs forgettrigger all", locked ? "Typed, but it will be refused: your Extreme lock is on." : "Typed. Press Enter; it asks you to confirm."),
              locked
            )
          );
        list.appendChild(el2("div", "echs-pop-hint", "How fast your triggers fade:"));
        const rates = el2("div", "echs-pop-buttons");
        const now = getTriggerDecayRate();
        for (const r of DECAY_RATES) {
          const c = chip(
            r.label,
            locked ? "Your Extreme lock is on." : `/echs triggerdecay ${r.key}`,
            () => typeIt(status, `/echs triggerdecay ${r.key}`, locked ? "Typed, but it will be refused: your Extreme lock is on." : "Typed. Press Enter to set it."),
            locked
          );
          if (r.key === now) c.className += " echs-pop-chip-on";
          rates.appendChild(c);
        }
        list.appendChild(rates);
      });
    };
    if (mine.length) drawMine();
    const who = currentSubject();
    if (who) {
      body2.appendChild(el2("div", "echs-pop-hint", `Planting in ${who.name}. Needs a Deep trance, on earned depth.`));
      for (const g of PLANT_GROUPS)
        triggerGroup(body2, g.key, g.title, (list) => {
          if (g.hint) list.appendChild(el2("div", "echs-pop-hint", g.hint));
          for (const line of g.lines) {
            if (!line.choices) {
              list.appendChild(triggerLineButton(line, who.name, status));
              continue;
            }
            const key = `choices-${g.key}-${line.id}`;
            const isOpen = triggerOpen.has(key);
            const b = el2("button", "echs-pop-item echs-pop-say", `${isOpen ? "\u2212" : "+"} ${line.label}`);
            b.type = "button";
            b.setAttribute?.("aria-expanded", String(isOpen));
            b.addEventListener("click", () => {
              if (triggerOpen.has(key)) triggerOpen.delete(key);
              else triggerOpen.add(key);
              renderBody();
            });
            list.appendChild(b);
            if (!isOpen) continue;
            const chips = el2("div", "echs-pop-buttons");
            for (const choice of line.choices) {
              const text2 = suggestionText(who.name, choice.phrase);
              chips.appendChild(
                chip(
                  choice.label,
                  text2,
                  () => startsCompulsion(text2, line.finish) ? typeStart(status, text2) : typeIt(status, text2, `Typed. Finish it (${line.finish}), then press Enter.`)
                )
              );
            }
            list.appendChild(chips);
          }
        });
    } else {
      triggerGroup(body2, "plant-preview", "Planting triggers (put someone under first)", (outer) => {
        outer.appendChild(el2("div", "echs-pop-hint", "To plant a trigger, put someone under first (a Deep trance, on earned depth). The lines are here to read."));
        for (const g of PLANT_GROUPS)
          triggerGroup(outer, g.key, g.title, (list) => {
            if (g.hint) list.appendChild(el2("div", "echs-pop-hint", g.hint));
            for (const line of g.lines) {
              const key = `choices-${g.key}-${line.id}`;
              const isOpen = !!line.choices && triggerOpen.has(key);
              const label = `${line.choices ? isOpen ? "\u2212 " : "+ " : ""}${line.release ? "\u21BA " : ""}${line.label}`;
              const b = el2("button", `echs-pop-item echs-pop-off${line.release ? " echs-pop-release" : ""}`, label);
              b.type = "button";
              b.title = line.choices ? "Opens the list to read. Put someone under first to use it." : "Put someone under first.";
              b.addEventListener("click", () => {
                if (line.choices) {
                  if (triggerOpen.has(key)) triggerOpen.delete(key);
                  else triggerOpen.add(key);
                  renderBody();
                  return;
                }
                setStatus(status, "Nobody is under you: put someone under first, then this types it for them.");
              });
              list.appendChild(b);
              if (!isOpen) continue;
              const chips = el2("div", "echs-pop-buttons");
              for (const choice of line.choices) {
                chips.appendChild(chip(choice.label, "Put someone under first.", () => setStatus(status, "Nobody is under you: put someone under first, then this types it for them."), true));
              }
              list.appendChild(chips);
            }
          });
      });
    }
    for (const p of plantedPeople()) {
      triggerGroup(body2, `planted-${p.id}`, `What you planted in ${p.name}`, (list) => {
        list.appendChild(el2("div", "echs-pop-hint", plantedHeading(p.id, p.name)));
        const entries = plantedNote(p.id)?.triggers ?? [];
        const numbers = compulsionNumbers(entries);
        const compulsions = numbers.filter(Boolean).length;
        entries.forEach((t, i) => {
          const row = el2("div", "echs-pop-entry");
          row.appendChild(el2("div", "echs-pop-person", plantedTitle(t, numbers[i])));
          const detail = [plantedState(t), t.does.join("; ")].filter(Boolean).join(" \xB7 ");
          if (detail) row.appendChild(el2("div", "echs-pop-desc", detail));
          if (t.word) {
            const chips = el2("div", "echs-pop-buttons");
            for (const line of plantedLines(t.word)) {
              const text2 = suggestionText(p.name, line.phrase);
              chips.appendChild(chip(line.label, text2, () => typeIt(status, text2, `Typed. Press Enter to say it to ${p.name}.`)));
            }
            row.appendChild(chips);
          } else {
            const chips = el2("div", "echs-pop-buttons");
            for (const line of compulsionLines(numbers[i])) {
              const text2 = suggestionText(p.name, line.phrase);
              chips.appendChild(chip(line.label, text2, () => typeIt(status, text2, `Typed. Press Enter to say it to ${p.name}.`)));
            }
            row.appendChild(chips);
          }
          list.appendChild(row);
        });
        if (compulsions > 1) {
          const row = el2("div", "echs-pop-entry");
          row.appendChild(el2("div", "echs-pop-person", `All ${compulsions} compulsions`));
          const chips = el2("div", "echs-pop-buttons");
          for (const line of COMPULSION_LINES) {
            const text2 = suggestionText(p.name, line.phrase);
            chips.appendChild(chip(line.label, text2, () => typeIt(status, text2, `Typed. Press Enter to say it to ${p.name}.`)));
          }
          row.appendChild(chips);
          list.appendChild(row);
        }
        if (entries.length) list.appendChild(triggerLineButton(FORGET_ALL, p.name, status));
      });
    }
  }
  function askedStatus(status, member, text2) {
    awaiting = { id: member, at: Date.now() };
    setStatus(status, text2);
  }
  function levelChips(row, title, held, tip, onPick, faded = false) {
    row.appendChild(el2("span", "echs-pop-keys-label", title));
    for (const level2 of KEY_LEVELS) {
      const c = chip(level2, held === level2 ? `They hold ${level2} keys now. ${tip}` : tip, () => onPick(level2), faded);
      if (held === level2) c.className += " echs-pop-chip-on";
      row.appendChild(c);
    }
  }
  function currentHolder() {
    const held = heldKeys();
    return held.find((h) => h.id === chosenHolder) ?? held[0] ?? null;
  }
  function keysKey() {
    const h = currentHolder();
    const snap = h ? settingsOf(h.id) : null;
    const res = h ? lastResult(h.id) : null;
    return [
      heldKeys().map((k) => `${k.id}:${k.mode}`).join(","),
      // The Ask for keys group: who is here to ask, and their answers as they come.
      askable().map((p) => `${p.id}:${lastResult(p.id)?.at ?? 0}`).join(","),
      h?.id ?? "",
      JSON.stringify(snap),
      res?.at ?? 0,
      // The text too, and a request waiting for its answer: the status line follows them (review F6).
      res?.text ?? "",
      awaiting ? `${awaiting.id}@${awaiting.at}` : "",
      h ? askState(h.id) : "",
      JSON.stringify(listKeyholders()),
      getOwnerKeyMode() ?? "",
      listRemoteChanges().length,
      extremeLocked() ? "x" : "",
      settingsLocked() ? "l" : "",
      // The access group (v1.17.0): who has a level, and who is here to give one.
      JSON.stringify(listAccess()),
      accessCandidates().map((c) => c.MemberNumber).join(",")
    ].join("|");
  }
  function isOwnerOf(member) {
    try {
      return roomOthers2().find((c) => c.MemberNumber === member)?.IsOwnedByPlayer?.() === true;
    } catch {
      return false;
    }
  }
  function askable() {
    const held = new Map(heldKeys().map((h) => [h.id, h.mode]));
    return popupPeople().filter((p) => canRequestKeys(p.id) && held.get(p.id) !== "full");
  }
  function keysGroup(body2, key, title, fill) {
    const isOpen = keysOpen.has(key);
    const head2 = el2("button", "echs-pop-group", `${isOpen ? "\u2212" : "+"}  ${title}`);
    head2.type = "button";
    head2.addEventListener("click", () => {
      if (keysOpen.has(key)) keysOpen.delete(key);
      else keysOpen.add(key);
      renderBody();
    });
    body2.appendChild(head2);
    if (!isOpen) return;
    const list = el2("div", "echs-pop-list");
    fill(list);
    body2.appendChild(list);
  }
  function renderKeys(body2, status) {
    body2.textContent = "";
    const keysLocker = keysLockHolder();
    const locked = ownLocked() || !!keysLocker;
    const why = extremeLocked() ? "Your Extreme lock is on: who holds your keys can't change until it ends." : keysLocker ? `${keysLocker.name} locked who holds your keys: you can't give or take back keys until a full keyholder unlocks it.` : "Your settings are locked while a session is on you.";
    const locker = keyLockHolder();
    const typed = (text2) => typeIt(status, text2, locked ? `Typed, but it will be refused. ${why}` : "Typed. Press Enter to do it.");
    const held = heldKeys();
    if (held.length) renderHeld(body2, status, held);
    keysGroup(body2, "mine", "Your keyholders", (list) => {
      list.appendChild(el2("div", "echs-pop-hint", "A keyholder can change your ECHS settings while you're in a room together, even under Extreme, and can end your Extreme lock."));
      list.appendChild(el2("div", "echs-pop-hint", LEVEL_HINT));
      if (locked) list.appendChild(el2("div", "echs-pop-hint", why));
      if (locker) list.appendChild(el2("div", "echs-pop-hint", `${locker.name} locked your settings: you can't change them, or take ${locker.name}'s keys back, until a full keyholder unlocks them. It ends on its own if ${locker.name} isn't in a room with you for 7 days.`));
      const give = (row, held2, command) => levelChips(row, "Give keys:", held2, "Nothing happens until you press Enter.", (level2) => typed(command(level2)), locked);
      const owner = getOwnerKeyMode();
      list.appendChild(el2("div", "echs-pop-person", owner ? `Your BC owner \xB7 ${owner}` : "Your BC owner \xB7 no keys"));
      const ownerRow = el2("div", "echs-pop-buttons");
      give(ownerRow, owner, (level2) => `/echs keyholder owner ${level2}`);
      if (owner) ownerRow.appendChild(chip("Take keys back", "", () => typed("/echs keyholder owner off"), locked));
      list.appendChild(ownerRow);
      const named = listKeyholders();
      for (const k of named) {
        const row = el2("div", "echs-pop-entry");
        row.appendChild(el2("div", "echs-pop-person", `${k.name} \xB7 ${k.mode}`));
        const chips = el2("div", "echs-pop-buttons");
        give(chips, k.mode, (level2) => `/echs keyholder add ${k.id} ${level2}`);
        chips.appendChild(chip("Take keys back", "", () => typed(`/echs keyholder remove ${k.id}`), locked));
        row.appendChild(chips);
        list.appendChild(row);
      }
      const candidates = popupPeople().filter((p) => !named.some((k) => k.id === p.id));
      if (candidates.length) {
        list.appendChild(el2("div", "echs-pop-hint", "Give someone here your keys:"));
        for (const p of candidates) {
          const row = el2("div", "echs-pop-entry");
          row.appendChild(el2("div", "echs-pop-person", p.name));
          const chips = el2("div", "echs-pop-buttons");
          const target = induceTarget(roomOthers2().find((c) => c.MemberNumber === p.id), roomOthers2());
          give(chips, null, (level2) => `/echs keyholder add ${target} ${level2}`);
          row.appendChild(chips);
          list.appendChild(row);
        }
      }
      const recent = listRemoteChanges().slice(-3).reverse();
      if (recent.length) {
        list.appendChild(el2("div", "echs-pop-hint", "Last changes to your settings:"));
        for (const c of recent) list.appendChild(el2("div", "echs-pop-desc", `${c.byName} ${c.what}`));
      }
    });
    keysGroup(body2, "access", "Who can hypnotize you", (list) => renderAccess(list, status));
    const canAsk = askable();
    if (canAsk.length) {
      keysGroup(body2, "ask", "Ask for keys", (list) => {
        list.appendChild(el2("div", "echs-pop-hint", "Ask someone here for their keys. They get a popup to accept or decline; no answer in 30 seconds is a no."));
        const heldNow = new Map(heldKeys().map((h) => [h.id, h.mode]));
        for (const p of canAsk) {
          const row = el2("div", "echs-pop-entry");
          const has = heldNow.get(p.id) ?? null;
          row.appendChild(el2("div", "echs-pop-person", has ? `${p.name} \xB7 you hold ${has}` : p.name));
          const chips = el2("div", "echs-pop-buttons");
          const target = induceTarget(roomOthers2().find((c) => c.MemberNumber === p.id), roomOthers2());
          levelChips(
            chips,
            "Request keys:",
            has,
            "Nothing is sent until you press Enter.",
            (level2) => typeIt(status, `/echs keyholder request ${target} ${level2}`, "Typed. Press Enter to ask.")
          );
          row.appendChild(chips);
          list.appendChild(row);
          const res = lastResult(p.id);
          if (res && Date.now() - res.at < 3e4) list.appendChild(el2("div", "echs-pop-desc", res.text));
        }
      });
    }
  }
  function accessCandidates() {
    return roomOthers2().filter((c) => peerFor(c.MemberNumber) !== void 0);
  }
  function accessChips(row, level2, faded, onPick) {
    for (const l of ACCESS_LEVELS) {
      const c = chip(ACCESS_LABELS[l], `${ACCESS_LABELS[l]}: they ${l === "normal" ? "get what your usual settings allow" : ACCESS_WORDS[l]}. Nothing happens until you press Enter.`, () => onPick(l), faded);
      if (level2 === l) c.className += " echs-pop-chip-on";
      row.appendChild(c);
    }
  }
  function renderAccess(list, status) {
    const refusal = accessLockRefusal();
    const typed = (text2) => typeIt(status, text2, refusal ? `Typed, but it will be refused. ${refusal}` : "Typed. Press Enter to do it.");
    list.appendChild(el2("div", "echs-pop-hint", "Blocked: never hypnotizes, commands or plants in you, and sets nothing off \xB7 Normal: your usual settings \xB7 Toy: toy mode for them, even when it is off."));
    if (refusal) list.appendChild(el2("div", "echs-pop-hint", refusal));
    const listed = accessList();
    const here = accessCandidates();
    for (const c of here) {
      const row = el2("div", "echs-pop-entry");
      row.appendChild(el2("div", "echs-pop-person", shownName(c)));
      const chips = el2("div", "echs-pop-buttons");
      const target = induceTarget(c, roomOthers2());
      accessChips(chips, accessLevelOf(c.MemberNumber), !!refusal, (l) => typed(`/echs access ${target} ${l}`));
      row.appendChild(chips);
      list.appendChild(row);
    }
    if (!here.length) list.appendChild(el2("div", "echs-pop-desc", "Nobody else here is running ECHS."));
    const away = listed.filter((e) => !here.some((c) => c.MemberNumber === e.id));
    if (!away.length) return;
    const isOpen = keysOpen.has("access-away");
    const head2 = el2("button", "echs-pop-group", `${isOpen ? "\u2212" : "+"}  Not here (${away.length})`);
    head2.type = "button";
    head2.addEventListener("click", () => {
      if (keysOpen.has("access-away")) keysOpen.delete("access-away");
      else keysOpen.add("access-away");
      renderBody();
    });
    list.appendChild(head2);
    if (!isOpen) return;
    for (const e of away) {
      const row = el2("div", "echs-pop-entry");
      row.appendChild(el2("div", "echs-pop-person", e.name === `#${e.id}` ? e.name : `${e.name} \xB7 #${e.id}`));
      const chips = el2("div", "echs-pop-buttons");
      accessChips(chips, e.level, !!refusal, (l) => typed(`/echs access ${e.id} ${l}`));
      row.appendChild(chips);
      list.appendChild(row);
    }
  }
  function renderHeld(body2, status, held) {
    const who = currentHolder();
    const now = Date.now();
    if (now - (keysAskedAt.get(who.id) ?? 0) >= KEYS_REASK_MS) {
      keysAskedAt.set(who.id, now);
      requestSettings(who.id);
    }
    keysGroup(body2, "held", `Settings you hold keys to`, (list) => {
      if (held.length > 1) {
        const row = el2("div", "echs-pop-buttons");
        for (const h of held) {
          const c = chip(h.name, "", () => {
            chosenHolder = h.id;
            renderBody();
          });
          if (h.id === who.id) c.className += " echs-pop-chip-on";
          row.appendChild(c);
        }
        list.appendChild(row);
      }
      list.appendChild(
        el2(
          "div",
          "echs-pop-hint",
          who.mode === "full" ? `${who.name}'s settings. You hold full keys: you can switch them on and off, and set their Triggers choices, trust fading, Depth and General (open those below).` : who.mode === "moderate" ? `${who.name}'s settings. You hold moderate keys: you can switch things off (not on General), and shape their trance (Trance Defaults, Awareness, how it looks and its pace).` : `${who.name}'s settings. You hold minimal keys: you can only switch things off (not on General).`
        )
      );
      const snap = settingsOf(who.id);
      const asking = askState(who.id);
      if (!snap) {
        list.appendChild(el2("div", "echs-pop-empty", asking === "silent" ? `${who.name}'s ECHS did not answer.` : "Asking them\u2026"));
        return;
      }
      const res = lastResult(who.id);
      if (res && now - res.at < 15e3) list.appendChild(el2("div", "echs-pop-hint", res.text));
      if (awaiting?.id === who.id) {
        if (res && res.at >= awaiting.at) {
          setStatus(status, res.ok ? res.text : `Refused: ${res.text}`);
          awaiting = null;
        } else if (asking === "silent") {
          setStatus(status, `${who.name}'s ECHS did not answer. Try again, or press refresh.`);
          awaiting = null;
        }
      }
      const on = new Map(snap.boxes.map((b) => [b.key, b.on]));
      const chosen = new Map(snap.choices.map((c) => [c.key, c.value]));
      for (const tab2 of REMOTE_TABS) {
        const rows = remoteRows().filter((r) => r.tab === tab2 && on.has(r.key));
        const choices = remoteChoices().filter((c) => c.tab === tab2 && chosen.has(c.key));
        if (!rows.length && !choices.length) continue;
        const shut = heldTabsShut.has(tab2);
        const head2 = el2("button", "echs-pop-item echs-pop-person", `${shut ? "+" : "\u2212"} ${tab2}`);
        head2.type = "button";
        head2.title = shut ? `Show ${tab2}` : `Hide ${tab2}`;
        head2.addEventListener("click", () => {
          if (heldTabsShut.has(tab2)) heldTabsShut.delete(tab2);
          else heldTabsShut.add(tab2);
          renderBody();
        });
        list.appendChild(head2);
        if (shut) continue;
        for (const r of rows) {
          const isOn = on.get(r.key) === true;
          const fullOnly = FULL_ONLY_TABS.includes(r.tab);
          const blocked = !keyLevelAllows(who.mode, isOn, MODERATE_TABS.includes(r.tab), fullOnly);
          const b = el2("button", `echs-pop-item echs-pop-say${blocked ? " echs-pop-off" : ""}`, `${isOn ? "\u2611" : "\u2610"} ${r.label}`);
          b.type = "button";
          b.title = blocked ? fullOnly ? `Your ${who.mode} keys can't change the General tab: it needs full keys.` : `Your ${who.mode} keys can't switch this on.` : `Switch ${isOn ? "off" : "on"}`;
          b.addEventListener("click", () => {
            if (blocked) {
              setStatus(
                status,
                fullOnly ? `Your ${who.mode} keys can't change "${r.label}": the General tab needs full keys.` : `Your ${who.mode} keys can't switch "${r.label}" on: that needs ${MODERATE_TABS.includes(r.tab) ? "moderate" : "full"} keys.`
              );
              return;
            }
            requestSetting(who.id, r.key, !isOn);
            askedStatus(status, who.id, `Asked ${who.name}'s ECHS to switch ${isOn ? "off" : "on"} "${r.label}"\u2026`);
          });
          list.appendChild(b);
        }
        for (const c of choices) {
          const value = chosen.get(c.key);
          list.appendChild(el2("div", "echs-pop-desc", `${c.label}: ${remoteChoiceLabel(c, value)}`));
          const row = el2("div", "echs-pop-buttons");
          if (c.range) {
            const r = c.range;
            const blocked = !keyLevelAllows(who.mode, false, !!c.moderate);
            const at = Number(value);
            for (const step of r.steps) {
              const next = String(Math.min(r.max, Math.max(r.min, (Number.isFinite(at) ? at : r.min) + step)));
              const label = step > 0 ? `+${step}` : String(step);
              row.appendChild(
                chip(label, blocked ? `Your ${who.mode} keys can't change this.` : `Set ${c.label} to ${remoteChoiceLabel(c, next)}`, () => {
                  if (next === value) return;
                  requestChoice(who.id, c.key, next);
                  askedStatus(status, who.id, `Asked ${who.name}'s ECHS to set ${c.label} to ${remoteChoiceLabel(c, next)}\u2026`);
                }, blocked || next === value)
              );
            }
            list.appendChild(row);
            continue;
          }
          for (const o of c.options) {
            const blocked = !keyLevelAllows(who.mode, o.key === c.off, !!c.moderate);
            const ch = chip(o.label, blocked ? `Your ${who.mode} keys can't choose this.` : `Set ${c.label} to ${o.label}`, () => {
              if (o.key === value) return;
              requestChoice(who.id, c.key, o.key);
              askedStatus(status, who.id, `Asked ${who.name}'s ECHS to set ${c.label} to ${o.label}\u2026`);
            }, blocked && o.key !== value);
            if (o.key === value) ch.className += " echs-pop-chip-on";
            row.appendChild(ch);
          }
          list.appendChild(row);
        }
      }
      if (who.mode === "full" && snap.planted) {
        const shut = heldTabsShut.has("Planted");
        const head2 = el2("button", "echs-pop-item echs-pop-person", `${shut ? "+" : "\u2212"} Planted in them (${snap.planted.length})`);
        head2.type = "button";
        head2.title = shut ? "Show what is planted in them" : "Hide it";
        head2.addEventListener("click", () => {
          if (heldTabsShut.has("Planted")) heldTabsShut.delete("Planted");
          else heldTabsShut.add("Planted");
          renderBody();
        });
        list.appendChild(head2);
        if (!shut) {
          if (!snap.planted.length) list.appendChild(el2("div", "echs-pop-desc", "Nothing is planted in them."));
          else
            list.appendChild(
              el2("div", "echs-pop-hint", "You can make them forget one only if they trust you more than whoever planted it. Never one they planted in themselves, and never under their Extreme lock.")
            );
          for (const t of snap.planted) {
            const title = t.word ? `"${t.word}"` : t.when || "A trigger word you can't see";
            const state = [t.strength, t.once ? "works once" : "", t.holding ? "holding them now" : ""].filter(Boolean).join(", ");
            list.appendChild(el2("div", "echs-pop-person", `${title} \xB7 planted by ${t.by}`));
            list.appendChild(el2("div", "echs-pop-desc", [state, t.does.join("; ")].filter(Boolean).join(". ")));
            const armed = removeArmed.id === t.id && now - removeArmed.at < END_EXTREME_ARM_MS;
            const row = el2("div", "echs-pop-buttons");
            row.appendChild(
              chip(armed ? "click again to forget it" : "forget", t.removable ? "Makes them forget this trigger. Click twice." : t.why, () => {
                if (!t.removable) {
                  setStatus(status, t.why);
                  return;
                }
                if (removeArmed.id === t.id && Date.now() - removeArmed.at < END_EXTREME_ARM_MS) {
                  removeArmed = { id: "", at: 0 };
                  requestRemoveTrigger(who.id, t.id);
                  askedStatus(status, who.id, `Asked ${who.name}'s ECHS to forget that trigger\u2026`);
                } else {
                  removeArmed = { id: t.id, at: Date.now() };
                  setStatus(status, "Click again within 5 seconds to forget it.");
                  renderBody();
                }
              }, !t.removable)
            );
            list.appendChild(row);
          }
        }
      }
      const refresh = chip("refresh", "Ask for their settings again", () => {
        keysAskedAt.set(who.id, Date.now());
        requestSettings(who.id);
        setStatus(status, `Asked ${who.name}'s ECHS for their settings.`);
      });
      const tail = el2("div", "echs-pop-buttons");
      tail.appendChild(refresh);
      if (snap.keyLock) list.appendChild(el2("div", "echs-pop-hint", `Their settings are locked by ${snap.keyLock}: only keyholders can change them.`));
      if (who.mode === "full") {
        if (snap.keyLock) {
          const armed = Date.now() - unlockArmedAt < END_EXTREME_ARM_MS;
          tail.appendChild(
            chip(armed ? "click again to unlock" : "unlock their settings", "Gives them back their own settings. Click twice.", () => {
              if (Date.now() - unlockArmedAt < END_EXTREME_ARM_MS) {
                unlockArmedAt = 0;
                requestUnlock(who.id);
                askedStatus(status, who.id, `Asked ${who.name}'s ECHS to unlock their settings\u2026`);
              } else {
                unlockArmedAt = Date.now();
                setStatus(status, "Click again within 5 seconds to unlock their settings.");
                renderBody();
              }
            })
          );
        } else {
          tail.appendChild(
            chip("lock their settings", "Asks them to let only their keyholders change their settings. They get a popup and must accept.", () => {
              requestLock(who.id);
              setStatus(status, `Asked ${who.name} to let you lock their settings. They have 30 seconds to accept.`);
            })
          );
        }
        const owner = isOwnerOf(who.id);
        if (snap.keysLock) {
          const armed = Date.now() - unlockKeysArmedAt < END_EXTREME_ARM_MS;
          tail.appendChild(
            chip(armed ? "click again to unlock their keys" : "unlock who holds their keys", "Lets them give and take back keys again. Click twice.", () => {
              if (Date.now() - unlockKeysArmedAt < END_EXTREME_ARM_MS) {
                unlockKeysArmedAt = 0;
                requestUnlockKeys(who.id);
                askedStatus(status, who.id, `Asked ${who.name}'s ECHS to unlock who holds their keys\u2026`);
              } else {
                unlockKeysArmedAt = Date.now();
                setStatus(status, "Click again within 5 seconds to unlock who holds their keys.");
                renderBody();
              }
            })
          );
        } else {
          tail.appendChild(
            chip(
              "lock who holds their keys",
              owner ? "As their owner, this locks it at once: they can't give or take back keys." : "Asks them to stop giving and taking back keys. They get a popup and must accept.",
              () => {
                requestLockKeys(who.id);
                setStatus(status, owner ? `Locking who holds ${who.name}'s keys\u2026` : `Asked ${who.name} to let you lock who holds their keys. They have 30 seconds to accept.`);
              }
            )
          );
        }
        tail.appendChild(
          chip(snap.extreme ? "extend their Extreme lock" : "start Extreme for them", "They get the Extreme warning in a popup and must accept.", () => {
            requestExtreme(who.id);
            setStatus(status, `Asked ${who.name} to ${snap.extreme ? "extend their Extreme lock" : "go under Extreme"}. They have 30 seconds to accept.`);
          })
        );
      }
      if (snap.keysLock) list.appendChild(el2("div", "echs-pop-hint", `Who holds their keys is locked by ${snap.keysLock}.`));
      if (snap.keyholders && who.mode === "full") {
        const owner = isOwnerOf(who.id);
        list.appendChild(el2("div", "echs-pop-person", owner ? "Their other keyholders (you're their owner)" : "Their other keyholders"));
        if (!snap.keyholders.length) list.appendChild(el2("div", "echs-pop-desc", "Nobody else holds their keys."));
        for (const k of snap.keyholders) {
          const armed = ownerRemoveArmed.id === k.id && Date.now() - ownerRemoveArmed.at < END_EXTREME_ARM_MS;
          const isLocker = snap.keyLock !== void 0 && snap.keyLock === k.name;
          const row = el2("div", "echs-pop-buttons");
          row.appendChild(el2("div", "echs-pop-desc", `${k.name} \xB7 ${k.mode}`));
          row.appendChild(
            chip(armed ? "click again" : "take their keys back", isLocker ? `${k.name} locked their settings, so they keep their keys until it is unlocked.` : owner ? "As their owner, their keys are taken back at once. Click twice." : `Asks ${who.name} to take ${k.name}'s keys back. They must accept.`, () => {
              if (isLocker) {
                setStatus(status, `${k.name} locked their settings, so they keep their keys until it is unlocked.`);
                return;
              }
              if (!owner) {
                requestRemoveKeyholder(who.id, k.id);
                setStatus(status, `Asked ${who.name} to take ${k.name}'s keys back. They have 30 seconds to accept.`);
                return;
              }
              if (ownerRemoveArmed.id === k.id && Date.now() - ownerRemoveArmed.at < END_EXTREME_ARM_MS) {
                ownerRemoveArmed = { id: 0, at: 0 };
                requestRemoveKeyholder(who.id, k.id);
                setStatus(status, `Taking ${k.name}'s keys to ${who.name}'s settings back\u2026`);
              } else {
                ownerRemoveArmed = { id: k.id, at: Date.now() };
                setStatus(status, `Click again within 5 seconds to take ${k.name}'s keys back.`);
                renderBody();
              }
            }, isLocker)
          );
          list.appendChild(row);
        }
      }
      if (snap.extreme) {
        const armed = Date.now() - endExtremeArmedAt < END_EXTREME_ARM_MS;
        tail.appendChild(
          chip(armed ? "click again to end it" : "end their Extreme lock", "Ends their Extreme lock early; their settings stay as they are.", () => {
            if (Date.now() - endExtremeArmedAt < END_EXTREME_ARM_MS) {
              endExtremeArmedAt = 0;
              requestEndExtreme(who.id);
              askedStatus(status, who.id, `Asked ${who.name}'s ECHS to end their Extreme lock\u2026`);
            } else {
              endExtremeArmedAt = Date.now();
              setStatus(status, "Click again within 5 seconds to end their Extreme lock.");
              renderBody();
            }
          })
        );
      }
      list.appendChild(tail);
    });
  }
  function typeIt(status, text2, done) {
    if (fillChat(text2)) setStatus(status, done);
    else setStatus(status, "No chat box to type into. This works in a chat room.");
  }
  function renderPeople(body2, status) {
    body2.textContent = "";
    const people = popupPeople();
    if (!people.length) {
      body2.appendChild(el2("div", "echs-pop-empty", "Nobody else here is running ECHS, or those who are have chosen not to be shown."));
      return;
    }
    body2.appendChild(el2("div", "echs-pop-hint", "Click someone to type an induction for them. They decide, on their own screen, how to respond."));
    for (const p of people) {
      const item2 = el2("button", "echs-pop-item");
      item2.type = "button";
      item2.title = p.text;
      const line = el2("div", "echs-pop-person", p.name);
      if (p.status) line.appendChild(el2("span", "echs-pop-state", p.status));
      if (p.version) line.appendChild(el2("span", "echs-pop-peer-ver", `v${p.version}`));
      item2.appendChild(line);
      item2.addEventListener("click", () => typeIt(status, p.text, `Typed. Press Enter to start the induction on ${p.name}.`));
      body2.appendChild(item2);
    }
  }
  function renderCommands(body2, status) {
    body2.textContent = "";
    for (const g of popupGroups(isTestingMode())) {
      const isOpen = expanded.has(g.group);
      const head2 = el2("button", "echs-pop-group", `${isOpen ? "\u2212" : "+"}  ${g.title}`);
      head2.type = "button";
      head2.setAttribute?.("aria-expanded", String(isOpen));
      head2.addEventListener("click", () => {
        if (expanded.has(g.group)) expanded.delete(g.group);
        else expanded.add(g.group);
        renderCommands(body2, status);
      });
      body2.appendChild(head2);
      if (!isOpen) continue;
      const list = el2("div", "echs-pop-list");
      for (const c of g.commands) {
        const item2 = el2("button", "echs-pop-item");
        item2.type = "button";
        item2.appendChild(el2("div", "echs-pop-cmd", `/echs ${c.tag}${c.args ? " " + c.args : ""}`));
        item2.appendChild(el2("div", "echs-pop-desc", c.description));
        item2.addEventListener(
          "click",
          () => typeIt(status, c.text, c.args ? `Typed. Finish it (${c.args}), then press Enter.` : "Typed. Press Enter to send it.")
        );
        list.appendChild(item2);
      }
      body2.appendChild(list);
    }
  }
  function ensureStyle() {
    if (document.getElementById(STYLE_ID)) return;
    const s = el2("style", "");
    s.id = STYLE_ID;
    s.textContent = POPUP_CSS;
    document.head.appendChild(s);
  }
  function installPopup() {
    if (timer) return;
    timer = setInterval(() => {
      try {
        popupTick();
      } catch (e) {
        log(`popup: ${e}`);
      }
    }, TICK_MS);
    popupTick();
  }
  var POPUP_ID, LAUNCHER_ID, STYLE_ID, TICK_MS, DRAG_SLOP, LAUNCHER_SIZE, WINDOW_WIDTH, WINDOW_HEIGHT, KEEP_VISIBLE, MIN_WIDTH, MIN_HEIGHT, SIZE_SAVE_MS, GROUP_ORDER, GROUP_TITLES, open2, timer, expanded, STATUS_START, statusText, lastTyped, tab, suggestOpen, altOpen, chosenSubject, pickWho, pickPhantom, pickVerb, itemSlot, itemAsset, itemFilter, itemChosen, wasSubjectSide, hadSubjects, drawnTab, bodyEl, statusEl, tabsEl, shownKey, VERSION_VIEWERS, shownName, finishing, sizeWatch, sizeTimer, TAB_LABELS, triggerOpen, plantedAskedAt, PLANTED_REASK_MS, keysOpen, heldTabsShut, removeArmed, unlockArmedAt, unlockKeysArmedAt, ownerRemoveArmed, chosenHolder, keysAskedAt, KEYS_REASK_MS, END_EXTREME_ARM_MS, endExtremeArmedAt, awaiting, LEVEL_HINT, POPUP_CSS;
  var init_popup = __esm({
    "src/popup.ts"() {
      init_log();
      init_commands();
      init_menu();
      init_keylock();
      init_keyholder();
      init_session();
      init_depth();
      init_extreme();
      init_popup_suggest();
      init_popup_items();
      init_popup_touch();
      init_popup_triggers();
      init_planted();
      init_voice();
      init_storage();
      init_storage();
      init_icon();
      init_badge();
      init_access();
      POPUP_ID = "echs-popup";
      LAUNCHER_ID = "echs-popup-launcher";
      STYLE_ID = "echs-popup-style";
      TICK_MS = 250;
      DRAG_SLOP = 5;
      LAUNCHER_SIZE = 44;
      WINDOW_WIDTH = 440;
      WINDOW_HEIGHT = 540;
      KEEP_VISIBLE = 60;
      MIN_WIDTH = 260;
      MIN_HEIGHT = 220;
      SIZE_SAVE_MS = 400;
      GROUP_ORDER = ["Session", "Data", "Diagnostics", "Testing"];
      GROUP_TITLES = {
        Session: "Hypnosis",
        Data: "Your data",
        Diagnostics: "Checking things",
        Testing: "Testing room only"
      };
      open2 = false;
      timer = null;
      expanded = /* @__PURE__ */ new Set(["Session"]);
      STATUS_START = "Click anything to type it into the chat box. Nothing is sent until you press Enter.";
      statusText = STATUS_START;
      lastTyped = null;
      tab = "people";
      suggestOpen = /* @__PURE__ */ new Set(["trance"]);
      altOpen = /* @__PURE__ */ new Set();
      chosenSubject = null;
      pickWho = "self";
      pickPhantom = false;
      pickVerb = 0;
      itemSlot = "ItemArms";
      itemAsset = "";
      itemFilter = "";
      itemChosen = {};
      wasSubjectSide = false;
      hadSubjects = 0;
      drawnTab = null;
      bodyEl = null;
      statusEl = null;
      tabsEl = null;
      shownKey = "";
      VERSION_VIEWERS = [208543, 252905];
      shownName = (c) => c?.Nickname || c?.Name || `#${c?.MemberNumber}`;
      finishing = null;
      sizeWatch = null;
      sizeTimer = null;
      TAB_LABELS = { me: "Me", people: "People", suggest: "Suggestions", triggers: "Triggers", keys: "Access", commands: "Commands" };
      triggerOpen = /* @__PURE__ */ new Set(["plant", "mine"]);
      plantedAskedAt = /* @__PURE__ */ new Map();
      PLANTED_REASK_MS = 3e4;
      keysOpen = /* @__PURE__ */ new Set(["mine", "held", "ask", "access"]);
      heldTabsShut = /* @__PURE__ */ new Set(["Depth", "Stats", "Planted"]);
      removeArmed = { id: "", at: 0 };
      unlockArmedAt = 0;
      unlockKeysArmedAt = 0;
      ownerRemoveArmed = { id: 0, at: 0 };
      chosenHolder = null;
      keysAskedAt = /* @__PURE__ */ new Map();
      KEYS_REASK_MS = 3e4;
      END_EXTREME_ARM_MS = 5e3;
      endExtremeArmedAt = 0;
      awaiting = null;
      LEVEL_HINT = "minimal = only switch things off \xB7 moderate = also shape your trance \xB7 full = everything";
      POPUP_CSS = `
.echs-pop-launcher{position:fixed;z-index:1000;width:${LAUNCHER_SIZE}px;height:${LAUNCHER_SIZE}px;border-radius:50%;
 padding:4px;border:2px solid #2c2352;background:#f4f0ff;cursor:pointer;box-shadow:0 1px 4px rgba(0,0,0,.4);touch-action:none}
.echs-pop-launcher img{width:100%;height:100%;pointer-events:none}
.echs-pop-launcher:hover{background:#fff}
.echs-pop{position:fixed;z-index:1000;width:${WINDOW_WIDTH}px;height:min(${WINDOW_HEIGHT}px,80vh);max-height:90vh;max-width:90vw;
 min-width:${MIN_WIDTH}px;min-height:${MIN_HEIGHT}px;resize:both;overflow:hidden;display:flex;flex-direction:column;
 background:#0e1424;color:#d8e2ff;border:1px solid #3b4f86;border-radius:6px;box-shadow:0 4px 18px rgba(0,0,0,.55);
 font:13px/1.35 "Segoe UI",Arial,sans-serif}
.echs-pop button{font:inherit;color:inherit}
.echs-pop-head{display:flex;align-items:center;gap:8px;padding:6px 8px;border-bottom:1px solid #2a3866;cursor:move;touch-action:none;user-select:none}
.echs-pop-title{font-weight:700;letter-spacing:.2em}
.echs-pop-ver{opacity:.6;font-size:11px;flex:1}
.echs-pop-x{background:none;border:1px solid #3b4f86;border-radius:4px;width:24px;height:24px;cursor:pointer}
.echs-pop-x:hover{background:#26335c}
.echs-pop-gear{font-size:15px;line-height:1;padding:0}
.echs-pop-tabs{display:flex;flex-wrap:wrap;gap:4px;padding:6px 8px 0}
.echs-pop-tab{padding:3px 10px;border:1px solid #3b4f86;border-bottom:none;border-radius:4px 4px 0 0;font-size:12px;background:none;cursor:pointer}
.echs-pop-tab:hover{background:#1b2648}
.echs-pop-tab-on,.echs-pop-tab-on:hover{background:#26335c;font-weight:600}
.echs-pop-hint,.echs-pop-empty{font-size:12px;opacity:.75;padding:4px 2px 6px}
.echs-pop-aside{height:auto!important;min-height:0!important;resize:none}
.echs-pop-aside .echs-pop-tabs,.echs-pop-aside .echs-pop-body,.echs-pop-aside .echs-pop-status{display:none}
.echs-pop-aside-note{display:none;font-size:12px;padding:6px 8px;opacity:.85}
.echs-pop-aside .echs-pop-aside-note{display:block}
.echs-pop-finish{font-size:12px;padding:5px 7px;margin:2px 0 4px;border-left:3px solid #8fa8ff;background:#1b2648;border-radius:3px}
.echs-pop-person{font-weight:600}
.echs-pop-row{display:flex;align-items:stretch}
.echs-pop-row .echs-pop-item{flex:1}
.echs-pop-say{color:#e4ecff}
.echs-pop-say.echs-pop-release,.echs-pop-alt.echs-pop-release{color:#9fe0b8}
.echs-pop-more{background:none;border:none;border-bottom:1px solid #1d2747;color:#9fd0ff;font-size:11px;min-width:34px;cursor:pointer}
.echs-pop-more:hover{background:#1b2648}
.echs-pop-alts{margin-left:14px;border-left:2px solid #26335c}
.echs-pop-alt{font-size:12px;opacity:.85}
.echs-pop-tag{align-self:center;margin:0 4px}
.echs-pop-entry{padding:4px 6px;border-bottom:1px solid #1d2747}
.echs-pop-entry .echs-pop-buttons{padding:3px 0 0}
.echs-pop-off{opacity:.38}
.echs-pop-off:hover{opacity:.6}
.echs-pop-deeper .echs-pop-say{color:#c9cfe0}
.echs-pop-buttons{display:flex;flex-wrap:wrap;gap:6px;padding:4px 0 6px}
.echs-pop-chip{background:#18213b;border:1px solid #3b4f86;border-radius:12px;padding:3px 10px;cursor:pointer}
.echs-pop-chip:hover{background:#22305a}
.echs-pop-chip-on{background:#3b4f86;font-weight:600}
.echs-pop-picker{border:1px solid #2a3760;border-radius:8px;padding:6px 8px;margin:4px 0 8px}
.echs-pop-pick-label{min-width:46px;color:#8a93b8;font-size:11px;align-self:center}
.echs-pop-select{background:#18213b;color:inherit;border:1px solid #3b4f86;border-radius:12px;padding:2px 6px}
.echs-pop-keys-label{align-self:center;font-size:12px;opacity:.85}
.echs-pop-peer-ver{font-weight:400;font-size:10px;margin-left:8px;color:#8a93b8}
.echs-pop-state{font-weight:400;font-size:11px;margin-left:8px;padding:0 6px;border-radius:8px;background:#26335c;color:#ffd58a}
.echs-pop-body{overflow-y:auto;padding:6px 8px;border-top:1px solid #3b4f86;flex:1;min-height:0}
.echs-pop-group{display:block;width:100%;text-align:left;background:#18213b;border:1px solid #2a3866;border-radius:4px;
 padding:5px 8px;margin:4px 0;cursor:pointer;font-weight:600}
.echs-pop-group:hover{background:#22305a}
.echs-pop-list{margin:0 0 4px 8px}
.echs-pop-item{display:block;width:100%;text-align:left;background:none;border:none;border-bottom:1px solid #1d2747;
 padding:4px 6px;cursor:pointer}
.echs-pop-item:hover{background:#1b2648}
.echs-pop-cmd{font-family:Consolas,monospace;color:#9fd0ff}
.echs-pop-desc{font-size:12px;opacity:.75}
.echs-pop-status{padding:5px 8px;border-top:1px solid #2a3866;font-size:12px;color:#9fe0b8;min-height:16px}
.echs-pop-foot{padding:6px 8px;border-top:1px solid #2a3866}
.echs-pop-safeword{width:100%;padding:6px;background:#6b1022;border:1px solid #c0354f;border-radius:4px;cursor:pointer;font-weight:700}
.echs-pop-safeword:hover{background:#8a1630}
`;
    }
  });

  // src/denial.ts
  function heldAnnouncement(now = Date.now()) {
    const newEpisode = lastHoldAt === 0 || now - lastHoldAt >= DENIAL_EPISODE_GAP_MS;
    lastHoldAt = now;
    if (newEpisode) {
      repeatGap = DENIAL_FIRST_REPEAT_MS;
      nextSayAt = now + repeatGap;
      return "first";
    }
    if (now < nextSayAt) return null;
    repeatGap = Math.min(repeatGap * 2, DENIAL_MAX_REPEAT_MS);
    nextSayAt = now + repeatGap;
    return "repeat";
  }
  function isPlayer2(C) {
    return !!C && (C === Player || C.IsPlayer?.() === true);
  }
  function denialHolds(C) {
    return isPlayer2(C) && getFeatures().hypnoEnabled && orgasmDeniedByUs();
  }
  function orgasmHappening(settings) {
    return settings.OrgasmStage === ORGASM_HAPPENING && typeof settings.OrgasmTimer === "number" && settings.OrgasmTimer > CurrentTime;
  }
  function cancelPendingOrgasm(settings) {
    if (!(typeof settings.OrgasmTimer === "number" && settings.OrgasmTimer > 0)) return false;
    settings.OrgasmTimer = 0;
    settings.OrgasmStage = 0;
    if (typeof ActivityOrgasmGameTimer === "number") ActivityOrgasmGameTimer = 0;
    return true;
  }
  function hold() {
    if (denialCarrierLost()) {
      const restored = applyEffect("DenialMode");
      warn(restored ? "orgasm denial was missing from the carrier; re-applied it" : "orgasm denial is missing from the carrier and could not be re-applied; still enforcing it here");
    }
    const settings = Player?.ArousalSettings;
    if (settings) {
      const cancelled = cancelPendingOrgasm(settings);
      settings.Progress = DENIAL_HOLD;
      if (cancelled) {
        if (typeof ActivityChatRoomArousalSync === "function") ActivityChatRoomArousalSync(Player);
        log("a queued orgasm was cancelled by denial");
      }
    }
    const say2 = heldAnnouncement();
    if (say2 === "first") announce("orgasm-held");
    else if (say2 === "repeat") tellPlayer(flavor("orgasm-held"));
    log(`orgasm held by denial, arousal kept at ${DENIAL_HOLD}`);
  }
  function installDenial(modApi2) {
    for (const name of ["ActivityOrgasmPrepare", "ActivityOrgasmStart"]) {
      modApi2.hookFunction(
        name,
        10,
        ((args, next) => {
          try {
            if (denialHolds(args[0])) {
              if (!orgasmHappening(Player.ArousalSettings ?? {})) hold();
              return void 0;
            }
          } catch (err) {
            warn("orgasm denial check failed:", err);
          }
          return next(args);
        })
      );
    }
    log("orgasm denial hooks installed on ActivityOrgasmPrepare and ActivityOrgasmStart");
  }
  var DENIAL_HOLD, ORGASM_HAPPENING, DENIAL_FIRST_REPEAT_MS, DENIAL_MAX_REPEAT_MS, DENIAL_EPISODE_GAP_MS, lastHoldAt, nextSayAt, repeatGap;
  var init_denial = __esm({
    "src/denial.ts"() {
      init_log();
      init_flavor();
      init_notify();
      init_effects();
      init_storage();
      init_arousal();
      DENIAL_HOLD = 99;
      ORGASM_HAPPENING = 2;
      DENIAL_FIRST_REPEAT_MS = 2 * 6e4;
      DENIAL_MAX_REPEAT_MS = 15 * 6e4;
      DENIAL_EPISODE_GAP_MS = 5 * 6e4;
      lastHoldAt = 0;
      nextSayAt = 0;
      repeatGap = DENIAL_FIRST_REPEAT_MS;
    }
  });

  // src/welcome.ts
  function maybeShowFirstRunNotice() {
    if (wasWelcomeShown()) return;
    if (!hasAnyPermissionGranted()) {
      tellPlayer("Erotic Chat Hypnosis Suite (ECHS) \u2014 nothing is switched on yet. To set up, click the round spiral button in the room, then the gear; or Preferences > Extensions > ECHS Hypnosis.");
      tellPlayer("Your reactions are visible to the room by default; Trance Defaults turns that off.");
    }
    markWelcomeShown();
  }
  function showStartupBanner() {
    if (bannerShown) return;
    bannerShown = true;
    tellPlayer(`Erotic Chat Hypnosis Suite (ECHS) \xB7 v${"1.24.1"}${RELEASE_SUFFIX} \xB7 /echs help`);
  }
  function startStartupBanner() {
    const startedAt = Date.now();
    const tick2 = () => {
      const known = typeof Player?.MemberNumber === "number" && Player.MemberNumber > 0;
      const ready = known && typeof ServerPlayerIsInChatRoom === "function" && ServerPlayerIsInChatRoom();
      if (ready) {
        clearInterval(poll);
        showStartupBanner();
        const freshInstall = !wasWelcomeShown();
        maybeShowFirstRunNotice();
        try {
          maybeShowUpdateNotice(freshInstall);
        } catch (err) {
          warn("update notice failed:", err);
        }
        return;
      }
      if (Date.now() - startedAt > BANNER_GIVE_UP_MS) clearInterval(poll);
    };
    const poll = setInterval(tick2, BANNER_POLL_MS);
    tick2();
  }
  function showLoadedToast() {
    if (typeof document === "undefined" || !document.body) return;
    const el3 = document.createElement("div");
    el3.textContent = `ECHS v${"1.24.1"}${RELEASE_SUFFIX} loaded`;
    Object.assign(el3.style, {
      position: "fixed",
      bottom: "4px",
      right: "4px",
      zIndex: "9999",
      padding: "2px 6px",
      background: "rgba(0,0,0,0.6)",
      color: "#fff",
      fontSize: "10px",
      fontFamily: "monospace",
      borderRadius: "3px",
      pointerEvents: "none",
      opacity: "1",
      transition: `opacity ${LOADED_TOAST_FADE_MS}ms ease`
    });
    document.body.appendChild(el3);
    setTimeout(() => {
      el3.style.opacity = "0";
      setTimeout(() => el3.remove(), LOADED_TOAST_FADE_MS + 100);
    }, LOADED_TOAST_HOLD_MS);
  }
  var BANNER_POLL_MS, BANNER_GIVE_UP_MS, bannerShown, LOADED_TOAST_HOLD_MS, LOADED_TOAST_FADE_MS;
  var init_welcome = __esm({
    "src/welcome.ts"() {
      init_notify();
      init_log();
      init_update();
      init_storage();
      BANNER_POLL_MS = 1e3;
      BANNER_GIVE_UP_MS = 10 * 6e4;
      bannerShown = false;
      LOADED_TOAST_HOLD_MS = 5e3;
      LOADED_TOAST_FADE_MS = 1500;
    }
  });

  // src/main.ts
  var main_exports = {};
  function safely(label, fn) {
    try {
      fn();
    } catch (err) {
      warn(`FAILED to set up ${label}:`, err);
    }
  }
  var import_bondage_club_mod_sdk, modApi;
  var init_main = __esm({
    "src/main.ts"() {
      import_bondage_club_mod_sdk = __toESM(require_bcmodsdk());
      init_log();
      init_messaging();
      init_popup_items();
      init_commands();
      init_effects();
      init_flavor();
      init_menu();
      init_illusion();
      init_outfit_watch();
      init_pose_watch();
      init_without_echs();
      init_storage();
      init_prompt();
      init_remote();
      init_session();
      init_away();
      init_suppression();
      init_conceal();
      init_follow();
      init_badge();
      init_popup();
      init_triggers();
      init_drugs();
      init_selftouch();
      init_denial();
      init_voice();
      init_trust();
      init_storage();
      init_notify();
      init_welcome();
      info(`script loaded (v${"1.24.1"})`);
      safely("loaded toast", showLoadedToast);
      safely("startup banner", startStartupBanner);
      modApi = import_bondage_club_mod_sdk.default.registerMod(
        {
          name: "ECHS",
          fullName: "Erotic Chat Hypnosis Suite",
          version: "1.24.1",
          repository: "https://github.com/Dwfreegethub/HypnosisAddon"
        },
        // Dev builds get reloaded into the same page repeatedly; allow replacing a prior
        // registration under the same name rather than throwing on the second load.
        { allowReplace: true }
      );
      safely("ChatRoomMessage hook", () => {
        modApi.hookFunction(
          "ChatRoomMessage",
          10,
          ((args, next) => {
            const data = args[0];
            if (handleIncomingHidden(data)) {
              return next(args);
            }
            if (data?.Type === "Action" && consumeSuppressFlag()) {
              log("suppressed Action message:", JSON.stringify(data));
              return void 0;
            }
            log("ChatRoomMessage", data);
            const inCharacter = typeof data?.Content === "string" ? stripOOC(unstutter(data.Content)) : null;
            const whisperedToMe = data?.Type === "Whisper" && typeof Player?.MemberNumber === "number" && data.Sender !== Player.MemberNumber;
            const commandLine = inCharacter ? asAddressed(inCharacter, whisperedToMe) : null;
            const heard = data?.Type !== "Chat" && data?.Type !== "Whisper" || hearsLine(data.Sender, !!commandLine && mentionsAnyName(commandLine, playerOwnNames()));
            if (!heard) markUnheard(data);
            else if (commandLine && veiledBy() !== null && data.Sender === veiledBy() && (whisperedToMe || mentionsAnyName(commandLine, playerOwnNames())))
              markVeiled(data);
            if ((data?.Type === "Chat" || data?.Type === "Whisper") && inCharacter && heard) {
              try {
                if (isTriggerSetupLine(data.Sender, commandLine)) {
                  handleSpokenLine(data.Sender, commandLine);
                  log("hid trigger setup line from the subject");
                  return void 0;
                }
              } catch (err) {
                warn("trigger-setup check failed:", err);
              }
            }
            const result = next(args);
            if (data?.Type === "Action" && data?.Content === "ServerEnter" && typeof data?.Sender === "number") {
              noteArrival(data.Sender);
            }
            if ((data?.Type === "Chat" || data?.Type === "Whisper") && inCharacter && typeof Player?.MemberNumber === "number" && data.Sender === Player.MemberNumber) {
              try {
                const told = noticeTrustLine(inCharacter, data.Type === "Whisper" ? data.Target : void 0);
                if (told) tellPlayer(told);
              } catch (err) {
                warn("trust line failed:", err);
              }
            }
            if ((data?.Type === "Chat" || data?.Type === "Whisper") && inCharacter && heard) {
              try {
                handleSpokenLine(data.Sender, commandLine);
              } catch (err) {
                warn("suggestion parsing failed:", err);
              }
              try {
                noteInductionLine(data.Sender, inCharacter);
              } catch (err) {
                warn("induction RP counting failed:", err);
              }
              try {
                const sender = ChatRoomCharacter?.find((c) => c?.MemberNumber === data.Sender);
                const directed = data.Type === "Whisper" || mentionsAnyName(inCharacter, playerOwnNames());
                noteConversation(data.Sender, displayNameOf(sender), directed);
              } catch (err) {
                warn("trust accrual failed:", err);
              }
            }
            return result;
          })
        );
      });
      setRoomVoice(() => getFeatures().roomSeesReactions);
      safely("effect allow-list", installEffectAllowList);
      safely("effect hooks", () => installEffectHooks(modApi));
      safely("room line guard", () => installRoomLineGuard(modApi));
      safely("speech-block hook", () => {
        modApi.hookFunction(
          "ChatRoomSendChatMessage",
          10,
          ((args, next) => {
            if (!isSpeechBlocked()) return next(args);
            if (isForcedSpeech()) return next(args);
            if (!getFeatures().blockOOC && stripOOC(args[0]) === null) return next(args);
            log("speech blocked:", args[0]);
            announce("speech-blocked-attempt");
            return false;
          })
        );
      });
      safely("wardrobe-block hook", () => {
        modApi.hookFunction(
          "ChatRoomOpenWardrobeScreen",
          10,
          ((args, next) => {
            if (Player?.CanChangeOwnClothes?.() === false && heldByUs("BlockWardrobe")) {
              announce("clothing-blocked-attempt");
              return void 0;
            }
            return next(args);
          })
        );
      });
      safely("screen-fade hook", () => {
        modApi.hookFunction(
          "ChatRoomRun",
          9,
          ((args, next) => {
            const result = next(args);
            const now = Date.now();
            const spiral = drawTranceVeil({ spiral: SPIRAL_ALPHAS[getSpiralStrength()] ?? 0, rgb: getPulseRgb(), now });
            drawCommandPulse(now, spiral);
            return result;
          })
        );
      });
      safely("session state machine", installSession);
      safely("away watch", installAwayWatch);
      safely("trigger status channel", installTriggers);
      safely("message suppression", installSuppression);
      safely("hearing filter", () => installHearingFilter((mode) => announceOthersFade(mode.kind)));
      safely(
        "words that slip past her",
        () => installVeilFilter((sender) => {
          const c = Array.isArray(ChatRoomCharacter) ? ChatRoomCharacter.find((x) => x?.MemberNumber === sender) : null;
          tellPlayer(`${c?.Nickname || c?.Name || "Someone"} murmurs something you can't quite catch.`);
        })
      );
      safely("trigger word concealment", installConcealment);
      safely("delayed compulsions", installCompulsions);
      safely("drinks and cigarettes", installDrugs);
      safely("self-touch hook", () => installSelfTouch(modApi));
      safely("orgasm denial hooks", () => installDenial(modApi));
      safely("follow-leash hook", () => installFollow(modApi));
      safely("ECHS icon over players", () => installBadge(modApi));
      safely("/echs command registration", installCommands);
      safely("preference menu registration", installMenu);
      safely("remote (Information Sheet) registration", () => installRemote(modApi));
      safely("ECHS popup", installPopup);
      safely("induction prompt box", () => installPrompt(modApi));
      safely("clothing illusion", () => installIllusion(modApi));
      safely("clothing compulsions", () => installOutfitWatch(modApi));
      safely("pose compulsions", () => installPoseWatch(modApi));
      safely("bondage picker send", () => {
        modApi.hookFunction("ServerSend", 0, ((args, next) => {
          const [type, data] = args;
          const pick3 = type === "ChatRoomChat" && (data?.Type === "Chat" || data?.Type === "Whisper") ? takePendingFor(data?.Content) : null;
          const out = next(args);
          if (pick3) sendHiddenMessage({ type: "see-item", id: pick3.id }, pick3.to);
          return out;
        }));
      });
      safely("without-ECHS report", () => {
        onReportWithoutChange(onSettingChanged);
        installWithoutEchs(modApi);
      });
      safely("held items stay on", () => installNoRemove(modApi));
    }
  });

  // src/index.ts
  init_log();
  var page2 = window;
  if (page2.__ECHS_LOADED__) {
    warn(
      `ECHS v${page2.__ECHS_LOADED__} is already running on this page, so this copy (v${"1.24.1"}) did nothing. Two loaders are installed (for example Tampermonkey and FUSAM); you only need one.`
    );
  } else {
    page2.__ECHS_LOADED__ = "1.24.1";
    void Promise.resolve().then(() => (init_main(), main_exports));
  }
})();
