/**
 * ============================================================
 *  QUẢN LÝ KHÁCH HÀNG ĐIỆN MẶT TRỜI — Giai đoạn 1
 *  Google Apps Script Web App + Google Sheets
 *
 *  Đăng nhập: bằng Google hoặc mã OTP gửi qua Gmail. Chỉ email có
 *  trong sheet "NguoiDung" (trạng thái "Hoạt động") mới vào được app.
 *
 *  CÀI ĐẶT: xem hướng dẫn kèm theo. Lần đầu chạy hàm setup().
 * ============================================================
 */

// ---------- CẤU HÌNH CỐ ĐỊNH ----------
const SHEET = {
  ARCH_STATS: 'ThongKeLuuTru',
  USERS: 'NguoiDung',
  CUSTOMERS: 'KhachHang',
  LOGS: 'ChamSoc',
  CONFIG: 'CauHinh',
  FILES: 'TepDinhKem',
  LIBRARY: 'ThuVien',
  LIBFILES: 'ThuVienTep'
};

const HEADERS = {
  NguoiDung: ['Email', 'HoTen', 'VaiTro', 'TrangThai', 'NgayTao', 'DangNhapCuoi'],
  KhachHang: [
    'MaKH', 'LoaiKH', 'HoTen', 'TenDoanhNghiep', 'MaSoThue', 'ChucVu',
    'SoDienThoai', 'Zalo', 'Email', 'DiaChi', 'TinhThanh', 'ViDo', 'KinhDo',
    'NguonKhach', 'TienDienThang', 'SanLuongThang_kWh', 'LoaiDien', 'GioHoatDong',
    'LoaiMai', 'DienTichMai_m2', 'CongSuatDuKien_kWp',
    'GiaiDoan', 'LyDoTuChoi', 'NhanVienPhuTrach', 'NgayLienHeTiep', 'GhiChu',
    'NgayTao', 'NguoiTao', 'NgayCapNhat', 'DaXoa',
    'DaTiepNhan', 'NgayGiao', 'NguoiGiao', 'CapNhatMs', 'SoAnh', 'SoPDF', 'TepCapNhat', 'NgayChot', 'SoVideo', 'BaoTriTiep'
  ],
  ChamSoc: ['MaCS', 'MaKH', 'Ngay', 'HinhThuc', 'NoiDung', 'KetQua', 'GiaiDoanSau', 'NgayHenTiep', 'NguoiGhi'],
  ThuVien: ['MaTL', 'TieuDe', 'MoTa', 'DanhMuc', 'Loai', 'MimeType', 'KichThuoc', 'FileId', 'ThumbId', 'Link', 'Ghim', 'NgayTao', 'NguoiTao', 'NgayCapNhat'],
  // Các ảnh / video bên trong 1 mục thư viện dạng bộ (Loai = 'album' ở ThuVien)
  ThuVienTep: ['MaTep', 'MaTL', 'Loai', 'TieuDe', 'MimeType', 'KichThuoc', 'FileId', 'ThumbId', 'ThuTu', 'NgayTao', 'NguoiTao'],
  TepDinhKem: ['MaTep', 'MaKH', 'Loai', 'Nhom', 'TenFile', 'MimeType', 'KichThuoc', 'FileId', 'ThumbId', 'NgayTai', 'NguoiTai', 'TieuDe'],
  CauHinh: ['Khoa', 'GiaTri', 'MoTa']
};

const ROLE_ADMIN = 'Quản trị';
const ROLE_SALE = 'Nhân viên';
// Kỹ thuật: xem toàn bộ khách (không sửa / xóa / ghi chăm sóc), được đính kèm ảnh / video / PDF; không xem Báo cáo, không được phân phụ trách
const ROLE_TECH = 'Kỹ thuật';
const TECH_ACTIONS = ['bootstrap', 'getCustomer', 'listFiles', 'getThumbs', 'getFile', 'getFileChunk', 'uploadFile', 'upStart', 'upChunk', 'deleteFile', 'renameFile', 'setFileGroup', 'noteFiles',
  'listLibrary', 'getLibChunk', 'getLibAlbum', 'resolveMapLink', 'logout'];
/** Quản trị và Kỹ thuật thấy toàn bộ khách; Nhân viên chỉ thấy khách mình phụ trách */
function seesAll_(user) { return user.role === 'admin' || user.role === 'tech'; }
const STATUS_ACTIVE = 'Hoạt động';
const STATUS_LOCKED = 'Khóa';
const TYPE_HOME = 'Hộ gia đình';
const TYPE_BIZ = 'Doanh nghiệp / Nhà xưởng';

const DATE_ONLY_COLS = ['NgayLienHeTiep', 'NgayHenTiep', 'NgayChot', 'BaoTriTiep'];
const TEXT_COLS = ['SoDienThoai', 'Zalo', 'MaSoThue'];
const NUM_COLS = ['ViDo', 'KinhDo', 'TienDienThang', 'SanLuongThang_kWh', 'DienTichMai_m2', 'CongSuatDuKien_kWp'];
const CUSTOMER_EDITABLE = [
  'LoaiKH', 'HoTen', 'TenDoanhNghiep', 'MaSoThue', 'ChucVu', 'SoDienThoai', 'Zalo', 'Email',
  'DiaChi', 'TinhThanh', 'ViDo', 'KinhDo', 'NguonKhach', 'TienDienThang', 'SanLuongThang_kWh',
  'LoaiDien', 'GioHoatDong', 'LoaiMai', 'DienTichMai_m2', 'CongSuatDuKien_kWp',
  'GiaiDoan', 'LyDoTuChoi', 'NgayLienHeTiep', 'GhiChu', 'BaoTriTiep'
];

const DEFAULT_CONFIG = [
  ['TenCongTy', 'Solar Sông Lam', 'Tên hiển thị trên app và trong email mã đăng nhập'],
  ['GiaiDoan', 'Mới tiếp cận;Đã tư vấn;Hẹn khảo sát;Đã khảo sát;Đã gửi báo giá;Đàm phán;Ký hợp đồng;Đang lắp đặt;Đã bàn giao;Tạm hoãn;Từ chối', 'Các giai đoạn bán hàng theo thứ tự, cách nhau bằng dấu ;'],
  ['GiaiDoanThanhCong', 'Ký hợp đồng;Đang lắp đặt;Đã bàn giao', 'Các giai đoạn được tính là ĐÃ CHỐT'],
  ['GiaiDoanKetThuc', 'Đã bàn giao;Từ chối', 'Các giai đoạn không cần nhắc lịch chăm sóc nữa'],
  ['GiaiDoanTuChoi', 'Từ chối', 'Giai đoạn bắt buộc chọn lý do từ chối'],
  ['GiaiDoanBanGiao', 'Đã bàn giao', 'Giai đoạn bàn giao công trình: từ ngày khách vào giai đoạn này, app nhắc bảo trì định kỳ'],
  ['BaoTriSauThang', '6', 'Số tháng giữa 2 lần bảo trì (vệ sinh tấm pin, kiểm tra inverter…). Để 0 = tắt nhắc bảo trì'],
  ['NguonKhach', 'Người quen giới thiệu;Facebook;Zalo;TikTok;Đi thị trường;Website;Khách cũ;Khác', 'Nguồn khách'],
  ['LoaiMai', 'Mái tôn;Mái bê tông;Mái ngói;Mái fibro xi măng;Khung riêng / mặt đất;Khác', 'Loại mái'],
  ['LoaiDien', 'Sinh hoạt 1 pha;Sinh hoạt 3 pha;Kinh doanh;Sản xuất', 'Loại hình sử dụng điện'],
  ['HinhThuc', 'Gọi điện;Nhắn Zalo;Gặp trực tiếp;Khảo sát mái;Gửi báo giá;Khác', 'Hình thức chăm sóc'],
  ['LyDoTuChoi', 'Giá cao;Chưa đủ tài chính;Mái không phù hợp;Đã lắp bên khác;Chưa có nhu cầu;Không liên lạc được;Khác', 'Lý do khách từ chối'],
  ['SoNgayDangNhap', '30', 'Số ngày giữ đăng nhập trên mỗi thiết bị'],
  ['ChuKyDongBo', '10', 'Số giây giữa 2 lần app tự kiểm tra dữ liệu mới khi đang dùng (tối thiểu 5). Để lâu không thao tác app tự hỏi thưa hơn (30 giây, rồi 1 phút)'],
  ['NhomAnh', 'Mái nhà / mặt bằng;Hóa đơn tiền điện;Công tơ / tủ điện;Nghiệm thu / bàn giao;Khác', 'Loại ảnh của khách hàng'],
  ['NhomPDF', 'Báo giá;Hợp đồng;Bản vẽ;Khác', 'Loại tài liệu PDF của khách hàng'],
  ['DanhMucThuVien', 'Đào tạo sản phẩm;Kỹ thuật & lắp đặt;Bảng giá & chính sách;Kịch bản tư vấn;Công trình tiêu biểu;Hồ sơ năng lực;Khác', 'Danh mục của mục Thư viện'],
  ['NhomVideo', 'Hiện trạng công trình;Mái nhà / mặt bằng;Lắp đặt;Nghiệm thu / bàn giao;Khác', 'Loại video của khách hàng'],
  ['LuuTruGiaiDoan', 'Tạm hoãn;Từ chối', 'Lưu trữ dữ liệu cũ: chỉ khách ở các giai đoạn này (cách nhau bằng ;). Muốn lưu trữ cả khách đã xong thì thêm ;Đã bàn giao'],
  ['LuuTruSauThang', '12', 'Lưu trữ dữ liệu cũ: khách không có cập nhật nào trong số tháng này'],
  ['XoaFileKhiGiaiDoan', 'Từ chối;Đã bàn giao', 'Tự xóa ảnh / video / PDF của khách ở các giai đoạn này (cách nhau bằng ;). Để trống = tắt'],
  ['XoaFileSauNgay', '30', 'Khách ở giai đoạn trên quá số ngày này thì máy chủ tự xóa file (chạy mỗi đêm)']
];

// Client ID Google (OAuth "Web application") dùng cho nút "Đăng nhập bằng Google".
// Để trống '' nếu chỉ muốn đăng nhập bằng mã gửi qua Gmail.
const GOOGLE_CLIENT_ID = '108073500053-2ude9nlareujgpu9j1g80u98u3daak11.apps.googleusercontent.com';

const OTP_TTL_SEC = 600;        // mã OTP có hiệu lực 10 phút
const OTP_RESEND_SEC = 60;      // phải đợi 60 giây mới gửi lại
const OTP_MAX_TRIES = 5;        // nhập sai tối đa 5 lần

// ============================================================
//  WEB APP
// ============================================================
/**
 * Mở link Apps Script trực tiếp:
 *  - Thêm ?ping=1 vào cuối link để kiểm tra API (dùng khi cấu hình Vercel).
 *  - Nếu project có file Index.html thì hiện giao diện cũ (dự phòng),
 *    nếu không thì báo API đang chạy.
 */
function doGet(e) {
  if (e && e.parameter && e.parameter.ping) {
    return jsonOut_({ ok: true, app: 'dmt-khach-hang', company: getConfig_().TenCongTy });
  }
  try {
    return HtmlService.createHtmlOutputFromFile('Index')
      .setTitle(getConfig_().TenCongTy + ' – Quản lý khách hàng')
      .addMetaTag('viewport', 'width=device-width, initial-scale=1, maximum-scale=1');
  } catch (err) {
    return ContentService.createTextOutput('API quản lý khách hàng đang chạy. Hãy mở app qua link Vercel.');
  }
}

/**
 * API cho giao diện chạy trên Vercel (hoặc nơi khác).
 * Giao diện gửi POST với Content-Type: text/plain và nội dung JSON:
 *   { "fn": "loginGoogle" | "requestOtp" | "verifyOtp" | "publicInfo" | "api", "args": [...] }
 * Trả về { ok: true, data } hoặc { ok: false, error }.
 */
function doPost(e) {
  let out;
  try {
    const req = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const args = Array.isArray(req.args) ? req.args : [];
    const PUBLIC_FN = { publicInfo: publicInfo, requestOtp: requestOtp, verifyOtp: verifyOtp, loginGoogle: loginGoogle, api: api };
    if (!Object.prototype.hasOwnProperty.call(PUBLIC_FN, req.fn)) throw new Error('Thao tác không hợp lệ.');
    out = { ok: true, data: PUBLIC_FN[req.fn].apply(null, args) };
  } catch (err) {
    out = { ok: false, error: String((err && err.message) || err) };
  }
  return jsonOut_(out);
}

function jsonOut_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/** Thông tin công khai cho màn hình đăng nhập (không chứa dữ liệu khách). */
function publicInfo() {
  return { company: getConfig_().TenCongTy, googleClientId: GOOGLE_CLIENT_ID };
}

// ============================================================
//  CÀI ĐẶT BAN ĐẦU — chạy 1 lần trong trình soạn thảo Apps Script
// ============================================================
function setup() {
  const ss = SpreadsheetApp.getActive();
  ss.setSpreadsheetTimeZone('Asia/Ho_Chi_Minh');

  Object.keys(HEADERS).forEach(function (name) {
    let sh = ss.getSheetByName(name);
    if (!sh) sh = ss.insertSheet(name);
    if (sh.getLastRow() === 0) {
      sh.getRange(1, 1, 1, HEADERS[name].length).setValues([HEADERS[name]])
        .setFontWeight('bold').setBackground('#fde68a');
      sh.setFrozenRows(1);
    } else {
      const cur = headerRow_(sh);
      const missing = HEADERS[name].filter(function (h) { return cur.indexOf(h) < 0; });
      if (missing.length) {
        sh.getRange(1, cur.length + 1, 1, missing.length).setValues([missing])
          .setFontWeight('bold').setBackground('#fde68a');
      }
    }
  });

  // Cấu hình mặc định (chỉ thêm khóa còn thiếu, không ghi đè)
  const cfgSh = ss.getSheetByName(SHEET.CONFIG);
  const existing = readTable_(SHEET.CONFIG).map(function (r) { return r.Khoa; });
  DEFAULT_CONFIG.forEach(function (row) {
    if (existing.indexOf(row[0]) < 0) cfgSh.appendRow(row);
  });

  // Quản trị viên đầu tiên = chủ sở hữu script (chỉ khi chưa có ai)
  const usersSh = ss.getSheetByName(SHEET.USERS);
  if (readTable_(SHEET.USERS).length === 0) {
    const me = normEmail_(Session.getEffectiveUser().getEmail());
    usersSh.appendRow([me, 'Quản trị viên', ROLE_ADMIN, STATUS_ACTIVE, nowStr_(), '']);
  }

  // Danh sách chọn cho cột Vai trò & Trạng thái
  const roleRule = SpreadsheetApp.newDataValidation().requireValueInList([ROLE_ADMIN, ROLE_TECH, ROLE_SALE], true).build();
  const statusRule = SpreadsheetApp.newDataValidation().requireValueInList([STATUS_ACTIVE, STATUS_LOCKED], true).build();
  usersSh.getRange(2, 3, 500, 1).setDataValidation(roleRule);
  usersSh.getRange(2, 4, 500, 1).setDataValidation(statusRule);

  // Xóa trang tính trống mặc định
  ss.getSheets().forEach(function (sh) {
    if ((sh.getName() === 'Sheet1' || sh.getName() === 'Trang tính1') && sh.getLastRow() === 0 && ss.getSheets().length > 1) {
      ss.deleteSheet(sh);
    }
  });
  cacheDel_(CACHE_USERS); cacheDel_(CACHE_CFG);
  return 'Cài đặt xong. Quản trị viên: ' + readTable_(SHEET.USERS).map(function (u) { return u.Email; }).join(', ');
}

// ============================================================
//  ĐĂNG NHẬP BẰNG MÃ OTP GỬI QUA GMAIL
// ============================================================
function requestOtp(email) {
  email = normEmail_(email);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Email không hợp lệ.');
  const u = findUser_(email);
  if (!u || u.TrangThai !== STATUS_ACTIVE) {
    throw new Error('Email này chưa được quản trị viên cấp quyền truy cập.');
  }
  const cache = CacheService.getScriptCache();
  if (cache.get('OTPW_' + email)) throw new Error('Vui lòng đợi 60 giây trước khi gửi lại mã.');
  if (MailApp.getRemainingDailyQuota() < 1) {
    throw new Error('Hôm nay đã hết lượt gửi email của hệ thống. Vui lòng thử lại vào ngày mai.');
  }

  const code = String(Math.floor(100000 + Math.random() * 900000));
  cache.put('OTP_' + email, JSON.stringify({ h: sha256_(email + ':' + code), t: 0 }), OTP_TTL_SEC);
  cache.put('OTPW_' + email, '1', OTP_RESEND_SEC);

  const company = getConfig_().TenCongTy;
  MailApp.sendEmail({
    to: email,
    subject: 'Mã đăng nhập ' + company + ': ' + code,
    name: company,
    htmlBody:
      '<div style="font-family:Arial,sans-serif;font-size:15px">' +
      '<p>Xin chào ' + escHtml_(u.HoTen || email) + ',</p>' +
      '<p>Mã đăng nhập ứng dụng quản lý khách hàng của bạn là:</p>' +
      '<p style="font-size:30px;font-weight:bold;letter-spacing:6px;color:#b45309">' + code + '</p>' +
      '<p>Mã có hiệu lực trong 10 phút. Không chia sẻ mã này cho bất kỳ ai.</p>' +
      '<p style="color:#888">Nếu bạn không yêu cầu đăng nhập, hãy bỏ qua email này.</p></div>'
  });
  return { ok: true };
}

function verifyOtp(email, code) {
  email = normEmail_(email);
  code = String(code || '').replace(/\D/g, '');
  const cache = CacheService.getScriptCache();
  const key = 'OTP_' + email;
  const raw = cache.get(key);
  if (!raw) throw new Error('Mã đã hết hạn hoặc chưa được gửi. Vui lòng gửi lại mã.');
  const o = JSON.parse(raw);
  if (o.t >= OTP_MAX_TRIES) {
    cache.remove(key);
    throw new Error('Nhập sai quá nhiều lần. Vui lòng gửi lại mã mới.');
  }
  if (sha256_(email + ':' + code) !== o.h) {
    o.t++;
    cache.put(key, JSON.stringify(o), OTP_TTL_SEC);
    throw new Error('Mã không đúng. Còn ' + (OTP_MAX_TRIES - o.t) + ' lần thử.');
  }
  cache.remove(key);

  const u = findUser_(email);
  if (!u || u.TrangThai !== STATUS_ACTIVE) throw new Error('Tài khoản không còn quyền truy cập.');
  return createSession_(u);
}

// ============================================================
//  ĐĂNG NHẬP BẰNG GOOGLE
//  Giao diện gửi lên "ID token" do Google cấp; máy chủ hỏi lại Google để
//  xác minh, rồi chỉ cho vào nếu Gmail nằm trong cột Email của sheet NguoiDung.
// ============================================================
function loginGoogle(idToken) {
  if (!GOOGLE_CLIENT_ID) throw new Error('Chưa cấu hình GOOGLE_CLIENT_ID trong Code.gs.');
  if (!idToken || typeof idToken !== 'string' || idToken.length > 8000) throw new Error('Dữ liệu đăng nhập Google không hợp lệ.');
  const res = UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(idToken), { muteHttpExceptions: true });
  if (res.getResponseCode() !== 200) throw new Error('Phiên đăng nhập Google không hợp lệ hoặc đã hết hạn. Vui lòng bấm đăng nhập lại.');
  const c = JSON.parse(res.getContentText());
  if (c.aud !== GOOGLE_CLIENT_ID) throw new Error('Đăng nhập Google không dành cho ứng dụng này.');
  if (['accounts.google.com', 'https://accounts.google.com'].indexOf(c.iss) < 0) throw new Error('Nguồn đăng nhập không hợp lệ.');
  if (String(c.email_verified) !== 'true') throw new Error('Email Google này chưa được xác minh.');
  if (Number(c.exp) * 1000 < Date.now()) throw new Error('Phiên đăng nhập Google đã hết hạn. Vui lòng bấm đăng nhập lại.');

  const email = normEmail_(c.email);
  const u = findUser_(email);
  if (!u || u.TrangThai !== STATUS_ACTIVE) {
    throw new Error('Gmail ' + email + ' chưa có trong danh sách được phép. Vui lòng liên hệ quản trị viên.');
  }
  return createSession_(u);
}

/** Tạo phiên đăng nhập (dùng chung cho Google và mã OTP). */
function createSession_(u) {
  const token = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '');
  const days = Number(getConfig_().SoNgayDangNhap) || 30;
  const props = PropertiesService.getScriptProperties();
  const sess = { e: normEmail_(u.Email), x: Date.now() + days * 86400000 };
  props.setProperty('S_' + sha256_(token), JSON.stringify(sess));
  cachePut_('CS_' + sha256_(token), sess, 21600);
  cleanupSessions_();

  // Ghi thời điểm đăng nhập cuối (đọc lại sheet để chắc đúng dòng)
  const fresh = readTable_(SHEET.USERS).filter(function (x) { return normEmail_(x.Email) === normEmail_(u.Email); })[0];
  if (fresh) updateCells_(SHEET.USERS, fresh._row, { DangNhapCuoi: nowStr_() });

  // Trả luôn dữ liệu để giao diện không phải gọi thêm 1 lượt nữa
  const user = userInfo_(u);
  if (user.role === 'admin') ensureConfigRows_();
  return { token: token, user: user, boot: bootstrap_(user) };
}

