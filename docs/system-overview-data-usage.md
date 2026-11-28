# Chức năng hệ thống và tác động dữ liệu

Tài liệu này mô tả các màn hình và luồng nghiệp vụ có trong source hiện tại, cùng các bảng PostgreSQL được đọc/ghi và ảnh hưởng chính của từng thao tác. Phạm vi gồm Admin, POS và API server trong `src/admin`, `src/pos`, `src/server`; schema và seed nằm trong [`db.sql`](../db.sql).

## 1. Kiến trúc và phạm vi quyền

- **Admin**: đăng nhập bằng tài khoản quản trị; quản trị toàn chuỗi hoặc chọn phạm vi chi nhánh. Quản lý cửa hàng có quyền giới hạn theo chi nhánh, gồm nhận hàng điều chuyển, cấp hàng từ kho cửa hàng ra quầy, kiểm kê và báo hủy/hao hụt.
- **POS**: nhân viên đăng nhập bằng PIN; thao tác bán hàng gắn với chi nhánh, nhân viên và ca đang mở.
- **Server**: REST API NestJS; nghiệp vụ ghi dữ liệu tồn kho/bán hàng quan trọng chạy trong transaction PostgreSQL.
- **Database**: `db.sql` định nghĩa 42 bảng. Dòng mô tả đầu file ghi “28 TABLES” đã cũ.

## 2. Chức năng theo màn hình và luồng nghiệp vụ

