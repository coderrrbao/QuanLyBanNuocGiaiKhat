# Luồng tuần tự theo use case hiện hành

Tài liệu này bám theo danh sách use case mới ở mục 3.3 và luồng đang được triển khai trong mã nguồn. Các đường dẫn API bên dưới là endpoint thực tế (không tính tiền tố `/api` do cấu hình triển khai).

## Quy ước và ranh giới triển khai

- **UI** là màn hình React trong `src/admin/views` hoặc `src/pos/src/views`; **API client** là hàm trong `src/admin/lib/api` hoặc `src/pos/src/lib/api`.
- **Controller** nhận HTTP request, áp dụng `@Authorize`, lấy danh tính từ token và chuyển cho lớp nghiệp vụ. Lớp nghiệp vụ thường truy vấn PostgreSQL trực tiếp qua `DatabaseService`; đây không phải ứng dụng ORM với Repository/Entity riêng ở mọi chức năng.
- Một số lớp như `CounterInventoryEntity` và `CounterInventoryAuditTicketEntity` vừa khai báo route vừa xử lý nghiệp vụ; sơ đồ ghi đúng cấu trúc này, không thêm Controller không tồn tại.
- `alt` là nhánh điều kiện; mũi tên nét đứt là response. Các bước ghi tồn/phiếu được ghi rõ nơi có tác động dữ liệu. Trình duyệt tự lọc/in/xuất tệp thì không có request API tương ứng.
- **Chú ý các giới hạn đã xác nhận trong code:** nhập kho hoàn tất ngay khi tạo, không có API xác nhận nhập; thao tác thanh toán POS hiện gửi tiền mặt ngay trong request tạo đơn; đổi PIN nhân viên hiện nằm trong cập nhật hồ sơ nhân viên (không có API đổi PIN riêng).

## 1. Đăng nhập và tài khoản

### 1.1 Đăng nhập hệ thống

```mermaid
sequenceDiagram
    actor User as Quản trị viên, Quản lý hoặc Nhân viên
    participant UI as LoginView.tsx (Admin/POS)
    participant API as auth.ts / employee.ts (POS)
    participant CTL as AuthController
    participant BL as User
    participant DB as PostgreSQL
    User->>UI: Nhập định danh + PIN (Admin) hoặc PIN (POS)
    UI->>API: auth.login(...) hoặc employee.posLogin(...)
    API->>CTL: POST /auth/admin/login hoặc /auth/pos/login
    Note over API,CTL: POS gửi thêm header X-Branch-Code
    CTL->>BL: loginAdmin(...) hoặc loginPos(PIN, IP, mã chi nhánh)
    BL->>DB: Đọc tài khoản/nhân viên, so sánh PIN đã băm, vai trò và chi nhánh
    DB-->>BL: Thông tin tài khoản hoặc nhân viên
    BL-->>CTL: Token và thông tin phiên / lỗi đăng nhập
    CTL-->>API: Kết quả đăng nhập
    API-->>UI: Lưu phiên ở trình duyệt
    opt POS chưa có ca đang mở
        UI->>API: shift.getCurrentSummary()
        API->>CTL: GET /shift/work/current-summary
        CTL->>BL: WorkShift.getCurrentSummary(phạm vi nhân viên/chi nhánh)
        BL->>DB: Tìm ca đang mở
        DB-->>BL: Ca hiện tại hoặc không có ca
        BL-->>UI: Kết quả
        UI-->>User: Hiển thị chọn lịch và mở ca
    end
```

### 1.2 Đăng xuất

```mermaid
sequenceDiagram
    actor User as Người dùng Admin hoặc POS
    participant UI as Màn hình đang đăng nhập
    participant Client as Auth store / API client phía trình duyệt
    User->>UI: Chọn Đăng xuất hoặc Khóa POS
    UI->>Client: Xóa token và dữ liệu phiên cục bộ
    Client-->>UI: Hoàn tất cục bộ
    UI-->>User: Trở về màn hình đăng nhập
    Note over UI,Client: Code hiện không gọi endpoint đăng xuất phía server.
```

### 1.3 Quản lý tài khoản

```mermaid
sequenceDiagram
    actor Admin as Quản trị viên
    participant UI as Accounts.tsx
    participant API as admin/lib/api/user.ts
    participant CTL as UsersController
    participant BL as User
    participant DB as PostgreSQL
    Admin->>UI: Mở danh sách tài khoản
    UI->>API: user.findAll()
    API->>CTL: GET /user
    CTL->>BL: findAll()
    BL->>DB: Đọc user, role và employee liên kết
    DB-->>BL: Danh sách tài khoản
    BL-->>UI: Kết quả
    alt Tạo tài khoản
        Admin->>UI: Nhập role, nhân viên liên kết, username và PIN
        UI->>API: user.create(input)
        API->>CTL: POST /user
        CTL->>BL: create(input)
        BL->>DB: Kiểm tra liên kết; băm PIN và INSERT user
        DB-->>BL: Tài khoản mới
    else Sửa tài khoản
        Admin->>UI: Chọn tài khoản và sửa thông tin
        UI->>API: user.update(id, input)
        API->>CTL: PATCH /user/:id
        CTL->>BL: update(id, input)
        BL->>DB: Kiểm tra dữ liệu; cập nhật tài khoản
        DB-->>BL: Tài khoản cập nhật
    else Vô hiệu hóa
        Admin->>UI: Xác nhận vô hiệu hóa
        UI->>API: user.delete(id)
        API->>CTL: DELETE /user/:id
        CTL->>BL: delete(id)
        BL->>DB: Cập nhật trạng thái tài khoản
        DB-->>BL: Kết quả
    end
    BL-->>UI: Kết quả thao tác
    UI-->>Admin: Cập nhật danh sách
```

### 1.4 Đổi mã PIN đăng nhập cho nhân viên

```mermaid
sequenceDiagram
    actor Admin as Quản trị viên
    participant UI as Employees.tsx
    participant API as admin/lib/api/employee.ts
    participant CTL as EmployeesController
    participant BL as Employee
    participant DB as PostgreSQL
    Admin->>UI: Sửa hồ sơ và nhập PIN mới
    UI->>API: employee.updateByCode(code, {pinCode, ...})
    API->>CTL: PUT /employee/:code
    CTL->>BL: update(code, input)
    BL->>DB: Khóa kiểm tra trùng PIN, đọc PIN của nhân viên khác
    DB-->>BL: Các PIN đã băm
    BL->>BL: So sánh PIN mới; băm PIN nếu hợp lệ
    BL->>DB: UPDATE employee.pin_code
    DB-->>BL: Hồ sơ đã cập nhật
    BL-->>UI: Kết quả
    UI-->>Admin: Thông báo cập nhật PIN
    Note over UI,DB: Không có route self-service /change-pin; thao tác hiện dùng endpoint cập nhật hồ sơ Admin.
```

## 2. Quản lý kho và nhà cung cấp

### 2.1 Quản lý thông tin nhà cung cấp

```mermaid
sequenceDiagram
    actor Admin as Quản trị viên
    participant UI as Suppliers.tsx
    participant API as admin/lib/api/supplier.ts
    participant CTL as CatalogController
    participant BL as Supplier
    participant DB as PostgreSQL
    Admin->>UI: Tìm kiếm / mở danh sách hoặc chi tiết NCC
    UI->>API: supplier.findAll() hoặc findById(id)
    API->>CTL: GET /catalog/suppliers[/:id]
    CTL->>BL: findAll() hoặc getById(id)
    BL->>DB: SELECT supplier
    DB-->>BL: Hồ sơ NCC
    BL-->>UI: Danh sách / chi tiết để UI lọc và hiển thị
    alt Thêm
        UI->>API: supplier.create(input)
        API->>CTL: POST /catalog/suppliers
        CTL->>BL: create(input)
        BL->>DB: INSERT supplier
    else Sửa
        UI->>API: supplier.update(id, input)
        API->>CTL: PATCH /catalog/suppliers/:id
        CTL->>BL: update(id, input)
        BL->>DB: UPDATE supplier
    else Xóa
        UI->>API: supplier.delete(id)
        API->>CTL: DELETE /catalog/suppliers/:id
        CTL->>BL: delete(id)
        BL->>DB: Ghi nhận xóa mềm supplier
    end
    DB-->>BL: Kết quả ghi
    BL-->>UI: Kết quả thao tác
```

