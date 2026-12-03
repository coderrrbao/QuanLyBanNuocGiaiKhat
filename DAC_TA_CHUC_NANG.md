# Đặc tả chức năng hệ thống quản lý chuỗi cửa hàng đồ uống

## Tác nhân

- **Quản trị viên:** Quản lý toàn chuỗi, kho tổng và các nghiệp vụ chi nhánh theo quyền được cấp.
- **Quản lý cửa hàng:** Thực hiện nghiệp vụ trong chi nhánh được phân công.
- **Nhân viên:** Thao tác nghiệp vụ bán hàng tại màn hình bán hàng của chi nhánh.

Các chức năng dưới đây được đối chiếu với màn hình và xử lý hiện có trong mã nguồn. Mỗi chức năng trình bày theo mẫu: tiêu đề, tóm tắt, tác nhân, điều kiện trước, điều kiện sau và dòng sự kiện chính.

**Xóa mềm** là đánh dấu bản ghi đã xóa/vô hiệu hóa và ẩn khỏi danh sách sử dụng, không xóa dữ liệu chính khỏi cơ sở dữ liệu. Các mục bên dưới ghi rõ xóa mềm với dữ liệu chính có cơ chế này; xóa lịch và gỡ một số liên kết cấu hình hiện là xóa trực tiếp.

## 1. Đăng nhập và tài khoản

### 1.1 Đăng nhập và đăng xuất cổng quản trị

| Mục | Nội dung |
|---|---|
| **Tiêu đề** | Đăng nhập và đăng xuất cổng quản trị |
| **Tóm tắt** | Xác thực tài khoản và mở đúng phạm vi chức năng theo vai trò. |
| **Tác nhân** | Quản trị viên, Quản lý cửa hàng |
| **Điều kiện trước** | Tài khoản hợp lệ đã được tạo. |
| **Điều kiện sau** | Người dùng đăng nhập vào hệ thống hoặc kết thúc phiên khi đăng xuất. |
| **Dòng sự kiện chính** | 1. Người dùng nhập thông tin đăng nhập. <br>2. Hệ thống xác thực tài khoản và vai trò. <br>3. Quản trị viên có thể chọn phạm vi toàn chuỗi hoặc chi nhánh; Quản lý cửa hàng chỉ truy cập chi nhánh được phân công. <br>4. Người dùng chọn **Đăng xuất** để kết thúc phiên. |

### 1.2 Đăng nhập và khóa màn hình bán hàng

| Mục | Nội dung |
|---|---|
| **Tiêu đề** | Đăng nhập bằng mã PIN |
| **Tóm tắt** | Nhân viên đăng nhập màn hình bán hàng bằng mã PIN cá nhân. |
| **Tác nhân** | Nhân viên |
| **Điều kiện trước** | Nhân viên có mã PIN hợp lệ và thuộc một chi nhánh. |
| **Điều kiện sau** | Nhân viên vào màn hình bán hàng nếu đã có ca; nếu chưa có ca, hệ thống yêu cầu mở ca. |
| **Dòng sự kiện chính** | 1. Nhân viên nhập mã PIN. <br>2. Hệ thống xác thực và tải thông tin nhân viên, chi nhánh. <br>3. Nhân viên tiếp tục vào ca đang mở hoặc chuyển sang chức năng mở ca. <br>4. Khi cần rời máy, nhân viên chọn **Khóa màn hình bán hàng** để kết thúc phiên hiện tại. |

### 1.3 Quản lý tài khoản và vai trò

