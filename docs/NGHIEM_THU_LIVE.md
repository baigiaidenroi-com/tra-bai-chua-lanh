# PHIẾU NGHIỆM THU TRƯỚC LIVE — S16 AUDIT R1

**Trạng thái ban đầu: CHƯA CHẠY TRÊN HỆ THỐNG THẬT.**
Không có ô nào được đánh dấu thay thầy. Chỉ đánh dấu sau khi thực hiện và lưu bằng chứng.

## Hồ sơ của lượt nghiệm thu

Ngày/giờ Việt Nam:
Người kiểm tra:
Commit frontend / Build ID:
URL Preview / URL sandbox:
GAS Script ID / deployment ID / version / URL /exec:
Master ID, các Sheet ID, thư mục Drive thử:
Môi trường và thiết bị:
Bản sao lưu, nơi lưu, thời điểm:
Người có thẩm quyền phê duyệt:

Không ghi mật khẩu, token, PIN hoặc dữ liệu học sinh thật vào bản phiếu đưa lên GitHub.

## A. Cách ly và phát hành

- [ ] Master, Sheet, Vault, ảnh và checkpoint thử không trỏ dữ liệu thật.
- [ ] Các bản sao không giữ liên kết ghi vào kho thật; kiểm tra cả Fleet_Registry và Script Properties.
- [ ] `S16_ALLOWED_GRADES` chỉ cho phép các kho thử cần thiết; khối khác bị từ chối.
- [ ] `build-config.json` trỏ đúng /exec thử; thầy đã xác nhận cách ly thật.
- [ ] Frontend và backend trả đúng auditProtocol 2, version/build; thử backend cũ bị từ chối.
- [ ] Nhánh review đúng repo và commit; không có file bí mật hoặc dữ liệu học sinh trong diff.
- [ ] Vercel Preview xây từ đúng commit; dist chỉ gồm hai HTML và assets; truy cập backend/GS/docs không trả nội dung nguồn.
- [ ] Thử HTTP thật từ trình duyệt tới GAS: POST body, redirect, CORS, timeout, CSP và tải ảnh/CDN đều hoạt động.
- [ ] `/index.html` trên Preview không được dùng để thử kho LIVE cũ.
- [ ] Chốt Production chưa bật trước khi hoàn thành phiếu.

## B. Xác thực và phân quyền

- [ ] Admin chưa cấu hình phải bị từ chối; mật khẩu sai không vào được.
- [ ] Mật khẩu Admin mới đạt yêu cầu; đổi mật khẩu thu hồi phiên cũ.
- [ ] Học sinh không đăng nhập bằng ID đơn thuần; mã đúng đăng nhập được, mã sai bị chặn.
- [ ] Tài khoản dừng/khóa bị từ chối dù còn token cũ.
- [ ] Phiên học sinh A không đọc/ghi hồ sơ riêng của học sinh B và không đổi khối.
- [ ] T1/T2/T11 không cho quyền quản trị chỉ vì biết ID.
- [ ] PIN rỗng/123/mã học sinh không thay được PIN phụ huynh; PIN riêng đúng xác nhận được.
- [ ] Xác nhận phụ huynh gắn đúng người và hết hiệu lực sau thời hạn.
- [ ] Giới hạn thử sai hoạt động, mất cache không mở quyền mặc định.
- [ ] Token, PIN, mã đăng nhập không hiện trong URL, nhật ký lỗi hay thông báo chia sẻ.
- [ ] Hết phiên/đăng xuất/đổi epoch cần xác thực lại; bản nháp không dùng token của người trước.

## C. Học và chấm bài

- [ ] Flashcard mở được, lật, tiếp tục, hoàn thành và ghi một lần.
- [ ] L1 cần xác nhận phụ huynh ngay cả khi yêu cầu tự khai isOfficial=false.
- [ ] Máy chủ tự xác định số câu, số đúng/sai, combo và phần thưởng từ câu trả lời của đề đã cấp.
- [ ] Sửa totalCount/correctCount không làm tăng điểm hay vàng.
- [ ] Chủ tài khoản khác, đề hết hạn, đề cũ khác epoch/học kỳ bị từ chối.
- [ ] Câu trả lời trùng ID/không thuộc đề bị từ chối.
- [ ] Làm lại, phục thù, Ghost Quest dùng đúng dữ liệu được cấp.
- [ ] Gửi lại cùng request/tx không thêm điểm, log, tiền hay vật phẩm.
- [ ] Mất mạng lúc nộp giữ được payload khi trang vẫn mở; màn hình chỉ kết luận sau ACK.
- [ ] Kiểm tra hiển thị kết quả thật sau refresh/login lại.
- [ ] Thống nhất với người vận hành: đây không phải hệ thống thi bảo mật đáp án hay chứng minh chống mọi gian lận.

## D. Sổ Cái, kho đồ và kinh tế

