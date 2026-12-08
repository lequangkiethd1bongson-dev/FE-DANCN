# IS063 – ĐẶC TẢ CHỨC NĂNG VÀ API FRONTEND

**Phiên bản:** 1.1 – Đặc tả hợp nhất 21 màn hình MVP  
**Mục đích:** Làm căn cứ để Antigravity tự thiết kế và triển khai Frontend; đồng thời tạo hợp đồng API dự kiến để bàn giao Backend.  
**Phạm vi:** Hệ thống quản lý hồ sơ mở thư tín dụng (LC) nhập khẩu cho ngân hàng thương mại. Không tích hợp SWIFT thật, không thực hiện thanh toán quốc tế thật.

> Tài liệu này đặc tả chức năng, dữ liệu vào/ra và API. Antigravity được tự quyết định UI/UX, bố cục, màu sắc, component, animation và responsive. Không cần thiết kế giao diện theo một mẫu cố định.

---

## 1. Phạm vi màn hình

Tài liệu gồm 21 màn hình/chức năng màn hình. Một số màn hình có thể được Antigravity tổ chức thành tab hoặc trang con, miễn là không làm mất chức năng và phân quyền.

| STT | Mã | Màn hình | Actor chính |
|---:|---|---|---|
| 01 | SCR-01 | Đăng nhập | Tất cả |
| 02 | SCR-02 | Dashboard theo vai trò | Tất cả |
| 03 | SCR-03 | Danh sách hồ sơ LC | Khách hàng, Trade Ops, Tín dụng, Quản lý, Admin |
| 04 | SCR-04 | Tạo yêu cầu mở LC | Khách hàng doanh nghiệp |
| 05 | SCR-05 | Chi tiết và theo dõi hồ sơ LC | Tất cả actor có quyền với hồ sơ |
| 06 | SCR-06 | Quản lý chứng từ và bổ sung hồ sơ | Khách hàng, Trade Ops |
| 07 | SCR-07 | Hàng đợi tiếp nhận hồ sơ | Trade Ops |
| 08 | SCR-08 | Kiểm tra hồ sơ và chứng từ | Trade Ops |
| 09 | SCR-09 | Thẩm định điều kiện mở LC và tài sản bảo đảm | Trade Ops, Tín dụng |
| 10 | SCR-10 | Phê duyệt hồ sơ mở LC | Cấp quản lý |
| 11 | SCR-11 | Quản lý hạn mức tín dụng | Tín dụng, Admin hoặc actor được cấp quyền |
| 12 | SCR-12 | Quản lý ký quỹ và phí mở LC | Trade Ops |
| 13 | SCR-13 | Soạn nội dung thư tín dụng | Trade Ops |
| 14 | SCR-14 | Kiểm tra cuối và phát hành LC | Trade Ops |
| 15 | SCR-15 | Trung tâm thông báo | Tất cả |
| 16 | SCR-16 | Tra cứu hồ sơ và lịch sử xử lý | Trade Ops, Tín dụng, Quản lý, Admin; khách hàng trong phạm vi của mình |
| 17 | SCR-17 | Báo cáo và thống kê | Quản lý, Admin; các vai trò khác nếu được cấp quyền |
| 18 | SCR-18 | Quản lý nhân viên | Admin |
| 19 | SCR-19 | Quản lý bộ phận và vai trò | Admin |
| 20 | SCR-20 | Quản lý danh mục nghiệp vụ | Admin |
| 21 | SCR-21 | Quản lý khách hàng doanh nghiệp, bên thụ hưởng và ngân hàng | Admin hoặc nhân viên được cấp quyền |

**Kết luận phạm vi:** Đã có 10 màn hình nền tảng; bổ sung 11 màn hình nêu trên. Tổng cộng 21 màn hình/chức năng màn hình cho phạm vi MVP hiện tại. Đây là số lượng đề xuất theo nghiệp vụ, có thể gom trang bằng tab nhưng không được bỏ nghiệp vụ.

## 2. Actor và nguyên tắc phân quyền

- **Khách hàng doanh nghiệp:** tạo và nộp yêu cầu mở LC; quản lý chứng từ của hồ sơ thuộc doanh nghiệp; phản hồi yêu cầu bổ sung; theo dõi trạng thái, lịch sử và thông báo.
- **Nhân viên Trade Ops:** tiếp nhận và kiểm tra hồ sơ; kiểm tra điều kiện mở LC; lập đề xuất; ghi nhận ký quỹ, phí; chuẩn bị và phát hành LC theo kết quả phê duyệt.
- **Nhân viên Tín dụng:** kiểm tra hạn mức và thẩm định tài sản bảo đảm khi tỷ lệ ký quỹ thấp hơn 100%; quản lý hạn mức nếu được phân quyền.
- **Cấp quản lý:** xem hồ sơ chờ duyệt; phê duyệt hoặc từ chối; theo dõi tình hình xử lý.
- **Quản trị viên (Admin):** quản lý nhân viên, bộ phận, vai trò và danh mục hệ thống; được cấp quyền xem dữ liệu toàn hệ thống theo chính sách Backend.

**Lưu ý:** Tên vai trò trong CSDL lấy từ `VAITRO.TenVaiTro`; không tự hard-code mã vai trò giả định. Quyền cụ thể phải được Backend kiểm tra. FE chỉ ẩn/hiện chức năng để hỗ trợ trải nghiệm, không thay thế authorization ở Backend.

## 3. CSDL tham chiếu chính thức

Chỉ ánh xạ tới 19 bảng sau; giữ nguyên tên bảng và tên cột. JSON API có thể dùng camelCase nhưng phải map rõ về cột tương ứng.

1. `BOPHAN`
2. `VAITRO`
3. `HANMUC`
4. `LOAICHUNGTU`
5. `TRANGTHAI`
6. `LOAILC`
7. `KHACHHANGDN`
8. `BENTHUHUONG`
9. `NGANHANGLIENQUAN`
10. `NHANVIEN`
11. `HOSOLC`
12. `CHUNGTU`
13. `YEUCAUBOSUNG`
14. `KYQUY`
15. `PHIMOLC`
16. `PHEDUYET`
17. `THUTINDUNG`
18. `LICHSUXULY`
19. `THAMGIANNGANHANGLC`

### Các lưu ý dữ liệu bắt buộc

- `THUTINDUNG.MaHoSoLC` là FK UNIQUE: một hồ sơ có tối đa một bản ghi thư tín dụng trong mô hình hiện tại.
- `CHUNGTU` là các file khách hàng/nội bộ tải lên để phục vụ việc mở LC. `THUTINDUNG.ChungTuYeuCau` là danh sách chứng từ mà người thụ hưởng phải xuất trình theo điều kiện LC. Hai khái niệm này không được dùng lẫn nhau.
- `THAMGIANNGANHANGLC` là bảng liên kết nhiều-nhiều giữa thư tín dụng và ngân hàng liên quan; khóa chính gồm `MaThuTinDung`, `MaNganHang`, `VaiTroNganHang`. `VaiTroNganHang` chưa được mô tả là FK.
- `LICHSUXULY.MaNV` và `LICHSUXULY.MaKHDN` được khai báo nullable. Nghiệp vụ dự kiến mỗi sự kiện gắn với nhân viên hoặc khách hàng thực hiện; ràng buộc chính xác cần Backend xác nhận.
- `HOSOLC.MaHanMuc` và `HOSOLC.MaNVPhuTrach` là FK; tính nullable chưa được cung cấp. Đánh dấu `NEEDS_CONFIRMATION`, không tự giả định.
- Chưa có bảng tài khoản/credential. Không được tự coi `NHANVIEN` hoặc `KHACHHANGDN` là bảng đăng nhập.
- Chưa có bảng riêng lưu kết quả thẩm định tài sản bảo đảm, bản nháp LC, thông báo hoặc file storage. Không tạo dữ liệu giả như thể các bảng đó đã tồn tại.

