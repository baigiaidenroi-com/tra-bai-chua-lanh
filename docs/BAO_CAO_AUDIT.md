# BÁO CÁO KIỂM TOÁN VÀ BÀN GIAO S16 — AUDIT R1

Ngày: 26/12/2026 · Build: BLD-20261226-S16-AUDIT-R1
**Kết luận phát hành: CHƯA PHÊ DUYỆT LIVE.**

## 1. Kết luận điều hành

Gói bàn giao là mã ứng dụng đầy đủ đã được sửa trong lần xử lý hiện tại, không phải ZIP nguồn cũ đổi tên. Toàn bộ 233 đường dẫn có trong ZIP master được giữ. Có 149 ảnh WebP nguyên vẹn; frontend/css_theme.css giữ nguyên SHA-256:
`ec042894ffd756a50fabf524db2e97dcc5066cf11cdb3c1f46fbfceb21b8566b`.

Backend hiện có 31 tệp GS, frontend có 31 JS và 2 CSS. Có 24 tệp GS cần cập nhật: 17 tệp cũ được sửa và 7 tệp mới. Tất cả GS/JS/CSS thuộc hai thư mục nguồn nằm trong giới hạn 420 dòng.

Báo cáo ghi 36 hạng mục phát hiện/xử lý, cùng 16 nhóm rủi ro còn lại. Đây không phải bằng chứng đã tìm được mọi lỗi có thể có. Danh mục tệp là kiểm kê toàn bộ; độ bao phủ kiểm thử không phải 100% nhánh hay mọi tổ hợp đầu vào.

Các lỗi được ưu tiên là truy cập không xác thực, PIN mặc định, tin điểm khách tự khai, khóa không bao phủ giao dịch, tác dụng phụ lặp, xóa lịch sử dùng cho đối soát, checkpoint thiếu dữ liệu liên quan và chia sẻ ảnh. Các thay đổi lớn này phải được nghiệm thu trên GAS và dữ liệu thử thật trước khi cho học sinh sử dụng.

## 2. Nguồn và phạm vi kiểm tra

Hai ZIP đầu vào đều được kiểm tra tính toàn vẹn. Master chứa 233 tệp; ZIP audit chứa 235 tệp vì thêm hai tài liệu. Một khác biệt nguồn đáng chú ý là collector BAT: bản trong master cũ loại ảnh/HTML khỏi lần gom kế tiếp, còn bản audit có collector ZERO-DROP. Bản bàn giao dùng collector đầy đủ với một số chốt bổ sung, và ghi rõ thay đổi.

Phân tích trực tiếp các tệp đã giải nén, đối chiếu manifest/snapshot, rà soát biên API và các luồng trạng thái chính, kiểm tra cú pháp toàn bộ module, xây dựng runtime GAS/Sheet/Drive giả lập và tiêm lỗi tại các điểm ghi. Không chỉ dựa vào tên tệp hoặc mô tả từ cuộc trò chuyện trước.

Kiểm thử không truy cập tài khoản GitHub/GAS/Vercel/Drive thật của thầy. Không tải dữ liệu học sinh thật. Không xác nhận URL công khai đang chạy đúng commit nào. URL cũ trong cấu hình được giữ theo nguồn, không được coi là bằng chứng hệ thống hiện tại đã được kiểm tra trực tiếp.

Bộ QA gốc đã chạy và báo 0 lỗi trước khi sửa, dù nguồn vẫn có nhánh Admin fail-open và PIN123. Vì vậy bản R1 bổ sung kiểm thử thực thi, không coi QA kiểm chuỗi là một chứng nhận bảo mật.

## 3. Cách đọc mức độ và trạng thái

P0: có khả năng vượt quyền hoặc làm mất tính đúng đắn dữ liệu trọng yếu; chặn phát hành khi chưa xử lý/kiểm chứng.
P1: rủi ro bảo mật, toàn vẹn, vận hành hoặc tương thích đáng kể.
P2: khả năng sử dụng, khả năng mở rộng, phục hồi hoặc nợ kỹ thuật cần theo dõi.

“Đã vá” nghĩa là mã trong gói đã thay đổi ở vị trí được nêu. Chỉ hạng mục có ca thực thi tương ứng mới có bằng chứng runtime. Không được suy ra tất cả đường dẫn liên quan đã chạy với Google thật. “Đã giảm rủi ro” không đồng nghĩa có giao dịch nguyên tử hoặc phục hồi tự động tuyệt đối.

## 4. Danh mục phát hiện và xử lý

### F01 · P0 · Quản trị cho qua khi chưa đặt mật khẩu

Vị trí: `backend/00_Core_Hub.gs` — `function verifyAdminToken`; dòng gốc 336; dòng bản vá 317.

Xử lý: Nhánh !saved trả ok:true. Chuyển sang từ chối mặc định, yêu cầu phiên quản trị hợp lệ.

Trạng thái: Đã vá; kiểm thử fail-closed.

### F02 · P0 · Token Admin suy ra cố định, không hết hạn