| Mục | Nội dung |
|---|---|
| **Tiêu đề** | Quản lý tài khoản |
| **Tóm tắt** | Quản trị viên cấp và chỉnh sửa tài khoản quản trị/tài khoản Quản lý cửa hàng, gán hồ sơ nhân viên, chi nhánh, vai trò và mã PIN đăng nhập. |
| **Tác nhân** | Quản trị viên |
| **Điều kiện trước** | Quản trị viên đã đăng nhập. Khi cấp tài khoản Quản lý cửa hàng, hồ sơ quản lý phải được gán vào một chi nhánh đang hoạt động. |
| **Điều kiện sau** | Tài khoản được tạo/cập nhật và gắn đúng hồ sơ, vai trò, chi nhánh; tài khoản bị vô hiệu hóa được xóa mềm. |
| **Dòng sự kiện chính** | 1. Quản trị viên mở danh sách tài khoản. <br>2. Chọn thêm tài khoản hoặc tài khoản cần chỉnh sửa. <br>3. Chọn vai trò và nhập tên đăng nhập, mã PIN, tên hiển thị. <br>4. Với vai trò Quản lý cửa hàng, chọn hồ sơ quản lý đã được gán chi nhánh; hệ thống giới hạn tài khoản vào chi nhánh đó. <br>5. Lưu tài khoản hoặc vô hiệu hóa tài khoản bằng cách xóa mềm. |
| **Ghi chú** | Quản lý cửa hàng không tự cấp/chỉnh sửa tài khoản trong chức năng này; thao tác do Quản trị viên thực hiện. |

## 2. Quản lý kho và nhà cung cấp

### 2.1 Quản lý nguyên liệu, nhà cung cấp và mặt hàng cung cấp

| Mục | Nội dung |
|---|---|
| **Tiêu đề** | Quản lý nguyên liệu và nhà cung cấp |
| **Tóm tắt** | Quản lý danh mục nguyên liệu, hồ sơ nhà cung cấp và mặt hàng/giá nhập của nhà cung cấp; dữ liệu chính được xóa mềm. |
| **Tác nhân** | Quản trị viên |
| **Điều kiện trước** | Quản trị viên đã đăng nhập. |
| **Điều kiện sau** | Thông tin nguyên liệu, nhà cung cấp và mặt hàng cung cấp được lưu hoặc cập nhật. |
| **Dòng sự kiện chính** | 1. Quản trị viên mở danh sách nguyên liệu hoặc nhà cung cấp. <br>2. Tìm và xem thông tin cần thiết. <br>3. Thêm mới, chỉnh sửa hoặc xóa mềm hồ sơ, mặt hàng cung cấp và nguyên liệu. <br>4. Hệ thống đánh dấu dữ liệu đã xóa và ẩn khỏi danh sách sử dụng. |

### 2.2 Lập và quản lý phiếu nhập kho

| Mục | Nội dung |
|---|---|
| **Tiêu đề** | Nhập hàng vào kho từ nhà cung cấp |
| **Tóm tắt** | Lập phiếu nhập hàng theo lô; xem, chỉnh sửa hoặc hủy phiếu theo trạng thái. |
| **Tác nhân** | Quản trị viên |
| **Điều kiện trước** | Nhà cung cấp và mặt hàng nhập đã có trong hệ thống. |
| **Điều kiện sau** | Phiếu nhập được lưu và số lượng kho được cập nhật theo trạng thái phiếu. |
| **Dòng sự kiện chính** | 1. Quản trị viên chọn nhà cung cấp và mặt hàng. <br>2. Nhập số lượng, giá và thông tin lô hàng. <br>3. Tạo phiếu nhập. <br>4. Tra cứu lịch sử để xem, chỉnh sửa hoặc hủy phiếu phù hợp điều kiện. |

### 2.3 Theo dõi tồn kho và lô hàng

| Mục | Nội dung |
|---|---|
| **Tiêu đề** | Theo dõi tồn kho |
| **Tóm tắt** | Tra cứu số lượng, giá trị tồn và hạn sử dụng theo kho, chi nhánh hoặc quầy. |
| **Tác nhân** | Quản trị viên, Quản lý cửa hàng; Nhân viên xem tồn quầy trên màn hình bán hàng |
| **Điều kiện trước** | Hệ thống đã có dữ liệu hàng hóa hoặc lô hàng. |
| **Điều kiện sau** | Tồn kho được hiển thị theo phạm vi truy cập; thao tác tra cứu không làm thay đổi tồn. |
| **Dòng sự kiện chính** | 1. Người dùng mở màn hình tồn kho phù hợp. <br>2. Chọn kho, chi nhánh hoặc loại hàng cần xem. <br>3. Hệ thống hiển thị số lượng và thông tin lô/hạn sử dụng theo quyền. |

