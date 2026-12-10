/**
 * Backend lưu dữ liệu cho BKK Trip bằng Google Drive.
 * Dữ liệu: 1 file data.json trong thư mục "BKK Trip Jan 2027 - data" (Drive tự giữ lịch sử phiên bản).
 * Ảnh hoá đơn/ảnh kỉ niệm: lưu thành file ảnh trong cùng thư mục, bật chia sẻ "ai có link được xem".
 * Cách triển khai: xem README.md.
 */
var FOLDER_NAME = 'BKK Trip Jan 2027 - data';
var DATA_FILE = 'data.json';
var MAX_IMG_BYTES = 6 * 1024 * 1024;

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
function out_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
function okName_(s) { return typeof s === 'string' && /^[A-Za-z0-9_-]{1,80}$/.test(s); }

function doGet(e) {
  var q = (e && e.parameter) || {};
  if (q.action === 'list') {
    var v = ver_();
    if (q.v && q.v === v) return out_({ ok: true, same: true, ver: v });
    return out_({ ok: true, ver: v, data: load_() });
  }
  if (q.action === 'img' && /^[A-Za-z0-9_-]{8,128}$/.test(q.id || '')) {
    try {
      var f = DriveApp.getFileById(q.id);
      var par = f.getParents();
      var okp = false;
      while (par.hasNext()) { if (par.next().getId() === folder_().getId()) okp = true; }
      if (!okp) return out_({ ok: false, err: 'forbidden' });
      var bl = f.getBlob();
      return out_({ ok: true, mime: bl.getContentType(), b64: Utilities.base64Encode(bl.getBytes()) });
    } catch (e) { return out_({ ok: false, err: 'nofile' }); }
  }
  return out_({ ok: true, name: 'bkk-trip-backend' });
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    var b = JSON.parse(e.postData.contents);
    if (b.a === 'set') {
      if (!okName_(b.c) || !okName_(b.i) || typeof b.d !== 'object' || b.d === null) return out_({ ok: false, err: 'bad' });
      var d = load_();
      d[b.c] = d[b.c] || {};
      d[b.c][b.i] = b.d;
      save_(d);
      return out_({ ok: true, ver: bump_() });
    }
    if (b.a === 'del') {
      if (!okName_(b.c) || !okName_(b.i)) return out_({ ok: false, err: 'bad' });
      var d2 = load_();
      if (d2[b.c]) delete d2[b.c][b.i];
      save_(d2);
      return out_({ ok: true, ver: bump_() });
    }
    if (b.a === 'up') {
      var bytes = Utilities.base64Decode(String(b.b64 || ''));
      if (!bytes.length || bytes.length > MAX_IMG_BYTES) return out_({ ok: false, err: 'size' });
      var mime = /^image\/(jpeg|png|webp)$/.test(b.mime) ? b.mime : 'image/jpeg';
      var f = folder_().createFile(Utilities.newBlob(bytes, mime, 'img-' + Date.now() + '.jpg'));
      f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      return out_({ ok: true, id: f.getId() });
    }
    return out_({ ok: false, err: 'unknown' });
  } catch (err) {
    return out_({ ok: false, err: String(err) });
  } finally {
    try { lock.releaseLock(); } catch (x) {}
  }
}
