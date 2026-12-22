# HAM PM - Hướng dẫn sử dụng (v3.0.3)

HAM PM là ứng dụng web quản lý dự án cho nhóm (vai trò **Sales / Quản lý / Nhân sự**). Ứng dụng chạy trên server nội bộ, dữ liệu lưu chung bằng SQLite nên **mọi người vào cùng link sẽ thấy và cập nhật cùng một dữ liệu**.

- Chạy được trên **Linux / Windows / macOS** (cần Node.js).
- Có các màn hình: Dashboard, Dự án, Nhân sự, Lịch.
- Có xuất/nhập JSON để sao lưu.

## Khởi động nhanh (sửa lỗi “Unable to connect localhost:3000”)

Lỗi `Firefox can’t connect to the server at localhost:3000` nghĩa là **server chưa chạy**.

### Cách 1 (dễ nhất)
- **Windows**: double-click `start-server.bat`
- **Linux/macOS**: chạy `./start-server.sh`

Sau đó mở: http://localhost:3000

### Cách 2 (bằng terminal)
```bash
cd ham-pm
npm.cmd run server
```
Rồi mở: http://localhost:3000

> Không mở trực tiếp `src/index.html` nếu muốn dùng chung dữ liệu. (Nếu mở trực tiếp, app sẽ tự chuyển sang chế độ LOCAL tạm trên máy đó.)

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
./start-server.sh
```

Mở trình duyệt: http://localhost:3000

### Windows (chi tiết)

#### Bước 1: Cài Node.js (bắt buộc)
1. Tải Node.js LTS (khuyến nghị bản 22 LTS): https://nodejs.org/
2. Chạy file cài đặt `.msi` và bấm **Next** (giữ mặc định).
3. Sau khi cài xong, mở **Command Prompt** hoặc **PowerShell** và kiểm tra:

```powershell
node -v
npm -v
```

Nếu hiện số phiên bản (ví dụ `v22.x.x`) là OK.

#### Bước 2: Tải mã nguồn chương trình
**Cách A (khuyến nghị, có Git):**
```powershell
git clone https://github.com/nhatsondinh/ham-pm.git
cd ham-pm
```

**Cách B (không dùng Git):**
1. Vào https://github.com/nhatsondinh/ham-pm
2. Bấm **Code** → **Download ZIP**
3. Giải nén ZIP
4. Mở thư mục `ham-pm` vừa giải nén

#### Bước 3: Chạy chương trình (cách dễ nhất)
1. Trong thư mục `ham-pm`, double-click file **`start-server.bat`**
2. Cửa sổ đen (Command Prompt) sẽ mở và chạy server
3. Mở trình duyệt và vào: **http://localhost:3000**

> Đăng nhập mặc định: `admin` / `H@m123456`

#### Bước 4: Chạy bằng lệnh thủ công (nếu cần)
Mở **PowerShell** tại thư mục `ham-pm`:

```powershell
cd ham-pm
npm run server
```

Hoặc (CMD):

```bat
cd ham-pm
npm run server
```

Sau đó mở: http://localhost:3000

#### Bước 5: Cho máy khác trong mạng LAN truy cập (Windows)
1. Double-click **`start-server-lan.bat`** (hoặc chạy lệnh bên dưới)
2. Lấy IP máy Windows (ví dụ `192.168.1.10`)
3. Máy khác mở: `http://192.168.1.10:3000`

Lệnh thủ công (PowerShell):

```powershell
$env:PORT="3000"; $env:HOST="0.0.0.0"; npm run server
```

Kiểm tra IP nhanh:

```powershell
ipconfig
```

#### Lỗi thường gặp trên Windows
- **`npm`/`node` is not recognized**: Chưa cài Node.js hoặc chưa mở lại terminal sau khi cài → cài Node.js LTS rồi mở lại CMD/PowerShell.
- **`localhost:3000` không vào được**: Server chưa chạy hoặc đã tắt cửa sổ `start-server.bat` → chạy lại `start-server.bat`.
- **Máy khác không vào được bằng IP LAN**: Chưa chạy bản LAN (`start-server-lan.bat`) hoặc Windows Firewall chặn port `3000` → chạy bản LAN và cho phép port 3000 trong Firewall.
- **Báo lỗi đăng nhập / giao diện lạ sau khi cập nhật**: Nhấn `Ctrl + F5` để hard refresh trình duyệt.
- **Muốn tắt server**: Quay lại cửa sổ CMD đang chạy server và nhấn `Ctrl + C`.

## 3. Cho nhiều người cùng dùng (mạng LAN)

Chạy server trên 1 máy chủ (máy luôn bật):

- Windows: chạy `start-server-lan.bat`
- Linux/macOS: chạy `./start-server-lan.sh`

Hoặc lệnh thủ công:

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

- Dữ liệu dự án chung lưu trong file: `data/state.json` (tự tạo khi chạy server).
- Tài khoản/phiên đăng nhập lưu trong: `data/users.json` và `data/sessions.json`.
- Vì dữ liệu nằm trên server, mọi người dùng chung sẽ thấy cùng dữ liệu.
- Nên sao lưu định kỳ bằng nút **[XUẤT JSON]** hoặc copy cả thư mục `data/`.

## Ghi chú phiên bản 3.0.3
- Thêm nút **[XÓA DỮ LIỆU]** chỉ hiển thị cho tài khoản **Admin** (khi dùng chế độ server).
- Thêm phân loại dự án 2 cấp: **Nhóm dịch vụ chính** + **Loại dự án con**.
- Một dự án hoàn thành có thể tính cho **2 người**: **người thực hiện (kỹ thuật)** và **người thực hiện hồ sơ thanh toán**.
- Bảng Nhân sự hiển thị cột **Xong (Thực hiện / Thanh toán)**.

