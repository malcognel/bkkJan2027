# Bàn giao phiên 10/12/2026 — BKK Trip 12–18/01/2027

## Đã xong
- Artifact trên Claude (slug 01005a43-1426-4409-8dd2-1a2ce58e02b6, công khai) có đủ: lịch, từng ngày, Chi tiêu (Khoản chi, Thống kê, Tổng kết), Cần chốt, nút Sao lưu.
- Bản độc lập trong repo này (malcognel/bkkJan2027, nhánh main): cùng giao diện, lưu dữ liệu và ảnh qua Google Drive bằng Apps Script (`apps-script/Code.gs`, `backend.js`, `config.js`).
- Kiểm tra bằng trình duyệt giả lập: nhập file sao lưu, xuất file sao lưu kèm ảnh, không lỗi JS. Chưa thử với Google thật.

## Dữ liệu
- `data/seed-no-photos.json`: 6 khoản chi, 2 mục lịch, 4 mục cần chốt, không kèm ảnh. Khoản Sathorn ghi 8,183,484 (theo hoá đơn). Trên artifact khoản này vẫn là 8,813,484, người dùng tự sửa.
- Ảnh (9 ảnh hoá đơn) chỉ nằm trong artifact. Cách lấy: bấm Sao lưu trong artifact, rồi Khôi phục trong web mới.
- Mặc định chia cho mọi người trừ Jen (chỉ khoản mới). Tỉ giá THB mặc định 780.

## Việc cần làm tiếp
1. Bật GitHub Pages (Settings, Pages, main, root).
2. Triển khai `Code.gs` thành Web app (Execute as Me, Anyone), dán địa chỉ vào `config.js`, commit.
3. Sao lưu từ artifact (có ảnh), khôi phục vào web mới, kiểm tra từ điện thoại thứ hai.
4. Sửa khoản Sathorn trong artifact nếu còn dùng song song.

## Lưu ý
- Ai có link web đều xem và sửa được dữ liệu, ảnh Drive ai có link ảnh đều xem được.
- Người dùng nói "soundflare": đã hiểu là Google Drive, chưa xác nhận.
- Repo trong phiên là /home/claude/bkkjan2027, file nguồn làm việc nằm ở /home/claude (artifact dùng bản này).