## 4. Quy ước API dùng chung

### 4.1 Base URL và phiên bản

Các endpoint dưới đây là **đề xuất hợp đồng API cho FE**, chưa phải API Backend đã triển khai.

- Base URL đề xuất: `/api/v1`
- Dùng HTTP JSON cho dữ liệu nghiệp vụ.
- Upload file dùng `multipart/form-data`.
- Ngày giờ trả về theo ISO 8601, có timezone, ví dụ `2026-12-08T09:30:00+07:00`.
- Tiền tệ luôn đi kèm `currency`/`loaiTien`; không giả định mọi hồ sơ đều VND.
- Mã định danh giữ dạng string trong FE, kể cả khi Backend dùng kiểu số.

### 4.2 Authentication

API nghiệp vụ dự kiến gửi header:

```http
Authorization: Bearer <access_token>
```

Các API `POST /auth/login`, `GET /auth/me` chỉ là contract dự kiến để FE mock. **Cơ chế xác thực, cấp token, refresh token, tài khoản khách hàng và nhân viên đều `NEEDS_CONFIRMATION`** vì lược đồ 19 bảng hiện tại không có bảng tài khoản.

### 4.3 Response thành công đề xuất

Danh sách:

```json
{
  "data": [],
  "meta": { "page": 1, "size": 20, "total": 0, "totalPages": 0 }
}
```

Chi tiết/thao tác:

```json
{
  "data": { "id": "..." }
}
```

FE phải viết API client để có thể điều chỉnh wrapper nếu Backend thống nhất contract khác.

### 4.4 Response lỗi đề xuất

```json
{
  "code": "VALIDATION_ERROR",
  "message": "Thông tin gửi lên chưa hợp lệ.",
  "fieldErrors": {
    "soTienDeNghi": "Số tiền đề nghị phải lớn hơn 0."
  }
}
```

HTTP code dự kiến: `400` dữ liệu không hợp lệ; `401` chưa xác thực; `403` không đủ quyền; `404` không tìm thấy; `409` xung đột trạng thái/nghiệp vụ; `413` file quá lớn; `415` định dạng file không hỗ trợ; `500` lỗi hệ thống. Đây là quy ước đề xuất cần Backend xác nhận.

### 4.5 Phân trang, lọc, trạng thái

- Danh sách dùng `page`, `size`, `keyword` và filter phù hợp.
- Không tự tạo enum trạng thái. Lấy danh sách trạng thái từ `TRANGTHAI` và phân biệt theo `NhomTrangThai`.
- Không tự tạo enum kết quả phê duyệt, trạng thái kiểm tra chứng từ, phương thức nộp tiền, vai trò ngân hàng nếu chưa có danh mục/giá trị được thống nhất.
- UI phải xử lý loading, empty state, error state, retry và giữ dữ liệu form khi request lỗi.

### 4.6 Upload và tải file

- FE gửi file thật bằng `multipart/form-data`; không gửi đường dẫn máy người dùng làm `DuongDanLuuTru`.
- Backend lưu file ở storage phù hợp và lưu metadata/path vào `CHUNGTU`.
- `TenFile`, `DinhDangFile`, `DungLuongFile`, `NgayTaiLen`, `PhienBan`, `TrangThaiKiemTra`, `KetQuaKiemTra`, `GhiChu` phải được map tương ứng.
- Giới hạn dung lượng, MIME type, vị trí lưu trữ và quyền tải file là `NEEDS_CONFIRMATION`.

---

# 5. Đặc tả chi tiết màn hình

## SCR-01 – Đăng nhập

**Route đề xuất:** `/login`  
**Actor:** Tất cả.

**Mục đích:** Xác thực người dùng và xác định actor/vai trò để điều hướng tới màn hình phù hợp.

**Chức năng:**
- Nhập email/tên đăng nhập và mật khẩu.
- Hiện/ẩn mật khẩu; validate trường bắt buộc.
- Đăng nhập; hiển thị lỗi sai thông tin, tài khoản bị khóa hoặc lỗi hệ thống.
- Lấy thông tin người dùng hiện tại và vai trò sau đăng nhập.
- Đăng xuất và xóa token khỏi phiên FE.

**Input:** `identifier`, `password`.  
**Output:** `accessToken`, thông tin người dùng, vai trò, bộ quyền, route mặc định.

**API đề xuất:**
- `POST /api/v1/auth/login` – body `{ "identifier": "user@example.com", "password": "..." }` – response `{ "data": { "accessToken": "mock-token", "user": { "id": "U001", "displayName": "Nguyen Van A", "actorType": "EMPLOYEE", "role": "Trade Ops", "permissions": [] } } }`.
- `GET /api/v1/auth/me` – lấy hồ sơ phiên hiện tại.
- `POST /api/v1/auth/logout` – kết thúc phiên nếu Backend hỗ trợ.

**CSDL:** Chưa xác định bảng tài khoản. `NHANVIEN` chỉ chứa hồ sơ nhân viên; `KHACHHANGDN` chỉ chứa thông tin doanh nghiệp. **NEEDS_CONFIRMATION:** bảng/nhà cung cấp identity, liên kết user với `MaNV` hoặc `MaKHDN`, reset mật khẩu, khóa tài khoản.

## SCR-02 – Dashboard theo vai trò

**Route đề xuất:** `/dashboard`  
**Actor:** Tất cả.

**Mục đích:** Hiển thị tổng quan công việc và số liệu phù hợp với actor đã đăng nhập.

**Chức năng:**
- Hiển thị số hồ sơ theo trạng thái.
- Hiển thị hồ sơ mới, hồ sơ đang chờ xử lý, hồ sơ quá hạn nếu có quy tắc SLA.
- Hiển thị việc cần làm theo role: khách hàng cần bổ sung; Trade Ops cần tiếp nhận/kiểm tra; Tín dụng cần thẩm định; Quản lý cần phê duyệt.
- Điều hướng tới danh sách đã lọc khi chọn KPI.
- Hiển thị hoạt động gần đây.

**Input/filter:** khoảng ngày, bộ phận/nhân viên (chỉ role có quyền).  
**Output:** KPI, danh sách việc cần làm, hồ sơ gần đây, dữ liệu biểu đồ.

**API đề xuất:**
- `GET /api/v1/dashboard/summary?fromDate=2026-12-01&toDate=2026-12-08`.
- `GET /api/v1/dashboard/work-queue`.
- `GET /api/v1/dashboard/recent-activities?limit=10`.

**Response mẫu:** `{ "data": { "totalApplications": 24, "pendingApplications": 6, "workQueue": [], "recentActivities": [] } }`.

**CSDL đọc:** `HOSOLC`, `TRANGTHAI`, `LICHSUXULY`, `PHEDUYET`, `YEUCAUBOSUNG`, `KYQUY`, `PHIMOLC`, `THUTINDUNG`. Số liệu dashboard là aggregate do Backend truy vấn; FE không tự suy ra trạng thái nghiệp vụ.

## SCR-03 – Danh sách hồ sơ LC

**Route đề xuất:** `/lc-applications`  
**Actor:** Tất cả actor có quyền xem hồ sơ.

**Chức năng:**
- Xem danh sách hồ sơ theo phạm vi được phép.
- Tìm theo mã hồ sơ, doanh nghiệp, bên thụ hưởng, số hợp đồng.
- Lọc theo trạng thái, loại LC, nhân viên phụ trách, ngày tạo/ngày nộp.
- Sắp xếp, phân trang, xem chi tiết.
- Khách hàng chỉ thấy hồ sơ của doanh nghiệp mình; nhân viên thấy theo quyền và phạm vi được cấp.