## 5. Hướng dẫn sử dụng

### 5.0. Đăng nhập & phân quyền (mới)
- Mở app qua server: `http://localhost:3000` (hoặc IP LAN) để dùng đăng nhập và dữ liệu dùng chung.
- Tài khoản mặc định: `admin` / `H@m123456`.
- Admin vào tab **NHÂN SỰ** để quản lý tài khoản & phân quyền.
- Một tài khoản có thể có **1 hoặc nhiều vai trò**: Admin / Quản lý / Sales / Nhân viên.
- Khi bấm **[+ THÊM NHÂN SỰ]**:
  - Chọn chức vụ từ dropdown: **Admin / Quản lý / Sales / Nhân viên**
  - Hệ thống tạo tài khoản tự động: **Tên đăng nhập = Mã nhân viên**, **Mật khẩu mặc định = H@m123456**
- Admin có thể **Reset mật khẩu** về mặc định và **Khóa/Mở** tài khoản.
- Mở file HTML trực tiếp (`file://`) vẫn chạy được nhưng là chế độ local (không đăng nhập server).

### 5.1. Chọn vai trò làm việc

Ở thanh trên cùng, chọn vai trò:

- **SALES**: tạo dự án, bổ sung hồ sơ khi bị yêu cầu.
- **QUẢN LÝ**: duyệt/giao việc, kiểm tra, phê duyệt hoàn thành, xử lý vướng mắc.
- **NHÂN SỰ**: cập nhật tiến độ, gửi link Google Drive, báo vướng mắc, gửi kiểm tra.

Khi chọn **NHÂN SỰ**, chọn thêm tên nhân sự ở ô bên cạnh để xem đúng việc của người đó.

### 5.2. Thêm nhân sự (có email + xóa)

1. Vào tab **[3] NHÂN SỰ**.
2. Bấm **[+ THÊM NHÂN SỰ]**.
3. Nhập `Mã nhân viên (tên tài khoản)`, `Họ tên`, `Email nhân sự` (để nhận nhắc việc), chọn `Chức vụ/Vai trò` → **[LƯU & TẠO TÀI KHOẢN]**.

Quản lý/Admin có thể:
- Bấm **[EMAIL]** để cập nhật email nhân sự.
- Bấm **[XÓA]** để xóa nhân sự (các dự án đang giao sẽ chuyển về “Chưa giao”, tài khoản bị khóa).

### 5.3. Tạo dự án mới (mã tự tạo + checklist hồ sơ)

1. Chọn vai trò **SALES** (hoặc bấm **[+ TẠO DỰ ÁN MỚI]** ở tab Dự án).
2. Điền thông tin: Tên dự án, Đơn vị chủ quản, Loại dự án, Địa điểm, Hạn nộp...
3. Ở ô **Hồ sơ yêu cầu**, nhập các sản phẩm/hồ sơ cần nộp, **cách nhau bởi dấu phẩy**.
   - Ví dụ: `ĐKKD, Mẫu sản phẩm, Phiếu kiểm nghiệm, Hồ sơ công bố`
   - Hệ thống sẽ tự tạo **checklist** cho nhân sự tick khi làm xong từng mục.
4. Bấm **[GỬI QUẢN LÝ DUYỆT]**.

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

### 5.4. Quản lý duyệt, kiểm tra, chuyển thanh toán

1. Chọn vai trò **QUẢN LÝ**.
2. Vào Dashboard/Dự án, mở dự án có trạng thái **Chờ duyệt**.
3. Chọn nhân sự thực hiện, nhập ghi chú (nếu có).
4. Bấm:
   - **[DUYỆT & GIAO VIỆC]** để chuyển sang “Đang thực hiện”.
   - **[YÊU CẦU SALES BỔ SUNG]** nếu thiếu hồ sơ.

Sau khi giao việc, hệ thống sẽ hỏi mở email nhắc nhận việc (mailto) tới email nhân sự, **CC `dinhnhatson@huaf.edu.vn`**.

Khi dự án ở trạng thái **“Chờ kiểm tra”**:
- **Đạt** → bấm **[ĐẠT - CHUYỂN HỒ SƠ THANH TOÁN]** và chọn **nhân sự tiếp quản thanh toán/hồ sơ**.
- **Không đạt** → bấm **[KHÔNG ĐẠT - TRẢ NHÂN VIÊN BỔ SUNG]** (hệ thống trả về đúng nhân viên phụ trách để bổ sung).

Quy trình lặp:
`Nhân viên bổ sung -> gửi kiểm tra lại -> Quản lý duyệt lần 2 -> Đạt thì chuyển thanh toán / Không đạt thì trả bổ sung tiếp`.

Khi ở trạng thái **“Chờ thanh toán/hồ sơ”**:
- Nhân sự tiếp quản hoặc Quản lý xác nhận hoàn tất để chuyển **Hoàn thành**.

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

- **`Firefox can’t connect to the server at localhost:3000`**: server chưa chạy. Chạy `start-server.bat` (Windows) hoặc `./start-server.sh` (Linux/macOS), sau đó mở lại `http://localhost:3000`.
- **Không mở được từ máy khác**: kiểm tra máy chủ đang chạy server, đúng IP, cùng mạng LAN, và firewall đã mở port.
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
