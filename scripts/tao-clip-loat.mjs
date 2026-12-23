// tao-clip-loat.mjs — tạo loạt clip phim từng cảnh qua pool Muse (tự luân chuyển tài khoản).
// SỬA: RD (thư mục phim, phải có mat-*.png) và CANH (prompt + thoại từng cảnh) cho phim của bạn.
// Chạy: node tao-clip-loat.mjs c1 c2 c3 c4 c5 c6   → RD/clip/cN.mp4
// Mỗi cảnh ~2-3 phút. Prompt phải nhắc: giữ đúng mặt (attached photo), thoại tiếng Việt khớp môi, không chữ/logo.
import * as pool from "/Users/hungpham/websites/xuong-video-hpb/server/nguon/muse-pool.js";
const RD = "/Users/hungpham/Project/02. Dự án/Khóa-học-làm-video-tổng-tài-mini/13-phim-ngan-con-bug-bat-tu";
const mat = RD + "/mat-hung.png";
const G = (scene, loai) => `New separate request, ignore all earlier chats. Create one new VIDEO (not an image) by animating the attached photo of this exact person — keep his face, hair and features EXACTLY the same. Vertical 9:16, about 10 seconds, photorealistic cinematic, shallow depth of field, film grain. ${scene} He speaks Vietnamese with natural lip-sync. ${loai} No on-screen text, no subtitles, no logo, no watermark.`;
const CANH = {
  c2: G("Extreme close-up of his face, a red error screen reflected in his tired eyes, blue-red moody lighting, he leans toward the monitor.", `Lời thoại tiếng Việt (nam, mệt mỏi, thì thầm căng thẳng): "Sửa 1 dòng... nó mọc ra 2 lỗi mới."`),
  c3: G("He suddenly stands up from his chair in frustration, papers flying around him, dramatic action-movie camera, cinematic slow motion, dark office.", `Lời thoại tiếng Việt (nam, bàng hoàng, kịch tính): "Code này... có sự sống."`),
  c4: G("Film-noir angle, he sits holding a cold cup of coffee, warm desk lamp, dark circles under his eyes, defeated look.", `Lời thoại tiếng Việt (nam, cạn kiệt, châm biếm): "Tôi tắt mở lại rồi. Nó cười vào mặt tôi."`),
  c5: G("A crazy eureka moment, his eyes go wide, he points a finger up at the screen, dramatic zoom-in, light hits his face.", `Lời thoại tiếng Việt (nam, vỡ oà phát hiện): "Khoan đã... thiếu 1 dấu chấm phẩy."`),
  c6: G("A green 'BUILD PASSED' message glows on the monitor, he slumps onto the desk in relief with a faint smile, soft dawn light through the window.", `Lời thoại tiếng Việt (nam, nhẹ nhõm, kiệt sức mỉm cười): "Hẹn gặp lại... ngày mai."`),
};
const ds = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(CANH);
for (const k of ds) {
  const out = `${RD}/clip/${k}.mp4`;
  const t0 = Date.now();
  console.log(`\n===== ${k} ${new Date().toLocaleTimeString("vi")} | pool: ${JSON.stringify(pool.danhSach().map((x)=>({t:x.ten,limit:x.conLimit})))}`);
  try {
    await pool.taoVideo({ prompt: G ? CANH[k] : "", doc: true, out, thamChieu: [mat], onTienDo: (m) => console.log(`[${Math.round((Date.now()-t0)/1000)}s]`, m) });
    console.log(`XONG ${k}: ${out}`);
  } catch (e) { console.log(`LỖI ${k}: ${e.message}`); }
}
console.log("\nHOÀN TẤT LOẠT", new Date().toLocaleTimeString("vi"));
process.exit(0);