Vị trí: `backend/00A_Audit_Security.gs` — `function adminLogin`; module/neo bổ sung hoặc thay cấu trúc; dòng bản vá 61.

Xử lý: Thay token tĩnh bằng phiên ngẫu nhiên có TTL, loại vai trò, epoch và dấu vết mật khẩu. Đổi mật khẩu làm phiên cũ mất hiệu lực.

Trạng thái: Đã vá; mất cache yêu cầu đăng nhập lại.

### F03 · P0 · Định danh học sinh không phải xác thực

Vị trí: `backend/00A_Audit_Security.gs` — `function requireStudent`; module/neo bổ sung hoặc thay cấu trúc; dòng bản vá 78.

Xử lý: Thêm mã học sinh riêng, hash theo vai trò/khối/ID và phiên gắn chủ tài khoản. T1/T2/T11 phải có Admin.

Trạng thái: Đã vá; cần cấp mã trước triển khai.

### F04 · P0 · PIN rỗng, 123 và tài khoản thử bỏ qua phụ huynh

Vị trí: `backend/00A_Audit_Security.gs` — `function parentPin`; module/neo bổ sung hoặc thay cấu trúc; dòng bản vá 86.

Xử lý: Bỏ đường tắt ở cả frontend và backend; PIN riêng, có giới hạn thử và phiên phụ huynh ngắn hạn.

Trạng thái: Đã vá; PIN chỉ bảo vệ phạm vi luồng được mô tả, không tạo tài khoản phụ huynh độc lập.

### F05 · P0 · Đường đọc dữ liệu riêng chưa có ranh giới phân quyền thống nhất

Vị trí: `backend/00C_Audit_Gateway.gs` — `function dispatchCore`; module/neo bổ sung hoặc thay cấu trúc; dòng bản vá 25.

Xử lý: Gateway phân loại đọc công khai, học sinh và quản trị; kiểm tra khối, ID, loại phiên. Init công khai bỏ danh sách học sinh.

Trạng thái: Đã vá ở biên API; tài khoản học sinh vẫn thấy dữ liệu cộng đồng theo nghiệp vụ gốc.

### F06 · P1 · JSONP và thông tin xác thực trên URL

Vị trí: `backend/02_API_Router.gs` — `function doGet`; dòng gốc 10; dòng bản vá 10.

Xử lý: Bỏ JSONP; API riêng sử dụng POST body. GET mang credentials bị từ chối, frontend kiểm tra URL GAS và auditProtocol.

Trạng thái: Đã vá; cần nghiệm thu CORS/chuyển hướng GAS thật.

### F07 · P0 · Khóa cache 25 giây không bao phủ toàn bộ thao tác

Vị trí: `backend/00_Core_Hub.gs` — `function withGradeLock`; dòng gốc 199; dòng bản vá 202.

Xử lý: Giữ ScriptLock thật suốt vùng quan trọng, hỗ trợ tái nhập và flush trước giải phóng.

Trạng thái: Đã vá tính loại trừ; đánh đổi bằng khóa chung toàn dự án.

### F08 · P0 · Ví và Sổ Cái có thể lệch khi lỗi giữa các lần ghi

Vị trí: `backend/01_Schema_And_Ledger.gs` — `function commitLocked_`; module/neo bổ sung hoặc thay cấu trúc; dòng bản vá 39.

Xử lý: Thêm AUDIT_LEDGER: PREPARED → dòng Ledger → ví → hook → DONE; chỉ phục hồi trường hợp trạng thái đối chiếu rõ ràng.

Trạng thái: Đã giảm rủi ro; không biến Google Sheets thành giao dịch nguyên tử.

### F09 · P0 · Gửi lặp có thể nhân tác dụng phụ

Vị trí: `backend/00B_Audit_Operations.gs` — `function run`; module/neo bổ sung hoặc thay cấu trúc; dòng bản vá 28.

Xử lý: Nhật ký request bền trong Events, hash nội dung, trả kết quả lần trước, chặn ID trùng khác nội dung và chặn tài khoản có giao dịch chưa rõ.

Trạng thái: Đã vá đường lặp qua Gateway; IN_DOUBT cần thầy đối soát.

### F10 · P0 · Máy chủ tin số câu, số đúng, combo do trình duyệt khai

Vị trí: `backend/03C_Server_Assessment.gs` — `function validateSubmission`; module/neo bổ sung hoặc thay cấu trúc; dòng bản vá 82.

Xử lý: Cấp snapshot đề và mã lượt; chấm lại câu trả lời theo thứ tự, kiểm tra chủ tài khoản, epoch, học kỳ, thời hạn và số câu.

Trạng thái: Đã vá; kiểm thử giả 1.999 câu cho đề hai câu.

### F11 · P0 · Có thể đổi cờ isOfficial để tránh cổng L1

Vị trí: `backend/03C_Server_Assessment.gs` — `var hadL1`; module/neo bổ sung hoặc thay cấu trúc; dòng bản vá 66.