### 2.2 Quản lý mặt hàng và giá nhập từ nhà cung cấp

```mermaid
sequenceDiagram
    actor Admin as Quản trị viên
    participant UI as Suppliers.tsx
    participant API as supplier.ts / resource.ts
    participant CTL as CatalogController
    participant BL as Supplier.saveWithItems / SupplierItem
    participant DB as PostgreSQL
    Admin->>UI: Chọn NCC, nguyên liệu/sản phẩm, giá nhập và ngày hiệu lực
    UI->>API: Gửi danh sách mặt hàng hoặc cập nhật supplier item
    alt Lưu hồ sơ NCC kèm mặt hàng
        API->>CTL: POST /catalog/suppliers/with-items hoặc PATCH /catalog/suppliers/:id/with-items
        CTL->>BL: saveWithItems(id, supplier, items)
        BL->>DB: Transaction: lưu NCC và liên kết supplier_item
    else Thao tác từng mặt hàng
        API->>CTL: POST/PATCH/DELETE /catalog/supplier-items[/:id]
        CTL->>BL: create/update/delete SupplierItem
        BL->>DB: Ghi unit_cost, effective_date và trạng thái mặt hàng
    end
    DB-->>BL: Hồ sơ / liên kết đã lưu
    BL-->>UI: Kết quả thao tác
    Note over BL,DB: unit_cost và effective_date thuộc supplier_item; phiếu nhập vẫn ghi đơn giá riêng cho từng lô.
```

### 2.3 Lập, chỉnh sửa, hủy và tra cứu phiếu nhập kho

```mermaid
sequenceDiagram
    actor Admin as Quản trị viên
    participant UI as Import.tsx
    participant API as admin/lib/api/inventoryTickets.ts
    participant CTL as InventoryImportController
    participant Ticket as InventoryImportTicket
    participant Batch as InventoryBatch
    participant DB as PostgreSQL
    Admin->>UI: Mở lịch sử phiếu / lọc hoặc mở chi tiết
    UI->>API: findImportTickets() hoặc getImportTicket(id)
    API->>CTL: GET /inventory/import-tickets[/:id]
    CTL->>Ticket: findImportTickets() / getImportTicketById(id)
    Ticket->>DB: Đọc inventory_import_ticket và các inventory_batch
    DB-->>Ticket: Phiếu và danh sách lô
    Ticket-->>UI: Dữ liệu để UI tìm kiếm, lọc và hiển thị
    alt Lập phiếu mới
        Admin->>UI: Chọn chi nhánh, NCC, mặt hàng, số lượng, đơn giá, ngày và HSD
        UI->>API: createImportTicket(input)
        API->>CTL: POST /inventory/import-tickets
        CTL->>Ticket: createImportTicket(input, employeeId, employeeName)
        Ticket->>Batch: Tạo mã lô và chuẩn bị dữ liệu lô
        Ticket->>DB: Transaction: INSERT phiếu + inventory_batch, trạng thái completed
        Note over Ticket,DB: confirmed_by_id được gán người lập; remaining_quantity = quantity.
        DB-->>Ticket: Phiếu và lô vừa nhập
    else Chỉnh sửa phiếu
        Admin->>UI: Sửa chi tiết phiếu
        UI->>API: updateImportTicket(id, input)
        API->>CTL: PATCH /inventory/import-tickets/:id
        CTL->>Ticket: updateImportTicket(id, input, employeeId)
        Ticket->>DB: Chỉ sửa phiếu completed nếu lô chưa bị dùng/tham chiếu; cập nhật hoặc thêm/xóa mềm lô trong transaction
        DB-->>Ticket: Phiếu sau cập nhật hoặc lỗi điều kiện
    else Hủy phiếu
        Admin->>UI: Xác nhận hủy
        UI->>API: cancelImportTicket(id)
        API->>CTL: PATCH /inventory/import-tickets/:id/cancel
        CTL->>Ticket: cancelImportTicket(id)
        Ticket->>DB: Chỉ khi mọi lô còn nguyên và chưa bị tham chiếu: xóa mềm lô, đặt phiếu cancelled
        DB-->>Ticket: Phiếu sau hủy hoặc lỗi lô đã sử dụng
    end
    Ticket-->>UI: Phiếu/kết quả
    UI-->>Admin: Hiển thị trạng thái
    Note over UI,DB: Không có thao tác/API xác nhận nhập riêng. Tạo phiếu đồng thời ghi lô tồn và hoàn tất phiếu.
```

### 2.4 Điều chuyển hàng hóa giữa các kho chi nhánh

```mermaid
sequenceDiagram
    actor Admin as Quản trị viên
    actor Manager as Quản lý chi nhánh nhận
    participant UI as WarehouseTransfer.tsx / TransferConfirm.tsx
    participant API as admin/lib/api/inventoryTransfer.ts
    participant CTL as InventoryTransferController
    participant Ticket as InventoryTransferTicket
    participant DB as PostgreSQL
    Admin->>UI: Chọn kho nguồn, chi nhánh nhận, lô và số lượng
    UI->>API: createTicket(input)
    API->>CTL: POST /inventory/transfers
    CTL->>Ticket: createTicket(input, employeeId)
    Ticket->>DB: Kiểm tra chi nhánh/lô khả dụng; INSERT phiếu pending và detail
    Note over Ticket,DB: Chưa trừ tồn tại bước lập phiếu.
    DB-->>Ticket: Phiếu pending
    Ticket-->>UI: Mã phiếu
    Note over UI,CTL: WarehouseTransfer.tsx chọn kho loại warehouse làm nguồn và chi nhánh loại retail làm đích; endpoint kiểm tra hai chi nhánh hoạt động và khác nhau.
    opt Sửa phiếu pending
        Admin->>UI: Sửa lô, số lượng hoặc chi nhánh
        UI->>API: updateTicket(id, input)
        API->>CTL: PATCH /inventory/transfers/:id
        CTL->>Ticket: updateTicket(id, input)
        Ticket->>DB: Thay chi tiết phiếu pending sau khi kiểm tra lô nguồn
        DB-->>Ticket: Phiếu cập nhật
    end
    alt Hủy phiếu pending
        Admin->>UI: Xác nhận hủy
        UI->>API: cancelTicket(id)
        API->>CTL: PATCH /inventory/transfers/:id/cancel
        CTL->>Ticket: cancelTicket(id)
        Ticket->>DB: Đổi trạng thái sang cancelled; tồn không đổi
    else Xuất gửi hàng
        Admin->>UI: Xác nhận xuất kho
        UI->>API: dispatchTicket(id)
        API->>CTL: POST /inventory/transfers/:id/dispatch
        CTL->>Ticket: dispatchTicket(id)
        Ticket->>DB: Trừ remaining_quantity từng lô nguồn; phiếu pending -> inTransit
        DB-->>Ticket: Phiếu inTransit
        Ticket-->>UI: Kết quả xuất
        Manager->>UI: Mở danh sách phiếu đến chi nhánh
        UI->>API: findTickets(branchId)
        API->>CTL: GET /inventory/transfers?branchId=...
        CTL->>Ticket: findTickets(branchId, destinationOnly=true)
        Ticket->>DB: Đọc các phiếu có chi nhánh nhận là chi nhánh của Manager
        DB-->>UI: Phiếu đến và chi tiết
        Manager->>UI: Xác nhận đã nhận
        UI->>API: receiveTicket(id)
        API->>CTL: POST /inventory/transfers/:id/receive
        CTL->>Ticket: receiveTicket(id, employeeId, branchId)
        Ticket->>DB: Transaction: tạo inventory_batch mới tại kho nhận từ transfer detail; phiếu -> completed, lưu người nhận/thời điểm
        DB-->>Ticket: Phiếu hoàn tất và mã lô mới
        Ticket-->>UI: Kết quả nhận hàng
    end
    opt Hủy phiếu inTransit
        Admin->>UI: Xác nhận hủy khi đang vận chuyển
        UI->>API: cancelTicket(id)
        API->>CTL: PATCH /inventory/transfers/:id/cancel
        CTL->>Ticket: cancelTicket(id)
        Ticket->>DB: Hoàn số lượng về lô nguồn rồi đặt trạng thái cancelled
        DB-->>Ticket: Phiếu đã hủy
    end
```