function cleanupSessions_() {
  const props = PropertiesService.getScriptProperties();
  const all = props.getProperties();
  const now = Date.now();
  Object.keys(all).forEach(function (k) {
    if (k.indexOf('S_') !== 0) return;
    try {
      if (JSON.parse(all[k]).x < now) props.deleteProperty(k);
    } catch (e) { props.deleteProperty(k); }
  });
}

/** Kiểm tra phiên đăng nhập. Mỗi lần gọi đều đọc lại danh sách người dùng,
 *  nên khi admin Khóa một email thì người đó bị đẩy ra ngay. */
function auth_(token) {
  if (!token || typeof token !== 'string') throw new Error('AUTH_REQUIRED');
  const key = 'S_' + sha256_(token);
  // Đọc bộ nhớ đệm trước (không tính vào hạn mức 50.000 lượt Properties/ngày); hết đệm mới đọc Properties
  let s = cacheGet_('C' + key);
  if (!s) {
    const raw = PropertiesService.getScriptProperties().getProperty(key);
    if (!raw) throw new Error('AUTH_REQUIRED');
    s = JSON.parse(raw);
    cachePut_('C' + key, s, 21600);
  }
  const kill = function () { PropertiesService.getScriptProperties().deleteProperty(key); cacheDel_('C' + key); };
  if (Date.now() > s.x) { kill(); throw new Error('AUTH_REQUIRED'); }
  const u = findUser_(s.e);
  if (!u || u.TrangThai !== STATUS_ACTIVE) { kill(); throw new Error('AUTH_REQUIRED'); }
  return userInfo_(u);
}

function userInfo_(u) {
  return {
    email: normEmail_(u.Email),
    name: u.HoTen || u.Email,
    role: u.VaiTro === ROLE_ADMIN ? 'admin' : u.VaiTro === ROLE_TECH ? 'tech' : 'sale'
  };
}

// ============================================================
//  API CHÍNH — mọi lệnh từ giao diện đều đi qua đây và phải có token
// ============================================================
// Các thao tác làm thay đổi dữ liệu → tăng "phiên bản dữ liệu" để máy khác biết mà cập nhật ngay.
// FULL: thay đổi kiểu "cả bảng" (gộp khách, sửa người dùng) → máy khác tải lại toàn bộ thay vì chỉ phần thay đổi.
const WRITE_ACTIONS = ['runPurge', 'noteFiles', 'runArchive', 'restoreArchived', 'saveCustomer', 'deleteCustomer', 'addLog', 'acceptCustomer', 'mergeCustomers', 'saveUser', 'uploadFile', 'deleteFile', 'renameFile', 'setFileGroup', 'saveLibItem', 'deleteLibItem'];
const FULL_ACTIONS = ['mergeCustomers', 'saveUser', 'runArchive', 'restoreArchived'];

function api(token, action, data) {
  const user = auth_(token);
  data = data || {};
  // Đồng bộ nhanh: máy khách gửi phiên bản đang có; không có gì mới thì trả về ngay (rất nhẹ)
  if (action === 'sync') {
    const v = dataVer_();
    if (data.v && String(data.v) === v) return { same: true, v: v };
    // Chỉ gửi phần thay đổi khi máy khách đã có bản đầy đủ gần đây
    if (data.v && data.fv && String(data.fv) === fullVer_() && Number(data.logRow) > 0) {
      const d = delta_(user, Number(data.v), Number(data.logRow), v);
      if (d) return d;
    }
    return bootstrap_(user);
  }
  // Lệnh gửi lại (mạng chập chờn: máy chủ đã lưu nhưng app không nhận được trả lời) → trả kết quả cũ, không lưu 2 lần
  const qid = data._qid ? 'Q_' + String(data._qid).slice(0, 60) : '';
  if (qid) {
    const old = cacheGet_(qid);
    if (old) return old;
    delete data._qid;
  }
  if (user.role === 'tech' && TECH_ACTIONS.indexOf(action) < 0) throw new Error('Vai trò Kỹ thuật chỉ được xem khách hàng và đính kèm ảnh / video / PDF.');
  const res = apiRun_(user, token, action, data);
  if (WRITE_ACTIONS.indexOf(action) >= 0 && res && typeof res === 'object' && res.changed !== false) {
    const b = bumpVer_(FULL_ACTIONS.indexOf(action) >= 0);
    res._v = b.v; res._vp = b.prev;
  }
  if (qid) cachePut_(qid, res, 21600);
  return res;
}

/** Phiên bản dữ liệu: đổi mỗi khi có người lưu (trên app hoặc sửa tay trong Sheet). */
/* Phiên bản dữ liệu giữ cả trong Properties (bền) lẫn bộ nhớ đệm (đọc nhanh, không tốn hạn mức).
   App hỏi định kỳ chỉ đọc bộ nhớ đệm; khi Google xóa đệm thì đọc lại Properties 1 lần. */
function verGet_(name) {
  const c = CacheService.getScriptCache();
  let v = null;
  try { v = c.get('V_' + name); } catch (e) { v = null; }
  if (v != null) return v;
  v = PropertiesService.getScriptProperties().getProperty(name) || '0';
  try { c.put('V_' + name, v, 21600); } catch (e) { /* bỏ qua */ }
  return v;
}
function verSet_(obj) {
  PropertiesService.getScriptProperties().setProperties(obj);
  const c = CacheService.getScriptCache(), put = {};
  Object.keys(obj).forEach(function (k) { put['V_' + k] = String(obj[k]); });
  try { c.putAll(put, 21600); } catch (e) { /* bỏ qua */ }
}
function dataVer_() { return verGet_('DATA_VER'); }
function fullVer_() { return verGet_('FULL_VER'); }
/** Phần thay đổi kể từ phiên bản `since`: khách có CapNhatMs mới hơn + các dòng chăm sóc mới ở cuối sheet. */
function delta_(user, since, logRow, v) {
  const fv = fullVer_();
  const csh = sheet_(SHEET.CUSTOMERS), cHead = headerRow_(csh);
  if (cHead.indexOf('CapNhatMs') < 0) return null; // chưa có cột → tải đầy đủ
  // Bảng lớn: chỉ đọc 4 cột để biết dòng nào đổi, rồi đọc đúng các dòng đó
  const big = csh.getLastRow() > 400;
  const rows = big ? readCols_(SHEET.CUSTOMERS, ['MaKH', 'NhanVienPhuTrach', 'DaXoa', 'CapNhatMs']) : readTable_(SHEET.CUSTOMERS);
  const visible = {}, customers = [], removed = [], changedRows = [];
  rows.forEach(function (c) {
    const ok = !isTrue_(c.DaXoa) && (seesAll_(user) || normEmail_(c.NhanVienPhuTrach) === user.email);
    if (ok) visible[c.MaKH] = 1;
    if (Number(c.CapNhatMs || 0) > since) {
      if (!ok) removed.push(c.MaKH);
      else if (big) changedRows.push(c._row);
      else customers.push(pub_(c));
    }
  });
  if (changedRows.length > 80) return null; // đổi quá nhiều → tải đầy đủ
  if (changedRows.length) readRows_(csh, cHead, changedRows).forEach(function (c) { customers.push(pub_(c)); });
  const sh = sheet_(SHEET.LOGS);
  const last = sh.getLastRow();
  if (last < logRow) return null; // có dòng bị xóa tay → tải đầy đủ
  const logs = [];
  if (last > logRow) {
    const headers = headerRow_(sh);
    sh.getRange(logRow + 1, 1, last - logRow, headers.length).getValues().forEach(function (r) {
      const o = {};
      headers.forEach(function (h, j) { if (h) o[h] = normalize_(h, r[j]); });
      if (o.MaKH && visible[o.MaKH]) logs.push(o);
    });
  }
  return { delta: true, v: v, fv: fv, logRow: last, customers: customers, removed: removed, logs: logs,
    users: activeUsers_(), cfg: getConfig_(), user: user, lv: verGet_('LIB_VER') };
}
function bumpVer_(full) {
  const lock = LockService.getScriptLock();
  const had = lock.hasLock();
  if (!had) lock.waitLock(10000);
  try {
    const props = PropertiesService.getScriptProperties();
    const prev = props.getProperty('DATA_VER') || '0';
    let v = Date.now();
    if (v <= Number(prev)) v = Number(prev) + 1;
    const upd = { DATA_VER: String(v) };
    if (full) upd.FULL_VER = String(v);
    verSet_(upd);
    return { prev: prev, v: String(v) };
  } finally {
    if (!had) lock.releaseLock();
  }
}

function apiRun_(user, token, action, data) {
  switch (action) {
    case 'bootstrap': return bootstrap_(user);
    case 'getCustomer': return getCustomer_(user, data.MaKH);
    case 'saveCustomer': return saveCustomer_(user, data);
    case 'deleteCustomer': return deleteCustomer_(user, data.MaKH);
    case 'addLog': return addLog_(user, data);
    case 'listUsers': requireAdmin_(user); return listUsers_();
    case 'saveUser': requireAdmin_(user); return saveUser_(user, data);
    case 'checkDup': return checkDup_(user, data);
    case 'acceptCustomer': return acceptCustomer_(user, data.MaKH);
    case 'listDupPairs': requireAdmin_(user); return listDupPairs_();
    case 'ignoreDup': requireAdmin_(user); return ignoreDup_(data.a, data.b);
    case 'mergeCustomers': requireAdmin_(user); return mergeCustomers_(user, data.keep, data.remove);
    case 'listFiles': return listFiles_(user, data.MaKH);
    case 'uploadFile': return uploadFile_(user, data);
    case 'upStart': return upStart_(user, data);
    case 'upChunk': return upChunk_(user, data);
    case 'deleteFile': return deleteFile_(user, data.MaTep);
    case 'getFile': return getFile_(user, data.MaTep);
    case 'getFileChunk': return getFileChunk_(user, data.MaTep, Number(data.start) || 0, Number(data.len) || 0);
    case 'renameFile': return renameFile_(user, data.MaTep, data.TieuDe);
    case 'setFileGroup': return setFileGroup_(user, data.MaTeps, data.Nhom);
    case 'listLibrary': return listLibrary_(user);
    case 'saveLibItem': requireAdmin_(user); return saveLibItem_(user, data);
    case 'deleteLibItem': requireAdmin_(user); return deleteLibItem_(user, data.MaTL);
    case 'getLibChunk': return data.MaTep ? getLibFileChunk_(user, data.MaTep, Number(data.start) || 0, Number(data.len) || 0) : getLibChunk_(user, data.MaTL, Number(data.start) || 0, Number(data.len) || 0);
    case 'getLibAlbum': return getLibAlbum_(user, data.MaTL);
    case 'addLibFile': requireAdmin_(user); return addLibFile_(user, data);
    case 'deleteLibFile': requireAdmin_(user); return deleteLibFile_(user, data.MaTep);
    case 'setLibCover': requireAdmin_(user); return setLibCover_(user, data.MaTep);
    case 'resolveMapLink': return resolveMapLink_(data.url);
    case 'noteFiles': return noteFiles_(user, data);
    case 'getThumbs': return getThumbs_(user, data.MaKH, data.ids);
    case 'careIndex': return careIndex_(user);
    case 'purgeInfo': requireAdmin_(user); ensurePurgeTrigger_(); return purgeInfo_();
    case 'runPurge': requireAdmin_(user); return purgeRun_(user.email, !!data.all);
    case 'driveUsage': requireAdmin_(user); return driveUsage_(true);
    case 'archiveInfo': requireAdmin_(user); return archiveInfo_();
    case 'runArchive': requireAdmin_(user); return runArchive_(user.email);
    case 'searchArchive': requireAdmin_(user); return searchArchive_(data.q);
    case 'getArchived': requireAdmin_(user); return getArchived_(data.MaKH);
    case 'restoreArchived': requireAdmin_(user); return restoreArchived_(user, data.MaKH);
    case 'setArchiveAuto': requireAdmin_(user); return setArchiveAuto_(!!data.on);
    case 'logout':
      PropertiesService.getScriptProperties().deleteProperty('S_' + sha256_(token));
      cacheDel_('CS_' + sha256_(token));
      return { ok: true };
    default: throw new Error('Thao tác không hợp lệ: ' + action);
  }
}

function requireAdmin_(user) {
  if (user.role !== 'admin') throw new Error('Chỉ quản trị viên mới được thực hiện thao tác này.');
}

function bootstrap_(user) {
  let v = dataVer_(); // đọc trước khi lấy dữ liệu: có ai lưu trong lúc đọc thì lần sau sẽ tải lại
  let fv = fullVer_();
  ensureCols_(SHEET.CUSTOMERS);
  // Quản trị viên: bổ sung các dòng cấu hình mới vào sheet CauHinh (kiểm tra tối đa 6 giờ/lần)
  if (user.role === 'admin' && !cacheGet_('cfgrows_ok')) { ensureConfigRows_(); cachePut_('cfgrows_ok', 1, 21600); }
  const allLogs = readTable_(SHEET.LOGS);
  // Lần đầu có tính năng bảo trì: quản trị mở app → điền ngày bảo trì cho khách đã bàn giao từ trước
  if (user.role === 'admin' && backfillMaint_(allLogs)) { const b = bumpVer_(true); v = b.v; fv = b.v; }
  const customers = visibleCustomers_(user);
  const ids = {};
  customers.forEach(function (c) { ids[c.MaKH] = 1; });
  // Kèm 50 ghi chép gần nhất mỗi khách (đủ xem nhanh); khách có nhiều hơn: mở ra app tự tải phần còn lại
  const logs = {}, logMore = {};
  allLogs.forEach(function (l) {
    if (ids[l.MaKH]) (logs[l.MaKH] = logs[l.MaKH] || []).push(pub_(l));
  });
  // Khách chốt từ trước khi có cột NgayChot: lấy ngày chốt từ lịch sử (app chỉ nhận 50 ghi chép/khách)
  const won = getConfig_().GiaiDoanThanhCong || [];
  customers.forEach(function (c) {
    if (c.NgayChot || won.indexOf(c.GiaiDoan) < 0) return;
    let best = '';
    (logs[c.MaKH] || []).forEach(function (l) { const d = String(l.Ngay).slice(0, 10); if (won.indexOf(l.GiaiDoanSau) >= 0 && (!best || d < best)) best = d; });
    c.NgayChot = best || String(c.NgayCapNhat || c.NgayTao).slice(0, 10);
  });
  Object.keys(logs).forEach(function (k) {
    logs[k].sort(cmpLog_);
    if (logs[k].length > BOOT_LOGS) { logMore[k] = logs[k].length; logs[k] = logs[k].slice(0, BOOT_LOGS); }
  });
  return {
    user: user,
    cfg: getConfig_(),
    users: activeUsers_(),
    customers: customers,
    logs: logs, logMore: logMore, arch: archStats_(user),
    drive: user.role === 'admin' ? driveUsage_(false) : null,
    v: v, fv: fv, logRow: allLogs._last || 1, lv: verGet_('LIB_VER'),
    syncedAt: nowStr_()
  };
}

const BOOT_LOGS = 50;
function cmpLog_(a, b) {
  return String(b.Ngay).localeCompare(String(a.Ngay)) || String(b.MaCS).localeCompare(String(a.MaCS));
}

function activeUsers_() {
  return usersCached_()
    .filter(function (u) { return u.TrangThai === STATUS_ACTIVE; })
    .map(function (u) { return { email: normEmail_(u.Email), name: u.HoTen || u.Email, role: u.VaiTro }; });
}

function visibleCustomers_(user) {
  return readTable_(SHEET.CUSTOMERS)
    .filter(function (c) {
      return !isTrue_(c.DaXoa) && (seesAll_(user) || normEmail_(c.NhanVienPhuTrach) === user.email);
    })
    .map(pub_);
}

function checkOwn_(user, rec) {
  if (!seesAll_(user) && normEmail_(rec.NhanVienPhuTrach) !== user.email) {
    throw new Error('Bạn không có quyền với khách hàng này.');
  }
}

function findCustomer_(ma) {
  const rec = readTable_(SHEET.CUSTOMERS).filter(function (c) {
    return c.MaKH === ma && !isTrue_(c.DaXoa);
  })[0];
  if (!rec) throw new Error('Không tìm thấy khách hàng ' + ma + '.');
  return rec;
}

function getCustomer_(user, ma) {
  const rec = findCustomerFast_(ma);
  checkOwn_(user, rec);
  return { customer: pub_(rec), logs: logsFor_(ma) };
}

/** Lịch sử của 1 khách: tìm đúng các dòng có mã khách đó (không đọc cả bảng ChamSoc). */
function logsFor_(ma) {
  const sh = sheet_(SHEET.LOGS), headers = headerRow_(sh), col = headers.indexOf('MaKH') + 1, last = sh.getLastRow();
  if (col < 1 || last < 2) return [];
  const rows = sh.getRange(2, col, last - 1, 1).createTextFinder(String(ma)).matchEntireCell(true).findAll()
    .map(function (c) { return c.getRow(); });
  if (rows.length > 60) { // rất nhiều ghi chép: đọc cả bảng 1 lần nhanh hơn
    return readTable_(SHEET.LOGS).filter(function (l) { return l.MaKH === ma; }).map(pub_).sort(cmpLog_);
  }
  return readRows_(sh, headers, rows).filter(function (l) { return l.MaKH === ma; }).map(pub_).sort(cmpLog_);
}
/** Đọc một số dòng (gom các dòng liền nhau thành 1 lần đọc). */
function readRows_(sh, headers, rows) {
  rows = rows.slice().sort(function (a, b) { return a - b; });
  const out = [];
  let i = 0;
  while (i < rows.length) {
    let j = i;
    while (j + 1 < rows.length && rows[j + 1] - rows[j] <= 3) j++;
    const from = rows[i], n = rows[j] - from + 1;
    const want = {}; rows.slice(i, j + 1).forEach(function (r) { want[r] = 1; });
    sh.getRange(from, 1, n, headers.length).getValues().forEach(function (v, k) {
      if (!want[from + k]) return;
      const o = { _row: from + k };
      headers.forEach(function (h, x) { if (h) o[h] = normalize_(h, v[x]); });
      out.push(o);
    });
    i = j + 1;
  }
  return out;
}
/** Đọc vài cột của bảng (gom các cột gần nhau) — nhẹ hơn nhiều so với đọc cả bảng khi bảng lớn. */
function readCols_(name, cols) {
  const sh = sheet_(name), headers = headerRow_(sh), last = sh.getLastRow();
  const idx = cols.map(function (c) { return headers.indexOf(c); }).filter(function (i) { return i >= 0; }).sort(function (a, b) { return a - b; });
  const out = [];
  if (last < 2 || !idx.length) { out._last = last; return out; }
  for (let r = 0; r < last - 1; r++) out.push({ _row: r + 2 });
  let i = 0;
  while (i < idx.length) {
    let j = i;
    while (j + 1 < idx.length && idx[j + 1] - idx[j] <= 4) j++;
    const c0 = idx[i], nc = idx[j] - c0 + 1;
    const vals = sh.getRange(2, c0 + 1, last - 1, nc).getValues();
    for (let r = 0; r < vals.length; r++) {
      for (let k = i; k <= j; k++) { const h = headers[idx[k]]; out[r][h] = normalize_(h, vals[r][idx[k] - c0]); }
    }
    i = j + 1;
  }
  out._last = last;
  return out.filter(function (o) { return o.MaKH !== ''; });
}
const DUP_COLS = ['MaKH', 'HoTen', 'TenDoanhNghiep', 'SoDienThoai', 'Zalo', 'DiaChi', 'TinhThanh', 'ViDo', 'KinhDo', 'GiaiDoan', 'NhanVienPhuTrach', 'DaXoa'];

// ---------- LƯU KHÁCH HÀNG ----------
/** Tự thêm các cột mới vào sheet (không cần chạy lại setup) */
function ensureCols_(name) {
  const sh = sheet_(name);
  const cur = headerRow_(sh);
  const missing = HEADERS[name].filter(function (h) { return cur.indexOf(h) < 0; });
  if (missing.length) {
    sh.getRange(1, cur.length + 1, 1, missing.length).setValues([missing]).setFontWeight('bold').setBackground('#fde68a');
    delete _hdr[sh.getName()];
  }
  return sh;
}

