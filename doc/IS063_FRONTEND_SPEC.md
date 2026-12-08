# IS063 – ĐẶC TẢ CHỨC NĂNG VÀ API FRONTEND (MVP)

> **Mục đích:** Tài liệu đầu vào để Antigravity đọc và triển khai Frontend cho hệ thống quản lý hồ sơ mở LC nhập khẩu.
>
> **Phạm vi tài liệu:** Chỉ mô tả nghiệp vụ từng màn hình, actor, chức năng, dữ liệu đầu vào/đầu ra và API dự kiến. Antigravity tự quyết định bố cục, màu sắc, typography, component, hiệu ứng và cách tổ chức UI phù hợp. Không lấy tài liệu này làm chỉ dẫn thiết kế giao diện.
>
> **Lưu ý:** Các endpoint và JSON trong tài liệu là **API contract đề xuất cho giai đoạn làm Frontend**, chưa khẳng định Backend đã triển khai. Những nội dung chưa được lược đồ CSDL hiện tại hỗ trợ được đánh dấu `NEEDS_CONFIRMATION`; không tự tạo bảng/cột hoặc tự coi giả định là nghiệp vụ đã chốt.

---

## 1. Phạm vi nghiệp vụ và vai trò

Hệ thống hỗ trợ quy trình tiếp nhận, kiểm tra, thẩm định, phê duyệt và phát hành thư tín dụng nhập khẩu (LC) cho khách hàng doanh nghiệp. Phạm vi MVP của tài liệu này gồm 10 màn hình:

1. Đăng nhập.
2. Dashboard theo vai trò.
3. Danh sách hồ sơ LC.
4. Tạo yêu cầu mở LC.
5. Chi tiết và theo dõi hồ sơ LC.
6. Quản lý chứng từ và bổ sung hồ sơ.
7. Danh sách hồ sơ chờ Trade Ops tiếp nhận.
8. Kiểm tra hồ sơ và chứng từ.
9. Thẩm định điều kiện mở LC.
10. Danh sách và xử lý phê duyệt.

### 1.1. Vai trò

| Vai trò | Phạm vi chức năng chính |
|---|---|
| Khách hàng doanh nghiệp | Tạo/nộp yêu cầu mở LC, tải chứng từ, xem trạng thái, phản hồi yêu cầu bổ sung. Chỉ xem hồ sơ thuộc doanh nghiệp của mình. |
| Nhân viên Trade Ops | Tiếp nhận và xử lý hồ sơ, kiểm tra chứng từ, yêu cầu bổ sung, kiểm tra điều kiện mở LC, lập/hoàn thiện hồ sơ trình duyệt. |
| Nhân viên Tín dụng | Thẩm định tài sản bảo đảm khi hồ sơ có tỷ lệ ký quỹ dưới 100%. |
| Cấp quản lý | Xem hồ sơ được trình duyệt, phê duyệt hoặc từ chối. |
| Quản trị viên | Quản lý quyền truy cập và dữ liệu hệ thống theo quyền được cấp. Phần quản trị chi tiết chưa nằm trong 10 màn hình MVP này. |

**Nguyên tắc phân quyền:** Frontend chỉ hiển thị thao tác phù hợp với vai trò/quyền Backend trả về. Backend phải tự kiểm tra quyền trên từng API; không được dựa vào việc ẩn nút ở Frontend để bảo vệ dữ liệu.

---

## 2. Quy ước API dùng chung

### 2.1. Base URL và xác thực

- API prefix đề xuất: `/api/v1`.
- Các endpoint bên dưới được viết tương đối so với prefix này.
- API cần đăng nhập gửi header:
  - `Authorization: Bearer <accessToken>`
  - `Accept: application/json`
- API JSON gửi thêm `Content-Type: application/json`.
- API tải file dùng `multipart/form-data`; trình duyệt tự tạo boundary, Frontend không tự gán boundary.
- Không lưu mật khẩu dạng rõ trong ứng dụng. Token phải được xử lý theo cơ chế bảo mật phù hợp với phương án xác thực mà Backend thống nhất.

**NEEDS_CONFIRMATION – xác thực:** Lược đồ 19 bảng hiện tại không có bảng tài khoản/đăng nhập. Chưa xác định hệ thống dùng bảng tài khoản riêng, dịch vụ xác thực bên ngoài hay cơ chế khác. Vì vậy API đăng nhập và cấu trúc token phải được thống nhất với Backend. Trong giai đoạn UI, có thể dùng mock login theo 5 vai trò; không tự tạo bảng `TAIKHOAN` hoặc khẳng định bảng này đã tồn tại.

### 2.2. Quy ước dữ liệu

- Tên thuộc tính JSON dùng `camelCase`; Backend ánh xạ về đúng tên cột trong CSDL.
- ID được xem là giá trị opaque; Frontend không tự giả định ID là UUID hay số nguyên.
- Ngày không có thời gian dùng `YYYY-MM-DD`.
- Ngày giờ dùng ISO 8601, ví dụ `2026-12-08T09:30:00+07:00`.
- Số tiền truyền bằng kiểu number, kèm `currency`/`loaiTien`; không gửi số tiền đã định dạng có dấu phân cách.
- Không tự đặt tên hoặc giá trị trạng thái nghiệp vụ. Lấy danh mục từ API danh mục trạng thái và hiển thị `tenTrangThai` do Backend trả về.
- Các thuộc tính JSON tương ứng với CSDL phải giữ đúng ý nghĩa cột; không đổi nghĩa để tiện làm UI.

### 2.3. Cấu trúc response đề xuất

Response thành công dạng object:

```json
{
  "data": {},
  "message": "Thành công"
}
```

Response danh sách:

```json
{
  "data": {
    "items": [],
    "page": 1,
    "size": 20,
    "totalItems": 0,
    "totalPages": 0
  },
  "message": "Thành công"
}
```

