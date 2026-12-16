# Tactician Studio — TFT Companion & Overlay (100% Miễn Phí)

Ứng dụng Desktop hỗ trợ Đấu Trường Chân Lý (TFT) viết bằng **Electron + React + TypeScript + Tailwind CSS**, hoàn toàn miễn phí, không quảng cáo, không khóa tính năng VIP và **an toàn 100% với Riot Vanguard** (không đọc bộ nhớ RAM game, không inject DLL).

## Tính năng chính (Đã mở khóa 100%)
- **Đội hình (Comps):** Danh sách đội hình meta bậc S/A/B, bàn cờ xếp vị trí 4×7, lộ trình chơi theo từng giai đoạn, Tạo Tác / mảnh trang bị ưu tiên, lưu đội hình tùy chỉnh và ghim nhanh lên Overlay.
- **Trang bị tối ưu:** Bảng ghép đồ tương tác theo mảnh đang có, **Xếp hạng Tạo Tác (Artifacts)**, **Xếp hạng Trang bị Ánh Sáng (Radiant)** và tra cứu BIS theo từng tướng.
- **Tướng & Augment:** Tra cứu chỉ số, kỹ năng, BIS, Tạo Tác mạnh nhất, tính xác suất roll theo cấp độ và bảng thống kê Lõi Nâng Cấp (Bạc / Vàng / Kim Cương).
- **Trình tạo đội hình (Hex Board 4×7):** Kéo/đặt tướng lên bàn cờ lục giác, chỉnh cấp sao 1★–3★, lắp tối đa 3 trang bị/tướng (tự tính cả Ấn Tộc/Hệ), lưu đội hình hoặc sao chép mã chia sẻ.
- **Ghép Cổ Vật Thông Minh (`Alt+F6`):** Chọn các Tạo Tác, Ấn, Ánh Sáng, mảnh đồ hoặc Lõi bạn nhận được → chấm điểm tương thích và đề xuất đội hình + tướng cầm đồ tối ưu nhất.
- **Overlay nổi trong game (`Alt+Q` / Khóa chuột `Alt+L`):**
  - Hiển thị bàn cờ đội hình đã ghim & **Gợi ý nhận thẻ** ưu tiên mua.
  - **Theo dõi thẻ (Pool Tracker)** theo kích thước bể chuẩn (30 / 25 / 18 / 10 / 9), tính % xác suất roll thực tế.
  - **Đánh dấu 3 sao** & **Cảnh báo 3 sao** (có âm thanh + cảnh báo khi đối thủ sắp lên 3★ hoặc khi bể tướng hết khả năng lên 3★).
- **Kết nối League Client (LCU API cục bộ):** **Tự động chấp nhận trận (Auto-Accept)** và đồng bộ **Lịch sử trận đấu TFT**.
- **Ghi hình tích hợp:** Quay cửa sổ game 1080p 30fps lưu thẳng vào `Videos\TacticianStudio` (không cần cài thêm OBS).
- **Đồng bộ dữ liệu CommunityDragon:** Bấm nút **Đồng bộ dữ liệu** trên thanh tiêu đề để tải ảnh tướng & dữ liệu mùa mới nhất.

## Cách chạy & Đóng gói
- **Chạy ngay:** Bấm đúp file `launch.bat` hoặc chạy:
  ```powershell
  npm start
  ```
- **Đóng gói file `.exe` cục bộ:**
  ```powershell
  npm run dist
  ```
  File `.exe` sẽ nằm trong thư mục `release\`.

## Hướng dẫn bật Auto-Update qua GitHub Releases
Ứng dụng đã tích hợp sẵn `electron-updater` + GitHub Actions (`.github/workflows/release.yml`):

1. Tạo một repository công khai (Public) trên GitHub, ví dụ `ten-ban/tactician-studio`.
2. Cập nhật `"owner"` và `"repo"` trong phần `"build.publish"` của `package.json` (hoặc nhập thẳng `ten-ban/tactician-studio` vào mục **Cài đặt → Cập nhật tự động** trong app).
3. Đẩy code lên GitHub. Mỗi lần bạn muốn ra bản cập nhật mới:
   - Tăng `"version"` trong `package.json` (ví dụ `1.0.0` → `1.0.1`).
   - Commit và đẩy tag:
     ```powershell
     git add .
     git commit -m "Release v1.0.1"
     git tag v1.0.1
     git push origin main --tags
     ```
4. **GitHub Actions** sẽ tự động build file `TacticianStudio-Setup-1.0.1.exe` + `latest.yml` và đăng lên **GitHub Releases**.
5. Mọi máy đã cài bản `Setup` khi mở lên (hoặc bấm **Kiểm tra cập nhật** trong Cài đặt) sẽ **tự động tải bản mới và khởi động lại để cập nhật**!