function saveCustomer_(user, d) {
  const cfg = getConfig_();
  const lock = getLock_();
  try {
    const sh = ensureCols_(SHEET.CUSTOMERS);
    const headers = headerRow_(sh);
    const now = nowStr_();
    const isNew = !d.MaKH;
    let rec = {};
    if (!isNew) {
      rec = findCustomerFast_(d.MaKH); // tìm đúng 1 dòng, không đọc cả bảng
      checkOwn_(user, rec);
    }

    const clean = {};
    CUSTOMER_EDITABLE.forEach(function (f) {
      if (Object.prototype.hasOwnProperty.call(d, f)) clean[f] = cleanVal_(f, d[f]);
    });

    // Kiểm tra dữ liệu
    const merged = Object.assign({}, rec, clean);
    if ([TYPE_HOME, TYPE_BIZ].indexOf(merged.LoaiKH) < 0) merged.LoaiKH = TYPE_HOME;
    if (!merged.HoTen) throw new Error('Vui lòng nhập họ tên khách / người liên hệ.');
    if (merged.LoaiKH === TYPE_BIZ && !merged.TenDoanhNghiep) throw new Error('Vui lòng nhập tên doanh nghiệp.');
    merged.SoDienThoai = normPhone_(merged.SoDienThoai);
    if (!/^0\d{9}$/.test(merged.SoDienThoai)) throw new Error('Số điện thoại phải gồm đúng 10 chữ số, bắt đầu bằng 0.');
    if (merged.Zalo) merged.Zalo = normPhone_(merged.Zalo);
    if (merged.Zalo && !/^0\d{9}$/.test(merged.Zalo)) throw new Error('Số Zalo phải gồm đúng 10 chữ số, bắt đầu bằng 0.');
    if (merged.LoaiKH !== TYPE_BIZ) merged.Email = ''; // hộ gia đình không dùng email
    if (!merged.GiaiDoan) merged.GiaiDoan = cfg.GiaiDoan[0];
    if (cfg.GiaiDoan.indexOf(merged.GiaiDoan) < 0) throw new Error('Giai đoạn không hợp lệ.');
    if (merged.GiaiDoan === cfg.GiaiDoanTuChoi[0]) {
      if (!merged.LyDoTuChoi) throw new Error('Vui lòng chọn lý do từ chối.');
    } else {
      merged.LyDoTuChoi = '';
    }

    // Chống trùng: cùng số điện thoại thì chặn; gần trùng thì hỏi lại người dùng
    const keyChanged = isNew || ['SoDienThoai', 'Zalo', 'HoTen', 'TenDoanhNghiep', 'DiaChi', 'ViDo', 'KinhDo'].some(function (f) {
      return String(rec[f] == null ? '' : rec[f]) !== String(merged[f] == null ? '' : merged[f]);
    });
    if (keyChanged) {
      const found = dupCandidates_(Object.assign({}, merged, { MaKH: d.MaKH || '' }), readCols_(SHEET.CUSTOMERS, DUP_COLS));
      if (found.exact.length) {
        const x = found.exact[0];
        throw new Error('Số ' + merged.SoDienThoai + ' đã có ở khách "' + x.name + '" (' + x.MaKH + ', phụ trách: ' + x.owner + ').');
      }
      if (found.similar.length && !d.XacNhanTrung) {
        throw new Error('SIMILAR::' + JSON.stringify(hideOthers_(user, found.similar.slice(0, 5))));
      }
    }

    // Người phụ trách: admin được giao cho người khác, nhân viên thì luôn là chính mình
    if (user.role === 'admin') {
      const assignee = normEmail_(d.NhanVienPhuTrach) || normEmail_(rec.NhanVienPhuTrach) || user.email;
      const ok = activeUsers_().some(function (u) { return u.email === assignee && u.role !== ROLE_TECH; });
      if (!ok && assignee !== normEmail_(rec.NhanVienPhuTrach)) throw new Error('Người phụ trách không hợp lệ hoặc đã bị khóa.');
      merged.NhanVienPhuTrach = assignee;
    } else {
      merged.NhanVienPhuTrach = isNew ? user.email : rec.NhanVienPhuTrach;
    }

    if (isNew) {
      merged.MaKH = nextId_('KH', 5);
      merged.NgayTao = now;
      merged.NguoiTao = user.email;
      merged.DaXoa = false;
    }
    merged.NgayCapNhat = now;
    merged.CapNhatMs = Date.now();
    Object.assign(merged, chotUpd_(cfg, isNew ? '' : rec.GiaiDoan, merged.GiaiDoan, rec.NgayChot));
    Object.assign(merged, maintUpd_(cfg, isNew ? '' : rec.GiaiDoan, merged.GiaiDoan, merged.BaoTriTiep, ''));
    // Khách được giao cho người khác (tạo mới hoặc chuyển phụ trách) → đánh dấu "khách mới" cho người đó
    const assignedNow = isNew || normEmail_(rec.NhanVienPhuTrach) !== merged.NhanVienPhuTrach;
    if (assignedNow) {
      if (merged.NhanVienPhuTrach !== user.email) {
        merged.DaTiepNhan = false; merged.NgayGiao = now; merged.NguoiGiao = user.email;
      } else {
        merged.DaTiepNhan = true;
      }
    }

    const row = headers.map(function (h) { return toCell_(h, merged[h]); });
    const newLogs = [];
    if (isNew) {
      sh.appendRow(row);
      newLogs.push(appendLog_({ MaKH: merged.MaKH, HinhThuc: 'Hệ thống', NoiDung: 'Tạo khách hàng mới', GiaiDoanSau: merged.GiaiDoan, NguoiGhi: user.email }));
    } else {
      sh.getRange(rec._row, 1, 1, headers.length).setValues([row]);
      if (rec.GiaiDoan !== merged.GiaiDoan) {
        newLogs.push(appendLog_({ MaKH: merged.MaKH, HinhThuc: 'Hệ thống', NoiDung: 'Đổi giai đoạn: ' + rec.GiaiDoan + ' → ' + merged.GiaiDoan, GiaiDoanSau: merged.GiaiDoan, NguoiGhi: user.email }));
      }
      if (normEmail_(rec.NhanVienPhuTrach) !== merged.NhanVienPhuTrach) {
        newLogs.push(appendLog_({ MaKH: merged.MaKH, HinhThuc: 'Hệ thống', NoiDung: 'Chuyển phụ trách: ' + rec.NhanVienPhuTrach + ' → ' + merged.NhanVienPhuTrach, NguoiGhi: user.email }));
      }
    }
    // Chỉ trả các ghi chép mới (giao diện đã có lịch sử cũ) — đỡ phải đọc cả bảng ChamSoc
    return { customer: pub_(merged), newLogs: newLogs.reverse() };
  } finally {
    lock.releaseLock();
  }
}

function isNotAccepted_(c) {
  return c.DaTiepNhan === false || String(c.DaTiepNhan).toUpperCase() === 'FALSE';
}
/** Người phụ trách mở xem khách mới được giao → đánh dấu đã tiếp nhận */
function acceptCustomer_(user, ma) {
  ensureCols_(SHEET.CUSTOMERS);
  const rec = findCustomerFast_(ma);
  if (normEmail_(rec.NhanVienPhuTrach) !== user.email || !isNotAccepted_(rec)) return { ok: true, changed: false };
  updateCells_(SHEET.CUSTOMERS, rec._row, { DaTiepNhan: true, CapNhatMs: Date.now() }, rec);
  return { ok: true, changed: true };
}

function deleteCustomer_(user, ma) {
  requireAdmin_(user);
  const lock = getLock_();
  try {
    ensureCols_(SHEET.CUSTOMERS);
    const rec = findCustomerFast_(ma);
    updateCells_(SHEET.CUSTOMERS, rec._row, { DaXoa: true, NgayCapNhat: nowStr_(), CapNhatMs: Date.now(), SoAnh: 0, SoPDF: 0, SoVideo: 0 }, rec);
    removeAllFiles_(ma); // ảnh + PDF của khách vào Thùng rác Drive (tự xóa hẳn sau 30 ngày)
    return { ok: true };
  } finally {
    lock.releaseLock();
  }
}

// ---------- GHI NHẬT KÝ CHĂM SÓC ----------
/** Ngày chốt: ghi ngày khi khách vào nhóm "đã chốt"; rời nhóm (vd chuyển Từ chối) thì xóa. */
function chotUpd_(cfg, oldStage, newStage, oldNgayChot) {
  const won = cfg.GiaiDoanThanhCong || [];
  const was = won.indexOf(oldStage) >= 0, is = won.indexOf(newStage) >= 0;
  if (is && !was) return { NgayChot: Utilities.formatDate(new Date(), tz_(), 'yyyy-MM-dd') };
  if (!is && (was || oldNgayChot)) return { NgayChot: '' };
  return {};
}

// ---------- BẢO TRÌ ĐỊNH KỲ SAU BÀN GIAO ----------
//  Khách vào giai đoạn bàn giao → BaoTriTiep = hôm nay + N tháng (nếu chưa có).
//  Ghi chép hình thức "Bảo trì" → BaoTriTiep = ngày ghi + N tháng.
const MAINT_TYPE = 'Bảo trì';
function maintMonths_(cfg) {
  const v = cfg.BaoTriSauThang;
  const n = (v === undefined || v === '') ? 6 : Number(v);
  return isFinite(n) && n > 0 ? Math.round(n) : 0;
}
function handoverStages_(cfg) { return (cfg.GiaiDoanBanGiao && cfg.GiaiDoanBanGiao.length) ? cfg.GiaiDoanBanGiao : ['Đã bàn giao']; }
function addMonths_(ymd, n) { // cộng tháng trên chuỗi ngày (không phụ thuộc múi giờ); 31/8 + 6 tháng → 28/2
  const p = String(ymd).slice(0, 10).split('-').map(Number);
  let m = p[1] - 1 + n, y = p[0] + Math.floor(m / 12); m = ((m % 12) + 12) % 12;
  const last = new Date(y, m + 1, 0).getDate(), pd = function (x) { return (x < 10 ? '0' : '') + x; };
  return y + '-' + pd(m + 1) + '-' + pd(Math.min(p[2], last));
}
function maintUpd_(cfg, oldStage, newStage, curNext, maintDate) {
  const n = maintMonths_(cfg); if (!n) return {};
  if (maintDate) return { BaoTriTiep: addMonths_(maintDate, n) };
  const hs = handoverStages_(cfg);
  if (hs.indexOf(newStage) >= 0 && hs.indexOf(oldStage) < 0 && !curNext)
    return { BaoTriTiep: addMonths_(Utilities.formatDate(new Date(), tz_(), 'yyyy-MM-dd'), n) };
  return {};
}
/** Một lần: khách đã bàn giao từ trước chưa có ngày bảo trì → tính từ lịch sử (lần bảo trì cuối / ngày bàn giao) */
function backfillMaint_(allLogs) {
  const props = PropertiesService.getScriptProperties();
  if (props.getProperty('BT_FILL_V1')) return false;
  const cfg = getConfig_(), n = maintMonths_(cfg), hs = handoverStages_(cfg);
  if (!n) { props.setProperty('BT_FILL_V1', '1'); return false; }
  ensureCols_(SHEET.CUSTOMERS);
  const sh = sheet_(SHEET.CUSTOMERS), hdr = headerRow_(sh), col = hdr.indexOf('BaoTriTiep') + 1;
  const rows = readTable_(SHEET.CUSTOMERS).filter(function (c) { return !isTrue_(c.DaXoa) && hs.indexOf(c.GiaiDoan) >= 0 && !c.BaoTriTiep; });
  if (rows.length && col > 0) {
    const last = {}, hand = {};
    allLogs.forEach(function (l) {
      const d = String(l.Ngay).slice(0, 10);
      if (l.HinhThuc === MAINT_TYPE && (!last[l.MaKH] || d > last[l.MaKH])) last[l.MaKH] = d;
      if (hs.indexOf(l.GiaiDoanSau) >= 0 && (!hand[l.MaKH] || d > hand[l.MaKH])) hand[l.MaKH] = d;
    });
    rows.forEach(function (c) {
      const from = last[c.MaKH] || hand[c.MaKH] || String(c.NgayCapNhat || c.NgayTao).slice(0, 10);
      if (/^\d{4}-\d{2}-\d{2}$/.test(from)) sh.getRange(c._row, col).setValue(toCell_('BaoTriTiep', addMonths_(from, n)));
    });
  }
  props.setProperty('BT_FILL_V1', '1');
  return rows.length > 0;
}

function addLog_(user, d) {
  const cfg = getConfig_();
  const lock = getLock_();
  try {
    ensureCols_(SHEET.CUSTOMERS);
    const rec = findCustomerFast_(d.MaKH);
    checkOwn_(user, rec);
    const noiDung = String(d.NoiDung || '').trim().slice(0, 3000);
    if (!noiDung) throw new Error('Vui lòng nhập nội dung chăm sóc.');
    const newStage = String(d.GiaiDoanSau || '').trim() || rec.GiaiDoan;
    if (cfg.GiaiDoan.indexOf(newStage) < 0) throw new Error('Giai đoạn không hợp lệ.');
    const nextDate = cleanVal_('NgayLienHeTiep', d.NgayHenTiep);
    let lyDo = '';
    if (newStage === cfg.GiaiDoanTuChoi[0]) {
      lyDo = String(d.LyDoTuChoi || '').trim();
      if (!lyDo) throw new Error('Vui lòng chọn lý do từ chối.');
    }

    const log = appendLog_({
      MaKH: rec.MaKH,
      HinhThuc: String(d.HinhThuc || '').trim().slice(0, 100),
      NoiDung: noiDung,
      KetQua: String(d.KetQua || '').trim().slice(0, 1000),
      GiaiDoanSau: newStage !== rec.GiaiDoan ? newStage : '',
      NgayHenTiep: nextDate,
      NguoiGhi: user.email
    });

    const upd = { GiaiDoan: newStage, LyDoTuChoi: lyDo, NgayLienHeTiep: nextDate, NgayCapNhat: nowStr_(), CapNhatMs: Date.now() };
    Object.assign(upd, chotUpd_(cfg, rec.GiaiDoan, newStage, rec.NgayChot));
    Object.assign(upd, maintUpd_(cfg, rec.GiaiDoan, newStage, rec.BaoTriTiep, log.HinhThuc === MAINT_TYPE ? String(log.Ngay).slice(0, 10) : ''));
    if (isNotAccepted_(rec) && normEmail_(rec.NhanVienPhuTrach) === user.email) upd.DaTiepNhan = true;
    updateCells_(SHEET.CUSTOMERS, rec._row, upd, rec);
    const customer = pub_(Object.assign({}, rec, upd));
    return { customer: customer, log: log };
  } finally {
    lock.releaseLock();
  }
}

function appendLog_(o) {
  const sh = sheet_(SHEET.LOGS);
  const headers = headerRow_(sh);
  o.MaCS = nextId_('CS', 6);
  o.Ngay = o.Ngay || nowStr_();
  sh.appendRow(headers.map(function (h) { return toCell_(h, o[h]); }));
  const out = {};
  headers.forEach(function (h) { out[h] = o[h] === undefined ? '' : o[h]; });
  return out;
}

// ---------- QUẢN LÝ NGƯỜI DÙNG (danh sách email được phép) ----------
function listUsers_() {
  return readTable_(SHEET.USERS).map(pub_).map(function (u) {
    u.Email = normEmail_(u.Email);
    return u;
  });
}

function saveUser_(admin, d) {
  const lock = getLock_();
  try {
    const email = normEmail_(d.Email);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Email không hợp lệ.');
    const role = d.VaiTro === ROLE_ADMIN ? ROLE_ADMIN : d.VaiTro === ROLE_TECH ? ROLE_TECH : ROLE_SALE;
    const status = d.TrangThai === STATUS_LOCKED ? STATUS_LOCKED : STATUS_ACTIVE;
    const name = String(d.HoTen || '').trim().slice(0, 100) || email;

    const users = readTable_(SHEET.USERS);
    const existing = users.filter(function (u) { return normEmail_(u.Email) === email; })[0];

    if (email === admin.email && (role !== ROLE_ADMIN || status !== STATUS_ACTIVE)) {
      throw new Error('Bạn không thể tự hạ quyền hoặc tự khóa tài khoản của mình.');
    }
    const otherAdmins = users.filter(function (u) {
      return normEmail_(u.Email) !== email && u.VaiTro === ROLE_ADMIN && u.TrangThai === STATUS_ACTIVE;
    });
    if (existing && existing.VaiTro === ROLE_ADMIN && (role !== ROLE_ADMIN || status !== STATUS_ACTIVE) && otherAdmins.length === 0) {
      throw new Error('Phải còn ít nhất một quản trị viên đang hoạt động.');
    }

    if (existing) {
      updateCells_(SHEET.USERS, existing._row, { HoTen: name, VaiTro: role, TrangThai: status });
    } else {
      const sh = sheet_(SHEET.USERS);
      const headers = headerRow_(sh);
      const o = { Email: email, HoTen: name, VaiTro: role, TrangThai: status, NgayTao: nowStr_(), DangNhapCuoi: '' };
      sh.getRange(sh.getLastRow() + 1, 1, 1, headers.length).setValues([headers.map(function (h) { return toCell_(h, o[h]); })]);
    }
    cacheDel_(CACHE_USERS);
    return { users: listUsers_(), active: activeUsers_() };
  } finally {
    lock.releaseLock();
  }
}

// ============================================================
//  TIỆN ÍCH
// ============================================================
let _tz = null;
function tz_() {
  if (!_tz) _tz = SpreadsheetApp.getActive().getSpreadsheetTimeZone() || 'Asia/Ho_Chi_Minh';
  return _tz;
}
function nowStr_() { return Utilities.formatDate(new Date(), tz_(), 'yyyy-MM-dd HH:mm'); }

function sheet_(name) {
  const sh = SpreadsheetApp.getActive().getSheetByName(name);
  if (!sh) throw new Error('Thiếu sheet "' + name + '". Hãy chạy hàm setup() trước.');
  return sh;
}

const _hdr = {};
function headerRow_(sh) {
  const key = sh.getName();
  if (_hdr[key]) return _hdr[key];
  const lastCol = sh.getLastColumn();
  if (lastCol === 0) return [];
  _hdr[key] = sh.getRange(1, 1, 1, lastCol).getValues()[0].map(function (h) { return String(h).trim(); });
  return _hdr[key];
}

function readTable_(name) {
  // Đọc cả bảng trong 1 lần gọi (nhanh hơn nhiều so với đọc từng phần)
  const values = sheet_(name).getDataRange().getValues();
  if (values.length < 2) { const e = []; e._last = values.length; return e; }
  const headers = values[0].map(function (h) { return String(h).trim(); });
  const out = [];
  for (let i = 1; i < values.length; i++) {
    const r = values[i];
    if (r.every(function (v) { return v === '' || v === null; })) continue;
    const o = { _row: i + 1 };
    headers.forEach(function (h, j) { if (h) o[h] = normalize_(h, r[j]); });
    out.push(o);
  }
  out._last = values.length; // số dòng cuối của sheet (để lần sau chỉ đọc dòng mới)
  return out;
}

// ---------- BỘ NHỚ ĐỆM (giảm số lần đọc Google Sheet) ----------
const CACHE_USERS = 'c_users_v1';
const CACHE_CFG = 'c_cfg_v1';
function cacheGet_(k) {
  try { const v = CacheService.getScriptCache().get(k); return v ? JSON.parse(v) : null; } catch (e) { return null; }
}
function cachePut_(k, v, ttl) {
  try { const t = JSON.stringify(v); if (t.length < 90000) CacheService.getScriptCache().put(k, t, ttl); } catch (e) { /* bỏ qua */ }
}
function cacheDel_(k) {
  try { CacheService.getScriptCache().remove(k); } catch (e) { /* bỏ qua */ }
}
/** Danh sách người dùng, lưu đệm 60 giây (tự xóa khi sửa sheet NguoiDung). */
function usersCached_() {
  let u = cacheGet_(CACHE_USERS);
  if (!u) { u = readTable_(SHEET.USERS); cachePut_(CACHE_USERS, u, 60); }
  return u;
}

/** Khi sửa tay trong Google Sheet: xóa bộ nhớ đệm để app thấy thay đổi ngay. */
function onEdit(e) {
  try {
    const n = e && e.range && e.range.getSheet().getName();
    if (n === SHEET.USERS) cacheDel_(CACHE_USERS);
    if (n === SHEET.CONFIG) cacheDel_(CACHE_CFG);
    // Sửa tay trong Sheet cũng báo cho các máy đang mở app cập nhật
    const t = String(Date.now());
    verSet_({ DATA_VER: t, FULL_VER: t });
  } catch (err) { /* bỏ qua */ }
}

function normalize_(h, v) {
  if (v instanceof Date) {
    return Utilities.formatDate(v, tz_(), DATE_ONLY_COLS.indexOf(h) >= 0 ? 'yyyy-MM-dd' : 'yyyy-MM-dd HH:mm');
  }
  if (v === null || v === undefined) return '';
  if (TEXT_COLS.indexOf(h) >= 0) return String(v);
  return v;
}

function toCell_(h, v) {
  if (v === undefined || v === null) return '';
  if (typeof v === 'string') {
    if (v === '') return '';
    // Giữ số 0 đầu của SĐT và chặn chèn công thức (=, +, -, @)
    if (TEXT_COLS.indexOf(h) >= 0 || /^[=+\-@]/.test(v)) return "'" + v;
  }
  return v;
}

/** Ghi vài ô của 1 dòng. Có sẵn `rec` (dòng vừa đọc) thì ghi luôn, không phải đọc lại. */
function updateCells_(sheetName, row, obj, rec) {
  const sh = sheet_(sheetName);
  const headers = headerRow_(sh);
  const keys = Object.keys(obj).filter(function (k) { return headers.indexOf(k) >= 0; });
  if (keys.length === 1) {
    sh.getRange(row, headers.indexOf(keys[0]) + 1).setValue(toCell_(keys[0], obj[keys[0]]));
    return;
  }
  // Nhiều ô: đọc dòng 1 lần, sửa, ghi lại 1 lần (nhanh hơn ghi từng ô)
  const range = sh.getRange(row, 1, 1, headers.length);
  if (rec) {
    range.setValues([headers.map(function (h) { return toCell_(h, keys.indexOf(h) >= 0 ? obj[h] : rec[h]); })]);
    return;
  }
  const vals = range.getValues()[0].map(function (v, j) {
    const h = headers[j];
    if (keys.indexOf(h) >= 0) return toCell_(h, obj[h]);
    return toCell_(h, normalize_(h, v));
  });
  range.setValues([vals]);
}