Xử lý: Máy chủ tự tra Logs theo học sinh/môn/unit để quyết định L1 và yêu cầu phiên phụ huynh.

Trạng thái: Đã vá; kiểm thử isOfficial:false vẫn bị chặn nếu thiếu quyền.

### F12 · P1 · Bài phục thù/ghost nhận mục hoặc đáp án do khách tự lựa

Vị trí: `backend/03C_Server_Assessment.gs` — `function chooseQuestions`; module/neo bổ sung hoặc thay cấu trúc; dòng bản vá 10.

Xử lý: Máy chủ chọn từ phạm vi được phép và sự kiện của đúng học sinh; chỉ xác nhận các mục thuộc lượt được cấp.

Trạng thái: Đã vá biên cấp/nộp; chưa kiểm thử mọi tổ hợp ghost thực tế.

### F13 · P1 · Cờ dùng combo có thể đổi lúc nộp hoặc trừ vật phẩm lặp

Vị trí: `backend/03C_Server_Assessment.gs` — `data.options`; module/neo bổ sung hoặc thay cấu trúc; dòng bản vá 72.

Xử lý: Đóng băng lựa chọn khi cấp đề, kiểm tra kho thực, sửa đường COMBO_TEN tránh trừ thêm SP_HOA2 lần hai.

Trạng thái: Đã vá luồng xác định; cần nghiệm thu toàn bộ tổ hợp vật phẩm.

### F14 · P1 · Dữ liệu số, độ sâu và kích thước không có giới hạn thống nhất

Vị trí: `backend/00C_Audit_Gateway.gs` — `function validate`; module/neo bổ sung hoặc thay cấu trúc; dòng bản vá 6.

Xử lý: Chặn prototype keys, số không hữu hạn, mảng/chuỗi quá lớn và số lượng không hợp lệ; giá máy chủ phải hữu hạn và trong giới hạn.

Trạng thái: Đã vá biên đầu vào; không bảo đảm mọi cấu hình luật nhập tay đều hợp lý.

### F15 · P1 · Hoàn Chiến Thư sai tài sản khi trả từ Balo

Vị trí: `backend/05_Community_Recovery.gs` — `paidItem`; module/neo bổ sung hoặc thay cấu trúc; dòng bản vá 87.

Xử lý: Ghi rõ trả bằng vật phẩm hay Vàng, hoàn đúng loại và số thực; kiểm tra chủ sự kiện/trạng thái/thời hạn.

Trạng thái: Đã vá mã; cần chạy hai tài khoản và kiểm tra lịch sử hoàn trên GAS thật.

### F16 · P1 · Giới hạn thời gian Boss/Hái Lộc thiếu kiểm tra máy chủ

Vị trí: `backend/04C_PvP_Boss_Tet.gs` — `submitBossRaid`; dòng gốc 301; dòng bản vá 301.

Xử lý: Kiểm tra deadline trên máy chủ và số câu; thời gian Duel dựa dấu thời gian máy chủ.

Trạng thái: Đã vá đường xác định; cửa sổ bù độ trễ cần nghiệm thu mạng chậm.

### F17 · P0 · Cron xóa lịch sử mâu thuẫn đối soát Sổ Cái và chống lặp

Vị trí: `backend/07B_Deploy_HK2_Cron.gs` — `function cronNightlyHousekeeping2am`; dòng gốc 224; dòng bản vá 227.

Xử lý: Thay dọn xóa bằng KEEP_ALL/kiểm kê; không tự xóa Ledger, Logs, Events.

Trạng thái: Đã vá; dung lượng và tốc độ tăng theo thời gian, cần thiết kế lưu trữ.

### F18 · P0 · Checkpoint thiếu Ledger/Events nhưng khôi phục cả ví

Vị trí: `backend/08F_Checkpoint_Integrity.gs` — `function create`; module/neo bổ sung hoặc thay cấu trúc; dòng bản vá 33.

Xử lý: Định dạng V2 lưu đủ sáu bảng, Global_Rules, kiểu ngày và checksum, đọc lại kiểm tra sau ghi.

Trạng thái: Đã vá; checkpoint cũ bị từ chối ở đường mới.

### F19 · P0 · Khôi phục có thể ghi đè khi người dùng vẫn giao dịch

Vị trí: `backend/08F_Checkpoint_Integrity.gs` — `function restore`; module/neo bổ sung hoặc thay cấu trúc; dòng bản vá 50.

Xử lý: Yêu cầu MAINTENANCE, đúng Master/kho/thư mục, backup trước ghi, thu hồi phiên và đối chiếu từng bảng; giữ bảo trì khi thành công hoặc lỗi.

Trạng thái: Đã giảm rủi ro; phục hồi nhiều bảng vẫn có thể dở dang.

### F20 · P1 · Ảnh học sinh được chủ động chia sẻ công khai

Vị trí: `backend/09B_Student_Penalty_Submit.gs` — `function savePhotosToDrive_`; dòng gốc 16; dòng bản vá 16.

