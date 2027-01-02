# Hướng dẫn triển khai – Quản lý khách hàng Điện mặt trời

App gồm 2 phần:

| Phần | Chạy ở đâu | Làm gì |
|---|---|---|
| `apps-script/Code.gs` | Google Apps Script (gắn với 1 Google Sheet) | Lưu dữ liệu vào Sheet, gửi mã đăng nhập qua Gmail, kiểm tra quyền |
| `public/` | Vercel (tự cập nhật mỗi khi sửa trên GitHub) | Giao diện cho nhân viên dùng trên điện thoại và máy tính |

---

## Bước 1 – Cài phần máy chủ (Google Apps Script)

1. Tạo một Google Sheet mới, mở **Tiện ích mở rộng → Apps Script**.
2. Xóa hết nội dung file `Mã.gs`, rồi dán toàn bộ nội dung file **`apps-script/Code.gs`**. Bấm 💾 Lưu.
   *(Nếu trước đây bạn đã dán file `Index.html` thì cứ để nguyên. File này chỉ là giao diện dự phòng.)*
3. Chọn hàm **setup** rồi bấm **▶ Chạy**, sau đó cấp quyền: **Xem xét quyền → chọn Gmail → Nâng cao → Đi tới … → Cho phép**.
4. Vào **Triển khai → Tùy chọn triển khai mới → ⚙️ Ứng dụng web**:
   - *Thực thi dưới dạng*: **Tôi**
   - *Người có quyền truy cập*: **Bất kỳ ai** ⚠️ Bắt buộc chọn đúng mục này. Nếu chọn "Bất kỳ ai có tài khoản Google" thì giao diện Vercel sẽ không kết nối được.
5. Bấm **Triển khai** và sao chép **URL ứng dụng web** (dạng `https://script.google.com/macros/s/.../exec`).
6. Kiểm tra: dán URL vào trình duyệt, thêm `?ping=1` vào cuối rồi Enter. Thấy chữ `"ok":true` là API đã chạy.

## Bước 2 – Dán link API vào GitHub

1. Mở repo trên GitHub, vào file **`public/config.js`** và bấm ✏️ (Edit).
2. Dán link vào giữa hai dấu nháy: `API_URL: 'https://script.google.com/macros/s/.../exec'`
3. Bấm **Commit changes**. Khoảng 30 giây sau, Vercel tự cập nhật.

## Bước 3 – Dùng app

- Mở link Vercel (dạng `https://solarsonglam-khach-hang.vercel.app`).
- Đăng nhập bằng Gmail đã chạy `setup` (đó là quản trị viên đầu tiên). Mã 6 số sẽ được gửi về Gmail.
- Vào tab **⚙️ Quản trị** để thêm Gmail của nhân viên.
- Trên điện thoại: mở link bằng Chrome (Android) hoặc Safari (iPhone), rồi chọn **Thêm vào màn hình chính** để dùng như một app.

---

## Khi cần sửa / nâng cấp

- **Sửa giao diện** (file trong `public/`): sửa trên GitHub rồi commit. Vercel tự cập nhật.
- **Sửa `Code.gs`**: dán code mới vào Apps Script, rồi chọn **Triển khai → Quản lý triển khai → ✏️ → Phiên bản: Phiên bản mới → Triển khai**. Làm như vậy thì link API giữ nguyên, không phải sửa `config.js`.
- **Danh mục** (giai đoạn, nguồn khách, lý do từ chối, tên công ty…): sửa trong sheet **CauHinh**.

## Lưu ý

- Gmail cá nhân gửi được khoảng 100 email/ngày qua script. Mỗi lần đăng nhập tốn 1 email, đăng nhập được giữ 30 ngày.
- Link API nằm công khai trong `config.js` cũng không sao: mọi thao tác đều cần mã OTP gửi về Gmail có trong danh sách được phép.
- Không đổi tên các sheet và tên cột ở hàng 1.
- Chỉ chia sẻ file Google Sheet gốc cho quản lý.

