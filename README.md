# tao-video-muse-hpb

Skill **tạo video bằng Muse** (tổng quát) — mọi kiểu: clip từ chữ, clip từ 1 tấm ảnh giữ nguyên khuôn mặt, video có **thoại tiếng Việt khớp môi**, ghép nhiều cảnh thành phim ngắn, cả tạo ảnh. Chạy bằng **pool nhiều tài khoản Muse tự luân chuyển** khi một tài khoản hết hạn mức tuần.

## Thư mục
- `SKILL.md` — đọc trước. Khả năng Muse, cách thêm tài khoản, 2 cách dùng (1 clip một lệnh / phim nhiều cảnh), hoàn tất & đăng.
- `scripts/tao-video-muse.mjs` — tạo 1 video hoặc 1 ảnh bằng một lệnh (text / từ ảnh / có thoại / khung đầu).
- `scripts/muse-pool.js` — module pool luân chuyển tài khoản (bản chạy thật ở `~/websites/xuong-video-hpb/server/nguon/muse-pool.js`).
- `scripts/muse-them-tai-khoan.mjs` — thêm 1 tài khoản Muse vào pool (đăng nhập bằng mã email).
- `scripts/tao-clip-loat.mjs` — tạo loạt clip từng cảnh cho phim nhiều cảnh (sửa `CANH`, `RD`).
- `scripts/dung-phim-mau.py` — ghép clip + phụ đề tiếng Việt + màn mở/tên phim.
- `vi-du/cong-thuc-phim-dien-anh.md` — công thức + kịch bản mẫu phim ngắn điện ảnh.

## Phụ thuộc
Chạy trên mini có xưởng `xuong-video-hpb` + Chromium Muse cổng 9345 (VPN Mỹ). Cookie tài khoản ở `~/.config/hpb/muse-tk/` (ngoài repo, không public).

## Đã làm thử
Phim "Con bug bất tử" (65 giây, 6 cảnh, lấy mặt Hưng, thoại tiếng Việt) — parody phim hành động về dân lập trình.