### 2.4 Điều chuyển hàng giữa các kho và chi nhánh

| Mục | Nội dung |
|---|---|
| **Tiêu đề** | Điều chuyển hàng hóa |
| **Tóm tắt** | Tạo và xử lý phiếu điều chuyển; xuất gửi hàng và xác nhận nhận hàng tại chi nhánh. |
| **Tác nhân** | Quản trị viên (lập, sửa, hủy và gửi hàng); Quản lý cửa hàng (tra cứu, nhận hàng tại chi nhánh) |
| **Điều kiện trước** | Kho gửi, kho nhận và mặt hàng cần chuyển đã tồn tại. |
| **Điều kiện sau** | Trạng thái phiếu và tồn kho được cập nhật theo việc gửi và nhận hàng. |
| **Dòng sự kiện chính** | 1. Quản trị viên lập phiếu, chọn nơi gửi, nơi nhận và mặt hàng. <br>2. Quản trị viên chỉnh sửa hoặc hủy phiếu khi được phép. <br>3. Kho gửi xác nhận xuất hàng. <br>4. Quản lý cửa hàng tra cứu phiếu của chi nhánh và xác nhận nhận hàng. |

### 2.5 Cấp hàng từ kho cửa hàng ra quầy

| Mục | Nội dung |
|---|---|
| **Tiêu đề** | Cấp hàng ra quầy |
| **Tóm tắt** | Chuyển hàng còn hạn từ kho cửa hàng sang kho quầy cùng chi nhánh. |
| **Tác nhân** | Quản trị viên, Quản lý cửa hàng |
| **Điều kiện trước** | Kho cửa hàng có đủ số lượng hàng còn hạn. |
| **Điều kiện sau** | Tồn kho cửa hàng giảm và tồn kho quầy tăng tương ứng. |
| **Dòng sự kiện chính** | 1. Người dùng chọn mặt hàng và nhập số lượng cần cấp. <br>2. Hệ thống kiểm tra số lượng khả dụng. <br>3. Hệ thống lấy hàng theo lô còn hạn và cập nhật tồn hai kho. <br>4. Nếu không đủ hàng, hệ thống thông báo và không hoàn tất thao tác. |
| **Ghi chú** | Màn hình bán hàng hiện hỗ trợ tra cứu tồn quầy; thao tác cấp hàng được thực hiện trên cổng quản trị. |

### 2.6 Kiểm kê kho tổng và kho chi nhánh

| Mục | Nội dung |
|---|---|
| **Tiêu đề** | Kiểm kê kho |
| **Tóm tắt** | Tạo phiếu kiểm kê, nhập số lượng thực tế, lưu nháp, chốt hoặc hủy phiếu chưa chốt. |
| **Tác nhân** | Quản trị viên; Quản lý cửa hàng kiểm kê kho chi nhánh được phân công |
| **Điều kiện trước** | Kho có dữ liệu hàng hóa cần kiểm kê. |
| **Điều kiện sau** | Kết quả kiểm kê và chênh lệch được ghi nhận khi chốt phiếu. |
| **Dòng sự kiện chính** | 1. Người dùng tạo phiếu và chọn các mặt hàng/lô cần kiểm kê. <br>2. Nhập số lượng thực tế và lưu nháp. <br>3. Mở lại để chỉnh sửa nếu cần. <br>4. Chốt phiếu hoặc hủy phiếu chưa chốt. |

### 2.7 Kiểm kê kho quầy

| Mục | Nội dung |
|---|---|
| **Tiêu đề** | Kiểm kê tồn kho quầy |
| **Tóm tắt** | Lập phiếu kiểm kê các mặt hàng tại quầy, lưu nháp, chốt hoặc hủy phiếu. |
| **Tác nhân** | Quản trị viên, Quản lý cửa hàng |
| **Điều kiện trước** | Chi nhánh có dữ liệu tồn kho quầy. |
| **Điều kiện sau** | Kết quả kiểm kê quầy được lưu; tồn và chênh lệch được cập nhật khi chốt. |
| **Dòng sự kiện chính** | 1. Người dùng tạo phiếu và chọn mặt hàng cần kiểm kê. <br>2. Nhập số lượng thực tế và lưu phiếu. <br>3. Chỉnh sửa phiếu còn nháp nếu cần. <br>4. Chốt hoặc hủy phiếu chưa chốt. |

