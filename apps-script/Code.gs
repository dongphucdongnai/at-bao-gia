/**
 * Cổng dữ liệu cho app "AT Báo Giá" (nội bộ AT Uniform).
 * Dán toàn bộ file này vào Tiện ích mở rộng → Apps Script của file Google Sheets
 * "AT Uniform – Dữ liệu app báo giá (nội bộ)", rồi Triển khai → Ứng dụng web.
 *
 * App gọi:
 *   GET  ?action=data&key=MÃ        → bảng giá vải, chi phí mặc định, cài đặt
 *   GET  ?action=quotes&key=MÃ      → 300 báo giá mới nhất
 *   POST {action:"save", key, quote}  → lưu (hoặc cập nhật) 1 báo giá
 *   POST {action:"delete", key, id}   → xoá 1 báo giá
 */

function doGet(e) {
  return handle_((e && e.parameter) || {});
}

function doPost(e) {
  var body = {};
  try { body = JSON.parse(e.postData.contents || '{}'); } catch (err) { return out_({ ok: false, error: 'Dữ liệu gửi lên không đọc được' }); }
  return handle_(body);
}

function handle_(p) {
  var ss = SpreadsheetApp.openById('1mHzoEUhvV_CMgR6XwR-WPbzT_mSOMbXBKDwjQkNSQpg');
  var settings = readSettings_(ss);
  if (!p.key || String(p.key).trim() !== String(settings.MaTruyCap).trim()) {
    return out_({ ok: false, error: 'Sai mã truy cập' });
  }
  var action = p.action || 'data';
  if (action === 'data') {
    var safe = {};
    Object.keys(settings).forEach(function (k) { if (k !== 'MaTruyCap') safe[k] = settings[k]; });
    return out_({ ok: true, fabrics: readFabrics_(ss), costs: readCosts_(ss), settings: safe });
  }
  if (action === 'quotes') return out_({ ok: true, quotes: readQuotes_(ss) });
  if (action === 'save') return out_(saveQuote_(ss, p.quote));
  if (action === 'delete') return out_(deleteQuote_(ss, p.id));
  return out_({ ok: false, error: 'Lệnh không hợp lệ' });
}

function out_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function readSettings_(ss) {
  var v = ss.getSheetByName('CaiDat').getDataRange().getDisplayValues();
  var raw = ss.getSheetByName('CaiDat').getDataRange().getValues();
  var s = {};
  for (var i = 1; i < v.length; i++) {
    if (!v[i][0]) continue;
    s[v[i][0]] = typeof raw[i][1] === 'number' ? raw[i][1] : v[i][1];
  }
  return s;
}

function readFabrics_(ss) {
  var v = ss.getSheetByName('BangGiaVai').getDataRange().getValues();
  var rows = [];
  for (var i = 1; i < v.length; i++) {
    var r = v[i];
    if (!r[0] || r[2] === '') continue;
    rows.push({
      loai: String(r[0]).trim(),
      nhom: String(r[1]).trim(),
      gia: Number(r[2]) || 0,
      mkg: Number(r[3]) || 0,
      kho: String(r[4] || '').trim(),
      mau: String(r[5] || '').split(',').map(function (x) { return x.trim(); }).filter(String)
    });
  }
  return rows;
}

function readCosts_(ss) {
  var v = ss.getSheetByName('ChiPhiMacDinh').getDataRange().getValues();
  var rows = [];
  for (var i = 1; i < v.length; i++) {
    var r = v[i];
    if (!r[1]) continue;
    rows.push({ nhom: String(r[0]), ten: String(r[1]), cach: String(r[2] || 'Theo SP'), gia: Number(r[3]) || 0, sl: r[4] === '' ? '' : Number(r[4]), ghichu: String(r[5] || '') });
  }
  return rows;
}

function readQuotes_(ss) {
  var sh = ss.getSheetByName('BaoGia');
  var last = sh.getLastRow();
  if (last < 2) return [];
  var start = Math.max(2, last - 299);
  var v = sh.getRange(start, 1, last - start + 1, 16).getValues();
  var list = [];
  for (var i = v.length - 1; i >= 0; i--) {
    var json = v[i][15];
    if (!json) continue;
    try { list.push(JSON.parse(json)); } catch (err) {}
  }
  return list;
}

function saveQuote_(ss, q) {
  if (!q || !q.id) return { ok: false, error: 'Thiếu mã báo giá' };
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var sh = ss.getSheetByName('BaoGia');
    var row = [q.id, q.ngay, q.nguoiLap, q.khach, q.sdt, q.sanPham, q.loai, q.mau, q.sl,
      q.giaThanh, q.giaBan, q.giaBanVat, q.tongVat, q.loiNhuan, q.ghiChu, JSON.stringify(q)];
    var ids = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues() : [];
    for (var i = 0; i < ids.length; i++) {
      if (String(ids[i][0]) === String(q.id)) {
        sh.getRange(i + 2, 1, 1, row.length).setValues([row]);
        return { ok: true, updated: true };
      }
    }
    sh.appendRow(row);
    return { ok: true };
  } finally {
    lock.releaseLock();
  }
}

function deleteQuote_(ss, id) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var sh = ss.getSheetByName('BaoGia');
    if (sh.getLastRow() < 2) return { ok: false, error: 'Không tìm thấy' };
    var ids = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues();
    for (var i = 0; i < ids.length; i++) {
      if (String(ids[i][0]) === String(id)) { sh.deleteRow(i + 2); return { ok: true }; }
    }
    return { ok: false, error: 'Không tìm thấy' };
  } finally {
    lock.releaseLock();
  }
}
