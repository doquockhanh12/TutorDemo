# Danh sách lỗi phát hiện qua kiểm thử (Bug Report)

## BUG-01: Hàm `normalizePhone` tự sinh ký tự `"0"` khi đầu vào rỗng hoặc không chứa chữ số

- **Mức độ nghiêm trọng:** Trung bình
- **Vị trí mã nguồn:** `apps/web/src/features/auth/authUtils.js` (hàm `normalizePhone`)
- **Test case / Test code phát hiện:** `TC-03` trong `tests/unit/authUtils.unit.test.js`

### Bước tái hiện
1. Gọi `normalizePhone('')` hoặc `normalizePhone('abc---')` từ `apps/web/src/features/auth/authUtils.js`.
2. Hoặc chạy lệnh `npm run test:unit` (hay `npm test`) tại thư mục gốc dự án.

### Kết quả mong đợi
- Trả về chuỗi rỗng `""` vì chuỗi đầu vào không có bất kỳ chữ số điện thoại nào.

### Kết quả thực tế
- Hàm trả về `"0"` (`AssertionError: '0' !== ''`).
- **Nguyên nhân:** Dòng `if (!digits.startsWith('0')) digits = \`0\${digits}\`;` không kiểm tra `if (!digits) return '';` trước khi ghép tiền tố `'0'`. Điều này khiến 2 tài khoản cùng để trống số điện thoại hoặc nhập chuỗi không có số khi so khớp qua `normalizePhone(a.phone) === normalizePhone(b.phone)` đều cho ra `"0" === "0"`, gây trùng giả ở luồng kiểm tra số điện thoại.

### Ghi chú xử lý
- Nhóm **giữ nguyên test đỏ (`TC-03` Fail)** theo đúng quy định bài thực hành, không sửa test cho xanh để che lỗi code.

---

## Ghi nhận các khu vực khác đã kiểm thử
- **An toàn chuyển hướng (`safeRedirect`) & phân quyền đăng nhập (`TC-01`, `TC-02`, `TC-13`, `TC-14`):** Đã chặn đúng URL ngoài miền (`https://evil.com`, `//evil.com`), `javascript:`, vòng lặp `/login`, và hiển thị lỗi khi sai mật khẩu — **Pass**.
- **Ràng buộc biên lịch dạy & chống trùng lịch (`TC-04`, `TC-05`, `TC-08`, `TC-09`, `TC-10`):** Đã kiểm tra biên 06:00–22:00–24:00, buổi học quá khứ lệch 1 phút, trùng lịch dạy, phân quyền hủy/hoàn tất — **Pass**.
- **Lọc lớp theo biên học phí & đồng bộ kiểm duyệt Admin (`TC-06`, `TC-07`, `TC-11`, `TC-12`, `TC-15`):** Đã kiểm tra biên `minFee === maxFee`, `minFee > maxFee`, `NaN`, khóa/mở khóa tài khoản, duyệt/từ chối gia sư và bộ lọc UI — **Pass**.