Xử lý: Bỏ mở ANYONE_WITH_LINK cho ảnh mới; giữ trong Drive và kiểm tra đầu vào ảnh.

Trạng thái: Đã vá thao tác cấp quyền mới; cần kiểm tra ACL kế thừa và ảnh đã công khai trước đây.

### F21 · P1 · Hash ảnh chỉ lấy một phần và AI tự chốt hoàn thành

Vị trí: `backend/09B_Student_Penalty_Submit.gs` — `function submitStudentImages`; dòng gốc 117; dòng bản vá 117.

Xử lý: Hash toàn bộ nội dung ảnh, không lộ ID học sinh khác qua thông báo trùng; AI là gợi ý, cần giáo viên duyệt.

Trạng thái: Đã vá mã; không đánh giá độ chính xác mô hình/chi phí AI thật.

### F22 · P1 · Storage bị chặn có thể làm trang trắng

Vị trí: `frontend/js_storage_safe.js` — `var S16Local`; module/neo bổ sung hoặc thay cấu trúc; dòng bản vá 14.

Xử lý: Lớp truy cập storage có dự phòng bộ nhớ; không tự coi mất cache/storage là được cấp quyền.

Trạng thái: Đã vá; thử DOM cục bộ khi cả hai storage ném SecurityError.

### F23 · P1 · API override và xóa cache có thể làm lẫn môi trường

Vị trí: `frontend/js_core.js` — `function s16ApiStorageKey`; module/neo bổ sung hoặc thay cấu trúc; dòng bản vá 190.

Xử lý: Tách khóa override theo SANDBOX/LIVE; giữ khóa API khi đổi epoch/học kỳ, xử lý lỗi IndexedDB.

Trạng thái: Đã vá mã; phải kiểm tra endpoint thực, không dựa nhãn giao diện.

### F24 · P1 · Rời màn hình trước khi có ACK làm mất khả năng gửi lại

Vị trí: `frontend/js_study_exam.js` — `async function finishFlashcard`; dòng gốc 74; dòng bản vá 74.

Xử lý: Giữ bài khi lỗi, chặn bấm trong lúc gửi, dùng lại payload và txId khi gửi lại.

Trạng thái: Đã vá khi trang còn mở; chưa có cơ chế khôi phục Flashcard đầy đủ sau đóng trình duyệt.

### F25 · P1 · Đối tượng Hộp Ký Ức bị chuyển thành [object Object] rồi mất dữ liệu

Vị trí: `backend/00_Core_Hub.gs` — `function safeNormalizeMemoryBox`; dòng gốc 305; dòng bản vá 293.

Xử lý: Nhận đối tượng đúng kiểu, kiểm tra cấu trúc/mỗi thẻ, không nhận tham chiếu Drive từ khách; frontend chờ kết quả ghi.

Trạng thái: Đã vá và có kiểm thử tích hợp.

### F26 · P1 · Payload Events lớn có thể vượt giới hạn ô

Vị trí: `backend/04B_PvP_Engine.gs` — `function appendEvent`; dòng gốc 37; dòng bản vá 37.

Xử lý: Đọc/ghi qua Drive JSON Vault; tách AUDIT_* khỏi sự kiện game để không đưa nhật ký nội bộ vào payload trò chơi.

Trạng thái: Đã vá; kiểm thử payload 50.000 ký tự qua Drive giả lập.

### F27 · P1 · Telemetry thiếu phiên và dùng khóa trực tiếp lồng nhau

Vị trí: `backend/08E_Error_Telemetry.gs` — `function ingestBatch`; dòng gốc 82; dòng bản vá 82.

Xử lý: Thêm phiên vào upload lỗi, dùng khóa tái nhập thống nhất, chặn công thức ở ô log, dừng thay vì âm thầm xóa inbox đầy.

Trạng thái: Đã vá, có kiểm thử qua Gateway; cần quy trình xử lý inbox đầy.

### F28 · P2 · Lớp bàn phím/toast đóng vẫn có thể xuất hiện trong bố cục dài

Vị trí: `frontend/css_v15_addons.css` — `.vk-panel:not(.open)`; module/neo bổ sung hoặc thay cấu trúc; dòng bản vá 171.

Xử lý: Bổ sung visibility/pointer-events cho lớp đóng, bố trí lại nút đăng nhập sau khi thêm mã riêng.

Trạng thái: Đã vá; không sửa byte nào của css_theme.css.

### F29 · P1 · Uploader chọn ZIP/HTML mới nhất và lưu PAT dạng rõ

Vị trí: `scripts/push_review.py` — `def stage`; module/neo bổ sung hoặc thay cấu trúc; dòng bản vá 23.

Xử lý: Thay bằng nguồn ngay thư mục đang chạy, danh mục tệp cho phép, Git credential ngoài mã, nhánh review, đối chiếu remote và không force.

Trạng thái: Đã kiểm thử với kho Git cục bộ; chưa đăng nhập/push GitHub thật.

### F30 · P1 · Hai ZIP có collector khác nhau; bản master cũ bỏ assets và HTML

