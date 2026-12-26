# VICO - Báo cáo sản phẩm lỗi

## A. Tạo nơi lưu trên Google Drive (làm 1 lần)
1. Vào https://script.google.com → **Dự án mới**.
2. Xóa nội dung cũ, dán toàn bộ `Code.gs`. Đổi `doi-mat-khau-nay` thành mật khẩu riêng (đặt dài, khó đoán).
3. Chọn hàm `caiDat` → **Chạy** → cấp quyền. File Google Sheet "VICO - Dữ liệu sản phẩm lỗi" sẽ xuất hiện trong Drive.
4. **Triển khai → Tùy chọn triển khai mới → Ứng dụng web**: Thực thi với tư cách *Tôi*, Ai có quyền truy cập *Bất kỳ ai*.
5. Sao chép **Mã triển khai (Deployment ID)**.

## B. Đưa lên GitHub
1. Đăng nhập https://github.com → **New repository**, ví dụ `vico-bao-cao-loi`, chọn **Public**.
2. **Add file → Upload files** → kéo `index.html`, `README.md`, `Code.gs` vào → **Commit changes**.
   Trước khi tải `Code.gs` lên, giữ nguyên dòng `doi-mat-khau-nay`. **Không đưa mật khẩu thật lên GitHub.**
3. **Settings → Pages** → Source: *Deploy from a branch* → `main` / `(root)` → **Save**.
4. Sau 1-2 phút, mở `https://<tên-tài-khoản>.github.io/vico-bao-cao-loi/`.

## C. Kết nối
Mở web → tab **Cài đặt** → dán Deployment ID và mật khẩu → **Lưu và đồng bộ**.
Muốn mọi máy khỏi phải dán ID: sửa dòng `const DEPLOYMENT_ID = '';` trong `index.html`.

## Lưu ý
- Nhập và sửa dữ liệu trên web. Sửa trực tiếp trong Sheet có thể bị ghi đè.
- Mất mạng vẫn nhập được; có mạng lại sẽ tự đẩy lên Drive.
- Khi sửa `Code.gs`: **Triển khai → Quản lý các lần triển khai → Sửa → Phiên bản mới** (giữ nguyên ID).
