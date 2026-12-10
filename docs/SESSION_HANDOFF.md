# Bàn giao phiên 10/12/2026 — BKK Trip 12–18/01/2027

## Hiện trạng
- Chỉ dùng web app độc lập: repo malcognel/bkkJan2027 (nhánh main), GitHub Pages https://malcognel.github.io/bkkJan2027/. Không cập nhật artifact nữa. Mỗi lần sửa xong phải push.
- Dữ liệu và ảnh lưu ở Google Drive qua Apps Script (`apps-script/Code.gs`, dự án "BKK TRIP JAN 2027", Web app, Execute as Me). Địa chỉ nằm trong `config.js`.
- Giao diện: Lịch, Ngày, Chi tiêu (Khoản chi, Thống kê, Tổng kết), Cần chốt, Sao lưu, Lịch sử.

## Làm trong phiên này
- Sửa ô ngày trong bảng sửa khoản chi (bấm mở lịch chọn).
- Dán ảnh từ clipboard vào khoản chi, thanh nhập nhanh, mục lịch.
- Tải ảnh nhanh hơn: ảnh tối đa 1280px, JPEG 0.75, chia đoạn lớn và gửi song song.
- Thử giao diện mới (redesign) rồi hoàn lại theo yêu cầu. Mã còn trong nhánh `redesign`.
- Khoá mật khẩu: Apps Script phiên bản 8 có `KEY_HASH` (chỉ đặt trong trình soạn Apps Script, repo giữ `''`). Web hiện ô mật khẩu, máy nhớ khoá trong localStorage `bkk-key`. Mật khẩu là SHA-256 của `bkk27|<mật khẩu>`, nằm ngoài repo.
- Chọn "Bạn là ai?" (6 tên) sau khi mở khoá, lưu `bkk-who`. Nhật ký `log` ghi thêm/sửa/xoá (giữ 500 thao tác gần nhất), nút "Lịch sử" xem và hoàn tác (`history.js`).
- Đổi tên thành "BKK TRIP 01/27". Thêm `?v=` vào các script để tránh cache cũ; tăng số này mỗi lần sửa JS.

## Chưa kiểm tra bằng trình duyệt thật
- Nhập mật khẩu và chọn tên trên giao diện, nút Lịch sử và Hoàn tác.
- Dán ảnh, tốc độ tải ảnh mới, ô ngày.
- Đồng bộ giữa hai thiết bị.

## Việc cần làm tiếp
1. Người dùng mở web, nhập mật khẩu, chọn tên, thử thêm/sửa/xoá một khoản rồi xem Lịch sử và Hoàn tác.
2. Người dùng tự dán ảnh hoá đơn; nhập các khoản còn thiếu (khoản Sathorn đúng là 8,183,484).
3. Gửi mật khẩu cho 5 người còn lại.

## Lưu ý
- Mật khẩu 6 số yếu, chỉ là lớp chặn người lạ. Ai có link trực tiếp của ảnh Drive vẫn xem được ảnh.
- Nhật ký chỉ ghi từ khi bản này chạy. Sửa cùng lúc cùng một khoản: người lưu sau thắng.
- `git push`: `git -c push.negotiate=true push`, danh tính commit malcognel. Máy chủ shell không vào được script.google.com. Triển khai Apps Script làm trong Chrome của người dùng (Monaco `setValue`, Deploy > Manage deployments > New version).
- Repo làm việc: /home/claude/bkkjan2027.