### 2.8 Ghi nhận và duyệt hàng hủy, hao hụt

| Mục | Nội dung |
|---|---|
| **Tiêu đề** | Ghi nhận hàng hủy và hao hụt |
| **Tóm tắt** | Lập phiếu hủy/hao hụt, tra cứu và duyệt phiếu theo quyền. |
| **Tác nhân** | Nhân viên, Quản trị viên (lập phiếu); Quản trị viên, Quản lý cửa hàng (duyệt hoặc hủy phiếu) |
| **Điều kiện trước** | Có hàng còn tồn; lập phiếu từ màn hình bán hàng cần có ca đang mở. |
| **Điều kiện sau** | Phiếu được lưu; tồn chỉ bị trừ sau khi được duyệt. |
| **Dòng sự kiện chính** | 1. Người lập chọn lô hàng, số lượng, lý do và ghi chú. <br>2. Hệ thống kiểm tra số lượng và tạo phiếu chờ duyệt. <br>3. Người có quyền xem danh sách phiếu trong phạm vi được cấp. <br>4. Quản trị viên hoặc Quản lý cửa hàng duyệt/hủy phiếu; hệ thống cập nhật tồn và trạng thái. |
| **Ghi chú** | Màn hình bán hàng hỗ trợ ghi nhận hao hụt tại quầy. Quyền xem danh sách phiếu của Quản lý cửa hàng chưa đồng nhất giữa giao diện và xử lý máy chủ. |

## 3. Quản lý nhân sự và lịch làm việc

### 3.1 Quản lý hồ sơ nhân viên

| Mục | Nội dung |
|---|---|
| **Tiêu đề** | Quản lý nhân viên |
| **Tóm tắt** | Thêm, xem, chỉnh sửa hồ sơ nhân viên, cập nhật mã PIN đăng nhập màn hình bán hàng và vô hiệu hóa hồ sơ bằng cách xóa mềm. |
| **Tác nhân** | Quản trị viên |
| **Điều kiện trước** | Quản trị viên đã đăng nhập; chi nhánh cần gán đã tồn tại. |
| **Điều kiện sau** | Hồ sơ được lưu hoặc đánh dấu đã xóa; nhân viên đã xóa mềm không còn xuất hiện trong danh sách sử dụng. |
| **Dòng sự kiện chính** | 1. Quản trị viên mở danh sách nhân viên. <br>2. Tìm hoặc chọn nhân viên để xem chi tiết. <br>3. Thêm hồ sơ mới hoặc chỉnh sửa thông tin, chi nhánh; khi cần có thể nhập mã PIN mới. <br>4. Lưu thay đổi hoặc chọn vô hiệu hóa để xóa mềm hồ sơ nhân viên. |
| **Ghi chú** | Đổi mã PIN được thực hiện khi chỉnh sửa hồ sơ nhân viên; chức năng hiện dành cho Quản trị viên, không phải Nhân viên tự đổi PIN. |

### 3.2 Quản lý lịch làm việc và xuất tệp

| Mục | Nội dung |
|---|---|
| **Tiêu đề** | Quản lý lịch làm việc |
| **Tóm tắt** | Xếp, sửa, xóa và xem lịch làm việc theo tuần; xuất lịch ra tệp Excel. |
| **Tác nhân** | Quản trị viên |
| **Điều kiện trước** | Nhân viên và chi nhánh đã được tạo. |
| **Điều kiện sau** | Lịch làm việc được lưu hoặc xóa khỏi dữ liệu; tệp lịch được tạo khi người dùng yêu cầu xuất. |
| **Dòng sự kiện chính** | 1. Quản trị viên chọn tuần và chi nhánh. <br>2. Tạo hoặc chỉnh sửa lịch, gồm nhân viên, ngày, ca và giờ làm. <br>3. Lưu hoặc xóa lịch khỏi dữ liệu. <br>4. Xuất lịch đang xem ra tệp Excel khi cần. |
| **Ghi chú** | Chức năng quản lý và xuất lịch hiện dành cho Quản trị viên; Nhân viên sử dụng lịch được phân công khi mở ca. |