## Ảnh & file PDF của khách (Google Drive)
- Mỗi khách: **ảnh không giới hạn** (mỗi lần thêm tối đa **50 ảnh**) + **30 video** (mỗi video ≤ 90 giây, ≤ 100 MB) + **5 file PDF** (mỗi file ≤ 20 MB). Mỗi file đặt được tên / nội dung (bấm dòng tên dưới ảnh/video, hoặc nút ✏️ ở file PDF). Ảnh được nén trên điện thoại (cạnh dài 1600px) trước khi gửi.
- File nằm trong thư mục Drive **"Solar Sông Lam – Tệp khách hàng"** của tài khoản chạy Apps Script, mỗi khách 1 thư mục con. Danh sách file ở sheet **TepDinhKem**.
- Thay / xóa file, xóa khách → file vào **Thùng rác Google Drive**, Google tự xóa hẳn sau 30 ngày (khôi phục được trong thời gian đó).
- Lần đầu bật tính năng: dán Code.gs mới → chọn hàm **setupFiles** → bấm **Chạy** → **Cho phép** quyền Google Drive → rồi **Triển khai → Quản lý bản triển khai → ✏️ → Phiên bản mới → Triển khai**.
- Đổi tên hoặc thêm loại ảnh / video / PDF (vd thêm "Bản vẽ"): sửa dòng `NhomAnh`, `NhomVideo`, `NhomPDF` trong sheet **CauHinh** (cách nhau bằng dấu `;`).

### Video
- **Quay ngay trong app**: camera sau, 720p, tự dừng ở 90 giây, ~10 MB/phút. Xem lại trước khi lưu.
- **Chọn video có sẵn**: MP4 / MOV / WebM, tối đa 100 MB và 90 giây (video từ app camera của điện thoại thường rất nặng — nên quay trong app).
- File > 8 MB được lưu qua Drive API (không giải mã trong bộ nhớ Apps Script); mở video/PDF lớn được tải từng phần 6 MB.
- Sau khi dán Code.gs mới: chạy **setupFiles** một lần — nhật ký sẽ báo "✅ Tải file lớn … hoạt động".

## Thư viện (tài liệu đào tạo / tư vấn bán hàng)
- Mục **📚 Thư viện**: mọi người xem, tải về và **📤 Gửi cho khách** (Zalo, Messenger… qua bảng chia sẻ của điện thoại). Chỉ **Quản trị** được thêm / sửa / ghim / xóa.
- Loại tài liệu: ảnh (≤5 MB/ảnh, chọn nhiều ảnh cùng lúc), video (≤100 MB, **không giới hạn thời lượng**, chọn file hoặc quay ngay), PDF (≤20 MB), liên kết (YouTube phát ngay trong app; Google Drive, website mở tab mới).
- Video dài / nặng hơn 100 MB: đưa lên YouTube (chế độ "Không công khai") hoặc Google Drive rồi thêm dạng **Liên kết**.
- File lưu trong thư mục Drive **"Solar Sông Lam – Thư viện"**, mỗi danh mục một thư mục con. Danh sách nằm ở sheet **ThuVien** (tự tạo).
- Sửa danh mục ở sheet **CauHinh**, dòng **DanhMucThuVien** (các mục cách nhau bằng dấu `;`).
- Trên điện thoại: **Báo cáo** và **Quản trị** nằm trong nút **☰ Khác** ở thanh dưới.

## Lưu trữ dữ liệu cũ
- **Quản trị → 🗄️ Lưu trữ dữ liệu cũ**: chuyển khách cũ sang file Google Sheet riêng **"Solar Sông Lam – Lưu trữ"** (tự tạo trong Drive của bạn), kèm toàn bộ ghi chép và danh sách tệp. Ảnh / PDF / video vẫn nằm nguyên trên Drive.
- Điều kiện mặc định: khách ở giai đoạn **Tạm hoãn** hoặc **Từ chối**, **12 tháng** không có cập nhật, không còn lịch hẹn sắp tới. Sửa trong sheet **CauHinh**: dòng **LuuTruGiaiDoan** (muốn lưu trữ cả khách đã xong thì thêm `;Đã bàn giao`) và **LuuTruSauThang**.
- **Báo cáo không đổi số**: sheet **ThongKeLuuTru** giữ vài cột của khách đã lưu trữ để Báo cáo vẫn tính đủ.
- **Khôi phục**: Quản trị → "Xem / khôi phục khách đã lưu trữ" → ↩️ Khôi phục. Khách về lại kèm toàn bộ ghi chép.
- **Tự động hằng tháng**: tích ô "Tự lưu trữ hằng tháng" (chạy 2 giờ sáng ngày 1). Lần đầu bật, Google có thể hỏi quyền chạy theo lịch — bấm cho phép.