/** Tìm 1 khách theo mã bằng công cụ tìm kiếm của Sheet (không phải đọc cả bảng). */
function findCustomerFast_(ma) {
  const sh = sheet_(SHEET.CUSTOMERS);
  const headers = headerRow_(sh);
  const col = headers.indexOf('MaKH') + 1;
  const last = sh.getLastRow();
  if (ma && col > 0 && last >= 2) {
    const cells = sh.getRange(2, col, last - 1, 1).createTextFinder(String(ma)).matchEntireCell(true).findAll();
    for (let i = 0; i < cells.length; i++) {
      const row = cells[i].getRow();
      const vals = sh.getRange(row, 1, 1, headers.length).getValues()[0];
      const o = { _row: row };
      headers.forEach(function (h, j) { if (h) o[h] = normalize_(h, vals[j]); });
      if (o.MaKH === ma && !isTrue_(o.DaXoa)) return o;
    }
  }
  throw new Error('Không tìm thấy khách hàng ' + ma + '.');
}

function cleanVal_(f, v) {
  if (v === undefined || v === null) return '';
  if (NUM_COLS.indexOf(f) >= 0) {
    if (typeof v === 'number') return isFinite(v) ? v : '';
    const s = String(v).trim().replace(/\s/g, '').replace(',', '.');
    if (s === '') return '';
    const n = Number(s);
    return isFinite(n) ? n : '';
  }
  if (DATE_ONLY_COLS.indexOf(f) >= 0) {
    const s = String(v).trim();
    return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : '';
  }
  if (f === 'Email') return normEmail_(v);
  return String(v).trim().slice(0, 2000);
}

function normEmail_(e) { return String(e || '').trim().toLowerCase(); }

// Đầu số di động cũ 11 số đã đổi sang 10 số (năm 2018)
const OLD_MOBILE_PREFIX = {
  '0162': '032', '0163': '033', '0164': '034', '0165': '035', '0166': '036', '0167': '037', '0168': '038', '0169': '039',
  '0120': '070', '0121': '079', '0122': '077', '0126': '076', '0128': '078',
  '0123': '083', '0124': '084', '0125': '085', '0127': '081', '0129': '082',
  '0186': '056', '0188': '058', '0199': '059'
};
function normPhone_(p) {
  let d = String(p || '').replace(/\D/g, '');
  if (d.indexOf('84') === 0 && d.length >= 11) d = '0' + d.slice(2);
  if (d.length === 11 && OLD_MOBILE_PREFIX[d.slice(0, 4)]) d = OLD_MOBILE_PREFIX[d.slice(0, 4)] + d.slice(4);
  return d;
}

function isTrue_(v) { return v === true || String(v).toUpperCase() === 'TRUE'; }

function pub_(o) {
  const c = {};
  Object.keys(o).forEach(function (k) { if (k !== '_row') c[k] = o[k]; });
  return c;
}

function findUser_(email) {
  email = normEmail_(email);
  if (!email) return null;
  return usersCached_().filter(function (u) { return normEmail_(u.Email) === email; })[0] || null;
}

/** Thêm vào sheet CauHinh các dòng cấu hình mới (nếu chưa có) để quản trị viên sửa được. Chạy khi quản trị viên đăng nhập. */
/** Cột Vai trò trong NguoiDung: danh sách chọn có cả "Kỹ thuật" (sheet tạo từ trước chỉ có 2 vai trò) */
function ensureRoleRule_() {
  try {
    const sh = SpreadsheetApp.getActive().getSheetByName(SHEET.USERS); if (!sh) return;
    const rule = SpreadsheetApp.newDataValidation().requireValueInList([ROLE_ADMIN, ROLE_TECH, ROLE_SALE], true).build();
    sh.getRange(2, 3, Math.max(500, sh.getLastRow()), 1).setDataValidation(rule);
  } catch (e) { /* bỏ qua */ }
}
function ensureConfigRows_() {
  ensureRoleRule_();
  try {
    const sh = sheet_(SHEET.CONFIG);
    const have = {};
    readTable_(SHEET.CONFIG).forEach(function (r) { have[String(r.Khoa).trim()] = 1; });
    const add = DEFAULT_CONFIG.filter(function (r) { return !have[r[0]]; });
    if (!add.length) return;
    const headers = headerRow_(sh);
    add.forEach(function (r) {
      const o = { Khoa: r[0], GiaTri: r[1], MoTa: r[2] || '' };
      sh.appendRow(headers.map(function (h) { return o[h] != null ? o[h] : ''; }));
    });
    cacheDel_(CACHE_CFG);
  } catch (e) { /* bỏ qua */ }
}

function getConfig_() {
  let map = cacheGet_(CACHE_CFG);
  if (!map) {
    map = {};
    DEFAULT_CONFIG.forEach(function (r) { map[r[0]] = r[1]; });
    try {
      readTable_(SHEET.CONFIG).forEach(function (r) {
        if (r.Khoa && String(r.GiaTri).trim() !== '') map[String(r.Khoa).trim()] = String(r.GiaTri);
      });
      cachePut_(CACHE_CFG, map, 300);
    } catch (e) { /* chưa setup: dùng mặc định */ }
  }
  const lists = ['GiaiDoan', 'GiaiDoanThanhCong', 'GiaiDoanKetThuc', 'GiaiDoanTuChoi', 'GiaiDoanBanGiao', 'NguonKhach', 'LoaiMai', 'LoaiDien', 'HinhThuc', 'LyDoTuChoi', 'NhomAnh', 'NhomPDF', 'NhomVideo', 'DanhMucThuVien', 'LuuTruGiaiDoan', 'XoaFileKhiGiaiDoan'];
  const cfg = {};
  Object.keys(map).forEach(function (k) {
    cfg[k] = lists.indexOf(k) >= 0
      ? String(map[k]).split(';').map(function (s) { return s.trim(); }).filter(String)
      : map[k];
  });
  cfg.LoaiKH = [TYPE_HOME, TYPE_BIZ];
  return cfg;
}

function nextId_(prefix, width) {
  const props = PropertiesService.getScriptProperties();
  const key = 'SEQ_' + prefix;
  let n = Number(props.getProperty(key)) || 0;
  if (n === 0) {
    // Lần đầu: lấy số lớn nhất đang có trong sheet
    const name = prefix === 'KH' ? SHEET.CUSTOMERS : SHEET.LOGS;
    const col = prefix === 'KH' ? 'MaKH' : 'MaCS';
    readTable_(name).forEach(function (r) {
      const m = String(r[col] || '').match(/(\d+)$/);
      if (m) n = Math.max(n, Number(m[1]));
    });
  }
  n++;
  props.setProperty(key, String(n));
  return prefix + String(n).padStart(width, '0');
}

function getLock_() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) throw new Error('Hệ thống đang bận, vui lòng thử lại sau vài giây.');
  return lock;
}

function sha256_(s) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8)
    .map(function (b) { return ((b + 256) % 256).toString(16).padStart(2, '0'); }).join('');
}

// ============================================================
//  CHỐNG TRÙNG KHÁCH HÀNG
// ============================================================
function fold_(s) {
  return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().trim();
}
/** Tên rút gọn để so sánh: bỏ dấu, bỏ xưng hô (anh, chị, cô, chú...), bỏ khoảng trắng */
function nameKey_(s) {
  let x = fold_(s).replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
  x = x.replace(/^(anh|chi|co|chu|bac|ong|ba|em|cu|thay|a|c)\s+/, '');
  x = x.replace(/^(cong ty|cty|doanh nghiep|dntn|htx)\s+(tnhh|co phan|cp)?\s*/, '');
  return x.replace(/\s/g, '');
}
/** Địa chỉ rút gọn: bỏ dấu, bỏ các chữ "số, nhà, đường, phố, thôn, xóm, khối, tổ..." */
function addrKey_(s) {
  return fold_(s).replace(/[^a-z0-9 ]/g, ' ')
    .replace(/\b(so|nha|duong|pho|ngo|ngach|hem|kiet|thon|xom|khoi|to|ap|ban|lang|xa|phuong|tp|thanh pho|tinh|huyen|quan|thi xa)\b/g, ' ')
    .replace(/\s+/g, '');
}
function distM_(a1, o1, a2, o2) {
  const R = 6371000, r = Math.PI / 180;
  const dLa = (a2 - a1) * r, dLo = (o2 - o1) * r;
  const h = Math.sin(dLa / 2) * Math.sin(dLa / 2) + Math.cos(a1 * r) * Math.cos(a2 * r) * Math.sin(dLo / 2) * Math.sin(dLo / 2);
  return 2 * R * Math.asin(Math.sqrt(h));
}
function hasLL_(c) {
  return c.ViDo !== '' && c.KinhDo !== '' && c.ViDo != null && c.KinhDo != null && isFinite(Number(c.ViDo)) && isFinite(Number(c.KinhDo));
}
function dupInfo_(c, reason) {
  const owner = (findUser_(c.NhanVienPhuTrach) || {}).HoTen || c.NhanVienPhuTrach || '';
  return {
    MaKH: c.MaKH, name: c.TenDoanhNghiep || c.HoTen, owner: owner, ownerEmail: normEmail_(c.NhanVienPhuTrach),
    GiaiDoan: c.GiaiDoan, SoDienThoai: c.SoDienThoai, DiaChi: [c.DiaChi, c.TinhThanh].filter(String).join(', '), reason: reason
  };
}
/** Tìm khách trùng (cùng SĐT) và gần trùng (Zalo, vị trí, địa chỉ, tên + nơi ở, tên doanh nghiệp) */
function dupCandidates_(d, all) {
  const res = { exact: [], similar: [] };
  const ma = d.MaKH || '';
  const ph = normPhone_(d.SoDienThoai), zl = normPhone_(d.Zalo);
  const nm = nameKey_(d.HoTen), biz = nameKey_(d.TenDoanhNghiep), addr = addrKey_(d.DiaChi), prov = fold_(d.TinhThanh);
  const ll = hasLL_(d);
  all.forEach(function (c) {
    if (c.MaKH === ma || isTrue_(c.DaXoa)) return;
    const cp = normPhone_(c.SoDienThoai), cz = normPhone_(c.Zalo);
    if (ph && ph.length >= 9 && cp === ph) { res.exact.push(dupInfo_(c, 'Trùng số điện thoại')); return; }
    const why = [];
    if ((ph && ph.length >= 9 && cz === ph) || (zl && zl.length >= 9 && (zl === cp || zl === cz))) why.push('Trùng số Zalo');
    let m = null;
    if (ll && hasLL_(c)) m = distM_(Number(d.ViDo), Number(d.KinhDo), Number(c.ViDo), Number(c.KinhDo));
    if (m !== null && m <= 30) why.push('Cùng vị trí (cách ' + Math.round(m) + 'm)');
    if (biz.length >= 4 && nameKey_(c.TenDoanhNghiep) === biz) why.push('Trùng tên doanh nghiệp');
    const sameAddr = addr.length >= 8 && addrKey_(c.DiaChi) === addr && (!prov || !c.TinhThanh || fold_(c.TinhThanh) === prov);
    if (nm.length >= 3 && nameKey_(c.HoTen) === nm && (sameAddr || (m !== null && m <= 300))) why.push('Cùng tên, ' + (sameAddr ? 'cùng địa chỉ' : 'ở gần nhau'));
    else if (sameAddr) why.push('Cùng địa chỉ');
    if (why.length) res.similar.push(dupInfo_(c, why.join(' · ')));
  });
  return res;
}
/** Nhân viên chỉ thấy tên, người phụ trách, giai đoạn của khách người khác (ẩn SĐT, địa chỉ) */
function hideOthers_(user, list) {
  return list.map(function (x) {
    if (user.role === 'admin' || x.ownerEmail === user.email) return x;
    const y = Object.assign({}, x); delete y.SoDienThoai; delete y.DiaChi; return y;
  });
}
function checkDup_(user, d) {
  const found = dupCandidates_(d || {}, readCols_(SHEET.CUSTOMERS, DUP_COLS));
  return { exact: hideOthers_(user, found.exact.slice(0, 5)), similar: hideOthers_(user, found.similar.slice(0, 8)), phone: normPhone_((d || {}).SoDienThoai) };
}

/** Quản trị: các cặp khách nghi trùng (gom theo SĐT, địa chỉ, tên, vị trí để không phải so từng cặp) */
function listDupPairs_() {
  const all = readTable_(SHEET.CUSTOMERS).filter(function (c) { return !isTrue_(c.DaXoa); });
  const ignore = {};
  JSON.parse(PropertiesService.getScriptProperties().getProperty('DUP_IGNORE') || '[]').forEach(function (k) { ignore[k] = 1; });
  const pairs = {};
  function add(a, b, reason) {
    if (a.MaKH === b.MaKH) return;
    const x = a.MaKH < b.MaKH ? a : b, y = a.MaKH < b.MaKH ? b : a, k = x.MaKH + '|' + y.MaKH;
    if (ignore[k]) return;
    if (!pairs[k]) pairs[k] = { a: x, b: y, reasons: [] };
    if (pairs[k].reasons.indexOf(reason) < 0) pairs[k].reasons.push(reason);
  }
  function bucket(keyFn) {
    const m = {};
    all.forEach(function (c) { keyFn(c).forEach(function (k) { if (k) (m[k] = m[k] || []).push(c); }); });
    return m;
  }
  function eachPair(list, fn) {
    if (list.length > 50) return; // nhóm quá lớn (ví dụ địa chỉ chung chung) thì bỏ qua
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) fn(list[i], list[j]);
  }
  const byPhone = bucket(function (c) {
    const a = normPhone_(c.SoDienThoai), z = normPhone_(c.Zalo);
    return [a.length >= 9 ? a : '', z.length >= 9 && z !== a ? z : ''];
  });
  Object.keys(byPhone).forEach(function (k) {
    eachPair(byPhone[k], function (a, b) {
      add(a, b, normPhone_(a.SoDienThoai) === normPhone_(b.SoDienThoai) ? 'Trùng số điện thoại' : 'Trùng số Zalo');
    });
  });
  const byAddr = bucket(function (c) { const a = addrKey_(c.DiaChi); return [a.length >= 8 ? a + '|' + fold_(c.TinhThanh) : '']; });
  Object.keys(byAddr).forEach(function (k) { eachPair(byAddr[k], function (a, b) { add(a, b, 'Cùng địa chỉ'); }); });
  const byBiz = bucket(function (c) { const b = nameKey_(c.TenDoanhNghiep); return [b.length >= 4 ? b : '']; });
  Object.keys(byBiz).forEach(function (k) { eachPair(byBiz[k], function (a, b) { add(a, b, 'Trùng tên doanh nghiệp'); }); });
  const byName = bucket(function (c) { const n = nameKey_(c.HoTen); return [n.length >= 3 ? n : '']; });
  Object.keys(byName).forEach(function (k) {
    eachPair(byName[k], function (a, b) {
      if (hasLL_(a) && hasLL_(b) && distM_(Number(a.ViDo), Number(a.KinhDo), Number(b.ViDo), Number(b.KinhDo)) <= 300) add(a, b, 'Cùng tên, ở gần nhau');
    });
  });
  // Vị trí: chia lưới ~45m, so với 9 ô lân cận
  const G = 0.0004, grid = {};
  all.forEach(function (c) {
    if (!hasLL_(c)) return;
    const k = Math.floor(Number(c.ViDo) / G) + ',' + Math.floor(Number(c.KinhDo) / G);
    (grid[k] = grid[k] || []).push(c);
  });
  Object.keys(grid).forEach(function (k) {
    const p = k.split(',').map(Number);
    grid[k].forEach(function (a) {
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
        (grid[(p[0] + dx) + ',' + (p[1] + dy)] || []).forEach(function (b) {
          if (a.MaKH >= b.MaKH) return;
          const m = distM_(Number(a.ViDo), Number(a.KinhDo), Number(b.ViDo), Number(b.KinhDo));
          if (m <= 30) add(a, b, 'Cùng vị trí (cách ' + Math.round(m) + 'm)');
        });
      }
    });
  });
  const ownerOf = function (c) { return (findUser_(c.NhanVienPhuTrach) || {}).HoTen || c.NhanVienPhuTrach || ''; };
  return Object.keys(pairs).map(function (k) {
    const p = pairs[k];
    const a = pub_(p.a), b = pub_(p.b);
    a._owner = ownerOf(p.a); b._owner = ownerOf(p.b);
    return { a: a, b: b, reasons: p.reasons, strong: p.reasons.some(function (r) { return /số điện thoại|Zalo/.test(r); }) };
  }).sort(function (x, y) { return (y.strong ? 1 : 0) - (x.strong ? 1 : 0) || y.reasons.length - x.reasons.length; }).slice(0, 200);
}

function ignoreDup_(a, b) {
  const k = [String(a), String(b)].sort().join('|');
  const props = PropertiesService.getScriptProperties();
  let list = JSON.parse(props.getProperty('DUP_IGNORE') || '[]');
  if (list.indexOf(k) < 0) list.push(k);
  while (JSON.stringify(list).length > 8500) list.shift();
  props.setProperty('DUP_IGNORE', JSON.stringify(list));
  return { ok: true };
}

/** Gộp khách "remove" vào khách "keep": điền thông tin còn thiếu, chuyển toàn bộ lịch sử chăm sóc, ẩn khách bị gộp */
function mergeCustomers_(admin, keep, remove) {
  if (!keep || !remove || keep === remove) throw new Error('Chọn 2 khách khác nhau để gộp.');
  const lock = getLock_();
  try {
    const k = findCustomerFast_(keep), r = findCustomerFast_(remove);
    const now = nowStr_();
    const upd = {};
    CUSTOMER_EDITABLE.forEach(function (f) {
      if (f === 'ViDo' || f === 'KinhDo' || f === 'GhiChu') return;
      const kv = k[f], rv = r[f];
      if ((kv === '' || kv == null) && rv !== '' && rv != null) upd[f] = rv;
    });
    if (!hasLL_(k) && hasLL_(r)) { upd.ViDo = r.ViDo; upd.KinhDo = r.KinhDo; }
    const kp = normPhone_(k.SoDienThoai), rp = normPhone_(r.SoDienThoai);
    let phoneNote = '';
    if (rp && rp !== kp) {
      if (!k.Zalo && !upd.Zalo) upd.Zalo = rp; else if (normPhone_(k.Zalo) !== rp) phoneNote = ', SĐT khác: ' + rp;
    }
    const note = 'Gộp từ ' + r.MaKH + ' (' + (r.TenDoanhNghiep || r.HoTen) + phoneNote + ') ngày ' + now.slice(0, 10);
    upd.GhiChu = [k.GhiChu, r.GhiChu, note].filter(function (x) { return x; }).join('\n');
    upd.NgayCapNhat = now;
    Object.assign(upd, moveFiles_(r, k)); // chuyển ảnh/PDF sang khách được giữ
    updateCells_(SHEET.CUSTOMERS, k._row, upd);

    // Chuyển toàn bộ lịch sử chăm sóc sang khách được giữ (1 lệnh thay thế trên cột MaKH)
    const logSh = sheet_(SHEET.LOGS);
    const lh = headerRow_(logSh);
    const col = lh.indexOf('MaKH') + 1;
    const last = logSh.getLastRow();
    if (col > 0 && last >= 2) logSh.getRange(2, col, last - 1, 1).createTextFinder(r.MaKH).matchEntireCell(true).replaceAllWith(k.MaKH);

    updateCells_(SHEET.CUSTOMERS, r._row, { DaXoa: true, GhiChu: [r.GhiChu, 'Đã gộp vào ' + k.MaKH].filter(function (x) { return x; }).join('\n'), NgayCapNhat: now });
    appendLog_({ MaKH: k.MaKH, HinhThuc: 'Hệ thống', NoiDung: 'Gộp khách ' + r.MaKH + ' (' + (r.TenDoanhNghiep || r.HoTen) + ') vào khách này', NguoiGhi: admin.email });
    return { customer: pub_(Object.assign({}, k, upd)), logs: logsFor_(k.MaKH), removed: r.MaKH };
  } finally {
    lock.releaseLock();
  }
}

function escHtml_(s) {
  return String(s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}


// ============================================================
//  ẢNH & TÀI LIỆU PDF CỦA KHÁCH (lưu trên Google Drive của chủ script)
//  Mỗi khách: ảnh không giới hạn + tối đa 30 video + 5 file PDF. Thay / xóa → file cũ vào Thùng rác Drive (30 ngày sau Google tự xóa hẳn).
// ============================================================
const MAX_IMG = 0; // 0 = không giới hạn số ảnh / khách (mỗi lần thêm tối đa 50 ảnh — giới hạn ở app)
const MAX_PDF = 5;
const MAX_VIDEO = 30;
const VIDEO_MAX_BYTES = 100 * 1024 * 1024;
const FILE_RULES = {
  img: { max: MAX_IMG, label: 'ảnh', group: 'NhomAnh' },
  pdf: { max: MAX_PDF, label: 'file PDF', group: 'NhomPDF' },
  video: { max: MAX_VIDEO, label: 'video', group: 'NhomVideo' }
};
const IMG_MAX_BYTES = 5 * 1024 * 1024;
const PDF_MAX_BYTES = 20 * 1024 * 1024;
const THUMB_MAX_BYTES = 300 * 1024;
const FILES_ROOT_NAME = 'Solar Sông Lam – Tệp khách hàng';

/** Chạy 1 lần trong trình soạn Apps Script để cấp quyền Google Drive và tạo sheet/thư mục. */
function setupFiles() {
  ensureConfigRows_();
  ensurePurgeTrigger_();
  ensureFilesSheet_();
  ensureCols_(SHEET.CUSTOMERS);
  const root = filesRoot_();
  Logger.log('Thư mục lưu ảnh/PDF/video: ' + root.getUrl());
  // Kiểm tra đường tải file lớn (Drive API)
  try {
    const id = driveUploadB64_(root.getId(), 'kiem-tra.txt', 'text/plain', Utilities.base64Encode('ok'));
    DriveApp.getFileById(id).setTrashed(true);
    Logger.log('✅ Tải file lớn (video, PDF > 8 MB): hoạt động.');
  } catch (e) {
    Logger.log('⚠️ Tải file lớn chưa hoạt động: ' + e.message);
  }
}

function ensureFilesSheet_() {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(SHEET.FILES);
  if (!sh) {
    sh = ss.insertSheet(SHEET.FILES);
    sh.getRange(1, 1, 1, HEADERS.TepDinhKem.length).setValues([HEADERS.TepDinhKem]).setFontWeight('bold').setBackground('#fde68a');
    sh.setFrozenRows(1);
  }
  if (headerRow_(sh).indexOf('TieuDe') < 0) ensureCols_(SHEET.FILES); // thêm cột Tên / nội dung
  return sh;
}

function filesRoot_() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('FILES_ROOT');
  if (id) {
    try { const f = DriveApp.getFolderById(id); if (!f.isTrashed()) return f; } catch (e) { /* tạo lại */ }
  }
  const root = DriveApp.createFolder(FILES_ROOT_NAME);
  props.setProperty('FILES_ROOT', root.getId());
  return root;
}

