/**
 * Backend lưu dữ liệu vào Google Sheet trên Drive.
 * 1) Đổi MA_BI_MAT  2) Chạy hàm caiDat() một lần  3) Triển khai dạng Ứng dụng web
 */
const MA_BI_MAT = 'doi-mat-khau-nay';
const COT = ['id','date','product','customer','cast','pass','defect','action','remake','cause','note','updatedAt','deleted'];
const TIEU_DE = ['ID','Ngày','Tên sản phẩm','Khách hàng','SL đúc','SL đạt','SL lỗi','Xử lý','SL mẫu làm bù','Nguyên nhân','Ghi chú','Cập nhật','Đã xóa'];
const COT_SO = ['cast','pass','defect','remake','updatedAt'];

function caiDat() {
  const prop = PropertiesService.getScriptProperties();
  if (!prop.getProperty('SHEET_ID')) {
    const ss = SpreadsheetApp.create('VICO - Dữ liệu sản phẩm lỗi');
    prop.setProperty('SHEET_ID', ss.getId());
  }
  Logger.log(SpreadsheetApp.openById(prop.getProperty('SHEET_ID')).getUrl());
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    const req = JSON.parse(e.postData.contents);
    if (MA_BI_MAT === 'doi-mat-khau-nay') throw new Error('Chưa đổi MA_BI_MAT trong Apps Script');
    if (req.key !== MA_BI_MAT) throw new Error('Sai mật khẩu dữ liệu');
    lock.waitLock(30000);
    const id = PropertiesService.getScriptProperties().getProperty('SHEET_ID');
    if (!id) throw new Error('Chưa chạy hàm caiDat()');
    const ss = SpreadsheetApp.openById(id);
    const sheet = ss.getSheetByName('DuLieu') || ss.insertSheet('DuLieu');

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
  const range = sheet.getRange(2, 1, values.length, tieuDe.length);
  // Cột chữ để định dạng văn bản: giữ nguyên ngày và không chạy công thức
  range.setNumberFormats(values.map(() => keys.map(k => COT_SO.includes(k) ? '0' : '@')));
  range.setValues(values);
}

/** Tab PhieuBuMau tự cập nhật từ các dòng "Hủy đúc lại" */
function ghiPhieu(ss, rows) {
  const sheet = ss.getSheetByName('PhieuBuMau') || ss.insertSheet('PhieuBuMau');
  const keys = ['date','product','customer','cast','pass','remake','cause','note'];
  const values = rows.filter(r => !r.deleted && r.action === 'Hủy đúc lại' && Number(r.remake) > 0)
    .sort((a, b) => String(a.date).localeCompare(String(b.date)))
    .map(r => keys.map(k => r[k] ?? ''));
  ghi(sheet, ['Ngày','Tên sản phẩm','Khách hàng','SL đúc','SL đạt','SL mẫu làm bù','Nguyên nhân','Ghi chú'], values, keys);
}

function traVe(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