**Input:** `keyword`, `statusId`, `lcTypeId`, `fromDate`, `toDate`, `assigneeId`, `page`, `size`.  
**Output:** danh sách gồm mã hồ sơ, doanh nghiệp, bên thụ hưởng, loại LC, số tiền, loại tiền, trạng thái, ngày tạo/nộp, nhân viên phụ trách.

**API:**
- `GET /api/v1/lc-applications?keyword=&statusId=&lcTypeId=&fromDate=&toDate=&assigneeId=&page=1&size=20`.
- `GET /api/v1/lc-applications/{applicationId}`.

**CSDL:** `HOSOLC` join `KHACHHANGDN`, `BENTHUHUONG`, `LOAILC`, `TRANGTHAI`, `NHANVIEN`. Không hiển thị hồ sơ ngoài phạm vi authorization của Backend.

## SCR-04 – Tạo yêu cầu mở LC

**Route đề xuất:** `/lc-applications/new`  
**Actor:** Khách hàng doanh nghiệp.

**Chức năng:**
- Chọn/hiển thị doanh nghiệp đang đại diện.
- Chọn bên thụ hưởng; nếu chưa có, báo liên hệ bộ phận được cấp quyền quản lý danh mục, trừ khi Backend cho phép tạo mới tại luồng này.
- Chọn loại LC.
- Nhập số hợp đồng ngoại thương, ngày ký, mục đích nhập khẩu, mô tả hàng hóa, số tiền đề nghị, loại tiền, tỷ lệ ký quỹ đề nghị, ghi chú.
- Lưu nháp trên FE hoặc gửi hồ sơ theo contract. Không khẳng định có lưu nháp server vì schema không có trạng thái/bản nháp riêng được xác nhận.
- Nộp hồ sơ và hiển thị mã hồ sơ/trạng thái trả về.

**Input map `HOSOLC`:** `MaKHDN`, `MaBTH`, `MaLoaiLC`, `SoHopDongNgoaiThuong`, `NgayKyHopDong`, `MucDichNhapKhau`, `MoTaHangHoa`, `SoTienDeNghi`, `LoaiTien`, `TyLeKyQuyDeNghi`, `GhiChu`. Các cột do hệ thống gán: `MaHoSoLC`, `MaTrangThai`, `NgayTao`, `NgayNop`; `MaHanMuc`, `MaNVPhuTrach` tùy nullable và quy tắc phân công – `NEEDS_CONFIRMATION`.

**API:**
- `GET /api/v1/lc-types`.
- `GET /api/v1/customers/me`.
- `GET /api/v1/beneficiaries?keyword=`.
- `GET /api/v1/document-types?group=LC_APPLICATION`.
- `POST /api/v1/lc-applications` – body `{ "beneficiaryId": "BTH001", "lcTypeId": "LC001", "contractNumber": "HD-2026-001", "contractDate": "2026-12-01", "importPurpose": "...", "goodsDescription": "...", "requestedAmount": 100000, "currency": "USD", "requestedDepositRatio": 100, "note": "..." }`.
- `POST /api/v1/lc-applications/{applicationId}/submit` – nếu Backend tách thao tác tạo và nộp.

**Response:** trả `applicationId`, `applicationCode`, `status`, `createdAt`, `submittedAt`.  
**CSDL ghi:** `HOSOLC`; tạo sự kiện `LICHSUXULY` theo transaction nếu hồ sơ được nộp.

## SCR-05 – Chi tiết và theo dõi hồ sơ LC

**Route đề xuất:** `/lc-applications/{applicationId}`  
**Actor:** actor có quyền xem hồ sơ.

**Chức năng:**
- Hiển thị thông tin chung, doanh nghiệp, bên thụ hưởng, loại LC, số tiền, loại tiền, tỷ lệ ký quỹ, hợp đồng và mô tả hàng hóa.
- Hiển thị trạng thái hiện tại và timeline xử lý.
- Hiển thị chứng từ, yêu cầu bổ sung, phản hồi, phê duyệt, ký quỹ, phí và LC đã phát hành (nếu có).
- Hiển thị nhân viên phụ trách; cho phép mở các thao tác khác theo quyền và trạng thái.

**API:**
- `GET /api/v1/lc-applications/{applicationId}`.
- `GET /api/v1/lc-applications/{applicationId}/history`.
- `GET /api/v1/lc-applications/{applicationId}/documents`.
- `GET /api/v1/lc-applications/{applicationId}/supplement-requests`.
- `GET /api/v1/lc-applications/{applicationId}/approvals`.
- `GET /api/v1/lc-applications/{applicationId}/deposits`.
- `GET /api/v1/lc-applications/{applicationId}/fees`.
- `GET /api/v1/lc-applications/{applicationId}/letter-of-credit`.

**CSDL đọc:** `HOSOLC`, `KHACHHANGDN`, `BENTHUHUONG`, `LOAILC`, `TRANGTHAI`, `NHANVIEN`, `CHUNGTU`, `YEUCAUBOSUNG`, `PHEDUYET`, `KYQUY`, `PHIMOLC`, `THUTINDUNG`, `LICHSUXULY`.

## SCR-06 – Quản lý chứng từ và bổ sung hồ sơ

**Route đề xuất:** `/lc-applications/{applicationId}/documents`  
**Actor:** Khách hàng doanh nghiệp; Trade Ops xem/đánh giá theo quyền.

**Chức năng:**
- Hiển thị danh sách loại chứng từ phải nộp dựa trên `LOAICHUNGTU`, gồm nhóm, bắt buộc và điều kiện áp dụng.
- Tải lên file; xem/tải file đã tải lên; thay thế hoặc bổ sung phiên bản mới.
- Hiển thị kết quả kiểm tra và ghi chú từ Trade Ops.
- Hiển thị yêu cầu bổ sung, hạn bổ sung, nội dung yêu cầu.
- Khách hàng gửi phản hồi và file bổ sung.
- Không xóa lịch sử phiên bản chứng từ đã nộp nếu Backend cần lưu vết.

**Input:** `documentTypeId`, `documentNumber`, `documentName`, `file`, `note`; phản hồi gồm `responseContent` và file liên quan.

**API:**
- `GET /api/v1/document-types?group=LC_APPLICATION&lcTypeId=`.
- `GET /api/v1/lc-applications/{applicationId}/documents`.
- `POST /api/v1/lc-applications/{applicationId}/documents` – multipart: `documentTypeId`, `documentNumber`, `documentName`, `file`, `note`.
- `GET /api/v1/documents/{documentId}/download`.
- `GET /api/v1/lc-applications/{applicationId}/supplement-requests`.
- `POST /api/v1/supplement-requests/{requestId}/respond` – multipart hoặc JSON tùy có file; body metadata `{ "responseContent": "..." }`.

**CSDL:** `LOAICHUNGTU`, `CHUNGTU`, `YEUCAUBOSUNG`, `HOSOLC`, `LICHSUXULY`.  
**Lưu ý:** Việc tạo một yêu cầu bổ sung mới là thao tác của nhân viên, được đặc tả chi tiết ở SCR-08. Khách hàng chỉ phản hồi yêu cầu đã tồn tại.

## SCR-07 – Hàng đợi tiếp nhận hồ sơ

**Route đề xuất:** `/operations/intake`  
**Actor:** Trade Ops.

