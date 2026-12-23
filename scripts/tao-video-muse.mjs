// tao-video-muse.mjs — tạo 1 VIDEO hoặc 1 ẢNH bằng Muse qua pool (tự luân chuyển tài khoản khi hết hạn mức tuần).
// Dùng cho mọi kiểu video Muse: clip từ chữ, clip từ ảnh (giữ mặt), có/không thoại tiếng Việt.
//
// Dùng:
//   node tao-video-muse.mjs --prompt "mô tả cảnh" --ra out.mp4
//   node tao-video-muse.mjs --prompt "..." --anh mat.png --thoai "Xin chào mọi người" --ra out.mp4
//   node tao-video-muse.mjs --anh-khung khung-dau.png --prompt "..." --ra out.mp4   # bắt đầu đúng khung đầu
//   node tao-video-muse.mjs --loai anh --prompt "..." --tile 16:9 --ra out.png      # tạo ảnh
//
// Cờ:
//   --prompt   mô tả cảnh (bắt buộc). Tiếng Anh cho phần mô tả hình thường ăn hơn; thoại để tiếng Việt.
//   --anh      1 hoặc nhiều ảnh tham chiếu (giữ mặt/nhân vật), cách nhau bằng dấu phẩy. Tối đa 4.
//   --anh-khung  ảnh làm KHUNG HÌNH ĐẦU (video bắt đầu từ đúng ảnh này).
//   --thoai    câu thoại tiếng Việt (sẽ ghép vào prompt, yêu cầu khớp môi). Bỏ qua nếu muốn im lặng.
//   --loai     video (mặc định) | anh
//   --tile     9:16 (mặc định) | 16:9
//   --im       video không tiếng (mặc định video CÓ tiếng).
//   --ra       đường dẫn file ra (bắt buộc).
//
// Yêu cầu: chạy trên mini có xưởng xuong-video-hpb, Chromium Muse 9345 + VPN Mỹ, và pool đã có tài khoản
// (thêm bằng muse-them-tai-khoan.mjs). Mỗi clip ~2-3 phút, chỉ 1 việc chạy một lúc trên 9345.

import * as pool from "/Users/hungpham/websites/xuong-video-hpb/server/nguon/muse-pool.js";

function doc(args) {
  const o = { loai: "video", tile: "9:16", im: false };
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === "--prompt") o.prompt = args[++i];
    else if (a === "--anh") o.anh = args[++i];
    else if (a === "--anh-khung") o.khung = args[++i];
    else if (a === "--thoai") o.thoai = args[++i];
    else if (a === "--loai") o.loai = args[++i];
    else if (a === "--tile") o.tile = args[++i];
    else if (a === "--ra") o.ra = args[++i];
    else if (a === "--im") o.im = true;
  }
  return o;
}

const o = doc(process.argv.slice(2));
if (!o.prompt || !o.ra) { console.error("Thiếu --prompt hoặc --ra. Xem chú thích đầu file."); process.exit(1); }

const tham = (o.anh ? o.anh.split(",") : []).map((s) => s.trim()).filter(Boolean);
const ds = pool.danhSach();
const sanSang = ds.filter((x) => !x.conLimit).length;
console.log(`Pool: ${ds.length} tài khoản, ${sanSang} còn lượt.`);
if (!sanSang) { console.error("Hết tài khoản Muse còn lượt — thêm tài khoản hoặc chờ reset tuần."); process.exit(2); }

const t0 = Date.now();
const log = (m) => console.log(`[${Math.round((Date.now() - t0) / 1000)}s]`, m);

try {
  if (o.loai === "anh") {
    await pool.taoAnh({ prompt: o.prompt, tiLe: o.tile, out: o.ra, thamChieu: tham, onTienDo: log });
  } else {
    const thoai = o.thoai
      ? ` He/she speaks Vietnamese with natural lip-sync. Lời thoại tiếng Việt: "${o.thoai}". No on-screen text, no subtitles, no logo.`
      : " No dialogue, no on-screen text, no subtitles, no logo.";
    const giuMat = tham.length ? "Animate the attached photo, keep the person's face, hair and features EXACTLY. " : "";
    const prompt = `New separate request, ignore earlier chats. Create one ${o.tile} ~10s photorealistic cinematic VIDEO. ${giuMat}${o.prompt}${thoai}`;
    await pool.taoVideo({ prompt, doc: !o.im, out: o.ra, khungDau: o.khung || null, thamChieu: tham, onTienDo: log });
  }
  console.log("XONG:", o.ra);
} catch (e) { console.error("LỖI:", e.message); process.exit(1); }
process.exit(0);
