# Đóng gói & Cài Đặt VLTK Offline trên iOS (SideStore + LiveContainer)

Bản iOS chạy **100% độc lập không cần PC**: file `.ipa` (~45–60 MB) nhúng sẵn `nodejs-mobile` + giao diện `WKWebView`, mở app lần đầu sẽ tải toàn bộ tài nguyên game (**~5.9 GB** gói `.pak` không nén) thẳng vào máy rồi chơi offline vĩnh viễn.

---

## Bước 1 — Đóng gói `assets/` thành các file `.pak` trên PC
Chạy trên PowerShell tại `D:\PROJECT\JXOFFLINE`:
```powershell
node tools/ios/build-paks.mjs --out ios-paks --max-mb 950
```
Kết quả trong `ios-paks/`: `core.pak`, `map*.pak`, `npc*.pak`, `jxchar_1..4.pak` (mỗi file ≤ 950 MB) và `manifest.json` (kèm mã kiểm tra SHA-256).

---

## Bước 2 — Chọn nơi đặt `ios-paks/` để iPhone tự tải
- **Cách A — Cloudflare R2 (khuyên dùng, miễn phí 10 GB + không giới hạn băng thông):**
  Tải tất cả file trong `ios-paks/` lên 1 bucket R2 công khai → lấy URL `https://<ten-bucket>.r2.dev/manifest.json`.
- **Cách B — GitHub Releases (miễn phí):**
  Tạo 1 Release mới, kéo thả tất cả file `.pak` + `manifest.json` vào (mỗi file đều < 2 GB).
- **Cách C — Tải 1 lần qua Wi-Fi / Tailscale từ PC (khỏi up mạng):**
  ```powershell
  node tools/ios/serve-paks.mjs 8102 ios-paks
  ```
  Nhập URL `http://<IP-LAN-hoặc-Tailscale>:8102/manifest.json` vào app trên iPhone; tải xong tắt PC chơi độc lập.

---

## Bước 3 — Build file `.ipa` bằng GitHub Actions (không cần máy Mac)
1. Đưa mã nguồn (đã có `.gitignore` bỏ `assets/web/`, `du-lieu/`, `node/`, `ios-paks/` nên repo rất nhẹ ~30 MB) lên 1 repository GitHub **private**.
2. Vào tab **Actions** → chọn workflow **Build iOS IPA (JXOffline)** → bấm **Run workflow**.
3. (Tùy chọn) Điền sẵn `default_manifest_url` để app mở lên có sẵn link tải.
4. Đợi ~3–5 phút → tải artifact **`JXOffline-iOS-unsigned.ipa`** về iPhone.

---

## Bước 4 — Cài vào SideStore + LiveContainer & tải data
1. Cài `JXOffline-iOS-unsigned.ipa` vào **LiveContainer** (được quản lý & tự refresh bằng **SideStore**).
   - App chỉ là 1 target duy nhất (không extension), tương thích tốt với LiveContainer.
2. Mở app → màn hình **Tải Dữ Liệu Game** → nhập URL `manifest.json` (nếu chưa điền sẵn) → bấm **Tải dữ liệu (Full)**.
   - Hỗ trợ **Tạm dừng / Tiếp tục** và tự kiểm tra **SHA-256** từng gói.
   - Đợi tải xong → bấm **Vào game ngay**.
3. Từ lần sau app tự nhận diện `Documents/paks/` và vào game thẳng, **không cần PC hay Internet**.
4. **Menu nhanh trong game:** chạm đúp **3 ngón tay** lên màn hình để mở menu (`Tải lại trang game` / `Quản lý gói .pak`).

---

## Lưu ý về Save / Tài khoản
- Toàn bộ tài khoản lưu dạng JSON dễ đọc tại **`Documents/du-lieu/tai-khoan/<ten>.json`** (chế độ `VL_STORAGE=json` tự động chạy trên Node 18 iOS).
- Trong ứng dụng **Tệp (Files)** hoặc thư mục Data của **LiveContainer**, anh có thể sao lưu / chép save qua lại bất cứ lúc nào.
- Cập nhật / cài đè bản `.ipa` mới **không làm mất 6 GB gói `.pak` hay save**.
