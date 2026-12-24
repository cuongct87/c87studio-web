# Cập nhật trang Artio

Toàn bộ chữ và ảnh của trang Artio nằm trong `data/artio.json`. Sửa file này là trang đổi theo, không cần sửa HTML.

## Thêm một công cụ mới

1. Tạo thư mục `assets/artio/<id>/` và thả ảnh vào, ví dụ `assets/artio/lam-min-da/sau.webp`.
2. Mở `data/artio.json`, thêm một mục vào danh sách `cong_cu`:

```json
{
  "id": "lam-min-da",
  "nhom": "lam-dep",
  "ten": { "vi": "Làm mịn da", "en": "Skin Smoothing" },
  "mo_ta": { "vi": "Mịn da mà vẫn thấy lỗ chân lông.", "en": "Smooth skin that still looks real." },
  "anh": {
    "truoc": "assets/artio/lam-min-da/truoc.webp",
    "sau": "assets/artio/lam-min-da/sau.webp"
  },
  "alt": { "vi": "Chân dung sau khi làm mịn da", "en": "Portrait after skin smoothing" }
}
```

Giữa hai mục phải có dấu phẩy. Sau mục cuối cùng thì không.

| Ô | Ý nghĩa |
|---|---|
| `id` | Tên riêng, chữ thường không dấu, nối bằng gạch ngang. Đặt trùng tên thư mục ảnh. |
| `nhom` | Một trong ba: `lam-dep`, `chinh-anh`, `thiet-ke`. Viết khác đi thì công cụ không hiện. |
| `ten`, `mo_ta` | Tên và mô tả một dòng, có `vi` và `en`. |
| `anh.sau` | Ảnh kết quả. |
| `anh.truoc` | Không bắt buộc. Có ảnh này thì ô tự thành thanh kéo trước/sau. |
| `alt` | Câu tả ảnh cho người dùng trình đọc màn hình và cho Google. |
| `nhan` | Không bắt buộc. Dòng chữ nhỏ phía trên tên. |
| `tong` | Không bắt buộc. Các nút tông ảnh, xem mục `lam-dep-ai`. Có `tong` thì ảnh sau lấy từ từng tông, không cần `anh.sau`. |

Thứ tự trên trang theo thứ tự trong file. Ô tự xếp chỗ, kể cả khi số ô lẻ.

## Đổi ảnh

Chép đè ảnh mới lên ảnh cũ, giữ nguyên tên file.

- Dùng `.webp`, cạnh dài khoảng 1200–1400px, nên dưới 150 KB.
- Ảnh trước, ảnh sau và ảnh các tông phải cùng kích thước, cùng khung hình.
- Ảnh màn hình điện thoại theo tỷ lệ 360 × 780.

## Chưa có ảnh

Cứ thêm mục trước. Trang hiện ô màu nhạt "Ảnh đang cập nhật" cho tới khi có ảnh đúng đường dẫn. Tên file phân biệt chữ hoa và chữ thường.

## Các phần khác trong file

- `dau_trang`: khung lớn đầu trang.
- `chu_chung`: chữ dùng chung như Trước, Sau, Ảnh đang cập nhật.
- `nhom`: tên và mô tả ba nhóm.
- `man_hinh`: ba tab và màn hình trong điện thoại.

## Xem thử trên máy

Bấm đúp `index.html` sẽ không hiện phần Artio, vì trình duyệt chặn đọc file dữ liệu. Mở thư mục web bằng PowerShell rồi chạy:

```powershell
python -m http.server 8000
```

Sau đó mở http://localhost:8000 và chọn Artio. Nếu trang báo "Chưa tải được nội dung", thường là file JSON thiếu hoặc thừa dấu phẩy, hoặc thiếu dấu ngoặc kép.