**Chức năng:**
- Xem hồ sơ mới nộp/chờ tiếp nhận.
- Tìm kiếm, lọc theo ngày nộp, trạng thái, doanh nghiệp.
- Mở hồ sơ để kiểm tra.
- Nhận/phân công hồ sơ cho nhân viên phụ trách nếu chính sách cho phép.
- Hiển thị thời điểm nộp và thời gian chờ.

**API:**
- `GET /api/v1/lc-applications/inbox?statusId=&keyword=&page=1&size=20`.
- `POST /api/v1/lc-applications/{applicationId}/assign` – body `{ "employeeId": "NV001" }`.
- `POST /api/v1/lc-applications/{applicationId}/receive` – ghi nhận tiếp nhận nếu Backend yêu cầu thao tác riêng.

**CSDL:** đọc `HOSOLC`, `KHACHHANGDN`, `TRANGTHAI`, `NHANVIEN`; cập nhật `HOSOLC.MaNVPhuTrach` và `MaTrangThai`/`LICHSUXULY` khi nhận hoặc phân công theo quy tắc Backend. Nullable của `MaNVPhuTrach` cần xác nhận.

## SCR-08 – Kiểm tra hồ sơ và chứng từ

**Route đề xuất:** `/operations/lc-applications/{applicationId}/check`  
**Actor:** Trade Ops.

**Chức năng:**
- Xem thông tin hồ sơ và từng chứng từ.
- Đối chiếu tài liệu với loại chứng từ, số hợp đồng, doanh nghiệp, bên thụ hưởng, hàng hóa và thông tin đề nghị mở LC.
- Đánh dấu kết quả kiểm tra từng chứng từ; ghi nhận ghi chú.
- Nếu hồ sơ thiếu/sai: lập yêu cầu bổ sung, nội dung và hạn bổ sung; gửi khách hàng.
- Nếu hồ sơ hợp lệ: ghi nhận hoàn tất bước kiểm tra và chuyển sang thẩm định điều kiện.
- Không cho chuyển bước khi còn chứng từ bắt buộc chưa đạt.

**Input:** danh sách `{ documentId, checkStatus, checkResult, note }`, kết luận xử lý, ghi chú; khi yêu cầu bổ sung: `content`, `dueDate`.

**API:**
- `GET /api/v1/lc-applications/{applicationId}/check-details`.
- `PATCH /api/v1/documents/{documentId}/check-result` – body `{ "checkStatus": "...", "checkResult": "...", "note": "..." }`.
- `POST /api/v1/lc-applications/{applicationId}/supplement-requests` – body `{ "content": "...", "dueDate": "2026-12-15" }`.
- `POST /api/v1/lc-applications/{applicationId}/complete-document-check` – body `{ "conclusion": "...", "note": "..." }`.

**CSDL:** cập nhật `CHUNGTU.TrangThaiKiemTra`, `CHUNGTU.KetQuaKiemTra`, `CHUNGTU.GhiChu`; tạo `YEUCAUBOSUNG`; cập nhật trạng thái hồ sơ và tạo `LICHSUXULY`.  
**NEEDS_CONFIRMATION:** danh sách giá trị hợp lệ của `TrangThaiKiemTra`, cách lưu checklist tổng thể và trạng thái kết luận chưa được định nghĩa riêng trong lược đồ.

## SCR-09 – Thẩm định điều kiện mở LC và tài sản bảo đảm

**Route đề xuất:** `/operations/lc-applications/{applicationId}/assessment`  
**Actor:** Trade Ops và Tín dụng.

**Chức năng:**
- Trade Ops xem số tiền đề nghị, loại tiền, hạn mức, dư nợ/số dư hạn mức được Backend cung cấp, tỷ lệ ký quỹ, điều kiện LC.
- Kiểm tra số tiền đề nghị có phù hợp hạn mức hay không.
- Kiểm tra tỷ lệ ký quỹ và điều kiện mở LC.
- Nếu tỷ lệ ký quỹ 100%: bỏ qua bước thẩm định tài sản bảo đảm.
- Nếu tỷ lệ ký quỹ dưới 100%: chuyển/hiển thị phần thẩm định tài sản bảo đảm cho Tín dụng.
- Tín dụng nhập kết quả, ý kiến và kết luận tiếp tục/từ chối.
- Trade Ops tổng hợp kết quả để lập đề xuất trình duyệt.

**API:**
- `GET /api/v1/lc-applications/{applicationId}/opening-conditions` – trả điều kiện, hạn mức liên quan, tỷ lệ ký quỹ và kết quả kiểm tra hiện có.
- `POST /api/v1/lc-applications/{applicationId}/condition-check` – body `{ "creditLimitCheck": "...", "depositRatioCheck": "...", "lcConditionsCheck": "...", "conclusion": "...", "note": "..." }`.
- `POST /api/v1/lc-applications/{applicationId}/collateral-assessment` – body `{ "conclusion": "...", "assessmentNote": "...", "assessedAt": "2026-12-08T10:00:00+07:00" }`.
- `GET /api/v1/credit-limits/{limitId}/availability?applicationId=`.

**CSDL đọc:** `HOSOLC`, `HANMUC`, `KHACHHANGDN`, `TRANGTHAI`; có thể đọc `KYQUY` nếu đã phát sinh.  
**NEEDS_CONFIRMATION quan trọng:** lược đồ chưa có bảng lưu kết quả thẩm định tài sản bảo đảm hoặc bảng chi tiết kết quả kiểm tra điều kiện. Backend cần quyết định lưu kết luận tối thiểu trong `LICHSUXULY.NoiDung` hay bổ sung cấu trúc dữ liệu được duyệt. FE không tự tạo cột/bảng giả. Danh mục giá trị `conclusion` cũng cần thống nhất.

## SCR-10 – Phê duyệt hồ sơ mở LC

**Route đề xuất:** `/management/approvals` và `/management/approvals/{applicationId}`  
**Actor:** Cấp quản lý.

**Chức năng:**
- Xem danh sách hồ sơ chờ phê duyệt.
- Xem thông tin hồ sơ, chứng từ, kết quả kiểm tra, thẩm định, hạn mức, tỷ lệ ký quỹ và đề xuất của Trade Ops.
- Phê duyệt hoặc từ chối; nhập ý kiến, lý do từ chối.
- Hiển thị cấp phê duyệt và lần phê duyệt.
- Không cho duyệt nếu các bước bắt buộc chưa hoàn tất.

**API:**
- `GET /api/v1/approvals/inbox?page=1&size=20`.
- `GET /api/v1/lc-applications/{applicationId}/approval-summary`.
- `POST /api/v1/lc-applications/{applicationId}/approvals` – body `{ "level": 1, "decision": "...", "opinion": "...", "rejectionReason": null }`.

**CSDL:** ghi `PHEDUYET(MaHoSoLC, MaNV, CapPheDuyet, LanPheDuyet, KetQua, NgayPheDuyet, YKien, LyDoTuChoi)`; cập nhật `HOSOLC.MaTrangThai`; tạo `LICHSUXULY`.  
**NEEDS_CONFIRMATION:** số cấp duyệt, cách xác định `CapPheDuyet`, giá trị `KetQua`, quy tắc duyệt nhiều vòng.

## SCR-11 – Quản lý hạn mức tín dụng

**Route đề xuất:** `/credit/limits`  
**Actor:** Tín dụng, Admin hoặc actor được cấp quyền; phân quyền cuối cùng do Backend xác nhận.

**Chức năng:**
- Danh sách hạn mức theo doanh nghiệp.
- Tìm kiếm theo doanh nghiệp/mã số thuế; lọc theo trạng thái và thời hạn hiệu lực.
- Xem chi tiết số tiền hạn mức, loại tiền, ngày hiệu lực/hết hạn, điều kiện ký quỹ, trạng thái.
- Tạo mới/cập nhật hạn mức theo quyền.
- Cảnh báo hạn mức hết hạn hoặc sắp hết hạn; không tự tính dư nợ nếu API không cung cấp dữ liệu nguồn.