### 2.5 Kiểm kê kho cửa hàng / kho tổng

```mermaid
sequenceDiagram
    actor User as Quản trị viên hoặc Quản lý
    participant UI as Inventory.tsx
    participant API as admin/lib/api/inventoryTickets.ts
    participant CTL as InventoryAuditController
    participant Ticket as InventoryAuditTicket
    participant DB as PostgreSQL
    User->>UI: Tạo đợt kiểm kê, chọn chi nhánh và lô
    UI->>API: createAuditTicket(input)
    API->>CTL: POST /inventory/audit-tickets
    CTL->>Ticket: createTicket(input, employeeId)
    Ticket->>DB: Khóa lô; tạo phiếu draft và detail với book_quantity = remaining_quantity
    DB-->>Ticket: Phiếu nháp và số tồn sổ
    Ticket-->>UI: Phiếu kiểm kê
    User->>UI: Nhập số thực tế / lưu nháp
    UI->>API: updateAuditTicket(id, input)
    API->>CTL: PATCH /inventory/audit-tickets/:id
    CTL->>Ticket: updateTicket(id, input, phạm vi chi nhánh)
    Ticket->>DB: Cập nhật chi tiết; ghi book_quantity mới từ remaining_quantity hiện tại
    DB-->>Ticket: Phiếu nháp cập nhật
    alt Chốt biên bản
        User->>UI: Xác nhận chốt
        UI->>API: confirmAuditTicket(id, note?)
        API->>CTL: POST /inventory/audit-tickets/:id/confirm
        CTL->>Ticket: confirmTicket(id, employeeId, note, branchId?)
        Ticket->>DB: Kiểm tra tồn chưa đổi và số thực tế hợp lệ; cập nhật remaining_quantity = physical_quantity
        Ticket->>DB: Đặt trạng thái completed, lưu confirmed_by_id
        DB-->>Ticket: Phiếu đã chốt, tồn kho đã điều chỉnh
    else Hủy phiếu chưa chốt
        User->>UI: Xác nhận hủy
        UI->>API: cancelAuditTicket(id)
        API->>CTL: POST /inventory/audit-tickets/:id/cancel
        CTL->>Ticket: cancelTicket(id, branchId?)
        Ticket->>DB: Đặt trạng thái cancelled; không điều chỉnh tồn
        DB-->>Ticket: Phiếu đã hủy
    end
    Ticket-->>UI: Kết quả và trạng thái phiếu
    Note over CTL,Ticket: Manager bị giới hạn branchId theo danh tính; ADMIN có thể chọn phạm vi.
```

### 2.6 Xuất kho cửa hàng ra quầy và kiểm kê kho quầy

#### Xuất kho cửa hàng ra quầy

```mermaid
sequenceDiagram
    actor User as Quản trị viên hoặc Quản lý
    participant UI as ShopTransfer.tsx
    participant API as admin/lib/api/storeInventory.ts và counterInventory.ts
    participant Store as InventoryBatchController / InventoryBatch
    participant Counter as CounterInventoryEntity
    participant DB as PostgreSQL
    User->>UI: Mở tồn kho cửa hàng và tồn kho quầy
    UI->>API: findStock(branchId), findBatches(branchId)
    API->>Store: GET /inventory/stock, /inventory/batches
    API->>Counter: GET /counter-inventory/stock, /counter-inventory/batches
    Store->>DB: Đọc inventory_batch theo lô
    Counter->>DB: Đọc counter_inventory và lô nguồn
    DB-->>UI: Tồn hai khu vực
    User->>UI: Chọn mặt hàng và số lượng cấp ra quầy
    UI->>API: exportToCounter({branchId, itemType, itemId, quantity})
    API->>Counter: POST /counter-inventory/exports
    Counter->>DB: Khóa lô còn hạn; phân bổ FEFO; trừ tồn inventory_batch và INSERT counter_inventory
    DB-->>Counter: Các lô quầy được tạo
    Counter-->>UI: Kết quả cấp hàng
    UI-->>User: Tải lại tồn/quầy
    Note over Counter,DB: Đây là xuất nội bộ theo mặt hàng, không tạo phiếu xuất riêng hoặc chờ duyệt.
```

#### Kiểm kê kho quầy

```mermaid
sequenceDiagram
    actor User as Quản trị viên hoặc Quản lý
    participant UI as CounterInventoryAudit.tsx
    participant API as admin/lib/api/counterInventory.ts
    participant Audit as CounterInventoryAuditTicketEntity
    participant DB as PostgreSQL
    User->>UI: Chọn chi nhánh, chọn lô quầy và tạo phiếu
    UI->>API: createAuditTicket(input)
    API->>Audit: POST /counter-inventory/audit-tickets
    Audit->>DB: Đọc/khóa counter_inventory; tạo phiếu draft và detail với book_quantity hiện tại
    DB-->>Audit: Phiếu cùng số tồn sổ
    Audit-->>UI: Phiếu nháp
    User->>UI: Nhập số thực tế / lưu nháp
    UI->>API: updateAuditTicket(id, input)
    API->>Audit: PATCH /counter-inventory/audit-tickets/:id
    Audit->>DB: Chỉ cập nhật phiếu draft; lưu chi tiết và số lượng sổ hiện tại
    DB-->>Audit: Phiếu cập nhật
    alt Chốt kiểm kê
        User->>UI: Xác nhận chốt
        UI->>API: confirmAuditTicket(id)
        API->>Audit: POST /counter-inventory/audit-tickets/:id/confirm
        Audit->>DB: Kiểm tra tồn hiện tại = book_quantity và physical_quantity hợp lệ
        Audit->>DB: Cập nhật counter_inventory.remaining_quantity; đặt completed, confirmed_by_id
        DB-->>Audit: Phiếu đã chốt và tồn quầy đã điều chỉnh
    else Hủy phiếu chưa chốt
        User->>UI: Xác nhận hủy
        UI->>API: cancelAuditTicket(id)
        API->>Audit: POST /counter-inventory/audit-tickets/:id/cancel
        Audit->>DB: Đặt cancelled; không điều chỉnh tồn
        DB-->>Audit: Phiếu đã hủy
    end
    Audit-->>UI: Kết quả
```

### 2.7 Ghi nhận hủy kho và hao hụt nguyên liệu

```mermaid
sequenceDiagram
    actor Staff as Nhân viên POS
    actor Approver as Quản trị viên hoặc Quản lý
    participant UI as CancellationView.tsx (POS) / Disposal.tsx (Admin)
    participant API as POS/admin inventory API
    participant CTL as InventoryDisposalController
    participant Ticket as InventoryDisposalTicket
    participant DB as PostgreSQL
    Staff->>UI: Chọn phạm vi kho/quầy, lô, số lượng, lý do và ghi chú
    UI->>API: createDisposalTicket(input)
    API->>CTL: POST /inventory/disposal-tickets
    CTL->>Ticket: createTicket(input, danh tính POS)
    Ticket->>DB: Kiểm tra lô; tạo ticket/detail pending, ghi inventory_scope = BRANCH hoặc COUNTER
    Note over Ticket,DB: Lập phiếu chưa trừ tồn.
    DB-->>Ticket: Phiếu chờ duyệt
    Ticket-->>UI: Kết quả tạo phiếu
    Approver->>UI: Tải danh sách / chi tiết trong phạm vi được cấp
    UI->>API: findDisposalTickets(branchId?)
    API->>CTL: GET /inventory/disposal-tickets[?branchId=...]
    CTL->>Ticket: findTickets(branchId?)
    Ticket->>DB: Đọc phiếu và chi tiết
    DB-->>UI: Danh sách phiếu chờ duyệt/lịch sử
    alt Duyệt
        Approver->>UI: Xác nhận duyệt
        UI->>API: approveDisposalTicket(id)
        API->>CTL: PATCH /inventory/disposal-tickets/:id/approve
        CTL->>Ticket: approveTicket(id, approverId, branchId?)
        alt Phiếu BRANCH
            Ticket->>DB: Trừ inventory_batch.remaining_quantity
        else Phiếu COUNTER
            Ticket->>DB: Trừ counter_inventory.remaining_quantity
        end
        Ticket->>DB: Đặt completed và confirmed_by_id trong transaction
        DB-->>Ticket: Phiếu đã duyệt
    else Hủy phiếu pending
        Approver->>UI: Xác nhận hủy
        UI->>API: cancelDisposalTicket(id)
        API->>CTL: PATCH /inventory/disposal-tickets/:id/cancel
        CTL->>Ticket: cancelTicket(id, branchId?)
        Ticket->>DB: Đặt cancelled; tồn không đổi
        DB-->>Ticket: Phiếu đã hủy
    end
    Ticket-->>UI: Trạng thái sau xử lý
    Note over CTL,Ticket: Quản lý chỉ xem/duyệt/hủy trong chi nhánh được gán; phiếu do nhân viên lập từ POS.
```