Response lỗi:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Dữ liệu gửi lên không hợp lệ",
    "fieldErrors": {
      "soTienDeNghi": "Số tiền đề nghị không hợp lệ"
    }
  }
}
```

Các mã lỗi trên là quy ước đề xuất, cần Backend xác nhận và sử dụng thống nhất. Frontend không phụ thuộc hoàn toàn vào nội dung message; dùng `code` để xử lý và dùng `fieldErrors` để hiển thị lỗi tại trường tương ứng.

### 2.4. HTTP status đề xuất

| HTTP | Ý nghĩa | Hành vi Frontend |
|---|---|---|
| `200` | Đọc/cập nhật thành công | Hiển thị dữ liệu mới. |
| `201` | Tạo mới thành công | Lấy ID trả về và điều hướng đến chi tiết khi phù hợp. |
| `400` | Request sai định dạng/tham số | Hiển thị lỗi tổng quát phù hợp. |
| `401` | Chưa đăng nhập/token không hợp lệ | Yêu cầu đăng nhập lại. |
| `403` | Không có quyền | Hiển thị thông báo không có quyền; không tự thử endpoint khác để vượt quyền. |
| `404` | Không tìm thấy hồ sơ/tài nguyên | Hiển thị trạng thái không tìm thấy. |
| `409` | Xung đột trạng thái hoặc thao tác không hợp lệ theo luồng | Giữ dữ liệu người dùng đã nhập và hiển thị lý do Backend trả về. |
| `422` | Dữ liệu không đạt quy tắc nghiệp vụ | Hiển thị `fieldErrors` hoặc thông báo nghiệp vụ. |
| `500` | Lỗi hệ thống | Hiển thị lỗi chung, cho phép thử lại; không xóa dữ liệu form. |

### 2.5. API danh mục dùng chung

| Method | Endpoint đề xuất | Mục đích | Nguồn dữ liệu |
|---|---|---|---|
| `GET` | `/reference-data/lc-types` | Danh sách loại LC | `LOAILC` |
| `GET` | `/reference-data/document-types` | Danh mục loại chứng từ, gồm nhóm và điều kiện áp dụng | `LOAICHUNGTU` |
| `GET` | `/reference-data/statuses` | Danh mục trạng thái; có thể lọc theo `nhomTrangThai` | `TRANGTHAI` |
| `GET` | `/reference-data/banks` | Danh sách ngân hàng liên quan | `NGANHANGLIENQUAN` |
| `GET` | `/reference-data/beneficiaries?keyword=` | Tìm bên thụ hưởng | `BENTHUHUONG` |
| `GET` | `/me` | Thông tin người đang đăng nhập và quyền hiện có | `NHANVIEN`, `BOPHAN`, `VAITRO` hoặc hồ sơ khách hàng tương ứng; liên kết tài khoản cần Backend xác nhận |
| `GET` | `/me/customer-profile` | Hồ sơ doanh nghiệp gắn với tài khoản khách hàng | `KHACHHANGDN`; liên kết tài khoản cần Backend xác nhận |
| `GET` | `/me/credit-limits` | Hạn mức còn hiệu lực của doanh nghiệp đang đăng nhập | `HANMUC` |

Không phải màn hình nào cũng cần gọi tất cả API danh mục. Chỉ tải danh mục cần thiết cho màn hình đang mở.

---

# 3. Đặc tả 10 màn hình MVP

## Màn hình 01 – Đăng nhập

**Screen ID:** `IS063-AUTH-01`  
**Actor:** Khách hàng doanh nghiệp, Trade Ops, Tín dụng, Cấp quản lý, Quản trị viên.  
**Mục đích:** Xác thực người dùng và xác định vai trò/quyền để điều hướng vào khu vực chức năng tương ứng.

### Chức năng

- Nhập tên đăng nhập/email và mật khẩu.
- Gửi yêu cầu đăng nhập.
- Thông báo khi thông tin đăng nhập sai hoặc tài khoản không được phép truy cập.
- Lấy thông tin người dùng và danh sách quyền sau khi đăng nhập.
- Đăng xuất và xóa trạng thái phiên ở Frontend.

### Input

| Trường | Kiểu | Bắt buộc | Ghi chú |
|---|---|---:|---|
| `usernameOrEmail` | string | Có | Định danh đăng nhập; Backend cần xác nhận dùng username, email hay cả hai. |
| `password` | string | Có | Không ghi log hoặc lưu dạng rõ. |

### API

**Đăng nhập – `POST /auth/login` (`NEEDS_CONFIRMATION`)**

Request đề xuất:

```json
{
  "usernameOrEmail": "user@example.com",
  "password": "********"
}
```

Response đề xuất:

```json
{
  "data": {
    "accessToken": "<token>",
    "tokenType": "Bearer",
    "expiresAt": "2026-12-08T18:00:00+07:00",
    "user": {
      "userId": "<id>",
      "displayName": "Nguyen Van A",
      "roleId": "<maVaiTro>",
      "roleName": "Trade Ops",
      "permissions": ["LC_VIEW", "LC_RECEIVE"]
    }
  }
}
```

**Lấy phiên hiện tại – `GET /me`**: trả về người dùng, vai trò và quyền hiện tại.  
**Đăng xuất – `POST /auth/logout` (`NEEDS_CONFIRMATION`)**: chỉ triển khai khi Backend có cơ chế thu hồi phiên/token; nếu token stateless thì Frontend xóa phiên theo hướng dẫn Backend.

### Output

- Trạng thái đăng nhập.
- Thông tin người dùng, vai trò và quyền.
- Điều hướng tới dashboard phù hợp vai trò.

### CSDL liên quan và giới hạn

- Thông tin nhân viên: `NHANVIEN`, `BOPHAN`, `VAITRO`.
- Thông tin doanh nghiệp: `KHACHHANGDN`.
- **Chưa có bảng tài khoản và quan hệ tài khoản–nhân viên/khách hàng trong lược đồ được cung cấp.** Backend phải xác nhận phương án xác thực và liên kết định danh.

---

## Màn hình 02 – Dashboard theo vai trò

**Screen ID:** `IS063-DASH-02`  
**Actor:** Tất cả vai trò đã đăng nhập.  
**Mục đích:** Cung cấp tổng quan hồ sơ và các công việc cần xử lý theo quyền của người dùng.

### Chức năng

- Hiển thị số lượng hồ sơ theo trạng thái phù hợp với vai trò.
- Hiển thị số hồ sơ cần người dùng xử lý.
- Hiển thị các hồ sơ mới/cập nhật gần đây.
- Cho phép mở nhanh hồ sơ từ danh sách tổng quan.
- Dashboard khách hàng chỉ thống kê hồ sơ của doanh nghiệp đang đăng nhập.
- Dashboard nội bộ chỉ thống kê phạm vi hồ sơ người dùng được phép xem.

### API

**`GET /dashboard/summary`**

Query đề xuất:

- `fromDate` (optional): ngày bắt đầu.
- `toDate` (optional): ngày kết thúc.

Response đề xuất:

```json
{
  "data": {
    "summary": {
      "totalCases": 25,
      "waitingForProcessing": 6,
      "waitingForSupplement": 3,
      "waitingForApproval": 2,
      "completed": 8
    },
    "recentCases": [
      {
        "maHoSoLC": "<id>",
        "tenDoanhNghiep": "Cong ty ABC",
        "soTienDeNghi": 500000000,
        "loaiTien": "USD",
        "tenLoaiLC": "L/C không hủy ngang",
        "tenTrangThai": "Đang kiểm tra",
        "ngayCapNhat": "2026-12-08T09:30:00+07:00"
      }
    ]
  }
}
```

Các trường thống kê phải được Backend tính theo vai trò, phạm vi truy cập và trạng thái thực tế. Số liệu trên chỉ là ví dụ cấu trúc, không phải số liệu thật.

### Output

- Các số liệu tổng hợp.
- Danh sách hồ sơ gần đây.
- Khi chọn một hồ sơ, mở màn hình chi tiết `IS063-CASE-05`.

### CSDL liên quan

`HOSOLC`, `TRANGTHAI`, `KHACHHANGDN`, `LOAILC`, `LICHSUXULY`, `YEUCAUBOSUNG`, `PHEDUYET`, `KYQUY`, `PHIMOLC`, `THUTINDUNG`.

**Lưu ý:** Lược đồ hiện tại chưa có bảng thông báo riêng. Không tự tạo hộp thư thông báo hoặc API `/notifications` như một chức năng đã được hỗ trợ. Nếu cần thông báo đẩy/thông báo đã đọc, phải xác nhận và bổ sung thiết kế dữ liệu riêng.

---

## Màn hình 03 – Danh sách hồ sơ LC

**Screen ID:** `IS063-CASE-LIST-03`  
**Actor:** Khách hàng doanh nghiệp, Trade Ops, Tín dụng, Cấp quản lý; Quản trị viên theo quyền được cấp.  
**Mục đích:** Tra cứu hồ sơ LC trong phạm vi người dùng được phép truy cập.

### Chức năng

- Xem danh sách hồ sơ.
- Tìm theo mã hồ sơ, tên doanh nghiệp, số hợp đồng hoặc thông tin bên thụ hưởng.
- Lọc theo trạng thái, loại LC, khoảng ngày tạo/ngày nộp.
- Phân trang và sắp xếp danh sách.
- Mở chi tiết hồ sơ.
- Khách hàng chỉ xem hồ sơ của doanh nghiệp mình.
- Nhân viên xem hồ sơ theo phạm vi/phân công; không được mặc định xem toàn bộ nếu không có quyền.

### API

**`GET /lc-applications`**

Query đề xuất:

| Query | Kiểu | Ý nghĩa |
|---|---|---|
| `keyword` | string | Từ khóa tìm kiếm. |
| `statusId` | ID | Mã trạng thái trong `TRANGTHAI`. |
| `lcTypeId` | ID | Mã loại LC trong `LOAILC`. |
| `fromDate` | date | Ngày bắt đầu lọc. |
| `toDate` | date | Ngày kết thúc lọc. |
| `page` | integer | Trang, bắt đầu từ 1. |
| `size` | integer | Số dòng/trang. |
| `sort` | string | Trường và chiều sắp xếp được Backend hỗ trợ. |

Response đề xuất:

```json
{
  "data": {
    "items": [
      {
        "maHoSoLC": "<id>",
        "tenDoanhNghiep": "Cong ty ABC",
        "tenBenThuHuong": "Supplier XYZ",
        "tenLoaiLC": "L/C không hủy ngang",
        "soTienDeNghi": 500000000,
        "loaiTien": "USD",
        "tenTrangThai": "Đang kiểm tra",
        "ngayTao": "2026-12-01T10:00:00+07:00",
        "ngayNop": "2026-12-02T09:00:00+07:00",
        "nhanVienPhuTrach": "Nguyen Van B"
      }
    ],
    "page": 1,
    "size": 20,
    "totalItems": 1,
    "totalPages": 1
  }
}
```

### Output

Danh sách hồ sơ và thông tin tóm tắt đủ để người dùng chọn mở chi tiết.

### CSDL liên quan

- Bảng chính: `HOSOLC`.
- Bảng kết hợp để hiển thị: `KHACHHANGDN`, `BENTHUHUONG`, `LOAILC`, `TRANGTHAI`, `NHANVIEN`.

---

## Màn hình 04 – Tạo yêu cầu mở LC

**Screen ID:** `IS063-CASE-CREATE-04`  
**Actor:** Khách hàng doanh nghiệp.  
**Mục đích:** Khách hàng lập hồ sơ yêu cầu mở LC và lưu nháp trước khi nộp ngân hàng.

### Chức năng

- Lấy thông tin doanh nghiệp đang đăng nhập.
- Chọn bên thụ hưởng.
- Chọn loại LC.
- Chọn hạn mức còn hiệu lực nếu nghiệp vụ yêu cầu gắn hồ sơ với một hạn mức cụ thể.
- Nhập thông tin hợp đồng ngoại thương và hàng hóa.
- Nhập số tiền đề nghị, loại tiền và tỷ lệ ký quỹ đề nghị.
- Nhập ghi chú.
- Lưu hồ sơ nháp.
- Chuyển sang quản lý chứng từ để tải các file cần thiết.
- Nộp hồ sơ sau khi hoàn thành thông tin và chứng từ bắt buộc.

### Dữ liệu đầu vào

| JSON field | Kiểu | Bắt buộc | CSDL/ghi chú |
|---|---|---:|---|
| `maBTH` | ID | Có | `HOSOLC.MaBTH`; chọn từ `BENTHUHUONG`. |
| `maLoaiLC` | ID | Có | `HOSOLC.MaLoaiLC`; chọn từ `LOAILC`. |
| `maHanMuc` | ID/null | Chưa xác nhận | `HOSOLC.MaHanMuc`; cần Backend xác nhận có bắt buộc và cách chọn hạn mức. |
| `soHopDongNgoaiThuong` | string | Theo nghiệp vụ | `HOSOLC.SoHopDongNgoaiThuong`. |
| `ngayKyHopDong` | date | Theo nghiệp vụ | `HOSOLC.NgayKyHopDong`. |
| `mucDichNhapKhau` | string | Có | `HOSOLC.MucDichNhapKhau`. |
| `moTaHangHoa` | string | Có | `HOSOLC.MoTaHangHoa`. |
| `soTienDeNghi` | number | Có | `HOSOLC.SoTienDeNghi`; phải lớn hơn 0. |
| `loaiTien` | string | Có | `HOSOLC.LoaiTien`; danh mục tiền tệ cần Backend xác nhận. |
| `tyLeKyQuyDeNghi` | number | Có | `HOSOLC.TyLeKyQuyDeNghi`; miền giá trị và số chữ số thập phân cần Backend xác nhận. |
| `ghiChu` | string/null | Không | `HOSOLC.GhiChu`. |

`maKHDN`, `maTrangThai`, `maNVPhuTrach`, `ngayTao`, `ngayNop` không nên để Frontend tự gán khi tạo hồ sơ khách hàng. Backend lấy doanh nghiệp/người dùng từ phiên đăng nhập, tự gán thời điểm và trạng thái nháp theo cấu hình quy trình. `maNVPhuTrach` được xác định theo quy trình tiếp nhận/phân công.

### API

**Lấy dữ liệu form:**

- `GET /me/customer-profile`
- `GET /reference-data/lc-types`
- `GET /reference-data/beneficiaries?keyword=`
- `GET /me/credit-limits`
- `GET /reference-data/document-types`

**Tạo hồ sơ nháp – `POST /lc-applications`**

Request ví dụ:

```json
{
  "maBTH": "<maBTH>",
  "maLoaiLC": "<maLoaiLC>",
  "maHanMuc": "<maHanMuc>",
  "soHopDongNgoaiThuong": "HDNT-2026-001",
  "ngayKyHopDong": "2026-11-20",
  "mucDichNhapKhau": "Nhập khẩu máy móc",
  "moTaHangHoa": "Máy móc và linh kiện theo hợp đồng ngoại thương",
  "soTienDeNghi": 500000000,
  "loaiTien": "USD",
  "tyLeKyQuyDeNghi": 100,
  "ghiChu": "Ghi chú của khách hàng"
}
```

Response đề xuất: trả về `maHoSoLC`, thông tin hồ sơ vừa tạo và trạng thái hiện tại.

**Nộp hồ sơ – `POST /lc-applications/{maHoSoLC}/submit`**

Request có thể không cần body. Backend kiểm tra các trường và loại chứng từ bắt buộc trước khi chuyển trạng thái và ghi `NgayNop`.

### Output

- ID hồ sơ vừa tạo.
- Trạng thái lưu nháp hoặc nộp thành công.
- Danh sách lỗi kiểm tra nếu chưa đủ điều kiện nộp.

### CSDL liên quan

`HOSOLC`, `KHACHHANGDN`, `BENTHUHUONG`, `LOAILC`, `HANMUC`, `LOAICHUNGTU`, `TRANGTHAI`, `LICHSUXULY`.

---

## Màn hình 05 – Chi tiết và theo dõi hồ sơ LC

**Screen ID:** `IS063-CASE-DETAIL-05`  
**Actor:** Khách hàng doanh nghiệp, Trade Ops, Tín dụng, Cấp quản lý; Quản trị viên theo quyền.  
**Mục đích:** Xem toàn bộ thông tin hồ sơ, chứng từ, yêu cầu bổ sung, lịch sử xử lý và kết quả liên quan.

### Chức năng

- Xem thông tin hồ sơ và hợp đồng ngoại thương.
- Xem doanh nghiệp, bên thụ hưởng, loại LC, hạn mức được gắn, số tiền và tỷ lệ ký quỹ đề nghị.
- Xem trạng thái hiện tại.
- Xem lịch sử xử lý theo thời gian: ai thực hiện, hành động, nội dung, trạng thái trước/sau.
- Xem danh sách chứng từ đã tải lên và kết quả kiểm tra.
- Xem yêu cầu bổ sung, hạn bổ sung, phản hồi và trạng thái phản hồi.
- Xem thông tin ký quỹ, phí, kết quả phê duyệt và LC đã phát hành nếu dữ liệu đã tồn tại.
- Chỉ hiển thị các nút thao tác khi vai trò, quyền và trạng thái hồ sơ cho phép.

### API

**`GET /lc-applications/{maHoSoLC}`**

Response đề xuất gom dữ liệu liên quan:

```json
{
  "data": {
    "application": {
      "maHoSoLC": "<id>",
      "tenDoanhNghiep": "Cong ty ABC",
      "tenBenThuHuong": "Supplier XYZ",
      "tenLoaiLC": "L/C không hủy ngang",
      "tenTrangThai": "Đang kiểm tra",
      "soHopDongNgoaiThuong": "HDNT-2026-001",
      "ngayKyHopDong": "2026-11-20",
      "mucDichNhapKhau": "Nhập khẩu máy móc",
      "moTaHangHoa": "Máy móc và linh kiện",
      "soTienDeNghi": 500000000,
      "loaiTien": "USD",
      "tyLeKyQuyDeNghi": 100,
      "ngayTao": "2026-12-01T10:00:00+07:00",
      "ngayNop": "2026-12-02T09:00:00+07:00",
      "ghiChu": null
    },
    "documents": [],
    "supplementRequests": [],
    "history": [],
    "approvals": [],
    "deposits": [],
    "fees": [],
    "letterOfCredit": null
  }
}
```

Các mảng có thể rỗng nếu chưa phát sinh dữ liệu. `letterOfCredit` là `null` nếu chưa có bản ghi trong `THUTINDUNG`.

Có thể tách API khi cần tải riêng:

- `GET /lc-applications/{maHoSoLC}/history`
- `GET /lc-applications/{maHoSoLC}/documents`
- `GET /lc-applications/{maHoSoLC}/supplement-requests`

### Output

Thông tin hồ sơ đầy đủ và timeline xử lý. Người dùng có thể đi đến màn hình bổ sung chứng từ hoặc nghiệp vụ được phép từ hồ sơ này.

### CSDL liên quan

`HOSOLC`, `KHACHHANGDN`, `BENTHUHUONG`, `LOAILC`, `HANMUC`, `TRANGTHAI`, `CHUNGTU`, `YEUCAUBOSUNG`, `LICHSUXULY`, `PHEDUYET`, `KYQUY`, `PHIMOLC`, `THUTINDUNG`, `THAMGIANNGANHANGLC`.

---

## Màn hình 06 – Quản lý chứng từ và bổ sung hồ sơ

**Screen ID:** `IS063-DOCUMENTS-06`  
**Actor:** Khách hàng doanh nghiệp; Trade Ops xem và kiểm tra theo quyền.  
**Mục đích:** Quản lý file trong hồ sơ mở LC và cho phép khách hàng phản hồi yêu cầu bổ sung.

### Chức năng

- Xem danh sách loại chứng từ cần nộp theo hồ sơ.
- Xem chứng từ đã tải lên, tên file, loại chứng từ, phiên bản, ngày tải và kết quả kiểm tra.
- Tải file chứng từ mới lên hồ sơ.
- Tải xuống/xem file đã tải lên nếu được cấp quyền.
- Xem yêu cầu bổ sung, nội dung và hạn bổ sung.
- Nhập nội dung phản hồi yêu cầu bổ sung.
- Tải các chứng từ bổ sung rồi gửi phản hồi.
- Không cho khách hàng sửa kết quả kiểm tra do nhân viên ngân hàng ghi nhận.

### API

**Lấy chứng từ:** `GET /lc-applications/{maHoSoLC}/documents`

**Tải chứng từ – `POST /lc-applications/{maHoSoLC}/documents`**

`multipart/form-data` đề xuất:

| Part | Kiểu | Bắt buộc | Ý nghĩa |
|---|---|---:|---|
| `file` | File | Có | Nội dung file thật. |
| `maLoaiChungTu` | ID | Có | Loại chứng từ trong `LOAICHUNGTU`. |
| `soHieuChungTu` | string | Không | Số hiệu chứng từ nếu có. |
| `tenChungTu` | string | Không | Tên hiển thị; Backend có thể lấy từ tên file nếu không gửi. |
| `ghiChu` | string | Không | Ghi chú. |

Backend lưu file tại nơi lưu trữ phù hợp và lưu metadata vào `CHUNGTU`; `DuongDanLuuTru` phải là đường dẫn/khóa lưu trữ do Backend quản lý, không phải đường dẫn máy cục bộ của người dùng.

Metadata response đề xuất gồm: `maChungTu`, `maHoSoLC`, `maLoaiChungTu`, `soHieuChungTu`, `tenChungTu`, `tenFile`, `dinhDangFile`, `dungLuongFile`, `ngayTaiLen`, `phienBan`, `trangThaiKiemTra`, `ketQuaKiemTra`, `ghiChu`.

**Lấy yêu cầu bổ sung:** `GET /lc-applications/{maHoSoLC}/supplement-requests`

**Phản hồi yêu cầu bổ sung – `POST /lc-applications/{maHoSoLC}/supplement-requests/{maYeuCauBS}/response`**

Request:

```json
{
  "noiDungPhanHoi": "Doanh nghiệp đã bổ sung chứng từ theo yêu cầu."
}
```

Backend tự ghi `NgayPhanHoi` và `TrangThaiPhanHoi` theo kết quả tiếp nhận. File bổ sung phải được upload qua API documents trước hoặc trong cùng quy trình gửi phản hồi theo hợp đồng Backend thống nhất.

**Xóa/thay thế file:** `NEEDS_CONFIRMATION`. Lược đồ hiện tại không có cột xóa mềm hoặc trạng thái hủy chứng từ được mô tả rõ. Không tự triển khai xóa vĩnh viễn; cần xác định quy tắc phiên bản và lưu vết trước khi bật chức năng.

### Output

- Danh sách chứng từ và trạng thái kiểm tra.
- Metadata của file vừa tải lên.
- Trạng thái phản hồi yêu cầu bổ sung.

### CSDL liên quan

`CHUNGTU`, `LOAICHUNGTU`, `YEUCAUBOSUNG`, `HOSOLC`, `LICHSUXULY`.

**Phân biệt bắt buộc:** `CHUNGTU` là file khách hàng/ngân hàng quản lý trong hồ sơ xin mở LC. Trường `THUTINDUNG.ChungTuYeuCau` là danh sách chứng từ mà người thụ hưởng phải xuất trình theo điều kiện của LC đã phát hành; hai nội dung này không phải một.

---

## Màn hình 07 – Danh sách hồ sơ chờ Trade Ops tiếp nhận

**Screen ID:** `IS063-TRADE-INBOX-07`  
**Actor:** Nhân viên Trade Ops; Quản trị viên nếu có quyền điều phối.  
**Mục đích:** Hiển thị hồ sơ đã nộp và đang chờ bộ phận Trade Ops tiếp nhận/phân công.

### Chức năng

- Xem danh sách hồ sơ chờ tiếp nhận.
- Tìm kiếm theo mã hồ sơ, doanh nghiệp, bên thụ hưởng.
- Lọc theo trạng thái và ngày nộp.
- Xem nhanh thông tin hồ sơ trước khi nhận.
- Tiếp nhận hồ sơ và gắn nhân viên phụ trách theo cơ chế được Backend cho phép.
- Không cho vai trò Tín dụng hoặc khách hàng thực hiện thao tác tiếp nhận Trade Ops.

### API

**`GET /trade-ops/inbox`**

Query đề xuất: `keyword`, `statusId`, `fromDate`, `toDate`, `page`, `size`.

Response dùng cấu trúc danh sách chuẩn, mỗi item có tối thiểu:

- `maHoSoLC`
- `tenDoanhNghiep`
- `tenBenThuHuong`
- `soTienDeNghi`, `loaiTien`
- `tenLoaiLC`
- `tenTrangThai`
- `ngayNop`
- `nhanVienPhuTrach` nếu đã được phân công.

**Tiếp nhận hồ sơ – `POST /trade-ops/lc-applications/{maHoSoLC}/receive`**

Request đề xuất:

```json
{
  "ghiChu": "Tiếp nhận để kiểm tra hồ sơ."
}
```

Backend xác định nhân viên đang đăng nhập, cập nhật `HOSOLC.MaNVPhuTrach` theo quy tắc phân công và ghi sự kiện vào `LICHSUXULY`. Nếu nghiệp vụ yêu cầu quản lý phân công một nhân viên khác, cần API phân công riêng và quyền riêng; không suy ra từ API tiếp nhận.

### Output

- Danh sách hồ sơ chờ tiếp nhận.
- Kết quả tiếp nhận và nhân viên phụ trách được Backend xác nhận.
- Sau khi nhận, mở hồ sơ ở màn hình chi tiết/kiểm tra chứng từ.

### CSDL liên quan

`HOSOLC`, `NHANVIEN`, `BOPHAN`, `VAITRO`, `TRANGTHAI`, `LICHSUXULY`, `KHACHHANGDN`, `BENTHUHUONG`.

**NEEDS_CONFIRMATION:** Lược đồ không nêu rõ `HOSOLC.MaNVPhuTrach` có cho phép `NULL` hay không và quy tắc phân công hồ sơ. Backend cần xác nhận trước khi chốt hành vi tiếp nhận.

---

## Màn hình 08 – Kiểm tra hồ sơ và chứng từ

**Screen ID:** `IS063-DOCUMENT-REVIEW-08`  
**Actor:** Nhân viên Trade Ops.  
**Mục đích:** Kiểm tra tính đầy đủ, hợp lệ và sự thống nhất của hồ sơ/chứng từ khách hàng gửi.

### Chức năng

- Xem thông tin hồ sơ và toàn bộ chứng từ đính kèm.
- Mở/xem hoặc tải file để đối chiếu.
- Ghi kết quả kiểm tra cho từng chứng từ.
- Ghi nhận chứng từ hợp lệ/không hợp lệ và nội dung cần sửa/bổ sung.
- Tạo yêu cầu bổ sung khi hồ sơ thiếu hoặc không hợp lệ.
- Xác nhận kết quả kiểm tra hồ sơ khi đã hoàn tất.
- Lưu lịch sử thao tác và người thực hiện.

### API

**Lấy hồ sơ và chứng từ:**

- `GET /lc-applications/{maHoSoLC}`
- `GET /lc-applications/{maHoSoLC}/documents`

**Cập nhật kết quả kiểm tra chứng từ – `PATCH /documents/{maChungTu}/review`**

Request:

```json
{
  "trangThaiKiemTra": "<giá trị trạng thái đã thống nhất>",
  "ketQuaKiemTra": "Thông tin trên chứng từ phù hợp với hợp đồng ngoại thương.",
  "ghiChu": "Không có sai lệch cần bổ sung."
}
```

Ánh xạ lần lượt tới `CHUNGTU.TrangThaiKiemTra`, `CHUNGTU.KetQuaKiemTra`, `CHUNGTU.GhiChu`. Các giá trị hợp lệ của `TrangThaiKiemTra` hiện chưa được cung cấp; Backend phải công bố danh mục/enum, Frontend không tự đặt giá trị lưu CSDL.

**Tạo yêu cầu bổ sung – `POST /lc-applications/{maHoSoLC}/supplement-requests`**

Request:

```json
{
  "noiDungYeuCau": "Đề nghị bổ sung bản dịch chứng từ ...",
  "hanBoSung": "2026-12-15"
}
```

Backend tự lấy `MaNV`, `NgayYeuCau`, khởi tạo `TrangThaiPhanHoi` và ghi lịch sử. API tạo yêu cầu bổ sung phải cập nhật trạng thái hồ sơ phù hợp trong một transaction nếu quy trình yêu cầu.

**Ghi nhận kết quả kiểm tra tổng thể – `POST /lc-applications/{maHoSoLC}/document-check`**

Request đề xuất:

```json
{
  "ketQua": "PASS",
  "noiDung": "Hồ sơ và chứng từ đã được kiểm tra, đủ điều kiện chuyển bước tiếp theo."
}
```

`ketQua` là mã API đề xuất, cần Backend xác nhận. Lược đồ hiện tại không có bảng riêng cho kết quả kiểm tra tổng thể; tạm thời có thể ghi sự kiện/nội dung vào `LICHSUXULY` nếu Backend chấp nhận. Không tạo cột hoặc bảng mới một cách âm thầm.

### Output

- Kết quả kiểm tra từng chứng từ.
- Yêu cầu bổ sung vừa tạo, nếu có.
- Kết quả kiểm tra tổng thể và trạng thái hồ sơ mới.

### CSDL liên quan

`CHUNGTU`, `LOAICHUNGTU`, `YEUCAUBOSUNG`, `HOSOLC`, `TRANGTHAI`, `LICHSUXULY`, `NHANVIEN`.

---

## Màn hình 09 – Thẩm định điều kiện mở LC

**Screen ID:** `IS063-CONDITION-REVIEW-09`  
**Actor:** Nhân viên Trade Ops; Nhân viên Tín dụng trong trường hợp cần thẩm định tài sản bảo đảm.  
**Mục đích:** Kiểm tra hạn mức tín dụng, tỷ lệ ký quỹ và điều kiện mở LC; kích hoạt thẩm định tài sản bảo đảm khi tỷ lệ ký quỹ dưới 100%.

### Chức năng của Trade Ops

- Xem số tiền đề nghị mở LC và loại tiền.
- Xem hạn mức tín dụng gắn với hồ sơ, số tiền hạn mức, loại tiền, thời hạn hiệu lực và điều kiện ký quỹ.
- Kiểm tra hồ sơ có nằm trong hạn mức và hạn mức còn hiệu lực hay không.
- Kiểm tra tỷ lệ ký quỹ đề nghị.
- Kiểm tra điều kiện mở LC và các thông tin liên quan.
- Ghi nhận kết quả kiểm tra và nhận xét.
- Chuyển bước tiếp theo hoặc yêu cầu xử lý theo kết quả.

### Chức năng của Tín dụng

- Chỉ phát sinh khi tỷ lệ ký quỹ đề nghị dưới 100% theo quy trình nghiệp vụ đã nêu.
- Xem hồ sơ và các chứng từ liên quan đến tài sản bảo đảm.
- Ghi nhận kết quả thẩm định và nhận xét.
- Chuyển kết quả về quy trình xử lý hồ sơ.

### API

**Lấy dữ liệu điều kiện mở LC – `GET /lc-applications/{maHoSoLC}/opening-conditions`**

Response đề xuất gồm:

```json
{
  "data": {
    "application": {
      "maHoSoLC": "<id>",
      "soTienDeNghi": 500000000,
      "loaiTien": "USD",
      "tyLeKyQuyDeNghi": 80
    },
    "creditLimit": {
      "maHanMuc": "<id>",
      "soTienHanMuc": 1000000000,
      "loaiTien": "USD",
      "ngayHieuLuc": "2026-01-01",
      "ngayHetHan": "2026-12-31",
      "dieuKienKyQuy": "Theo thỏa thuận hạn mức",
      "trangThaiHanMuc": "Đang hiệu lực"
    },
    "collateralAssessmentRequired": true
  }
}
```

`collateralAssessmentRequired` được Backend tính theo tỷ lệ ký quỹ và quy tắc đã xác nhận; không để Frontend tự quyết định phân quyền thẩm định.

**Ghi nhận kết quả kiểm tra điều kiện – `POST /lc-applications/{maHoSoLC}/condition-assessments`**

Request đề xuất:

```json
{
  "ketQua": "PASS",
  "noiDung": "Hạn mức còn hiệu lực, số tiền đề nghị phù hợp và điều kiện ký quỹ đạt yêu cầu."
}
```

**NEEDS_CONFIRMATION – lưu kết quả thẩm định:** Lược đồ 19 bảng chưa có bảng riêng cho kết quả thẩm định điều kiện hoặc kết quả thẩm định tài sản bảo đảm. `LICHSUXULY` có thể lưu `HanhDong` và `NoiDung` dạng lịch sử/nội dung tự do, nhưng không thay thế được dữ liệu thẩm định có cấu trúc. Backend cần xác nhận một trong hai hướng: (1) chấp nhận lưu kết quả tóm tắt trong `LICHSUXULY`; hoặc (2) thống nhất bổ sung bảng nghiệp vụ riêng. Không tự tạo các trường như giá trị tài sản, tỷ lệ bảo đảm, kết luận định giá nếu chưa có yêu cầu và thiết kế CSDL.

Nếu kết quả thẩm định cần được lưu vào `LICHSUXULY`, Backend có thể cung cấp một endpoint chung với `ketQua` và `noiDung`; dữ liệu nhân viên và thời gian do Backend tự lấy.

### Quy tắc nghiệp vụ

- Tỷ lệ ký quỹ bằng 100%: bỏ qua bước thẩm định tài sản bảo đảm.
- Tỷ lệ ký quỹ dưới 100%: yêu cầu vai trò Tín dụng thực hiện thẩm định tài sản bảo đảm.
- Kết quả không đạt: hồ sơ không được chuyển sang bước phê duyệt như trường hợp đạt; trạng thái xử lý cụ thể lấy theo cấu hình `TRANGTHAI`.
- Kiểm tra hạn mức phải xét số tiền, loại tiền, ngày hiệu lực, ngày hết hạn, trạng thái và điều kiện ký quỹ của `HANMUC`.

### Output

- Thông tin hạn mức và điều kiện mở LC.
- Kết quả kiểm tra của Trade Ops.
- Có/không cần thẩm định tài sản bảo đảm.
- Kết quả và nội dung thẩm định của Tín dụng nếu phát sinh.

### CSDL liên quan

`HOSOLC`, `HANMUC`, `CHUNGTU`, `LOAICHUNGTU`, `LICHSUXULY`, `NHANVIEN`, `TRANGTHAI`.

---

## Màn hình 10 – Danh sách và xử lý phê duyệt

**Screen ID:** `IS063-APPROVAL-10`  
**Actor:** Cấp quản lý.  
**Mục đích:** Xem các hồ sơ được trình và ghi nhận quyết định phê duyệt hoặc từ chối.

### Chức năng

- Xem danh sách hồ sơ đang chờ cấp quản lý phê duyệt.
- Tìm kiếm/lọc theo mã hồ sơ, doanh nghiệp, ngày trình, trạng thái.
- Xem chi tiết hồ sơ, kết quả kiểm tra, thẩm định, số tiền, loại tiền và tỷ lệ ký quỹ.
- Xem lịch sử các lần phê duyệt trước nếu có.
- Phê duyệt hồ sơ.
- Từ chối hồ sơ và nhập lý do từ chối.
- Nhập ý kiến của cấp quản lý.
- Không cho phép cùng một yêu cầu bị xử lý lặp lại nếu trạng thái không còn chờ phê duyệt.

### API

**Danh sách chờ phê duyệt – `GET /management/approvals`**

Query đề xuất: `keyword`, `fromDate`, `toDate`, `page`, `size`.

Response item gồm `maHoSoLC`, `tenDoanhNghiep`, `tenBenThuHuong`, `soTienDeNghi`, `loaiTien`, `tenLoaiLC`, `tenTrangThai`, `ngayNop`, `ngayTrinhDuyet` nếu Backend xác định được từ lịch sử.

**Lấy chi tiết hồ sơ:** `GET /lc-applications/{maHoSoLC}`.

**Ghi nhận quyết định – `POST /lc-applications/{maHoSoLC}/approvals`**

Request:

```json
{
  "capPheDuyet": "<cấp phê duyệt>",
  "ketQua": "APPROVED",
  "yKien": "Đồng ý theo đề xuất.",
  "lyDoTuChoi": null
}
```

Khi từ chối:

```json
{
  "capPheDuyet": "<cấp phê duyệt>",
  "ketQua": "REJECTED",
  "yKien": "Không đáp ứng điều kiện.",
  "lyDoTuChoi": "Lý do từ chối cụ thể."
}
```

`ketQua` là giá trị API minh họa; Backend phải công bố tập giá trị hợp lệ và ánh xạ về `PHEDUYET.KetQua`. Backend tự xác định `MaNV`, `NgayPheDuyet`, `LanPheDuyet`; `MaHoSoLC` lấy từ URL. Không nhận `MaNV` do Frontend tự gửi để giả lập người phê duyệt.

### Output

- Quyết định phê duyệt/từ chối vừa ghi nhận.
- Thông tin lần phê duyệt.
- Trạng thái hồ sơ mới.
- Nếu thành công, hồ sơ được cập nhật trong danh sách theo trạng thái mới.

### CSDL liên quan

`PHEDUYET`, `HOSOLC`, `NHANVIEN`, `TRANGTHAI`, `LICHSUXULY`.

**Yêu cầu transaction:** Ghi bản ghi `PHEDUYET`, cập nhật `HOSOLC.MaTrangThai` và ghi `LICHSUXULY` phải được thực hiện nhất quán trong một transaction. Nếu một bước thất bại, Backend rollback toàn bộ.

---

# 4. Quy tắc xử lý chung cho Frontend

## 4.1. Trạng thái tải dữ liệu

Mỗi vùng dữ liệu cần xử lý đầy đủ các trạng thái:

- Đang tải.
- Tải thành công có dữ liệu.
- Tải thành công nhưng danh sách rỗng.
- Lỗi mạng/server và có thao tác thử lại.
- Không có quyền truy cập.
- Tài nguyên không tồn tại.

Không hiển thị dữ liệu mock lẫn với dữ liệu API thật trong cùng một phiên mà không phân biệt rõ chế độ.

## 4.2. Form và validation

- Validate bắt buộc ở Frontend để hỗ trợ người nhập, nhưng Backend vẫn phải validate lại.
- Lỗi từ `fieldErrors` phải hiển thị gắn với đúng field.
- Khi API lỗi mạng hoặc lỗi server, giữ lại dữ liệu người dùng đã nhập.
- Không tự chuyển trạng thái hồ sơ ở Frontend. Chỉ cập nhật sau khi Backend trả kết quả thành công.
- Không cho submit nhiều lần trong lúc request trước chưa hoàn tất.

## 4.3. Phân quyền

- Lấy vai trò/quyền từ API phiên đăng nhập.
- Khách hàng doanh nghiệp chỉ được truy cập hồ sơ thuộc doanh nghiệp đã xác thực.
- Trade Ops chỉ dùng API nghiệp vụ Trade Ops.
- Tín dụng chỉ thẩm định tài sản bảo đảm trong trường hợp quy trình yêu cầu.
- Cấp quản lý mới được ghi nhận quyết định phê duyệt.
- Quản trị viên không mặc nhiên được phép thực hiện mọi hành động nghiệp vụ nếu Backend chưa cấp quyền tương ứng.
- Khi API trả `403`, hiển thị thông báo không có quyền; không thử gọi endpoint khác để vượt quyền.

## 4.4. Quản lý file

- Gửi file thật bằng `multipart/form-data`.
- Không gửi đường dẫn file cục bộ của máy người dùng làm `DuongDanLuuTru`.
- Hiển thị metadata file do Backend trả về.
- Giới hạn dung lượng, định dạng hỗ trợ, quy tắc đặt phiên bản và thời hạn lưu trữ: `NEEDS_CONFIRMATION` vì chưa có quy định trong lược đồ được cung cấp.

## 4.5. Mock và API thật

- Có thể triển khai mock service để phát triển UI trước khi Backend hoàn thành.
- Mock response phải tuân theo cấu trúc JSON và field trong tài liệu này.
- Tách lớp gọi API thật và mock service; không để component phụ thuộc trực tiếp vào dữ liệu mock.
- Chuyển chế độ mock/API qua cấu hình môi trường, không sửa từng màn hình.
- Không dùng dữ liệu trong Local Storage để giả làm dữ liệu CSDL chính thức. Nếu lưu tạm token/phiên, phải theo phương án xác thực được thống nhất.

---

# 5. Đối chiếu với lược đồ CSDL 19 bảng

Đây là danh sách bảng được cung cấp làm nền tảng dữ liệu cho dự án. Giữ nguyên tên bảng và tên cột; API JSON có thể dùng camelCase nhưng phải ánh xạ đúng.

| Bảng | Vai trò chính trong 10 màn hình |
|---|---|
| `BOPHAN` | Thông tin bộ phận nhân viên. |
| `VAITRO` | Vai trò/quyền người dùng nội bộ. |
| `HANMUC` | Hạn mức tín dụng và điều kiện ký quỹ. |
| `LOAICHUNGTU` | Danh mục loại chứng từ, nhóm chứng từ và điều kiện áp dụng. |
| `TRANGTHAI` | Danh mục trạng thái quy trình. |
| `LOAILC` | Danh mục loại thư tín dụng. |
| `KHACHHANGDN` | Thông tin khách hàng doanh nghiệp. |
| `BENTHUHUONG` | Thông tin người thụ hưởng. |
| `NGANHANGLIENQUAN` | Thông tin ngân hàng tham gia liên quan đến LC. |
| `NHANVIEN` | Thông tin nhân viên xử lý/phê duyệt. |
| `HOSOLC` | Hồ sơ yêu cầu mở LC. |
| `CHUNGTU` | Chứng từ/file trong bộ hồ sơ xin mở LC. |
| `YEUCAUBOSUNG` | Yêu cầu bổ sung và phản hồi của khách hàng. |
| `KYQUY` | Giao dịch/thông tin ký quỹ. |
| `PHIMOLC` | Phí liên quan đến hồ sơ mở LC. |
| `PHEDUYET` | Các lần phê duyệt hồ sơ. |
| `THUTINDUNG` | LC đã phát hành; quan hệ một-một với `HOSOLC` do `MaHoSoLC` unique. |
| `LICHSUXULY` | Lịch sử hành động và thay đổi trạng thái hồ sơ. |
| `THAMGIANNGANHANGLC` | Liên kết LC với các ngân hàng tham gia và vai trò ngân hàng. |

### 5.1. Các điểm cần Backend xác nhận trước khi chốt API

1. **Tài khoản/xác thực:** Chưa có bảng tài khoản và quan hệ tài khoản với `NHANVIEN`/`KHACHHANGDN` trong 19 bảng.
2. **Tính nullable của `HOSOLC.MaHanMuc`, `HOSOLC.MaNVPhuTrach`:** Lược đồ mô tả FK nhưng chưa xác nhận có cho phép `NULL`.
3. **Kết quả thẩm định:** Chưa có bảng riêng lưu kết quả kiểm tra điều kiện và thẩm định tài sản bảo đảm. Có chấp nhận dùng `LICHSUXULY` lưu nội dung tự do hay cần bảng nghiệp vụ riêng?
4. **Thông báo:** Chưa có bảng thông báo. Chức năng thông báo đã đọc/chưa đọc hoặc gửi email/push cần thiết kế riêng nếu nằm trong phạm vi.
5. **Enum/trạng thái:** Cần danh sách giá trị hợp lệ cho `TRANGTHAI`, `CHUNGTU.TrangThaiKiemTra`, `YEUCAUBOSUNG.TrangThaiPhanHoi`, `PHEDUYET.KetQua`, `KYQUY.TrangThai`, `PHIMOLC.TrangThaiThu`.
6. **Tiền tệ và tỷ lệ:** Cần xác định danh mục `LoaiTien`, độ chính xác số tiền và cách lưu tỷ lệ ký quỹ.
7. **Tệp chứng từ:** Cần thống nhất dịch vụ lưu file, giới hạn dung lượng/định dạng, quyền tải, quy tắc thay thế và version.
8. **Lịch sử xử lý:** Cần quy ước `LICHSUXULY.MaNV` và `MaKHDN` khi phát sinh hành động; theo nghiệp vụ thường xác định chủ thể tương ứng, nhưng ràng buộc này chưa được nêu trong lược đồ.
9. **API phân công:** Cần xác định ai được phân công Trade Ops phụ trách và quy tắc khi nhận hồ sơ.
10. **Quy trình trạng thái:** Cần cung cấp sơ đồ chuyển trạng thái hợp lệ để Frontend không tự suy luận từ tên trạng thái.
11. **Giá trị `CapPheDuyet`, `LanPheDuyet`:** Cần quy tắc xác định cấp và số lần phê duyệt.
12. **Hạn mức:** Cần xác nhận cách chọn `MaHanMuc` khi một doanh nghiệp có nhiều hạn mức hoặc không có hạn mức phù hợp.

---

# 6. Ngoài phạm vi 10 màn hình MVP

Các chức năng sau có thể triển khai ở giai đoạn tiếp theo; không tự thêm vào 10 màn hình nếu chưa có đặc tả riêng:

- Ghi nhận tiền ký quỹ và phí mở LC: `KYQUY`, `PHIMOLC`.
- Chuẩn bị nội dung LC chi tiết theo các trường nghiệp vụ và phát hành LC: `THUTINDUNG`.
- Quản lý các ngân hàng tham gia LC: `NGANHANGLIENQUAN`, `THAMGIANNGANHANGLC`.
- Tra cứu/báo cáo nâng cao.
- Quản trị danh mục, bộ phận, vai trò và quyền.
- Thông báo qua email/push hoặc trung tâm thông báo riêng.
- Sửa đổi/hủy LC, xử lý bộ chứng từ thanh toán và các nghiệp vụ sau phát hành.

---

# 7. Tiêu chí hoàn thành đặc tả/triển khai Frontend MVP

- Có đủ 10 màn hình và đúng actor/phạm vi nghiệp vụ mô tả ở trên.
- Mỗi màn hình chỉ gọi các API phù hợp; endpoint chưa được Backend xác nhận phải được ghi chú rõ và có mock tương ứng.
- Request/response mock giữ đúng cấu trúc và tên field của tài liệu.
- Không tự thêm bảng/cột vào lược đồ 19 bảng.
- Không tự đặt trạng thái CSDL hoặc giá trị enum chưa được Backend xác nhận.
- Phân quyền theo vai trò và kiểm soát quyền ở cả Frontend lẫn Backend.
- Có xử lý trạng thái loading, empty, error, success và lỗi validation.
- Tải file bằng multipart/form-data và hiển thị metadata do Backend trả về.
- Dữ liệu hồ sơ, trạng thái và lịch sử không bị Frontend tự ý sửa khi chưa có phản hồi thành công từ API.
- Những mục `NEEDS_CONFIRMATION` phải được giữ nguyên nhãn để trao đổi với Backend, không tự quyết định thay nhóm.

**Kết thúc tài liệu đặc tả MVP.**