**Input map `HANMUC`:** `MaKHDN`, `SoTienHanMuc`, `LoaiTien`, `NgayHieuLuc`, `NgayHetHan`, `DieuKienKyQuy`, `TrangThaiHanMuc`.

**API:**
- `GET /api/v1/credit-limits?customerId=&status=&keyword=&page=1&size=20`.
- `GET /api/v1/credit-limits/{limitId}`.
- `POST /api/v1/credit-limits` – body `{ "customerId": "KHDN001", "amount": 500000, "currency": "USD", "validFrom": "2026-01-01", "validTo": "2026-12-31", "depositCondition": "...", "status": "..." }`.
- `PATCH /api/v1/credit-limits/{limitId}` – các trường được phép sửa.
- `GET /api/v1/credit-limits/{limitId}/availability` – hạn mức khả dụng do Backend tính.

**CSDL:** `HANMUC`, `KHACHHANGDN`, `HOSOLC`. Không tự thêm bảng sử dụng hạn mức nếu chưa được thống nhất; quy tắc trừ/giữ hạn mức cần Backend đặc tả.

## SCR-12 – Quản lý ký quỹ và phí mở LC

**Route đề xuất:** `/operations/lc-applications/{applicationId}/payments`  
**Actor:** Trade Ops.

**Chức năng:**
- Xem số tiền và tỷ lệ ký quỹ yêu cầu.
- Ghi nhận một hoặc nhiều khoản ký quỹ theo quy tắc được duyệt.
- Nhập số tiền, loại tiền, ngày nộp, phương thức nộp, trạng thái và ghi chú.
- Ghi nhận các loại phí mở LC, số tiền, loại tiền, ngày thu, trạng thái thu và ghi chú.
- Xem tổng ký quỹ, tổng phí và khoản còn thiếu nếu Backend cung cấp phép tính.
- Không cho chuyển bước phát hành khi điều kiện ký quỹ/phí bắt buộc chưa đáp ứng.

**API:**
- `GET /api/v1/lc-applications/{applicationId}/deposits`.
- `POST /api/v1/lc-applications/{applicationId}/deposits` – body `{ "amount": 10000, "currency": "USD", "depositRatio": 100, "paidAt": "2026-12-08", "paymentMethod": "...", "status": "...", "note": "..." }`.
- `PATCH /api/v1/deposits/{depositId}` – chỉ cập nhật trường được phép.
- `GET /api/v1/lc-applications/{applicationId}/fees`.
- `POST /api/v1/lc-applications/{applicationId}/fees` – body `{ "feeType": "...", "amount": 100, "currency": "USD", "collectedAt": "2026-12-08", "collectionStatus": "...", "note": "..." }`.
- `PATCH /api/v1/fees/{feeId}`.

**CSDL:** `KYQUY(MaHoSoLC, SoTienKyQuy, LoaiTien, TyLeKyQuy, NgayNop, PhuongThucNop, TrangThai, GhiChu)` và `PHIMOLC(MaHoSoLC, LoaiPhi, SoTien, LoaiTien, NgayThu, TrangThaiThu, GhiChu)`.  
**NEEDS_CONFIRMATION:** danh mục phương thức nộp, trạng thái ký quỹ, loại phí, trạng thái thu; quy tắc cho phép sửa/xóa bản ghi; có cần chứng từ đính kèm giao dịch hay không (schema hiện tại chưa có liên kết thanh toán riêng).

## SCR-13 – Soạn nội dung thư tín dụng

**Route đề xuất:** `/operations/lc-applications/{applicationId}/letter-of-credit/draft`  
**Actor:** Trade Ops.

**Chức năng:**
- Hiển thị thông tin nền từ hồ sơ và bên thụ hưởng.
- Nhập/điều chỉnh nội dung LC theo các trường hiện có trong `THUTINDUNG`.
- Quản lý ngân hàng liên quan đến LC: chọn ngân hàng từ danh mục và gán vai trò ngân hàng, phương thức thực hiện.
- Xem trước nội dung LC có cấu trúc để kiểm tra trước phát hành.
- Validate trường bắt buộc theo loại LC/quy tắc nghiệp vụ do Backend cung cấp.

**Input map `THUTINDUNG`:** `SoLC`, `QuyTacApDung`, `NgayPhatHanh`, `NgayHetHan`, `NoiHetHan`, `SoTien`, `LoaiTien`, `DungSaiSoTien`, `GioiHanTienToiDa`, `SoTienBoSung`, `DieuKhoanThanhToan`, `NguoiBiKyPhat`, `ChiTietThanhToanHonHop`, `ChiTietTraCham`, `ChoPhepGiaoHangTungPhan`, `ChoPhepChuyenTai`, `DiaDiemNhanHang`, `CangXepHang`, `CangDoHang`, `DiaDiemGiaoHang`, `NgayGiaoHangMuonNhat`, `ThoiHanGiaoHang`, `MoTaHangHoa`, `ChungTuYeuCau`, `DieuKienBoSungKhac`, `ThoiHanXuatTrinh`, `PhanBoChiPhi`, `HuongDanNganHang`, `ThongTinGuiNhan`, `GhiChu`.

**API:**
- `GET /api/v1/lc-applications/{applicationId}/letter-of-credit/draft-data`.
- `GET /api/v1/banks?keyword=`.
- `GET /api/v1/lc-types/{lcTypeId}/field-rules` – quy tắc trường nếu Backend cung cấp.
- `POST /api/v1/lc-applications/{applicationId}/letter-of-credit/validate-draft` – body gồm nội dung draft và `participatingBanks`.
- `PUT /api/v1/lc-applications/{applicationId}/letter-of-credit/draft` – chỉ bật khi Backend xác nhận có nơi lưu bản nháp.

**CSDL:** dự kiến tạo `THUTINDUNG` và `THAMGIANNGANHANGLC` khi phát hành.  
**NEEDS_CONFIRMATION quan trọng:** `THUTINDUNG` hiện không có cột trạng thái bản nháp. Vì vậy FE không được giả định bản nháp đã lưu bền vững ở DB. Cho tới khi Backend xác nhận, bản nháp có thể chỉ tồn tại trong form/session FE hoặc được lưu tạm bởi Backend theo cơ chế riêng đã thống nhất. Không tự thêm bảng/cột.

## SCR-14 – Kiểm tra cuối và phát hành LC

**Route đề xuất:** `/operations/lc-applications/{applicationId}/issue`  
**Actor:** Trade Ops.

**Chức năng:**
- Xem checklist trước phát hành: hồ sơ đã được duyệt; điều kiện thẩm định đạt; ký quỹ và phí đáp ứng; dữ liệu LC hợp lệ; ngân hàng liên quan được khai báo.
- Hiển thị lỗi còn thiếu và cho quay lại bước tương ứng.
- Xác nhận phát hành mô phỏng trong hệ thống.
- Hiển thị số LC, ngày phát hành và thông tin LC sau khi Backend tạo thành công.
- Không gửi SWIFT thật, không thực hiện thanh toán thật.

**API:**
- `GET /api/v1/lc-applications/{applicationId}/issuance-readiness`.
- `POST /api/v1/lc-applications/{applicationId}/issue` – body `{ "letterOfCredit": { "...": "các trường THUTINDUNG" }, "participatingBanks": [{ "bankId": "NH001", "bankRole": "...", "executionMethod": "..." }], "confirm": true }`.
- `GET /api/v1/lc-applications/{applicationId}/letter-of-credit`.