## 4. Ca làm việc và chế biến

### 4.1 Mở ca bán hàng

| Mục | Nội dung |
|---|---|
| **Tiêu đề** | Mở ca làm việc |
| **Tóm tắt** | Mở ca gắn với lịch làm việc và tiền mặt đầu ca. |
| **Tác nhân** | Nhân viên |
| **Điều kiện trước** | Nhân viên đã đăng nhập; có lịch làm việc phù hợp và chưa có ca đang mở. |
| **Điều kiện sau** | Ca được tạo và nhân viên có thể bán hàng. |
| **Dòng sự kiện chính** | 1. Nhân viên chọn lịch làm việc. <br>2. Nhập tiền đầu ca. <br>3. Hệ thống kiểm tra và mở ca. <br>4. Màn hình bán hàng được hiển thị. |

### 4.2 Kết ca và đối soát tiền mặt

| Mục | Nội dung |
|---|---|
| **Tiêu đề** | Đóng ca và kiểm đếm tiền |
| **Tóm tắt** | Kết thúc ca, xem tổng kết và đối chiếu tiền mặt thực tế với số tiền dự kiến. |
| **Tác nhân** | Nhân viên; Quản trị viên và Quản lý cửa hàng xem, đóng ca hoặc xử lý chênh lệch trong phạm vi được cấp |
| **Điều kiện trước** | Ca đã được mở. |
| **Điều kiện sau** | Ca được đóng và lưu số tiền thực tế, chênh lệch cùng ghi chú bàn giao nếu có. |
| **Dòng sự kiện chính** | 1. Người dùng mở chức năng đóng ca. <br>2. Hệ thống hiển thị doanh thu, số đơn và tiền mặt dự kiến. <br>3. Nhân viên nhập tiền thực đếm và ghi chú nếu cần. <br>4. Hệ thống tính chênh lệch và đóng ca sau khi xác nhận. <br>5. Người quản lý có thể xem và xử lý ca lệch theo quyền. |

### 4.3 Chế biến và quản lý mẻ bán thành phẩm

| Mục | Nội dung |
|---|---|
| **Tiêu đề** | Quản lý mẻ bán thành phẩm |
| **Tóm tắt** | Tạo mẻ theo công thức; xem, sửa thông tin, cập nhật lượng còn lại hoặc ghi nhận hủy mẻ. |
| **Tác nhân** | Nhân viên |
| **Điều kiện trước** | Nhân viên đã đăng nhập; công thức và nguyên liệu cần thiết có sẵn tại chi nhánh. |
| **Điều kiện sau** | Thông tin mẻ và lượng còn lại được cập nhật. |
| **Dòng sự kiện chính** | 1. Nhân viên chọn món/công thức và nhập thông tin mẻ. <br>2. Tạo mẻ mới. <br>3. Tra cứu mẻ và hạn sử dụng. <br>4. Sửa thông tin, lượng còn lại hoặc ghi nhận hủy mẻ. |

## 5. Bán hàng và hóa đơn

### 5.1 Tạo đơn và thanh toán

| Mục | Nội dung |
|---|---|
| **Tiêu đề** | Bán hàng tại quầy |
| **Tóm tắt** | Tạo đơn, tùy chỉnh món, áp dụng ưu đãi và thanh toán bằng tiền mặt. |
| **Tác nhân** | Nhân viên |
| **Điều kiện trước** | Nhân viên đã đăng nhập và đang có ca mở; danh mục sản phẩm đã sẵn sàng. |
| **Điều kiện sau** | Hóa đơn được tạo và lưu các món, ưu đãi cùng thông tin thanh toán. |
| **Dòng sự kiện chính** | 1. Nhân viên chọn món và số lượng. <br>2. Chọn kích cỡ, lượng đá/đường và món thêm nếu có. <br>3. Tra cứu khách hàng hoặc áp dụng mã khuyến mãi nếu cần. <br>4. Nhập số tiền khách đưa và xác nhận thanh toán. <br>5. Hệ thống lưu hóa đơn, tính tiền thối và thông báo kết quả. |
| **Ghi chú** | Luồng thanh toán hiện có tại màn hình bán hàng sử dụng tiền mặt. |