## Dùng khi mất sóng
- App mở được khi mất mạng (sau khi đã mở ít nhất 1 lần có mạng). Vẫn xem khách, thêm / sửa khách và ghi chép được; các thay đổi nằm trong hàng chờ trên máy và **tự gửi khi có mạng** (đóng app rồi mở lại vẫn còn).
- Dải báo phía dưới màn hình cho biết đang mất mạng và còn bao nhiêu thay đổi chờ gửi.
- Ảnh, video, PDF, Thư viện và bản đồ vệ tinh vẫn cần có mạng.

## Ảnh, video & tài liệu — thao tác nhanh
- Khách chưa có file: chỉ hiện 1 hàng nút **📷 Thêm ảnh · 🎥 Quay / thêm video · 📄 Thêm file PDF**.
- Trên máy tính: **kéo thả** ảnh / video / PDF vào khung, hoặc **dán ảnh bằng Ctrl+V** (ảnh chụp màn hình, ảnh copy từ Zalo PC).
- Khi xem ảnh: nút **↻ 90°** xoay ảnh (mỗi lần 90°). Xoay xong có nút **💾 Lưu ảnh đã xoay** để lưu hẳn hướng mới (ảnh cũ vào Thùng rác Drive); không bấm lưu thì chỉ xoay để xem.
- Khi xem ảnh / video: bấm **‹ ›**, phím **← →** hoặc **vuốt ngang** để sang file khác; nút **📤 Gửi cho khách** gửi thẳng qua Zalo, Messenger… (máy tính không hỗ trợ thì tải file về).

## Máy ảnh trong app (điện thoại)
- Trên điện thoại, mục "Ảnh, video & tài liệu" có nút **📷 Mở máy ảnh**: một màn hình dùng cho cả chụp ảnh và quay video (gạt **ẢNH | VIDEO** ở dưới).
- Chụp liên tục nhiều ảnh (tối đa 50 ảnh / lượt), ảnh vừa chụp hiện ở dải nhỏ phía dưới — chạm vào để xem hoặc xóa. Video tối đa 90 giây, mỗi khách tối đa 30 video.
- Bấm **Xong (N)** là lưu luôn: ảnh và video tự xếp vào loại **"Mái nhà / mặt bằng"** (đổi loại sau bằng nút ✏️ nếu cần).
- Đóng (✕, Esc, nút BACK) khi còn ảnh chưa lưu thì app hỏi lại trước khi bỏ.
- 🔄 đổi camera trước/sau; 🔦 đèn pin (chỉ hiện trên máy hỗ trợ).
- Nếu điện thoại không cho mở máy ảnh trong app (chưa cấp quyền, mở trong Zalo/Facebook…), app hiện nút dùng máy ảnh của điện thoại như cũ.
- Trên máy tính giữ nguyên cách cũ (chọn file, kéo thả, dán ảnh).

## Mở video nhanh hơn
- Video lớn được chia thành 3 phần tải **cùng lúc** (trước đây tải lần lượt) → lần mở đầu nhanh hơn khoảng 2–3 lần.
- **Tải trước khi dùng Wi-Fi**: mở hồ sơ khách là app tự tải sẵn 2 video mới nhất; đang xem ảnh / video thì tải sẵn file kế tiếp → bấm xem hoặc vuốt sang là mở ngay.
- Dùng 4G, bật "Tiết kiệm dữ liệu", hoặc trình duyệt không cho biết loại mạng (iPhone) thì **không** tải trước.
- File đã xem / đã tải sẵn được giữ trên máy (tối đa ~200 MB), mở lại không phải tải.