**CSDL và transaction đề xuất:** Trong một transaction, kiểm tra điều kiện; tạo `THUTINDUNG` với `MaHoSoLC` UNIQUE; tạo các dòng `THAMGIANNGANHANGLC`; cập nhật `HOSOLC.MaTrangThai`; ghi `LICHSUXULY`. Nếu một bước thất bại, rollback toàn bộ.  
**NEEDS_CONFIRMATION:** quy tắc sinh `SoLC`, cách mô phỏng phát hành, cách lưu file LC phát hành (không có bảng file riêng cho LC), trạng thái nào là đã phát hành.

## SCR-15 – Trung tâm thông báo

**Route đề xuất:** `/notifications`  
**Actor:** Tất cả.

**Chức năng:**
- Xem thông báo liên quan đến hồ sơ mà actor được phép truy cập.
- Phân loại theo hồ sơ, yêu cầu bổ sung, kết quả kiểm tra, phê duyệt và phát hành.
- Chọn thông báo để mở đúng hồ sơ/đúng bước.
- Đánh dấu đã đọc nếu Backend hỗ trợ.

**API đề xuất:**
- `GET /api/v1/notifications?page=1&size=20&unreadOnly=false`.
- `GET /api/v1/notifications/unread-count`.
- `PATCH /api/v1/notifications/{notificationId}/read`.

**NEEDS_CONFIRMATION quan trọng:** lược đồ 19 bảng không có bảng thông báo. Có thể Backend dựng thông báo từ `LICHSUXULY` và `YEUCAUBOSUNG`, nhưng trạng thái đã đọc theo từng người dùng cần nơi lưu riêng. Chỉ triển khai mock UI trước; API thật và chức năng read/unread phải chờ Backend xác định nguồn dữ liệu/cách lưu. Không tự tạo bảng thông báo.

## SCR-16 – Tra cứu hồ sơ và lịch sử xử lý

**Route đề xuất:** `/search`  
**Actor:** nhân viên có quyền và khách hàng trong phạm vi hồ sơ của mình.

**Chức năng:**
- Tra cứu theo mã hồ sơ, doanh nghiệp, mã số thuế, số hợp đồng, số LC, bên thụ hưởng.
- Lọc theo trạng thái, loại LC, khoảng thời gian, nhân viên phụ trách.
- Xem lịch sử xử lý theo thời gian: trạng thái cũ/mới, hành động, nội dung, người thực hiện và thời gian.
- Xuất kết quả nếu Backend cho phép; không tự tạo chức năng xuất file nếu chưa có API.

**API:**
- `GET /api/v1/search/lc-applications?keyword=&statusId=&fromDate=&toDate=&page=1&size=20`.
- `GET /api/v1/lc-applications/{applicationId}/history?page=1&size=50`.
- `GET /api/v1/lc-applications/{applicationId}/letter-of-credit` để tra cứu số LC đã phát hành.

**CSDL:** `HOSOLC`, `KHACHHANGDN`, `BENTHUHUONG`, `THUTINDUNG`, `TRANGTHAI`, `LICHSUXULY`, `NHANVIEN`. FE hiển thị `LICHSUXULY.MaNV` hoặc `MaKHDN` tùy chủ thể; tên hiển thị do Backend join trả về.

## SCR-17 – Báo cáo và thống kê

**Route đề xuất:** `/reports`  
**Actor:** Quản lý, Admin; actor khác nếu được cấp quyền.

**Chức năng:**
- Thống kê số lượng hồ sơ theo trạng thái, loại LC, doanh nghiệp và khoảng thời gian.
- Thống kê hồ sơ đã phát hành/từ chối/đang xử lý.
- Thống kê tổng giá trị đề nghị và giá trị LC theo loại tiền (không cộng gộp các loại tiền khác nhau nếu không có quy đổi được định nghĩa).
- Thống kê phí đã thu và ký quỹ theo loại tiền.
- Thống kê workload nhân viên nếu có quy tắc phân bổ.
- Lọc theo thời gian, loại LC, trạng thái, nhân viên/bộ phận theo quyền.

**API:**
- `GET /api/v1/reports/overview?fromDate=&toDate=`.
- `GET /api/v1/reports/applications-by-status?fromDate=&toDate=`.
- `GET /api/v1/reports/issued-lc?fromDate=&toDate=&currency=`.
- `GET /api/v1/reports/fees-and-deposits?fromDate=&toDate=&currency=`.
- `GET /api/v1/reports/staff-workload?fromDate=&toDate=&departmentId=`.

**CSDL đọc:** `HOSOLC`, `TRANGTHAI`, `THUTINDUNG`, `PHIMOLC`, `KYQUY`, `NHANVIEN`, `BOPHAN`, `LOAILC`. Các công thức KPI, kỳ ghi nhận và định nghĩa workload cần Backend/nghiệp vụ xác nhận; FE không tự suy luận các chỉ số tài chính.

## SCR-18 – Quản lý nhân viên

**Route đề xuất:** `/admin/employees`  
**Actor:** Admin.

**Chức năng:**
- Danh sách nhân viên; tìm theo họ tên/email/số điện thoại.
- Lọc theo bộ phận, vai trò, trạng thái làm việc.
- Xem chi tiết nhân viên.
- Tạo mới/cập nhật thông tin nhân viên; gán bộ phận và vai trò.
- Cập nhật trạng thái làm việc theo quyền.
- Không tự đặt lại mật khẩu hoặc tạo credential nếu chưa có API xác thực.

**Input map `NHANVIEN`:** `MaBoPhan`, `MaVaiTro`, `HoTen`, `NgaySinh`, `GioiTinh`, `SoDienThoai`, `Email`, `DiaChi`, `NgayVaoLam`, `TrangThaiLamViec`.

**API:**
- `GET /api/v1/employees?keyword=&departmentId=&roleId=&status=&page=1&size=20`.
- `GET /api/v1/employees/{employeeId}`.
- `POST /api/v1/employees`.
- `PATCH /api/v1/employees/{employeeId}`.
- `GET /api/v1/departments` và `GET /api/v1/roles` cho trường chọn.

**CSDL:** `NHANVIEN`, `BOPHAN`, `VAITRO`.  
**NEEDS_CONFIRMATION:** tạo tài khoản đăng nhập cùng lúc hay chỉ tạo hồ sơ nhân viên; quy tắc mã nhân viên; trạng thái làm việc hợp lệ; không có bảng account trong schema.

## SCR-19 – Quản lý bộ phận và vai trò

**Route đề xuất:** `/admin/organization`  
**Actor:** Admin.

**Chức năng:**
- Tab Bộ phận: xem, tìm, tạo, sửa, thay đổi trạng thái bộ phận.
- Tab Vai trò: xem, tìm, tạo, sửa mô tả và quyền hạn, thay đổi trạng thái.
- Hiển thị số nhân viên đang liên kết nếu Backend trả về.
- Cảnh báo khi bộ phận/vai trò đang được nhân viên sử dụng; không cho xóa gây lỗi FK.

**API:**
- `GET /api/v1/departments`; `POST /api/v1/departments`; `PATCH /api/v1/departments/{departmentId}`.
- `GET /api/v1/roles`; `POST /api/v1/roles`; `PATCH /api/v1/roles/{roleId}`.

**CSDL:** `BOPHAN(MaBoPhan, TenBoPhan, MoTa, TrangThai)` và `VAITRO(MaVaiTro, TenVaiTro, MoTa, QuyenHan, TrangThai)`.  
**NEEDS_CONFIRMATION:** cấu trúc `QuyenHan` (JSON, chuỗi hay quan hệ khác), tập quyền chi tiết và cách ánh xạ quyền sang API. Không tự thiết kế permission schema trong DB.