### 5.2 Tra cứu, in lại và xuất danh sách hóa đơn

| Mục | Nội dung |
|---|---|
| **Tiêu đề** | Tra cứu hóa đơn |
| **Tóm tắt** | Xem chi tiết, in lại hóa đơn trong ca hoặc tra cứu danh sách và xuất tệp Excel theo quyền. |
| **Tác nhân** | Nhân viên (hóa đơn trong ca); Quản trị viên, Quản lý cửa hàng (hóa đơn trong phạm vi được cấp) |
| **Điều kiện trước** | Hóa đơn đã được tạo. |
| **Điều kiện sau** | Hóa đơn được hiển thị hoặc in lại; danh sách được xuất khi người dùng yêu cầu. |
| **Dòng sự kiện chính** | 1. Người dùng mở danh sách hóa đơn được phép xem. <br>2. Lọc và chọn hóa đơn cần tra cứu. <br>3. Xem chi tiết món, giảm giá và thanh toán. <br>4. In lại hóa đơn; Quản trị viên hoặc Quản lý cửa hàng có thể xuất danh sách ra tệp Excel. |

### 5.3 Hủy hóa đơn

| Mục | Nội dung |
|---|---|
| **Tiêu đề** | Hủy hóa đơn |
| **Tóm tắt** | Hủy hóa đơn và lưu lý do hủy. |
| **Tác nhân** | Quản trị viên |
| **Điều kiện trước** | Hóa đơn tồn tại và đang ở trạng thái cho phép hủy. |
| **Điều kiện sau** | Hóa đơn chuyển sang trạng thái đã hủy, kèm lý do. |
| **Dòng sự kiện chính** | 1. Quản trị viên tìm hóa đơn cần hủy. <br>2. Chọn lý do hủy. <br>3. Xác nhận thao tác. <br>4. Hệ thống cập nhật trạng thái và hiển thị kết quả. |

## 6. Quản lý chi nhánh và danh mục bán hàng

### 6.1 Quản lý chi nhánh và giá bán

| Mục | Nội dung |
|---|---|
| **Tiêu đề** | Quản lý chi nhánh |
| **Tóm tắt** | Thêm, xem, chỉnh sửa, xóa mềm chi nhánh và thiết lập giá bán riêng theo chi nhánh. |
| **Tác nhân** | Quản trị viên |
| **Điều kiện trước** | Quản trị viên đã đăng nhập; sản phẩm đã được khai báo nếu cần cấu hình giá. |
| **Điều kiện sau** | Chi nhánh được lưu hoặc xóa mềm; thông tin giá bán được lưu, cập nhật hoặc gỡ bỏ. |
| **Dòng sự kiện chính** | 1. Quản trị viên mở danh sách chi nhánh. <br>2. Thêm mới, tra cứu, sửa hoặc xóa mềm thông tin chi nhánh. <br>3. Chọn chi nhánh và sản phẩm để cấu hình giá riêng. <br>4. Lưu thay đổi; khi xóa một cấu hình giá, liên kết giá được gỡ khỏi hệ thống. |

### 6.2 Quản lý sản phẩm, kích cỡ và món thêm

| Mục | Nội dung |
|---|---|
| **Tiêu đề** | Quản lý danh mục sản phẩm |
| **Tóm tắt** | Quản lý sản phẩm, kích cỡ, món thêm và các món thêm được phép chọn cho từng sản phẩm; dữ liệu sản phẩm, kích cỡ và món thêm được xóa mềm. |
| **Tác nhân** | Quản trị viên |
| **Điều kiện trước** | Quản trị viên đã đăng nhập. |
| **Điều kiện sau** | Danh mục được cập nhật; bản ghi sản phẩm/kích cỡ/món thêm bị xóa được đánh dấu đã xóa và ẩn khỏi danh sách sử dụng. |
| **Dòng sự kiện chính** | 1. Quản trị viên mở danh mục sản phẩm. <br>2. Thêm, xem hoặc chỉnh sửa sản phẩm. <br>3. Khi xóa sản phẩm, hệ thống đánh dấu đã xóa, ẩn sản phẩm khỏi danh sách và đặt trạng thái sản phẩm thành ẩn. <br>4. Cấu hình kích cỡ, món thêm và các món thêm được phép dùng cho từng sản phẩm; gỡ liên kết món thêm sẽ xóa liên kết đó. |

### 6.3 Quản lý công thức pha chế

| Mục | Nội dung |
|---|---|
| **Tiêu đề** | Quản lý và tra cứu công thức |
| **Tóm tắt** | Quản trị viên thiết lập định lượng; nhân viên tra cứu công thức trên màn hình bán hàng. Công thức được xóa mềm khi xóa. |
| **Tác nhân** | Quản trị viên (thiết lập); Nhân viên (tra cứu) |
| **Điều kiện trước** | Sản phẩm và thành phần cần dùng đã có trong danh mục. |
| **Điều kiện sau** | Công thức được lưu, xóa mềm hoặc hiển thị để nhân viên tra cứu. |
| **Dòng sự kiện chính** | 1. Quản trị viên chọn sản phẩm và khai báo định lượng. <br>2. Lưu hoặc chỉnh sửa công thức; khi xóa, hệ thống đánh dấu công thức đã xóa và không còn dùng trong danh sách hiện hành. <br>3. Nhân viên tìm món trên màn hình tra cứu công thức. <br>4. Hệ thống hiển thị công thức tương ứng. |

### 6.4 Quản lý chương trình khuyến mãi

| Mục | Nội dung |
|---|---|
| **Tiêu đề** | Quản lý và áp dụng khuyến mãi |
| **Tóm tắt** | Quản trị viên tạo, cập nhật hoặc xóa mềm chương trình; nhân viên kiểm tra và áp dụng mã khuyến mãi cho đơn hàng. |
| **Tác nhân** | Quản trị viên (quản lý chương trình); Nhân viên (áp dụng tại quầy) |
| **Điều kiện trước** | Chương trình đã được tạo; đơn hàng đáp ứng điều kiện áp dụng. |
| **Điều kiện sau** | Chương trình được lưu hoặc xóa mềm; đơn hàng được tính giảm giá hợp lệ nếu đáp ứng điều kiện. |
| **Dòng sự kiện chính** | 1. Quản trị viên thêm hoặc sửa chương trình; khi xóa, hệ thống đánh dấu chương trình đã xóa và ẩn khỏi danh sách hiện hành. <br>2. Nhân viên nhập/chọn mã khuyến mãi khi tạo đơn. <br>3. Hệ thống kiểm tra điều kiện và hiển thị mức giảm. <br>4. Nhân viên áp dụng hoặc bỏ ưu đãi trước khi thanh toán. |

### 6.5 Quản lý khách hàng và hạng thành viên

| Mục | Nội dung |
|---|---|
| **Tiêu đề** | Quản lý khách hàng và hạng thành viên |
| **Tóm tắt** | Quản trị viên quản lý hồ sơ khách hàng, hạng thành viên bằng thao tác xóa mềm; nhân viên tra cứu khách khi bán hàng. |
| **Tác nhân** | Quản trị viên (quản lý); Nhân viên (tra cứu khách tại quầy) |
| **Điều kiện trước** | Người dùng đã đăng nhập đúng màn hình và có quyền tương ứng. |
| **Điều kiện sau** | Hồ sơ/hạng thành viên được cập nhật hoặc xóa mềm; khách hàng có thể được gắn vào đơn hàng. |
| **Dòng sự kiện chính** | 1. Quản trị viên thêm, xem hoặc sửa khách hàng/hạng thành viên. <br>2. Khi xóa khách hàng hoặc hạng thành viên, hệ thống đánh dấu đã xóa và ẩn khỏi danh sách hiện hành. <br>3. Nhân viên tra cứu khách theo số điện thoại và chọn hồ sơ để liên kết với đơn hàng nếu cần. |

## 7. Chi phí, báo cáo và giám sát