## Kiểu xem danh sách khách
- Mục **Khách hàng** có 3 kiểu xem: **▦ Thẻ** (như cũ), **▥ Giai đoạn** (bảng cột theo giai đoạn, đầu cột có số khách + tổng kWp) và **☰ Bảng** (chỉ trên máy tính).
- Bảng giai đoạn trên máy tính: **kéo thẻ khách sang cột khác** → mở hộp "Chuyển giai đoạn" đã chọn sẵn giai đoạn mới (vẫn ghi chú / hẹn tiếp / lý do từ chối như thường). Điện thoại: vuốt ngang giữa các cột.
- Dạng bảng: bấm tiêu đề cột để sắp xếp (bấm lần nữa đảo chiều), **⚙️ Chọn cột** để thêm / bớt cột (app nhớ lựa chọn).
- **Bộ lọc nhanh** 1 chạm: ⏰ Quá hẹn · 💤 Chưa chăm sóc 14 ngày · ✍️ Sắp ký (2 giai đoạn ngay trước giai đoạn chốt) · 🆕 Mới 7 ngày · 🔧 Đến hạn bảo trì. Bấm lại để bỏ lọc.

## Hoạt động gần đây
- Màn **Hôm nay → 🕘 Hoạt động**: dòng thời gian chung của mọi khách (ghi chăm sóc, chuyển giai đoạn, bảo trì, ảnh/file do Kỹ thuật thêm…), lọc theo Hôm nay / 7 ngày / 30 ngày, theo loại và theo nhân viên. Bấm vào dòng để mở khách.

## Khách gần tôi
- Mục **Bản đồ → 🧭 Khách gần tôi**: app lấy vị trí điện thoại, liệt kê 30 khách gần nhất kèm khoảng cách, nút 📞 gọi và 🧭 chỉ đường (Google Maps). Chỉ tính khách đã lưu vị trí.

## 🎤 Nói để ghi
- Ô nội dung khi **Ghi chăm sóc / Chuyển giai đoạn / Ghi bảo trì** và ô **Ghi chú** của khách có nút 🎤: bấm rồi nói tiếng Việt, chữ tự hiện vào ô; bấm ⏹ để dừng. Cần có mạng và cho phép dùng micro. Chạy tốt trên Chrome (Android, máy tính); iPhone tùy phiên bản iOS. Trình duyệt không hỗ trợ thì không hiện nút.

## Bảo trì định kỳ sau bàn giao
- Khi khách chuyển sang giai đoạn **Đã bàn giao**, app tự đặt **Bảo trì lần tới = hôm nay + 6 tháng**.
- Hồ sơ khách đã bàn giao có hộp **🔧 Bảo trì lần tới** và nút **🔧 Ghi bảo trì** (ghi đã làm gì) → lưu xong lịch bảo trì tự lùi thêm 6 tháng.
- Lịch bảo trì hiện ở **Hôm nay** (mục "🔧 Đến hạn bảo trì" khi còn ≤ 7 ngày hoặc đã quá hạn), trong **Lịch hẹn** (biểu tượng 🔧) và bộ lọc nhanh. Sửa tay ngày bảo trì trong form khách (ô hiện khi giai đoạn là bàn giao).
- Cấu hình trong sheet **CauHinh**: `GiaiDoanBanGiao` (mặc định "Đã bàn giao"), `BaoTriSauThang` (mặc định 6; đặt 0 để tắt).
- Lần đầu quản trị mở app sau khi cập nhật, khách đã bàn giao từ trước được tự điền ngày bảo trì (từ lần bảo trì cuối hoặc ngày bàn giao trong lịch sử).
- Lưu ý: file ảnh/video/PDF của khách "Đã bàn giao" vẫn tự xóa sau 30 ngày như cấu hình cũ; lịch bảo trì và lịch sử không bị ảnh hưởng.

