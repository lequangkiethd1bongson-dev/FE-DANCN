# IS063 – HỆ THỐNG QUẢN LÝ HỒ SƠ MỞ L/C NHẬP KHẨU CHO NGÂN HÀNG THƯƠNG MẠI

> **Tài liệu bàn giao Frontend → Backend (Single Source of Truth)**  
> Trạng thái hiện tại: **Đã nối route và mock workflow cho SCR-01–SCR-21**. Đây là frontend mock; chưa có Backend thật. Chưa xác nhận build/E2E trong phiên này.

---

## Mục lục
- [A. Tổng quan dự án & Các quyết định Database cần thống nhất](#a-tổng-quan-dự-án--các-quy-định-database-cần-thống-nhất)
- [B. Cấu trúc Frontend & Cách chạy dự án](#b-cấu-trúc-frontend--cách-chạy-dự-án)
- [C. Danh sách màn hình](#c-danh-sách-màn-hình)
- [D. Design System](#d-design-system)
- [E. Quy ước API chung](#e-quy-ước-api-chung)
- [F. API Contract chi tiết (Giai đoạn 1)](#f-api-contract-chi-tiết-giai-đoạn-1)
- [G. Quy chuẩn Response & Mã lỗi chung](#g-quy-chuẩn-response--mã-lỗi-chung)
- [H. Quy định hiển thị thông báo tại Frontend](#h-quy-định-hiển-thị-thông-báo-tại-frontend)
- [I. Quy tắc Upload File & Phân quyền 5 Actor](#i-quy-tắc-upload-file--phân-quyền-5-actor)
- [J. Change Log](#j-change-log)
- [K. Bàn giao API và phạm vi triển khai 21 màn hình](#k-bàn-giao-api-và-phạm-vi-triển-khai-21-màn-hình)

---

## A. Tổng quan dự án & Các quyết định Database cần thống nhất

### A.1. Thông tin chung
- **Tên dự án:** IS063 – Hệ thống Quản lý Hồ sơ Mở Thư Tín Dụng (L/C) Nhập Khẩu cho Ngân hàng Thương mại.
- **Mục tiêu:** Số hóa quy trình tiếp nhận, kiểm tra chứng từ, thẩm định hạn mức/ký quỹ, trình phê duyệt, thu phí/ký quỹ và phát hành L/C nhập khẩu với sự tham gia độc lập của 5 Actor.
- **Phạm vi Frontend:** 21 màn hình theo đặc tả; giao diện gọi Mock Services, không khẳng định API Backend đã tồn tại.
- **Công nghệ Frontend:** HTML5, CSS3, Vanilla JavaScript (ES Modules), Tailwind CSS v3.4, Vite v6. (Không dùng React, Vue, Angular, TypeScript).
- **Công nghệ Backend dự kiến:** RESTful API (`/api/v1`), JSON (trừ upload file dùng `multipart/form-data`), xác thực Bearer Token.
- **Database nguồn:** PostgreSQL gồm **19 bảng chuẩn**:
  `BOPHAN`, `VAITRO`, `HANMUC`, `LOAICHUNGTU`, `TRANGTHAI`, `LOAILC`, `KHACHHANGDN`, `BENTHUHUONG`, `NGANHANGLIENQUAN`, `NHANVIEN`, `HOSOLC`, `CHUNGTU`, `YEUCAUBOSUNG`, `KYQUY`, `PHIMOLC`, `PHEDUYET`, `THUTINDUNG`, `LICHSUXULY`, `THAMGIANNGANHANGLC`.

### A.2. Các quyết định Database cần thống nhất (Ghi nhận cho người phụ trách DB & Backend)
Frontend **không tự ý thêm bảng hay cột mới** vào 19 bảng đã cung cấp. Các khoảng trống sau cần được thống nhất trước khi triển khai Backend chính thức:

1. **Chưa có bảng `TAIKHOAN` hoặc thông tin xác thực đăng nhập:**
   - *Hiện trạng:* `KHACHHANGDN` và `NHANVIEN` chỉ có `Email`, chưa có trường lưu `PasswordHash`, trạng thái khóa tài khoản, thời điểm đăng nhập cuối hoặc liên kết SSO/LDAP.
   - *Đề xuất:* Người phụ trách Database bổ sung bảng `TAIKHOAN` (liên kết 1-1 tới `NHANVIEN` hoặc `KHACHHANGDN`, kèm `ActorType`, `TenDangNhap`, `MatKhauHash`, `TrangThai`) hoặc dùng dịch vụ Identity tập trung (Keycloak/OAuth2) trả về JWT chứa `actorCode` và `entityId`.
2. **Chưa có bảng riêng lưu kết quả thẩm định hồ sơ bảo đảm:**
   - *Hiện trạng:* `HANMUC` có `DieuKienKyQuy`, `HOSOLC` có `TyLeKyQuyDeNghi`, nhưng chưa có bảng chi tiết ghi nhận biên bản thẩm định tài sản bảo đảm của Nhân viên Tín dụng (Giai đoạn 4).
   - *Đề xuất:* Xác nhận xem kết quả thẩm định được lưu mở rộng trong `PHEDUYET` (cấp thẩm định) / `LICHSUXULY`, hay bổ sung bảng thẩm định riêng.
3. **Nullability của một số khóa ngoại và trường trong `HOSOLC` chưa được xác định:**
   - *Cần xác nhận:*
     - `HOSOLC.MaHanMuc` (có thể `NULL` khi hồ sơ ở trạng thái Nháp `TT01` hoặc khách hàng mở L/C ký quỹ 100% không dùng hạn mức hay không?).
     - `HOSOLC.MaNVPhuTrach` (`NULL` khi hồ sơ mới tạo/mới nộp chờ phân công Trade Ops).
     - `HOSOLC.NgayNop` (`NULL` khi hồ sơ đang ở trạng thái Nháp).
     - `HOSOLC.GhiChu` (`NULL` được phép).
4. **Cơ chế phân quyền chi tiết ngoài `VAITRO.QuyenHan`:**
   - *Hiện trạng:* `VAITRO.QuyenHan` là thuộc tính đơn, chưa rõ định dạng lưu (JSON array, chuỗi phân tách dấu phẩy, hay cần bảng chuẩn hóa quyền).
   - *Đề xuất:* Backend định nghĩa chuẩn mã quyền (Permission Codes) thống nhất giữa `VAITRO.QuyenHan` và middleware phân quyền theo Actor ở phía server.

---

## B. Cấu trúc Frontend & Cách chạy dự án

### B.1. Cây thư mục
```text
FE-DANCN/
├── index.html                        # Entry HTML5 (mount #app, #toast-region, #modal-root, skip-link)
├── package.json                      # Vite + Tailwind CSS + PostCSS + Autoprefixer
├── postcss.config.js                 # Cấu hình PostCSS
├── tailwind.config.js                # Ánh xạ CSS variables của Design System vào Tailwind utilities
├── vite.config.js                    # Cấu hình Vite dev server (port 5173)
├── README.md                         # Tài liệu bàn giao Backend duy nhất
└── src/
    ├── main.js                       # Khởi tạo CSS và Router
    ├── router.js                     # Hash SPA Router + Role UI Guard + Switch Actor / Logout modal
    ├── styles/
    │   ├── tokens.css                # 3-layer Design Tokens (Primitive -> Semantic -> Component)
    │   ├── components.css            # Chuẩn style cho Card, Button, Input, Badge, Table, Modal, Toast
    │   └── main.css                  # Entry stylesheet kết hợp tokens + components + Tailwind
    ├── constants/
    │   ├── actors.js                 # Định nghĩa 5 Actor độc lập và menu điều hướng riêng
    │   └── statuses.js               # Ánh xạ mã TRANGTHAI sang Badge variant
    ├── utils/
    │   ├── format.js                 # escapeHtml, Intl.NumberFormat, Intl.DateTimeFormat
    │   └── icons.js                  # Bộ icon SVG vector đồng nhất (stroke 1.8px)
    ├── mocks/
    │   └── db.mock.js                # Dữ liệu Mock mô phỏng 19 bảng PostgreSQL
    ├── services/
    │   ├── api-client.js             # Response envelope chuẩn + mô phỏng lỗi mạng/403/500
    │   ├── auth.service.js           # Mock Auth service (login, me, logout)
    │   ├── dashboard.service.js      # Dashboard theo Actor
    │   ├── lc-request.service.js     # Tạo/sửa/nộp hồ sơ và dữ liệu lựa chọn
    │   ├── document.service.js       # Upload, phản hồi bổ sung, tải file mock
    │   ├── workflow.service.js       # Hồ sơ, kiểm tra, thẩm định, phê duyệt, phát hành
    │   └── admin.service.js          # CRUD danh mục, tìm kiếm, báo cáo, nhật ký
    ├── components/
    │   ├── badge.js                  # Component Badge trạng thái
    │   ├── data-table.js             # Component Bảng dữ liệu (Search, Filter, Pagination, States)
    │   ├── layout.js                 # Layout dùng chung (Sidebar, Header, Breadcrumb, Main)
    │   ├── modal.js                  # Modal xác nhận dùng HTML5 <dialog>
    │   ├── state-view.js             # Loading skeleton, Empty state, Error state + Retry
    │   ├── page-helpers.js           # Helpers form, bảng và timeline
    │   └── toast.js                  # Thông báo Toast (aria-live="polite")
    └── pages/
        ├── login.page.js             # AUTH-01: Đăng nhập Mock 5 Actor
        ├── design-system.page.js     # SYS-DS-01: Trang kiểm thử Design System
        ├── actor-dashboards.page.js  # 5 màn hình Dashboard theo từng Actor
        ├── lc-application.page.js    # Danh sách, tạo/sửa/chi tiết, chứng từ
        ├── lc-workflow.page.js       # Tiếp nhận đến phát hành LC
        ├── admin-operations.page.js  # Quản trị, báo cáo, tra cứu, thông báo
        └── stage-placeholder.page.js # Placeholder cho route chưa có màn hình riêng
```

### B.2. Cách chạy dự án
Yêu cầu: Node.js >= 18 và npm.
```bash
# 1. Cài đặt dependencies
npm install

# 2. Chạy môi trường phát triển (mặc định http://localhost:5173)
npm run dev

# 3. Build kiểm tra bản production
npm run build
```
> **Lưu ý kiểm thử Mock:** Tại màn hình Đăng nhập (`#/login`), chọn nhanh 1 trong 5 Actor ở khối "Chọn nhanh vai trò kiểm thử" và nhấn **Đăng nhập với vai trò đã chọn**. Sau khi đăng nhập, có thể bấm **Đổi vai trò kiểm thử** ở cuối Sidebar hoặc chọn các chế độ mô phỏng lỗi (`Empty`, `Network Error`, `HTTP 403`) ở góc phải bảng dữ liệu.

---

## C. Danh sách màn hình

### C.1. SCR-01–SCR-02 và màn hình nền tảng bổ sung

| Mã màn hình | Tên màn hình | Actor sử dụng | Đường dẫn UI | Mục đích | Thao tác chính | Trạng thái | API sử dụng |
|---|---|---|---|---|---|---|---|
| `SCR-01 / AUTH-01` | Đăng nhập hệ thống (Mock Login) | Tất cả 5 Actor | `#/login` | Xác thực phiên làm việc & chọn vai trò kiểm thử | Chọn actor, nhập email/mật khẩu, kiểm tra validation | **Đã triển khai mock** | `POST /api/v1/auth/login`, `GET /api/v1/auth/me`, `POST /api/v1/auth/logout` |
| `SCR-02 / KH-DASH-01` | Dashboard hồ sơ | Khách hàng doanh nghiệp | `#/customer/dashboard` | Theo dõi hồ sơ, hạn mức và nhắc bổ sung | Tìm kiếm, lọc trạng thái, phân trang, xem hồ sơ | **Đã triển khai mock** | Dashboard summary/work-queue/activity contract tại mục K.2 |
| `SCR-02 / TO-DASH-01` | Dashboard Trade Ops | Nhân viên Trade Ops | `#/trade-ops/dashboard` | Theo dõi hàng đợi tiếp nhận, kiểm tra và phát hành | Tìm kiếm, lọc trạng thái, phân trang, xem hồ sơ | **Đã triển khai mock** | Dashboard summary/work-queue/activity contract tại mục K.2 |
| `SCR-02 / TD-DASH-01` | Dashboard Tín dụng | Nhân viên Tín dụng | `#/credit/dashboard` | Theo dõi thẩm định và hạn mức | Tìm kiếm, lọc trạng thái, phân trang, xem hồ sơ | **Đã triển khai mock** | Dashboard summary/work-queue/activity contract tại mục K.2 |
| `SCR-02 / QL-DASH-01` | Dashboard Cấp quản lý | Cấp quản lý | `#/manager/dashboard` | Theo dõi phê duyệt và kết quả xử lý | Tìm kiếm, lọc trạng thái, phân trang, xem hồ sơ | **Đã triển khai mock** | Dashboard summary/work-queue/activity contract tại mục K.2 |
| `SCR-02 / QT-DASH-01` | Dashboard Quản trị | Quản trị viên | `#/admin/dashboard` | Theo dõi danh mục và nhật ký hệ thống | Tìm kiếm nhật ký, phân trang | **Đã triển khai mock** | Dashboard summary/work-queue/activity contract tại mục K.2 |
| `SYS-DS-01` | Design System IS063 (bổ sung, không thuộc 21 màn hình nghiệp vụ) | QA/Dev | `#/design-system` | Kiểm chuẩn màu, nút, badge, modal và states | Xem mẫu UI, kích hoạt Toast, mở Modal `<dialog>` | **Đã triển khai** | Không cần API |

### C.2. SCR-03–SCR-21: route và phạm vi mock hiện tại

| Mã | Màn hình / Actor | Route UI | Input chính → Output/thao tác |
|---|---|---|---|
| SCR-03 | Danh sách hồ sơ LC / Khách hàng, Trade Ops, Tín dụng, Quản lý, Admin | `#/customer/lc`, `#/trade-ops/applications`, `#/credit/applications`, `#/manager/applications`, `#/admin/applications` | Từ khóa, trạng thái, loại LC, ngày, nhân viên, sắp xếp, trang, chế độ bảng/thẻ → danh sách hồ sơ và điều hướng chi tiết |
| SCR-04 | Tạo yêu cầu mở LC / Khách hàng | `#/customer/lc/create` | Bên thụ hưởng, loại LC, hợp đồng, hàng hóa, số tiền/tiền tệ, tỷ lệ ký quỹ, hạn mức/ghi chú → tạo hồ sơ nháp và chuyển đến chi tiết |
| SCR-05 | Chi tiết và theo dõi / actor có quyền | `#/{customer|trade-ops|credit|manager|admin}/lc/:id` | Mã hồ sơ → thông tin hồ sơ, chứng từ, yêu cầu bổ sung, khoản thu, LC và lịch sử theo quyền actor |
| SCR-06 | Chứng từ và bổ sung / Khách hàng, Trade Ops xem | `#/customer/documents`, `#/customer/lc/:id/documents`, `#/trade-ops/lc/:id/documents` | Hồ sơ, loại chứng từ, file, số hiệu, tên, ghi chú; phản hồi bổ sung → metadata chứng từ, kết quả tải file/ghi nhận phản hồi |
| SCR-07 | Hàng đợi tiếp nhận / Trade Ops | `#/trade-ops/intake` | Từ khóa/trạng thái/trang → danh sách; thao tác tiếp nhận hồ sơ |
| SCR-08 | Kiểm tra hồ sơ và chứng từ / Trade Ops | `#/trade-ops/lc/:id/check` | Kết quả kiểm tra từng chứng từ, ghi chú, nội dung và hạn bổ sung, kết luận → cập nhật hồ sơ hoặc tạo yêu cầu bổ sung |
| SCR-09 | Điều kiện mở LC và tài sản bảo đảm / Trade Ops, Tín dụng | `#/trade-ops/lc/:id/assessment`, `#/credit/lc/:id/assessment` | Kết quả hạn mức/tỷ lệ ký quỹ/điều kiện LC; nếu ký quỹ <100% thì kết luận và ghi chú tài sản bảo đảm → kết quả thẩm định mock |
| SCR-10 | Phê duyệt hồ sơ / Quản lý | `#/manager/approvals`, `#/manager/approvals/:id` | Quyết định, ý kiến, lý do từ chối → cập nhật kết quả phê duyệt/trạng thái/lịch sử |
| SCR-11 | Hạn mức tín dụng / Tín dụng | `#/credit/limits` | Từ khóa, trạng thái; thông tin khách hàng, số tiền, tiền tệ, hiệu lực, điều kiện → tạo/cập nhật hạn mức mock |
| SCR-12 | Ký quỹ và phí / Trade Ops | `#/trade-ops/issuance`, `#/trade-ops/lc/:id/payments` | Khoản thu, số tiền, tiền tệ, ngày, phương thức, trạng thái, ghi chú → tạo/cập nhật khoản ký quỹ/phí |
| SCR-13 | Soạn thư tín dụng / Trade Ops | `#/trade-ops/lc/:id/draft` | Trường nội dung thư và ngân hàng tham gia → kiểm tra dữ liệu bản nháp; bản nháp chỉ lưu trong bộ nhớ mock |
| SCR-14 | Kiểm tra cuối và phát hành / Trade Ops | `#/trade-ops/lc/:id/issue` | Xác nhận phát hành và dữ liệu sẵn sàng → mô phỏng tạo LC/liên kết ngân hàng; không gửi SWIFT/thanh toán |
| SCR-15 | Trung tâm thông báo / Tất cả actor | `#/customer/notifications`, `#/trade-ops/notifications`, `#/credit/notifications`, `#/manager/notifications`, `#/admin/notifications` | Danh sách/đánh dấu đã đọc/mở hồ sơ → thông báo suy ra từ nhật ký; trạng thái đọc chỉ trong phiên |
| SCR-16 | Tra cứu và lịch sử / các actor được phép | `#/customer/search`, `#/trade-ops/history`, `#/manager/search`, `#/admin/search` | Từ khóa, trạng thái, khoảng ngày, trang → hồ sơ khớp và lịch sử có quyền xem |
| SCR-17 | Báo cáo và thống kê / Quản lý, Admin | `#/manager/reports`, `#/admin/reports` | Từ/đến ngày, trạng thái, loại LC, nhân viên, tiền tệ → KPI, phân trạng thái, giá trị tách theo tiền tệ, workload mock |
| SCR-18 | Quản lý nhân viên / Admin | `#/admin/employees` | Từ khóa, trạng thái, trường nhân viên/bộ phận/vai trò → danh sách, tạo/cập nhật mock |
| SCR-19 | Bộ phận và vai trò / Admin | `#/admin/organization` | Từ khóa, trạng thái, dữ liệu bộ phận/vai trò → danh sách, tạo/cập nhật mock |
| SCR-20 | Danh mục nghiệp vụ / Admin | `#/admin/master-data` | Chọn danh mục, tìm kiếm, dữ liệu trạng thái/loại LC/loại chứng từ → danh sách, tạo/cập nhật mock |
| SCR-21 | Khách hàng, bên thụ hưởng, ngân hàng / Admin | `#/admin/parties` | Chọn nhóm, tìm kiếm, dữ liệu bên liên quan → danh sách, tạo/cập nhật mock |

Các màn hình có thể dùng chung component/page module nhưng route được bảo vệ theo actor ở router, không dựa riêng vào việc ẩn menu. Chế độ thẻ/bảng được hỗ trợ ở các danh sách dùng DataTable.

---

## D. Design System

Design System được định nghĩa tập trung tại [tokens.css](src/styles/tokens.css), [components.css](src/styles/components.css) và [tailwind.config.js](tailwind.config.js).

### D.1. Bảng màu thống nhất — *Mineral Teal & Signal Transit*
Loại bỏ phong cách Navy – Trắng truyền thống; hướng tới sự **tươi mới, minh bạch của Tài chính – Ngân hàng** kết hợp **tính năng động của Logistics** và giảm mỏi mắt khi thao tác dữ liệu bảng trong thời gian dài:

| Vai trò màu | CSS Variable | Giá trị Hex | Mục đích sử dụng |
|---|---|---|---|
| Nền chính (Canvas) | `--bg-canvas` | `#F4F7F6` | Nền trang tổng thể (sắc khoáng dịu, tránh lóa mắt như `#FFFFFF` toàn màn hình) |
| Bề mặt chính (Surface) | `--bg-surface` | `#FFFFFF` | Card, bảng dữ liệu, modal, form |
| Bề mặt phụ (Subtle) | `--bg-surface-subtle` | `#EEF3F1` | Header bảng, vùng hover nhẹ, hộp thông tin phụ |
| Chủ đạo (Primary) | `--color-primary` | `#0F766E` | Deep Emerald Teal — nút hành động chính, mục active trên Sidebar, liên kết, mã hồ sơ |
| Chủ đạo Hover / Active | `--color-primary-hover` / `-active` | `#115E59` / `#134E4A` | Trạng thái hover, nhấn nút chính và panel thương hiệu đăng nhập |
| Điểm nhấn (Accent) | `--color-accent` | `#EA580C` | Signal Transit Orange — nút CTA nổi bật thứ cấp, chỉ báo điều phối Logistics |
| Chữ chính (Ink) | `--text-primary` | `#132220` | Charcoal Teal đậm (tương phản ≥ 12:1 trên nền sáng) |
| Chữ phụ (Secondary / Muted) | `--text-secondary` / `--text-muted` | `#475D5A` / `#647A77` | Nhãn biểu mẫu, tiêu đề cột, thông tin phụ (đạt chuẩn WCAG AA ≥ 4.5:1) |
| Đường viền (Border) | `--border-default` / `--border-strong` | `#D7E1DF` / `#B8C7C4` | Viền card, bảng, đường phân cách, khung input |

### D.2. Màu trạng thái nghiệp vụ (Badge)
- **Success** (`ds-badge-success` – `TT07`, `TT08`, `PHE_DUYET`): Chữ `#15803D`, dot `#16A34A`, nền `#ECFDF5`, viền `#BBF7D0`.
- **Warning** (`ds-badge-warning` – `TT04`, `TT05`): Chữ `#A16207`, dot `#CA8A04`, nền `#FEFCE8`, viền `#FEF08A`.
- **Error** (`ds-badge-error` – `TT09`, `TU_CHOI`): Chữ `#B91C1C`, dot `#DC2626`, nền `#FEF2F2`, viền `#FECACA`.
- **Info / Pending** (`ds-badge-info` – `TT02`, `TT03`, `TT06`): Chữ `#0369A1`, dot `#0284C7`, nền `#F0F9FF`, viền `#BAE6FD`.
- **Neutral** (`ds-badge-neutral` – `TT01`): Chữ `#475D5A`, dot `#647A77`, nền `#EEF3F1`, viền `#D7E1DF`.

### D.3. Typography, Spacing & Components
- **Typography:**
  - UI & Heading: `'Be Vietnam Pro', system-ui, sans-serif` (hỗ trợ đầy đủ dấu tiếng Việt).
  - Mã hồ sơ, số tiền, ngày tháng, SWIFT, MST: `'JetBrains Mono', monospace` kèm `font-variant-numeric: tabular-nums`.
- **Spacing & Radius:** Hệ lưới 4px/8px; Sidebar `268px`, Header `64px`, bo góc chuẩn `6px / 8px / 12px / 16px`.
- **Components chuẩn hóa:**
  - **Button (`.ds-btn`):** Biến thể `primary`, `accent`, `secondary`, `ghost`, `danger`, kích thước `sm` (`32px`), mặc định (`38px`), `lg` (`44px`).
  - **Input / Select / Textarea (`.ds-input`, `.ds-select`, `.ds-textarea`):** Chiều cao `40px`, trạng thái lỗi dùng `aria-invalid="true"` + `.ds-field-error` ngay dưới trường.
  - **Danh sách dữ liệu (`.ds-table`, `.ds-data-card`):** Có thể chuyển giữa dạng bảng cuộn ngang khi màn hình hẹp và dạng thẻ responsive; tìm kiếm, lọc trạng thái và phân trang được giữ nguyên ở cả hai chế độ.
  - **Modal (`dialog.ds-modal`):** Dùng HTML5 `<dialog>` gọi `showModal()`, khóa cuộn nền bằng `overscroll-behavior: contain`, hỗ trợ phím `Escape` và đóng khi bấm backdrop.
  - **Notification (`.ds-toast`):** Hiển thị trong vùng `aria-live="polite"`, phân loại `success`, `error`, `warning`, `info`.
- **Responsive:** Mobile-first (`< 1024px` ẩn Sidebar thành Drawer trượt có nút mở trên Header; Grid KPI tự chuyển `1 → 2 → 4` cột; Bảng dữ liệu có thanh cuộn ngang chống vỡ layout).

### D.4. Motion Design System
- **Tokens dùng chung** ở `src/styles/tokens.css`: `--duration-fast` (120ms), `--duration-normal` (180ms), `--duration-slow` (240ms), `--duration-exit` (130ms), `--duration-page` (200ms); easing chuẩn, entrance, exit và emphasized được định nghĩa tập trung.
- **Chuyển trang:** Hash router giữ nguyên sidebar và header khi actor không đổi; chỉ cập nhật `#main-content`. Dùng View Transitions API nếu trình duyệt hỗ trợ, nếu không thì áp dụng CSS fade/translate ngắn cho nội dung mới. `prefers-reduced-motion` tắt chuyển động không thiết yếu.
- **Trạng thái điều hướng:** vị trí cuộn và bộ lọc/tìm kiếm/trang/chế độ bảng-thẻ của danh sách được giữ trong bộ nhớ ứng dụng trong phiên SPA khi quay lại route (không qua reload). Dữ liệu UI này không được ghi vào LocalStorage.
- **Shell và tương tác:** Drawer mobile trượt kèm backdrop mờ; sidebar desktop có chế độ thu gọn; menu tài khoản có mở/đóng mềm, đóng bằng Escape hoặc click ngoài. Focus được chuyển tới nội dung chính khi đổi route và trả về nút điều khiển khi đóng Drawer/menu bằng bàn phím.
- **Modal/Toast:** modal dùng native `<dialog>`, khóa nền và đóng có exit transition; thao tác xác nhận có trạng thái loading, vô hiệu hóa nút lặp và hiển thị lỗi ngay trong hộp thoại. Toast có enter/exit animation và timer được hủy khi người dùng đóng thủ công.
- **Thành phần dữ liệu:** KPI chỉ stagger một lần mỗi lần mount dashboard, không count-up số liệu tài chính; timeline chỉ stagger nhẹ; tiến độ báo cáo chuyển bằng width transition; bảng, input, button, badge và thẻ có phản hồi ngắn, không animate lại khi gõ/lọc.
- **Tính tiếp cận/hiệu năng:** chuyển động ưu tiên `opacity`/`transform`; CSS cung cấp fallback; reduced-motion giảm thời lượng, độ trễ và lặp animation. Không thêm thư viện animation hoặc tạo tiến độ upload giả khi Mock Service không cung cấp dữ liệu tiến độ.

---

## E. Quy ước API chung

- **API Prefix:** `/api/v1`
- **Giao thức:** RESTful JSON (`Content-Type: application/json`), riêng upload chứng từ dùng `multipart/form-data`.
- **Đặt tên trường JSON:** `camelCase`; mỗi trường phải ghi rõ ánh xạ về tên bảng và cột PostgreSQL.
- **Định dạng thời gian:** ISO 8601 có múi giờ (ví dụ: `2026-12-08T10:00:00+07:00`) đối với `TIMESTAMP`, và `YYYY-MM-DD` đối với `DATE`.
- **Tiền tệ:** Luôn tách riêng số tiền (`number`) và mã tiền tệ (`currency`, ánh xạ `LoaiTien` ví dụ `"USD"`, `"EUR"`, `"VND"`).
- **Phân trang & Lọc:** Dùng Query Parameters (`page`, `pageSize`, `search`, `statusId`, …).
- **Xác thực dự kiến:** `Authorization: Bearer <accessToken>`.  
  *(Quyết định cần xác nhận: Cơ chế phát hành JWT/Session phụ thuộc vào việc thống nhất bảng `TAIKHOAN` hoặc Identity Provider).*
- **Bảo mật thông báo:** Tuyệt đối **không** trả SQL, stack trace, tên class hoặc chi tiết nội bộ Backend về cho Frontend.

---

## F. API Contract chi tiết (Giai đoạn 1)

### API 1: Đăng nhập hệ thống (Mock Login ở FE – Chờ chốt bảng `TAIKHOAN`)

1. **Tên chức năng:** Đăng nhập vào hệ thống IS063 theo Actor.
2. **Actor được phép sử dụng:** Tất cả 5 Actor (`KHACH_HANG_DN`, `TRADE_OPS`, `TIN_DUNG`, `CAP_QUAN_LY`, `QUAN_TRI_VIEN`).
3. **HTTP Method:** `POST`
4. **Endpoint:** `/api/v1/auth/login`
5. **Mục đích API:** Xác thực thông tin đăng nhập, xác định Actor (`actorCode`) và trả về `accessToken` cùng hồ sơ người dùng (`NHANVIEN` hoặc `KHACHHANGDN`).
6. **Authentication:** Không yêu cầu token trước khi đăng nhập.
7. **Authorization:** Public endpoint; Backend đối chiếu tài khoản với vai trò (`VAITRO`) hoặc doanh nghiệp (`KHACHHANGDN`).
8. **Path Parameters:** Không có.
9. **Query Parameters:** Không có.
10. **Headers:** `Content-Type: application/json`
11. **Request Body:**
```json
{
  "username": "tradeops@bank-is063.vn",
  "password": "Password@123",
  "actorCode": "TRADE_OPS"
}
```
> *Ánh xạ DB:* `username` đối chiếu dự kiến `NHANVIEN.Email` hoặc `KHACHHANGDN.Email` (hoặc `TAIKHOAN.TenDangNhap` sau khi thống nhất DB). `actorCode` dùng cho môi trường kiểm thử/xác nhận đúng cổng đăng nhập; khuyến nghị Backend tự suy ra `actorCode` từ `VAITRO.MaVaiTro` hoặc loại thực thể ở bản production.
12. **Response thành công (200 OK):**
```json
{
  "success": true,
  "message": "Đăng nhập hệ thống thành công.",
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "tokenType": "Bearer",
    "expiresIn": 3600,
    "user": {
      "entityId": "NV001",
      "username": "tradeops@bank-is063.vn",
      "displayName": "Nguyễn Thị Minh Thư",
      "email": "thu.ntm@bank-is063.vn",
      "orgName": "Phòng Thanh toán Quốc tế (Trade Ops)",
      "department": "BP01 – Thanh toán Quốc tế",
      "actorCode": "TRADE_OPS",
      "actorLabel": "Nhân viên Trade Ops",
      "roleId": "VT02"
    }
  },
  "meta": null
}
```
13. **Response lỗi (422 Unprocessable Entity / 401 Unauthorized):**
```json
{
  "success": false,
  "message": "Thông tin đăng nhập chưa hợp lệ.",
  "error": {
    "code": "VALIDATION_ERROR",
    "details": [
      {
        "field": "username",
        "code": "REQUIRED",
        "message": "Tên đăng nhập hoặc email không được để trống."
      }
    ]
  },
  "traceId": "req-auth-001"
}
```
14. **HTTP Status Code:** `200`, `400`, `401`, `403` (tài khoản bị khóa), `422`, `500`.
15. **Validation:**
    - `username`: bắt buộc, không rỗng, định dạng email hợp lệ nếu đăng nhập bằng email.
    - `password`: bắt buộc, độ dài tối thiểu 6 ký tự.
    - `actorCode`: thuộc 1 trong 5 giá trị (`KHACH_HANG_DN`, `TRADE_OPS`, `TIN_DUNG`, `CAP_QUAN_LY`, `QUAN_TRI_VIEN`).
16. **Các bảng Database liên quan:** `NHANVIEN`, `VAITRO`, `BOPHAN`, `KHACHHANGDN` *(và bảng `TAIKHOAN` – cần xác nhận bổ sung)*.
17. **Các trường Database được đọc:** `NHANVIEN.MaNV`, `NHANVIEN.HoTen`, `NHANVIEN.Email`, `NHANVIEN.MaBoPhan`, `NHANVIEN.MaVaiTro`, `NHANVIEN.TrangThaiLamViec`, `BOPHAN.TenBoPhan`, `VAITRO.MaVaiTro`, `VAITRO.TenVaiTro`, `VAITRO.QuyenHan`, `KHACHHANGDN.MaKHDN`, `KHACHHANGDN.TenDoanhNghiep`, `KHACHHANGDN.Email`, `KHACHHANGDN.HoTenNguoiDaiDien`, `KHACHHANGDN.TrangThai`.
18. **Các trường Database được thêm/sửa:** Không thay đổi dữ liệu 19 bảng nghiệp vụ (nếu có log đăng nhập sẽ ghi bảng auth sau khi thống nhất).
19. **Quy tắc nghiệp vụ Backend phải xử lý:**
    - Kiểm tra `NHANVIEN.TrangThaiLamViec` hoặc `KHACHHANGDN.TrangThai` phải đang hoạt động; nếu ngừng hoạt động trả `403 FORBIDDEN`.
    - Không gộp vai trò nhân viên: `VT02` → `TRADE_OPS`, `VT03` → `TIN_DUNG`, `VT04` → `CAP_QUAN_LY`, `VT05` → `QUAN_TRI_VIEN`.
    - Không trả mật khẩu hoặc thông tin hash trong payload.
20. **Transaction:** Không yêu cầu transaction ghi dữ liệu.
21. **Các API khác cần gọi trước hoặc sau:** Sau khi `200 OK`, Frontend điều hướng về Dashboard tương ứng (`GET /api/v1/{actor}/dashboard`).
22. **Hành vi Frontend khi nhận kết quả:**
    - Thành công: Hiển thị Toast `"Đăng nhập hệ thống thành công"`, điều hướng đến Dashboard của Actor tương ứng.
    - `422`: Gắn `aria-invalid="true"` và hiện thông báo ngay dưới input `username` / `password`, focus trường lỗi đầu tiên, giữ nguyên dữ liệu đã nhập.
    - `401` / `500` / `Network Error`: Hiện banner lỗi + Toast, mở khóa nút submit để cho phép thử lại.

---

### API 2: Lấy thông tin phiên đăng nhập hiện tại

1. **Tên chức năng:** Xác thực phiên làm việc hiện tại (`me`).
2. **Actor được phép sử dụng:** Tất cả 5 Actor đã đăng nhập.
3. **HTTP Method:** `GET`
4. **Endpoint:** `/api/v1/auth/me`
5. **Mục đích API:** Kiểm tra token còn hiệu lực và lấy thông tin Actor/nhân sự hiện tại khi tải lại trang.
6. **Authentication:** Bắt buộc `Authorization: Bearer <accessToken>`.
7. **Authorization:** Mọi user có token hợp lệ.
8. **Path Parameters:** Không có.
9. **Query Parameters:** Không có.
10. **Headers:** `Authorization: Bearer <accessToken>`
11. **Request Body:** Không có.
12. **Response thành công (200 OK):**
```json
{
  "success": true,
  "message": "Lấy thông tin phiên làm việc thành công.",
  "data": {
    "user": {
      "entityId": "KHDN001",
      "username": "khachhang@minhphat.vn",
      "displayName": "Võ Thành Long",
      "email": "import@minhphat-logistics.vn",
      "orgName": "Công ty TNHH Thương mại Xuất nhập khẩu Minh Phát",
      "department": "Khách hàng Doanh nghiệp",
      "actorCode": "KHACH_HANG_DN",
      "actorLabel": "Khách hàng doanh nghiệp",
      "roleId": null
    }
  },
  "meta": null
}
```
13. **Response lỗi (401 Unauthorized):**
```json
{
  "success": false,
  "message": "Phiên đăng nhập đã hết hạn hoặc chưa đăng nhập.",
  "error": {
    "code": "UNAUTHENTICATED",
    "details": []
  },
  "traceId": "req-auth-002"
}
```
14. **HTTP Status Code:** `200`, `401`, `500`.
15. **Validation:** Token hợp lệ, chưa hết hạn, chưa bị thu hồi.
16. **Các bảng Database liên quan:** `NHANVIEN`, `VAITRO`, `BOPHAN`, `KHACHHANGDN`.
17. **Các trường Database được đọc:** Tương tự API 1.
18. **Các trường Database được thêm/sửa:** Không có.
19. **Quy tắc nghiệp vụ Backend phải xử lý:** Nếu tài khoản/nhân viên bị khóa sau khi cấp token, vẫn trả `401` hoặc `403`.
20. **Transaction:** Không.
21. **Các API khác cần gọi trước hoặc sau:** Gọi trước khi tải các màn hình nghiệp vụ khi reload app.
22. **Hành vi Frontend khi nhận kết quả:** Nếu `401`, xóa phiên hiện tại, hiển thị thông báo hết phiên và chuyển về `#/login`.

---

### API 3: Đăng xuất hệ thống

1. **Tên chức năng:** Đăng xuất khỏi phiên làm việc.
2. **Actor được phép sử dụng:** Tất cả 5 Actor đã đăng nhập.
3. **HTTP Method:** `POST`
4. **Endpoint:** `/api/v1/auth/logout`
5. **Mục đích API:** Thu hồi token hoặc kết thúc phiên trên Backend.
6. **Authentication:** Bắt buộc `Authorization: Bearer <accessToken>`.
7. **Authorization:** User hiện tại.
8. **Path Parameters:** Không có.
9. **Query Parameters:** Không có.
10. **Headers:** `Authorization: Bearer <accessToken>`
11. **Request Body:** `{}` (rỗng).
12. **Response thành công (200 OK):**
```json
{
  "success": true,
  "message": "Đã đăng xuất khỏi hệ thống.",
  "data": {
    "loggedOut": true
  },
  "meta": null
}
```
13. **Response lỗi (401 Unauthorized):** Chuẩn `UNAUTHENTICATED`.
14. **HTTP Status Code:** `200`, `401`, `500`.
15. **Validation:** Kiểm tra token gửi kèm.
16. **Các bảng Database liên quan:** Bảng lưu token/session *(nếu Backend áp dụng blacklist/refresh token)*.
17. **Các trường Database được đọc:** Token ID.
18. **Các trường Database được thêm/sửa:** Đánh dấu thu hồi token (nếu có).
19. **Quy tắc nghiệp vụ Backend phải xử lý:** Vô hiệu hóa token hiện tại; dù token sắp hết hạn vẫn xử lý idempotent an toàn.
20. **Transaction:** Không bắt buộc.
21. **Các API khác cần gọi trước hoặc sau:** Sau khi xong chuyển về `#/login`.
22. **Hành vi Frontend khi nhận kết quả:** Mở modal xác nhận trước khi gọi API; nhận `200 OK` hiện Toast `"Đã đăng xuất"` và điều hướng về `#/login`.

---

### API 4: Dashboard Khách hàng doanh nghiệp (`KH-DASH-01`)

1. **Tên chức năng:** Lấy số liệu thống kê tổng quan và danh sách hồ sơ L/C gần đây của Khách hàng doanh nghiệp.
2. **Actor được phép sử dụng:** `KHACH_HANG_DN`.
3. **HTTP Method:** `GET`
4. **Endpoint:** `/api/v1/customer/dashboard`
5. **Mục đích API:** Cung cấp KPI tổng số hồ sơ, hồ sơ đang xử lý, hồ sơ cần bổ sung, hạn mức còn lại, nhắc nhở bổ sung và danh sách hồ sơ L/C thuộc đúng doanh nghiệp đang đăng nhập.
6. **Authentication:** Bắt buộc `Authorization: Bearer <accessToken>`.
7. **Authorization:** Chỉ `KHACH_HANG_DN`. Các Actor khác gọi sẽ nhận `403 FORBIDDEN`. Dữ liệu bắt buộc lọc theo `MaKHDN` lấy từ token (không lấy `customerId` từ client để tránh IDOR).
8. **Path Parameters:** Không có.
9. **Query Parameters:**
   - `search` (`string`, optional): tìm theo `MaHoSoLC`, `SoHopDongNgoaiThuong`, `TenBenThuHuong`, `MoTaHangHoa`.
   - `statusId` (`string`, optional, default `"ALL"`): lọc theo `HOSOLC.MaTrangThai`.
   - `page` (`integer`, optional, default `1`).
   - `pageSize` (`integer`, optional, default `5`).
10. **Headers:** `Authorization: Bearer <accessToken>`
11. **Request Body:** Không có.
12. **Response thành công (200 OK):**
```json
{
  "success": true,
  "message": "Lấy dữ liệu tổng quan Khách hàng doanh nghiệp thành công.",
  "data": {
    "customer": {
      "customerId": "KHDN001",
      "companyName": "Công ty TNHH Thương mại Xuất nhập khẩu Minh Phát",
      "taxCode": "0312456789",
      "representativeName": "Võ Thành Long"
    },
    "kpis": {
      "totalRequests": 4,
      "inProgressCount": 1,
      "supplementRequiredCount": 1,
      "issuedCount": 1,
      "creditLimitTotal": 2500000,
      "creditLimitRemaining": 1903000,
      "creditLimitCurrency": "USD"
    },
    "pendingSupplements": [
      {
        "maYeuCauBS": "YCBS001",
        "maHoSoLC": "HS-LC-2026-002",
        "noiDungYeuCau": "Bổ sung phụ lục hợp đồng xác nhận cảng dỡ hàng (Cat Lai Port)...",
        "hanBoSung": "2026-12-10T17:00:00+07:00",
        "trangThaiPhanHoi": "CHO_BO_SUNG"
      }
    ],
    "statuses": [
      { "maTrangThai": "TT01", "tenTrangThai": "Nháp" }
    ],
    "items": [
      {
        "requestId": "HS-LC-2026-001",
        "customerId": "KHDN001",
        "customerName": "Công ty TNHH Thương mại Xuất nhập khẩu Minh Phát",
        "beneficiaryId": "BTH001",
        "beneficiaryName": "Shenzhen Pacific Electronics Co., Ltd",
        "beneficiaryCountry": "Trung Quốc",
        "lcTypeId": "LC01",
        "lcTypeName": "Irrevocable L/C trả ngay (At Sight)",
        "statusId": "TT06",
        "statusName": "Chờ cấp quản lý phê duyệt",
        "creditLimitId": "HM001",
        "contractNumber": "HDNK-MP-2026/018",
        "requestedAmount": 185000,
        "currency": "USD",
        "requestedDepositRate": 15,
        "createdAt": "2026-12-01T09:15:00+07:00",
        "submittedAt": "2026-12-01T14:20:00+07:00"
      }
    ]
  },
  "meta": {
    "page": 1,
    "pageSize": 5,
    "totalItems": 4,
    "totalPages": 1
  }
}
```
> *Ánh xạ DB chính:* `requestId` ← `HOSOLC.MaHoSoLC`, `customerId` ← `HOSOLC.MaKHDN`, `beneficiaryId` ← `HOSOLC.MaBTH`, `lcTypeId` ← `HOSOLC.MaLoaiLC`, `statusId` ← `HOSOLC.MaTrangThai`, `creditLimitId` ← `HOSOLC.MaHanMuc`, `contractNumber` ← `HOSOLC.SoHopDongNgoaiThuong`, `requestedAmount` ← `HOSOLC.SoTienDeNghi`, `currency` ← `HOSOLC.LoaiTien`, `requestedDepositRate` ← `HOSOLC.TyLeKyQuyDeNghi`, `createdAt` ← `HOSOLC.NgayTao`, `submittedAt` ← `HOSOLC.NgayNop`.
13. **Response lỗi (403 Forbidden):**
```json
{
  "success": false,
  "message": "Bạn không có quyền thực hiện thao tác này.",
  "error": {
    "code": "FORBIDDEN",
    "details": []
  },
  "traceId": "req-kh-001"
}
```
14. **HTTP Status Code:** `200`, `400`, `401`, `403`, `500`.
15. **Validation:** `page >= 1`, `1 <= pageSize <= 100`.
16. **Các bảng Database liên quan:** `KHACHHANGDN`, `HOSOLC`, `BENTHUHUONG`, `LOAILC`, `TRANGTHAI`, `HANMUC`, `YEUCAUBOSUNG`.
17. **Các trường Database được đọc:** Toàn bộ cột hiển thị của `HOSOLC`, `KHACHHANGDN.TenDoanhNghiep`, `KHACHHANGDN.MaSoThue`, `KHACHHANGDN.HoTenNguoiDaiDien`, `BENTHUHUONG.TenBenThuHuong`, `BENTHUHUONG.QuocGia`, `LOAILC.TenLoaiLC`, `TRANGTHAI.TenTrangThai`, `HANMUC.*`, `YEUCAUBOSUNG.*`.
18. **Các trường Database được thêm/sửa:** Không có (Read-only).
19. **Quy tắc nghiệp vụ Backend phải xử lý:**
    - Bắt buộc lọc `HOSOLC.MaKHDN = token.entityId` và `HANMUC.MaKHDN = token.entityId`.
    - Tính `creditLimitRemaining` bằng tổng hạn mức hiệu lực trừ tổng giá trị các hồ sơ đã nộp chưa bị từ chối (`TT02..TT08`) quy đổi cùng loại tiền *(cần xác nhận quy tắc quy đổi tỷ giá ngoại tệ nếu L/C khác `HANMUC.LoaiTien`)*.
20. **Transaction:** Read-only.
21. **Các API khác cần gọi trước hoặc sau:** Gọi `GET /api/v1/auth/me` khi reload; chi tiết hồ sơ dùng contract `GET /api/v1/lc-applications/{applicationId}`.
22. **Hành vi Frontend khi nhận kết quả:**
    - Đang tải: Hiển thị skeleton 4 dòng trong bảng.
    - Thành công có dữ liệu: Hiển thị 4 thẻ KPI, banner nhắc bổ sung (nếu có) và bảng phân trang.
    - Thành công rỗng (`items: []`): Hiển thị Empty State + nút "Xóa bộ lọc" nếu đang lọc.
    - Lỗi `403` / `500` / `Network Error`: Hiển thị Error State kèm nút "Thử lại" và Toast lỗi.

---

### API 5: Dashboard Nhân viên Trade Ops (`TO-DASH-01`)

1. **Tên chức năng:** Lấy thống kê tác nghiệp và hàng đợi hồ sơ cho Nhân viên Trade Ops.
2. **Actor được phép sử dụng:** `TRADE_OPS` (`VAITRO.MaVaiTro = 'VT02'`).
3. **HTTP Method:** `GET`
4. **Endpoint:** `/api/v1/trade-ops/dashboard`
5. **Mục đích API:** Cung cấp số liệu hồ sơ chờ tiếp nhận (`TT02`), đang kiểm tra chứng từ (`TT03`), chờ bổ sung (`TT04`), sẵn sàng phát hành (`TT07`), đã phát hành (`TT08`) và danh sách hàng đợi xử lý.
6. **Authentication:** Bắt buộc `Authorization: Bearer <accessToken>`.
7. **Authorization:** Chỉ vai trò `TRADE_OPS`. Actor khác nhận `403 FORBIDDEN`.
8. **Path Parameters:** Không có.
9. **Query Parameters:** `search` (string), `statusId` (string, mặc định `ALL`), `page` (int, mặc định `1`), `pageSize` (int, mặc định `5`).
10. **Headers:** `Authorization: Bearer <accessToken>`
11. **Request Body:** Không có.
12. **Response thành công (200 OK):**
```json
{
  "success": true,
  "message": "Lấy dữ liệu tổng quan Trade Ops thành công.",
  "data": {
    "kpis": {
      "waitingIntakeCount": 1,
      "checkingDocsCount": 0,
      "supplementWaitingCount": 1,
      "readyToIssueCount": 1,
      "issuedCount": 1
    },
    "statuses": [
      { "maTrangThai": "TT02", "tenTrangThai": "Đã nộp – Chờ tiếp nhận" }
    ],
    "items": [
      {
        "requestId": "HS-LC-2026-006",
        "customerId": "KHDN002",
        "customerName": "Công ty Cổ phần Thiết bị Công nghiệp Đông Dương",
        "beneficiaryName": "Shenzhen Pacific Electronics Co., Ltd",
        "requestedAmount": 210000,
        "currency": "USD",
        "submittedAt": "2026-12-07T16:50:00+07:00",
        "statusId": "TT02",
        "statusName": "Đã nộp – Chờ tiếp nhận"
      }
    ]
  },
  "meta": {
    "page": 1,
    "pageSize": 5,
    "totalItems": 7,
    "totalPages": 2
  }
}
```
13. **Response lỗi:** Chuẩn `401` / `403` / `500`.
14. **HTTP Status Code:** `200`, `400`, `401`, `403`, `500`.
15. **Validation:** `page >= 1`, `1 <= pageSize <= 100`.
16. **Các bảng Database liên quan:** `HOSOLC`, `KHACHHANGDN`, `BENTHUHUONG`, `TRANGTHAI`, `LOAILC`.
17. **Các trường Database được đọc:** `HOSOLC.*`, `KHACHHANGDN.TenDoanhNghiep`, `BENTHUHUONG.TenBenThuHuong`, `TRANGTHAI.TenTrangThai`.
18. **Các trường Database được thêm/sửa:** Không có.
19. **Quy tắc nghiệp vụ Backend phải xử lý:** Loại trừ hồ sơ ở trạng thái Nháp (`TT01`) khỏi hàng đợi Trade Ops (khách hàng chưa nộp lên ngân hàng). Sắp xếp ưu tiên các hồ sơ `TT02`, `TT07` hoặc theo `NgayNop` mới nhất.
20. **Transaction:** Read-only.
21. **Các API khác cần gọi trước hoặc sau:** Gọi sau `POST /api/v1/auth/login`.
22. **Hành vi Frontend khi nhận kết quả:** Tương tự API 4 (Loading skeleton, Empty state, Error state + Retry, Toast khi lỗi).

---

### API 6: Dashboard Nhân viên Tín dụng (`TD-DASH-01`)

1. **Tên chức năng:** Lấy thống kê thẩm định tín dụng và danh sách hồ sơ thuộc luồng Tín dụng.
2. **Actor được phép sử dụng:** `TIN_DUNG` (`VAITRO.MaVaiTro = 'VT03'`).
3. **HTTP Method:** `GET`
4. **Endpoint:** `/api/v1/credit/dashboard`
5. **Mục đích API:** Hiển thị số hồ sơ chờ thẩm định (`TT05`), đã trình duyệt (`TT06`), đã duyệt (`TT07`), thống kê hạn mức `HANMUC` và bảng hồ sơ cần thẩm định hạn mức/tỷ lệ ký quỹ.
6. **Authentication:** Bắt buộc `Authorization: Bearer <accessToken>`.
7. **Authorization:** Chỉ vai trò `TIN_DUNG`.
8. **Path Parameters:** Không có.
9. **Query Parameters:** `search`, `statusId`, `page`, `pageSize`.
10. **Headers:** `Authorization: Bearer <accessToken>`
11. **Request Body:** Không có.
12. **Response thành công (200 OK):**
```json
{
  "success": true,
  "message": "Lấy dữ liệu tổng quan Tín dụng thành công.",
  "data": {
    "kpis": {
      "pendingAppraisalCount": 1,
      "submittedForApprovalCount": 1,
      "approvedCount": 1,
      "activeLimitsCount": 2,
      "expiringLimitsCount": 1
    },
    "creditLimits": [
      {
        "creditLimitId": "HM001",
        "customerId": "KHDN001",
        "customerName": "Công ty TNHH Thương mại Xuất nhập khẩu Minh Phát",
        "amount": 2500000,
        "currency": "USD",
        "validFrom": "2026-01-01",
        "validTo": "2026-12-31",
        "depositCondition": "Tối thiểu 15% giá trị L/C",
        "status": "CON_HIEU_LUC"
      }
    ],
    "statuses": [
      { "maTrangThai": "TT05", "tenTrangThai": "Đang thẩm định tín dụng" }
    ],
    "items": [
      {
        "requestId": "HS-LC-2026-003",
        "customerId": "KHDN002",
        "customerName": "Công ty Cổ phần Thiết bị Công nghiệp Đông Dương",
        "creditLimitId": "HM002",
        "requestedAmount": 640000,
        "currency": "USD",
        "requestedDepositRate": 20,
        "statusId": "TT05",
        "statusName": "Đang thẩm định tín dụng"
      }
    ]
  },
  "meta": {
    "page": 1,
    "pageSize": 5,
    "totalItems": 4,
    "totalPages": 1
  }
}
```
13. **Response lỗi:** Chuẩn `401` / `403` / `500`.
14. **HTTP Status Code:** `200`, `400`, `401`, `403`, `500`.
15. **Validation:** `page >= 1`, `1 <= pageSize <= 100`.
16. **Các bảng Database liên quan:** `HOSOLC`, `HANMUC`, `KHACHHANGDN`, `TRANGTHAI`.
17. **Các trường Database được đọc:** `HOSOLC.*`, `HANMUC.*`, `KHACHHANGDN.TenDoanhNghiep`, `TRANGTHAI.TenTrangThai`.
18. **Các trường Database được thêm/sửa:** Không có.
19. **Quy tắc nghiệp vụ Backend phải xử lý:** Chỉ hiển thị các hồ sơ đã chuyển sang luồng thẩm định/sau thẩm định (`TT05`, `TT06`, `TT07`, `TT09`), gắn thông tin `HANMUC` tương ứng.
20. **Transaction:** Read-only.
21. **Các API khác cần gọi trước hoặc sau:** Mở đường cho API thẩm định Giai đoạn 4.
22. **Hành vi Frontend khi nhận kết quả:** Hiển thị KPI, bảng tìm kiếm/lọc/phân trang, modal tóm tắt hồ sơ.

---

### API 7: Dashboard Cấp quản lý (`QL-DASH-01`)

1. **Tên chức năng:** Lấy số liệu điều hành và danh sách hồ sơ trình phê duyệt cho Cấp quản lý.
2. **Actor được phép sử dụng:** `CAP_QUAN_LY` (`VAITRO.MaVaiTro = 'VT04'`).
3. **HTTP Method:** `GET`
4. **Endpoint:** `/api/v1/manager/dashboard`
5. **Mục đích API:** Cung cấp thống kê hồ sơ chờ phê duyệt (`TT06`), tổng giá trị USD chờ duyệt, danh sách kèm ý kiến trình duyệt từ bảng `PHEDUYET`.
6. **Authentication:** Bắt buộc `Authorization: Bearer <accessToken>`.
7. **Authorization:** Chỉ vai trò `CAP_QUAN_LY`.
8. **Path Parameters:** Không có.
9. **Query Parameters:** `search`, `statusId`, `page`, `pageSize`.
10. **Headers:** `Authorization: Bearer <accessToken>`
11. **Request Body:** Không có.
12. **Response thành công (200 OK):**
```json
{
  "success": true,
  "message": "Lấy dữ liệu tổng quan Cấp quản lý thành công.",
  "data": {
    "kpis": {
      "pendingApprovalCount": 1,
      "approvedAwaitingIssueCount": 1,
      "issuedTotalCount": 1,
      "rejectedCount": 1,
      "pendingVolumeUsd": 185000
    },
    "statuses": [
      { "maTrangThai": "TT06", "tenTrangThai": "Chờ cấp quản lý phê duyệt" }
    ],
    "items": [
      {
        "requestId": "HS-LC-2026-001",
        "customerName": "Công ty TNHH Thương mại Xuất nhập khẩu Minh Phát",
        "requestedAmount": 185000,
        "currency": "USD",
        "approvalId": "PD001",
        "approvalRound": 1,
        "approvalResult": "CHO_XU_LY",
        "approvalOpinion": "Đã đủ điều kiện hạn mức HM001 và tỷ lệ ký quỹ 15%. Chờ phê duyệt phát hành.",
        "statusId": "TT06",
        "statusName": "Chờ cấp quản lý phê duyệt"
      }
    ]
  },
  "meta": {
    "page": 1,
    "pageSize": 5,
    "totalItems": 4,
    "totalPages": 1
  }
}
```
13. **Response lỗi:** Chuẩn `401` / `403` / `500`.
14. **HTTP Status Code:** `200`, `400`, `401`, `403`, `500`.
15. **Validation:** `page >= 1`, `1 <= pageSize <= 100`.
16. **Các bảng Database liên quan:** `HOSOLC`, `PHEDUYET`, `KHACHHANGDN`, `TRANGTHAI`.
17. **Các trường Database được đọc:** `HOSOLC.*`, `PHEDUYET.MaPheDuyet`, `PHEDUYET.LanPheDuyet`, `PHEDUYET.KetQua`, `PHEDUYET.YKien`, `KHACHHANGDN.TenDoanhNghiep`, `TRANGTHAI.TenTrangThai`.
18. **Các trường Database được thêm/sửa:** Không có.
19. **Quy tắc nghiệp vụ Backend phải xử lý:** Lấy bản ghi `PHEDUYET` có `LanPheDuyet` mới nhất của mỗi `MaHoSoLC`; tính `pendingVolumeUsd` cho các hồ sơ `TT06`.
20. **Transaction:** Read-only.
21. **Các API khác cần gọi trước hoặc sau:** Tiền đề cho màn hình Phê duyệt Giai đoạn 5.
22. **Hành vi Frontend khi nhận kết quả:** Hiển thị KPI, bảng có tìm kiếm/lọc/phân trang, modal tóm tắt.

---

### API 8: Dashboard Quản trị viên (`QT-DASH-01`)

1. **Tên chức năng:** Lấy thống kê danh mục tổ chức và nhật ký xử lý hệ thống (`LICHSUXULY`).
2. **Actor được phép sử dụng:** `QUAN_TRI_VIEN` (`VAITRO.MaVaiTro = 'VT05'`).
3. **HTTP Method:** `GET`
4. **Endpoint:** `/api/v1/admin/dashboard`
5. **Mục đích API:** Cung cấp số lượng bộ phận, vai trò, nhân viên, khách hàng DN, loại L/C, trạng thái và bảng nhật ký `LICHSUXULY` mới nhất.
6. **Authentication:** Bắt buộc `Authorization: Bearer <accessToken>`.
7. **Authorization:** Chỉ vai trò `QUAN_TRI_VIEN`.
8. **Path Parameters:** Không có.
9. **Query Parameters:** `search` (string), `page` (int, mặc định `1`), `pageSize` (int, mặc định `5`).
10. **Headers:** `Authorization: Bearer <accessToken>`
11. **Request Body:** Không có.
12. **Response thành công (200 OK):**
```json
{
  "success": true,
  "message": "Lấy dữ liệu tổng quan Quản trị hệ thống thành công.",
  "data": {
    "kpis": {
      "departmentCount": 4,
      "roleCount": 4,
      "staffCount": 4,
      "corporateCustomerCount": 3,
      "lcTypeCount": 3,
      "statusCount": 9
    },
    "items": [
      {
        "historyId": "LS001",
        "requestId": "HS-LC-2026-001",
        "actorDisplay": "Trần Quốc Bảo (NV002)",
        "oldStatusId": "TT05",
        "oldStatusName": "Đang thẩm định tín dụng",
        "newStatusId": "TT06",
        "newStatusName": "Chờ cấp quản lý phê duyệt",
        "action": "TRINH_PHE_DUYET",
        "content": "Hoàn tất thẩm định hạn mức HM001 và trình Cấp quản lý phê duyệt.",
        "timestamp": "2026-12-07T16:45:00+07:00"
      }
    ]
  },
  "meta": {
    "page": 1,
    "pageSize": 5,
    "totalItems": 5,
    "totalPages": 1
  }
}
```
13. **Response lỗi:** Chuẩn `401` / `403` / `500`.
14. **HTTP Status Code:** `200`, `400`, `401`, `403`, `500`.
15. **Validation:** `page >= 1`, `1 <= pageSize <= 100`.
16. **Các bảng Database liên quan:** `BOPHAN`, `VAITRO`, `NHANVIEN`, `KHACHHANGDN`, `LOAILC`, `TRANGTHAI`, `LICHSUXULY`.
17. **Các trường Database được đọc:** `COUNT(*)` của các bảng danh mục và `LICHSUXULY.*` join `NHANVIEN`, `KHACHHANGDN`, `TRANGTHAI`.
18. **Các trường Database được thêm/sửa:** Không có.
19. **Quy tắc nghiệp vụ Backend phải xử lý:** `LICHSUXULY.MaNV` và `LICHSUXULY.MaKHDN` có thể `NULL` tùy tác nhân thực hiện; sắp xếp `LICHSUXULY.ThoiGian DESC`.
20. **Transaction:** Read-only.
21. **Các API khác cần gọi trước hoặc sau:** Liên kết tới phân hệ Quản trị danh mục ở Giai đoạn 7.
22. **Hành vi Frontend khi nhận kết quả:** Hiển thị KPI danh mục và bảng nhật ký hỗ trợ tìm kiếm/phân trang.

---

## G. Quy chuẩn Response & Mã lỗi chung

### G.1. Format thành công
```json
{
  "success": true,
  "message": "Thao tác thành công.",
  "data": {},
  "meta": null
}
```
Với danh sách có phân trang:
```json
{
  "success": true,
  "message": "Lấy danh sách thành công.",
  "data": [],
  "meta": {
    "page": 1,
    "pageSize": 10,
    "totalItems": 25,
    "totalPages": 3
  }
}
```

### G.2. Format lỗi
```json
{
  "success": false,
  "message": "Dữ liệu không hợp lệ.",
  "error": {
    "code": "VALIDATION_ERROR",
    "details": [
      {
        "field": "soTienDeNghi",
        "code": "REQUIRED",
        "message": "Số tiền đề nghị mở LC không được để trống."
      }
    ]
  },
  "traceId": "request-id"
}
```

### G.3. Danh sách mã lỗi chuẩn hóa
- `VALIDATION_ERROR` – dữ liệu đầu vào không hợp lệ.
- `UNAUTHENTICATED` – chưa đăng nhập hoặc token hết hạn.
- `FORBIDDEN` – không đủ quyền theo Actor.
- `NOT_FOUND` – không tìm thấy bản ghi.
- `CONFLICT` – xung đột trạng thái hoặc dữ liệu trùng lặp.
- `FILE_TOO_LARGE` – file vượt dung lượng cho phép.
- `UNSUPPORTED_MEDIA_TYPE` – định dạng file không được hỗ trợ.
- `BUSINESS_RULE_VIOLATION` – vi phạm quy tắc nghiệp vụ (hạn mức, tỷ lệ ký quỹ, luồng chuyển trạng thái).
- `INTERNAL_SERVER_ERROR` – lỗi máy chủ nội bộ.

---

## H. Quy định hiển thị thông báo tại Frontend

| HTTP | Tình huống | Thông báo hiển thị trên FE | Hành vi giữ dữ liệu & thử lại |
|---|---|---|---|
| `200` | Lấy / xử lý dữ liệu thành công | Hiển thị dữ liệu + Toast (khi có thao tác hành động) | Cập nhật UI |
| `201` | Tạo bản ghi mới thành công | Toast `"Tạo ... thành công."` | Điều hướng hoặc làm mới danh sách |
| `400` | Request sai cấu trúc | `"Dữ liệu gửi lên không hợp lệ"` | Giữ dữ liệu đã nhập, cho phép sửa & gửi lại |
| `401` | Chưa xác thực / hết phiên | `"Phiên đăng nhập đã hết hạn"` | Xóa token, điều hướng về `#/login` |
| `403` | Không đủ quyền | `"Bạn không có quyền thực hiện thao tác này"` | Hiện màn hình/thông báo 403, nút quay về Dashboard |
| `404` | Không tìm thấy dữ liệu | `"Không tìm thấy hồ sơ yêu cầu"` | Hiện trạng thái lỗi + nút quay lại |
| `409` | Sai trạng thái nghiệp vụ | `"Hồ sơ hiện không thể thực hiện thao tác này"` | Tải lại trạng thái mới nhất |
| `413` | File quá dung lượng | `"File vượt quá dung lượng cho phép"` | Giữ các thông tin form khác |
| `415` | Sai định dạng file | `"Định dạng file không được hỗ trợ"` | Cho phép chọn file khác |
| `422` | Vi phạm validation | Hiện lỗi chi tiết ngay dưới trường `field` tương ứng + focus lỗi đầu tiên | Giữ nguyên toàn bộ dữ liệu người dùng đã nhập |
| `500` | Lỗi máy chủ | `"Hệ thống đang xảy ra lỗi. Vui lòng thử lại"` | Hiện Error State + nút **"Thử lại"**, giữ dữ liệu form |
| Network Error | Mất kết nối | `"Không thể kết nối máy chủ. Kiểm tra mạng và thử lại"` | Giữ dữ liệu đã nhập + nút **"Thử lại"** |

- **Loading state:** Khóa nút submit (chống gửi trùng lặp) hoặc hiển thị Skeleton loading cho bảng/card.
- **Empty state:** Hiển thị icon + thông báo rõ ràng + nút xóa bộ lọc khi không có bản ghi.

---

## I. Quy tắc Upload File & Phân quyền 5 Actor

### I.1. Chuẩn Upload chứng từ (Contract đề xuất – bảng `CHUNGTU`)
- Endpoint contract theo đặc tả: `POST /api/v1/lc-applications/{applicationId}/documents` với `Content-Type: multipart/form-data`.
- Form Data fields: `file` (Binary), `documentTypeId` (`MaLoaiChungTu`), `documentNumber` (`SoHieuChungTu`), `documentName` (`TenChungTu`), `note` (`GhiChu`).
- **Giới hạn đề xuất cần xác nhận với nghiệp vụ:**
  - Dung lượng tối đa: **10 MB / file** *(đề xuất cần xác nhận)*.
  - Định dạng cho phép: **PDF (`.pdf`), PNG (`.png`), JPG/JPEG (`.jpg`, `.jpeg`)** *(đề xuất cần xác nhận)*.
- Không chuyển PDF thành Base64; Backend lưu file vật lý vào Storage và ghi metadata (`TenFile`, `DuongDanLuuTru`, `DinhDangFile`, `DungLuongFile`, `PhienBan`, `NgayTaiLen`) vào bảng `CHUNGTU`.

### I.2. Ma trận phân quyền 5 Actor
- **Ẩn menu tại Frontend chỉ là hỗ trợ trải nghiệm.** Backend bắt buộc kiểm tra quyền theo Actor trên từng endpoint và giới hạn dữ liệu `KHACH_HANG_DN` theo `MaKHDN` gắn với token.

| Actor | Mã vai trò (`VAITRO`) | Phạm vi màn hình | Quy tắc dữ liệu phía Server |
|---|---|---|---|
| Khách hàng doanh nghiệp | Không dùng `VAITRO` (nguồn `KHACHHANGDN`) | `/customer/*` | Chỉ đọc/tạo/sửa hồ sơ có `HOSOLC.MaKHDN` trùng doanh nghiệp của mình (`403` nếu truy cập doanh nghiệp khác) |
| Nhân viên Trade Ops | `VT02` (`NHANVIEN`) | `/trade-ops/*` | Xem hồ sơ đã nộp (`TT02..TT09`), kiểm tra chứng từ, gửi yêu cầu bổ sung, thu ký quỹ/phí, phát hành L/C |
| Nhân viên Tín dụng | `VT03` (`NHANVIEN`) | `/credit/*` | Xem hồ sơ thuộc luồng thẩm định (`TT05..TT09`), đọc `HANMUC`, lập đề xuất mở L/C |
| Cấp quản lý | `VT04` (`NHANVIEN`) | `/manager/*` | Xem đề xuất `TT06` và lịch sử phê duyệt `PHEDUYET`, thực hiện phê duyệt/từ chối, xem báo cáo |
| Quản trị viên | `VT05` (`NHANVIEN`) | `/admin/*` | Quản trị `BOPHAN`, `VAITRO`, `NHANVIEN`, danh mục chuẩn và tra cứu `LICHSUXULY` |

---

## J. Change Log

| Ngày | Phiên bản | Nội dung cập nhật |
|---|---|---|
| 2026-12-08 | v0.1.0 (Giai đoạn 1) | Khởi tạo dự án Vite + Tailwind CSS + Vanilla JS; xây dựng Design System *Mineral Teal & Signal Transit*; xây dựng Shared Layout, Components (`DataTable`, `Modal`, `Toast`, `Badge`, `StateView`), Mock Login (`AUTH-01`), trang Design System (`SYS-DS-01`) và 5 Dashboard độc lập cho 5 Actor (`KH-DASH-01`, `TO-DASH-01`, `TD-DASH-01`, `QL-DASH-01`, `QT-DASH-01`); hoàn thiện tài liệu bàn giao Backend cho Giai đoạn 1. |
| 2026-12-08 | v0.1.1 | Thêm Motion Design System, chuyển cảnh route có fallback, state/focus preservation, motion cho layout/modal/toast/tabs và hỗ trợ `prefers-reduced-motion`. |

---

## K. Bàn giao API và phạm vi triển khai 21 màn hình

### K.1. Trạng thái tích hợp

- Các endpoint dưới đây là **API Contract đề xuất theo tài liệu đặc tả**, không có nghĩa Backend đã triển khai. Giao diện hiện gọi Mock Service trong `src/services/`; chưa có kết nối mạng tới API thật.
- Request nghiệp vụ có xác thực dự kiến gửi `Authorization: Bearer <accessToken>` và `Accept: application/json`; login là public endpoint. JSON dùng `Content-Type: application/json`; upload chứng từ dùng `multipart/form-data` để trình duyệt tự đặt boundary.
- Thành công theo envelope ở mục G: `{ "success": true, "message": "...", "data": {}, "meta": null }`. Danh sách phân trang trả `meta.page`, `meta.pageSize`, `meta.totalItems`, `meta.totalPages`.
- Lỗi theo envelope ở mục G.2, giữ lại dữ liệu form; `422` gắn `error.details[].field` với input tương ứng, `401` về đăng nhập, `403` báo không đủ quyền, `404` báo không có dữ liệu, `409` báo xung đột nghiệp vụ, `413/415` báo lỗi file, `500` và lỗi mạng hiển thị retry.
- `page` bắt đầu từ 1; `pageSize`/`size` đề xuất giới hạn 1–100. Ngày lọc dùng `YYYY-MM-DD`; timestamp dùng ISO-8601 có múi giờ. Không cộng tổng số tiền giữa các currency.

### K.2. Contract theo màn hình

| SCR | API Contract đề xuất (method + endpoint) | Query, body và dữ liệu trả về |
|---|---|---|
| 01 Đăng nhập | `POST /api/v1/auth/login`; `GET /api/v1/auth/me`; `POST /api/v1/auth/logout` | Login body `{identifier,password}`; trả access token và user/actor. Mock hiện yêu cầu username, actor khớp tài khoản và password `Password@123`; phiên demo dùng session, không lưu dữ liệu nghiệp vụ vào LocalStorage. |
| 02 Dashboard | `GET /api/v1/dashboard/summary`; `GET /api/v1/dashboard/work-queue`; `GET /api/v1/dashboard/recent-activities` | Query `fromDate`, `toDate`, `search`, `statusId`, `page`, `pageSize` hoặc `limit`; trả KPI, hàng đợi, hoạt động gần đây theo actor. Hiện mỗi Dashboard có Mock Service tương ứng; API contract chi tiết GĐ1 ở mục F. |
| 03 Danh sách hồ sơ | `GET /api/v1/lc-applications` | Query `keyword`, `statusId`, `lcTypeId`, `fromDate`, `toDate`, `assigneeId`, `page`, `size`; trả hồ sơ trong phạm vi quyền và metadata phân trang. |
| 04 Tạo/nộp hồ sơ | `GET /api/v1/lc-types`; `GET /api/v1/customers/me`; `GET /api/v1/beneficiaries?keyword=`; `GET /api/v1/document-types?group=LC_APPLICATION`; `POST /api/v1/lc-applications`; `POST /api/v1/lc-applications/{applicationId}/submit` | Body tạo gồm `beneficiaryId`, `lcTypeId`, `contractNumber`, `contractDate`, `importPurpose`, `goodsDescription`, `requestedAmount`, `currency`, `requestedDepositRatio`, `note`; tạo nháp, sau đó submit riêng. Output `applicationId` và hồ sơ mới. |
| 05 Chi tiết hồ sơ | `GET /api/v1/lc-applications/{applicationId}`; `GET .../{applicationId}/history`; `GET .../{applicationId}/documents`; `GET .../{applicationId}/supplement-requests`; `GET .../{applicationId}/approvals`; `GET .../{applicationId}/deposits`; `GET .../{applicationId}/fees`; `GET .../{applicationId}/letter-of-credit` | Path `applicationId`; history nhận `page`, `size`. Output tổng hợp hồ sơ, trạng thái, lịch sử và các phân hệ liên quan theo quyền actor. |
| 06 Chứng từ/bổ sung | `GET /api/v1/document-types?group=LC_APPLICATION&lcTypeId=`; `GET /api/v1/lc-applications/{applicationId}/documents`; `POST /api/v1/lc-applications/{applicationId}/documents`; `GET /api/v1/documents/{documentId}/download`; `GET /api/v1/lc-applications/{applicationId}/supplement-requests`; `POST /api/v1/supplement-requests/{requestId}/respond` | Upload multipart: `documentTypeId`, `documentNumber`, `documentName`, `file`, `note`; response bổ sung JSON `{responseContent}` hoặc multipart kèm file. Output metadata/chứng từ và trạng thái phản hồi. |
| 07 Tiếp nhận | `GET /api/v1/lc-applications/inbox`; `POST /api/v1/lc-applications/{applicationId}/assign`; `POST /api/v1/lc-applications/{applicationId}/receive` | Query `statusId`, `keyword`, `page`, `size`; assign body `{employeeId}`; receive có thể không cần body. Output hồ sơ được nhận/phân công và trạng thái mới. |
| 08 Kiểm tra hồ sơ | `GET /api/v1/lc-applications/{applicationId}/check-details`; `PATCH /api/v1/documents/{documentId}/check-result`; `POST /api/v1/lc-applications/{applicationId}/supplement-requests`; `POST /api/v1/lc-applications/{applicationId}/complete-document-check` | Check body `{checkStatus,checkResult,note}`; tạo bổ sung `{content,dueDate}`; hoàn tất `{conclusion,note}`. Output kết quả kiểm tra, yêu cầu bổ sung hoặc trạng thái hồ sơ tiếp theo. |
| 09 Điều kiện/tài sản bảo đảm | `GET /api/v1/lc-applications/{applicationId}/opening-conditions`; `POST /api/v1/lc-applications/{applicationId}/condition-check`; `POST /api/v1/lc-applications/{applicationId}/collateral-assessment`; `GET /api/v1/credit-limits/{limitId}/availability?applicationId=` | Condition body `{creditLimitCheck,depositRatioCheck,lcConditionsCheck,conclusion,note}`; collateral body `{conclusion,assessmentNote,assessedAt}`. Ký quỹ 100% bỏ qua collateral; dưới 100% cần kết luận đáp ứng trước khi qua bước đề xuất. |
| 10 Phê duyệt | `GET /api/v1/approvals/inbox`; `GET /api/v1/lc-applications/{applicationId}/approval-summary`; `POST /api/v1/lc-applications/{applicationId}/approvals` | Query `page`, `size`; body `{level,decision,opinion,rejectionReason}`. Output quyết định, cấp duyệt, ý kiến và trạng thái; số vòng/cấp vẫn cần xác nhận. |
| 11 Hạn mức | `GET /api/v1/credit-limits`; `GET /api/v1/credit-limits/{limitId}`; `POST /api/v1/credit-limits`; `PATCH /api/v1/credit-limits/{limitId}`; `GET /api/v1/credit-limits/{limitId}/availability` | Query `customerId`, `status`, `keyword`, `page`, `size`; body tạo đề xuất gồm `customerId`, `amount`, `currency`, `validFrom`, `validTo`, `depositCondition`, `status`; PATCH chỉ trường cho phép. |
| 12 Ký quỹ/phí | `GET/POST /api/v1/lc-applications/{applicationId}/deposits`; `PATCH /api/v1/deposits/{depositId}`; `GET/POST /api/v1/lc-applications/{applicationId}/fees`; `PATCH /api/v1/fees/{feeId}` | Deposit body `{amount,currency,depositRatio,paidAt,paymentMethod,status,note}`; fee body `{feeType,amount,currency,collectedAt,collectionStatus,note}`. Output khoản thu và trạng thái. |
| 13 Soạn L/C | `GET /api/v1/lc-applications/{applicationId}/letter-of-credit/draft-data`; `GET /api/v1/banks?keyword=`; `GET /api/v1/lc-types/{lcTypeId}/field-rules`; `POST /api/v1/lc-applications/{applicationId}/letter-of-credit/validate-draft`; `PUT /api/v1/lc-applications/{applicationId}/letter-of-credit/draft` | Validate body gồm dữ liệu draft và `participatingBanks`; PUT chỉ dùng khi Backend xác nhận nơi lưu draft. Mock chỉ giữ draft trong bộ nhớ phiên. |
| 14 Kiểm tra/phát hành | `GET /api/v1/lc-applications/{applicationId}/issuance-readiness`; `POST /api/v1/lc-applications/{applicationId}/issue`; `GET /api/v1/lc-applications/{applicationId}/letter-of-credit` | Issue body `{letterOfCredit,participatingBanks,confirm:true}`; trả LC và liên kết ngân hàng khi đạt điều kiện. Mock không gửi SWIFT, không thanh toán thật. |
| 15 Thông báo | `GET /api/v1/notifications`; `GET /api/v1/notifications/unread-count`; `PATCH /api/v1/notifications/{notificationId}/read` | Query `page`, `size`, `unreadOnly`; output thông báo và số chưa đọc. Mock suy từ `LICHSUXULY`; read state chỉ trong phiên do chưa có bảng thông báo. |
| 16 Tra cứu/lịch sử | `GET /api/v1/search/lc-applications`; `GET /api/v1/lc-applications/{applicationId}/history`; `GET /api/v1/lc-applications/{applicationId}/letter-of-credit` | Search query `keyword`, `statusId`, `fromDate`, `toDate`, `page`, `size`; history query `page`, `size`; output hồ sơ/lịch sử/LC được phân quyền. |
| 17 Báo cáo | `GET /api/v1/reports/overview`; `GET /api/v1/reports/applications-by-status`; `GET /api/v1/reports/issued-lc`; `GET /api/v1/reports/fees-and-deposits`; `GET /api/v1/reports/staff-workload` | Query `fromDate`, `toDate`; thêm `currency` cho số tiền và `departmentId` cho workload. UI mock có thêm lọc status, loại LC, nhân viên; giá trị tài chính luôn nhóm theo currency. |
| 18 Nhân viên | `GET /api/v1/employees`; `GET /api/v1/employees/{employeeId}`; `POST /api/v1/employees`; `PATCH /api/v1/employees/{employeeId}`; `GET /api/v1/departments`; `GET /api/v1/roles` | List query `keyword`, `departmentId`, `roleId`, `status`, `page`, `size`; body theo trường `NHANVIEN`; output bản ghi mới/cập nhật. |
| 19 Bộ phận/vai trò | `GET/POST /api/v1/departments`; `PATCH /api/v1/departments/{departmentId}`; `GET/POST /api/v1/roles`; `PATCH /api/v1/roles/{roleId}` | GET hỗ trợ danh sách; body theo cột `BOPHAN`/`VAITRO`; output bản ghi và trạng thái cập nhật. |
| 20 Danh mục | `GET/POST /api/v1/document-types`; `PATCH /api/v1/document-types/{documentTypeId}`; `GET/POST /api/v1/statuses`; `PATCH /api/v1/statuses/{statusId}`; `GET/POST /api/v1/lc-types`; `PATCH /api/v1/lc-types/{lcTypeId}` | Body theo trường hiện có của `LOAICHUNGTU`, `TRANGTHAI`, `LOAILC`; không tạo mã trạng thái/enum mới ở Backend nếu chưa thống nhất. |
| 21 Các bên liên quan | `GET/POST /api/v1/customers`; `GET/PATCH /api/v1/customers/{customerId}`; `GET/POST /api/v1/beneficiaries`; `GET/PATCH /api/v1/beneficiaries/{beneficiaryId}`; `GET/POST /api/v1/banks`; `GET/PATCH /api/v1/banks/{bankId}` | Query danh sách `keyword`, `page`, `size`; body theo cột các bảng `KHACHHANGDN`, `BENTHUHUONG`, `NGANHANGLIENQUAN`; dữ liệu vai trò ngân hàng không thêm vào bảng ngân hàng. |

### K.3. Validation, lỗi và lưu trữ mock

- Hồ sơ: bắt buộc loại L/C, bên thụ hưởng, thông tin hợp đồng/hàng hóa, số tiền dương, currency và tỷ lệ ký quỹ hợp lệ; draft có thể chỉnh khi ở `TT01`, submit là thao tác riêng. Backend phải kiểm tra quyền theo `MaKHDN`, không tin `customerId` từ trình duyệt.
- Chứng từ: yêu cầu đúng loại tài liệu; file mock giới hạn đề xuất 10 MB và PDF/PNG/JPEG. Đây là giới hạn chờ xác nhận; bytes upload chỉ tồn tại trong phiên hiện tại, các file seed chỉ có metadata nên không thể tải xuống.
- Workflow: chỉ Trade Ops tiếp nhận/kiểm chứng từ/ghi khoản thu/phát hành; chỉ Tín dụng lập thẩm định/đề xuất; chỉ Quản lý duyệt. Mọi chuyển trạng thái phải được Backend xác thực và ghi `LICHSUXULY`.
- Hạn mức, ký quỹ, phí, LC và phê duyệt đọc/ghi vào đúng bảng cùng tên trong bộ 19 bảng đã liệt kê ở A.1. Các dữ liệu thẩm định tài sản, kết quả điều kiện và bản nháp LC hiện lưu bộ nhớ mock, không được xem là đề xuất thêm bảng/cột đã thống nhất.
- CRUD quản trị chỉ thao tác các danh mục đã có; các khóa và trường tham chiếu kiểm tra trong Mock Service. Không có thao tác xóa thực thể trong mock nhằm tránh phá khóa ngoại/lịch sử.
- Backend trả `400` cho request sai cấu trúc, `401` chưa xác thực, `403` sai quyền, `404` không tồn tại, `409` trạng thái/xung đột, `413` file quá lớn, `415` MIME không hỗ trợ, `422` validation, `500` lỗi hệ thống. Frontend hiển thị thông báo theo mục H, giữ form khi lỗi và không giả lập thành công.

### K.4. Luồng nghiệp vụ xuyên màn hình

`SCR-04 tạo nháp → SCR-06 tải chứng từ → nộp hồ sơ → SCR-07 tiếp nhận → SCR-08 kiểm tra → (nếu thiếu: yêu cầu bổ sung ở SCR-08, khách hàng phản hồi ở SCR-06) → SCR-09 thẩm định điều kiện; nếu tỷ lệ ký quỹ <100% thì Tín dụng thẩm định tài sản → Tín dụng lập đề xuất → SCR-10 phê duyệt → SCR-12 ký quỹ/phí → SCR-13 soạn và kiểm tra draft → SCR-14 kiểm tra sẵn sàng/phát hành mô phỏng → SCR-05/SCR-16 tra cứu LC và lịch sử.`

Tất cả thao tác mock tác động lên cùng các mảng dữ liệu trong bộ nhớ, để các màn hình liên quan thấy trạng thái mới. Không dùng `localStorage` làm cơ sở dữ liệu. Backend cần quyết định thứ tự chính thức giữa phê duyệt và thu tiền theo mục Q06; flow mock hiện tại là minh họa, không thay thế quyết định nghiệp vụ.

### K.5. Tài khoản demo và cách chạy

`npm install`, `npm run dev` (mặc định `http://localhost:5173`). Tất cả tài khoản demo dùng mật khẩu `Password@123` và phải chọn đúng actor:

| Actor | Username |
|---|---|
| Khách hàng doanh nghiệp | `khachhang@minhphat.vn` |
| Trade Ops | `tradeops@bank-is063.vn` |
| Tín dụng | `tindung@bank-is063.vn` |
| Cấp quản lý | `quanly@bank-is063.vn` |
| Quản trị viên | `admin@bank-is063.vn` |

### K.6. Nội dung cần Backend xác nhận

| Mã | Backend cần xác nhận | Ảnh hưởng |
|---|---|---|
| Q01 | Cơ chế đăng nhập, tài khoản, liên kết account với `NHANVIEN`/`KHACHHANGDN`, token/refresh token | SCR-01, auth toàn hệ thống |
| Q02 | `HOSOLC.MaHanMuc`, `MaNVPhuTrach` nullable hay không; quy tắc phân công | SCR-04, SCR-07 |
| Q03 | Mã trạng thái, nhóm/kết thúc và chuyển trạng thái hợp lệ | Workflow |
| Q04 | Enum `CHUNGTU.TrangThaiKiemTra`, `KYQUY.TrangThai`, `PHIMOLC.TrangThaiThu`, `PHEDUYET.KetQua` | SCR-06, 08, 10, 12 |
| Q05 | Nơi lưu kết quả thẩm định tài sản và checklist điều kiện LC | SCR-09 |
| Q06 | Thứ tự phê duyệt, ký quỹ/phí, soạn và phát hành | SCR-10–14 |
| Q07 | Có lưu draft L/C không và lưu ở đâu | SCR-13 |
| Q08 | Quy tắc sinh `SoLC`, thời điểm tạo `THUTINDUNG`, phát hành mô phỏng | SCR-14 |
| Q09 | Danh mục `VaiTroNganHang`, `PhuongThucThucHien`, cách lưu quan hệ | SCR-13–14 |
| Q10 | Nguồn thông báo và trạng thái đã đọc theo user | SCR-15 |
| Q11 | Kích thước/MIME/storage/quyền tải/version file | SCR-06, 08 |
| Q12 | Cấu trúc `VAITRO.QuyenHan` và ma trận quyền API | Tất cả |
| Q13 | Số cấp duyệt, `CapPheDuyet`, vòng duyệt | SCR-10 |
| Q14 | Loại phí, phương thức nộp, trạng thái và quy tắc sửa giao dịch | SCR-12 |
| Q15 | KPI, SLA, workload và tổng hợp theo tiền tệ | SCR-02, 17 |
| Q16 | Trường bắt buộc theo loại LC và quy tắc field | SCR-13–14 |
| Q17 | Actor thực hiện `LICHSUXULY`, ràng buộc nullable giữa `MaNV`/`MaKHDN` | SCR-05, 16 |

### K.7. Mapping 19 bảng, cột và quy tắc đọc/ghi

Các tên cột dưới đây lấy từ đặc tả màn hình/lược đồ tham chiếu; đối chiếu DDL chính thức trước khi viết Backend. Không thêm bảng/cột dựa trên dữ liệu mock. Trường `YEUCAUBOSUNG` ngoài các trường được nêu phải được xác nhận theo DDL.

| Bảng | Cột liên quan được đặc tả / dùng trong workflow | Đọc/ghi chính |
|---|---|---|
| `BOPHAN` | `MaBoPhan`, `TenBoPhan`, `MoTa`, `TrangThai` | Đọc cho bộ lọc/report; Admin tạo/cập nhật |
| `VAITRO` | `MaVaiTro`, `TenVaiTro`, `MoTa`, `QuyenHan`, `TrangThai` | Đọc cho actor/nhân viên; Admin tạo/cập nhật; cấu trúc quyền chờ Q12 |
| `HANMUC` | `MaHanMuc`, `MaKHDN`, `SoTienHanMuc`, `LoaiTien`, `NgayHieuLuc`, `NgayHetHan`, `DieuKienKyQuy`, `TrangThaiHanMuc` | Đọc/ghi ở SCR-11; đọc availability tại SCR-09; Backend tính số khả dụng |
| `LOAICHUNGTU` | `MaLoaiChungTu`, `TenLoaiChungTu`, `NhomChungTu`, `MoTa`, `BatBuoc`, `DieuKienApDung` | Đọc SCR-04/06/08; Admin cập nhật danh mục |
| `TRANGTHAI` | `MaTrangThai`, `TenTrangThai`, `MoTa`, `ThuTu`, `NhomTrangThai`, `LaTrangThaiKetThuc` | Đọc để hiển thị/lọc; Admin quản lý danh mục; không tự tạo mã nghiệp vụ |
| `LOAILC` | `MaLoaiLC`, `TenLoaiLC`, `MoTa` | Đọc SCR-03/04/13; Admin cập nhật danh mục |
| `KHACHHANGDN` | `MaKHDN`, `TenDoanhNghiep`, `MaSoThue`, `SoGiayPhepThanhLap`, `SoGiayDKKD`, `NgayCapDKKD`, `NoiCapDKKD`, `DiaChiTruSo`, `QuocGia`, `SoDienThoai`, `Email`, `HoTenNguoiDaiDien`, `ChucVuNguoiDaiDien`, `TrangThai`, `NgayTao` | Đọc theo scope; Admin tạo/cập nhật; customer scope phải do Backend lấy từ token |
| `BENTHUHUONG` | `MaBTH`, `TenBenThuHuong`, `DiaChi`, `QuocGia`, `SoTaiKhoan`, `TenNganHangThuHuong`, `MaSWIFTNganHang` | Đọc/chọn khi tạo hồ sơ; Admin tạo/cập nhật |
| `NGANHANGLIENQUAN` | `MaNganHang`, `TenNganHang`, `MaSWIFT`, `TenChiNhanh`, `DiaChi`, `QuocGia`, `SoDienThoai`, `Email` | Đọc/chọn ở SCR-13/14; Admin tạo/cập nhật |
| `NHANVIEN` | `MaNV`, `MaBoPhan`, `MaVaiTro`, `HoTen`, `NgaySinh`, `GioiTinh`, `SoDienThoai`, `Email`, `DiaChi`, `NgayVaoLam`, `TrangThaiLamViec` | Đọc phân công/report; Admin tạo/cập nhật; credential không nằm ở bảng này |
| `HOSOLC` | `MaHoSoLC`, `MaKHDN`, `MaBTH`, `MaLoaiLC`, `MaHanMuc`, `MaNVPhuTrach`, `MaTrangThai`, `SoHopDongNgoaiThuong`, `NgayKyHopDong`, `MucDichNhapKhau`, `MoTaHangHoa`, `SoTienDeNghi`, `LoaiTien`, `TyLeKyQuyDeNghi`, `GhiChu`, `NgayTao`, `NgayNop` | Trung tâm đọc SCR-02–17; tạo/sửa nháp/nộp, cập nhật trạng thái theo API; nullable của hạn mức/phụ trách chờ Q02 |
| `CHUNGTU` | `MaChungTu`, `MaHoSoLC`, `MaLoaiChungTu`, `SoHieuChungTu`, `TenChungTu`, `TenFile`, `DuongDanLuuTru`, `DinhDangFile`, `DungLuongFile`, `PhienBan`, `TrangThaiKiemTra`, `KetQuaKiemTra`, `GhiChu`, `NgayTaiLen` | Tạo metadata upload, cập nhật kết quả kiểm tra; không xóa lịch sử/version |
| `YEUCAUBOSUNG` | `MaYeuCauBS`, `MaHoSoLC`, `MaNV`, `NgayYeuCau`, `NoiDungYeuCau`, `HanBoSung`, `NgayPhanHoi`, `NoiDungPhanHoi`, `TrangThaiPhanHoi` *(đối chiếu DDL)* | Trade Ops tạo; khách hàng phản hồi; đọc chi tiết/notification |
| `KYQUY` | `MaKyQuy`, `MaHoSoLC`, `SoTienKyQuy`, `LoaiTien`, `TyLeKyQuy`, `NgayNop`, `PhuongThucNop`, `TrangThai`, `GhiChu` | Trade Ops tạo/cập nhật khoản thu qua service; trạng thái/enums chờ Q04/Q14 |
| `PHIMOLC` | `MaPhi`, `MaHoSoLC`, `LoaiPhi`, `SoTien`, `LoaiTien`, `NgayThu`, `TrangThaiThu`, `GhiChu` | Trade Ops tạo/cập nhật phí; danh mục/trạng thái chờ Q14 |
| `PHEDUYET` | `MaPheDuyet`, `MaHoSoLC`, `MaNV`, `CapPheDuyet`, `LanPheDuyet`, `KetQua`, `NgayPheDuyet`, `YKien`, `LyDoTuChoi` | Đọc tổng hợp; quản lý ghi quyết định; cấp/vòng chờ Q13 |
| `THUTINDUNG` | `MaThuTinDung`, `MaHoSoLC`, `SoLC`, `QuyTacApDung`, `NgayPhatHanh`, `NgayHetHan`, `NoiHetHan`, `SoTien`, `LoaiTien`, `DungSaiSoTien`, `GioiHanTienToiDa`, `SoTienBoSung`, `DieuKhoanThanhToan`, `NguoiBiKyPhat`, `ChiTietThanhToanHonHop`, `ChiTietTraCham`, `ChoPhepGiaoHangTungPhan`, `ChoPhepChuyenTai`, `DiaDiemNhanHang`, `CangXepHang`, `CangDoHang`, `DiaDiemGiaoHang`, `NgayGiaoHangMuonNhat`, `ThoiHanGiaoHang`, `MoTaHangHoa`, `ChungTuYeuCau`, `DieuKienBoSungKhac`, `ThoiHanXuatTrinh`, `PhanBoChiPhi`, `HuongDanNganHang`, `ThongTinGuiNhan`, `NgayTao`, `GhiChu` | Tạo khi phát hành đạt điều kiện; `MaHoSoLC` UNIQUE; draft persistence chờ Q07 |
| `LICHSUXULY` | `MaLichSu`, `MaHoSoLC`, `MaNV`, `MaKHDN`, `MaTrangThaiCu`, `MaTrangThaiMoi`, `HanhDong`, `NoiDung`, `ThoiGian` | Backend ghi audit event trong mỗi thao tác quan trọng; Frontend chỉ đọc |
| `THAMGIANNGANHANGLC` | `MaThuTinDung`, `MaNganHang`, `VaiTroNganHang`, `PhuongThucThucHien` | Tạo liên kết khi phát hành; vai trò/phương thức chờ Q09 |

### K.8. Quy tắc request/response và tính nhất quán liên màn hình

- Các payload API dùng camelCase ánh xạ sang đúng tên cột trong K.7; ID được giữ kiểu string. Response chi tiết trả `data`; list trả `data[]` + `meta`; lỗi trả `error.code` và `error.details` theo mục G.
- `POST /lc-applications` ghi hồ sơ nháp theo contract; `POST .../{applicationId}/submit` mới ghi nhận nộp. `PATCH` hồ sơ chỉ cho sửa khi trạng thái/quyền hợp lệ; không cho khách hàng đặt trực tiếp `MaTrangThai`.
- Mỗi thao tác thay đổi yêu cầu tạo/cập nhật bản ghi đúng bảng liên quan và ghi `LICHSUXULY` trong cùng transaction; Backend trả trạng thái mới để UI refresh các màn hình.
- Hồ sơ có ký quỹ 100% không gọi collateral assessment; dưới 100% chỉ tiếp tục khi kết luận collateral đạt. Không tạo `THUTINDUNG` trước khi điều kiện phát hành đạt; không tạo bản ghi LC trùng `MaHoSoLC`.
- `CHUNGTU` (file khách hàng/nội bộ) khác `THUTINDUNG.ChungTuYeuCau` (chứng từ người thụ hưởng phải xuất trình). Không dùng chung hai dữ liệu này.
- `THAMGIANNGANHANGLC` nối LC với ngân hàng; `VaiTroNganHang` không được tự biến thành cột của `NGANHANGLIENQUAN`.
- Thông báo và trạng thái đã đọc, thông tin collateral/condition, và draft hiện là dữ liệu tạm trong mock do schema chưa có nơi lưu đã xác nhận. Không coi các dữ liệu này là API/DB persistence thật.