| Phân hệ / chức năng | Bảng chính | Đọc/ghi và tác động |
|---|---|---|
| Đăng nhập Admin, quản lý tài khoản và vai trò | `"user"`, `role`, `employee`, `branch` | Kiểm tra tài khoản, vai trò, trạng thái và phạm vi chi nhánh; tạo/cập nhật/vô hiệu hóa tài khoản. |
| Đăng nhập POS bằng PIN | `employee`, `role`, `branch`, `shift_schedule`, `pos_pin_login_attempt`, `work_shift` | Kiểm tra nhân viên/chi nhánh/lịch ca; tăng bộ đếm hoặc khóa đăng nhập sai PIN; đăng nhập thành công xóa bộ đếm. Phiên bán hàng cần ca đang mở. |
| Tổng quan chuỗi | `branch`, `employee`, `invoice`, `work_shift`, `inventory_import_ticket`, `inventory_batch`, `operating_expense` | Đọc doanh thu, chi phí, tồn kho, nhân sự và ca theo thời gian/chi nhánh; không sửa các số liệu nguồn. Phiếu tồn đầu kỳ (`is_opening_stock`) không được tính là mua hàng trong kỳ. |
| Giám sát vận hành và cảnh báo | `work_shift`, `branch`, `branch_inventory_threshold`, `inventory_batch`, `counter_inventory`, phiếu hủy/kiểm kê, `system_audit_log` | Cảnh báo được tổng hợp từ dữ liệu hiện có: tồn dưới ngưỡng, hàng sắp/hết hạn, tồn quầy hết/hết hạn, ca quá giờ, chênh lệch két chờ xử lý, phiếu hao hụt chờ duyệt và log rủi ro. Không có bảng `alert` riêng. Một số hành động dẫn tới màn hình xử lý; xác minh log hoặc duyệt phiếu sẽ cập nhật bảng nguồn. |
| Lịch làm việc | `shift_schedule`, `employee`, `branch` | Tạo/sửa/xóa lịch, phân công nhân viên, chi nhánh, ngày, tên và giờ ca; kiểm tra trùng khung giờ. |
| Mở/đóng ca, đối soát két | `work_shift`, `shift_schedule`, `shift_attendance_log`, `invoice`, `operating_expense`, `employee`, `branch` | Mở ca ghi số dư đầu ca và log; bán hàng/chi tiền mặt cập nhật tổng ca; đóng ca lưu tiền thực đếm, chênh lệch và trạng thái. Lịch được đánh dấu hoàn thành khi ca được chốt theo luồng hiện tại. |
| Chấm lương và xuất Excel | `shift_schedule`, `employee`, `branch` | Chỉ đọc. Tính giờ từ lịch đã hoàn thành trong tháng × lương/giờ cấu hình ở nhân viên; đây là phép tính báo cáo, không tạo phiếu lương hay thanh toán lương. |
| Bán hàng POS | `invoice`, `invoice_detail`, `invoice_detail_topping`, `product`, `product_size`, `branch_product_price`, `recipe`, `recipe_detail`, `counter_inventory`, `semi_product_batch`, `work_shift` | Kiểm tra sản phẩm, giá theo chi nhánh, size/công thức và tồn quầy/BTP; ghi hóa đơn, dòng hàng, topping và snapshot; trừ tồn theo công thức; cập nhật tổng ca. |
| Khách hàng, hạng thành viên, voucher | `customer`, `membership_tier`, `promotion`, cùng hóa đơn | Tra cứu khách theo số điện thoại; xác minh voucher theo khách/sản phẩm/chi nhánh/thời hạn; lưu thông tin khách và ưu đãi vào hóa đơn. Bán hàng cập nhật tổng chi tiêu khách theo nghiệp vụ. |
| Hóa đơn và hủy đơn | `invoice`, `invoice_detail`, `invoice_detail_topping`, `employee` | Xem/lọc/chi tiết/xuất danh sách; thao tác hủy ghi trạng thái, lý do và người hủy trên hóa đơn. Luồng cập nhật/hủy hóa đơn hiện không tự hoàn lại tồn kho đã trừ khi bán. |
| Sản phẩm, menu, size và topping | `category`, `product`, `product_size`, `topping`, `product_allowed_topping`, `branch_product_price` | Quản lý danh mục, trạng thái bán, giá gốc/giá riêng chi nhánh, size/phụ thu, topping và các topping được phép cho từng món. Cấu hình ảnh hưởng catalog và giá ở POS. |
| Công thức pha chế | `recipe`, `recipe_detail`, `product`, `semi_product`, `ingredient` | Tạo/sửa công thức đồ uống và bán thành phẩm; lưu định lượng, hao hụt, thành phần tùy chọn. Công thức được dùng để kiểm tra và trừ tồn khi bán/nấu. |
| Nấu bán thành phẩm | `semi_product_batch`, `semi_product_batch_consumption`, `semi_product`, `recipe`, `recipe_detail`, `counter_inventory`, `work_shift`, `employee` | Tạo mẻ, tính giá vốn/hạn dùng, trừ nguyên liệu quầy và ghi nguồn tiêu hao; chỉnh số lượng/ghi hao hụt hoặc hủy mẻ. Một số thao tác hoàn nguyên rồi trừ lại nguyên liệu để đồng bộ khi sửa/hủy mẻ. |
| Tồn kho tổng/chi nhánh và nhập NCC | `inventory_import_ticket`, `inventory_batch`, `supplier`, `ingredient`, `product`, `branch_inventory_threshold` | Tạo phiếu nhập và lô theo số lượng, giá vốn, ngày nhập/hạn; tồn kho được tổng hợp từ số lượng còn trong lô. Hủy phiếu chỉ được phép khi các lô chưa bị sử dụng/tham chiếu. |
| Điều chuyển kho | `inventory_transfer_ticket`, `inventory_transfer_detail`, `inventory_batch`, `branch`, `employee` | Luồng trạng thái thường là chờ → đang chuyển → hoàn tất hoặc hủy. Xuất chuyển giảm lượng lô nguồn; khi cửa hàng nhận, tạo lô `inventory_batch` mới tại kho cửa hàng và liên kết về dòng điều chuyển; hủy chuyến đang chuyển hoàn lại lượng nguồn. |
| Kho quầy POS | `counter_inventory`, `inventory_batch` | Xem số lượng theo lô/hạn. Cửa hàng xuất từ kho cửa hàng sang quầy sẽ tạo bản ghi `counter_inventory` liên kết với lô tại cửa hàng; bán/nấu/trừ hao hụt làm giảm lượng quầy. |
| Kiểm kê kho tổng/chi nhánh | `inventory_audit_ticket`, `inventory_audit_detail`, `inventory_batch`, `employee`, `work_shift` | Tạo phiếu và chụp tồn sổ/số thực tế. Xác nhận kiểm kê cập nhật số lượng còn của lô theo số thực tế; hủy phiếu không áp dụng số kiểm kê. |
| Kiểm kê kho quầy | `counter_inventory_audit_ticket`, `counter_inventory_audit_detail`, `counter_inventory` | Ghi tồn sổ và số thực tế theo từng lô quầy; xác nhận điều chỉnh lượng quầy. |
| Báo hủy/hao hụt | `inventory_disposal_ticket`, `inventory_disposal_detail`, `inventory_batch` hoặc `counter_inventory`, `employee`, `work_shift` | Nhân viên tạo phiếu kèm lý do, ảnh chứng cứ, số lượng và nguồn tồn. Phiếu chờ duyệt chưa phải lúc nào cũng trừ kho; duyệt hoàn tất ghi giá trị hao hụt và giảm tồn nguồn. |
| Chi phí vận hành | `operating_expense`, `employee`, `branch`, `work_shift` | Tạo/sửa, duyệt/từ chối, xóa mềm/khôi phục. Quản lý cửa hàng có thể tạo chi phí chờ duyệt; chi phí được duyệt mới vào báo cáo. Khoản trả tiền mặt từ két được tính khi đối soát ca. |
| Nhà cung cấp và giá nhập | `supplier`, `supplier_item`, `ingredient`, `product` | Quản lý nhà cung cấp, thông tin liên hệ và mặt hàng/giá cung ứng; làm cơ sở chọn NCC và tham khảo giá khi nhập. |
| Cửa hàng và cấu hình tồn | `branch`, `branch_inventory_threshold`, `branch_product_price` | Quản lý cửa hàng, trạng thái, giờ hoạt động, số dư mặc định, ngưỡng tồn và giá riêng theo chi nhánh. |
| Nhật ký hệ thống | `system_audit_log`, `employee`, `branch` | Xem/lọc theo thời gian, nhân viên, mức rủi ro; cập nhật trạng thái xác minh log. Trong source server hiện tại có truy vấn/cập nhật log nhưng chưa xác định được luồng ghi log tổng quát. |
| POS xem công thức, hóa đơn, doanh thu ca | Công thức và bảng bán hàng/ca tương ứng | Màn hình POS đọc dữ liệu theo ca/chi nhánh; không có bảng báo cáo riêng. |

