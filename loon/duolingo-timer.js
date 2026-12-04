/**
 * Duolingo 限时挑战时长改写(Loon 插件版,署名 your98k)
 * Loon 适配:$argument 为对象时经 __loonArgStr 转 JSON 字符串,其余逻辑与上游一致。
 * 上游:TAKAGIVEGETA/MyScripts · lingoDuo/lingoDuo-time-modifier.js
 */
(function () {
  function __loonArgStr(v) {
    try {
      if (typeof v === 'object' && v !== null) return JSON.stringify(v);
      return (typeof v === 'undefined' || v === null) ? '' : String(v);
    } catch (e) { return ''; }
  }
  var cfg = { on: false, mins: 60, bad: false };
  try {
    var raw = (typeof $argument === 'undefined' || $argument === null) ? '' : __loonArgStr($argument);
    if (raw) {
      var a = JSON.parse(raw) || {};
      cfg.on = (a.timer_switch === true || a.timer_switch === 'true' || a.timer_switch === 1);
      if (Object.prototype.hasOwnProperty.call(a, 'timer_mins')) {
        var n = parseInt(a.timer_mins, 10);
        if (!isNaN(n) && n > 0) cfg.mins = n;
        else cfg.bad = true;  // 显式填了非法值:放行,不拿默认值悄悄替用户改时长
      }
    }
  } catch (e) { /* 参数整串坏了走默认 */ }
  if (!cfg.on || cfg.bad) { $done({}); return; }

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