### 7.1 Quản lý chi phí vận hành

| Mục | Nội dung |
|---|---|
| **Tiêu đề** | Lập và duyệt chi phí vận hành |
| **Tóm tắt** | Quản lý cửa hàng lập yêu cầu chi phí; Quản trị viên duyệt hoặc từ chối. |
| **Tác nhân** | Quản lý cửa hàng (lập/cập nhật); Quản trị viên (duyệt/từ chối) |
| **Điều kiện trước** | Người dùng đã đăng nhập; Quản lý cửa hàng được gán chi nhánh. |
| **Điều kiện sau** | Yêu cầu, trạng thái duyệt hoặc trạng thái xóa mềm được lưu; khoản đã duyệt được dùng trong báo cáo. |
| **Dòng sự kiện chính** | 1. Quản lý cửa hàng nhập thông tin và tạo yêu cầu chi phí. <br>2. Xem, cập nhật hoặc xóa mềm yêu cầu theo trạng thái. <br>3. Quản trị viên xem yêu cầu và duyệt, từ chối hoặc khôi phục yêu cầu đã xóa mềm. <br>4. Hệ thống lưu trạng thái mới. |

### 7.2 Xem báo cáo doanh thu và hoạt động kinh doanh

| Mục | Nội dung |
|---|---|
| **Tiêu đề** | Báo cáo doanh thu |
| **Tóm tắt** | Xem doanh thu, giảm giá, phương thức thanh toán, chi phí và các sản phẩm bán chạy trong kỳ. |
| **Tác nhân** | Quản trị viên |
| **Điều kiện trước** | Đã có dữ liệu hóa đơn, nhập hàng, chi phí và ca làm. |
| **Điều kiện sau** | Báo cáo được tổng hợp theo thời gian và phạm vi chọn. |
| **Dòng sự kiện chính** | 1. Quản trị viên mở báo cáo hoặc tổng quan chuỗi. <br>2. Chọn khoảng thời gian và phạm vi cần xem. <br>3. Hệ thống tổng hợp dữ liệu bán hàng, chi phí và sản phẩm bán chạy. <br>4. Quản trị viên xem các chỉ số trên màn hình. |

### 7.3 Tra cứu chi phí nhân sự

| Mục | Nội dung |
|---|---|
| **Tiêu đề** | Tra cứu tổng hợp ca làm và chi phí nhân sự |
| **Tóm tắt** | Xem ca làm, thời lượng làm việc và chi phí nhân sự ước tính theo mức lương đã khai báo. |
| **Tác nhân** | Quản trị viên |
| **Điều kiện trước** | Có dữ liệu nhân viên, ca làm và mức lương nếu cần tính chi phí. |
| **Điều kiện sau** | Thông tin tổng hợp được hiển thị; không tự động thực hiện trả lương. |
| **Dòng sự kiện chính** | 1. Quản trị viên mở chức năng nhân sự/tiền lương. <br>2. Hệ thống tổng hợp ca và thời lượng làm việc. <br>3. Tính chi phí ước tính khi có mức lương. <br>4. Quản trị viên xem kết quả và các thông tin cần lưu ý. |

### 7.4 Giám sát vận hành và nhật ký hệ thống

| Mục | Nội dung |
|---|---|
| **Tiêu đề** | Giám sát vận hành |
| **Tóm tắt** | Theo dõi ca làm, chênh lệch tiền, tồn kho, hao hụt, cảnh báo và nhật ký thao tác. |
| **Tác nhân** | Quản trị viên |
| **Điều kiện trước** | Hệ thống đã ghi nhận dữ liệu vận hành và nhật ký. |
| **Điều kiện sau** | Thông tin giám sát được hiển thị theo phạm vi quyền. |
| **Dòng sự kiện chính** | 1. Người dùng mở màn hình giám sát hoặc nhật ký. <br>2. Chọn ngày, loại cảnh báo hoặc thông tin cần tra cứu. <br>3. Hệ thống hiển thị ca, tồn kho, hao hụt và nhật ký phù hợp phạm vi. <br>4. Người có quyền mở chức năng liên quan để xử lý cảnh báo. |