- [ ] Đối chiếu đầu kỳ Students.GOLD, Ledger và tồn kho.
- [ ] Mua từng nhóm vật phẩm, dùng từ túi, mua dùng ngay, tặng/bán/hoàn hoạt động đúng.
- [ ] Giá 0, giảm giá cực biên, VIP, giới hạn ngày, thiếu tiền và số lượng không hợp lệ không tạo tài sản ngoài quy tắc.
- [ ] Hoàn Chiến Thư trả đúng vật phẩm hoặc vàng theo nguồn thanh toán ban đầu.
- [ ] Hai tab/hai thiết bị gửi đồng thời không nhân giao dịch.
- [ ] Cùng ID khác payload bị từ chối; không gộp nhầm học sinh/khối.
- [ ] Tiêm lỗi sau ghi tiền/trước ghi kho trên bản sao; tài khoản bị chặn đối soát, không chạy lại mù quáng.
- [ ] Giao dịch chuẩn cuối cùng đạt DONE và số dư/nhật ký đúng; không còn IN_DOUBT/HOOK_UNCERTAIN chưa xử lý.
- [ ] Thuế không xuống dưới sàn theo nghiệp vụ; điểm danh/thưởng không lặp.
- [ ] Quỹ chung, PvP, Boss, Hái Lộc, đấu giá, rương và combo được kiểm tra bằng bảng luật thực tế.
- [ ] Đổi luật giữa các thao tác không tạo kết quả sai; log đủ để giải thích mọi chênh lệch.

## E. Ảnh, AI và quyền dữ liệu

- [ ] Ảnh học sinh mới chỉ có quyền cần thiết, không chủ động ANYONE_WITH_LINK.
- [ ] Giáo viên xem được ảnh bằng tài khoản đúng; người không có quyền không xem được.
- [ ] Thu hồi/kiểm kê quyền ảnh cũ công khai; kiểm tra quyền kế thừa từ thư mục.
- [ ] AI chỉ đưa đề xuất; không tự tick hoàn thành hoặc phạt học sinh.
- [ ] Giáo viên có thể duyệt/từ chối thủ công và sửa nhầm với bằng chứng.
- [ ] Giới hạn kích thước/số ảnh được thực thi; timeout AI không gây ghi lại kết quả hai lần.
- [ ] Có thông báo/quy trình phù hợp khi ảnh được gửi tới dịch vụ AI, lưu và xóa dữ liệu.

## F. Sao lưu, bảo trì và phục hồi

- [ ] Đã sao lưu mã, Properties, trigger, sáu bảng kho, Master và file Drive được tham chiếu.
- [ ] Checkpoint V2 đủ sáu bảng, đúng Master/Sheet, có checksum/readback.
- [ ] Checkpoint legacy/khác thư mục/khác kho bị từ chối.
- [ ] Không cho khôi phục khi chưa bảo trì.
- [ ] Trên bản sao, khôi phục cả Students + Ledger + Events + bảng còn lại và đối chiếu được.
- [ ] Có AUTO_PRE_RESTORE; cố tình ngắt giữa khôi phục vẫn giữ bảo trì.
- [ ] Phiên cũ bị thu hồi sau thay epoch; chưa mở lại tự động.
- [ ] Checkpoint không thay thế bản sao ảnh/Vault/Properties; đã thử khôi phục các phần đó riêng.
- [ ] Có người chịu trách nhiệm đối soát và kế hoạch quay lui có thể thực hiện.
- [ ] Không chạy hàm legacy Clean Slate/di trú/dọn trùng trên dữ liệu thật trong lượt này.

## G. Tải, quota và giao diện thật

- [ ] Đo thời gian đáp ứng và tỷ lệ lỗi ở số học sinh đồng thời dự kiến, dùng dữ liệu giả.
- [ ] Đo khóa chung khi upload/AI chậm; không chặn kéo dài toàn lớp.
- [ ] Đo kích thước Events/Ledger/Logs, Properties, checkpoint và giới hạn cache/Drive.
- [ ] Có kế hoạch archive không phá idempotency và lịch sử đối soát.
- [ ] Trigger đúng tài khoản/múi giờ/lịch; không cài trùng; housekeeping không xóa bằng chứng.
- [ ] Chrome/Edge desktop, điện thoại và Zalo WebView thực tế đã được thử.
- [ ] Storage bị chặn, mạng yếu, back/refresh, mất phiên và đổi người dùng không làm trắng trang hoặc dùng sai tài khoản.
- [ ] Keyboard, modal, bàn phím điện thoại, cuộn trang và zoom hoạt động.
- [ ] Biểu đồ qua CDN, âm thanh và ảnh thật tải đúng; CSP không chặn tài nguyên cần thiết.

## Quy tắc quyết định

Chỉ “đạt” khi có bằng chứng cho tất cả mục áp dụng. Mục không áp dụng cần lý do và người phê duyệt. Mục chưa chạy phải ghi “chưa chạy”, không coi kết quả mock là kết quả hệ thống thật.

Dừng phát hành nếu có vượt quyền, ghi sai kho, tiền/tồn kho không khớp, chưa đối soát giao dịch, mất dữ liệu, ảnh lộ hoặc không phục hồi được. Không bật biến Production chỉ để né lỗi build.

Kết luận: [ ] Chưa duyệt  [ ] Duyệt có điều kiện (ghi rõ)  [ ] Duyệt LIVE
Rủi ro được chấp nhận và biện pháp:
Commit / deployment được phép phát hành:
Cửa sổ bảo trì / người trực:
Người phê duyệt / thời điểm:
