/**
 * Duolingo 关卡直接通关(Loon 插件版,署名 your98k)
 * Loon 适配:$argument 为对象时经 __loonArgStr 转 JSON 字符串,其余逻辑与上游一致。
 * 上游:TAKAGIVEGETA/MyScripts · lingoDuo/lingoDuo-clear.js
 *
 * 清空挑战池即视为完成,但两类练习必须跳过:
 *   SIDE_QUEST_RAMP_UP_PRACTICE / MATCH_PRACTICE —— 清空后 App 会卡在加载。
 */
(function () {
  function __loonArgStr(v) {
    try {
      if (typeof v === 'object' && v !== null) return JSON.stringify(v);
      return (typeof v === 'undefined' || v === null) ? '' : String(v);
    } catch (e) { return ''; }
  }
  var cfg = { on: false };
  try {
    var raw = (typeof $argument === 'undefined' || $argument === null) ? '' : __loonArgStr($argument);
    if (raw) {
      var a = JSON.parse(raw) || {};
      cfg.on = (a.instant_clear === true || a.instant_clear === 'true' || a.instant_clear === 1);
    }
  } catch (e) { /* 走默认 */ }
  if (!cfg.on) { $done({}); return; }

  var DBG = false;
  try {
    var rawD = (typeof $argument === 'undefined' || $argument === null) ? '' : __loonArgStr($argument);
    if (rawD) { var ad = JSON.parse(rawD) || {}; DBG = (ad.debug === true || ad.debug === 'true' || ad.debug === 1); }
  } catch (e) {}
  function log(m) { try { if (DBG) console.log('[duolingo] ' + m); } catch (e) {} }

  var body = ($response && typeof $response.body === 'string') ? $response.body : '';
  if (!body) { $done({}); return; }
  var root;
  try { root = JSON.parse(body); } catch (e) { $done({}); return; }
  if (!root || typeof root !== 'object') { $done({}); return; }

  var SKIP = ['SIDE_QUEST_RAMP_UP_PRACTICE', 'MATCH_PRACTICE'];
  var type = root.type;
  var changed = false;

  if (type && SKIP.indexOf(type) < 0) {
    var pools = ['challenges', 'adaptiveChallenges',
                 'adaptiveInterleavedChallenges', 'mistakesReplacementChallenges'];
    for (var i = 0; i < pools.length; i++) {
      var p = pools[i];
      if (Object.prototype.toString.call(root[p]) === '[object Array]' && root[p].length) {
        root[p] = [];
        changed = true;
      }
    }
  }
  if (Object.prototype.toString.call(root.elements) === '[object Array]' && root.elements.length) {
    root.elements = [];
    changed = true;
  }
  if (!changed) { $done({}); return; }

  var out = JSON.stringify(root);
  if (out === body) { log('no-change'); $done({}); return; }
  log('ok clear type=' + type + ' ' + body.length + '->' + out.length);
  var DROP = {
    'content-length': 1, 'content-encoding': 1, 'transfer-encoding': 1,
    'connection': 1, 'keep-alive': 1, etag: 1, digest: 1, 'content-md5': 1
  };
  var src = ($response && $response.headers) || {};
  var hdr = {};
  for (var h in src) {
    if (!Object.prototype.hasOwnProperty.call(src, h)) continue;
    if (DROP[String(h).toLowerCase()]) continue;
    hdr[h] = src[h];
  }
  $done({ body: out, headers: hdr });
})();
