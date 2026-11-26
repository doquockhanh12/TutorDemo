# Kế hoạch kiểm thử (Test Plan) — Dự án TutorNearMe

## 1. Phạm vi kiểm thử (3 chức năng trọng tâm)
1. **Xác thực & An toàn điều hướng (Auth & Redirect Security):** Cổng vào toàn hệ thống (đăng nhập, chuẩn hóa số điện thoại, chuyển hướng sau đăng nhập, khóa tài khoản); hỏng sẽ gây mất an toàn hoặc chặn toàn bộ người dùng.
2. **Quản lý Yêu cầu học & Lịch dạy (Requests & Schedule):** Nghiệp vụ lõi kết nối Người học – Gia sư (kiểm tra khung giờ, gửi yêu cầu, duyệt yêu cầu sinh buổi học và trừ lịch rảnh, chốt giá buổi học).
3. **Tìm kiếm lớp học / Gia sư & Kiểm duyệt đồng bộ (Search & Moderation):** Chức năng được dùng thường xuyên nhất để ghép lớp (lọc theo môn/khu vực/học phí/lịch rảnh) và đồng bộ trạng thái duyệt/từ chối gia sư từ Admin.

## 2. Bảng đánh giá rủi ro
*(Thang điểm 1–3; Điểm rủi ro = Tần suất × Thiệt hại)*

| Chức năng | Tần suất | Thiệt hại | Điểm rủi ro | Mức ưu tiên |
|---|:---:|:---:|:---:|---|
| 1. Xác thực & An toàn điều hướng | 3 | 3 | **9** | Rất cao |
| 2. Quản lý Yêu cầu học & Lịch dạy | 3 | 3 | **9** | Rất cao |
| 3. Tìm kiếm & Kiểm duyệt đồng bộ | 3 | 2 | **6** | Cao |

## 3. Chiến lược chọn mức kiểm thử (Theo tháp kiểm thử)
| Chức năng | Unit (`tests/unit/`) | Integration (`tests/integration/`) | E2E (`tests/e2e/`) | Lý do |
|---|---|---|---|---|
| **1. Xác thực & Điều hướng** | 3 case (`safeRedirect`, `defaultDestination`, `normalizePhone`) | 1 case (Admin khóa/mở khóa tài khoản đồng bộ store) | 2 case (Đăng nhập + redirect đúng/sai, chặn open-redirect) | Rủi ro 9 → phủ cả 3 mức: logic thuần test nhanh ở Unit, đồng bộ trạng thái ở Integration, luồng trình duyệt ở E2E. |
| **2. Yêu cầu & Lịch dạy** | 2 case (`isValidAvailability`, `overlaps` biên giờ 06:00–24:00) | 3 case (Tạo yêu cầu → lưu trữ → duyệt → trừ lịch rảnh, chặn quá khứ/trùng lịch/sai quyền) | — *(ưu tiên E2E cho luồng tìm kiếm & đăng nhập)* | Logic giờ và quy tắc nghiệp vụ phức tạp nằm ở Domain Store nên tập trung Unit + Integration để chạy nhanh, ổn định. |
| **3. Tìm kiếm & Kiểm duyệt** | 2 case (`filterTutorClasses` biên học phí, trạng thái lỗi) | 1 case (Admin từ chối/duyệt gia sư đồng bộ store) | 1 case (Tìm kiếm, lọc học phí, đặt lại bộ lọc trên UI) | Đảm bảo bộ lọc giá/lịch đúng ở Unit, đồng bộ dữ liệu ở Integration và trải nghiệm tìm kiếm thực tế ở E2E. |

**Tổng cộng:** 7 Unit + 5 Integration + 3 E2E = **15 test case** (đúng tỷ lệ tháp kiểm thử: nhiều Unit, vừa Integration, ít E2E).

## 4. Ngoài phạm vi kiểm thử (Out of Scope)
- **Backend API & Cơ sở dữ liệu server thật:** Dự án hiện ở giai đoạn *Frontend Prototype* dùng client-side store (`tnm.demo.domain.v1`), chưa có server/DB thật.
- **Cổng thanh toán, gửi OTP/SMS, OAuth Google/Facebook thật:** Đều đang mô phỏng phía client.
- **Kiểm thử hiệu năng / tải cao (Load/Stress) và đa trình duyệt (Firefox/Safari):** Giới hạn trong thời lượng thực hành 90 phút, chỉ chạy E2E trên Chromium.

## 5. Môi trường kiểm thử & Lệnh chạy
- **Stack & Công cụ:** Node.js v24 built-in test runner (`node --test`) cho Unit & Integration; **Playwright** (Chromium headless) + Vite dev server (`http://127.0.0.1:5173`) cho E2E.
- **Lưu trữ test cô lập:** Integration test dùng **In-Memory Storage Adapter** khởi tạo mới cho từng test case; E2E test reset sạch `localStorage`/`sessionStorage` trước mỗi test (`resetDemo`), tuyệt đối không đụng dữ liệu dev.
- **Lệnh chạy toàn bộ (1 lệnh duy nhất từ thư mục gốc):**
  ```bash
  npm test
  ```
