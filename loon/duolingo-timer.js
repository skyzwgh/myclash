/**
 * Duolingo 限时挑战时长改写(Loon 插件版,署名 your98k)
 * 上游:TAKAGIVEGETA/MyScripts · lingoDuo/lingoDuo-time-modifier.js
 * 原为 Stash 原生版,转为 Loon 插件时改动:$argument 在 Loon 插件里是对象
 * (插件参数直传),在 Stash 里是字符串;这里两种都认,对象直接用,字符串再 JSON.parse。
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

  var cfg = { on: false, mins: 60, bad: false };
  cfg.on = (_args.timer_switch === true || _args.timer_switch === 'true' || _args.timer_switch === 1);
  if (Object.prototype.hasOwnProperty.call(_args, 'timer_mins')) {
    var n = parseInt(_args.timer_mins, 10);
    if (!isNaN(n) && n > 0) cfg.mins = n;
    else cfg.bad = true;  // 显式填了非法值:放行,不拿默认值悄悄替用户改时长
  }
  if (!cfg.on || cfg.bad) { $done({}); return; }

  var DBG = (_args.debug === true || _args.debug === 'true' || _args.debug === 1);
  function log(m) { try { if (DBG) console.log('[duolingo] ' + m); } catch (e) {} }

  var body = ($response && typeof $response.body === 'string') ? $response.body : '';
  if (!body) { $done({}); return; }
  var root;
  try { root = JSON.parse(body); } catch (e) { $done({}); return; }
  if (!root || typeof root !== 'object') { $done({}); return; }

  var seconds = cfg.mins * 60;
  if (!(seconds > 0)) { $done({}); return; }

  var list = root.liveOpsChallenges;
  if (Object.prototype.toString.call(list) !== '[object Array]' || !list.length) { $done({}); return; }

  var touched = false;
  for (var i = 0; i < list.length; i++) {
    var c = list[i];
    if (!c || typeof c !== 'object') continue;
    if (c.initialTime) { c.initialTime = seconds; touched = true; }
    if (Object.prototype.toString.call(c.initialLevelTimes) === '[object Array]') {
      c.initialLevelTimes = c.initialLevelTimes.map(function () { return seconds; });
      touched = true;
    }
    if (Object.prototype.toString.call(c.initialSessionTimes) === '[object Array]') {
      c.initialSessionTimes = c.initialSessionTimes.map(function () { return seconds; });
      touched = true;
    }
  }
  if (!touched) { $done({}); return; }

  var out = JSON.stringify(root);
  if (out === body) { log('no-change'); $done({}); return; }
  log('ok timer ' + cfg.mins + 'min ' + body.length + '->' + out.length);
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