## Thư viện: 1 mục chứa nhiều ảnh / video
- **＋ Thêm tài liệu → Loại "Ảnh / video"**: chọn được nhiều ảnh và video cùng lúc (tối đa 50 file / lần), tất cả nằm chung trong **1 mục** (trước đây mỗi ảnh thành 1 mục riêng).
- Thẻ thư viện hiện ảnh bìa và số file (vd "🖼️ 6 · 🎥 2"). Mở mục → lưới ảnh nhỏ; bấm 1 ảnh để xem lớn, ‹ › / phím ← → / vuốt ngang để sang ảnh khác, **← Cả bộ** (hoặc nút BACK, Esc) để quay lại lưới.
- Gửi cho khách: **ấn giữ 1 ảnh** (khoảng nửa giây) để bật chọn nhiều → chạm thêm các ảnh / video muốn gửi (hoặc **Chọn tất cả**) → **📤 Gửi N file cho khách**: mở bảng chia sẻ 1 lần (Zalo nhận nhiều ảnh cùng lúc). Gửi 1 ảnh: mở ảnh rồi bấm **📤 Gửi ảnh này**.
- Quản trị: **➕ Thêm ảnh / video** vào mục bất cứ lúc nào; khi xem 1 ảnh có **⭐ Làm ảnh bìa** và **🗑️ Xóa file này**; **🗑️ Xóa cả mục** xóa hết file trong mục (file vào Thùng rác Drive, 30 ngày sau tự xóa hẳn).
- Mục 1 ảnh / 1 video có từ trước: mở ra bấm **➕ Thêm ảnh / video vào mục này** → tự chuyển thành bộ, ảnh cũ là ảnh đầu tiên.
- Dữ liệu: danh sách file trong từng mục nằm ở sheet **ThuVienTep** (app tự tạo).

## Thư viện: thêm file PDF vào mục
- Một mục thư viện giờ chứa được **ảnh, video và PDF** lẫn nhau. Khi thêm tài liệu mới, chọn loại **"🖼️ Ảnh / video / PDF"** rồi chọn nhiều file cùng lúc; hoặc mở mục có sẵn → **➕ Thêm ảnh / video / PDF**.
- Mỗi PDF tối đa 20 MB. Ô PDF trong mục hiện 📄 kèm tên file; bấm vào để mở, gửi khách, tải về hoặc xóa. Ấn giữ để chọn nhiều file (cả PDF) gửi khách một lần.
- Loại **"📄 Chỉ 1 file PDF"** vẫn dùng được như trước; mục PDF đơn cũng thêm được file khác (tự thành một bộ).
- **Cần dán Code.gs mới và triển khai phiên bản mới.**

## Gửi vị trí khách qua Zalo
- Khách đã có vị trí: trang chi tiết có nút **📤 Gửi vị trí** (cạnh nút Bản đồ); trên Bản đồ, bấm chấm khách cũng có nút này.
- Điện thoại: mở bảng chia sẻ → chọn **Zalo** → chọn người / nhóm. Máy tính: app chép sẵn nội dung, mở Zalo và dán (Ctrl+V).
- Nội dung gửi: tên khách, số điện thoại, địa chỉ và liên kết Google Maps — người nhận bấm là mở đúng điểm, chỉ đường được.
- Vai trò Kỹ thuật cũng dùng được nút này.

## Video đến 100 MB (khách hàng và thư viện)
- Mỗi video tối đa **100 MB** (trước 30 MB). Video khách vẫn tối đa 90 giây; video thư viện không giới hạn thời lượng.
- Video trên 8 MB được gửi **từng đoạn 8 MB** thẳng vào Google Drive, ô video hiện % đang tải. Rớt mạng một đoạn thì app tự gửi lại đoạn đó, không phải gửi lại từ đầu.
- File đang tải dở nằm tạm trong thư mục **"_Đang tải lên"** (trong thư mục tệp khách hàng); tải xong tự chuyển vào thư mục khách / thư viện. File bỏ ngang quá 1 ngày được tự dọn vào Thùng rác mỗi đêm.
- Ảnh không đổi: chọn ảnh nặng bao nhiêu cũng được, app tự nén trước khi gửi. PDF vẫn tối đa 20 MB.
- Tải trước khi có Wi-Fi chỉ áp dụng cho video ≤ 30 MB (video lớn mở ra mới tải, để không tốn bộ nhớ máy).
- **Cần dán Code.gs mới và triển khai phiên bản mới** (lệnh mới upStart / upChunk).