## SCR-20 – Quản lý danh mục nghiệp vụ

**Route đề xuất:** `/admin/master-data`  
**Actor:** Admin.

**Chức năng:** tổ chức thành các tab:
1. **Loại chứng từ:** xem/tạo/sửa `TenLoaiChungTu`, `NhomChungTu`, `MoTa`, `BatBuoc`, `DieuKienApDung`.
2. **Trạng thái:** xem/tạo/sửa `TenTrangThai`, `MoTa`, `ThuTu`, `NhomTrangThai`, `LaTrangThaiKetThuc`.
3. **Loại LC:** xem/tạo/sửa `TenLoaiLC`, `MoTa`.
- Tìm kiếm và lọc theo nhóm/trạng thái.
- Cảnh báo khi danh mục đang được dữ liệu nghiệp vụ tham chiếu; không cho xóa gây lỗi FK.

**API:**
- `GET/POST /api/v1/document-types`; `PATCH /api/v1/document-types/{documentTypeId}`.
- `GET/POST /api/v1/statuses`; `PATCH /api/v1/statuses/{statusId}`.
- `GET/POST /api/v1/lc-types`; `PATCH /api/v1/lc-types/{lcTypeId}`.

**CSDL:** `LOAICHUNGTU`, `TRANGTHAI`, `LOAILC`.  
**Lưu ý:** Không tự hard-code các mã/trạng thái. `DieuKienApDung`, `NhomTrangThai` và `QuyenHan` cần định nghĩa format cụ thể ở Backend.

## SCR-21 – Quản lý khách hàng doanh nghiệp, bên thụ hưởng và ngân hàng

**Route đề xuất:** `/admin/parties`  
**Actor:** Admin hoặc nhân viên được cấp quyền. Có thể tổ chức thành 3 tab.

### Tab A – Khách hàng doanh nghiệp

**Chức năng:** danh sách, tìm kiếm theo tên/mã số thuế, xem chi tiết, tạo/cập nhật thông tin doanh nghiệp và trạng thái.

**Input map `KHACHHANGDN`:** `TenDoanhNghiep`, `MaSoThue`, `SoGiayPhepThanhLap`, `SoGiayDKKD`, `NgayCapDKKD`, `NoiCapDKKD`, `DiaChiTruSo`, `QuocGia`, `SoDienThoai`, `Email`, `HoTenNguoiDaiDien`, `ChucVuNguoiDaiDien`, `TrangThai`; `NgayTao` do Backend gán.

**API:** `GET/POST /api/v1/customers`; `GET /api/v1/customers/{customerId}`; `PATCH /api/v1/customers/{customerId}`.

### Tab B – Bên thụ hưởng

**Chức năng:** danh sách, tìm kiếm, xem chi tiết, tạo/cập nhật thông tin người thụ hưởng.

**Input map `BENTHUHUONG`:** `TenBenThuHuong`, `DiaChi`, `QuocGia`, `SoTaiKhoan`, `TenNganHangThuHuong`, `MaSWIFTNganHang`.

**API:** `GET/POST /api/v1/beneficiaries`; `GET /api/v1/beneficiaries/{beneficiaryId}`; `PATCH /api/v1/beneficiaries/{beneficiaryId}`.

### Tab C – Ngân hàng liên quan

**Chức năng:** danh sách, tìm kiếm, xem chi tiết, tạo/cập nhật ngân hàng và chi nhánh. Dữ liệu ngân hàng này được chọn khi khai báo các ngân hàng tham gia LC ở SCR-13.

**Input map `NGANHANGLIENQUAN`:** `TenNganHang`, `MaSWIFT`, `TenChiNhanh`, `DiaChi`, `QuocGia`, `SoDienThoai`, `Email`.

**API:** `GET/POST /api/v1/banks`; `GET /api/v1/banks/{bankId}`; `PATCH /api/v1/banks/{bankId}`.

**CSDL:** `KHACHHANGDN`, `BENTHUHUONG`, `NGANHANGLIENQUAN`; quan hệ ngân hàng tham gia một LC được lưu qua `THAMGIANNGANHANGLC` tại luồng SCR-13/SCR-14. Không tự tạo cột vai trò ngân hàng trong `NGANHANGLIENQUAN`.

---

# 6. Quy tắc nghiệp vụ xuyên màn hình

1. Một hồ sơ mở LC gắn với một khách hàng doanh nghiệp, một bên thụ hưởng, một loại LC và một trạng thái theo lược đồ hiện tại.
2. Hồ sơ phải có chứng từ theo danh mục `LOAICHUNGTU`; loại/bộ chứng từ phụ thuộc `NhomChungTu`, `BatBuoc`, `DieuKienApDung` do Backend cung cấp.
3. Nếu hồ sơ chưa đầy đủ/hợp lệ, Trade Ops tạo `YEUCAUBOSUNG`; khách hàng phản hồi yêu cầu đó và bổ sung chứng từ. Không tạo yêu cầu bổ sung từ phía khách hàng.
4. Trade Ops kiểm tra hạn mức, tỷ lệ ký quỹ và điều kiện mở LC.
5. Nếu ký quỹ 100%, bỏ qua thẩm định tài sản bảo đảm. Nếu dưới 100%, cần bước Tín dụng thẩm định. Lược đồ chưa có bảng lưu kết quả thẩm định riêng; phải được Backend xác nhận phương án lưu.
6. Phải có kết quả phê duyệt trước khi thu thập/hoàn tất các bước phát hành theo quy trình. Thứ tự chính xác giữa thu ký quỹ/phí và phê duyệt phải theo quyết định nghiệp vụ cuối cùng; FE không tự đổi thứ tự.
7. Chỉ tạo bản ghi `THUTINDUNG` khi Backend xác nhận điều kiện phát hành đã đạt. `MaHoSoLC` là UNIQUE nên không được tạo hai LC cho cùng hồ sơ.
8. Khi phát hành, tạo liên kết các ngân hàng tham gia trong `THAMGIANNGANHANGLC`.
9. Mọi chuyển trạng thái/hành động quan trọng phải có lịch sử `LICHSUXULY` do Backend ghi nhận.
10. FE không tự sửa trạng thái hồ sơ bằng cách chỉ thay đổi mock state ở UI; mọi thao tác trạng thái phải đi qua service/API.
11. Không hiển thị cộng tổng nhiều loại tiền khác nhau nếu chưa có quy tắc quy đổi tỷ giá.
12. Không tích hợp SWIFT thật hoặc thực hiện thanh toán thật trong phạm vi MVP.

# 7. Mapping dữ liệu nhanh theo bảng