Vị trí: `1_CLICK_GOM_FULL_CODE_MOI_DU_AN.bat` — `$skipDirs`; dòng gốc 28; dòng bản vá 27.

Xử lý: Dùng collector đầy đủ từ gói audit đã gửi, thêm loại dist/ZIP bàn giao/config PAT cũ; giữ đủ mã và ảnh khi gom lần sau.

Trạng thái: Đã đọc và sửa; BAT/PowerShell collector chưa thực thi trên Windows thật.

### F31 · P1 · Phục vụ cả gốc repo có thể làm lộ backend/tài liệu

Vị trí: `scripts/build_public.cjs` — `function buildPublic`; module/neo bổ sung hoặc thay cấu trúc; dòng bản vá 4.

Xử lý: Chỉ tạo dist gồm hai HTML và assets; cấu hình Vercel trỏ outputDirectory vào dist, bổ sung header cơ bản.

Trạng thái: Đã kiểm thử allowlist cục bộ; cần xác nhận cấu hình project thực tế.

### F32 · P1 · Mã nguồn thay đổi nhưng HTML build cũ vẫn có thể được đẩy

Vị trí: `scripts/build_public.cjs` — `const manifest`; module/neo bổ sung hoặc thay cấu trúc; dòng bản vá 7.

Xử lý: BUILD_MANIFEST ràng buộc nguồn, assets, cấu hình và HTML bằng hash; builder từ chối không đồng bộ.

Trạng thái: Đã kiểm thử sửa HTML và backend đều bị từ chối.

### F33 · P1 · Nhãn PASS được dùng như phê duyệt LIVE tự động

Vị trí: `frontend/js_admin_rules_sim.js` — `if (act === 'admPreflight')`; dòng gốc 386; dòng bản vá 386.

Xử lý: Cả frontend/backend trả readyForLive:false; khóa promote/rollback cũ, chốt Production và nhánh review.

Trạng thái: Đã vá; người vận hành vẫn có thể chủ động bỏ chốt nên cần quy trình.

### F34 · P1 · Smoke test cũ tạo ví rồi xóa Students/Ledger

Vị trí: `backend/02_API_Router.gs` — `function runPhase1SmokeTest`; dòng gốc 331; dòng bản vá 324.

Xử lý: Thay bằng readiness cấu hình không tạo giao dịch học sinh; không gọi đây là nghiệm thu LIVE.

Trạng thái: Đã kiểm thử không đổi sáu bảng kho trong mock.

### F35 · P1 · QA kiểm chuỗi được gắn nhãn kiểm thử hành vi và còn yêu cầu PIN123

Vị trí: `scripts/test_s16_regression.py` — `def main`; dòng gốc 9; dòng bản vá 9.

Xử lý: Giữ kiểm tra cấu trúc với kỳ vọng mới, đổi nhãn đúng bản chất, thêm bộ thực thi GAS và lỗi tiêm vào quá trình ghi.

Trạng thái: Đã vá bộ QA; không có số đo độ bao phủ nhánh đầy đủ.

### F36 · P1 · Quyền/trạng thái có thể thay đổi trong lúc chờ khóa

Vị trí: `backend/00C_Audit_Gateway.gs` — `function checkCurrent`; module/neo bổ sung hoặc thay cấu trúc; dòng bản vá 97.

Xử lý: Kiểm tra lại phiên, bảo trì và EXAM_LOCK trong vùng khóa; xác thực lại trước cả kết quả request lặp.

Trạng thái: Đã bổ sung chốt; tải đồng thời GAS thật chưa đo.

## 5. Những rủi ro chưa được giải quyết hoàn toàn

Các mục dưới đây là phần bắt buộc của bàn giao, không phải ghi chú để bỏ qua khi thấy các test xanh.

### R01 · P0 trước LIVE · Chưa nghiệm thu hạ tầng thật

Không có quyền truy cập và không thử ghi trên GAS/Sheet/Drive/Vercel thật. Cần chạy phiếu nghiệm thu và phục hồi trên bản sao, rồi phê duyệt từng khối.

### R02 · P1 · Nhiều Sheet không có giao dịch nguyên tử

AUDIT_REQUEST/AUDIT_LEDGER phát hiện và chặn lặp, nhưng ví, Balo, Kho Bạc, Logs và Events có thể dở dang. Cần nhật ký thao tác bù có người kiểm duyệt; không tự xóa IN_DOUBT.

### R03 · P1 · Nút thắt khóa chung và gọi AI

ScriptLock chung tăng tính đúng đắn nhưng tuần tự hóa giao dịch của mọi khối. Một số đường AI/Drive/UrlFetch vẫn có thể giữ khóa lâu. Cần tách tác vụ dài thành công việc ngoài khóa với bước chốt kết quả có kiểm soát trước khi mở đông người.

### R04 · P1 · Dung lượng và quét toàn bảng