## 3. Quản trị nhân sự và lịch làm việc

### 3.1 Quản lý thông tin nhân viên

```mermaid
sequenceDiagram
    actor Admin as Quản trị viên
    participant UI as Employees.tsx
    participant API as admin/lib/api/employee.ts
    participant CTL as EmployeesController
    participant BL as Employee
    participant DB as PostgreSQL
    Admin->>UI: Tìm kiếm / mở danh sách hoặc hồ sơ nhân viên
    UI->>API: findAll() hoặc findByCode(code)
    API->>CTL: GET /employee[/:code]
    CTL->>BL: findAll() / getByCode(code)
    BL->>DB: Đọc employee chưa xóa mềm
    DB-->>UI: Hồ sơ nhân viên
    alt Thêm
        UI->>API: create(input)
        API->>CTL: POST /employee
        CTL->>BL: create(input)
        BL->>DB: Kiểm tra PIN trùng, băm PIN, INSERT employee
    else Chỉnh sửa
        UI->>API: updateByCode(code, input)
        API->>CTL: PUT /employee/:code
        CTL->>BL: update(code, input)
        BL->>DB: UPDATE các trường được gửi
    else Xóa
        UI->>API: deleteByCode(code)
        API->>CTL: DELETE /employee/:code
        CTL->>BL: delete(code)
        BL->>DB: Đặt deleted_at (xóa mềm)
    end
    DB-->>BL: Kết quả
    BL-->>UI: Kết quả thao tác
```

### 3.2 Quản lý lịch làm việc

```mermaid
sequenceDiagram
    actor Admin as Quản trị viên
    participant UI as Schedule.tsx
    participant API as admin/lib/api/workSchedule.ts
    participant CTL as ShiftScheduleController
    participant BL as ShiftSchedule
    participant DB as PostgreSQL
    Admin->>UI: Chọn chi nhánh/nhân viên/khoảng ngày
    UI->>API: findAll(query)
    API->>CTL: GET /shift/schedule?...
    CTL->>BL: findAll(query)
    BL->>DB: Đọc shift_schedule và nhân viên
    DB-->>UI: Danh sách lịch
    alt Tạo lịch
        UI->>API: create(input)
        API->>CTL: POST /shift/schedule
        CTL->>BL: create(input)
        BL->>DB: INSERT shift_schedule
    else Sửa lịch
        UI->>API: update(id, input)
        API->>CTL: PUT /shift/schedule/:id
        CTL->>BL: update(id, input)
        BL->>DB: UPDATE shift_schedule
    else Xóa lịch
        UI->>API: delete(id)
        API->>CTL: DELETE /shift/schedule/:id
        CTL->>BL: delete(id)
        BL->>DB: DELETE shift_schedule theo schedule_id
    else Xuất Excel
        UI->>UI: Tạo tệp từ dữ liệu lịch đã tải
        UI-->>Admin: Tải tệp Excel; không gọi API xuất file
    end
    DB-->>BL: Kết quả
    BL-->>UI: Lịch/kết quả thao tác
```

## 4. Ca làm việc và phiên bán hàng

### 4.1 Mở ca, đóng ca và xác nhận tiền trong két

```mermaid
sequenceDiagram
    actor Staff as Nhân viên POS
    actor Manager as Quản trị viên hoặc Quản lý
    participant UI as LoginView.tsx / ShiftCloseModal.tsx / Shifts.tsx
    participant API as POS shift.ts / admin workShift.ts
    participant CTL as ShiftWorkController
    participant BL as WorkShift
    participant DB as PostgreSQL
    Staff->>UI: Chọn lịch hợp lệ và nhập tiền đầu ca
    UI->>API: openCurrentShift(input)
    API->>CTL: POST /shift/work
    CTL->>BL: openForStaff(input + employee/branch từ POS token)
    BL->>DB: Kiểm tra lịch ngày hiện tại, nhân viên, chi nhánh và ca đang mở
    BL->>DB: Tạo work_shift trạng thái open + shift_attendance_log(openShift)
    DB-->>UI: Ca và số dư đầu ca
    Staff->>UI: Mở màn hình kết ca
    UI->>API: getCurrentSummary()
    API->>CTL: GET /shift/work/current-summary
    CTL->>BL: getCurrentSummary(phạm vi nhân viên/chi nhánh)
    BL->>DB: Tổng hợp hóa đơn đã thanh toán, doanh thu và tiền dự kiến
    DB-->>UI: Tóm tắt ca
    Staff->>UI: Nhập tiền thực đếm (actualCash) và ghi chú
    UI->>API: closeCurrentShift(id, input)
    API->>CTL: POST /shift/work/:id/close
    CTL->>BL: close(id, input, phạm vi)
    BL->>DB: Transaction: khóa ca; từ chối nếu còn chi phí tiền mặt chờ duyệt; tính tiền, lưu actual_balance, chênh lệch và trạng thái đóng
    DB-->>UI: Ca đã đóng/đối soát
    opt Quản lý phân loại chênh lệch
        Manager->>UI: Chọn trạng thái xử lý chênh lệch
        UI->>API: resolveDifference(id, status)
        API->>CTL: PATCH /shift/work/:id/difference
        CTL->>BL: resolveDifference(id, status, branchId?)
        BL->>DB: Cập nhật difference_status
        DB-->>UI: Kết quả xử lý
    end
```

### 4.2 Chế biến mẻ bán thành phẩm (BTP) tại quầy

```mermaid
sequenceDiagram
    actor Staff as Nhân viên POS có ca đang mở
    participant UI as CookingView.tsx
    participant API as pos/lib/api/semiProduct.ts
    participant CTL as SemiProductBatchController
    participant BL as SemiProductBatch
    participant DB as PostgreSQL
    Staff->>UI: Tra cứu catalog công thức và mẻ theo trạng thái
    UI->>API: getCatalog(), findAll()
    API->>CTL: GET /semi-product-batches/catalog và /semi-product-batches
    CTL->>BL: findCatalog(), findBatches(branchId, query)
    BL->>DB: Đọc công thức, thành phần, lô mẻ
    DB-->>UI: Catalog và mẻ/hạn dùng
    alt Tạo mẻ
        Staff->>UI: Chọn BTP, số mẻ và ghi chú
        UI->>API: create(input)
        API->>CTL: POST /semi-product-batches
        CTL->>BL: create(input, danh tính POS)
        BL->>DB: Transaction: kiểm tra ca/công thức; tạo semi_product_batch
        BL->>DB: Trừ nguyên liệu từ counter_inventory hoặc BTP thành phần theo FEFO; lưu semi_product_batch_consumption
        DB-->>UI: Mẻ, hạn dùng và lượng còn lại
    else Sửa thông tin/số mẻ
        UI->>API: update(id, input)
        API->>CTL: PATCH /semi-product-batches/:id
        CTL->>BL: update(id, input, danh tính POS)
        BL->>DB: Chỉ sửa mẻ của nhân viên/ca còn mở; nếu đổi số mẻ thì hoàn tiêu hao cũ và áp dụng công thức lại
        DB-->>UI: Mẻ cập nhật
    else Giảm lượng còn lại
        UI->>API: updateRemaining(id, input)
        API->>CTL: PATCH /semi-product-batches/:id/remaining
        CTL->>BL: updateRemaining(...)
        BL->>DB: Chỉ cho giảm hoặc giữ lượng hiện có; cập nhật trạng thái
    else Hủy mẻ / ghi hao hụt
        UI->>API: dispose(id, {disposition, reason})
        API->>CTL: POST /semi-product-batches/:id/dispose
        CTL->>BL: dispose(...)
        BL->>DB: Đặt lượng còn lại bằng 0, trạng thái DISPOSED
        Note over BL,DB: CANCEL chỉ cho người tạo, cùng ca, mẻ chưa dùng và hoàn nguyên được nguyên liệu; trường hợp còn lại ghi hao hụt.
    end
    DB-->>BL: Kết quả nghiệp vụ
    BL-->>UI: Mẻ/trạng thái sau thao tác
```

