# HAM PM (Web App dùng chung)

Ứng dụng quản lý dự án (Sales / Quản lý / Nhân sự) chạy trên trình duyệt, **dữ liệu lưu chung trên server** (SQLite). Nhiều người có thể vào cùng lúc và thấy cập nhật của nhau.

Chạy được trên **Linux / Windows / macOS** (Node.js).

## Tính năng

- Dashboard KPI + biểu đồ ASCII theo trạng thái/loại dự án.
- Quản lý dự án theo vai trò: Sales / Quản lý / Nhân sự.
- Workflow: Chờ duyệt → Đang thực hiện → Chờ kiểm tra → Hoàn thành (+ Cần bổ sung / Cần sửa chữa).
- Báo vướng mắc, ghi chú giao việc, nhật ký thao tác.
- Đính kèm link Google Drive sản phẩm.
- Quản lý nhân sự: thêm / **xóa** nhân sự.
- Mã dự án tự tạo theo cấu trúc: `LoạiDA_TinhTP_xxx` (ví dụ: `OCOP_DN_001`).
- Xuất/Nhập JSON backup.

## Chạy server (Linux / Windows / macOS)

Yêu cầu: **Node.js 20+** (khuyến nghị Node 22+; dùng `node:sqlite` có sẵn).

```bash
npm install
npm run server
```

Mở trình duyệt: `http://localhost:3000`

### Chạy cho mọi người trong mạng LAN

```bash
PORT=3000 HOST=0.0.0.0 npm run server
```

Sau đó các máy khác truy cập: `http://<IP-may-chu>:3000`

### Biến môi trường

- `PORT` (mặc định `3000`)
- `HOST` (mặc định `0.0.0.0`)
- `DB_PATH` (mặc định `./data/ham-pm.db`)

## Dữ liệu

- Dữ liệu chung lưu tại file SQLite: `data/ham-pm.db`
- App web tự đồng bộ định kỳ (mỗi ~5 giây) để thấy cập nhật từ người khác.
- Nút **[XÓA DỮ LIỆU]** sẽ xóa sạch dữ liệu trên server (có xác nhận).

## Desktop (tùy chọn)

Vẫn có thể chạy bản Electron để dùng local:

```bash
npm run desktop
```

> Lưu ý: bản desktop mở `src/index.html` trực tiếp nên phù hợp local; bản dùng chung nhiều người nên chạy bằng `npm run server`.

## Cấu trúc

```text
.
├── server.js        # Web server + API + SQLite
├── src/index.html   # Giao diện + logic frontend
├── main.js          # Electron (tùy chọn)
└── data/            # SQLite DB (tự tạo khi chạy server)
```