## 3. Từ điển đầy đủ 42 bảng

### Tài khoản, tổ chức và danh mục

| Bảng | Vai trò và ảnh hưởng dữ liệu |
|---|---|
| `branch` | Chi nhánh/kho, mã, giờ mở cửa, trạng thái và cấu hình tiền đầu ca; khóa phạm vi dữ liệu nghiệp vụ. |
| `role` | Vai trò và nền tảng được phép dùng (Admin/POS); dùng khi xác thực và phân quyền. |
| `"user"` | Tài khoản đăng nhập Admin, mật khẩu băm, vai trò, trạng thái. |
| `employee` | Hồ sơ nhân viên, chi nhánh/vai trò, PIN, lương theo giờ; liên kết với ca, bán hàng, chi phí và log. |
| `pos_pin_login_attempt` | Bộ đếm đăng nhập PIN sai và thời gian khóa theo thiết bị/khóa client. |
| `category` | Danh mục sản phẩm để tổ chức menu và điều kiện khuyến mãi. |
| `product` | Sản phẩm, giá gốc, trạng thái kinh doanh, đơn vị và loại hàng; là nguồn cho POS/công thức/tồn. |
| `product_size` | Size, phụ thu và tỷ lệ định lượng cho từng sản phẩm. |
| `branch_product_price` | Giá riêng sản phẩm theo chi nhánh; ghi đè giá gốc khi bán tại chi nhánh đó. |
| `branch_inventory_threshold` | Ngưỡng tồn tối thiểu/tối đa theo chi nhánh và mặt hàng; dùng cảnh báo tồn thấp. |
| `ingredient` | Danh mục nguyên liệu, đơn vị, giá vốn tham khảo, dung sai hao hụt. |
| `supplier` | Nhà cung cấp và thông tin liên hệ/thanh toán. |
| `supplier_item` | Quan hệ nhà cung cấp–nguyên liệu/sản phẩm và giá cung ứng theo ngày hiệu lực. |
| `topping` | Topping, giá, định lượng chuẩn và nguồn là nguyên liệu hoặc bán thành phẩm. |
| `product_allowed_topping` | Danh sách topping được phép chọn cho mỗi sản phẩm. |
| `membership_tier` | Hạng thành viên, phần trăm giảm và ngưỡng chi tiêu. |
| `customer` | Khách, số điện thoại, hạng và tổng chi tiêu; được tra cứu khi bán. |
| `promotion` | Khuyến mãi tự động/voucher, thời hạn, mức giảm và phạm vi sản phẩm/danh mục/chi nhánh. |

### Lịch, ca và công thức

| Bảng | Vai trò và ảnh hưởng dữ liệu |
|---|---|
| `shift_schedule` | Lịch làm theo nhân viên, chi nhánh, ngày/giờ và trạng thái; lịch hoàn thành là nguồn giờ trong bảng lương báo cáo. |
| `work_shift` | Phiên ca thực tế: giờ mở/đóng, số dư đầu, tiền mặt/chuyển khoản, tiền thực đếm và chênh lệch. |
| `shift_attendance_log` | Nhật ký mở/đóng ca của nhân viên. |
| `semi_product` | Danh mục bán thành phẩm, sản lượng chuẩn, thời gian nấu và hạn dùng. |
| `recipe` | Công thức gắn với sản phẩm hoặc bán thành phẩm. |
| `recipe_detail` | Thành phần công thức, định lượng, hao hụt, tùy chọn nguyên liệu/BTP. |
| `semi_product_batch` | Mẻ BTP theo chi nhánh/ca, lượng làm ra/còn lại, giá vốn và hạn sử dụng. |
| `semi_product_batch_consumption` | Chi tiết nguyên liệu/BTP đã tiêu hao cho mẻ; có thông tin nguồn và hoàn nguyên khi đảo thao tác. |

