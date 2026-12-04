/**
 * Duolingo 关卡直接通关(Loon 插件版,署名 your98k)
 * 上游:TAKAGIVEGETA/MyScripts · lingoDuo/lingoDuo-clear.js
 * 原为 Stash 原生版,转为 Loon 插件时改动:$argument 在 Loon 插件里是对象
 * (插件参数直传),在 Stash 里是字符串;这里两种都认,对象直接用,字符串再 JSON.parse。
 *
 * 清空挑战池即视为完成,但两类练习必须跳过:
 *   SIDE_QUEST_RAMP_UP_PRACTICE / MATCH_PRACTICE —— 清空后 App 会卡在加载。
 */
(function () {
  function parseArgs() {
    try {
      if (typeof $argument === 'object' && $argument !== null) return $argument;
      var raw = (typeof $argument === 'undefined' || $argument === null) ? '' : String($argument);
      if (raw) return JSON.parse(raw) || {};
    } catch (e) {}
    return {};
  }
  var _args = parseArgs();

  var cfg = { on: false };
  cfg.on = (_args.instant_clear === true || _args.instant_clear === 'true' || _args.instant_clear === 1);
  if (!cfg.on) { $done({}); return; }

  var DBG = (_args.debug === true || _args.debug === 'true' || _args.debug === 1);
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
