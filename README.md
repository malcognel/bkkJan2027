# BKK Trip 12–18/01/2027

Web app lịch trình + chia chi tiêu cho 6 người (Lâm, Mai, Công, Tiên, Bảo, Jen). Chạy thẳng trên trình duyệt, không cần server riêng. Dữ liệu và ảnh hoá đơn lưu trên Google Drive của chủ dự án.

## Bật web (GitHub Pages)

1. Repo → Settings → Pages → Source: `Deploy from a branch` → Branch `main`, thư mục `/ (root)` → Save.
2. Sau khoảng 1 phút, web có tại `https://malcognel.github.io/bkkJan2027/`. Gửi link này cho cả nhóm.

## Bật lưu dữ liệu chung (Google Drive), làm 1 lần

Chưa làm bước này thì mỗi máy tự lưu riêng, không đồng bộ.

1. Vào https://script.google.com → New project. Xoá code mẫu, dán toàn bộ file `apps-script/Code.gs`.
2. Deploy → New deployment → loại **Web app**. Execute as: **Me**. Who has access: **Anyone**. Deploy, cho phép quyền Drive khi được hỏi.
3. Copy địa chỉ Web app (dạng `https://script.google.com/macros/s/.../exec`).
4. Mở file `config.js` trong repo, dán vào `scriptUrl`, commit. Chờ Pages cập nhật.

Script tự tạo thư mục `BKK Trip Jan 2027 - data` trong Drive của bạn, gồm `data.json` (mọi khoản chi, lịch, việc cần chốt; Drive giữ lịch sử phiên bản) và các ảnh.

Lưu ý bảo mật: ai có link web đều xem và sửa được dữ liệu, ảnh hoá đơn ai có link ảnh đều xem được. Đừng đăng link công khai. Đừng chụp ảnh giấy tờ cá nhân (hộ chiếu, thẻ) vào mục hoá đơn.

## Sao lưu

Nút **Sao lưu** ở góc trên phải: tải 1 file `.json` gồm toàn bộ dữ liệu và ảnh. Nên tải trước chuyến đi và sau mỗi lần nhập nhiều. **Khôi phục từ file** nạp lại file đó (ghi đè mục trùng, không xoá mục khác).

`data/seed-no-photos.json` là dữ liệu hiện tại (tới 10/12/2026), không kèm ảnh. Muốn có cả ảnh: mở bản cũ trên Claude, bấm Sao lưu, rồi Khôi phục vào web mới.

## Cấu trúc

- `index.html` giao diện và lịch; `split.js` chi tiêu; `plan.js` sửa lịch; `todo.js` việc cần chốt
- `backend.js` lớp lưu qua Google Drive; `config.js` địa chỉ script
- `backup.js` sao lưu/khôi phục; `apps-script/Code.gs` mã chạy trên Google
