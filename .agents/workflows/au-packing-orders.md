---
description: Điền đơn Đang đóng hàng ÚC vào Google Sheet + cập nhật POS
---

# AU Packing Orders Workflow

## Thông tin cấu hình
- **Google Sheet**: https://docs.google.com/spreadsheets/d/1Slvn2vibhOdxO5Io47gCXIGr5yPWTaf94oIiOfNdn2o/edit?gid=0#gid=0
- **Sheet tab**: 工作表1
- **POS Shop**: Australia, shop_id=1328333296, api_key=b9f9f9b8f73b4bc1acd455b3db8abc79
- **POS API**: https://pos.pages.fm/api/v1

## Cột cần điền trong Sheet
| Cột | Trường | Ghi chú |
|-----|--------|---------|
| B   | Date | DD/MM/YYYY - ngày điền |
| C   | SKU | =IMAGE("url_ảnh_sp") |
| D   | OrderNo(*) | system_id từ POS (VD: 1469) |
| E   | ProductName(*) | "mã SP - Tên SP x số_lượng" (VD: 116 - Tgideas Shampoo x 3) |
| F   | Item Quantity(*) | Tổng số lượng SP |
| K   | Contact Name(*) | bill_full_name hoặc customer.name |
| L   | Country(*) | AU |
| M   | States(*) | shipping_address.province_name |
| N   | City(*) | Từ note hoặc address parsing |
| O   | BuyerSuburb(*) | shipping_address.district_name |
| P   | Address(*) | shipping_address.address |
| R   | PostCode(*) | shipping_address.commune_id |
| S   | Phone | bill_phone_number (bỏ +61, giữ 0...) |

## Quy trình thực hiện

### Bước 1: Lấy đơn packing từ POS
Fetch API: `GET /shops/1328333296/orders?api_key=...&status=8&page=1&page_size=100`
- Lấy tất cả đơn có status=8 (Đang đóng hàng)

### Bước 2: Kiểm tra trùng lặp
- Mở Google Sheet, đọc cột D (OrderNo) để lấy danh sách OrderNo đã điền
- So sánh system_id của đơn mới với danh sách đã có
- Chỉ điền đơn CHƯA có trong sheet

### Bước 3: Điền vào Google Sheet
- Tìm dòng trống tiếp theo (user sẽ chỉ định)
- Điền đúng format cho mỗi cột theo bảng trên
- Ảnh SKU dùng công thức =IMAGE("url") từ variation_info.images[0]

### Bước 4: Cập nhật POS → Chờ chuyển hàng
- PUT `/shops/1328333296/orders/{system_id}?api_key=...`
- Body: `{"status": 15}`
- Status 15 = Chờ chuyển hàng

### Bước 5 (Sau): Khi có Tracking Number
- User điền tracking number vào cột U (Tracking number) trong sheet
- Đọc tracking từ sheet
- PUT POS: `{"status": 2, "partner": {"extend_code": "TRACKING_CODE", "tracking_number": "TRACKING_CODE"}}`
- Status 2 = Đã gửi hàng

## Mapping dữ liệu từ POS API
```
system_id → OrderNo (cột D)
variation_info.name → ProductName base (VD: "116 - Tgideas Shampoo")
item.quantity → thêm "x qty" vào ProductName
variation_info.images[0] → SKU image URL
bill_full_name || customer.name → Contact Name
shipping_address.province_name → States
shipping_address.district_name → City/Suburb
shipping_address.address → Address
shipping_address.commune_id → PostCode
bill_phone_number → Phone (format: bỏ +61 prefix)
```