Nhật ký chống lặp/đề thi bền làm Events tăng; nhiều hàm còn đọc toàn bảng hoặc nhiều lần. KEEP_ALL bảo vệ bằng chứng nhưng không phải giải pháp mở rộng. Cần phân vùng, lưu trữ có chỉ mục và đo quota/độ trễ thực tế.

### R05 · P1 · Hash mật khẩu chưa là hệ thống định danh chuẩn

Mã học sinh/phụ huynh sinh riêng có pepper, nhưng hash vẫn là SHA-256 nhanh; Admin giữ cơ chế hash tương thích cũ. Rate limit dùng cache có thể bị mất hoặc bị lợi dụng gây khóa tạm. Hướng dài hạn là nhà cung cấp định danh chuẩn, MFA Admin, thu hồi phiên và nhật ký bảo mật bền.

### R06 · P1 · Chấm máy chủ không phải chống gian lận tuyệt đối

Đáp án/ngân hàng có thể có trên máy học sinh phục vụ luyện tập. Thời điểm rời tab, số lần lật thẻ hoặc nhập liệu không chứng minh người học thực hiện thật. Cần xác định mục tiêu học tập so với thi có giám sát; không dùng các tín hiệu này để phạt tự động không kiểm chứng.

### R07 · P1 · SANDBOX dùng chung cấu hình hoặc Drive

S16_ALLOWED_GRADES và ENV_MODE không tách Global_Rules, Properties, Drive Vault hay trigger. Con trỏ sai vẫn có thể tác động dữ liệu thật. Phải cách ly vật lý dự án và file.

### R08 · P1 · Dữ liệu học sinh và ảnh tồn tại từ trước

Bản vá không thu hồi chia sẻ ảnh cũ, không rà toàn bộ ACL của tài khoản, không quyết định chính sách lưu/xóa dữ liệu. Cần giáo viên/quản trị xác minh quyền, người nhận, thời gian lưu và quy trình yêu cầu xóa; không công khai kho ảnh.

### R09 · P1 · Di trú, reset và công cụ editor legacy

Một số công cụ migration/seed/clean-slate cũ còn trong nguồn để không mất chức năng. Gateway thêm chốt, nhưng gọi trực tiếp hàm editor hoặc trigger vẫn cần kiểm soát. Chưa nghiệm thu mọi dạng dữ liệu cũ, công thức Sheet và mọi thao tác reset; không chạy trực tiếp trên dữ liệu thật.

### R10 · P1 · Checkpoint không là bản sao toàn bộ hệ thống

V2 lưu giá trị bảng chứ không phục hồi toàn bộ công thức, định dạng, ACL, file Drive được tham chiếu, Properties, deployment hay trigger. Khôi phục từng bảng có thể dừng giữa chừng và phải giữ bảo trì.

### R11 · P1 · Tương thích và phiên chuyển đổi

Mã mới yêu cầu protocol2 và mã riêng; frontend/backend cũ-mới trộn lẫn có thể ngừng đăng nhập/nộp bài. Cần cửa sổ bảo trì, rollout đồng bộ, cấp mã trước và quay lui phối hợp; không chỉ thay index.html.

### R12 · P1 · Tổ hợp luật kinh tế chưa được chứng minh toàn bộ

Đã sửa lỗi cụ thể về giá, lặp và hoàn tài sản, nhưng chưa duyệt mọi luật tự chỉnh, tặng/bán/đấu giá/VIP/combo ở mọi mức chiết khấu. Cần ma trận số dư âm, giá 0, giới hạn ngày, hoàn lỗi, các quà miễn phí bán lại và điều chỉnh luật giữa giao dịch.

### R13 · P2 · Trình duyệt và phụ thuộc CDN

Bằng chứng UI là Chromium DOM ngoại tuyến với fetch bridge/storage giả lập; không đo Zalo WebView, RAM 2GB, bàn phím điện thoại thật hay Charts qua CDN. Header CSP cần thử đúng các tài nguyên thực dùng; không hứa giao diện/hiệu năng giống nhau trên mọi thiết bị.

### R14 · P2 · Bản nháp Flashcard sau đóng trình duyệt

Bản vá giữ payload khi mạng lỗi nếu trang còn mở, nhưng chưa có phục hồi Flashcard hoàn chỉnh sau đóng tab/crash. Cần hàng đợi bền gắn người dùng, epoch và thời hạn; không lưu token trong bản nháp.

### R15 · P2 · Phạm vi Cổng Phụ Huynh

PIN mới bảo vệ xác nhận L1; trang báo cáo cá nhân vẫn nằm trong phiên học sinh theo thiết kế gốc. Chưa có tài khoản phụ huynh độc lập, uỷ quyền nhiều con hay kiểm soát người xem riêng. Cần yêu cầu sản phẩm rõ trước khi quảng bá như cổng riêng tư độc lập.

### R16 · P2 · Tính dễ dùng và nhãn cũ

Nhiều mô tả tính năng cũ còn các từ như 0ms, không giới hạn, rollback 10s hoặc tên phiên bản lịch sử. Chúng không phải cam kết của bản R1. Cần một vòng biên tập nội dung toàn bộ UI sau nghiệm thu nghiệp vụ, không sửa giao diện gốc hàng loạt một cách thiếu kiểm chứng.

