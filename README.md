# HAM PM

Ứng dụng desktop quản lý dự án (Sales / Quản lý / Nhân sự) cho H.A.M, xây dựng trên nền tảng Electron.

- Chạy được trên **Windows, macOS, Linux**.
- Dữ liệu lưu cục bộ trên máy (localStorage trong app).
- Hỗ trợ xuất/nhập JSON để backup hoặc chuyển máy.

## Tính năng

- Dashboard KPI + biểu đồ ASCII theo trạng thái/loại dự án.
- Quản lý dự án theo vai trò: **Sales / Quản lý / Nhân sự**.
- Workflow trạng thái: Chờ duyệt → Đang thực hiện → Chờ kiểm tra → Hoàn thành (có nhánh Cần bổ sung / Cần sửa chữa).
- Báo vướng mắc, ghi chú, nhật ký thao tác (audit log).
- Đính kèm link Google Drive sản phẩm.
- Quản lý nhân sự và lịch hạn nộp.
- Xuất/Nhập JSON, khôi phục dữ liệu mẫu.

## Chạy bản web (không cần cài đặt)

Mở file `src/index.html` bằng Chrome/Edge/Firefox.

## Chạy bản desktop (development)

Yêu cầu: Node.js 18+.

```bash
npm install
npm start
```

## Đóng gói ứng dụng

```bash
npm run dist
```

Kết quả nằm trong thư mục `dist/`:

- Windows: `.exe` (NSIS installer) + bản portable
- macOS: `.dmg` + `.zip`
- Linux: `.AppImage` + `.deb`

> Đóng gói macOS nên thực hiện trên macOS; đóng gói Windows tốt nhất trên Windows (hoặc dùng CI). Repo đã có GitHub Actions để build tự động cho cả 3 nền tảng.

## GitHub Actions (build tự động)

Workflow `.github/workflows/build.yml` sẽ build Windows/macOS/Linux khi:

- push tag dạng `v*` (vd: `v1.0.0`) — tạo release kèm file cài đặt
- chạy thủ công (workflow_dispatch)

## Cấu trúc

```text
.
├── assets/          # icon
├── src/index.html   # giao diện + logic ứng dụng
├── main.js          # Electron main process
├── preload.js       # preload (cầu nối an toàn)
└── package.json
```

## Ghi chú dữ liệu

Dữ liệu được lưu trong bộ nhớ cục bộ của app (localStorage). Dùng nút **[XUẤT JSON]** để sao lưu định kỳ.
