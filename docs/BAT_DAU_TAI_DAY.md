# BẮT ĐẦU TẠI ĐÂY — S16 AUDIT R1

**Bản ứng viên nghiệm thu SANDBOX. CHƯA PHÊ DUYỆT LIVE.**
Phiên bản: V16.15.9-AUDIT-R1 · Build: BLD-20261226-S16-AUDIT-R1 · 26/12/2026.

## Trước khi làm bất cứ điều gì

Đây là toàn bộ ứng dụng đã vá, không phải vài tệp vá rời. ZIP giữ cấu trúc phẳng như nguồn: backend/*.gs, frontend/, assets/, docs/, scripts/, index.html, sandbox.html. Toàn bộ 233 đường dẫn gốc còn nguyên; tệp sửa nằm tại vị trí cũ.

**Chưa chép đè và bật LIVE ngay.** Bản này thay cơ chế xác thực, đề thi và giao dịch. Frontend và GAS phải được cập nhật đồng bộ. Không có thao tác GitHub/Vercel/GAS thật nào được thực hiện trong lần audit.

Mở `HUONG_DAN_A_Z.txt` bằng Notepad để theo từng bước. Bản có định dạng nằm tại `docs/HUONG_DAN_A_Z.md`.
Đọc `docs/BAO_CAO_AUDIT.md` để biết 36 hạng mục xử lý, bằng chứng và 16 nhóm rủi ro còn lại.

## Thứ tự thao tác

1. Sao lưu mã, phiên bản GAS, Properties, trigger, tất cả Sheet và file Drive được tham chiếu. Ghi lại commit đang chạy.
2. Chuẩn bị dự án GAS và dữ liệu thử cách ly. Không chỉ đổi nhãn giao diện thành SANDBOX.
3. Cập nhật GAS theo `GS_CAN_EDIT/HUONG_DAN_GS_CAN_EDIT.md`: 17 tệp thay nội dung, 7 tệp tạo mới. Trong dự án mới, dùng đủ 31 tệp ở backend/; không nhập thêm bộ trùng.
4. Đặt mật khẩu Admin, cấp mã học sinh và PIN phụ huynh riêng; kiểm tra quyền và `S16_ALLOWED_GRADES`.
5. Chạy `0_CAU_HINH_SANDBOX.bat`, cấu hình đúng URL /exec thử. Chạy `1_KIEM_TRA.bat`.
6. Chạy `1_CLICK_UP_GITHUB_S16.bat`. Công cụ dùng repo cũ nhưng tạo nhánh review, không tự merge main. Cần Git, Python 3.10+, Node.js 22+ và quyền GitHub thích hợp.
7. Kiểm tra Preview trên Vercel bằng `/sandbox.html?sb=1`. Không dùng index.html của Preview để thử: nó vẫn giữ endpoint LIVE cũ.
8. Hoàn tất `docs/NGHIEM_THU_LIVE.md`; chỉ mở LIVE sau phê duyệt và sao lưu mới. Xem `docs/QUAY_LUI.md` trước khi triển khai.

Một lần nhấp là điểm vào công cụ, không phải bỏ qua xác thực, sao lưu và phê duyệt.

## Tệp nào dùng để làm gì?

- `backend/`: toàn bộ 31 tệp GS; chỉ chạy trên Google Apps Script.
- `GS_CAN_EDIT/`: bản sao 24 tệp GS đã thay đổi, kèm 24 bản .gs.txt để mở bằng Notepad/điện thoại. Không import cả hai loại vào GAS.
- `frontend/`: module JS/CSS; không chọn thư mục này làm gốc project Vercel.
- `sandbox.html`, `index.html`: HTML đã biên dịch.
- `build-config.json`: hai endpoint GAS; ban đầu vẫn là URL cũ và chưa xác nhận cách ly.
- `BUILD_MANIFEST.json`: dấu kiểm tra bản build; sửa module thì phải build lại.
- `AUDIT_BASELINE.json`: hash của 233 tệp master đầu vào, phục vụ đối chiếu remote.
- `DEPLOY_FILES.json`: danh mục rõ ràng cho uploader; không quét Downloads hoặc tệp bí mật ngoài danh mục.
- `audit/`: phát hiện, đối chiếu, diff, log kiểm thử và ảnh DOM cục bộ. Không phải dữ liệu học sinh thật.

## Điều gì đã được kiểm tra?

80 ca kiểm thử thực thi cục bộ: 47 bảo mật, 19 tích hợp, 7 đóng gói, 7 uploader với Git cục bộ. Có 54 nhóm hồi quy cấu trúc và kiểm tra cú pháp toàn bộ module. Ba trường hợp giao diện DOM giả lập gồm desktop, điện thoại và storage bị chặn.

Các kết quả đó **không** chứng minh mọi nhánh nghiệp vụ, quyền Google, quota, CORS, WebView, Charts CDN hay tải đồng thời thật đã đạt. Script BAT chưa được chạy trên Windows trong môi trường audit này. Chỉ engine Python/Git cục bộ đã được thực thi.

`S16_ALLOW_PRODUCTION=I_HAVE_COMPLETED_S16_ACCEPTANCE` là chốt xác nhận vận hành của build, không phải chứng nhận tự động. Không bật chỉ để deployment chuyển màu xanh.

## Khác với hướng dẫn cũ

Không dùng PIN 123, không đăng nhập học sinh chỉ bằng ID, không dùng uploader cũ tự chọn tệp trong Downloads.
Không chạy Clean Slate/di trú/dọn trùng để thử trên dữ liệu thật.
Không xóa nhật ký IN_DOUBT/HOOK_UNCERTAIN rồi gửi lại.
Hướng dẫn lịch sử trong docs/archive_guides/ được giữ để bảo toàn nguồn; khi mâu thuẫn, dùng tài liệu AUDIT R1.

**Không thể bảo đảm một ứng dụng không còn mọi lỗi. Trạng thái đúng của gói này là đã vá và kiểm thử cục bộ, chờ nghiệm thu hệ thống thật.**