## 6. Kiến trúc và những đánh đổi của bản vá

### Ranh giới xác thực

Mọi entrypoint API chuyển qua S16Gateway. Dữ liệu đọc công khai có phạm vi hẹp; dữ liệu riêng yêu cầu phiên. Tham số _request='GET' chỉ là cách tương thích frontend, không được coi là quyền đọc để bỏ qua chốt ghi. Trạng thái được đọc lại trong vùng khóa trước giao dịch và trước trả kết quả lặp.

Phiên lưu ở cache nên có thể mất sớm; mất phiên phải đăng nhập lại, không được mặc định cho qua. Mã học sinh và PIN phụ huynh được tách. Admin được phép thao tác theo vai trò riêng, vì vậy bảo vệ tài khoản Google sở hữu GAS và mật khẩu Admin vẫn là yêu cầu nền tảng.

### Ghi giao dịch

AUDIT_REQUEST bảo vệ một yêu cầu nghiệp vụ. AUDIT_LEDGER bảo vệ bước tiền. Việc có cả hai không tạo một transaction ACID bao trùm mọi bảng.

Nếu lỗi sau khi ghi tiền nhưng trước khi ghi kho vật phẩm, việc trả lỗi rồi thử với mã mới có thể gây hại. Bản vá ưu tiên ghi trạng thái không chắc chắn và dừng tài khoản để đối soát. Đổi lại, một số lỗi hạ tầng có thể làm tài khoản bị chặn cho tới khi giáo viên xử lý.

Sổ Cái không còn dựa duy nhất vào cache chống lặp. Nhánh tìm giao dịch cũ quét dữ liệu bền; đúng hơn khi cache mất nhưng tốn thời gian hơn khi bảng lớn. Cần đo tải thật và thiết kế chỉ mục, không cam kết “mọi yêu cầu dưới 30 giây”.

### Đề thi

Đề được cấp và gắn chủ tài khoản, học kỳ, epoch, thời điểm. Máy chủ chấm từ câu trả lời của lượt đó, không lấy correctCount hoặc totalCount do khách tự khai.

Không thể từ đây kết luận chống được học sinh xem đáp án đã có trên thiết bị, dùng công cụ hỗ trợ hoặc giả tín hiệu thao tác. Cần tách đánh giá tiến độ học tập khỏi một kỳ thi cần bảo mật đề và giám sát.

### Sao lưu/khôi phục

Checkpoint V2 ràng buộc cả Students, Ledger và Events của cùng snapshot; đây là sửa chữa cho mâu thuẫn checkpoint cũ. File phải thuộc đúng kho checkpoint, có checksum và đúng Master/Sheet.

Khôi phục cần bảo trì và backup trước ghi. Nếu bị ngắt giữa các bảng, hệ thống vẫn giữ bảo trì; thầy phải phục hồi hoặc đối soát theo kế hoạch. Checksum phát hiện nội dung thay đổi không khớp, không phải chữ ký xác nhận nguồn đáng tin và không sao lưu file Drive được tham chiếu.

### Phát hành

Repo giữ nguyên, project Vercel giữ nguyên, đường dẫn mã giữ nguyên. Tuy nhiên mặc định là nhánh review và Preview, không phải force overwrite main. Điều này bảo vệ các thay đổi remote mới hơn ZIP đầu vào.

Dist chỉ chứa phần công khai. BUILD_MANIFEST tránh đẩy HTML không tương ứng nguồn. Chốt Production là xác nhận thủ công; một quản trị viên vẫn có thể bỏ chốt, vì vậy vẫn cần người chịu trách nhiệm ký nghiệm thu.

## 7. Bằng chứng kiểm thử thực tế trong môi trường cục bộ

- 47 ca security_runtime: xác thực, phiên/vai trò, đầu vào, khóa, request lặp, lỗi ghi Ledger, đề thi/chấm điểm, cache và lưu lịch sử.
- 19 ca integration_runtime: đường API thực qua Gateway tới nghiệp vụ với dịch vụ giả lập; L1, nộp lại, Flashcard, checkpoint, MemoryBox, payload Events lớn, telemetry, readiness và protocol.
- 7 ca deployment_runtime: allowlist 151 tệp công khai, chốt Production, nhận biết HTML/backend không đồng bộ.
- 7 ca uploader_runtime: clone/stage vào kho Git bare cục bộ, nhánh review, remote main không đổi, không copy tệp ngoài danh mục, từ chối remote mới hơn, khóa bí mật và đường dẫn vượt thư mục.

Tổng: 80 ca kiểm thử thực thi cục bộ đạt. Đây là số ca được khai báo trong bộ test, không phải số assert và không phải phần trăm độ bao phủ.

QA cấu trúc gồm 9 cổng và 54 nhóm hồi quy kiểm nguồn, 238 data-act và 5 data-in; kiểm tra cú pháp toàn bộ 62 module JS/GS và hai HTML. Nhãn “Behavioral Tests” của bộ kiểm chuỗi cũ được đổi để không gây hiểu nhầm.