### 4.3 Tra cứu sổ tay công thức pha chế

```mermaid
sequenceDiagram
    actor Staff as Nhân viên POS
    participant UI as RecipeView.tsx
    participant API as pos/lib/api/product.ts
    participant CTL as ProductsController
    participant BL as Product, ProductSize, Recipe, RecipeDetail
    participant DB as PostgreSQL
    Staff->>UI: Chọn sản phẩm/kích cỡ cần tra cứu
    UI->>API: Tải sản phẩm, sizes và recipe resources
    API->>CTL: GET /product, /product/resources/sizes, /product/resources/recipes, /product/resources/recipe-details
    CTL->>BL: Đọc danh mục và định lượng
    BL->>DB: SELECT các bảng sản phẩm, kích cỡ, công thức và chi tiết công thức
    DB-->>UI: Dữ liệu công thức
    UI-->>Staff: Hiển thị cách pha theo sản phẩm/kích cỡ
    Note over UI,DB: Đây là tra cứu; không trừ tồn. Trừ nguyên liệu xảy ra ở nghiệp vụ chế biến mẻ hoặc tạo đơn theo code tương ứng.
```

## 5. Quản lý bán hàng và giao dịch

### 5.1 Tạo đơn/hóa đơn bán hàng tại quầy

```mermaid
sequenceDiagram
    actor Staff as Nhân viên POS
    participant UI as POSView.tsx
    participant API as pos/lib/api/product.ts, customer.ts, promotion.ts, invoice.ts
    participant CTL as ProductsController / CustomersController / PromotionsController / OrdersController
    participant Invoice as Invoice + InvoiceOrderWorkflow
    participant Stock as counter_inventory / semi_product_batch
    participant DB as PostgreSQL
    Staff->>UI: Chọn món, kích cỡ, topping và tùy chỉnh
    UI->>API: Tải danh mục bán
    API->>CTL: GET tài nguyên sản phẩm, size, topping
    CTL->>DB: Đọc sản phẩm/giá theo chi nhánh và topping được phép
    DB-->>UI: Danh mục và giá
    opt Gắn khách hàng
        UI->>API: customer.findByPhone(phone)
        API->>CTL: POST /customer/pos-lookup
        CTL->>DB: Tra khách và hạng thành viên
        DB-->>UI: Khách/hạng hoặc không tìm thấy
    end
    opt Kiểm tra voucher
        UI->>API: promotion.validateVoucher(customerId, code, productIds)
        API->>CTL: POST /promotion/pos-vouchers/validate
        CTL->>DB: Kiểm tra voucher, phạm vi chi nhánh và điều kiện sản phẩm
        DB-->>UI: Kết quả voucher
    end
    Staff->>UI: Nhập tiền mặt khách đưa và xác nhận thanh toán
    UI->>API: invoice.create(order, cashReceived, customer, voucher)
    API->>CTL: POST /order
    CTL->>Invoice: createOrder(input + employee/branch từ POS token)
    Invoice->>DB: Transaction: kiểm tra ca mở, mặt hàng, giá, công thức, khách và voucher; tính tổng/giảm giá
    Invoice->>Stock: Khóa và trừ nguyên liệu/sản phẩm tại counter_inventory, BTP tại semi_product_batch theo hạn dùng
    Stock-->>Invoice: Các phân bổ lô đã trừ
    Invoice->>DB: INSERT invoice + invoice_detail/topping + invoice_inventory_deduction
    Invoice->>DB: Cập nhật tổng chi tiêu khách và doanh thu tiền mặt của ca
    DB-->>Invoice: Hóa đơn trạng thái paid, chi tiết, tiền thối
    Invoice-->>UI: Kết quả tạo đơn
    UI-->>Staff: Hiển thị hóa đơn/tiền thối và xóa giỏ hàng
    Note over CTL,Invoice: API POS hiện chỉ gửi paymentMethod=CASH; tạo hóa đơn, thanh toán và trừ tồn nằm trong cùng transaction POST /order.
```

### 5.2 Áp dụng chương trình khuyến mãi

```mermaid
sequenceDiagram
    actor Staff as Nhân viên POS
    participant UI as POSView.tsx
    participant API as pos/lib/api/promotion.ts
    participant CTL as PromotionsController
    participant BL as Promotion
    participant DB as PostgreSQL
    Staff->>UI: Yêu cầu voucher phù hợp hoặc nhập mã voucher
    UI->>API: findEligibleVouchers(...) hoặc validateVoucher(...)
    API->>CTL: POST /promotion/pos-vouchers/eligible hoặc /promotion/pos-vouchers/validate
    CTL->>BL: Tìm voucher/kiểm tra điều kiện
    BL->>DB: Đọc promotion, thời hạn, phạm vi chi nhánh và điều kiện sản phẩm/khách
    DB-->>BL: Chương trình phù hợp
    BL-->>UI: Voucher/chiết khấu hợp lệ hoặc lỗi
    Staff->>UI: Chọn voucher hoặc bỏ áp dụng
    UI->>UI: Cập nhật tổng tiền hiển thị
    Note over UI,DB: POST /order kiểm tra lại voucher và tính chiết khấu trong transaction trước khi lưu hóa đơn.
```

### 5.3 Thanh toán hóa đơn

