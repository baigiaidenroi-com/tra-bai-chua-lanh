# HƯỚNG DẪN S16 AUDIT R1 — TỪ TẢI ZIP ĐẾN NGHIỆM THU

Phiên bản: V16.15.9-AUDIT-R1 · Ngày bàn giao: 26/12/2026
Trạng thái: BẢN ỨNG VIÊN NGHIỆM THU SANDBOX — CHƯA PHÊ DUYỆT LIVE.

## 0. Đọc trước khi thao tác

Gói này chứa toàn bộ mã ứng dụng, không phải một bản vá rời. Cấu trúc gốc vẫn là backend/*.gs, frontend/, assets/, docs/, scripts/, index.html và sandbox.html. Không có tầng backend/AppsScript/.

Đây là gói được tái tạo trong lần xử lý hiện tại. Các liên kết bàn giao lỗi ở câu trả lời trước không phải bằng chứng có một bản vá hoàn chỉnh. Chỉ dùng tên ZIP và checksum đi kèm lần bàn giao này.

Không có mã nguồn nào được tự đẩy lên GitHub, Vercel hoặc Google Apps Script của thầy. Không có dữ liệu học sinh thật nào được sử dụng trong kiểm thử. Kết quả kiểm thử cục bộ không thay thế nghiệm thu với dịch vụ thật.

Không bấm chức năng xóa dữ liệu, Clean Slate, di trú, dọn file trùng hoặc khôi phục checkpoint để “thử cho chạy”. Đọc toàn bộ mục sao lưu và môi trường trước.

## 1. Tải và giải nén

Tải S16_AUDIT_R1_FULL.zip từ tin nhắn bàn giao mới. Mở trang tải xuống của trình duyệt để xác nhận tải xong. Trên Windows, nhấn chuột phải vào ZIP → Extract All / Giải nén tất cả. Không chạy BAT khi vẫn đang xem bên trong ZIP.

Trong thư mục đã giải nén phải thấy ngay backend/, frontend/, assets/, index.html, sandbox.html và BAT_DAU_TAI_DAY.md. ZIP không có một lớp thư mục dự án lồng bên trong. Windows có thể tự tạo một thư mục ngoài mang tên ZIP; đó là bình thường.

Chưa chép đè ứng dụng đang hoạt động ở bước này. Hãy dùng thư mục giải nén như bản làm việc mới. Ví dụ:
D:\S16_AUDIT_R1\
D:\S16_BACKUP_TRUOC_AUDIT\

Muốn kiểm tra ZIP có bị hỏng khi tải hay không, mở PowerShell trong thư mục tải xuống:
Get-FileHash .\S16_AUDIT_R1_FULL.zip -Algorithm SHA256
Đối chiếu toàn bộ giá trị với S16_SHA256.txt được gửi cùng lần bàn giao. SHA-256 xác nhận nội dung trùng khớp, không phải chứng nhận rằng phần mềm hết lỗi.

Nếu liên kết mới vẫn báo lỗi tải, giữ nguyên app cũ và báo chính xác tên tệp lỗi. Không thay ZIP đã vá bằng ZIP nguồn cũ rồi triển khai. Tệp hướng dẫn TXT được cung cấp rời để thầy đọc mà không cần giải nén ZIP lớn.

## 2. Những thay đổi thầy sẽ nhìn thấy

Đăng nhập học sinh cần “Mã đăng nhập riêng do thầy cấp”; chỉ nhập ID học sinh không đủ. PIN phụ huynh là một mã khác. PIN 123, PIN rỗng và PIN dùng chung không còn được chấp nhận.

T1, T2 và T11 là tài khoản thử/quản trị, cần quyền Admin. Không đưa mật khẩu Admin cho học sinh để giải quyết lỗi đăng nhập.

Khi nộp bài, máy chủ kiểm tra đề đã cấp, chủ tài khoản và câu trả lời. Trình duyệt không được tự quyết định số câu đúng, số câu hoặc phần thưởng bằng cách sửa payload. Tuy nhiên, đáp án vẫn có thể hiện trên máy học sinh phục vụ việc học; đây không phải hệ thống chống gian lận tuyệt đối.

Các nút promote/rollback HTML cũ bị chặn. Chức năng kiểm tra trước phát hành không tự chuyển thành “sẵn sàng LIVE” sau một nhãn PASS.

Ảnh nộp phạt mới không còn chủ động mở quyền công khai bằng liên kết. AI chỉ đề xuất, thầy phải xem ảnh và quyết định thủ công. Ảnh cũ đã công khai không tự được thu hồi quyền bởi bản vá.

## 3. Sao lưu bốn lớp trước khi cập nhật

Lớp mã nguồn: sao chép nguyên thư mục app hiện tại, kể cả .git nếu có. Ghi lại commit đang chạy trên Vercel. Không chỉnh sửa bản sao này.

Lớp Apps Script: lưu nội dung tất cả các tệp GS, appsscript.json hiện hữu, phiên bản deployment đang phục vụ /exec, Script ID và URL /exec cũ. Chụp hoặc ghi lại cấu hình người thực thi và người được truy cập. Ghi lại toàn bộ trigger và múi giờ. ZIP nguồn không chứa cấu hình triển khai thật của tài khoản thầy.

Lớp dữ liệu: sao lưu Master Brain và từng Sheet trong Fleet_Registry, không chỉ bảng Students. Cần đủ Students, VocabBank, Config_LichHoc, Logs, Ledger, Events, các bảng Master liên quan và bảng lỗi nếu có. Giữ nguyên quan hệ ID với bản sao.

Lớp bí mật và Drive: sao lưu Script Properties vào nơi riêng tư; sao lưu các file Drive JSON Vault, ảnh và checkpoint được Sheet tham chiếu. Bản sao Sheet không tự sao chép nội dung các file Drive được trỏ bằng ID.

Không đưa bản sao dữ liệu học sinh, mật khẩu, PIN, Script Properties, GitHub token hoặc khóa AI vào repo. Không gửi ảnh chụp màn hình có khóa bí mật vào nhóm lớp.

## 4. Chuẩn bị máy Windows

Cần Python 3.10 trở lên, Node.js 22 trở lên và Git. Cài từ nhà phát hành chính thức; đóng rồi mở lại cửa sổ lệnh sau khi cài.

Kiểm tra:
py -3 --version
node --version
git --version

Nếu máy không có lệnh py nhưng có python thì các BAT sẽ thử python. Không cần npm install vì package.json không khai báo thư viện npm ngoài.

Git phải đăng nhập bằng cơ chế xác thực Git/Git Credential Manager đang dùng trên máy. Uploader mới không đọc file .s16_gh_config.json và không hỏi thầy dán PAT vào file JSON. Nếu Git yêu cầu xác thực, thực hiện trong cửa sổ đăng nhập chính thức. Không gửi token vào cuộc trò chuyện.

Nếu Git chưa biết danh tính commit, cấu hình tên và email phù hợp trên máy theo hướng dẫn Git. Không dùng tên/email giả trong bộ kiểm thử làm tài khoản của thầy.

Kiểm thử trình duyệt mở rộng trong tests/browser_audit.py dùng Python Playwright và Chromium của môi trường phát triển; đây không phải điều kiện để thầy chạy BAT thông thường. Bộ BAT cục bộ không tự cài thêm trình duyệt.

## 5. Tạo SANDBOX thật sự cách ly

Tên sandbox.html chỉ chọn chế độ giao diện. Nó không biến dữ liệu thật thành dữ liệu giả.

Tạo bản sao Master Brain và các Sheet thử nghiệm. Dùng một dự án GAS thử nghiệm riêng gắn với Master thử nghiệm. Dừng trigger trên dự án thử trước khi dán mã. Kiểm tra Fleet_Registry: các Sheet_ID và Sheet_URL phải trỏ đến bản sao, không trỏ lại kho thật.

Tạo một thư mục Drive thử nghiệm riêng. Trong bản GAS thử, đặt S16_META.rootFolderName thành tên riêng cho thử nghiệm; không để cơ chế tìm theo tên chọn thư mục Drive đang vận hành. Rà cả file JSON Vault được tham chiếu từ những ô dữ liệu: muốn cách ly hoàn toàn phải sao chép và cập nhật tham chiếu, hoặc dùng dữ liệu thử mới không chứa tham chiếu thật. Không sửa các file JSON Vault gốc.

S16_MASTER_SS_ID của dự án thử phải là Master thử. Không sao chép nguyên Script Properties sản xuất rồi để nguyên ID. Không mang token GitHub và khóa AI sản xuất sang thử nghiệm khi chưa cần; dùng khóa thử có hạn mức hoặc tắt chức năng AI trong lúc nghiệm thu luồng chính.

S16_ALLOWED_GRADES mặc định là SANDBOX. Thầy có thể đặt rõ giá trị SANDBOX trong Script Properties. Chưa thêm 6,7,8,9. Giá trị này giới hạn đường định tuyến, nhưng không cách ly Global_Rules hoặc thư mục Drive nếu Master và thư mục vẫn dùng chung.

Bảng Fleet_Registry có trạng thái MAINTENANCE để ngăn học sinh truy cập trong khi bảo trì. Sau khi kiểm tra đúng kho thử, đặt dòng SANDBOX sang PREVIEW hoặc LIVE tùy kịch bản. “LIVE” ở dòng SANDBOX chỉ mở đủ tính năng của kho thử; không được nhầm với phát hành cho học sinh thật.

## 6. Cập nhật GAS: thay đúng tệp, không tạo hàm trùng

Mở Google Sheet Master thử → Extensions / Tiện ích mở rộng → Apps Script. Gói có đủ 31 tệp backend; danh mục GS_CAN_EDIT chỉ gồm các tệp cần thay hoặc thêm so với bản ZIP gốc.

Mở GS_CAN_EDIT/HUONG_DAN_GS_CAN_EDIT.md. Với mỗi tệp thuộc nhóm “thay nội dung”, mở đúng tệp cùng tên trong GAS, chọn toàn bộ nội dung rồi dán nội dung mới. Không dán nối thêm vào cuối.

Với tệp thuộc nhóm “tạo mới”, tạo Script và dùng đúng tên cơ sở của tệp. Trình soạn thảo thường tự hiển thị đuôi .gs. Không tạo tên kiểu 00A_Audit_Security.gs.gs.

Mỗi tệp GS trong GS_CAN_EDIT có một bản .gs.txt giống nội dung để mở bằng Notepad hoặc điện thoại. Bản .gs.txt chỉ phục vụ đọc/copy; không tạo thêm một Script thứ hai từ bản TXT.

Đặc biệt, 01A_Schema_Manager.gs là tệp mới được tách khỏi 01_Schema_And_Ledger.gs. Phải cập nhật cả hai. Nếu tạo tệp mới nhưng giữ nguyên nội dung cũ của 01_Schema_And_Ledger.gs sẽ có định nghĩa trùng.

Không nhập cả backend/ và GS_CAN_EDIT/ vào GAS thành hai bộ. backend/ là bộ nguồn đầy đủ; GS_CAN_EDIT/ là bản sao tiện cập nhật.

Giữ appsscript.json hiện hữu và quyền cần thiết cho ứng dụng. Xác nhận V8 và múi giờ Asia/Ho_Chi_Minh trong Project Settings. Tệp manifest GAS thật không có trong ZIP đầu vào nên không có một bản manifest mới tự suy đoán để ghi đè.

Lưu tất cả tệp, kiểm tra lỗi cú pháp. Chưa chạy các hàm khởi tạo, di trú hoặc dọn dữ liệu hàng loạt.

## 7. Cấp mật khẩu và mã đăng nhập

Tải lại Google Sheet để menu TRẢ BÀI S16 xuất hiện.

Vào mục 3 để đặt mật khẩu Admin mới, tối thiểu 12 ký tự, dùng mật khẩu riêng mạnh. Giữ bí mật. Không cần cung cấp GitHub token cho uploader mới; bỏ trống câu hỏi token legacy. Khóa AI chỉ nhập khi thực sự thử AI và hiểu hạn mức.

Dùng mục 12 “Cấp mã” để cấp mã cho một ID đã có trong Students của kho thử. Nhập khối SANDBOX và ID chính xác. Công cụ sinh riêng mã học sinh và PIN phụ huynh; giao cho đúng người, không đăng chung lên nhóm.

Mã chỉ được hiển thị khi cấp. Máy chủ lưu hash. Quên mã thì cấp lại; việc cấp lại làm phiên cũ của loại mã đó hết hiệu lực. Không khôi phục PIN 123 để làm đường tắt.

Không xóa S16_AUTH_PEPPER_V2. Không tự chép các hash S16_LOGIN_V2_/S16_PARENT_V2_ sang dự án khác mà quên bí mật đi kèm. Dung lượng Properties có giới hạn; công cụ cấp mã có kiểm tra ngưỡng an toàn nhưng chưa phải kho xác thực quy mô lớn.

Chạy mục 13 kiểm tra cấu hình, rồi mục 2 kiểm tra readiness. Các kiểm tra này không tạo điểm hay tiền thử; vẫn không thay thế kiểm thử thực tế và không phê duyệt LIVE.

## 8. Triển khai API GAS thử và cấu hình frontend

Tạo deployment Web App trong dự án GAS thử nghiệm riêng. Chọn quyền truy cập phù hợp với cách ứng dụng được vận hành và chính sách tài khoản. Không đặt Google Sheet hoặc thư mục ảnh ở chế độ công khai chỉ để “sửa lỗi quyền”.

Lấy đúng URL kết thúc bằng /exec. Không dùng link chỉnh sửa Script, link Google Sheet hoặc URL trang Vercel làm API.

Trong thư mục giải nén trên máy, chạy 0_CAU_HINH_SANDBOX.bat. Dán URL /exec thử nghiệm. Chỉ gõ DA_CACH_LY sau khi đã kiểm tra thật các con trỏ Master, Sheet và Drive.

Lệnh này chỉ thay sandbox_api_url trong build-config.json. live_api_url giữ giá trị cũ từ nguồn. Không tự ý thay URL LIVE ở bước thử.

Sau đó chạy 1_KIEM_TRA.bat. Cửa sổ phải kết thúc bằng thông báo ĐẠT cục bộ, CHƯA PHÊ DUYỆT LIVE. Nếu xuất hiện lỗi, dừng lại, giữ nguyên nội dung lỗi để đối chiếu.

Có thể chạy bằng lệnh:
py -3 scripts/check_all.py

Lệnh này biên dịch HTML, kiểm tra đủ tệp và khóa CSS, chạy QA cấu trúc, kiểm tra cú pháp, chạy kiểm thử GAS giả lập, kiểm thử đóng gói và uploader với kho Git cục bộ. Không ghi dữ liệu GAS thật và không đẩy GitHub.

Nếu frontend báo “Backend GAS chưa là bản audit mới”, đó là chốt bảo vệ: URL đang trỏ backend cũ hoặc deployment chưa nâng phiên bản. Không xóa kiểm tra auditProtocol để bỏ qua.

## 9. Đẩy vào GitHub cũ nhưng không tự ghi đè nhánh chính

Chạy 1_CLICK_UP_GITHUB_S16.bat tại thư mục vừa kiểm tra. Không cần chép đè vào thư mục .git cũ để chạy công cụ này.

Công cụ dùng đúng repo baigiaidenroi-com/tra-bai-chua-lanh. Nó chạy lại kiểm tra, clone repo vào một thư mục tạm riêng, so sánh với bản gốc và tạo nhánh audit/s16-r1-... .

Nếu remote có thay đổi khác với cả ZIP gốc lẫn bản vá, công cụ dừng và liệt kê tệp xung đột. Đây là chốt bảo vệ mã mới hơn, không phải lỗi để giải quyết bằng force push. Phải đối chiếu và hợp nhất trước.

Công cụ chỉ sao chép các đường dẫn trong DEPLOY_FILES.json, không quét Downloads, không chọn ZIP mới nhất, không git add toàn bộ thư mục người dùng. Nó không tự xóa tệp remote không nằm trong gói. Những tệp legacy còn trên repo không được đưa vào dist/ trừ khi thuộc bộ HTML/ảnh cho phép.

Kiểm tra repo, tên nhánh và danh sách thay đổi. Gõ DAY_NHANH_REVIEW để xác nhận đẩy nhánh review. Không có thao tác tự merge vào main.

Lần đầu có thể cần đăng nhập Git hoặc cấu hình tên/email commit. Một lần nhấp không có nghĩa bỏ qua các bước xác thực hoặc phê duyệt bắt buộc.

Có chế độ kiểm tra không đẩy:
py -3 scripts/push_review.py --dry-run

## 10. Vercel: dùng project cũ, kiểm tra Preview

Trong project Vercel hiện hữu, giữ liên kết GitHub cũ. Root Directory phải trỏ tới thư mục chứa package.json và vercel.json; không trỏ vào frontend/ vì đó chỉ là module nguồn.

Cấu hình gói là buildCommand: node scripts/build_public.cjs và outputDirectory: dist. Dist chỉ chứa index.html, sandbox.html và 149 ảnh gốc. Backend, tài liệu, test và GS_CAN_EDIT không được phục vụ công khai bởi build này.

Kiểm tra deployment Preview của đúng nhánh và đúng commit. Bản build từ chối HTML cũ chưa được biên dịch lại khi mã hoặc cấu hình đã thay đổi.

Mở URL Preview rồi thêm /sandbox.html?sb=1. Nút SANDBOX giáo viên hiện ra. Chọn SANDBOX, chọn Linh Vệ Sĩ, nhập ID thử và mã riêng vừa cấp.

Không dùng /index.html trên Preview để thử dữ liệu: index.html vẫn được cấu hình URL LIVE cũ cho mục tiêu giữ hệ thống hiện hữu. Chỉ thử /sandbox.html sau khi đã cấu hình API thử. Nếu link Preview mở mặc định index.html, chủ động chuyển sang /sandbox.html?sb=1 trước khi đăng nhập.

Nhãn SANDBOX không đủ để xác minh cách ly: đối chiếu đúng API /exec, build, Master và Sheet thực nhận thao tác.

Chốt production yêu cầu biến môi trường S16_ALLOW_PRODUCTION có giá trị I_HAVE_COMPLETED_S16_ACCEPTANCE. Không đặt biến đó ở bước này. Chốt là một xác nhận vận hành, không tự kiểm tra hay chứng minh toàn bộ điều kiện nghiệm thu.

## 11. Nghiệm thu thực tế trước khi mở LIVE

Làm theo docs/NGHIEM_THU_LIVE.md. Tối thiểu kiểm tra đăng nhập sai/đúng, hết phiên, PIN sai/đúng, phân quyền khác học sinh; Flashcard, L1, làm lại, phục thù; mua, dùng, hoàn vật phẩm, số dư và Sổ Cái; gửi lại cùng giao dịch; hai thiết bị; ảnh riêng tư và duyệt thủ công; checkpoint và khôi phục trên bản sao.

Thử trên Chrome/Edge máy tính, điện thoại và WebView thường dùng. Kiểm tra cả biểu đồ thật khi CDN hoạt động. Bằng chứng trình duyệt trong gói là DOM cục bộ với API giả lập; không chứng minh các môi trường thật này đã đạt.

Ghi lại kết quả, thời gian, commit frontend, deployment GAS, Sheet và người kiểm tra. Không đánh dấu đã đạt một mục chưa chạy.

Đặt trạng thái không phát hành nếu còn IN_DOUBT, HOOK_UNCERTAIN, số dư không khớp, mất ảnh, sai quyền, timeout lặp hoặc chưa phục hồi được bản sao.

## 12. Giữ nguyên link cũ khi phát hành thật

Chỉ thực hiện sau khi nghiệm thu được phê duyệt và có sao lưu mới.

Với GAS sản xuất, cập nhật đúng các tệp, cấu hình và quyền; phối hợp cửa sổ bảo trì. Trigger cần kiểm soát riêng vì sửa mã dự án có thể ảnh hưởng các lần chạy dùng mã hiện hành, không chỉ Web App đã gắn phiên bản.

Để giữ URL /exec cũ: Deploy → Manage deployments → chọn deployment hiện hữu → Edit → chọn New version → Deploy. Không tạo một deployment mới rồi giả định URL vẫn giống cũ. Ghi lại phiên bản cũ và mới.

Cập nhật live_api_url trong build-config.json chỉ khi URL thực sự thay đổi; bình thường giữ URL cũ. Chạy lại check_all.py và đưa commit cập nhật qua nhánh review. Đồng bộ frontend và backend; bản audit mới không tương thích hoàn toàn với API cũ.

Chỉ thêm các khối đã được nghiệm thu vào S16_ALLOWED_GRADES, cấp mã riêng cho học sinh của từng khối, xác minh Fleet_Registry và trạng thái dữ liệu. Không mở tất cả khối vì tiện thao tác.

Sau khi duyệt, cấu hình chốt Production, merge nhánh theo quy trình của repo, kiểm tra deployment đúng commit rồi mới mở cửa cho học sinh. Địa chỉ Vercel cũ được giữ bằng việc dùng lại project/domain hiện hữu, không bằng đổi tên file ZIP.

## 13. Khi giao dịch báo cần đối soát

Dừng tài khoản hoặc kho liên quan bằng quy trình bảo trì. Không đổi requestId/txId để bấm lại, không xóa dòng AUDIT_REQUEST/AUDIT_LEDGER rồi thử mua thêm.

Đối chiếu Events, Ledger, Students.GOLD, INV_JSON, Kho Bạc và nhật ký học tập của đúng giao dịch. Có thể đã ghi một phần dù trình duyệt báo lỗi. Bản vá ưu tiên ngăn tác dụng phụ lặp, không tự giả định mọi phần đã rollback.

Ghi lại quyết định đối soát. Chỉ thực hiện điều chỉnh bù sau khi biết rõ phần nào đã ghi và có sao lưu. Không cung cấp công thức “đặt DONE hết” vì có thể làm sai tiền và mất bằng chứng.

## 14. Checkpoint và quay lui

Checkpoint R1 có định dạng V2, lưu đủ sáu bảng kho, Global_Rules và checksum. Checkpoint cũ chỉ có một phần dữ liệu bị từ chối khôi phục bằng đường mới.

Khôi phục GRADE yêu cầu khối ở MAINTENANCE. Khôi phục RULES/ALL cần bảo trì toàn bộ các khối bị ảnh hưởng. Công cụ tạo bản sao trước khôi phục và thu hồi phiên trước khi ghi. Hoàn tất vẫn giữ MAINTENANCE; thầy phải kiểm tra rồi mở lại.

Checksum không biến nhiều lần ghi Sheet thành một giao dịch nguyên tử. Khi khôi phục lỗi giữa chừng, không tiếp tục cho người dùng ghi dữ liệu. Kiểm tra bản AUTO_PRE_RESTORE và log lỗi.

Checkpoint không sao lưu toàn bộ file Drive Vault/ảnh, Script Properties, trigger hoặc deployment. Cần các bản sao độc lập ở mục 3.

Quay lui phải phối hợp frontend + phiên bản GAS + dữ liệu + mã xác thực. Không chỉ đưa index.html cũ trở lại rồi để backend mới. Không ghi đè dữ liệu mới phát sinh sau sao lưu một cách mù quáng. Chi tiết tại docs/QUAY_LUI.md.

## 15. Các lỗi thường gặp

“py/python/node/git không được nhận diện”: công cụ chưa cài hoặc PATH chưa cập nhật; mở cửa sổ mới sau khi cài.

“Backend GAS chưa là bản audit mới”: dán thiếu GS mới, chưa nâng phiên bản deployment, hoặc API URL vẫn trỏ bản cũ.

“Sai mã đăng nhập hoặc chưa cấp mã”: kiểm tra đúng khối, ID, mã học sinh. PIN phụ huynh không dùng để đăng nhập học sinh.

“Phiên hết hạn”: đăng nhập lại. Cache có thể mất trước thời hạn; không khôi phục token cố định cũ.

“Khối chưa được phép”: kiểm tra S16_ALLOWED_GRADES; không mở khối thật để vượt qua lỗi thử nghiệm.

“Kho có thay đổi ngoài ZIP gốc”: remote có mã khác, cần hợp nhất; không force push.

“HTML chưa đồng bộ”: chạy 1_KIEM_TRA.bat sau khi sửa mã hoặc build-config.json.

“Chưa duyệt LIVE” trong Vercel: build Production đang bị chặn đúng thiết kế. Dùng Preview để nghiệm thu, không tắt chốt chỉ để thấy deployment xanh.

“Ảnh không mở được”: kiểm tra đúng tài khoản giáo viên và quyền Drive. Không chuyển toàn bộ thư mục sang công khai.

“Giao dịch cần đối soát”: làm theo mục 13, không bấm lặp với mã mới.

## 16. Tài liệu nền tảng đối chiếu

Google Apps Script — Create and manage deployments:
https://developers.google.com/apps-script/concepts/deployments

Google Apps Script — Lock:
https://developers.google.com/apps-script/reference/lock/lock

Vercel — Project configuration:
https://vercel.com/docs/project-configuration

Các tài liệu này giải thích nền tảng. Những URL repo, API, tên Sheet và luồng nghiệp vụ của S16 trong hướng dẫn được lấy từ nguồn thầy gửi và các thay đổi cụ thể trong gói này.