/** Thư mục riêng của khách, ví dụ "KH00012 – Nguyễn Văn Hùng" */
function custFolder_(rec, create) {
  const props = PropertiesService.getScriptProperties();
  const key = 'FD_' + rec.MaKH;
  const id = props.getProperty(key);
  if (id) {
    try { const f = DriveApp.getFolderById(id); if (!f.isTrashed()) return f; } catch (e) { /* tạo lại */ }
  }
  if (!create) return null;
  const name = (rec.MaKH + ' – ' + (rec.TenDoanhNghiep || rec.HoTen || '')).replace(/[\\/:*?"<>|]/g, ' ').slice(0, 120);
  const f = filesRoot_().createFolder(name);
  props.setProperty(key, f.getId());
  return f;
}

function filesOf_(ma) {
  ensureFilesSheet_();
  return readTable_(SHEET.FILES).filter(function (f) { return f.MaKH === ma; });
}

function fileMeta_(f) {
  return { MaTep: f.MaTep, MaKH: f.MaKH, Loai: f.Loai, Nhom: f.Nhom, TenFile: f.TenFile, MimeType: f.MimeType,
    KichThuoc: Number(f.KichThuoc) || 0, NgayTai: f.NgayTai, NguoiTai: f.NguoiTai, TieuDe: f.TieuDe || '' };
}

/** Đọc NHIỀU file ảnh nhỏ trên Drive CÙNG LÚC (UrlFetchApp.fetchAll, 25 file / đợt) → { fileId: dataURL }.
    File nào lỗi thì đọc lại kiểu cũ (DriveApp) cho chắc. */
function driveThumbs_(ids) {
  const out = {}, uniq = [];
  (ids || []).forEach(function (id) { if (id && uniq.indexOf(id) < 0) uniq.push(id); });
  if (!uniq.length) return out;
  const tok = ScriptApp.getOAuthToken();
  for (let i = 0; i < uniq.length; i += 25) {
    const part = uniq.slice(i, i + 25);
    let res = [];
    try {
      res = UrlFetchApp.fetchAll(part.map(function (id) {
        return { url: 'https://www.googleapis.com/drive/v3/files/' + id + '?alt=media&supportsAllDrives=true', headers: { Authorization: 'Bearer ' + tok }, muteHttpExceptions: true };
      }));
    } catch (e) { res = []; }
    part.forEach(function (id, k) {
      const r = res[k];
      try {
        if (r && r.getResponseCode() === 200) {
          const h = (r.getHeaders && r.getHeaders()) || {}, ct = String(h['Content-Type'] || h['content-type'] || 'image/jpeg').split(';')[0];
          out[id] = 'data:' + (/^image\//.test(ct) ? ct : 'image/jpeg') + ';base64,' + Utilities.base64Encode(r.getContent());
          return;
        }
      } catch (e) { /* đọc lại bên dưới */ }
      try { const b = DriveApp.getFileById(id).getBlob(); out[id] = 'data:' + (b.getContentType() || 'image/jpeg') + ';base64,' + Utilities.base64Encode(b.getBytes()); } catch (e) { out[id] = ''; }
    });
  }
  return out;
}
function thumbIdOf_(f) { return (f.Loai === 'img' || (f.Loai === 'video' && f.ThumbId)) ? (f.ThumbId || f.FileId) : ''; }
function thumbOf_(f) {
  if (f.Loai !== 'img' && f.Loai !== 'video') return '';
  if (f.Loai === 'video' && !f.ThumbId) return '';
  try {
    const b = DriveApp.getFileById(f.ThumbId || f.FileId).getBlob();
    return 'data:' + (b.getContentType() || 'image/jpeg') + ';base64,' + Utilities.base64Encode(b.getBytes());
  } catch (e) { return ''; }
}

function trashDrive_(id) {
  if (!id) return;
  try { DriveApp.getFileById(id).setTrashed(true); } catch (e) { /* đã xóa / không còn */ }
}

/** Cập nhật số ảnh/PDF trên dòng khách (giữ nguyên các ô khác). Gọi khi đang giữ khóa. */
function touchFileCounts_(ma, files) {
  const rec = findCustomerFast_(ma);
  const upd = {
    SoAnh: files.filter(function (f) { return f.Loai === 'img'; }).length,
    SoPDF: files.filter(function (f) { return f.Loai === 'pdf'; }).length,
    SoVideo: files.filter(function (f) { return f.Loai === 'video'; }).length,
    TepCapNhat: Date.now(), CapNhatMs: Date.now()
  };
  updateCells_(SHEET.CUSTOMERS, rec._row, upd, rec);
  return pub_(Object.assign({}, rec, upd));
}

function deleteFileRows_(rows) {
  const sh = sheet_(SHEET.FILES);
  rows.map(function (f) { return f._row; }).sort(function (a, b) { return b - a; })
    .forEach(function (r) { sh.deleteRow(r); });
}

/** Ảnh nhỏ lưu đệm 6 giờ trong CacheService: mở danh sách ảnh không phải đọc Drive từng file */
const THUMB_TTL = 21600;
function listFiles_(user, ma) {
  const rec = findCustomerFast_(ma);
  checkOwn_(user, rec);
  const rows = filesOf_(ma);
  const cache = CacheService.getScriptCache();
  const keys = rows.filter(function (f) { return f.Loai === 'img' || (f.Loai === 'video' && f.ThumbId); }).map(function (f) { return 'TH_' + f.MaTep; });
  let hit = {};
  try { hit = keys.length ? cache.getAll(keys) : {}; } catch (e) { hit = {}; }
  const put = {};
  // Chỉ đọc từ Drive ảnh nhỏ của 12 ảnh mới nhất + video; ảnh khác (chưa có sẵn) app tự xin dần khi cần (getThumbs)
  const recentImg = {};
  rows.filter(function (f) { return f.Loai === 'img'; }).sort(function (a, b) { return String(b.NgayTai).localeCompare(String(a.NgayTai)) || String(b.MaTep).localeCompare(String(a.MaTep)); })
    .slice(0, LIST_THUMBS).forEach(function (f) { recentImg[f.MaTep] = 1; });
  const need = rows.filter(function (f) { return thumbIdOf_(f) && !hit['TH_' + f.MaTep] && (f.Loai === 'video' || recentImg[f.MaTep]); });
  const got = driveThumbs_(need.map(thumbIdOf_)); // đọc song song
  const files = rows.map(function (f) {
    const m = fileMeta_(f);
    if (f.Loai === 'img' || f.Loai === 'video') {
      const h = hit['TH_' + f.MaTep];
      if (h) m.thumb = h;
      else if (f.Loai === 'video' || recentImg[f.MaTep]) { m.thumb = got[thumbIdOf_(f)] || ''; if (m.thumb && m.thumb.length < 95000) put['TH_' + f.MaTep] = m.thumb; }
      else { m.thumb = ''; m.thumbLater = true; }
    } else m.thumb = '';
    return m;
  });
  try { if (Object.keys(put).length) cache.putAll(put, THUMB_TTL); } catch (e) { /* bỏ qua */ }
  return { files: files, stamp: rec.TepCapNhat || '' };
}

const LIST_THUMBS = 12;
/** Ảnh nhỏ của nhiều ảnh (tối đa 24 / lần) — app xin dần khi người dùng xem tới */
function getThumbs_(user, ma, ids) {
  checkOwn_(user, findCustomerFast_(ma));
  const want = {}; (ids || []).slice(0, 24).forEach(function (x) { want[String(x)] = 1; });
  const rows = filesOf_(ma).filter(function (f) { return want[f.MaTep]; });
  const cache = CacheService.getScriptCache();
  let hit = {};
  try { hit = rows.length ? cache.getAll(rows.map(function (f) { return 'TH_' + f.MaTep; })) : {}; } catch (e) { hit = {}; }
  const out = {}, put = {};
  const got = driveThumbs_(rows.filter(function (f) { return !hit['TH_' + f.MaTep]; }).map(thumbIdOf_));
  rows.forEach(function (f) {
    const t = hit['TH_' + f.MaTep] || got[thumbIdOf_(f)] || '';
    out[f.MaTep] = t || '';
    if (!hit['TH_' + f.MaTep] && t && t.length < 95000) put['TH_' + f.MaTep] = t;
  });
  try { if (Object.keys(put).length) cache.putAll(put, THUMB_TTL); } catch (e) { /* bỏ qua */ }
  return { thumbs: out };
}
/** Kích thước thật của dữ liệu base64 (không cần giải mã cả file) */
function b64Size_(b64) {
  const n = b64.length, pad = b64.slice(-2) === '==' ? 2 : b64.slice(-1) === '=' ? 1 : 0;
  return Math.floor(n * 3 / 4) - pad;
}
/** Tải file lên Drive bằng Drive API, gửi thẳng chuỗi base64 → không phải giải mã file lớn trong bộ nhớ Apps Script */
function driveUploadB64_(folderId, name, mime, b64) {
  const b = 'sslb' + Date.now();
  const body = '--' + b + '\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n' +
    JSON.stringify({ name: name, mimeType: mime, parents: [folderId] }) + '\r\n--' + b + '\r\nContent-Type: ' + mime +
    '\r\nContent-Transfer-Encoding: base64\r\n\r\n' + b64 + '\r\n--' + b + '--';
  const r = UrlFetchApp.fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id&supportsAllDrives=true', {
    method: 'post', contentType: 'multipart/related; boundary=' + b, payload: body,
    headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, muteHttpExceptions: true
  });
  if (r.getResponseCode() !== 200) throw new Error('DRIVE_API ' + r.getResponseCode() + ': ' + r.getContentText().slice(0, 200));
  return JSON.parse(r.getContentText()).id;
}

/* TẢI FILE LỚN (video đến 100 MB) THEO TỪNG ĐOẠN:
   app gửi upStart → nhiều lần upChunk (mỗi lần 8 MB, nối thẳng vào phiên tải lên của Google Drive)
   → rồi gửi lệnh lưu như cũ kèm upId thay cho data. File nằm tạm trong thư mục "_Đang tải lên" đến khi lưu xong. */
const UP_CHUNK = 8 * 1024 * 1024; // bội số của 256 KB (yêu cầu của Drive)
const UP_MAX = 100 * 1024 * 1024;
function upTmpFolder_() {
  const root = filesRoot_(), it = root.getFoldersByName('_Đang tải lên');
  return it.hasNext() ? it.next() : root.createFolder('_Đang tải lên');
}
function upGet_(user, id) {
  const raw = CacheService.getScriptCache().get('UP_' + String(id || ''));
  const st = raw ? JSON.parse(raw) : null;
  if (!st || st.email !== user.email) throw new Error('Phiên tải lên đã hết hạn — vui lòng chọn lại file.');
  return st;
}
function upPut_(id, st) { CacheService.getScriptCache().put('UP_' + id, JSON.stringify(st), 21600); }
function upStart_(user, d) {
  const size = Math.floor(Number(d.size) || 0);
  if (size <= 0) throw new Error('File trống.');
  if (size > UP_MAX) throw new Error('File quá lớn (tối đa 100 MB).');
  const mime = /^(video\/[\w.+-]+|application\/pdf|image\/jpeg)$/.test(String(d.mime || '')) ? String(d.mime) : 'application/octet-stream';
  const id = Utilities.getUuid();
  const r = UrlFetchApp.fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id&supportsAllDrives=true', {
    method: 'post', contentType: 'application/json; charset=UTF-8',
    payload: JSON.stringify({ name: 'dang-tai_' + id, mimeType: mime, parents: [upTmpFolder_().getId()] }),
    headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken(), 'X-Upload-Content-Type': mime, 'X-Upload-Content-Length': String(size) },
    muteHttpExceptions: true
  });
  const h = r.getHeaders(), url = h.Location || h.location;
  if (r.getResponseCode() !== 200 || !url) throw new Error('Không mở được phiên tải lên Google Drive (' + r.getResponseCode() + '). Quản trị viên kiểm tra quyền Drive (chạy lại setupFiles).');
  upPut_(id, { url: url, size: size, email: user.email, next: 0, fileId: '' });
  return { upId: id, chunk: UP_CHUNK };
}
function upChunk_(user, d) {
  const st = upGet_(user, d.upId), start = Math.floor(Number(d.start) || 0);
  if (st.fileId) return { next: st.size, done: true };
  if (start !== st.next) return { next: st.next, done: false }; // gửi lại đoạn đã nhận / lệch: báo app vị trí đúng
  const bytes = Utilities.base64Decode(String(d.data || '').replace(/\s/g, ''));
  if (!bytes.length || (start + bytes.length < st.size && bytes.length % (256 * 1024))) throw new Error('Đoạn file không hợp lệ.');
  const end = start + bytes.length - 1;
  if (end >= st.size) throw new Error('Đoạn file vượt kích thước đã khai báo.');
  const r = UrlFetchApp.fetch(st.url, {
    method: 'put', contentType: 'application/octet-stream', payload: bytes, followRedirects: false,
    headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken(), 'Content-Range': 'bytes ' + start + '-' + end + '/' + st.size },
    muteHttpExceptions: true
  });
  const code = r.getResponseCode();
  if (code === 200 || code === 201) {
    st.fileId = JSON.parse(r.getContentText()).id; st.next = st.size;
  } else if (code === 308) {
    const h = r.getHeaders(), rg = String(h.Range || h.range || ''), m = /bytes=0-(\d+)/.exec(rg);
    st.next = m ? Number(m[1]) + 1 : 0;
  } else throw new Error('Google Drive chưa nhận đoạn file (' + code + '). Vui lòng thử lại.');
  upPut_(d.upId, st);
  return { next: st.next, done: !!st.fileId };
}
/** Nguồn file cho các lệnh lưu: dữ liệu base64 gửi kèm (file nhỏ) hoặc file đã tải lên theo đoạn (upId) */
function mediaSrc_(user, d) {
  if (d.upId) {
    const st = upGet_(user, d.upId);
    if (!st.fileId) throw new Error('File chưa tải lên xong — vui lòng thử lại.');
    let head;
    try {
      const r = UrlFetchApp.fetch('https://www.googleapis.com/drive/v3/files/' + st.fileId + '?alt=media&supportsAllDrives=true', {
        headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken(), Range: 'bytes=0-23' }, muteHttpExceptions: true });
      head = r.getContent().slice(0, 24);
    } catch (e) { head = DriveApp.getFileById(st.fileId).getBlob().getBytes().slice(0, 24); }
    const drop = function () { trashDrive_(st.fileId); CacheService.getScriptCache().remove('UP_' + d.upId); };
    return {
      size: st.size, head: head, drop: drop,
      store: function (folder, name) {
        const f = DriveApp.getFileById(st.fileId);
        f.moveTo(folder); f.setName(name);
        CacheService.getScriptCache().remove('UP_' + d.upId);
        return f;
      }
    };
  }
  const data = String(d.data || '').replace(/\s/g, '');
  if (!data) throw new Error('Chưa có file.');
  let head;
  try { head = Utilities.base64Decode(data.slice(0, 24)); } catch (e) { throw new Error('Dữ liệu file bị lỗi, vui lòng chọn lại.'); }
  const size = b64Size_(data);
  return {
    size: size, head: head, drop: function () {},
    // File nhỏ: tạo thẳng; file lớn: gửi Drive API dạng base64 để không tràn bộ nhớ
    store: function (folder, name, mime) {
      if (size <= 8 * 1024 * 1024) return folder.createFile(Utilities.newBlob(Utilities.base64Decode(data), mime, name));
      try { return DriveApp.getFileById(driveUploadB64_(folder.getId(), name, mime, data)); }
      catch (e) {
        if (size > 12 * 1024 * 1024) throw new Error('Không lưu được file lớn lên Google Drive. Quản trị viên kiểm tra quyền Drive (chạy lại setupFiles). Chi tiết: ' + e.message);
        return folder.createFile(Utilities.newBlob(Utilities.base64Decode(data), mime, name));
      }
    }
  };
}
/** Dọn file tải dở (bỏ ngang quá 1 ngày) — chạy cùng lịch dọn hằng đêm */
function upCleanTmp_() {
  try {
    const it = filesRoot_().getFoldersByName('_Đang tải lên'); if (!it.hasNext()) return;
    const files = it.next().getFiles(), old = Date.now() - 86400000;
    while (files.hasNext()) { const f = files.next(); if (f.getDateCreated().getTime() < old) f.setTrashed(true); }
  } catch (e) { /* bỏ qua */ }
}

