#!/usr/bin/env python3
# Dựng phim "CON BUG BẤT TỬ": ghép 6 cảnh Muse (có thoại tiếng Việt) + phụ đề + màn mở + màn tên cuối.
# Chạy: python3 dung-phim.py  → ra/con-bug-bat-tu.mp4 (1080x1920, 30 hình/giây)
import os, subprocess, tempfile
from PIL import Image, ImageDraw, ImageFont

RD = os.path.dirname(os.path.abspath(__file__))
CLIP = os.path.join(RD, "clip")
OUT = os.path.join(RD, "ra", "con-bug-bat-tu.mp4")
W, H, FPS = 1080, 1920, 30
F_TO = os.path.expanduser("~/Library/Fonts/BeVietnamPro-ExtraBold.ttf")
F_VUA = os.path.expanduser("~/Library/Fonts/BeVietnamPro-SemiBold.ttf")
F_PHU = os.path.expanduser("~/Library/Fonts/BeVietnamPro-Medium.ttf")
os.makedirs(os.path.join(RD, "ra"), exist_ok=True)

# thoại từng cảnh (hiện làm phụ đề suốt cảnh)
THOAI = {
    "c1": "3 ngày rồi... nó vẫn chưa chết.",
    "c2": "Sửa 1 dòng... nó mọc ra 2 lỗi mới.",
    "c3": "Code này... có sự sống.",
    "c4": "Tôi tắt mở lại rồi. Nó cười vào mặt tôi.",
    "c5": "Khoan đã... thiếu 1 dấu chấm phẩy.",
    "c6": "Hẹn gặp lại... ngày mai.",
}
THU_TU = ["c1", "c2", "c3", "c4", "c5", "c6"]


def xuong_dong(draw, text, font, max_w):
    words, lines, cur = text.split(" "), [], ""
    for w in words:
        t = (cur + " " + w).strip()
        if draw.textlength(t, font=font) <= max_w:
            cur = t
        else:
            if cur:
                lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    return lines


def png_phu_de(text, path):
    """Phụ đề thoại: nền gradient mờ dưới + chữ trắng có dấu."""
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    f = ImageFont.truetype(F_VUA, 58)
    lines = xuong_dong(d, text, f, W - 180)
    lh = 76
    block_h = lh * len(lines)
    y = H - 360 - block_h
    # dải tối mờ phía sau cho dễ đọc
    bg = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    db = ImageDraw.Draw(bg)
    db.rectangle([0, y - 40, W, y + block_h + 40], fill=(0, 0, 0, 120))
    img = Image.alpha_composite(img, bg)
    d = ImageDraw.Draw(img)
    for i, ln in enumerate(lines):
        w = d.textlength(ln, font=f)
        x = (W - w) / 2
        yy = y + i * lh
        for dx in (-2, 2):
            for dy in (-2, 2):
                d.text((x + dx, yy + dy), ln, font=f, fill=(0, 0, 0, 220))
        d.text((x, yy), ln, font=f, fill=(255, 255, 255, 255))
    img.save(path)


def man_chu(path, dong_to, dong_nho, mau_to=(255, 255, 255)):
    """Màn nền đen có chữ (dùng cho mở đầu / tên phim)."""
    img = Image.new("RGB", (W, H), (0, 0, 0))
    d = ImageDraw.Draw(img)
    ft = ImageFont.truetype(F_TO, 96)
    lines = xuong_dong(d, dong_to, ft, W - 200)
    lh = 120
    total = lh * len(lines) + (70 if dong_nho else 0)
    y = (H - total) / 2
    for ln in lines:
        w = d.textlength(ln, font=ft)
        d.text(((W - w) / 2, y), ln, font=ft, fill=mau_to)
        y += lh
    if dong_nho:
        fn = ImageFont.truetype(F_PHU, 44)
        for ln in xuong_dong(d, dong_nho, fn, W - 220):
            w = d.textlength(ln, font=fn)
            d.text(((W - w) / 2, y + 20), ln, font=fn, fill=(180, 180, 185))
            y += 58
    img.save(path)


def main():
    tmp = tempfile.mkdtemp(prefix="conbug-")
    clips = [os.path.join(CLIP, f"{k}.mp4") for k in THU_TU]
    thieu = [c for c in clips if not os.path.exists(c)]
    if thieu:
        raise SystemExit("Thiếu clip: " + ", ".join(os.path.basename(x) for x in thieu))

    # phụ đề PNG từng cảnh
    subs = {}
    for k in THU_TU:
        p = os.path.join(tmp, f"sub-{k}.png")
        png_phu_de(THOAI[k], p)
        subs[k] = p
    # màn mở + màn tên cuối
    p_mo = os.path.join(tmp, "mo.png")
    man_chu(p_mo, "DỰA TRÊN CÂU CHUYỆN CÓ THẬT CỦA DÂN LẬP TRÌNH", "")
    p_ten = os.path.join(tmp, "ten.png")
    man_chu(p_ten, "CON BUG BẤT TỬ", "Chiếu tại mọi phòng IT lúc 2 giờ sáng", mau_to=(90, 220, 130))

    # màn mở 2s, màn cuối 3s (clip đen có tiếng im lặng)
    mo_mp4 = os.path.join(tmp, "mo.mp4")
    ten_mp4 = os.path.join(tmp, "ten.mp4")
    for png, dur, outp in ((p_mo, 2.0, mo_mp4), (p_ten, 3.0, ten_mp4)):
        subprocess.run(["ffmpeg", "-y", "-loop", "1", "-i", png, "-f", "lavfi", "-i",
                        "anullsrc=channel_layout=stereo:sample_rate=48000", "-t", str(dur),
                        "-r", str(FPS), "-c:v", "libx264", "-crf", "19", "-preset", "veryfast",
                        "-pix_fmt", "yuv420p", "-c:a", "aac", "-shortest", outp],
                       check=True, capture_output=True)

    # ghép: mỗi cảnh = clip (scale+grade) overlay phụ đề + tiếng gốc
    ins, loc, cat = [], [], []
    idx = 0
    # màn mở
    ins += ["-i", mo_mp4]
    cat.append(f"[{idx}:v][{idx}:a]")
    idx += 1
    for k in THU_TU:
        ins += ["-i", os.path.join(CLIP, f"{k}.mp4"), "-i", subs[k]]
        iv, isub = idx, idx + 1
        loc.append(f"[{iv}:v]fps={FPS},scale={W}:{H}:force_original_aspect_ratio=increase,"
                   f"crop={W}:{H},setsar=1,eq=contrast=1.05:saturation=1.06[b{iv}];"
                   f"[b{iv}][{isub}:v]overlay=0:0[v{iv}]")
        cat.append(f"[v{iv}][{iv}:a]")
        idx += 2
    # màn cuối
    ins += ["-i", ten_mp4]
    cat.append(f"[{idx}:v][{idx}:a]")
    n = len(cat)  # số đoạn nối: màn mở + 6 cảnh + màn cuối = 8

    fc = ";".join(loc) + ";" + "".join(cat) + f"concat=n={n}:v=1:a=1[v][a]"
    cmd = ["ffmpeg", "-y", *ins, "-filter_complex", fc, "-map", "[v]", "-map", "[a]",
           "-r", str(FPS), "-c:v", "libx264", "-crf", "19", "-preset", "veryfast", "-threads", "3",
           "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", OUT]
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode:
        print(r.stderr[-1500:])
        raise SystemExit("ffmpeg lỗi")
    print("XONG:", OUT)


if __name__ == "__main__":
    main()