## Máy ảnh trong app — phóng to bằng 2 ngón tay
- Mở / chụm 2 ngón tay trên khung máy ảnh để phóng to / thu nhỏ, dùng được cả khi chụp ảnh và khi đang quay video.
- Nút mức zoom (1× / 2,5×…) phía trên dải ảnh: đang 1× bấm lên 2×, đang phóng to bấm về 1×.
- Android (Chrome): dùng zoom của ống kính, tối đa theo máy (đến 10×), ảnh và video nét.
- iPhone / máy không hỗ trợ zoom ống kính: phóng to số tối đa 4× — ảnh, video lưu đúng phần đang thấy trên màn hình.

## Ảnh, video & tài liệu của khách — thao tác nhanh
- **Một nút "＋ Thêm ảnh / video / PDF"** thay cho các ô thêm rải rác: 📷 Chụp / quay (máy ảnh trong app, điện thoại) · 🖼️ Chọn ảnh / video từ máy (chọn lẫn nhiều file) · 📄 File PDF.
- Chọn ảnh / video từ máy là **tải luôn**, tự vào loại **"Mái nhà / mặt bằng"** (không hỏi loại trước). Đổi loại sau khi cần.
- **Điện thoại**: ô ảnh gọn — không còn nút 🔄 / 🗑️ trên từng ô, tên chỉ để xem; lưới **4 ô một hàng**. (Máy tính giữ nguyên nút trên ô.)
- **Khi xem 1 ảnh / video / PDF**: thanh nút 📤 Gửi · ✏️ Đổi tên · 🏷️ Đổi loại · 🔄 Thay file · 🗑️ Xóa. Điện thoại: **vuốt xuống** trên ảnh để đóng.
- **Chọn nhiều** (ấn giữ 1 file): thanh dưới có 📤 Gửi · ⬇️ Tải về · 🏷️ Đổi loại (các file cùng kiểu) · 🗑️ Xóa · Tất cả · Hủy.

## Gửi nhiều ảnh / video / PDF của khách cùng lúc
- Trong hồ sơ khách, mục "Ảnh, video & tài liệu": **ấn giữ 1 ảnh, video hoặc PDF** (khoảng nửa giây) để bật chọn nhiều → chạm thêm các file muốn gửi → **📤 Gửi N file cho khách**: mở bảng chia sẻ 1 lần (Zalo, Messenger nhận nhiều file cùng lúc).
- Có **Chọn tất cả** và **Hủy**; nút BACK / Esc cũng thoát chế độ chọn. Chạm nhanh 1 file vẫn mở xem như cũ.
- Máy tính không gửi trực tiếp được thì app tải các file về máy.

## Thư viện mở nhanh hơn
- Máy chủ đọc **nhiều ảnh nhỏ cùng lúc** (song song) thay vì lần lượt — áp dụng cho ảnh bìa Thư viện, lưới ảnh trong mục và ảnh của khách.
- Lưới ảnh của mỗi mục đã mở được **nhớ trên máy**: mở lại (kể cả sau khi tắt app) hiện ngay; app chỉ hỏi lại máy chủ ở nền khi Thư viện có thay đổi.
- Bấm vào ảnh / video: hiện ngay **ảnh nhỏ phóng to (hơi mờ)** kèm %, tải xong tự chuyển sang ảnh nét.
- **Dùng Wi-Fi**: vào Thư viện là app tự tải sẵn lưới ảnh của **20 mục đầu** (theo thứ tự đang hiển thị). Dùng 4G / iPhone thì không tải trước.

