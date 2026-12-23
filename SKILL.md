---
name: tao-video-muse-hpb
description: Tạo video bằng Muse — mọi kiểu: clip từ chữ, clip từ 1 tấm ảnh (giữ nguyên khuôn mặt nhân vật), video có thoại tiếng Việt khớp môi, ghép nhiều cảnh thành phim ngắn, cả tạo ảnh. Chạy bằng pool NHIỀU tài khoản Muse tự luân chuyển khi hết hạn mức tuần. Dùng khi người dùng nói "làm video bằng Muse", "tạo clip bằng Muse", "video từ ảnh của tôi", "video có thoại tiếng Việt", "làm phim ngắn", "video điện ảnh lấy mặt tôi", hoặc cần nhiều clip Muse liên tục.
---

# Tạo video bằng Muse (pool nhiều tài khoản)

Người dùng (Hưng) thường không rành kỹ thuật. Nói tiếng Việt, ngắn, **tự chạy lệnh** — không bắt họ gõ. **Số lượng viết bằng chữ số** ("3 ngày", "6 cảnh"), kể cả trong thoại ghi ra văn bản. Chưa có chữ "đạt" của Hưng thì chỉ gửi bản xem, không đăng.

`<SKILL>` là thư mục chứa file này. Luôn đặt đường dẫn trong ngoặc kép.

## Muse làm được gì
- **Video từ chữ**: mô tả cảnh → clip ~10 giây, dọc 9:16 hoặc ngang 16:9.
- **Video từ ảnh**: đính 1 (hoặc tối đa 4) ảnh → **giữ nguyên khuôn mặt/nhân vật** qua clip (tốt hơn Veo/Gemini khi cần đúng mặt một người). Có thể dùng 1 ảnh làm **khung hình đầu** để clip bắt đầu đúng ảnh đó.
- **Thoại tiếng Việt khớp môi**, có tiếng nền.
- **Tạo ảnh** (text → ảnh, hoặc sửa ảnh theo mô tả).
- Chạy qua phiên muse.ai đã đăng nhập trong Chromium (cổng 9345) có VPN Mỹ. Không tốn tín dụng Flow/Gemini.
- Nâng cao (qua app Muse4AI): **nối dài video** tới ~60 giây và **sửa video bằng lời**.

## Hạ tầng (đã cài sẵn trên mini)
- Xưởng `~/websites/xuong-video-hpb`. Nguồn Muse web: `server/nguon/museweb.js` (Chromium CDP 9345, Planet VPN Mỹ).
- **Pool nhiều tài khoản**: `server/nguon/muse-pool.js` (bản sao tham chiếu `<SKILL>/scripts/muse-pool.js`). Bọc `taoVideo/taoAnh`; tài khoản báo hết lượt tuần thì tự tráo cookie sang tài khoản kế còn lượt rồi làm tiếp.
- Kho cookie: `~/.config/hpb/muse-tk/` — `tk-XX.json` (cookie phiên, KHÔNG có mật khẩu), `pool.json` (trạng thái). Đổi kho bằng `MUSE_POOL_KHO`.

## Thêm / kiểm tài khoản Muse
```
node ~/websites/xuong-video-hpb/scripts/muse-them-tai-khoan.mjs <email> [tên]
node ~/websites/xuong-video-hpb/scripts/muse-them-tai-khoan.mjs --tep <file.txt>
```
Đăng nhập muse.ai bằng mã 6 số ở tempmail.plus. **Giới hạn thực tế**: tài khoản mua lại hay bị Meta bắt xác minh qua SĐT → không tự động được, phải bỏ; tài khoản xác minh bằng email thì vào tốt. 1 tài khoản email làm được ít nhất 6 video/tuần.

## Cách 1 — tạo 1 clip / 1 ảnh (một lệnh, không cần sửa code)
```
# clip từ chữ
node <SKILL>/scripts/tao-video-muse.mjs --prompt "a rainy neon alley at night, slow push-in" --ra ra/clip.mp4
# clip từ ảnh, giữ mặt, có thoại tiếng Việt
node <SKILL>/scripts/tao-video-muse.mjs --anh mat.png --prompt "late night at desk, blue monitor light" --thoai "Khuya rồi mà vẫn chưa xong" --ra ra/clip.mp4
# bắt đầu đúng khung đầu
node <SKILL>/scripts/tao-video-muse.mjs --anh-khung khung1.png --prompt "camera slowly tracks back" --ra ra/clip.mp4
# tạo ảnh
node <SKILL>/scripts/tao-video-muse.mjs --loai anh --prompt "cinematic portrait, warm light" --tile 16:9 --ra ra/anh.png
```
Pool tự chọn tài khoản còn lượt; hết thì tự nhảy tài khoản khác. Mỗi clip ~2–3 phút.

## Cách 2 — làm 1 PHIM nhiều cảnh (công thức điện ảnh)
Xem công thức đầy đủ ở `<SKILL>/vi-du/cong-thuc-phim-dien-anh.md`. Tóm tắt:
1. Chuẩn bị **ảnh mặt** nhân vật (`mat-*.png`); ảnh thường thì chỉnh đẹp trước.
2. Viết kịch bản 5–6 cảnh: mỗi cảnh 1 câu mô tả bối cảnh điện ảnh + 1 câu thoại tiếng Việt ngắn. Có mạch, cao trào.
3. Tạo clip từng cảnh: sửa `CANH` và `RD` trong `<SKILL>/scripts/tao-clip-loat.mjs` rồi `node tao-clip-loat.mjs c1 c2 c3 c4 c5 c6`. Prompt mỗi cảnh phải nhắc giữ đúng mặt, thoại tiếng Việt khớp môi, không chữ/logo, và **giữ tông màu/ánh sáng gần nhau giữa các cảnh**.
4. **Soi clip**: trích khung giữa mỗi clip, kiểm mặt khớp + diễn đúng; cảnh trượt thì tạo lại riêng.
5. **Ghép**: chép `<SKILL>/scripts/dung-phim-mau.py` vào thư mục phim, sửa `THOAI`, `THU_TU`, chữ màn mở + tên phim, rồi `mini-nang python3 dung-phim.py`. Ra 1080x1920, 30 hình/giây, phụ đề tiếng Việt (font BeVietnamPro có dấu) + màn mở + màn tên phim.
6. **Soi phim ghép** ở cỡ thật: cắt cận vùng phụ đề kiểm dấu tiếng Việt không mất, chữ số đúng, không che mặt; nghe lại âm thanh chỗ chuyển cảnh.

## Hoàn tất & đăng (chung cho mọi kiểu)
7. **Chữ ký**: `nhan-dien-hpb <video>.mp4 <video>-xem-truoc.mp4` (chữ ký "Hưng Phạm" góc trên phải). Video gửi khách đứng tên khách thì KHÔNG chèn.
8. **Lên Drive** lấy link: `len-drive <video>-xem-truoc.mp4 --thu-muc "..." --chia-se`. Gửi Hưng link + tóm tắt + nêu điểm chưa chắc. **Chờ "đạt"** mới đăng.
9. Hưng "đạt" → nén (video thường >28MB) rồi đăng YouTube + TikTok bằng skill `qt-dang-video-tiktok-youtube`; đưa lên khoá học nếu là video khoá học.

## Lưu ý kỹ thuật
- Mỗi clip Muse ~10 giây; phần mô tả hình nên viết tiếng Anh cho chắc, thoại để tiếng Việt.
- Chỉ 1 clip chạy một lúc trên 9345 (pool đã tự giữ nguyên tắc này) — tạo loạt thì tuần tự, chạy nền.
- Việc nặng (ffmpeg, ghép) chạy qua `mini-nang`; ổ mini dưới 15GB thì dọn trước.
