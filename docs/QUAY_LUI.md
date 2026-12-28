# QUAY LUI VÀ XỬ LÝ SỰ CỐ — S16 AUDIT R1

**Không có nút nào tự khôi phục đồng bộ mọi phần của hệ thống.**
Quay lui mã frontend, phiên bản Web App, mã dùng cho trigger và dữ liệu là các việc khác nhau.

## 1. Chuẩn bị trước triển khai

Ghi lại commit frontend, deployment Vercel, phiên bản GAS /exec, mã GS/appsscript.json, Script Properties và trigger. Sao lưu Master, toàn bộ các kho cùng sáu bảng, ảnh, Vault và checkpoint. Lưu bí mật ở nơi hạn chế quyền; không đưa lên GitHub.

Bản sao trước triển khai phải được thử phục hồi trên dữ liệu thử. Có người chịu trách nhiệm và một cửa sổ bảo trì.

## 2. Khi phát hiện lỗi

Ngừng mở cho học sinh. Đặt kho bị ảnh hưởng ở MAINTENANCE và xác minh API ghi thực sự bị chặn; hạn chế quyền truy cập deployment nếu cần. Kiểm soát riêng trigger đang có khả năng ghi. Không coi banner frontend là khóa máy chủ.

Lưu lại tình trạng hiện tại trước khi sửa: bản sao các bảng, log, requestId/txId, commit, version, epoch và thời điểm. Không xóa AUDIT_REQUEST/AUDIT_LEDGER hoặc “đánh dấu DONE hết”.

Phân loại lỗi: chỉ hiển thị, cấu hình endpoint, phân quyền, giao dịch chưa rõ hay dữ liệu đã sai. Nếu đã có ghi dữ liệu mới, ưu tiên đối soát và bản vá tiếp thay vì ghi đè dữ liệu bằng snapshot cũ.

## 3. Quay lui mã

Frontend: dùng quy trình deployment/commit của project Vercel cũ để trở về bản đã biết hoạt động. Không dùng nút rollback HTML legacy của app; nó đã bị chặn.

GAS Web App: Deploy → Manage deployments → chọn deployment hiện hữu → Edit → chọn phiên bản đã được lưu trước đó → Deploy. Đối chiếu URL /exec và phiên bản sau thao tác.

Mã dùng cho trigger có thể cần được trả về tương ứng trong dự án, không chỉ đổi phiên bản Web App. Kiểm tra và tạm dừng trigger trước khi chỉnh mã. Không tạo trigger mới trùng lịch.

Frontend R1 đòi auditProtocol 2; backend R1 đổi xác thực. Không chạy một nửa mới một nửa cũ. Bản cũ có lỗi bảo mật đã nêu trong báo cáo; quay về nó là biện pháp khẩn cấp có kiểm soát, không phải khẳng định an toàn để mở công khai.

## 4. Khôi phục dữ liệu

Chỉ dùng snapshot tương ứng và đã được kiểm chứng. Checkpoint V2 yêu cầu maintenance; trước ghi có AUTO_PRE_RESTORE và thu hồi phiên. Khôi phục xong vẫn giữ maintenance.

Phải đối chiếu Students, Ledger, Events, Logs, VocabBank và Config_LichHoc cùng thời điểm. Không khôi phục riêng ví mà bỏ Sổ Cái, hoặc khôi phục ví nhưng giữ token/nhật ký giao dịch không tương thích.

Ảnh và Drive Vault, quyền truy cập, Script Properties, trigger, cấu hình Master/Fleet không được bảo vệ đầy đủ chỉ bằng checkpoint. Khôi phục từ bản sao độc lập tương ứng. Không xóa pepper/hash mới nếu chưa có kế hoạch cấp lại mã cho người dùng.

Nếu có dữ liệu phát sinh sau snapshot, ghi rõ dữ liệu nào sẽ mất hoặc cần nhập bù. Không thực hiện restore hàng loạt chỉ vì muốn “app trở lại như cũ”.

Khi lỗi giữa các bảng, giữ nguyên maintenance. Kiểm tra log và AUTO_PRE_RESTORE; lập kế hoạch phục hồi lại đồng bộ. Không tự thử nhiều snapshot liên tiếp trên dữ liệu thật.

## 5. Giao dịch chưa rõ kết quả

IN_DOUBT, HOOK_PENDING hoặc HOOK_UNCERTAIN nghĩa là có thể đã ghi một phần. Đối chiếu đúng chủ tài khoản, kho, txId, payload, ví, Sổ Cái, tồn kho và quỹ chung.

Không gửi lại bằng txId khác và không đổi trạng thái nhật ký để mở khóa một cách mù quáng. Chỉ điều chỉnh bù theo quyết định được ghi lại, có backup. Không có script tự xóa mọi nhật ký lỗi trong gói.

## 6. Mở lại

Kiểm tra xác thực và phân quyền, số dư/tồn kho, endpoint, version, epoch, trigger, ảnh và một vòng giao dịch nhỏ trên tài khoản thử. Đối chiếu tất cả sai lệch đã phát hiện. Ghi lại người quyết định mở lại và lý do.

Chỉ bỏ maintenance sau khi xác nhận tính nhất quán. Thông báo cho người dùng về những thao tác cần thực hiện lại, không yêu cầu học sinh bấm mua/nộp liên tục để tự chữa lỗi.

## 7. Nguồn nền tảng

Google hướng dẫn chỉnh deployment hiện hữu tại:
https://developers.google.com/apps-script/concepts/deployments

Hướng dẫn này không xác nhận cấu hình tài khoản hay deployment thật của thầy đã được kiểm tra.
