# HAM PM - Hướng dẫn sử dụng

HAM PM là ứng dụng web quản lý dự án cho nhóm (vai trò **Sales / Quản lý / Nhân sự**). Ứng dụng chạy trên server nội bộ, dữ liệu lưu chung bằng SQLite nên **mọi người vào cùng link sẽ thấy và cập nhật cùng một dữ liệu**.

- Chạy được trên **Linux / Windows / macOS** (cần Node.js).
- Có các màn hình: Dashboard, Dự án, Nhân sự, Lịch.
- Có xuất/nhập JSON để sao lưu.

## Ảnh minh hoạ

### Dashboard
![Dashboard](docs/screenshots/01-dashboard.png)

### Danh sách dự án
![Danh sách dự án](docs/screenshots/02-du-an.png)

### Chi tiết / xử lý dự án
![Chi tiết dự án](docs/screenshots/03-chi-tiet-du-an.png)

### Quản lý nhân sự
![Nhân sự](docs/screenshots/04-nhan-su.png)

### Lịch hạn nộp
![Lịch hạn nộp](docs/screenshots/05-lich.png)

### Form tạo dự án (mã dự án tự tạo)
![Tạo dự án](docs/screenshots/06-tao-du-an.png)

---

## 1. Yêu cầu

- **Node.js 20+** (khuyến nghị Node 22+).
- Trình duyệt Chrome / Edge / Firefox.

Kiểm tra nhanh:

```bash
node -v
npm -v
```

## 2. Cài đặt và chạy

### Linux / macOS

```bash
git clone https://github.com/nhatsondinh/ham-pm.git
cd ham-pm
npm install
npm run server
```

Mở trình duyệt: http://localhost:3000

### Windows (PowerShell)

```powershell
git clone https://github.com/nhatsondinh/ham-pm.git
cd ham-pm
npm install
npm run server
```

Mở trình duyệt: http://localhost:3000

## 3. Cho nhiều người cùng dùng (mạng LAN)

Chạy server trên 1 máy chủ (máy luôn bật):

```bash
PORT=3000 HOST=0.0.0.0 npm run server
```

Windows PowerShell:

```powershell
$env:PORT="3000"; $env:HOST="0.0.0.0"; npm run server
```

Sau đó các máy khác trong cùng mạng truy cập:

```text
http://<IP-may-chu>:3000
```

Ví dụ: `http://192.168.1.10:3000`

> Lưu ý: nếu máy khác không vào được, kiểm tra firewall của máy chủ và mở port `3000`.

## 4. Dữ liệu được lưu ở đâu?

- Dữ liệu chung lưu trong file SQLite: `data/ham-pm.db` (tự tạo khi chạy server).
- Vì dữ liệu nằm trên server, mọi người dùng chung sẽ thấy cùng dữ liệu.
- Nên sao lưu định kỳ bằng nút **[XUẤT JSON]** hoặc copy file `data/ham-pm.db`.

## 5. Hướng dẫn sử dụng

### 5.1. Chọn vai trò làm việc

Ở thanh trên cùng, chọn vai trò:

- **SALES**: tạo dự án, bổ sung hồ sơ khi bị yêu cầu.
- **QUẢN LÝ**: duyệt/giao việc, kiểm tra, phê duyệt hoàn thành, xử lý vướng mắc.
- **NHÂN SỰ**: cập nhật tiến độ, gửi link Google Drive, báo vướng mắc, gửi kiểm tra.

Khi chọn **NHÂN SỰ**, chọn thêm tên nhân sự ở ô bên cạnh để xem đúng việc của người đó.

### 5.2. Thêm nhân sự (có nút xóa)

1. Vào tab **[3] NHÂN SỰ**.
2. Bấm **[+ THÊM NHÂN SỰ]**.
3. Nhập `Mã nhân sự`, `Họ tên`, `Chức vụ` → **[LƯU NHÂN SỰ]**.

Xóa nhân sự:
- Bấm **[XÓA]** ở dòng nhân sự cần xóa.
- Nếu nhân sự đang được giao dự án, hệ thống sẽ gỡ nhân sự khỏi các dự án đó (chuyển về “Chưa giao”).

### 5.3. Tạo dự án mới (mã tự tạo)

1. Chọn vai trò **SALES** (hoặc bấm **[+ TẠO DỰ ÁN MỚI]** ở tab Dự án).
2. Điền thông tin: Tên dự án, Đơn vị chủ quản, Loại dự án, Địa điểm, Hạn nộp, Hồ sơ yêu cầu...
3. Bấm **[GỬI QUẢN LÝ DUYỆT]**.

**Mã dự án tự tạo** theo cấu trúc:

```text
LoaiDA_TinhTP_xxx
```

Trong đó:
- `LoaiDA`: viết tắt loại dự án (`OCOP`, `GNG` = Giảm nghèo, `VGAP` = VietGAP, `MSVT`, `CGT` = Chuỗi giá trị, `KHAC`)
- `TinhTP`: viết tắt tỉnh/thành lấy từ ô **Địa điểm thực hiện** (ví dụ Đà Nẵng → `DN`, Quảng Nam → `QNA`, TP.HCM → `HCM`)
- `xxx`: số thứ tự 3 chữ số, tự tăng để phân biệt (001, 002...)

Ví dụ:
- `OCOP_DN_001`
- `GNG_QNA_001`
- `MSVT_HCM_002`

### 5.4. Quản lý duyệt và giao việc

1. Chọn vai trò **QUẢN LÝ**.
2. Vào Dashboard/Dự án, mở dự án có trạng thái **Chờ duyệt**.
3. Chọn nhân sự thực hiện, nhập ghi chú (nếu có).
4. Bấm:
   - **[DUYỆT & GIAO VIỆC]** để chuyển sang Đang thực hiện, hoặc
   - **[YÊU CẦU SALES BỔ SUNG]** nếu hồ sơ chưa đủ.

### 5.5. Nhân sự cập nhật tiến độ / gửi Drive / báo vướng mắc

1. Chọn vai trò **NHÂN SỰ** và chọn đúng người.
2. Mở dự án được giao.
3. Có thể:
   - Kéo thanh tiến độ và bấm **[LƯU TIẾN ĐỘ]**.
   - Dán link Google Drive sản phẩm → **[LƯU & GỬI LINK DRIVE]**.
   - Nhập nội dung khó khăn → **[GỬI PHẢN HỒI / BÁO VƯỚNG MẮC]**.
   - Khi đạt 100%: bấm **[GỬI QUẢN LÝ KIỂM TRA]**.

### 5.6. Quản lý kiểm tra / phê duyệt hoàn thành

Với dự án **Chờ kiểm tra** (100%), Quản lý có thể:
- **[PHÊ DUYỆT HOÀN THÀNH]**
- **[YÊU CẦU SỬA CHỮA]** (nhập nội dung cần sửa)

### 5.7. Lọc / tìm dự án

Tab **[2] DỰ ÁN** hỗ trợ:
- Tìm theo mã DA, tên dự án, đơn vị, địa điểm.
- Lọc theo trạng thái, loại dự án, nhân sự.
- Lọc nhanh “Chỉ hiện có vướng mắc”.

### 5.8. Lịch hạn nộp

Tab **[4] LỊCH** hiển thị dự án theo ngày hạn nộp. Bấm vào một ngày để xem danh sách dự án đến hạn.

### 5.9. Sao lưu / khôi phục / xóa dữ liệu

- **[XUẤT JSON]**: tải file backup dữ liệu hiện tại.
- **[NHẬP JSON]**: nạp lại dữ liệu từ file backup (ghi đè dữ liệu hiện tại trên server).
- **[XÓA DỮ LIỆU]**: xóa sạch dữ liệu trên server (có xác nhận).

## 6. Mẹo dùng nhanh

- Footer có ô lệnh nhanh: `help`, `dashboard`, `duan`, `nhansu`, `lich`, `new`, `clear`.
- Mở chi tiết dự án bằng nút **[XEM / XỬ LÝ]** ở bảng dự án.
- Link Google Drive trong dự án có thể bấm mở hoặc bấm **[COPY]**.

## 7. Chạy bản desktop (tùy chọn)

Repo vẫn có bản Electron (dùng local). Bản dùng chung nhiều người nên ưu tiên chạy server (`npm run server`).

```bash
npm run desktop
```

## 8. Khắc phục sự cố

- **Không mở được từ máy khác**: kiểm tra máy chủ đang chạy server, đúng IP, cùng mạng LAN, và firewall đã mở port.
- **Báo không tải được dữ liệu từ server**: server có thể đã tắt; chạy lại `npm run server`.
- **Muốn đổi port**: chạy với `PORT=8080 npm run server` (Linux/macOS) hoặc đặt biến môi trường tương ứng trên Windows.
- **Muốn đặt vị trí file DB**: dùng biến môi trường `DB_PATH`.

## Cấu trúc project

```text
.
├── server.js            # Server + API + SQLite (dữ liệu dùng chung)
├── src/index.html       # Giao diện web
├── docs/screenshots/    # Ảnh minh hoạ README
├── main.js              # Electron (tùy chọn)
└── data/ham-pm.db       # Database (tự tạo khi chạy)
```