### Kho và bán hàng

| Bảng | Vai trò và ảnh hưởng dữ liệu |
|---|---|
| `inventory_import_ticket` | Phiếu nhập, NCC, người lập, trạng thái, tổng tiền; `is_opening_stock` phân biệt tồn đầu kỳ khỏi mua hàng trong kỳ. |
| `inventory_batch` | Lô nguyên liệu/sản phẩm theo kho, lượng ban đầu/còn lại, giá vốn, ngày nhập và hạn; có nguồn từ phiếu nhập nhà cung cấp hoặc từ một dòng điều chuyển đã nhận. |
| `counter_inventory` | Lô và lượng tồn ở quầy, liên kết lô kho cửa hàng; bị trừ khi bán, nấu hoặc hao hụt. |
| `inventory_transfer_ticket` | Phiếu điều chuyển giữa kho trung tâm và cửa hàng cùng trạng thái gửi/nhận. |
| `inventory_transfer_detail` | Mặt hàng/lô nguồn, số lượng điều chuyển và quan hệ để truy xuất lô mới được tạo ở kho cửa hàng. |
| `invoice` | Đầu hóa đơn: chi nhánh, ca, nhân viên/khách, giá trị, giảm giá, thanh toán, trạng thái và thông tin hủy. |
| `invoice_detail` | Dòng sản phẩm bán, size, đá/đường, số lượng và snapshot tên/giá. |
| `invoice_detail_topping` | Topping và giá tại thời điểm bán cho từng dòng hóa đơn. |

### Kiểm kê, hao hụt, chi phí và kiểm toán

| Bảng | Vai trò và ảnh hưởng dữ liệu |
|---|---|
| `inventory_audit_ticket` | Phiếu kiểm kê kho tổng/chi nhánh và trạng thái xác nhận. |
| `inventory_audit_detail` | Tồn sổ, tồn thực tế và chênh lệch của từng lô kho. |
| `counter_inventory_audit_ticket` | Phiếu kiểm kê riêng cho tồn quầy. |
| `counter_inventory_audit_detail` | Tồn sổ/thực tế và chênh lệch từng lô quầy. |
| `inventory_disposal_ticket` | Phiếu hủy/hao hụt, lý do, bằng chứng, trạng thái duyệt và tổng giá trị. |
| `inventory_disposal_detail` | Lô kho/quầy, số lượng hủy và giá vốn dùng để tính hao hụt. |
| `operating_expense` | Chi phí vận hành, người tạo/duyệt, trạng thái, phương thức trả và liên kết ca. |
| `system_audit_log` | Nhật ký hành động/rủi ro, đối tượng, mô tả, metadata và trạng thái xác minh. |

## 4. Các quy tắc đọc dữ liệu cần lưu ý

1. **Tồn kho không nằm trong một con số duy nhất**: kho dùng `inventory_batch.remaining_quantity`, quầy dùng `counter_inventory.remaining_quantity`, BTP dùng `semi_product_batch.remaining_quantity`.
2. **Hóa đơn lưu snapshot** tên/mã/giá để lịch sử không đổi khi danh mục được sửa. Hủy hóa đơn không đồng nghĩa tự hoàn kho trong luồng hiện tại.
3. **Bảng lương là ước tính**: số giờ lấy từ lịch đã hoàn thành, nhân lương giờ; không có bảng phiếu lương/thanh toán.
4. **Cảnh báo được tính từ dữ liệu nguồn**; không có bảng notification/alert độc lập.
5. **Thanh toán không có bảng transaction riêng**: phương thức, tiền khách đưa, tiền thối và tổng hóa đơn được lưu trên `invoice`.
6. **Tồn đầu kỳ** được giữ nguyên trong kho nhưng không tính thành mua hàng của kỳ; các phiếu seed hiện có đã được đánh dấu `is_opening_stock`.
7. **Cảnh báo an toàn khi chạy SQL**: `db.sql` bắt đầu bằng `DROP SCHEMA public CASCADE`; chạy file này sẽ xóa và tạo lại toàn bộ schema/dữ liệu trong `public`. Không dùng file này như migration trên database đang có; sao lưu trước khi reset.