Trong code hiện tại không có endpoint thanh toán độc lập sau khi tạo hóa đơn. Màn POS gọi `POST /order` với `paymentMethod: 'CASH'` và `cashReceived`; backend kiểm tra tiền đủ, tính tiền thối, ghi hóa đơn `paid` và trừ tồn trong cùng transaction như sơ đồ [5.1](#51-tạo-đơnhóa-đơn-bán-hàng-tại-quầy). Vì vậy không có sequence thứ hai cho bước xác nhận thanh toán.

### 5.4 Hủy hóa đơn

```mermaid
sequenceDiagram
    actor Admin as Quản trị viên
    participant UI as Invoices.tsx
    participant API as admin/lib/api/invoice.ts
    participant CTL as InvoicesController
    participant BL as Invoice
    participant DB as PostgreSQL
    Admin->>UI: Tìm hóa đơn, mở chi tiết, nhập lý do
    UI->>API: findAll() / findByCode(code)
    API->>CTL: GET /invoice và GET /invoice/:invoiceCode
    CTL->>BL: Đọc hóa đơn theo quyền/phạm vi
    BL->>DB: Đọc invoice, invoice_detail, topping và thông tin thanh toán
    DB-->>UI: Hóa đơn
    Admin->>UI: Xác nhận hủy
    UI->>API: cancel(code, reason)
    API->>CTL: POST /invoice/:invoiceCode/cancel
    CTL->>BL: cancel(code, reason, adminId, adminName)
    BL->>DB: Transaction: khóa hóa đơn; chỉ hủy trạng thái paid có inventory_deduction_recorded_at
    BL->>DB: Hoàn các dòng invoice_inventory_deduction về counter_inventory hoặc semi_product_batch; đánh dấu reversed_at
    BL->>DB: Cập nhật invoice cancelled, lý do và người hủy
    DB-->>BL: Hóa đơn đã hủy
    BL-->>UI: Kết quả
    UI-->>Admin: Hiển thị trạng thái hủy
    Note over BL,DB: Không hoàn nguyên lô kho cửa hàng trực tiếp; chỉ hoàn đúng lô quầy/BTP đã ghi trong bảng deduction.
```

### 5.5 Tra cứu, in lại và xuất danh mục hóa đơn

```mermaid
sequenceDiagram
    actor User as Nhân viên POS hoặc Quản trị viên/Quản lý
    participant UI as InvoiceView.tsx (POS) / Invoices.tsx (Admin)
    participant API as POS/admin lib/api/invoice.ts
    participant CTL as InvoicesController
    participant BL as Invoice
    participant DB as PostgreSQL
    User->>UI: Mở hóa đơn trong ca hoặc danh sách hóa đơn
    alt Nhân viên POS
        UI->>API: findMyShift() / findByCode(code)
        API->>CTL: GET /invoice/shift/:shiftId hoặc GET /invoice/:invoiceCode
        CTL->>BL: findForShift / findOneForEmployee(branchId, employeeId)
    else Admin/Manager
        UI->>API: findAll(branchId?) / findByCode(code)
        API->>CTL: GET /invoice[?branchId=...] / GET /invoice/:invoiceCode
        CTL->>BL: findAll / getByCode hoặc findOneForManager
    end
    BL->>DB: Đọc hóa đơn, chi tiết, topping và thanh toán
    DB-->>UI: Danh sách/chi tiết theo phạm vi
    opt In lại hóa đơn
        User->>UI: Chọn in
        UI->>UI: Dựng nội dung và gọi trình duyệt in
        UI-->>User: Hộp thoại in
    end
    opt Xuất Excel danh sách
        User->>UI: Chọn xuất
        UI->>UI: Tạo tệp từ dữ liệu hóa đơn đã tải
        UI-->>User: Tải tệp; không gọi API xuất Excel
    end
```

## 6. Quản lý thông tin chi nhánh / cửa hàng

```mermaid
sequenceDiagram
    actor Admin as Quản trị viên
    participant UI as Stores.tsx
    participant API as admin/lib/api/branch.ts
    participant CTL as BranchesController
    participant BL as Branch
    participant DB as PostgreSQL
    Admin->>UI: Tìm danh sách hoặc mở chi tiết chi nhánh
    UI->>API: findAll() / findByCode(code)
    API->>CTL: GET /branch[/:code]
    CTL->>BL: findAll / getByCode
    BL->>DB: Đọc branch
    DB-->>UI: Danh sách/chi tiết để UI tìm kiếm
    alt Thêm
        UI->>API: create(input)
        API->>CTL: POST /branch
        CTL->>BL: create(input)
        BL->>DB: INSERT branch
    else Chỉnh sửa
        UI->>API: updateByCode(code, input)
        API->>CTL: PUT /branch/:code
        CTL->>BL: update(code, input)
        BL->>DB: UPDATE branch
    else Xóa
        UI->>API: delete(code)
        API->>CTL: DELETE /branch/:code
        CTL->>BL: delete(code)
        BL->>DB: Xử lý xóa mềm chi nhánh
    end
    DB-->>BL: Kết quả
    BL-->>UI: Kết quả thao tác
```

## 7. Chi phí vận hành và nhân sự

### 7.1 Tạo, xem và duyệt chi phí vận hành cửa hàng

```mermaid
sequenceDiagram
    actor Manager as Quản lý cửa hàng
    actor Admin as Quản trị viên
    participant UI as OperatingExpenses.tsx
    participant API as admin/lib/api/operatingExpense.ts
    participant CTL as OperatingExpenseController
    participant BL as OperatingExpense
    participant DB as PostgreSQL
    Manager->>UI: Tải tùy chọn và danh sách chi phí
    UI->>API: findOptions() / findAll(query)
    API->>CTL: GET /operating-expenses/options và GET /operating-expenses
    CTL->>BL: getOptions / findAll(query, identity)
    BL->>DB: Đọc chi nhánh, nhân viên, ca và yêu cầu theo phạm vi
    DB-->>UI: Tùy chọn/danh sách
    Manager->>UI: Tạo hoặc sửa yêu cầu
    UI->>API: create(input) / update(id, input)
    API->>CTL: POST /operating-expenses / PUT /operating-expenses/:id
    CTL->>BL: create/update(input, identity)
    BL->>DB: Lưu yêu cầu approval_status=PENDING
    DB-->>UI: Yêu cầu đã lưu
    Admin->>UI: Duyệt hoặc từ chối
    alt Duyệt
        UI->>API: approve(id)
        API->>CTL: PATCH /operating-expenses/:id/approve
        CTL->>BL: approve(id, identity)
        BL->>DB: Cập nhật APPROVED, người duyệt và thời điểm
    else Từ chối
        UI->>API: reject(id, reason)
        API->>CTL: PATCH /operating-expenses/:id/reject
        CTL->>BL: reject(id, reason, identity)
        BL->>DB: Cập nhật REJECTED và lý do
    end
    DB-->>UI: Trạng thái mới
    opt Quản trị dữ liệu
        UI->>API: remove(id) / restore(id)
        API->>CTL: DELETE /operating-expenses/:id / PATCH /operating-expenses/:id/restore
        CTL->>BL: remove / restore
        BL->>DB: Xóa mềm hoặc khôi phục chi phí
    end
    Note over BL,DB: Chi phí tiền mặt trừ két ca chỉ được tính khi APPROVED; ca không đóng được nếu còn yêu cầu tiền mặt chờ Admin duyệt.
```

### 7.2 Tra cứu chi phí nhân sự

```mermaid
sequenceDiagram
    actor Admin as Quản trị viên
    participant UI as Payroll.tsx
    participant API as admin/lib/api/payroll.ts
    participant CTL as PayrollController
    participant BL as ShiftSchedule
    participant DB as PostgreSQL
    Admin->>UI: Chọn tháng
    UI->>API: payroll.findMonthly(month)
    API->>CTL: GET /payroll?month=YYYY-MM
    CTL->>BL: findMonthlyPayroll(month)
    BL->>DB: Đọc nhân viên, lương theo giờ và dữ liệu ca/lịch
    DB-->>BL: Dữ liệu tháng
    BL->>BL: Tổng hợp giờ và chi phí ước tính theo cách tính hiện hành
    BL-->>UI: Báo cáo tháng
    UI-->>Admin: Hiển thị bảng; không tạo giao dịch trả lương
```

## 8. Giám sát vận hành

### 8.1 Giám sát ca làm việc và thu ngân

```mermaid
sequenceDiagram
    actor Admin as Quản trị viên
    participant UI as Alerts.tsx / ChainMonitor.tsx
    participant API as admin/lib/api/workShift.ts
    participant CTL as ShiftWorkController
    participant BL as WorkShift
    participant DB as PostgreSQL
    Admin->>UI: Mở giám sát ca, chênh lệch và nhật ký chấm công
    UI->>API: workShift.findAll(query)
    API->>CTL: GET /shift/work[?branchId=...&fromDate=...&toDate=...]
    CTL->>BL: findAll(query)
    BL->>DB: Đọc work_shift, invoice và expense để tổng hợp đối soát
    DB-->>UI: Ca, doanh thu, tiền dự kiến/đếm và chênh lệch
    opt Xử lý chênh lệch két
        Admin->>UI: Chọn trạng thái xử lý
        UI->>API: resolveDifference(id, status)
        API->>CTL: PATCH /shift/work/:id/difference
        CTL->>BL: resolveDifference(id, status, branchId?)
        BL->>DB: Cập nhật difference_status
        DB-->>UI: Trạng thái mới
    end
```

### 8.2 Giám sát tồn kho, cảnh báo ngưỡng, hao hụt và chênh lệch tồn

```mermaid
sequenceDiagram
    actor Admin as Quản trị viên
    participant UI as Alerts.tsx / ChainMonitor.tsx
    participant API as inventory.ts / counterInventory.ts / inventoryTickets.ts
    participant CTL as InventoryBatchController / InventoryAuditController / InventoryDisposalController
    participant Batch as InventoryBatch
    participant Counter as CounterInventoryEntity
    participant Ticket as InventoryAuditTicket / InventoryDisposalTicket
    participant DB as PostgreSQL
    Admin->>UI: Chọn phạm vi chi nhánh hoặc kho tổng
    par Tồn kho cửa hàng/kho tổng
        UI->>API: findStock(branchId)
        API->>CTL: GET /inventory/stock?branchId=...
        CTL->>Batch: findStock(query)
        Batch->>DB: Đọc tồn, ngưỡng tối thiểu, giá trị và lô sắp hết hạn
        DB-->>UI: Số liệu theo mặt hàng/chi nhánh
    and Tồn quầy
        UI->>API: counterInventory.findBatches(branchId)
        API->>Counter: GET /counter-inventory/batches?branchId=...
        Counter->>DB: Đọc counter_inventory và batch nguồn
        DB-->>UI: Tồn theo lô quầy/hạn dùng
    and Phiếu hao hụt và kiểm kê
        UI->>API: findDisposalTickets / findAuditTickets / counter audit tickets
        API->>CTL: GET /inventory/disposal-tickets[?branchId=...]
        CTL->>Ticket: InventoryDisposalTicket.findTickets(branchId?)
        API->>CTL: GET /inventory/audit-tickets[?branchId=...]
        CTL->>Ticket: InventoryAuditTicket.findTickets(branchId?)
        Ticket->>DB: Đọc trạng thái và chênh lệch phiếu
        DB-->>UI: Phiếu hao hụt/kiểm kê
    end
    UI->>UI: So sánh số liệu với ngưỡng và tạo cảnh báo ở client
    UI-->>Admin: Hiển thị tồn thấp, lô gần hạn, hao hụt/chênh lệch
    opt Mở xử lý phiếu cần duyệt
        Admin->>UI: Duyệt hao hụt hoặc chốt kiểm kê
        UI->>API: Gọi approveDisposalTicket / confirmAuditTicket
        API->>CTL: PATCH approve hoặc POST confirm theo loại phiếu
        CTL->>Ticket: Ghi nhận duyệt hao hụt/chốt kiểm kê kho
        Ticket->>DB: Cập nhật trạng thái/tồn trong PostgreSQL
    end
    Note over UI,DB: Tồn cửa hàng/kho tổng được cảnh báo theo minThreshold và lô gần hạn. Alerts/ChainMonitor cảnh báo quầy khi lô hết tồn hoặc hết hạn; ShopTransfer hiển thị thêm số lượng dưới ngưỡng bằng minThreshold của mặt hàng. Phiếu kiểm kê quầy/lịch sử chênh lệch được tra cứu riêng ở CounterInventoryAudit.tsx (mục 2.6).
    Note over UI,DB: Cảnh báo là phép tổng hợp phía giao diện; các thay đổi tồn chỉ phát sinh ở thao tác nghiệp vụ như duyệt/chốt phiếu.
```

### 8.3 Nhật ký kiểm toán hệ thống (Audit Log)

```mermaid
sequenceDiagram
    actor Admin as Quản trị viên hoặc Quản lý
    participant UI as Alerts.tsx / ChainMonitor.tsx / Logs.tsx
    participant API as admin/lib/api/user.ts
    participant CTL as UsersController
    participant BL as SystemAuditLog
    participant DB as PostgreSQL
    Admin->>UI: Mở nhật ký, chọn phạm vi chi nhánh
    UI->>API: findAuditLogs(branchId?)
    API->>CTL: GET /user/audit/logs[?branchId=...]
    CTL->>BL: findAuditLogs(branchId theo vai trò)
    BL->>DB: Đọc sự kiện audit log
    DB-->>UI: Nhật ký theo quyền
    opt Admin đánh dấu log
        Admin->>UI: Chọn trạng thái log
        UI->>API: updateAuditLogStatus(id, status, employeeId?)
        API->>CTL: PATCH /user/audit/logs/:id/status
        CTL->>BL: updateAuditLogStatus(...)
        BL->>DB: Cập nhật trạng thái/nhân viên xử lý
        DB-->>UI: Kết quả
    end
    Note over CTL,BL: Danh sách được xem bởi Admin/Manager theo phạm vi; cập nhật trạng thái chỉ ADMIN.
```

## 9. Báo cáo và phân tích kinh doanh

### 9.1.1–9.1.5 Báo cáo doanh thu, thanh toán, kết quả, mua hàng, vận hành và nhân sự

Sơ đồ này gộp năm use case báo cáo: **9.1.1** doanh thu, **9.1.2** cơ cấu thanh toán/dòng tiền, **9.1.3** kết quả kinh doanh, **9.1.4** chi phí mua hàng, **9.1.5** chi phí vận hành và nhân sự. Nguồn dữ liệu được tải qua các API bên dưới; phần lớn chỉ số được lọc/tính tại giao diện.

```mermaid
sequenceDiagram
    actor Admin as Quản trị viên
    participant UI as HQDashboard.tsx / Revenue.tsx
    participant API as invoice, inventoryTickets, operatingExpense, workShift, employee, inventory
    participant CTL as InvoicesController / InventoryImportController / OperatingExpenseController / ShiftWorkController / EmployeesController / InventoryBatchController
    participant BL as Invoice / InventoryImportTicket / OperatingExpense / WorkShift / Employee / InventoryBatch
    participant DB as PostgreSQL
    Admin->>UI: Chọn khoảng ngày và phạm vi chi nhánh
    par Doanh thu, thanh toán, hóa đơn và sản phẩm bán
        UI->>API: invoice.findAll(), findTopProducts(query)
        API->>CTL: GET /invoice[?branchId=...] và GET /invoice/reports/top-products?...
        CTL->>BL: findAll / findTopProducts
        BL->>DB: Đọc/tổng hợp invoice và invoice_detail
        DB-->>UI: Hóa đơn, tổng tiền và sản phẩm bán
    and Chi phí mua hàng
        UI->>API: inventoryTickets.findImportTickets()
        API->>CTL: GET /inventory/import-tickets
        CTL->>BL: findImportTickets()
        BL->>DB: Đọc phiếu nhập completed
        DB-->>UI: Phiếu nhập và tổng amount
        UI->>UI: Loại phiếu tồn đầu kỳ, lọc ngày và cộng totalAmount
    and Chi phí vận hành và ca
        UI->>API: operatingExpense.findAll(approved), workShift.findAll(query)
        API->>CTL: GET /operating-expenses?... và GET /shift/work?...
        CTL->>BL: findAll(...)
        BL->>DB: Đọc chi phí đã duyệt và ca
        DB-->>UI: Chi phí/ca
    and Nhân sự và tồn kho
        UI->>API: employee.findAll(), inventory.findStock(branchId)
        API->>CTL: GET /employee, GET /inventory/stock
        CTL->>BL: findAll / findStock
        BL->>DB: Đọc nhân viên/lương giờ và tồn/giá trị kho
        DB-->>UI: Danh sách nhân viên/tồn
    end
    UI->>UI: Lọc hóa đơn paid và tính doanh thu gộp/net, tiền mặt/chuyển khoản, chi mua, chi vận hành, lương ước tính và kết quả ước tính
    UI-->>Admin: Hiển thị báo cáo
    Note over UI,DB: Phần lớn chỉ số được tính ở client; báo cáo top-products có endpoint tổng hợp. Chi phí nhân sự là ước tính theo giờ/ca, không phải lệnh trả lương.
    Note over UI: Báo cáo phân loại CASH và bankTransfer; bản ghi SPLIT không được cộng vào hai nhóm này. Luồng tạo đơn POS hiện chỉ gửi CASH.
```

## 10. Quản lý danh mục và định lượng bán hàng

### 10.1 Quản lý danh mục và sản phẩm

```mermaid
sequenceDiagram
    actor Admin as Quản trị viên
    participant UI as Menu.tsx
    participant API as admin/lib/api/product.ts
    participant CTL as ProductsController
    participant BL as Product / ProductSize
    participant DB as PostgreSQL
    Admin->>UI: Tìm, xem danh mục hoặc chi tiết sản phẩm
    UI->>API: findAll / findByCode và findSizes
    API->>CTL: GET /product, /product/:code, /product/resources/sizes
    CTL->>BL: Đọc product và size
    BL->>DB: SELECT danh mục/sản phẩm/kích cỡ
    DB-->>UI: Dữ liệu danh mục
    alt Thêm/chỉnh sửa sản phẩm
        UI->>API: create/update
        API->>CTL: POST /product hoặc PUT /product/:code
        CTL->>BL: create/update
        BL->>DB: Ghi sản phẩm và thuộc tính
    else Xóa sản phẩm
        UI->>API: delete(code)
        API->>CTL: DELETE /product/:code
        CTL->>BL: delete(code)
        BL->>DB: Xóa mềm/ngừng sản phẩm theo xử lý hiện hành
    else Quản lý kích cỡ
        UI->>API: Tạo/cập nhật/xóa size
        API->>CTL: POST/PATCH/DELETE /product/resources/sizes[/:id]
        CTL->>BL: ProductSize create/update/delete
        BL->>DB: Ghi cấu hình size
    end
    DB-->>UI: Kết quả thao tác
```

### 10.2 Quản lý Topping

```mermaid
sequenceDiagram
    actor Admin as Quản trị viên
    participant UI as Menu.tsx
    participant API as admin/lib/api/topping.ts
    participant CTL as ToppingsController
    participant BL as Topping
    participant DB as PostgreSQL
    Admin->>UI: Tìm/xem danh sách hoặc chi tiết topping
    UI->>API: findAll / findByCode
    API->>CTL: GET /topping[/:code]
    CTL->>BL: findAll / getByCode
    BL->>DB: Đọc topping
    DB-->>UI: Danh sách/chi tiết
    alt Thêm
        UI->>API: create(input)
        API->>CTL: POST /topping
        CTL->>BL: create(input)
        BL->>DB: INSERT topping và nguồn trừ kho tương ứng
    else Sửa
        UI->>API: update(code, input)
        API->>CTL: PUT /topping/:code
        CTL->>BL: update(code, input)
        BL->>DB: UPDATE topping
    else Xóa
        UI->>API: delete(code)
        API->>CTL: DELETE /topping/:code
        CTL->>BL: delete(code)
        BL->>DB: Xóa mềm topping
    end
    DB-->>UI: Kết quả thao tác
    Note over UI,DB: Liên kết topping nào được phép dùng với từng sản phẩm là ProductAllowedTopping qua /product/resources/allowed-toppings.
```

### 10.3 Cấu hình giá bán riêng theo chi nhánh

```mermaid
sequenceDiagram
    actor Admin as Quản trị viên
    participant UI as Menu.tsx
    participant API as admin/lib/api/storePrice.ts / resource.ts
    participant CTL as BranchesController
    participant BL as BranchProductPrice
    participant DB as PostgreSQL
    Admin->>UI: Chọn chi nhánh, sản phẩm và giá riêng
    UI->>API: Lưu cấu hình giá
    API->>CTL: POST/PATCH/DELETE /branch/resources/product-prices[/:id]
    CTL->>BL: create/update/delete
    BL->>DB: Ghi hoặc xóa branch_product_price
    DB-->>BL: Kết quả
    BL-->>UI: Giá đã lưu
    Note over BL,DB: Khi tạo đơn, InvoiceOrderWorkflow dùng custom_price nếu có; nếu không dùng product.price.
```

### 10.4 Thiết lập công thức định lượng

```mermaid
sequenceDiagram
    actor Admin as Quản trị viên
    actor Staff as Nhân viên POS
    participant UI as Recipes.tsx / RecipeView.tsx
    participant API as Admin/POS product API và resource.ts
    participant CTL as ProductsController
    participant BL as Recipe / RecipeDetail
    participant DB as PostgreSQL
    alt Quản trị viên thiết lập hoặc chỉnh sửa
        Admin->>UI: Chọn sản phẩm/BTP và nhập định lượng, thành phần
        UI->>API: create/update recipe và recipe-details
        API->>CTL: POST/PATCH /product/resources/recipes[/:id] và /product/resources/recipe-details[/:id]
        CTL->>BL: create/updateRecipe, create/updateRecipeDetail
        BL->>DB: Ghi recipe và recipe_detail
        DB-->>UI: Công thức đã lưu
    else Xóa công thức
        Admin->>UI: Xác nhận xóa
        UI->>API: deleteRecipe(id)
        API->>CTL: DELETE /product/resources/recipes/:id
        CTL->>BL: deleteRecipe(id)
        BL->>DB: Xóa mềm công thức
        DB-->>UI: Kết quả
    else Nhân viên tra cứu
        Staff->>UI: Chọn sản phẩm xem công thức
        UI->>API: Tải products, sizes, recipes và recipe details
        API->>CTL: GET các resource tương ứng
        CTL->>BL: Đọc recipe/recipe detail
        BL->>DB: SELECT định lượng đang dùng
        DB-->>UI: Công thức
        UI-->>Staff: Hiển thị sổ tay pha chế
    end
```

### 10.5 Quản lý chương trình khuyến mãi

```mermaid
sequenceDiagram
    actor Admin as Quản trị viên
    actor Staff as Nhân viên POS
    participant UI as Promotions.tsx / POSView.tsx
    participant API as admin/POS lib/api/promotion.ts
    participant CTL as PromotionsController
    participant BL as Promotion
    participant DB as PostgreSQL
    alt Admin quản lý chương trình
        Admin->>UI: Tạo, sửa hoặc ngừng/xóa chương trình
        UI->>API: create/update/delete
        API->>CTL: POST /promotion, PUT /promotion/:code, DELETE /promotion/:code
        CTL->>BL: create/update/delete
        BL->>DB: Ghi chương trình, thời hạn, phạm vi và điều kiện
        DB-->>UI: Kết quả cập nhật
    else POS kiểm tra voucher
        Staff->>UI: Chọn voucher hoặc nhập mã
        UI->>API: eligible / validate
        API->>CTL: POST /promotion/pos-vouchers/eligible hoặc /validate
        CTL->>BL: Tìm/kiểm tra điều kiện
        BL->>DB: Đọc chương trình và điều kiện theo đơn/khách/chi nhánh
        DB-->>UI: Voucher hợp lệ và mức giảm
        Staff->>UI: Áp dụng hoặc bỏ voucher
        UI->>UI: Cập nhật tổng tiền; backend kiểm tra lại tại POST /order
    end
```

### 10.6 Quản lý hạng thành viên và khách hàng

```mermaid
sequenceDiagram
    actor Admin as Quản trị viên
    actor Staff as Nhân viên POS
    participant UI as Customers.tsx / POSView.tsx
    participant API as admin customer/membershipTier và POS customer API
    participant CTL as CustomersController / MembershipTiersController
    participant BL as Customer / MembershipTier
    participant DB as PostgreSQL
    alt Admin quản lý khách hàng
        Admin->>UI: Tìm, xem, thêm, sửa hoặc xóa hồ sơ
        UI->>API: findAll/create/update/delete
        API->>CTL: GET/POST/PUT/DELETE /customer[/:phone]
        CTL->>BL: Thao tác Customer
        BL->>DB: Đọc/ghi hồ sơ khách
        DB-->>UI: Kết quả
    else Admin quản lý hạng
        Admin->>UI: Tìm, xem, thêm, sửa hoặc xóa hạng
        UI->>API: findAll/create/update/delete
        API->>CTL: GET/POST/PUT/DELETE /membership-tiers[/:code]
        CTL->>BL: Thao tác MembershipTier
        BL->>DB: Đọc/ghi hạng và tỷ lệ chiết khấu
        DB-->>UI: Kết quả
    else Nhân viên tra cứu khách ở POS
        Staff->>UI: Nhập số điện thoại
        UI->>API: customer.findByPhone(phone)
        API->>CTL: POST /customer/pos-lookup
        CTL->>BL: Tra cứu khách và hạng
        BL->>DB: Đọc customer và membership_tier
        DB-->>UI: Hồ sơ/hạng hoặc không tìm thấy
        UI-->>Staff: Chọn khách gắn vào đơn nếu cần
    end
```
