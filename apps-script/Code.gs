/**
 * Backend lưu dữ liệu cho BKK Trip bằng Google Drive.
 * Dữ liệu: 1 file data.json trong thư mục "BKK Trip Jan 2027 - data" (Drive tự giữ lịch sử phiên bản).
 * Ảnh hoá đơn/ảnh kỉ niệm: lưu thành file ảnh trong cùng thư mục, bật chia sẻ "ai có link được xem".
 * Cách triển khai: xem README.md.
 */
var FOLDER_NAME = 'BKK Trip Jan 2027 - data';
var DATA_FILE = 'data.json';
var MAX_IMG_BYTES = 6 * 1024 * 1024;
// Mã truy cập (SHA-256 của 'bkk27|' + mật khẩu). Để trống = không khoá. Chỉ điền trong Apps Script, không đưa lên GitHub.
var KEY_HASH = '';

function folder_() {
  var p = PropertiesService.getScriptProperties();
  var id = p.getProperty('FOLDER');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) {} }
  var f = DriveApp.createFolder(FOLDER_NAME);
  p.setProperty('FOLDER', f.getId());
  return f;
}
function file_() {
  var p = PropertiesService.getScriptProperties();
  var id = p.getProperty('DATAFILE');
  if (id) { try { return DriveApp.getFileById(id); } catch (e) {} }
  var f = folder_().createFile(DATA_FILE, '{}', MimeType.PLAIN_TEXT);
  p.setProperty('DATAFILE', f.getId());
  return f;
}
function load_() {
  var t = file_().getBlob().getDataAsString();
  return t ? JSON.parse(t) : {};
}
function save_(d) { file_().setContent(JSON.stringify(d)); }
function ver_() { return PropertiesService.getScriptProperties().getProperty('VER') || '0'; }
function bump_() {
  var v = String(Number(ver_()) + 1);
  PropertiesService.getScriptProperties().setProperty('VER', v);
  return v;
}
function out_(o, cb) {
  var t = JSON.stringify(o);
  if (cb && /^[A-Za-z0-9_]{1,40}$/.test(cb)) {
    return ContentService.createTextOutput(cb + '(' + t + ');').setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService.createTextOutput(t).setMimeType(ContentService.MimeType.JSON);
}
function okName_(s) { return typeof s === 'string' && /^[A-Za-z0-9_-]{1,80}$/.test(s); }

function write_(b) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    if (b.a === 'set') {
      if (!okName_(b.c) || !okName_(b.i) || typeof b.d !== 'object' || b.d === null) return { ok: false, err: 'bad' };
      var d = load_();
      d[b.c] = d[b.c] || {};
      d[b.c][b.i] = b.d;
      save_(d);
      return { ok: true, ver: bump_() };
    }
    if (b.a === 'del') {
      if (!okName_(b.c) || !okName_(b.i)) return { ok: false, err: 'bad' };
      var d2 = load_();
      if (d2[b.c]) delete d2[b.c][b.i];
      save_(d2);
      return { ok: true, ver: bump_() };
    }
    if (b.a === 'up') {
      var bytes = Utilities.base64Decode(String(b.b64 || ''));
      if (!bytes.length || bytes.length > MAX_IMG_BYTES) return { ok: false, err: 'size' };
      var mime = /^image\/(jpeg|png|webp)$/.test(b.mime) ? b.mime : 'image/jpeg';
      var f = folder_().createFile(Utilities.newBlob(bytes, mime, /^[A-Za-z0-9_.-]{1,80}$/.test(b.name || '') ? b.name : 'img-' + Date.now() + '.jpg'));
      f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      return { ok: true, id: f.getId() };
    }
    return { ok: false, err: 'unknown' };
  } catch (err) {
    return { ok: false, err: String(err) };
  } finally {
    try { lock.releaseLock(); } catch (x) {}
  }
}

// Đọc và ghi nhỏ qua GET (JSONP, trang web ở tên miền khác gọi được).
function doGet(e) {
  var q = (e && e.parameter) || {};
  var cb = q.callback;
  try {
    return doGet_(q, cb);
  } catch (err) {
    return out_({ ok: false, err: String(err && err.stack || err) }, cb);
  }
}

function doGet_(q, cb) {
  if (KEY_HASH && q.action && q.k !== KEY_HASH) return out_({ ok: false, err: 'auth' }, cb);
  if (q.action === 'list') {
    var v = ver_();
    if (q.v && q.v === v) return out_({ ok: true, same: true, ver: v }, cb);
    return out_({ ok: true, ver: v, data: load_() }, cb);
  }
  if (q.action === 'img' && /^[A-Za-z0-9_-]{8,128}$/.test(q.id || '')) {
    try {
      var f = DriveApp.getFileById(q.id);
      var par = f.getParents();
      var okp = false;
      while (par.hasNext()) { if (par.next().getId() === folder_().getId()) okp = true; }
      if (!okp) return out_({ ok: false, err: 'forbidden' }, cb);
      var bl = f.getBlob();
      return out_({ ok: true, mime: bl.getContentType(), b64: Utilities.base64Encode(bl.getBytes()) }, cb);
    } catch (e2) { return out_({ ok: false, err: 'nofile' }, cb); }
  }
  if (q.action === 'chunk' && okName_(q.nm) && /^[0-9]{1,4}$/.test(q.i || '') && String(q.p || '').length <= 8000) {
    CacheService.getScriptCache().put('c_' + q.nm + '_' + q.i, q.p, 900);
    return out_({ ok: true }, cb);
  }
  if (q.action === 'fin' && okName_(q.nm) && /^[0-9]{1,4}$/.test(q.n || '')) {
    var cache = CacheService.getScriptCache(), parts = [];
    for (var k = 0; k < Number(q.n); k++) {
      var s = cache.get('c_' + q.nm + '_' + k);
      if (s === null) return out_({ ok: false, err: 'missing ' + k }, cb);
      parts.push(s);
    }
    var b64 = parts.join('').replace(/-/g, '+').replace(/_/g, '/');
    return out_(write_({ a: 'up', mime: q.mime, b64: b64, name: q.nm + '.jpg' }), cb);
  }
  if (q.action === 'set' || q.action === 'del') {
    var body = { a: q.action, c: q.col, i: q.id };
    if (q.action === 'set') { try { body.d = JSON.parse(q.d || ''); } catch (e3) { return out_({ ok: false, err: 'json' }, cb); } }
    return out_(write_(body), cb);
  }
  return out_({ ok: true, name: 'bkk-trip-backend' }, cb);
}

// Tải ảnh lên: trang gửi form vào iframe ẩn, kết quả trả về bằng postMessage.
function doPost(e) {
  var p = (e && e.parameter) || {};
  var res;
  if (KEY_HASH && p.k !== KEY_HASH) res = { ok: false, err: 'auth' };
  else if (p.a === 'up') res = write_({ a: 'up', mime: p.mime, b64: p.b64, name: p.name });
  else {
    try { res = write_(JSON.parse(e.postData.contents)); } catch (x) { res = { ok: false, err: 'bad' }; }
  }
  var tok = String(p.tok || '').replace(/[^A-Za-z0-9_]/g, '');
  var html = '<script>window.top.postMessage(' + JSON.stringify({ bkk: tok, r: res }) + ',"*");<\/script>';
  return HtmlService.createHtmlOutput(html);
}
