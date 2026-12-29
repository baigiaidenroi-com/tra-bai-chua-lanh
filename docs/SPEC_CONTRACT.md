> **CẬP NHẬT CÓ HIỆU LỰC: AUDIT R1 — 26/12/2026. CHƯA PHÊ DUYỆT LIVE.**
> Phần lịch sử bên dưới được giữ để đối chiếu. Khi mâu thuẫn, ưu tiên hướng dẫn AUDIT R1 và báo cáo kiểm toán.

### Hợp đồng R1
HTTP GET chỉ cho dữ liệu công khai đã lọc, không chứa credentials. HTTP POST có mode và _request cho tương thích nhưng quyền đọc/ghi do máy chủ phân loại. Phản hồi có auditProtocol=2. Phiên Admin/student/parent gắn chủ sở hữu và epoch. beginAssessment trả đề gắn lượt; submit phải dùng đúng lượt và câu trả lời. Không tin correctCount/totalCount của khách. Nhật ký request và Ledger bền chặn lặp và tình trạng chưa rõ. Bộ kiểm thử ở tests/ dùng mock, không thay kiểm thử cloud.

---

# SPEC_CONTRACT — TRẢ BÀI CHỮA LÀNH S16 V9.0 (ĐÃ CHUẨN HÓA SANG /docs/)
> Toàn bộ đặc tả kiến trúc, Schema 10 Tab khóa cứng, luồng dữ liệu và sổ cái kiểm định đã được nâng cấp thành **Hệ 9 Tệp Sống** luôn tự đồng bộ:
- Hiến pháp & Vùng cấm sửa: `GEMINI.md`
- Kiến trúc, Mô hình tư duy & Schema 10 Tab: `docs/ARCHITECTURE.md`
- 6 Dòng chảy dữ liệu sống còn: `docs/FLOWS.md`
- 8 Khóa `ScriptProperties` & Thư viện duyệt: `docs/ENV_AND_DEPS.md`
- Khóa chuẩn Neo-Brutalism (SHA-256): `docs/DESIGN_SYSTEM.md`
- Quyết định kiến trúc & Sổ cái lỗi V1→V9.0: `docs/DECISIONS_AND_BUGS.md`
- Lộ trình HK2 & Bảng kiểm định 9 Cổng: `docs/ROADMAP_CHECKLIST.md`
- Nhật ký thay đổi & Rollback 10 giây: `docs/CHANGELOG_ROLLBACK.md`
- Hồ sơ bàn giao sống (tự cập nhật khi build): `docs/HANDOVER.md`
