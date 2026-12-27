/**
 * Backend lưu dữ liệu vào Google Sheet trên Drive.
 * 1) Đổi MA_BI_MAT  2) Chạy hàm caiDat() một lần  3) Triển khai dạng Ứng dụng web
 */
// Gõ mật khẩu vào giữa hai dấu nháy, ví dụ: 'abc12345xyz'
const MA_BI_MAT = 'vico2026';
// Dùng Sheet có sẵn (ví dụ file mẫu): dán ID vào đây. Để trống thì tự tạo mới.
const ID_SHEET_CO_SAN = '';
const COT = ['id','date','product','customer','steel','content','qty','hours','unit','mass','stage','action','cast','pass','remake','note','updatedAt','deleted'];
const TIEU_DE = ['ID','Ngày','Sản phẩm','Khách hàng','Mác thép','Nội dung không phù hợp','Số lượng','Giờ xử lý','Đơn trọng','Khối lượng','Công đoạn kiểm tra','Phương án xử lý','SL đúc','SL đạt','SL mẫu làm bù','Ghi chú','Cập nhật','Đã xóa'];
const COT_SO = ['qty','hours','unit','mass','cast','pass','remake','updatedAt'];

function caiDat() {
  const prop = PropertiesService.getScriptProperties();
  if (ID_SHEET_CO_SAN) {
    prop.setProperty('SHEET_ID', ID_SHEET_CO_SAN);
  } else if (!prop.getProperty('SHEET_ID')) {
    const ss = SpreadsheetApp.create('VICO - Dữ liệu sản phẩm lỗi');
    prop.setProperty('SHEET_ID', ss.getId());
  }
  Logger.log(SpreadsheetApp.openById(prop.getProperty('SHEET_ID')).getUrl());
}

/** Mở link /exec trên trình duyệt để kiểm tra bản đang triển khai */
function doGet() {
  return ContentService.createTextOutput(
    'Phiên bản 2. Mật khẩu: ' + (MA_BI_MAT ? 'đã đặt' : 'CHƯA đặt') +
    '. File Sheet: ' + (PropertiesService.getScriptProperties().getProperty('SHEET_ID') ? 'đã có' : 'CHƯA có, hãy chạy caiDat'));
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    const req = JSON.parse(e.postData.contents);
    if (!MA_BI_MAT) throw new Error('Chưa đặt MA_BI_MAT trong Apps Script');
    if (req.key !== MA_BI_MAT) throw new Error('Sai mật khẩu dữ liệu');
    lock.waitLock(30000);
    const id = PropertiesService.getScriptProperties().getProperty('SHEET_ID');
    if (!id) throw new Error('Chưa chạy hàm caiDat()');
    const ss = SpreadsheetApp.openById(id);
    const sheet = ss.getSheetByName('BaoCao') || ss.insertSheet('BaoCao');

    const map = new Map(docDuLieu(sheet).map(r => [r.id, r]));
    let thayDoi = false;
    (req.rows || []).forEach(r => {
      const cu = map.get(r.id);
      if (r.id && (!cu || Number(r.updatedAt) > cu.updatedAt)) { map.set(r.id, r); thayDoi = true; }
    });
    const rows = [...map.values()];
    if (thayDoi) {
      ghi(sheet, TIEU_DE, rows.map(r => COT.map(k => k === 'deleted' ? (r[k] ? 'x' : '') : (r[k] ?? ''))), COT);
      ghiPhieu(ss, rows);
    }
    return traVe({ok: true, rows: docDuLieu(sheet)});
  } catch (err) {
    return traVe({ok: false, error: err.message});
  } finally {
    lock.releaseLock();
  }
}

function docDuLieu(sheet) {
  if (sheet.getLastRow() < 2) return [];
  return sheet.getRange(2, 1, sheet.getLastRow() - 1, COT.length).getValues().map(v => {
    const r = {};
    COT.forEach((k, i) => r[k] = COT_SO.includes(k) ? Number(v[i]) || 0 : String(v[i]));
    r.deleted = r.deleted === 'x';
    return r;
  });
}

function ghi(sheet, tieuDe, values, keys) {
  sheet.clearContents();
  sheet.getRange(1, 1, 1, tieuDe.length).setValues([tieuDe]).setFontWeight('bold');
  sheet.setFrozenRows(1);
  if (!values.length) return;
  // Sheet mới chỉ có 1000 dòng, thêm dòng khi dữ liệu nhiều hơn
  const thieu = values.length + 1 - sheet.getMaxRows();
  if (thieu > 0) sheet.insertRowsAfter(sheet.getMaxRows(), thieu);
  const range = sheet.getRange(2, 1, values.length, tieuDe.length);
  // Cột chữ để định dạng văn bản: giữ nguyên ngày và không chạy công thức
  range.setNumberFormats(values.map(() => keys.map(k => COT_SO.includes(k) ? 'General' : '@')));
  range.setValues(values);
}

/** Tab PhieuBuMau tự cập nhật từ các dòng "Hủy đúc lại" */
function ghiPhieu(ss, rows) {
  const sheet = ss.getSheetByName('PhieuBuMau') || ss.insertSheet('PhieuBuMau');
  const keys = ['date','product','customer','cast','pass','remake','content','note'];
  const values = rows.filter(r => !r.deleted && /^h(ủy|uỷ)/i.test(String(r.action).trim()) && Number(r.remake) > 0)
    .sort((a, b) => String(a.date).localeCompare(String(b.date)))
    .map(r => keys.map(k => COT_SO.includes(k) && !r[k] ? '' : r[k] ?? ''));
  ghi(sheet, ['Ngày','Tên sản phẩm','Khách hàng','SL đúc','SL đạt','SL mẫu làm bù','Nguyên nhân','Ghi chú'], values, keys);
}

function traVe(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
