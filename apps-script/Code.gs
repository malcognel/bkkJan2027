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

// Đọc hoá đơn bằng Gemini. Khoá API nằm trong Script Properties (GEMINI_KEY), không đưa lên GitHub.
var CAT_IDS = ['an', 'cf', 'dc', 'bay', 'ls', 've', 'vc', 'ms', 'sim', 'visa', 'khac'];
var OCR_DAILY_MAX = 150;
function ocr_(id) {
  var p = PropertiesService.getScriptProperties();
  var key = p.getProperty('GEMINI_KEY');
  if (!key) return { ok: false, err: 'nokey' };
  var f = DriveApp.getFileById(id);
  var par = f.getParents(), okp = false;
  var fid = folder_().getId(), mid = mediaFolder_().getId();
  while (par.hasNext()) { var pid = par.next().getId(); if (pid === fid || pid === mid) okp = true; }
  if (!okp) return { ok: false, err: 'forbidden' };
  var day = Utilities.formatDate(new Date(), 'GMT', 'yyyyMMdd');
  var used = Number(p.getProperty('OCR_' + day) || 0);
  if (used >= OCR_DAILY_MAX) return { ok: false, err: 'limit' };
  p.setProperty('OCR_' + day, String(used + 1));
  var bl = f.getBlob();
  var model = p.getProperty('GEMINI_MODEL') || 'gemini-flash-lite-latest';
  var prompt = 'Đây là ảnh hoá đơn hoặc biên lai (có thể tiếng Thái, Anh hoặc Việt). Trích các trường sau, chỉ dựa vào chữ nhìn thấy trong ảnh: ' +
    'desc = tên cửa hàng hoặc nội dung ngắn gọn bằng tiếng Việt (tối đa 60 ký tự); ' +
    'amt = SỐ TIỀN CUỐI CÙNG khách thực sự phải trả, là dòng tổng thanh toán sau cùng của hoá đơn (Grand Total, Net Total, Total Payable, Amount Due, Total, ยอดสุทธิ, รวมทั้งสิ้น, Tổng thanh toán, Thành tiền, Cần thanh toán). Số này đã gồm thuế VAT và phí dịch vụ (service charge), và đã trừ giảm giá, voucher, khuyến mãi. KHÔNG lấy tạm tính (subtotal), giá chưa thuế, số tiền khách đưa (cash, tendered), tiền thối (change), điểm tích luỹ hay số thẻ. Nếu tiền boa đã in trên hoá đơn và được cộng vào tổng thì lấy tổng đó. Viết dạng số, không dấu phân cách hàng nghìn, dùng dấu chấm cho phần thập phân. Nếu thấy nhiều dòng tổng, lấy dòng tổng thanh toán nằm cuối cùng; ' +
    'cur = tiền tệ của số tiền đó, chỉ có VND hoặc THB (THB nếu thấy ฿, Baht, THB hoặc hoá đơn của Thái; VND nếu thấy đ, ₫, VND hoặc hoá đơn Việt). Nếu là tiền tệ khác thì amt = 0; ' +
    'date = ngày trên hoá đơn dạng YYYY-MM-DD (nếu là năm Phật lịch 25xx thì trừ 543 ra năm dương lịch), để chuỗi rỗng nếu không thấy; ' +
    'cat = một trong: an (ăn uống), cf (cafe, đồ uống), dc (di chuyển), bay (vé máy bay), ls (lưu trú), ve (vé tham quan), vc (biển, vui chơi), ms (mua sắm), sim (sim, internet), visa (visa, bảo hiểm), khac (khác). ' +
    'Nếu không đọc rõ dòng tổng thanh toán thì amt = 0, tuyệt đối không đoán và không tự cộng các món. Không bịa.';
  var body = {
    contents: [{ parts: [{ text: prompt }, { inline_data: { mime_type: bl.getContentType(), data: Utilities.base64Encode(bl.getBytes()) } }] }],
    generationConfig: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: 'OBJECT',
        properties: {
          desc: { type: 'STRING' }, amt: { type: 'NUMBER' }, cur: { type: 'STRING', enum: ['VND', 'THB'] },
          date: { type: 'STRING' }, cat: { type: 'STRING', enum: CAT_IDS }
        },
        required: ['desc', 'amt', 'cur', 'date', 'cat']
      }
    }
  };
  var resp, tries = 0;
  do {
    resp = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent', {
      method: 'post', contentType: 'application/json', headers: { 'x-goog-api-key': key },
      payload: JSON.stringify(body), muteHttpExceptions: true
    });
    var rc = resp.getResponseCode();
    if (rc !== 503 && rc !== 429 && rc !== 500) break;
    Utilities.sleep(1500);
  } while (++tries < 2);
  if (resp.getResponseCode() !== 200) return { ok: false, err: 'gemini ' + resp.getResponseCode() };
  var j = JSON.parse(resp.getContentText());
  var t = j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts && j.candidates[0].content.parts[0] && j.candidates[0].content.parts[0].text;
  if (!t) return { ok: false, err: 'empty' };
  var r = JSON.parse(t);
  var amt = Number(r.amt);
  return {
    ok: true,
    desc: String(r.desc || '').slice(0, 80),
    amt: isFinite(amt) && amt > 0 ? amt : 0,
    cur: r.cur === 'THB' ? 'THB' : 'VND',
    date: /^\d{4}-\d{2}-\d{2}$/.test(r.date || '') ? r.date : '',
    cat: CAT_IDS.indexOf(r.cat) >= 0 ? r.cat : 'khac'
  };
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
  if (q.action === 'ocr' && /^[A-Za-z0-9_-]{8,128}$/.test(q.id || '')) {
    try { return out_(ocr_(q.id), cb); } catch (e4) { return out_({ ok: false, err: 'ocr' }, cb); }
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
