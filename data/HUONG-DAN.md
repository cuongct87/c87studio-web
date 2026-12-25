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
| `anh.truoc` | Không bắt buộc. Có dòng này thì ô tự thành thanh kéo trước/sau. Để trống `""` nếu chưa có ảnh. |
| `nhan_truoc`, `nhan_sau` | Không bắt buộc. Tên hai bên thanh kéo, ví dụ Hiện đại / Cổ điển. Không ghi thì là Trước / Sau. |
| `kieu` | Không bắt buộc. `quang-cao`, `nen-sang`, `banner`, `xep-lop` hoặc `bo-suu-tap`, xem mục dưới. |
| `alt` | Câu tả ảnh cho người dùng trình đọc màn hình và cho Google. |
| `nhan` | Không bắt buộc. Dòng chữ nhỏ phía trên tên. |
| `tong` | Không bắt buộc. Các nút tông ảnh, xem mục `lam-dep-ai`. Có `tong` thì ảnh sau lấy từ từng tông, không cần `anh.sau`. |

Thứ tự trên trang theo thứ tự trong file. Ô tự xếp chỗ, kể cả khi số ô lẻ.

## Các kiểu ô

- Không ghi `kieu`: một ảnh, chữ nằm trên nền chuyển tối.
- `quang-cao`: ảnh để trong, chữ trên dải tối mỏng ở đáy. Dùng ảnh tỷ lệ 4 × 3, rộng ít nhất 680px.
- `nen-sang`: ảnh nền sáng hiện trọn tấm, chữ phía trên. Ghi thêm `nen` là mã màu nền của ảnh. Ảnh tỷ lệ 4 × 3.
- `banner`: dải quảng cáo rộng cả hàng. `tieu_de` gồm hai dòng ngắn, `lua_chon` gồm ba ảnh dọc cùng khổ, rộng ít nhất 470px. Xuống dòng trong tiêu đề đầu trang bằng `\n`. Tấm đầu hiện trong điện thoại. Không bắt buộc: `dao_chieu` là `true` thì điện thoại nằm bên trái, `bieu_tuong` là ba tên biểu tượng trên lucide.dev.
- `xep-lop`: bốn tấm trong `bo_anh` xếp chồng so le, theo thứ tự thiệp, poster, thiệp, poster. Thiệp tỷ lệ A5 đứng, poster 4 × 5.
- `bo-suu-tap`: thẻ tối, bấm thẻ hoặc nút mở cả `bo_anh` để vuốt xem, nên có 4–6 tấm. `xoe` là đường dẫn ba khung xòe trên thẻ theo thứ tự trái, giữa, phải. Khung giữa nổi nhất. Mọi tấm tỷ lệ 4 × 5.

Mỗi tấm trong `bo_anh` có `ten` (`vi`, `en`) và `anh`.

## Xóa vật thể: đổi cặp ảnh

Hai ảnh phải cùng một tấm, cùng kích thước, cắt bằng đúng một khung (khổ dọc 9 × 16, đang dùng 1080 × 1920), nếu không kéo thanh sẽ lệch hình. Chép đè `assets/artio/xoa-vat-the/truoc.webp` và `sau.webp`.

`vi_tri` là chỗ thanh kéo đứng lúc mở trang, từ 5 đến 95. Không ghi thì đứng giữa. Đặt gần chỗ có người bị xóa để thấy ngay khác biệt.

## Digicam: đổi cặp ảnh

Ảnh hiện đại là `assets/artio/digicam/truoc.webp`, ảnh cổ điển là `sau.webp`. Hai ảnh cùng khung, tỷ lệ 4 × 3, đang dùng 1800 × 1350.

Không dùng cùng một ảnh cho hai bên. Nếu lỡ ghi trùng, trang tự hiện "Ảnh đang cập nhật".

## Đổi ảnh

Chép đè ảnh mới lên ảnh cũ, giữ nguyên tên file.

- Dùng `.webp`, cạnh dài khoảng 1200–1400px, nên dưới 150 KB.
- Ảnh trước, ảnh sau và ảnh các tông phải cùng kích thước, cùng khung hình.
- Chỉ dùng ảnh kết quả. Không đưa ảnh chụp giao diện app (nút, thanh trượt, menu) lên web.

## Ảnh riêng cho bản tiếng Anh

Chỗ nào ghi đường dẫn ảnh cũng có thể ghi hai ảnh, trang tự đổi khi khách bấm VI hoặc EN:

```json
"anh": { "vi": "assets/artio/ten-cong-cu/anh.webp", "en": "assets/artio/ten-cong-cu/en/anh.webp" }
```

- Ghi một đường dẫn như bình thường thì hai ngôn ngữ dùng chung ảnh đó.
- `nen` trong `ket_qua` và `nen-sang` cũng ghi được kiểu này, để màu nền khớp từng ảnh.
- `bo_anh` ghi được `{ "vi": [...], "en": [...] }` khi hai bản có số tấm khác nhau.
- Hai ảnh VI và EN nên cùng khổ. Nhớ sửa phần `en` trong `alt` hoặc `ten` cho đúng ảnh tiếng Anh.

## Chưa có ảnh

Cứ thêm mục trước. Trang hiện ô màu nhạt "Ảnh đang cập nhật" cho tới khi có ảnh đúng đường dẫn. Tên file phân biệt chữ hoa và chữ thường.

## Các phần khác trong file

- `dau_trang`: khung lớn đầu trang.
- `chu_chung`: chữ dùng chung như Trước, Sau, Ảnh đang cập nhật.
- `nhom`: tên và mô tả ba nhóm.
- `ket_qua`: ba ảnh kết quả trong khung điện thoại. Ảnh tỷ lệ 6 × 13 sẽ kín màn hình. Khung ảnh, thiệp và poster ghi thêm `nen` (mã màu nền của tấm đó) để hiện trọn tấm.

## Xem thử trên máy

Bấm đúp `index.html` sẽ không hiện phần Artio, vì trình duyệt chặn đọc file dữ liệu. Mở thư mục web bằng PowerShell rồi chạy:

```powershell
python -m http.server 8000
```

Sau đó mở http://localhost:8000 và chọn Artio. Nếu trang báo "Chưa tải được nội dung", thường là file JSON thiếu hoặc thừa dấu phẩy, hoặc thiếu dấu ngoặc kép.
