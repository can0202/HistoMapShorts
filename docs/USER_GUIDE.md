# Hướng dẫn sử dụng — HistoMap Shorts

## 1. Bắt đầu nhanh

- Mở ứng dụng bằng `pnpm dev` (desktop Tauri) hoặc `pnpm dev:web` (trình duyệt).
- Chọn **Mẫu** trên thanh công cụ để mở dự án mẫu **Mông Cổ 1241 (What-if)** hoặc **Trận Bạch Đằng 938**, hoặc bấm **Tạo từ AI** để sinh kịch bản mới từ chủ đề lịch sử.

## 2. Phím tắt trình soạn

- `Space`: Phát / Tạm dừng xem trước
- `←` / `→`: Tiến / lùi từng khung hình (1/30s)
- `J` / `K` / `L`: Tua ngược 2x / Dừng / Tua nhanh 2x
- `Ctrl + Z` / `Ctrl + Y`: Hoàn tác / Làm lại

## 3. Vẽ & chỉnh vùng bản đồ

1. Chọn một cảnh dùng template **Bản đồ** (`map`).
2. Bấm **Vẽ vùng** ở góc trên khung xem trước.
3. Click trực tiếp lên bản đồ để thêm đỉnh đa giác, hoặc kéo các điểm vàng để chỉnh vùng có sẵn.
4. Bấm **Lưu vùng** để thêm vùng mới và chọn hướng `sweep` (`east` / `west` / `north` / `south`) trong Inspector.

## 4. Giọng đọc (VieNeu-TTS / Piper) & Phụ đề

- Mở **Cài đặt** để chọn:
  - **VieNeu-TTS (Apache-2.0):** chạy server local miễn phí tại `http://127.0.0.1:8000` hoặc dùng cloud endpoint.
  - **Piper TTS (MIT):** chạy server local tại `http://127.0.0.1:5000`.
- Âm thanh được cache tự động theo `(provider, voice, text)`.

## 5. Kiểm chứng sử liệu & Xuất MP4

- Mở tab **Sử liệu** ở cột phải để kiểm tra từng `Claim` và bấm **Đánh dấu đã kiểm chứng**.
- Các cảnh giả định (`isHypothetical: true`) sẽ tự động hiển thị nhãn **GIẢ ĐỊNH**.
- Bấm **Xuất MP4**, chọn độ phân giải `1080×1920` (30 hoặc 60fps), chọn nhạc nền (tự động ducking khi có giọng đọc), và bấm **Tải sources.txt** để lưu danh sách nguồn tham khảo.