function uploadFile_(user, d) {
  ensureCols_(SHEET.CUSTOMERS);
  ensureFilesSheet_();
  const cfg = getConfig_();
  const rec0 = findCustomerFast_(d.MaKH);
  checkOwn_(user, rec0);
  const loai = FILE_RULES[d.Loai] ? d.Loai : '';
  if (!loai) throw new Error('Chỉ nhận ảnh, video hoặc file PDF.');
  const groups = cfg[FILE_RULES[loai].group] || [];
  const nhom = groups.indexOf(d.Nhom) >= 0 ? d.Nhom : (groups[groups.length - 1] || 'Khác');
  const tieuDe = String(d.TieuDe || '').trim().slice(0, 120);
  const src = mediaSrc_(user, d);
  const size = src.size, head = src.head;
  let mime = 'image/jpeg', ext = '.jpg';
  try {
  if (loai === 'img' && size > IMG_MAX_BYTES) throw new Error('Ảnh quá lớn (tối đa 5 MB).');
  if (loai === 'pdf') {
    if (size > PDF_MAX_BYTES) throw new Error('File PDF quá lớn (tối đa 20 MB).');
    if (!(head[0] === 37 && head[1] === 80 && head[2] === 68 && head[3] === 70)) throw new Error('File không phải PDF.');
    mime = 'application/pdf'; ext = '.pdf';
  }
  if (loai === 'video') {
    if (size > VIDEO_MAX_BYTES) throw new Error('Video quá lớn (tối đa 100 MB).');
    const isWebm = head[0] === 26 && head[1] === 69 && head[2] === -33 && head[3] === -93;         // 1A 45 DF A3
    const isMp4 = head[4] === 102 && head[5] === 116 && head[6] === 121 && head[7] === 112;       // 'ftyp'
    if (!isWebm && !isMp4) throw new Error('File không phải video (chỉ nhận MP4, MOV, WebM).');
    if (isWebm) { mime = 'video/webm'; ext = '.webm'; }
    else if (/quicktime/i.test(d.MimeType || '')) { mime = 'video/quicktime'; ext = '.mov'; }
    else { mime = 'video/mp4'; ext = '.mp4'; }
  }
  } catch (e) { src.drop(); throw e; }

  let folder;
  let lock = getLock_();
  try { folder = custFolder_(rec0, true); } finally { lock.releaseLock(); }

  const stamp = Utilities.formatDate(new Date(), tz_(), 'yyyyMMdd_HHmmss');
  const base = ((tieuDe || nhom) + ' ' + stamp).replace(/[\\/:*?"<>|]/g, ' ');
  const name = base + ext;
  const file = src.store(folder, name, mime);
  let thumbFile = null;
  if ((loai === 'img' || loai === 'video') && d.thumb) {
    try {
      const tb = Utilities.base64Decode(String(d.thumb));
      if (tb.length <= THUMB_MAX_BYTES) thumbFile = folder.createFile(Utilities.newBlob(tb, 'image/jpeg', 'nho_' + base + '.jpg'));
    } catch (e) { thumbFile = null; }
  }

  let removed = [], customer, row;
  lock = getLock_();
  try {
    const files = filesOf_(rec0.MaKH);
    // Thay: chỉ thay đúng file được chọn. Thêm mới: không vượt 30 video / 5 PDF (ảnh không giới hạn).
    removed = files.filter(function (f) { return d.replace && f.MaTep === d.replace && f.Loai === loai; });
    if (user.role === 'tech' && removed.some(function (f) { return normEmail_(f.NguoiTai) !== user.email; })) throw new Error('Kỹ thuật chỉ được thay file do mình tải lên.');
    const left = files.filter(function (f) { return removed.indexOf(f) < 0; });
    const max = FILE_RULES[loai].max;
    if (max && left.filter(function (f) { return f.Loai === loai; }).length >= max) {
      file.setTrashed(true); if (thumbFile) thumbFile.setTrashed(true);
      throw new Error('Mỗi khách tối đa ' + max + ' ' + FILE_RULES[loai].label + '. Hãy xóa hoặc thay file cũ.');
    }
    row = {
      MaTep: nextId_('TEP', 6), MaKH: rec0.MaKH, Loai: loai, Nhom: nhom,
      TenFile: String(d.TenFile || name).slice(0, 200), MimeType: mime, KichThuoc: size,
      FileId: file.getId(), ThumbId: thumbFile ? thumbFile.getId() : '', NgayTai: nowStr_(), NguoiTai: user.email, TieuDe: tieuDe
    };
    const sh = sheet_(SHEET.FILES);
    const headers = headerRow_(sh);
    deleteFileRows_(removed);
    sh.appendRow(headers.map(function (h) { return toCell_(h, row[h]); }));
    customer = touchFileCounts_(rec0.MaKH, left.concat([row]));
  } finally {
    lock.releaseLock();
  }
  removed.forEach(function (f) { trashDrive_(f.FileId); trashDrive_(f.ThumbId); });
  const meta = fileMeta_(row);
  meta.thumb = thumbFile && d.thumb ? 'data:image/jpeg;base64,' + d.thumb : '';
  if (meta.thumb && meta.thumb.length < 95000) { try { CacheService.getScriptCache().put('TH_' + row.MaTep, meta.thumb, THUMB_TTL); } catch (e) { /* bỏ qua */ } }
  return { file: meta, removed: removed.map(function (f) { return f.MaTep; }), customer: customer };
}

function findFileRow_(maTep) {
  ensureFilesSheet_();
  const f = readTable_(SHEET.FILES).filter(function (x) { return x.MaTep === maTep; })[0];
  if (!f) throw new Error('Không tìm thấy file (có thể đã bị xóa).');
  return f;
}

function techOwnFile_(user, f) {
  if (user.role === 'tech' && normEmail_(f.NguoiTai) !== user.email) throw new Error('Kỹ thuật chỉ được đổi tên / xóa file do mình tải lên.');
}
function deleteFile_(user, maTep) {
  const f0 = findFileRow_(maTep);
  checkOwn_(user, findCustomerFast_(f0.MaKH));
  techOwnFile_(user, f0);
  let customer;
  const lock = getLock_();
  try {
    const f = findFileRow_(maTep);
    deleteFileRows_([f]);
    customer = touchFileCounts_(f.MaKH, filesOf_(f.MaKH));
  } finally {
    lock.releaseLock();
  }
  trashDrive_(f0.FileId); trashDrive_(f0.ThumbId);
  return { ok: true, customer: customer };
}

/** Tải từng phần (để mở file lớn mà không tràn bộ nhớ): đọc đúng đoạn byte cần qua Drive API */
function getFileChunk_(user, maTep, start, len) {
  const f = findFileRow_(maTep);
  checkOwn_(user, findCustomerFast_(f.MaKH));
  return readDriveChunk_(f.FileId, Number(f.KichThuoc) || 0, start, len, f.MimeType);
}
function readDriveChunk_(fileId, total, start, len, mime) {
  const f = { FileId: fileId, MimeType: mime };
  len = Math.max(1, Math.min(len || 6291456, 6291456));
  if (!total) total = DriveApp.getFileById(fileId).getSize();
  const end = Math.min(total, start + len) - 1;
  let bytes;
  try {
    const r = UrlFetchApp.fetch('https://www.googleapis.com/drive/v3/files/' + f.FileId + '?alt=media&supportsAllDrives=true', {
      headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken(), Range: 'bytes=' + start + '-' + end }, muteHttpExceptions: true
    });
    if (r.getResponseCode() !== 206 && r.getResponseCode() !== 200) throw new Error('DRIVE_API ' + r.getResponseCode());
    bytes = r.getContent();
    if (r.getResponseCode() === 200 && bytes.length > end - start + 1) bytes = bytes.slice(start, end + 1);
  } catch (e) {
    bytes = DriveApp.getFileById(f.FileId).getBlob().getBytes().slice(start, end + 1); // dự phòng
  }
  return { data: Utilities.base64Encode(bytes), start: start, total: total, mime: f.MimeType };
}

function renameFile_(user, maTep, tieuDe) {
  const f0 = findFileRow_(maTep);
  checkOwn_(user, findCustomerFast_(f0.MaKH));
  techOwnFile_(user, f0);
  tieuDe = String(tieuDe || '').trim().slice(0, 120);
  let customer, meta;
  const lock = getLock_();
  try {
    const f = findFileRow_(maTep);
    const sh = sheet_(SHEET.FILES);
    sh.getRange(f._row, headerRow_(sh).indexOf('TieuDe') + 1).setValue(tieuDe);
    f.TieuDe = tieuDe;
    meta = fileMeta_(f);
    customer = touchFileCounts_(f.MaKH, filesOf_(f.MaKH));
  } finally {
    lock.releaseLock();
  }
  return { file: meta, customer: customer };
}

/** Đổi loại (nhóm) cho nhiều file của 1 khách cùng lúc — cùng kiểu file (ảnh / video / PDF) */
function setFileGroup_(user, maTeps, nhom) {
  maTeps = (Array.isArray(maTeps) ? maTeps : [maTeps]).filter(Boolean).slice(0, 200);
  nhom = String(nhom || '').trim();
  if (!maTeps.length) throw new Error('Chưa chọn file.');
  const f0 = findFileRow_(maTeps[0]);
  checkOwn_(user, findCustomerFast_(f0.MaKH));
  const lists = { img: 'NhomAnh', video: 'NhomVideo', pdf: 'NhomPDF' }, cfg = getConfig_();
  const allowed = cfg[lists[f0.Loai]] || [];
  if (allowed.length && allowed.indexOf(nhom) < 0) throw new Error('Loại "' + nhom + '" không có trong danh sách.');
  let customer, files = [];
  const lock = getLock_();
  try {
    const sh = sheet_(SHEET.FILES), col = headerRow_(sh).indexOf('Nhom') + 1;
    const all = filesOf_(f0.MaKH);
    maTeps.forEach(function (id) {
      const f = all.filter(function (x) { return x.MaTep === id; })[0];
      if (!f) throw new Error('Không tìm thấy file (có thể đã bị xóa).');
      if (f.Loai !== f0.Loai) throw new Error('Chỉ đổi loại cho các file cùng kiểu (ảnh / video / PDF).');
      techOwnFile_(user, f);
    });
    all.forEach(function (f) {
      if (maTeps.indexOf(f.MaTep) < 0) return;
      sh.getRange(f._row, col).setValue(nhom); f.Nhom = nhom; files.push(fileMeta_(f));
    });
    customer = touchFileCounts_(f0.MaKH, all);
  } finally { lock.releaseLock(); }
  return { files: files, customer: customer };
}

function getFile_(user, maTep) {
  const f = findFileRow_(maTep);
  checkOwn_(user, findCustomerFast_(f.MaKH));
  const b = DriveApp.getFileById(f.FileId).getBlob();
  return { name: f.TenFile, mime: f.MimeType || b.getContentType(), data: Utilities.base64Encode(b.getBytes()) };
}

/** Xóa khách: cả thư mục của khách vào Thùng rác Drive, bỏ các dòng trong sheet. Gọi khi đang giữ khóa. */
function removeAllFiles_(ma) {
  if (!SpreadsheetApp.getActive().getSheetByName(SHEET.FILES)) return;
  const files = filesOf_(ma);
  deleteFileRows_(files);
  const id = PropertiesService.getScriptProperties().getProperty('FD_' + ma);
  if (id) { try { DriveApp.getFolderById(id).setTrashed(true); } catch (e) { /* bỏ qua */ } }
  files.forEach(function (f) { trashDrive_(f.FileId); trashDrive_(f.ThumbId); });
}

/** Gộp khách: chuyển ảnh/PDF của khách bị gộp sang khách được giữ. Trả về số lượng mới cho khách giữ. */
function moveFiles_(r, k) {
  if (!SpreadsheetApp.getActive().getSheetByName(SHEET.FILES)) return {};
  const rf = filesOf_(r.MaKH);
  if (!rf.length) return {};
  const sh = sheet_(SHEET.FILES);
  const col = headerRow_(sh).indexOf('MaKH') + 1;
  const folder = custFolder_(k, true);
  rf.forEach(function (f) {
    sh.getRange(f._row, col).setValue(k.MaKH);
    [f.FileId, f.ThumbId].forEach(function (id) {
      if (id) { try { DriveApp.getFileById(id).moveTo(folder); } catch (e) { /* bỏ qua */ } }
    });
  });
  const old = custFolder_(r, false);
  if (old) { try { old.setTrashed(true); } catch (e) { /* bỏ qua */ } }
  const all = filesOf_(k.MaKH);
  return {
    SoAnh: all.filter(function (f) { return f.Loai === 'img'; }).length,
    SoPDF: all.filter(function (f) { return f.Loai === 'pdf'; }).length,
    SoVideo: all.filter(function (f) { return f.Loai === 'video'; }).length,
    TepCapNhat: Date.now(), CapNhatMs: Date.now()
  };
}

// ---------- MỞ LINK GOOGLE MAPS RÚT GỌN (maps.app.goo.gl …) ĐỂ LẤY TỌA ĐỘ ----------
// Chỉ đi theo các link thuộc Google Maps; trả về chuỗi các địa chỉ chuyển hướng để app tự đọc tọa độ.
function resolveMapLink_(url) {
  const allowed = /^https:\/\/(maps\.app\.goo\.gl|goo\.gl|g\.co|maps\.google\.[a-z.]{2,8}|(www\.)?google\.[a-z.]{2,8})(\/|$)/i;
  let cur = String(url || '').trim();
  if (!allowed.test(cur)) throw new Error('Chỉ hỗ trợ link Google Maps.');
  const hops = [cur];
  let text = '';
  for (let i = 0; i < 6; i++) {
    const r = UrlFetchApp.fetch(cur, { followRedirects: false, muteHttpExceptions: true });
    const code = r.getResponseCode();
    const h = r.getAllHeaders();
    let loc = h.Location || h.location || '';
    if (Array.isArray(loc)) loc = loc[0];
    if (code >= 300 && code < 400 && loc) {
      if (!/^https?:\/\//i.test(loc)) loc = cur.replace(/^(https:\/\/[^\/]+).*$/, '$1') + (loc.charAt(0) === '/' ? '' : '/') + loc;
      hops.push(loc);
      if (!allowed.test(loc)) break; // ví dụ trang consent.google.com: vẫn đọc được tọa độ trong link, không mở tiếp
      cur = loc;
      continue;
    }
    if (code === 200) {
      const body = r.getContentText().slice(0, 300000);
      const m = body.match(/!3d-?\d+\.\d+!4d-?\d+\.\d+/) || body.match(/@-?\d{1,2}\.\d{4,},-?\d{1,3}\.\d{4,}/) ||
        body.match(/center=-?\d{1,2}\.\d{4,}(%2C|,)-?\d{1,3}\.\d{4,}/);
      text = m ? m[0].replace('%2C', ',') : '';
    }
    break;
  }
  return { hops: hops, text: text };
}


// ============================================================
//  THƯ VIỆN: ảnh, video, PDF, liên kết phục vụ đào tạo / tư vấn bán hàng
//  Quản trị viên đăng / sửa / xóa; mọi người dùng được xem, tải về, gửi cho khách.
// ============================================================
const LIB_ROOT_NAME = 'Solar Sông Lam – Thư viện';
const LIB_LIMITS = { img: 5 * 1024 * 1024, pdf: 20 * 1024 * 1024, video: 100 * 1024 * 1024 };

function ensureLibSheet_() {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(SHEET.LIBRARY);
  if (!sh) {
    sh = ss.insertSheet(SHEET.LIBRARY);
    sh.getRange(1, 1, 1, HEADERS.ThuVien.length).setValues([HEADERS.ThuVien]).setFontWeight('bold').setBackground('#fde68a');
    sh.setFrozenRows(1);
  }
  return sh;
}
function libRoot_() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('LIB_ROOT');
  if (id) { try { const f = DriveApp.getFolderById(id); if (!f.isTrashed()) return f; } catch (e) { /* tạo lại */ } }
  const root = DriveApp.createFolder(LIB_ROOT_NAME);
  props.setProperty('LIB_ROOT', root.getId());
  return root;
}
function libFolder_(cat) {
  const root = libRoot_(), name = String(cat || 'Khác').replace(/[\\/:*?"<>|]/g, ' ').slice(0, 100);
  const it = root.getFoldersByName(name);
  return it.hasNext() ? it.next() : root.createFolder(name);
}
function libBump_() { verSet_({ LIB_VER: String(Date.now()) }); }
function libMeta_(r) {
  return { MaTL: r.MaTL, TieuDe: r.TieuDe, MoTa: r.MoTa, DanhMuc: r.DanhMuc, Loai: r.Loai, MimeType: r.MimeType,
    KichThuoc: Number(r.KichThuoc) || 0, Link: r.Link || '', Ghim: isTrue_(r.Ghim), NgayTao: r.NgayTao, NguoiTao: r.NguoiTao, NgayCapNhat: r.NgayCapNhat };
}
function listLibrary_(user) {
  ensureLibSheet_();
  const rows = readTable_(SHEET.LIBRARY);
  const cnt = {};
  if (rows.some(function (r) { return r.Loai === 'album'; })) {
    ensureLibFilesSheet_();
    readCols_(SHEET.LIBFILES, ['MaTL', 'Loai']).forEach(function (f) {
      if (!f.MaTL) return;
      const c = cnt[f.MaTL] = cnt[f.MaTL] || { img: 0, video: 0 };
      if (f.Loai === 'video') c.video++; else if (f.Loai === 'pdf') c.pdf = (c.pdf || 0) + 1; else c.img++;
    });
  }
  const cache = CacheService.getScriptCache();
  const keys = rows.filter(function (r) { return r.ThumbId; }).map(function (r) { return 'TL_' + r.MaTL; });
  let hit = {};
  try { hit = keys.length ? cache.getAll(keys) : {}; } catch (e) { hit = {}; }
  const put = {};
  const libGot = driveThumbs_(rows.filter(function (r) { return r.ThumbId && !hit['TL_' + r.MaTL]; }).map(function (r) { return r.ThumbId; })); // đọc song song
  const items = rows.map(function (r) {
    const m = libMeta_(r);
    if (r.Loai === 'album') { const c = cnt[r.MaTL] || { img: 0, video: 0 }; m.nImg = c.img; m.nVid = c.video; m.nPdf = c.pdf || 0; }
    m.thumb = '';
    if (r.ThumbId) {
      m.thumb = hit['TL_' + r.MaTL] || '';
      if (!m.thumb) {
        m.thumb = libGot[r.ThumbId] || '';
        if (m.thumb && m.thumb.length < 95000) put['TL_' + r.MaTL] = m.thumb;
      }
    }
    return m;
  });
  try { if (Object.keys(put).length) cache.putAll(put, THUMB_TTL); } catch (e) { /* bỏ qua */ }
  return { items: items, lv: verGet_('LIB_VER') };
}
/** Thêm mới (có file hoặc liên kết) hoặc sửa thông tin (tiêu đề, mô tả, danh mục, ghim) */
function saveLibItem_(user, d) {
  ensureLibSheet_();
  const cfg = getConfig_();
  const cats = cfg.DanhMucThuVien || ['Khác'];
  const sh = sheet_(SHEET.LIBRARY), headers = headerRow_(sh);
  const tieuDe = String(d.TieuDe || '').trim().slice(0, 150);
  if (!tieuDe) throw new Error('Vui lòng nhập tiêu đề.');
  const cat = cats.indexOf(d.DanhMuc) >= 0 ? d.DanhMuc : cats[cats.length - 1];
  const now = nowStr_();
  if (d.MaTL) { // sửa thông tin
    const lock = getLock_();
    try {
      const r = readTable_(SHEET.LIBRARY).filter(function (x) { return x.MaTL === d.MaTL; })[0];
      if (!r) throw new Error('Không tìm thấy tài liệu (có thể đã bị xóa).');
      const upd = { TieuDe: tieuDe, MoTa: String(d.MoTa || '').slice(0, 1000), DanhMuc: cat, Ghim: !!d.Ghim, NgayCapNhat: now };
      if (r.Loai === 'link') upd.Link = cleanLink_(d.Link || r.Link);
      updateCells_(SHEET.LIBRARY, r._row, upd, r);
      libBump_();
      return { item: libMeta_(Object.assign({}, r, upd)) };
    } finally { lock.releaseLock(); }
  }
  const loai = ['img', 'video', 'pdf', 'link', 'album'].indexOf(d.Loai) >= 0 ? d.Loai : '';
  if (!loai) throw new Error('Loại tài liệu không hợp lệ.');
  const row = { MaTL: '', TieuDe: tieuDe, MoTa: String(d.MoTa || '').slice(0, 1000), DanhMuc: cat, Loai: loai, MimeType: '', KichThuoc: 0,
    FileId: '', ThumbId: '', Link: '', Ghim: !!d.Ghim, NgayTao: now, NguoiTao: user.email, NgayCapNhat: now };
  let file = null, thumbFile = null;
  if (loai === 'link') {
    row.Link = cleanLink_(d.Link);
  } else if (loai === 'album') {
    // Bộ ảnh / video: tạo mục rỗng, app gửi từng file sau (addLibFile)
  } else {
    const src = mediaSrc_(user, d);
    const size = src.size, head = src.head;
    let mime = 'image/jpeg', ext = '.jpg';
    try {
    if (size > LIB_LIMITS[loai]) throw new Error((loai === 'img' ? 'Ảnh' : loai === 'pdf' ? 'File PDF' : 'Video') + ' quá lớn (tối đa ' + Math.round(LIB_LIMITS[loai] / 1048576) + ' MB).');
    if (loai === 'pdf') {
      if (!(head[0] === 37 && head[1] === 80 && head[2] === 68 && head[3] === 70)) throw new Error('File không phải PDF.');
      mime = 'application/pdf'; ext = '.pdf';
    }
    if (loai === 'video') {
      const isWebm = head[0] === 26 && head[1] === 69 && head[2] === -33 && head[3] === -93;
      const isMp4 = head[4] === 102 && head[5] === 116 && head[6] === 121 && head[7] === 112;
      if (!isWebm && !isMp4) throw new Error('File không phải video (chỉ nhận MP4, MOV, WebM).');
      if (isWebm) { mime = 'video/webm'; ext = '.webm'; } else if (/quicktime/i.test(d.MimeType || '')) { mime = 'video/quicktime'; ext = '.mov'; } else { mime = 'video/mp4'; ext = '.mp4'; }
    }
    } catch (e) { src.drop(); throw e; }
    const folder = libFolder_(cat);
    const name = (tieuDe + ' ' + Utilities.formatDate(new Date(), tz_(), 'yyyyMMdd_HHmmss')).replace(/[\\/:*?"<>|]/g, ' ') + ext;
    file = src.store(folder, name, mime);
    if (d.thumb) {
      try { const tb = Utilities.base64Decode(String(d.thumb)); if (tb.length <= THUMB_MAX_BYTES) thumbFile = folder.createFile(Utilities.newBlob(tb, 'image/jpeg', 'nho_' + name + '.jpg')); } catch (e) { thumbFile = null; }
    }
    row.MimeType = mime; row.KichThuoc = size; row.FileId = file.getId(); row.ThumbId = thumbFile ? thumbFile.getId() : '';
  }
  const lock = getLock_();
  try {
    row.MaTL = nextId_('TL', 5);
    sh.appendRow(headers.map(function (h) { return toCell_(h, row[h]); }));
    libBump_();
  } finally { lock.releaseLock(); }
  const m = libMeta_(row);
  if (loai === 'album') { m.nImg = 0; m.nVid = 0; m.nPdf = 0; }
  m.thumb = thumbFile && d.thumb ? 'data:image/jpeg;base64,' + d.thumb : '';
  if (m.thumb && m.thumb.length < 95000) { try { CacheService.getScriptCache().put('TL_' + row.MaTL, m.thumb, THUMB_TTL); } catch (e) { /* bỏ qua */ } }
  return { item: m };
}
function cleanLink_(u) {
  u = String(u || '').trim();
  if (!/^https?:\/\/[^\s]+$/i.test(u)) throw new Error('Liên kết không hợp lệ (phải bắt đầu bằng http:// hoặc https://).');
  return u.slice(0, 1000);
}
function deleteLibItem_(user, maTL) {
  ensureLibSheet_();
  let r;
  const lock = getLock_();
  try {
    r = readTable_(SHEET.LIBRARY).filter(function (x) { return x.MaTL === maTL; })[0];
    if (!r) throw new Error('Không tìm thấy tài liệu (có thể đã bị xóa).');
    sheet_(SHEET.LIBRARY).deleteRow(r._row);
    var kids = [];
    if (r.Loai === 'album') {
      ensureLibFilesSheet_();
      kids = readTable_(SHEET.LIBFILES).filter(function (f) { return f.MaTL === maTL; });
      const sh = sheet_(SHEET.LIBFILES);
      kids.slice().sort(function (a, b) { return b._row - a._row; }).forEach(function (f) { sh.deleteRow(f._row); });
    }
    libBump_();
  } finally { lock.releaseLock(); }
  trashDrive_(r.FileId); trashDrive_(r.ThumbId); // vào Thùng rác Drive, 30 ngày sau tự xóa hẳn
  kids.forEach(function (f) { trashDrive_(f.FileId); if (f.ThumbId !== r.ThumbId) trashDrive_(f.ThumbId); });
  return { ok: true };
}
/** Mọi người dùng được tải tài liệu thư viện; file lớn tải từng phần 6 MB */
function getLibChunk_(user, maTL, start, len) {
  ensureLibSheet_();
  const r = readTable_(SHEET.LIBRARY).filter(function (x) { return x.MaTL === maTL; })[0];
  if (!r || !r.FileId) throw new Error('Không tìm thấy tài liệu (có thể đã bị xóa).');
  return readDriveChunk_(r.FileId, Number(r.KichThuoc) || 0, start, len, r.MimeType);
}

// ---------- BỘ ẢNH / VIDEO TRONG THƯ VIỆN (1 mục chứa nhiều file) ----------
function ensureLibFilesSheet_() {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(SHEET.LIBFILES);
  if (!sh) {
    sh = ss.insertSheet(SHEET.LIBFILES);
    sh.getRange(1, 1, 1, HEADERS.ThuVienTep.length).setValues([HEADERS.ThuVienTep]).setFontWeight('bold').setBackground('#fde68a');
    sh.setFrozenRows(1);
  }
  return sh;
}
function libFileMeta_(f) {
  return { MaTep: f.MaTep, MaTL: f.MaTL, Loai: f.Loai, TieuDe: f.TieuDe || '', MimeType: f.MimeType, KichThuoc: Number(f.KichThuoc) || 0, ThuTu: Number(f.ThuTu) || 0, NgayTao: f.NgayTao };
}
/** Kiểm tra + lưu 1 ảnh / video lên Drive (thư mục danh mục) → { FileId, ThumbId, MimeType, KichThuoc } */
function libStoreMedia_(user, d, cat, title, loai, thumb, mimeHint) {
  const src = mediaSrc_(user, d);
  const size = src.size, head = src.head;
  let mime = 'image/jpeg', ext = '.jpg';
  try {
  if (size > LIB_LIMITS[loai]) throw new Error((loai === 'img' ? 'Ảnh' : loai === 'pdf' ? 'File PDF' : 'Video') + ' quá lớn (tối đa ' + Math.round(LIB_LIMITS[loai] / 1048576) + ' MB).');
  if (loai === 'pdf') {
    if (!(head[0] === 37 && head[1] === 80 && head[2] === 68 && head[3] === 70)) throw new Error('File không phải PDF.');
    mime = 'application/pdf'; ext = '.pdf';
  } else if (loai === 'video') {
    const isWebm = head[0] === 26 && head[1] === 69 && head[2] === -33 && head[3] === -93;
    const isMp4 = head[4] === 102 && head[5] === 116 && head[6] === 121 && head[7] === 112;
    if (!isWebm && !isMp4) throw new Error('File không phải video (chỉ nhận MP4, MOV, WebM).');
    if (isWebm) { mime = 'video/webm'; ext = '.webm'; } else if (/quicktime/i.test(mimeHint || '')) { mime = 'video/quicktime'; ext = '.mov'; } else { mime = 'video/mp4'; ext = '.mp4'; }
  } else if (!(head[0] === -1 && head[1] === -40)) throw new Error('File không phải ảnh JPEG.');
  } catch (e) { src.drop(); throw e; }
  const folder = libFolder_(cat);
  const name = (String(title || 'anh') + ' ' + Utilities.formatDate(new Date(), tz_(), 'yyyyMMdd_HHmmss') + '_' + Math.floor(Math.random() * 1000)).replace(/[\\/:*?"<>|]/g, ' ') + ext;
  const file = src.store(folder, name, mime);
  let thumbId = '';
  if (thumb) {
    try { const tb = Utilities.base64Decode(String(thumb)); if (tb.length <= THUMB_MAX_BYTES) thumbId = folder.createFile(Utilities.newBlob(tb, 'image/jpeg', 'nho_' + name + '.jpg')).getId(); } catch (e) { thumbId = ''; }
  }
  return { FileId: file.getId(), ThumbId: thumbId, MimeType: mime, KichThuoc: size };
}
/** Danh sách ảnh / video của 1 bộ (kèm ảnh nhỏ) */
function getLibAlbum_(user, maTL) {
  ensureLibSheet_(); ensureLibFilesSheet_();
  const files = readTable_(SHEET.LIBFILES).filter(function (f) { return f.MaTL === maTL; })
    .sort(function (a, b) { return (Number(a.ThuTu) || 0) - (Number(b.ThuTu) || 0) || String(a.MaTep).localeCompare(String(b.MaTep)); });
  const cache = CacheService.getScriptCache(), keys = files.filter(function (f) { return f.ThumbId; }).map(function (f) { return 'TF_' + f.MaTep; });
  let hit = {};
  try { hit = keys.length ? cache.getAll(keys) : {}; } catch (e) { hit = {}; }
  const put = {};
  const got = driveThumbs_(files.filter(function (f) { return f.ThumbId && !hit['TF_' + f.MaTep]; }).map(function (f) { return f.ThumbId; })); // đọc song song
  const out = files.map(function (f) {
    const m = libFileMeta_(f);
    m.thumb = f.ThumbId ? (hit['TF_' + f.MaTep] || '') : '';
    if (f.ThumbId && !m.thumb) {
      m.thumb = got[f.ThumbId] || '';
      if (m.thumb && m.thumb.length < 95000) put['TF_' + f.MaTep] = m.thumb;
    }
    return m;
  });
  try { if (Object.keys(put).length) cache.putAll(put, THUMB_TTL); } catch (e) { /* bỏ qua */ }
  return { files: out, lv: verGet_('LIB_VER') };
}
/** Thêm 1 ảnh / video vào mục. Mục 1 ảnh / 1 video cũ được chuyển thành bộ (file cũ thành file đầu tiên). */
function addLibFile_(user, d) {
  ensureLibSheet_(); ensureLibFilesSheet_();
  const loai = d.Loai === 'video' ? 'video' : d.Loai === 'pdf' ? 'pdf' : 'img';
  let r0 = readTable_(SHEET.LIBRARY).filter(function (x) { return x.MaTL === d.MaTL; })[0];
  if (!r0) throw new Error('Không tìm thấy mục thư viện (có thể đã bị xóa).');
  if (['album', 'img', 'video', 'pdf'].indexOf(r0.Loai) < 0) throw new Error('Mục này không chứa được ảnh / video / PDF.');
  const st = libStoreMedia_(user, d, r0.DanhMuc, d.TieuDe || r0.TieuDe, loai, d.thumb, d.MimeType); // lưu Drive trước (lâu), rồi mới khóa ghi sheet
  const lock = getLock_();
  let res;
  try {
    const r = readTable_(SHEET.LIBRARY).filter(function (x) { return x.MaTL === d.MaTL; })[0];
    if (!r) { trashDrive_(st.FileId); trashDrive_(st.ThumbId); throw new Error('Không tìm thấy mục thư viện (có thể đã bị xóa).'); }
    const fsh = sheet_(SHEET.LIBFILES), fh = headerRow_(fsh), now = nowStr_();
    const kids = readTable_(SHEET.LIBFILES).filter(function (f) { return f.MaTL === r.MaTL; });
    let order = kids.reduce(function (a, f) { return Math.max(a, Number(f.ThuTu) || 0); }, 0);
    const upd = { NgayCapNhat: now };
    if (r.Loai !== 'album') { // chuyển mục 1 file thành bộ
      const first = { MaTep: nextId_('TF', 6), MaTL: r.MaTL, Loai: r.Loai, TieuDe: r.TieuDe, MimeType: r.MimeType, KichThuoc: Number(r.KichThuoc) || 0,
        FileId: r.FileId, ThumbId: r.ThumbId, ThuTu: ++order, NgayTao: r.NgayTao, NguoiTao: r.NguoiTao };
      fsh.appendRow(fh.map(function (h) { return toCell_(h, first[h]); }));
      Object.assign(upd, { Loai: 'album', FileId: '', MimeType: '' });
    }
    const row = { MaTep: nextId_('TF', 6), MaTL: r.MaTL, Loai: loai, TieuDe: String(d.TieuDe || '').slice(0, 150), MimeType: st.MimeType, KichThuoc: st.KichThuoc,
      FileId: st.FileId, ThumbId: st.ThumbId, ThuTu: ++order, NgayTao: now, NguoiTao: user.email };
    fsh.appendRow(fh.map(function (h) { return toCell_(h, row[h]); }));
    upd.KichThuoc = (Number(r.KichThuoc) || 0) + st.KichThuoc;
    if (!r.ThumbId && st.ThumbId) upd.ThumbId = st.ThumbId; // chưa có ảnh bìa → lấy file này
    updateCells_(SHEET.LIBRARY, r._row, upd, r);
    libBump_();
    const all = kids.concat(r.Loai !== 'album' ? [{ Loai: r.Loai }] : []).concat([row]);
    const item = libMeta_(Object.assign({}, r, upd));
    item.nVid = all.filter(function (f) { return f.Loai === 'video'; }).length; item.nPdf = all.filter(function (f) { return f.Loai === 'pdf'; }).length;
    item.nImg = all.length - item.nVid - item.nPdf;
    res = { file: libFileMeta_(row), item: item, cover: !!upd.ThumbId, converted: r.Loai !== 'album' };
  } finally { lock.releaseLock(); }
  if (d.thumb) {
    const t = 'data:image/jpeg;base64,' + d.thumb;
    res.file.thumb = t;
    try { if (t.length < 95000) { const c = CacheService.getScriptCache(); c.put('TF_' + res.file.MaTep, t, THUMB_TTL); if (res.cover) c.put('TL_' + d.MaTL, t, THUMB_TTL); } } catch (e) { /* bỏ qua */ }
  }
  return res;
}
/** Xóa 1 file trong bộ (file vào Thùng rác Drive). Xóa đúng ảnh bìa → lấy ảnh kế tiếp làm bìa. */
function deleteLibFile_(user, maTep) {
  ensureLibSheet_(); ensureLibFilesSheet_();
  let f, coverId = null;
  const lock = getLock_();
  try {
    const files = readTable_(SHEET.LIBFILES);
    f = files.filter(function (x) { return x.MaTep === maTep; })[0];
    if (!f) throw new Error('Không tìm thấy file (có thể đã bị xóa).');
    const r = readTable_(SHEET.LIBRARY).filter(function (x) { return x.MaTL === f.MaTL; })[0];
    sheet_(SHEET.LIBFILES).deleteRow(f._row);
    if (r) {
      const upd = { NgayCapNhat: nowStr_(), KichThuoc: Math.max(0, (Number(r.KichThuoc) || 0) - (Number(f.KichThuoc) || 0)) };
      if (f.ThumbId && r.ThumbId === f.ThumbId) {
        const next = files.filter(function (x) { return x.MaTL === f.MaTL && x.MaTep !== maTep && x.ThumbId; })
          .sort(function (a, b) { return (a.Loai === 'video' ? 1 : 0) - (b.Loai === 'video' ? 1 : 0) || (Number(a.ThuTu) || 0) - (Number(b.ThuTu) || 0); })[0];
        upd.ThumbId = next ? next.ThumbId : ''; coverId = upd.ThumbId;
        try { CacheService.getScriptCache().remove('TL_' + f.MaTL); } catch (e) { /* bỏ qua */ }
      }
      updateCells_(SHEET.LIBRARY, r._row, upd, r);
    }
    libBump_();
  } finally { lock.releaseLock(); }
  trashDrive_(f.FileId); trashDrive_(f.ThumbId);
  try { CacheService.getScriptCache().remove('TF_' + maTep); } catch (e) { /* bỏ qua */ }
  return { ok: true, MaTL: f.MaTL, coverChanged: coverId !== null };
}
/** Chọn ảnh bìa của bộ */
function setLibCover_(user, maTep) {
  ensureLibSheet_(); ensureLibFilesSheet_();
  const lock = getLock_();
  try {
    const f = readTable_(SHEET.LIBFILES).filter(function (x) { return x.MaTep === maTep; })[0];
    if (!f || !f.ThumbId) throw new Error('File này chưa có ảnh nhỏ để làm ảnh bìa.');
    const r = readTable_(SHEET.LIBRARY).filter(function (x) { return x.MaTL === f.MaTL; })[0];
    if (!r) throw new Error('Không tìm thấy mục thư viện.');
    updateCells_(SHEET.LIBRARY, r._row, { ThumbId: f.ThumbId, NgayCapNhat: nowStr_() }, r);
    try { CacheService.getScriptCache().remove('TL_' + f.MaTL); } catch (e) { /* bỏ qua */ }
    libBump_();
    return { ok: true, MaTL: f.MaTL };
  } finally { lock.releaseLock(); }
}
function getLibFileChunk_(user, maTep, start, len) {
  ensureLibFilesSheet_();
  const f = readTable_(SHEET.LIBFILES).filter(function (x) { return x.MaTep === maTep; })[0];
  if (!f || !f.FileId) throw new Error('Không tìm thấy file (có thể đã bị xóa).');
  return readDriveChunk_(f.FileId, Number(f.KichThuoc) || 0, start, len, f.MimeType);
}

// ============================================================
//  SỐ LIỆU CHĂM SÓC CHO BÁO CÁO
//  App chỉ giữ 50 ghi chép/khách; báo cáo cần đếm đủ lượt chăm sóc → gửi riêng bản rút gọn
//  [mã khách, ngày, người ghi] của mọi ghi chép (kể cả khách đã lưu trữ). Chỉ tải khi mở Báo cáo.
// ============================================================
function careIndex_(user) {
  const admin = user.role === 'admin', rows = [];
  const own = {};
  if (!admin) {
    readCols_(SHEET.CUSTOMERS, ['MaKH', 'NhanVienPhuTrach', 'DaXoa']).forEach(function (c) {
      if (!isTrue_(c.DaXoa) && normEmail_(c.NhanVienPhuTrach) === user.email) own[c.MaKH] = 1;
    });
    archStatRows_().forEach(function (a) { if (normEmail_(a.NhanVienPhuTrach) === user.email) own[a.MaKH] = 1; });
  }
  const take = function (list) {
    list.forEach(function (l) {
      if (!l.MaKH || l.HinhThuc === 'Hệ thống' || (!admin && !own[l.MaKH])) return;
      rows.push([l.MaKH, String(l.Ngay).slice(0, 10), normEmail_(l.NguoiGhi)]);
    });
  };
  take(readCols_(SHEET.LOGS, ['MaKH', 'Ngay', 'HinhThuc', 'NguoiGhi']));
  const book = archiveBook_(false);
  if (book) {
    const sh = book.getSheetByName(SHEET.LOGS);
    if (sh && sh.getLastRow() > 1) take(tableOf_(sh));
  }
  return { rows: rows, fv: fullVer_() };
}

// ============================================================
//  LƯU TRỮ DỮ LIỆU CŨ
//  Khách cũ (theo giai đoạn + lâu không cập nhật) được chuyển sang 1 file Google Sheet riêng
//  "Solar Sông Lam – Lưu trữ" cùng toàn bộ ghi chép & danh sách tệp (ảnh/PDF/video vẫn nằm nguyên trên Drive).
//  Sheet ThongKeLuuTru giữ vài cột để Báo cáo vẫn đếm đúng như trước. Khôi phục được bất cứ lúc nào.
// ============================================================
const ARCH_STAT_COLS = ['MaKH', 'LoaiKH', 'TenHienThi', 'GiaiDoan', 'NguonKhach', 'NhanVienPhuTrach', 'TinhThanh', 'NgayTao', 'NgayChot', 'LyDoTuChoi', 'CongSuatDuKien_kWp', 'NgayLuuTru'];
// Đọc tiêu đề trực tiếp (file lưu trữ có sheet trùng tên với file chính → không dùng bộ nhớ tiêu đề chung)
function hdrOf_(sh) {
  const n = sh.getLastColumn();
  return n ? sh.getRange(1, 1, 1, n).getValues()[0].map(function (h) { return String(h).trim(); }) : [];
}
const ARCH_SEND = ['MaKH', 'LoaiKH', 'TenHienThi', 'GiaiDoan', 'NguonKhach', 'NhanVienPhuTrach', 'TinhThanh', 'NgayTao', 'NgayChot', 'LyDoTuChoi', 'CongSuatDuKien_kWp'];

function tableOf_(sh) {
  const values = sh.getDataRange().getValues();
  if (values.length < 2) return [];
  const headers = values[0].map(function (h) { return String(h).trim(); });
  const out = [];
  for (let i = 1; i < values.length; i++) {
    const r = values[i];
    if (r.every(function (v) { return v === '' || v === null; })) continue;
    const o = { _row: i + 1, _raw: r };
    headers.forEach(function (h, j) { if (h) o[h] = normalize_(h, r[j]); });
    out.push(o);
  }
  out._headers = headers;
  return out;
}
/** File lưu trữ (tạo khi cần). create=false: chưa có thì trả null. */
function archiveBook_(create) {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('ARCHIVE_ID');
  if (id) { try { return SpreadsheetApp.openById(id); } catch (e) { if (!create) return null; } }
  if (!create) return null;
  const book = SpreadsheetApp.create('Solar Sông Lam – Lưu trữ');
  props.setProperty('ARCHIVE_ID', book.getId());
  return book;
}
/** Sheet trong file lưu trữ, tiêu đề = tiêu đề sheet gốc (+ cột thêm). */
function archSheet_(book, name, headers) {
  let sh = book.getSheetByName(name);
  if (!sh) {
    const first = book.getSheets()[0];
    if (first && first.getLastRow() === 0 && book.getSheets().length === 1 && /^(Sheet|Trang tính)/i.test(first.getName())) { sh = first; sh.setName(name); }
    else sh = book.insertSheet(name);
  }
  const cur = sh.getLastRow() ? hdrOf_(sh) : [];
  const miss = headers.filter(function (h) { return h && cur.indexOf(h) < 0; });
  if (miss.length) {
    sh.getRange(1, cur.length + 1, 1, miss.length).setValues([miss]).setFontWeight('bold');
    if (sh.setFrozenRows) sh.setFrozenRows(1);
      }
  return sh;
}
/** Ghi nhiều dòng (đối tượng theo tên cột) vào cuối sheet trong 1 lần. */
function appendObjs_(sh, objs) {
  if (!objs.length) return;
    const headers = hdrOf_(sh);
  const vals = objs.map(function (o) { return headers.map(function (h) { return toCell_(h, o[h] == null ? '' : o[h]); }); });
  sh.getRange(sh.getLastRow() + 1, 1, vals.length, headers.length).setValues(vals);
}
/** Ghi lại toàn bộ phần dữ liệu của sheet chỉ với các dòng giữ lại (giữ nguyên kiểu ô gốc). */
function rewriteRows_(sh, keep) {
    const headers = hdrOf_(sh), last = sh.getLastRow();
  if (last > 1) sh.getRange(2, 1, last - 1, headers.length).clearContent();
  if (!keep.length) return;
  const vals = keep.map(function (o) { return headers.map(function (h, j) { return toCell_(h, o._raw[j] == null ? '' : o._raw[j]); }); });
  sh.getRange(2, 1, vals.length, headers.length).setValues(vals);
}
function rawObj_(o, headers) { const x = {}; headers.forEach(function (h, j) { if (h) x[h] = o._raw[j]; }); return x; }

function archStatsSheet_() {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(SHEET.ARCH_STATS);
  if (!sh) {
    sh = ss.insertSheet(SHEET.ARCH_STATS);
    sh.getRange(1, 1, 1, ARCH_STAT_COLS.length).setValues([ARCH_STAT_COLS]).setFontWeight('bold').setBackground('#e5e7eb');
    sh.setFrozenRows(1);
  }
  return sh;
}
function archStatRows_() {
  const sh = SpreadsheetApp.getActive().getSheetByName(SHEET.ARCH_STATS);
  return sh && sh.getLastRow() > 1 ? readTable_(SHEET.ARCH_STATS) : [];
}
/** Gửi kèm khi tải dữ liệu: bản rút gọn khách đã lưu trữ (để Báo cáo không đổi số). */
function archStats_(user) {
  const rows = archStatRows_().filter(function (a) { return user.role === 'admin' || normEmail_(a.NhanVienPhuTrach) === user.email; });
  return rows.length ? { k: ARCH_SEND, rows: rows.map(function (a) { return ARCH_SEND.map(function (f) { return a[f] == null ? '' : a[f]; }); }) } : null;
}

function archRule_() {
  const cfg = getConfig_();
  const months = Math.max(1, Math.round(Number(cfg.LuuTruSauThang) || 12));
  const stages = (cfg.LuuTruGiaiDoan || []).filter(function (x) { return cfg.GiaiDoan.indexOf(x) >= 0; });
  const d = new Date(); d.setMonth(d.getMonth() - months);
  return { months: months, stages: stages, cutoff: Utilities.formatDate(d, tz_(), 'yyyy-MM-dd'), today: Utilities.formatDate(new Date(), tz_(), 'yyyy-MM-dd') };
}
/** Khách đủ điều kiện lưu trữ: đúng giai đoạn, lần cập nhật cuối trước mốc, không còn lịch hẹn sắp tới, đã được tiếp nhận. */
function archCandidates_(list, rule) {
  return list.filter(function (c) {
    if (isTrue_(c.DaXoa) || !c.MaKH || rule.stages.indexOf(c.GiaiDoan) < 0) return false;
    const upd = String(c.NgayCapNhat || c.NgayTao || '').slice(0, 10);
    if (!upd || upd >= rule.cutoff) return false;
    if (c.NgayLienHeTiep && String(c.NgayLienHeTiep).slice(0, 10) >= rule.today) return false;
    if (isNotAccepted_(c)) return false;
    return true;
  });
}
function archiveInfo_() {
  const rule = archRule_();
  const cands = archCandidates_(readCols_(SHEET.CUSTOMERS, ['MaKH', 'HoTen', 'TenDoanhNghiep', 'GiaiDoan', 'NgayCapNhat', 'NgayTao', 'NgayLienHeTiep', 'DaXoa', 'DaTiepNhan']), rule);
  const book = archiveBook_(false);
  return {
    months: rule.months, stages: rule.stages, cutoff: rule.cutoff,
    count: cands.length, sample: cands.slice(0, 8).map(function (c) { return c.TenDoanhNghiep || c.HoTen; }),
    archived: archStatRows_().length, url: book ? book.getUrl() : '',
    auto: PropertiesService.getScriptProperties().getProperty('ARCH_AUTO') === '1',
    last: PropertiesService.getScriptProperties().getProperty('ARCH_LAST') || ''
  };
}
/** Chuyển khách cũ sang file lưu trữ. who = email người bấm, hoặc 'Tự động'. */
function runArchive_(who) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const rule = archRule_();
    if (!rule.stages.length) return { ok: true, moved: 0, changed: false };
    const csh = ensureCols_(SHEET.CUSTOMERS);
    const custs = tableOf_(csh);
    const pick = archCandidates_(custs, rule);
    if (!pick.length) return { ok: true, moved: 0, changed: false };
    const ids = {}; pick.forEach(function (c) { ids[c.MaKH] = 1; });
    const lsh = sheet_(SHEET.LOGS), logs = tableOf_(lsh);
    const fsh = SpreadsheetApp.getActive().getSheetByName(SHEET.FILES);
    const files = fsh && fsh.getLastRow() > 1 ? tableOf_(fsh) : [];
    const now = nowStr_(), won = getConfig_().GiaiDoanThanhCong || [];
    // Ngày chốt cho báo cáo (khách chốt trước khi có cột NgayChot)
    const chot = {};
    logs.forEach(function (l) {
      if (!ids[l.MaKH] || won.indexOf(l.GiaiDoanSau) < 0) return;
      const d = String(l.Ngay).slice(0, 10); if (!chot[l.MaKH] || d < chot[l.MaKH]) chot[l.MaKH] = d;
    });
    // 1) Ghi sang file lưu trữ trước (lỗi giữa chừng thì dữ liệu gốc vẫn còn nguyên)
    const book = archiveBook_(true);
    const aC = archSheet_(book, SHEET.CUSTOMERS, custs._headers.concat(['NgayLuuTru', 'NguoiLuuTru']));
    const aL = archSheet_(book, SHEET.LOGS, logs._headers || HEADERS[SHEET.LOGS]);
    appendObjs_(aC, pick.map(function (c) { return Object.assign(rawObj_(c, custs._headers), { NgayLuuTru: now, NguoiLuuTru: who }); }));
    appendObjs_(aL, logs.filter(function (l) { return ids[l.MaKH]; }).map(function (l) { return rawObj_(l, logs._headers); }));
    if (files.length) {
      const aF = archSheet_(book, SHEET.FILES, files._headers);
      appendObjs_(aF, files.filter(function (f) { return ids[f.MaKH]; }).map(function (f) { return rawObj_(f, files._headers); }));
    }
    appendObjs_(archStatsSheet_(), pick.map(function (c) {
      return { MaKH: c.MaKH, LoaiKH: c.LoaiKH, TenHienThi: c.TenDoanhNghiep || c.HoTen, GiaiDoan: c.GiaiDoan, NguonKhach: c.NguonKhach,
        NhanVienPhuTrach: c.NhanVienPhuTrach, TinhThanh: c.TinhThanh, NgayTao: String(c.NgayTao).slice(0, 10),
        NgayChot: won.indexOf(c.GiaiDoan) >= 0 ? (c.NgayChot || chot[c.MaKH] || String(c.NgayCapNhat).slice(0, 10)) : '',
        LyDoTuChoi: c.LyDoTuChoi, CongSuatDuKien_kWp: c.CongSuatDuKien_kWp, NgayLuuTru: now };
    }));
    // 2) Bỏ khỏi dữ liệu đang dùng
    rewriteRows_(csh, custs.filter(function (c) { return !ids[c.MaKH]; }));
    rewriteRows_(lsh, logs.filter(function (l) { return !ids[l.MaKH]; }));
    if (files.length) rewriteRows_(fsh, files.filter(function (f) { return !ids[f.MaKH]; }));
    PropertiesService.getScriptProperties().setProperty('ARCH_LAST', now + ' · ' + pick.length + ' khách · ' + who);
    if (who === 'Tự động') bumpVer_(true);
    return { ok: true, moved: pick.length, url: book.getUrl() };
  } finally {
    lock.releaseLock();
  }
}
function searchArchive_(q) {
  const book = archiveBook_(false);
  if (!book) return { items: [] };
  const sh = book.getSheetByName(SHEET.CUSTOMERS);
  if (!sh || sh.getLastRow() < 2) return { items: [] };
  const key = fold_(String(q || '').trim()), dq = String(q || '').replace(/\D/g, '');
  const items = tableOf_(sh).filter(function (c) {
    if (!key) return true;
    const hay = fold_([c.MaKH, c.HoTen, c.TenDoanhNghiep, c.DiaChi, c.TinhThanh].join(' '));
    return hay.indexOf(key) >= 0 || (dq.length >= 3 && String(c.SoDienThoai).replace(/\D/g, '').indexOf(dq) >= 0);
  }).reverse().slice(0, 60).map(function (c) {
    return { MaKH: c.MaKH, ten: c.TenDoanhNghiep || c.HoTen, SoDienThoai: c.SoDienThoai, DiaChi: [c.DiaChi, c.TinhThanh].filter(String).join(', '),
      GiaiDoan: c.GiaiDoan, NhanVienPhuTrach: c.NhanVienPhuTrach, NgayCapNhat: c.NgayCapNhat, NgayLuuTru: c.NgayLuuTru };
  });
  return { items: items };
}
function getArchived_(ma) {
  const book = archiveBook_(false);
  const sh = book && book.getSheetByName(SHEET.CUSTOMERS);
  const c = sh ? tableOf_(sh).filter(function (x) { return x.MaKH === ma; })[0] : null;
  if (!c) throw new Error('Không tìm thấy khách ' + ma + ' trong lưu trữ.');
  const lsh = book.getSheetByName(SHEET.LOGS);
  const logs = lsh ? tableOf_(lsh).filter(function (l) { return l.MaKH === ma; }).map(pub_).sort(cmpLog_) : [];
  const cust = pub_(c); delete cust._raw; logs.forEach(function (l) { delete l._raw; });
  return { customer: cust, logs: logs };
}
/** Đưa khách từ lưu trữ về dữ liệu đang dùng (kèm ghi chép, danh sách tệp). */
function restoreArchived_(user, ma) {
  const lock = getLock_();
  try {
    const book = archiveBook_(false);
    const aC = book && book.getSheetByName(SHEET.CUSTOMERS);
    if (!aC) throw new Error('Chưa có dữ liệu lưu trữ.');
    const ac = tableOf_(aC), c = ac.filter(function (x) { return x.MaKH === ma; })[0];
    if (!c) throw new Error('Không tìm thấy khách ' + ma + ' trong lưu trữ.');
    const csh = ensureCols_(SHEET.CUSTOMERS);
    const obj = rawObj_(c, ac._headers);
    obj.NgayCapNhat = nowStr_(); obj.CapNhatMs = Date.now(); // vừa khôi phục: không bị lưu trữ lại ngay
    appendObjs_(csh, [obj]);
    const move = function (name, mainSheet) {
      const sh = book.getSheetByName(name); if (!sh || sh.getLastRow() < 2) return;
      const rows = tableOf_(sh), mine = rows.filter(function (r) { return r.MaKH === ma; });
      if (!mine.length) return;
      appendObjs_(mainSheet, mine.map(function (r) { return rawObj_(r, rows._headers); }));
      rewriteRows_(sh, rows.filter(function (r) { return r.MaKH !== ma; }));
    };
    move(SHEET.LOGS, sheet_(SHEET.LOGS));
    const fsh = SpreadsheetApp.getActive().getSheetByName(SHEET.FILES);
    if (fsh) move(SHEET.FILES, fsh);
    rewriteRows_(aC, ac.filter(function (x) { return x.MaKH !== ma; }));
    const st = SpreadsheetApp.getActive().getSheetByName(SHEET.ARCH_STATS);
    if (st && st.getLastRow() > 1) { const r = tableOf_(st); rewriteRows_(st, r.filter(function (x) { return x.MaKH !== ma; })); }
    appendLog_({ MaKH: ma, HinhThuc: 'Hệ thống', NoiDung: 'Khôi phục từ lưu trữ', NguoiGhi: user.email });
    return { ok: true, customer: pub_(findCustomerFast_(ma)) };
  } finally {
    lock.releaseLock();
  }
}
/** Bật / tắt tự lưu trữ hàng tháng (2 giờ sáng ngày 1). */
function setArchiveAuto_(on) {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'autoArchive') ScriptApp.deleteTrigger(t); });
  if (on) ScriptApp.newTrigger('autoArchive').timeBased().onMonthDay(1).atHour(2).create();
  PropertiesService.getScriptProperties().setProperty('ARCH_AUTO', on ? '1' : '0');
  return archiveInfo_();
}
/** Chạy theo lịch hàng tháng (không gọi từ app). */
function autoArchive() { runArchive_('Tự động'); }

// ============================================================
//  DUNG LƯỢNG GOOGLE DRIVE (Gmail miễn phí: 15 GB dùng chung Gmail + Drive + Ảnh)
//  Đầy Drive thì app không lưu được ảnh / video / PDF nữa → báo Quản trị từ sớm.
// ============================================================
function driveUsage_(detail) {
  let base = cacheGet_('drive_use');
  if (!base || detail) {
    let used = 0, limit = 0;
    try { used = DriveApp.getStorageUsed(); limit = DriveApp.getStorageLimit(); } catch (e) { /* chưa cấp quyền Drive */ }
    base = { used: used, limit: limit, at: nowStr_() };
    cachePut_('drive_use', base, 21600);
  }
  if (!detail) return base;
  // Phần của app: ảnh / video / PDF của khách (đang dùng + đã lưu trữ) và Thư viện; khách chiếm nhiều nhất
  const per = {}, add = function (ma, size, loai) {
    if (!ma) return;
    const x = per[ma] = per[ma] || { MaKH: ma, size: 0, img: 0, video: 0, pdf: 0 };
    x.size += Number(size) || 0; if (x[loai] != null) x[loai]++;
  };
  let cust = 0, lib = 0;
  const fsh = SpreadsheetApp.getActive().getSheetByName(SHEET.FILES);
  if (fsh && fsh.getLastRow() > 1) readTable_(SHEET.FILES).forEach(function (f) { cust += Number(f.KichThuoc) || 0; add(f.MaKH, f.KichThuoc, f.Loai); });
  const book = archiveBook_(false), arch = {};
  if (book) {
    const af = book.getSheetByName(SHEET.FILES);
    if (af && af.getLastRow() > 1) tableOf_(af).forEach(function (f) { cust += Number(f.KichThuoc) || 0; add(f.MaKH, f.KichThuoc, f.Loai); arch[f.MaKH] = 1; });
  }
  const lsh = SpreadsheetApp.getActive().getSheetByName(SHEET.LIBRARY);
  if (lsh && lsh.getLastRow() > 1) readTable_(SHEET.LIBRARY).forEach(function (t) { lib += Number(t.KichThuoc) || 0; });
  const names = {};
  readCols_(SHEET.CUSTOMERS, ['MaKH', 'HoTen', 'TenDoanhNghiep', 'LoaiKH']).forEach(function (c) { names[c.MaKH] = c.LoaiKH === TYPE_BIZ && c.TenDoanhNghiep ? c.TenDoanhNghiep : c.HoTen; });
  archStatRows_().forEach(function (a) { if (!names[a.MaKH]) names[a.MaKH] = a.TenHienThi; });
  const top = Object.keys(per).map(function (k) { const x = per[k]; x.ten = names[k] || ''; x.arch = !!arch[k]; return x; })
    .sort(function (a, b) { return b.size - a.size; }).slice(0, 10);
  return Object.assign({}, base, { app: cust + lib, cust: cust, lib: lib, top: top });
}

/** Kỹ thuật đính kèm xong 1 lượt file → ghi 1 dòng vào lịch sử để nhân viên phụ trách biết (không tính là lượt chăm sóc) */
function noteFiles_(user, d) {
  const rec = findCustomerFast_(d.MaKH);
  checkOwn_(user, rec);
  const parts = [];
  [['img', 'ảnh'], ['video', 'video'], ['pdf', 'file PDF']].forEach(function (k) { const n = Math.max(0, Math.min(50, Number(d[k[0]]) || 0)); if (n) parts.push(n + ' ' + k[1]); });
  if (!parts.length) return { ok: true, changed: false };
  const u = usersCached_().filter(function (x) { return normEmail_(x.Email) === user.email; })[0];
  const log = appendLog_({ MaKH: rec.MaKH, HinhThuc: 'Hệ thống', NoiDung: '📎 ' + (u && u.HoTen || user.email) + ' (Kỹ thuật) đã thêm ' + parts.join(', '), NguoiGhi: user.email });
  return { ok: true, log: pub_(log) };
}

// ============================================================
//  TỰ XÓA FILE CỦA KHÁCH ĐÃ XONG / TỪ CHỐI
//  Khách ở giai đoạn trong CauHinh "XoaFileKhiGiaiDoan" (mặc định Từ chối; Đã bàn giao) quá "XoaFileSauNgay" ngày (30)
//  → mỗi đêm máy chủ chuyển toàn bộ ảnh / video / PDF của khách vào Thùng rác Drive (tự xóa hẳn sau 30 ngày).
//  Ngày vào giai đoạn = ghi chép gần nhất có GiaiDoanSau = giai đoạn hiện tại (mỗi lần đổi giai đoạn đều có ghi chép).
//  Khách quay lại giai đoạn khác trước hạn thì không bị xóa. Quản trị xem trước + xóa ngay được.
// ============================================================
function purgeRule_() {
  const cfg = getConfig_();
  const raw = String(cfg.XoaFileSauNgay == null ? '' : cfg.XoaFileSauNgay).trim();
  const days = raw === '' ? NaN : Math.max(0, Math.round(Number(raw)));
  const stages = (cfg.XoaFileKhiGiaiDoan || []).filter(function (x) { return cfg.GiaiDoan.indexOf(x) >= 0; });
  const d = new Date(); d.setDate(d.getDate() - (isNaN(days) ? 30 : days));
  return { days: isNaN(days) ? 30 : days, stages: stages, cutoff: Utilities.formatDate(d, tz_(), 'yyyy-MM-dd') };
}
/** Danh sách khách có file thuộc diện tự xóa: {MaKH, ten, GiaiDoan, since, due, img, video, pdf, size, arch} */
function purgeScan_(rule) {
  const out = [];
  if (!rule.stages.length) return out;
  const fsh = SpreadsheetApp.getActive().getSheetByName(SHEET.FILES);
  const files = fsh && fsh.getLastRow() > 1 ? tableOf_(fsh) : [];
  const byMa = {}; files.forEach(function (f) { (byMa[f.MaKH] = byMa[f.MaKH] || []).push(f); });
  const want = readCols_(SHEET.CUSTOMERS, ['MaKH', 'HoTen', 'TenDoanhNghiep', 'LoaiKH', 'GiaiDoan', 'NgayCapNhat', 'DaXoa'])
    .filter(function (c) { return !isTrue_(c.DaXoa) && rule.stages.indexOf(c.GiaiDoan) >= 0 && byMa[c.MaKH]; });
  if (want.length) {
    const since = {};
    readCols_(SHEET.LOGS, ['MaKH', 'Ngay', 'GiaiDoanSau']).forEach(function (l) {
      if (!l.GiaiDoanSau) return;
      const k = l.MaKH + '|' + l.GiaiDoanSau, d = String(l.Ngay).slice(0, 10);
      if (!since[k] || d > since[k]) since[k] = d;
    });
    want.forEach(function (c) {
      const fs = byMa[c.MaKH], s0 = since[c.MaKH + '|' + c.GiaiDoan] || String(c.NgayCapNhat).slice(0, 10);
      out.push(purgeItem_(c, fs, s0, s0 <= rule.cutoff, false));
    });
  }
  // Khách đã lưu trữ (đều đã lâu không cập nhật) → đủ hạn
  const book = archiveBook_(false);
  const af = book && book.getSheetByName(SHEET.FILES), ac = book && book.getSheetByName(SHEET.CUSTOMERS);
  if (af && ac && af.getLastRow() > 1 && ac.getLastRow() > 1) {
    const abyMa = {}; tableOf_(af).forEach(function (f) { (abyMa[f.MaKH] = abyMa[f.MaKH] || []).push(f); });
    tableOf_(ac).forEach(function (c) {
      if (abyMa[c.MaKH] && rule.stages.indexOf(c.GiaiDoan) >= 0) out.push(purgeItem_(c, abyMa[c.MaKH], String(c.NgayCapNhat).slice(0, 10), true, true));
    });
  }
  return out;
}
function purgeItem_(c, fs, since, due, arch) {
  const n = function (k) { return fs.filter(function (f) { return f.Loai === k; }).length; };
  return { MaKH: c.MaKH, ten: c.LoaiKH === TYPE_BIZ && c.TenDoanhNghiep ? c.TenDoanhNghiep : (c.HoTen || c.TenDoanhNghiep), GiaiDoan: c.GiaiDoan, since: since, due: due, arch: arch,
    img: n('img'), video: n('video'), pdf: n('pdf'), size: fs.reduce(function (a, f) { return a + (Number(f.KichThuoc) || 0); }, 0) };
}
function purgeSum_(list) {
  return list.reduce(function (a, x) { a.khach++; a.img += x.img; a.video += x.video; a.pdf += x.pdf; a.size += x.size; return a; }, { khach: 0, img: 0, video: 0, pdf: 0, size: 0 });
}
function purgeInfo_() {
  const rule = purgeRule_(), list = purgeScan_(rule);
  const props = PropertiesService.getScriptProperties();
  return { stages: rule.stages, days: rule.days, due: purgeSum_(list.filter(function (x) { return x.due; })), wait: purgeSum_(list.filter(function (x) { return !x.due; })),
    sample: list.slice(0, 8).map(function (x) { return { ten: x.ten, MaKH: x.MaKH, GiaiDoan: x.GiaiDoan, since: x.since, due: x.due }; }),
    last: props.getProperty('PURGE_LAST') || '' };
}
/** Xóa file: all = true → mọi khách thuộc diện (Quản trị bấm); false → chỉ khách đã quá hạn (chạy mỗi đêm). */
function purgeRun_(who, all) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  const t0 = Date.now();
  try {
    const rule = purgeRule_();
    const pick = purgeScan_(rule).filter(function (x) { return all || x.due; });
    if (!pick.length) return { ok: true, khach: 0, files: 0, changed: false };
    const ids = {}, aids = {}; pick.forEach(function (x) { (x.arch ? aids : ids)[x.MaKH] = x; });
    const done = {}, adone = {}; let nFiles = 0, left = 0;
    const trash = function (f) { trashDrive_(f.FileId); trashDrive_(f.ThumbId); nFiles++; };
    // Dừng trước giới hạn 6 phút của Apps Script; phần còn lại làm ở lần chạy sau
    const timeOk = function () { return Date.now() - t0 < 270000; };
    const fsh = SpreadsheetApp.getActive().getSheetByName(SHEET.FILES);
    if (fsh && Object.keys(ids).length) {
      const rows = tableOf_(fsh);
      rows.forEach(function (f) { if (ids[f.MaKH]) { if (timeOk()) { trash(f); f._gone = 1; done[f.MaKH] = 1; } else left++; } });
      rewriteRows_(fsh, rows.filter(function (f) { return !f._gone; }));
      const lab = function (x) { return [x.img ? x.img + ' ảnh' : '', x.video ? x.video + ' video' : '', x.pdf ? x.pdf + ' file PDF' : ''].filter(String).join(', '); };
      Object.keys(done).forEach(function (ma) {
        const x = ids[ma], rest = rows.filter(function (f) { return f.MaKH === ma && !f._gone; });
        try { touchFileCounts_(ma, rest); } catch (e) { /* khách đã bị xóa */ }
        appendLog_({ MaKH: ma, HinhThuc: 'Hệ thống', NguoiGhi: who,
          NoiDung: '🗑️ Đã xóa ' + lab(x) + ' (khách ở giai đoạn ' + x.GiaiDoan + ' từ ' + x.since + (all && !x.due ? ', Quản trị xóa sớm' : '') + ')' });
      });
    }
    const book = Object.keys(aids).length ? archiveBook_(false) : null;
    const af = book && book.getSheetByName(SHEET.FILES);
    if (af) {
      const arows = tableOf_(af);
      arows.forEach(function (f) { if (aids[f.MaKH]) { if (timeOk()) { trash(f); f._gone = 1; adone[f.MaKH] = 1; } else left++; } });
      rewriteRows_(af, arows.filter(function (f) { return !f._gone; }));
    }
    const nK = Object.keys(done).length + Object.keys(adone).length;
    PropertiesService.getScriptProperties().setProperty('PURGE_LAST', nowStr_() + ' · ' + nK + ' khách · ' + nFiles + ' file · ' + who);
    if (who === 'Tự động' && nK) bumpVer_(false);
    return { ok: true, khach: nK, files: nFiles, left: left, changed: nK > 0 };
  } finally {
    lock.releaseLock();
  }
}
/** Lịch chạy mỗi đêm (1 giờ sáng) — tự cài khi Quản trị mở trang Quản trị / chạy setupFiles */
function ensurePurgeTrigger_() {
  try {
    const has = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'autoPurgeFiles'; });
    if (!has) ScriptApp.newTrigger('autoPurgeFiles').timeBased().everyDays(1).atHour(1).create();
  } catch (e) { /* chưa cấp quyền chạy theo lịch */ }
}
function autoPurgeFiles() { upCleanTmp_(); purgeRun_('Tự động', false); }