| Bảng | Màn hình sử dụng chính | Vai trò dữ liệu |
|---|---|---|
| `BOPHAN` | SCR-18, SCR-19, SCR-17 | Bộ phận nhân viên, lọc báo cáo |
| `VAITRO` | SCR-01, SCR-18, SCR-19 | Vai trò/phân quyền; login cần auth ngoài schema |
| `HANMUC` | SCR-09, SCR-11, SCR-17 | Hạn mức tín dụng |
| `LOAICHUNGTU` | SCR-04, SCR-06, SCR-08, SCR-20 | Danh mục loại chứng từ |
| `TRANGTHAI` | SCR-02, SCR-03, SCR-05, SCR-07, SCR-16, SCR-20 | Trạng thái hồ sơ |
| `LOAILC` | SCR-03, SCR-04, SCR-20 | Danh mục loại LC |
| `KHACHHANGDN` | SCR-03, SCR-04, SCR-05, SCR-16, SCR-21 | Khách hàng doanh nghiệp |
| `BENTHUHUONG` | SCR-03, SCR-04, SCR-05, SCR-21 | Người thụ hưởng |
| `NGANHANGLIENQUAN` | SCR-13, SCR-14, SCR-21 | Ngân hàng tham gia LC |
| `NHANVIEN` | SCR-02, SCR-05, SCR-07, SCR-18, SCR-19 | Nhân viên/phụ trách/người xử lý |
| `HOSOLC` | SCR-02 đến SCR-17 | Hồ sơ mở LC trung tâm |
| `CHUNGTU` | SCR-05, SCR-06, SCR-08 | Chứng từ hồ sơ và trạng thái kiểm tra |
| `YEUCAUBOSUNG` | SCR-05, SCR-06, SCR-08, SCR-15 | Yêu cầu bổ sung và phản hồi |
| `KYQUY` | SCR-05, SCR-12, SCR-14, SCR-17 | Khoản ký quỹ |
| `PHIMOLC` | SCR-05, SCR-12, SCR-14, SCR-17 | Khoản phí mở LC |
| `PHEDUYET` | SCR-05, SCR-10, SCR-14, SCR-17 | Kết quả phê duyệt |
| `THUTINDUNG` | SCR-05, SCR-13, SCR-14, SCR-16, SCR-17 | Nội dung LC đã tạo/phát hành |
| `LICHSUXULY` | SCR-02, SCR-05, SCR-08, SCR-09, SCR-10, SCR-14, SCR-15, SCR-16 | Timeline/lịch sử hành động |
| `THAMGIANNGANHANGLC` | SCR-13, SCR-14 | Ngân hàng tham gia một LC và vai trò tham gia |

# 8. Những điểm Backend bắt buộc xác nhận

Các nội dung sau không thể suy ra chỉ từ lược đồ 19 bảng. FE cần dùng mock data tạm thời và hiển thị dữ liệu theo contract giả lập; không được tự biến các giả định thành cấu trúc DB chính thức.

| Mã | Nội dung cần xác nhận | Ảnh hưởng |
|---|---|---|
| Q01 | Cơ chế đăng nhập, bảng/tổ chức tài khoản, liên kết tài khoản với `NHANVIEN`/`KHACHHANGDN`, token và refresh token | SCR-01, tất cả API cần auth |
| Q02 | `HOSOLC.MaHanMuc`, `HOSOLC.MaNVPhuTrach` có nullable không; quy tắc phân công | SCR-04, SCR-07 |
| Q03 | Bộ mã trạng thái hồ sơ, nhóm trạng thái, trạng thái kết thúc và chuyển trạng thái hợp lệ | Gần như toàn bộ workflow |
| Q04 | Giá trị hợp lệ cho `CHUNGTU.TrangThaiKiemTra`, `KYQUY.TrangThai`, `PHIMOLC.TrangThaiThu`, `PHEDUYET.KetQua` | SCR-06, 08, 10, 12 |
| Q05 | Bảng/cách lưu kết quả thẩm định tài sản bảo đảm và checklist điều kiện mở LC | SCR-09 |
| Q06 | Thứ tự chính xác giữa phê duyệt, thu ký quỹ, thu phí, soạn LC và phát hành | SCR-10 đến SCR-14 |
| Q07 | Có lưu bản nháp LC không; nếu có thì lưu ở đâu vì `THUTINDUNG` chưa có trạng thái draft | SCR-13 |
| Q08 | Quy tắc sinh `SoLC`, thời điểm tạo `THUTINDUNG`, cơ chế phát hành mô phỏng | SCR-14 |
| Q09 | Danh mục `VaiTroNganHang`, `PhuongThucThucHien` và mô hình lưu trong `THAMGIANNGANHANGLC` | SCR-13, SCR-14 |
| Q10 | Nguồn thông báo và cách lưu trạng thái đã đọc theo từng user | SCR-15 |
| Q11 | Giới hạn file, MIME type, storage provider, quyền truy cập file, phiên bản file | SCR-06, SCR-08 |
| Q12 | Cấu trúc `VAITRO.QuyenHan` và ma trận quyền theo actor/API | Tất cả màn hình |
| Q13 | Số cấp phê duyệt, giá trị `CapPheDuyet`, quy tắc duyệt nhiều vòng | SCR-10 |
| Q14 | Danh sách loại phí, phương thức nộp, trạng thái ký quỹ/phí và quy tắc sửa giao dịch | SCR-12 |
| Q15 | Công thức KPI, SLA, workload và quy tắc tổng hợp báo cáo theo tiền tệ | SCR-02, SCR-17 |
| Q16 | Định nghĩa trường LC bắt buộc theo từng `LOAILC`, quy tắc tương ứng các trường nội dung LC | SCR-13, SCR-14 |
| Q17 | Ràng buộc mỗi sự kiện `LICHSUXULY` phải thuộc nhân viên hay khách hàng; có cho cả hai/null không | SCR-05, SCR-16 |

# 9. Yêu cầu triển khai cho Antigravity

1. Đọc toàn bộ file này trước khi sửa code; đồng thời xem cấu trúc project hiện tại và các skill trong `.agents/skills/`.
2. Tự quyết định UI/UX, visual design, navigation, component, responsive và animation. Không yêu cầu người dùng chọn màu, layout hoặc component.
3. Dùng stack Frontend đã thống nhất của project: HTML5, CSS3, Vanilla JavaScript và Vite; không tự chuyển sang React/Vue/Angular/TypeScript nếu chưa được yêu cầu.
4. Tách rõ `mock data`, `mock service`, `api client` và `api service`. Mặc định chạy với mock; có thể chuyển sang API thật bằng cấu hình mà không viết lại UI.
5. Dùng các endpoint đề xuất trong tài liệu làm contract mock. Đây là endpoint dự kiến, không tuyên bố Backend đã triển khai.
6. Không bỏ chức năng vì khó thiết kế. Các màn hình có thể gom thành tab nhưng vẫn phải đủ hành động, input, output và quyền đã nêu.
7. Không tự thêm bảng/cột/enum nghiệp vụ. Các mục `NEEDS_CONFIRMATION` phải được ghi chú trong code/README và mock một cách minh bạch.
8. Không hard-code dữ liệu mock trực tiếp trong component. Tạo dữ liệu mock có cấu trúc giống response API.
9. Các nút, form, filter, pagination, upload, preview, approval, record deposit/fee và issue simulation phải hoạt động trong mock flow.
10. Xử lý loading, empty, validation, error, success, retry, responsive và giữ dữ liệu form khi API lỗi.
11. Sau khi hoàn thành hoặc thay đổi từng màn hình/API contract, cập nhật `README.md` ở thư mục gốc: route, actor, quyền, chức năng, API method/endpoint, query, request, response, bảng/cột map, quy tắc, lỗi và nội dung cần Backend xác nhận.
12. Thực hiện theo thứ tự nhóm: SCR-01–06 (khách hàng và nền tảng hồ sơ); SCR-07–10 (xử lý và phê duyệt); SCR-11–14 (hạn mức, ký quỹ/phí, phát hành); SCR-15–17 (thông báo, tra cứu, báo cáo); SCR-18–21 (quản trị/danh mục).
13. Không chỉ tạo prototype tĩnh. Các thao tác phải chạy được qua mock service và liên kết đúng luồng giữa các màn hình.
14. Sau cùng chạy kiểm tra toàn bộ luồng chính từ tạo hồ sơ → upload chứng từ → tiếp nhận/kiểm tra → bổ sung nếu cần → thẩm định → phê duyệt → ký quỹ/phí → soạn LC → kiểm tra và phát hành mô phỏng → tra cứu lịch sử.

---

**Kết thúc tài liệu đặc tả IS063 Frontend – 21 màn hình.**