## Phóng to ảnh bằng ngón tay (điện thoại)
- Khi xem ảnh (ảnh của khách hoặc trong Thư viện): **mở / chụm 2 ngón** để phóng to / thu nhỏ, chỗ giữa 2 ngón đứng yên; **chạm 2 lần** để phóng ×2,5 tại chỗ chạm, chạm 2 lần nữa để về vừa khung. Đã phóng to thì dùng 1 ngón để kéo xem; chưa phóng thì vuốt ngang để sang ảnh khác như cũ.

## Dung lượng Google Drive
- Ảnh / video / PDF lưu trong Drive của tài khoản Google chạy Apps Script. Gmail miễn phí có **15 GB** dùng chung Gmail + Drive + Google Photos.
- **Quản trị → 💾 Dung lượng Google Drive**: mức đã dùng, phần của app, 10 khách tốn dung lượng nhất. Trên **80%** app báo đỏ ở Quản trị và ở màn Hôm nay của Quản trị.

## Vai trò Kỹ thuật
- 3 vai trò: **Quản trị** · **Kỹ thuật** · **Nhân viên**. Chọn ở Quản trị → Người dùng, hoặc cột **VaiTro** trong sheet NguoiDung.
- **Kỹ thuật**: xem toàn bộ khách (danh sách, chi tiết, lịch sử, bản đồ) nhưng **không** thêm / sửa / xóa khách, không ghi chăm sóc, không chuyển giai đoạn; **được thêm ảnh / video / PDF** cho mọi khách; chỉ đổi tên / thay / xóa file do mình tải lên; xem Thư viện; không xem Báo cáo; không được giao phụ trách khách.
- Mỗi lượt Kỹ thuật thêm file, lịch sử khách tự có 1 dòng, ví dụ "📎 Kỹ thuật A (Kỹ thuật) đã thêm 3 ảnh".
- Máy chủ (Code.gs) tự chặn mọi thao tác ngoài các quyền trên.

## Khách có nhiều ảnh
- Mở khách thấy **12 ảnh mới nhất**; bấm **"Xem tất cả N ảnh"** để hiện hết. Ảnh nhỏ tải dần khi cuộn tới và được lưu trên máy.
- Nút lọc theo loại ảnh (Mái nhà, Hóa đơn…) hiện phía trên lưới khi khách có từ 2 loại trở lên.
- Chọn nhiều ảnh: app gửi tối đa 3 ảnh cùng lúc, còn lại xếp hàng; mất mạng giữa chừng ảnh chờ ("⏸ Chờ mạng") và tự gửi tiếp khi có mạng (giữ app mở).

## Tự xóa file của khách đã xong / từ chối
- Khách ở giai đoạn **Từ chối** hoặc **Đã bàn giao** quá **30 ngày**: mỗi đêm (1 giờ sáng) máy chủ tự chuyển **toàn bộ ảnh, video, PDF** của khách vào Thùng rác Google Drive (mất hẳn sau 30 ngày). Gồm cả khách đã lưu trữ.
- Ngày tính từ lúc khách chuyển sang giai đoạn đó (theo lịch sử chăm sóc). Khách chuyển sang giai đoạn khác trước hạn thì không bị xóa.
- Mỗi khách bị xóa file có 1 dòng lịch sử, vd "🗑️ Đã xóa 12 ảnh, 2 file PDF (khách ở giai đoạn Từ chối từ 2026-11-01)".
- Trong app: mục ảnh của khách báo ngày file sẽ tự xóa; khi chuyển giai đoạn sang Từ chối / Đã bàn giao có cảnh báo số file sẽ bị xóa.
- **Quản trị → 🗑️ Tự xóa file…**: xem số khách / file đã quá hạn và chưa đủ hạn, nút **Xóa ngay** (kể cả khách chưa đủ 30 ngày) có hộp xác nhận.
- Đổi điều kiện ở sheet **CauHinh**: **XoaFileKhiGiaiDoan** (để trống = tắt) và **XoaFileSauNgay**. Lịch chạy mỗi đêm tự cài khi chạy setupFiles hoặc khi Quản trị mở trang Quản trị.