Ba kịch bản UI đạt: desktop 1440×1000, mobile 390×844, và mobile chặn localStorage/sessionStorage. Kiểm tra DOM đăng nhập, sảnh chính, cấp Flashcard/lật thẻ, không tràn ngang và không có pageerror trong các thao tác đã chạy.

Giới hạn UI: trình duyệt trong môi trường kiểm thử chặn điều hướng HTTP thông thường; bài kiểm tra dùng set_content với mã HTML đã build, ảnh gốc nhúng dữ liệu và fetch bridge tới GAS giả lập cục bộ. Trạng thái storage bình thường cũng được mô phỏng. CDN Chart.js không được tải; biểu đồ, chuyển hướng/CORS GAS thật, headers Vercel và thiết bị di động thật chưa được nghiệm thu. Không sử dụng ảnh chụp ở lượt bàn giao trước như bằng chứng mới.

Log cuối nằm trong audit/KIEM_THU_CUOI.log và audit/browser/. Các lần kiểm tra thất bại trong quá trình phát triển không được đổi tên thành kết quả đạt; báo cáo này dùng lần chạy cuối sau sửa. Quy trình kiểm tra được chạy lại trên bản giải nén ZIP bàn giao để phát hiện thiếu tệp.

## 8. Khác biệt với các quy tắc kiểm thử cũ

Giữ các cổng ngân sách dòng, trùng hàm, sự kiện, khóa CSS, đồng bộ phiên bản và đủ tài liệu. Những kỳ vọng buộc tồn tại PIN123, lưu PAT vĩnh viễn, khóa cache hoặc xóa Logs cũ được thay bằng kỳ vọng an toàn tương ứng. Đây là thay đổi yêu cầu kỹ thuật, không phải xóa test chỉ để đạt màu xanh.

Tách SchemaManager ra 01A để giữ giới hạn dòng; kiểm tra cấu trúc được cập nhật vị trí đọc. Khóa CSS gốc và 149 ảnh không đổi. Diff đầy đủ cho thấy cả sửa mã ứng dụng và sửa kỳ vọng test.

## 9. Điều kiện chặn LIVE

Không phát hành nếu chưa có môi trường thử cách ly, chưa cấp mã riêng, chưa xác minh frontend/backend cùng protocol, chưa chạy giao dịch đồng thời với dữ liệu thử thật, chưa xử lý IN_DOUBT, chưa kiểm tra quyền ảnh hoặc chưa phục hồi được bản sao.

Trước LIVE phải có người chịu trách nhiệm kiểm tra docs/NGHIEM_THU_LIVE.md, phê duyệt cấu hình từng khối, theo dõi log và khả năng quay lui. Bản này không cung cấp bằng chứng đủ để ký thay người vận hành.

## 10. Tệp bàn giao và khả năng tái lập

BAT_DAU_TAI_DAY.md: lối vào.
docs/HUONG_DAN_A_Z.md và HUONG_DAN_A_Z.txt: thao tác từ tải ZIP đến phát hành/quay lui.
GS_CAN_EDIT/: 24 bản GS mới/đã sửa, 24 bản .gs.txt giống byte và danh sách thay/thêm.
backend/: đủ 31 tệp GS.
AUDIT_BASELINE.json: SHA-256 của 233 đường dẫn trong ZIP master gốc, lấy trực tiếp từ ZIP, không tính pycache phát sinh khi chạy test.
audit/THAY_DOI.patch: diff so với mã gốc.
audit/DOI_CHIEU_TEP.json: đường dẫn giữ nguyên/đã sửa/thêm mới và mã kiểm tra.
scripts/check_all.py: chạy lại các phép kiểm tra cục bộ.
BUILD_MANIFEST.json: ràng buộc đầu vào build.
DEPLOY_FILES.json: danh mục cho phép đưa mã lên nhánh review.

Tài liệu lịch sử trong docs/archive_guides được giữ để không mất nguồn nhưng không phải hướng dẫn triển khai bản R1. Các cảnh báo mới ở đầu tài liệu sống có ưu tiên hơn lời hứa “sẵn sàng LIVE” hoặc “rollback 10s” trong nội dung lịch sử.

## 11. Nguồn nền tảng dùng đối chiếu

Google Apps Script Lock: https://developers.google.com/apps-script/reference/lock/lock
Google Apps Script Cache: https://developers.google.com/apps-script/reference/cache/cache
Google Apps Script deployment: https://developers.google.com/apps-script/concepts/deployments
Vercel project configuration: https://vercel.com/docs/project-configuration

Các kết luận về lỗi ứng dụng dựa vào mã nguồn đầu vào và diff/test kèm gói; tài liệu nền tảng dùng để đối chiếu ngữ nghĩa khóa, cache và triển khai. Không suy diễn quota thực tế, giá AI hoặc trạng thái tài khoản từ tài liệu lịch sử của dự án.
