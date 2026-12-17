// Dịch toàn bộ tên Danh Hiệu / Vòng Sáng (ace-titles.json) và Trang Bị / Ngựa / Mặt Nạ / Vật Phẩm (ace-items.json)
// còn chữ Trung Quốc hoặc lỗi mã GBK-nhầm-TCVN3 sang tiếng Việt Hán-Việt chuẩn JX1.
// Đọc byte GBK gốc trực tiếp từ CLIEN_ACEV5/settings/ để không bị mất chữ, xuất báo cáo chi tiết.
import fs from "node:fs";
import path from "node:path";

const VL_ROOT = "D:/PROJECT/JXOFFLINE";
const ACE_ITEM_DIR = "D:/PROJECT/ACE_WEB/CLIEN_ACEV5/settings/item/004";
const TITLE_FILE = "D:/PROJECT/ACE_WEB/CLIEN_ACEV5/settings/playertitle.txt";
const TITLES_JSON = path.join(VL_ROOT, "assets/data/ace-titles.json");
const ITEMS_JSON = path.join(VL_ROOT, "assets/data/ace-items.json");

const gbk = new TextDecoder("gbk");

function readGbkLines(filePath) {
  const buf = fs.readFileSync(filePath);
  const lines = [];
  let start = 0;
  for (let i = 0; i <= buf.length; i++) {
    if (i === buf.length || buf[i] === 0x0A) {
      let end = i;
      if (end > start && buf[end - 1] === 0x0D) end--;
      lines.push(gbk.decode(buf.subarray(start, end)));
      start = i + 1;
    }
  }
  return lines;
}

const VI_OK = /^[a-zA-Z0-9\s\-_.,()[\]/\\:;!?+*'"“”‘’%&#@~=<>|\u00C0-\u00C3\u00C8-\u00CA\u00CC-\u00CD\u00D2-\u00D5\u00D9-\u00DA\u00DD\u00E0-\u00E3\u00E8-\u00EA\u00EC-\u00ED\u00F2-\u00F5\u00F9-\u00FA\u00FD\u0102-\u0103\u0110-\u0111\u0128-\u0129\u0168-\u0169\u01A0-\u01A1\u01AF-\u01B0\u1EA0-\u1EF9\u2013\u2014\u2026\u00B7\u2022]+$/;
const VOWEL_DIAC = "[àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵÀÁẢÃẠĂẰẮẲẴẶÂẦẤẨẪẬÈÉẺẼẸÊỀẾỂỄỆÌÍỈĨỊÒÓỎÕỌÔỒỐỔỖỘƠỜỚỞỠỢÙÚỦŨỤƯỪỨỬỮỰỲÝỶỸỴ]";
const RE_BAD_2VOWEL = new RegExp(`${VOWEL_DIAC}${VOWEL_DIAC}`);
const RE_CJK = /[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef]/;
const RE_BAD_LATIN = /[\u0080-\u00BF\u00C4-\u00C7\u00CB\u00CE-\u00D1\u00D6-\u00D8\u00DB-\u00DC\u00DE-\u00DF\u00E4-\u00E7\u00EB\u00EE-\u00F1\u00F6-\u00F8\u00FB-\u00FC\u00FE-\u00FF]/;

function isBad(s) {
  if (!s || typeof s !== "string") return false;
  // Bỏ qua các chữ Việt hợp lệ trong ngoặc kép kiểu “Nhất”
  if (/^[“"'][A-Za-zÀ-ỹ\s0-9\-]+[”"']$/.test(s)) return false;
  if (RE_CJK.test(s)) return true;
  if (RE_BAD_LATIN.test(s)) return true;
  if (!VI_OK.test(s)) return true;
  const stripped = s.replace(/[ưƯ][ơờớởỡợƠỜỚỞỠỢ]/g, "uo");
  if (RE_BAD_2VOWEL.test(stripped)) return true;
  if (/[a-zà-ỹ][ĐĂÂÊÔƠƯ]/.test(s)) return true;
  return false;
}

// 1. Bảng dịch chuẩn 1:1 toàn bộ 96 Danh Hiệu / Vòng Sáng
const TITLE_VI = {
  190: "Phong Vân Nhân Vật Kiếm Võng Hè 2008",
  191: "Kiếm Hiệp Tình Duyên Thập Đại Mãnh Tướng",
  193: "Quán Quân Đồng Đội Kiếm Võng Hè 2008",
  194: "Á Quân Đồng Đội Kiếm Võng Hè 2008",
  195: "Quý Quân Đồng Đội Kiếm Võng Hè 2008",
  196: "Tống Quân Đốc Quân",
  197: "Kim Quân Đốc Quân",
  208: "Võ Lâm Cao Thủ",
  209: "Võ Lâm Hào Kiệt",
  212: "Tài Cao Bát Đẩu",
  213: "Kiếm Võng Đệ Nhất Tài Tử",
  214: "Kiếm Võng Đệ Nhất Tài Nữ",
  215: "Vô Sở Bất Tri",
  216: "Trạng Nguyên Lang",
  217: "Học Phú Ngũ Xa",
  218: "Giang Hồ Hiệp Sĩ",
  219: "Giang Hồ Tiền Bối",
  220: "Giang Hồ Lão Thủ",
  221: "Giang Hồ Nguyên Lão",
  222: "Phi Hổ Mãnh Tướng",
  223: "Quán Quân Thành Chủ",
  224: "Thư Hương Mặc Ảnh Ngạo Quần Hiệp",
  225: "Ngạo Thế Hào Hiệp Thiên Bôi Ẩm",
  226: "Hiệp Cốt Đan Tâm Diệu Cửu Châu",
  227: "Ngạo Thế Kiếm Quyết Chấn Thương Khung",
  228: "Thiên Hạ Anh Hùng Mạc Năng Đương",
  229: "Thập Đại Bang Hội",
  230: "Tổng Quán Quân Giải Trung-Việt Lần 1",
  231: "Kim Sơn Luận Kiếm Anh Hùng Tụ Thủ",
  232: "Giang Hồ Cao Thủ",
  233: "Võ Lâm Hào Kiệt",
  234: "Kiếm Hiệp Chí Tôn",
  235: "Độc Bộ Thiên Hạ",
  247: "Tích Nhật Đại Hiệp",
  248: "Võ Lâm Thiên Kiêu",
  249: "Giang Hồ Hào Hiệp",
  250: "Kiếm Diệu Cửu Châu",
  251: "Sơ Khuy Môn Kính",
  252: "Đệ Nhất Bang Vòng Loại Trung-Việt",
  253: "Top 8 Tuyển Thủ Vòng Loại Trung-Việt",
  254: "Long Chi Đội Giải Trung-Việt Lần 2",
  259: "Huynh Đệ Vô Số",
  260: "Đệ Nhất Cao Thủ Cấp 200 Kiếm Hiệp",
  261: "Giang Hồ Nhi Nữ",
  262: "Tứ Hải Hiệp Khách",
  263: "Võ Lâm Hào Hiệp",
  264: "Thiên Hạ Chí Tôn",
  265: "Nhất Nhân Đắc Đạo",
  266: "Nhị Long Đằng Phi",
  267: "Tam Dương Khai Thái",
  268: "Tứ Phương Bức Thấu",
  269: "Ngũ Phúc Lâm Môn",
  270: "Lục Hợp Đồng Phong",
  271: "Thất Tinh Cao Chiếu",
  272: "Bát Diện Uy Phong",
  273: "Cửu Chuyển Công Thành",
  274: "Thập Toàn Thập Mỹ",
  275: "Vũ Thược",
  277: "Đậu Khấu",
  279: "Đào Lý",
  280: "Hoa Tín",
  281: "Nhược Quán",
  282: "Nhi Lập",
  283: "Bất Hoặc",
  284: "Niên Niên Hữu Dư",
  285: "Đại Phú Đại Quý",
  286: "Bằng Trình Vạn Lý",
  287: "Đại Triển Hoành Đồ",
  288: "Hạp Gia Đoàn Viên",
  289: "Tuế Tuế Bình An",
  290: "Bộ Bộ Cao Thăng",
  291: "Hồng Án Tề Mi",
  292: "Xuân Huyên Tịnh Mậu",
  294: "Đại Cát Đại Lợi",
  295: "Long Phụng Trình Tường",
  296: "Kim Ngọc Mãn Đường",
  297: "Phúc Như Đông Hải",
  298: "Thọ Tỷ Nam Sơn",
  300: "Kỷ Niệm Gặp Mặt Bang Hội 2012",
  301: "Thiên Hạ Đệ Nhất · Vô Song Vương Bang",
  302: "Độc Bộ Giang Hồ · Cái Thế Hùng Sư",
  303: "Top 16 Thiên Hạ Đệ Nhất Bang 2012",
  304: "Đăng Phong Tạo Cực",
  305: "Vi Tín Hào Hiệp",
  316: "Đồ Lang Cao Thủ",
  317: "Kim Qua Thiết Mã",
  318: "Trấn Viễn Đại Tướng Quân",
  319: "Tuyên Uy Tướng Quân",
  320: "Định Viễn Tướng Quân",
  321: "Du Kỵ Tướng Quân",
  323: "Nhân Anh Hiệu Úy",
  336: "Giáp Quán Quần Hùng · Kiêu Anh Tuyệt Luân",
  337: "Võ Lực Kinh Thế · Tuyệt Trận Nhung Ngũ",
  338: "Hùng Tư Anh Phát · Bất Phàm Chiến Tích",
  339: "Duyên Khiên Hoa Sơn",
  340: "Hoa Sơn Luận Kiếm",
};

// 2. Bảng dịch chuẩn 7 Mặt Nạ Dịch Dung
const MASK_VI = {
  "ace:mk:482": "Mặt Nạ Dịch Dung - Võ Lâm Chí Tôn",
  "ace:mk:560": "Mặt Nạ Dịch Dung - Long Cửu Thiên",
  "ace:mk:561": "Mặt Nạ Dịch Dung - Long Cửu Thiên (Biến Thân)",
  "ace:mk:563": "Mặt Nạ Dịch Dung - Chiến Long Hoàng Giáp (Nam)",
  "ace:mk:564": "Mặt Nạ Dịch Dung - Chiến Long Hoàng Giáp (Nữ)",
  "ace:mk:565": "Mặt Nạ Dịch Dung - Hồ Phỉ",
  "ace:mk:566": "Mặt Nạ Dịch Dung - Miêu Nhược Lan",
};

// 3. Cụm từ đặc thù JX1 (ưu tiên khớp trước khi dịch từng chữ Hán-Việt)
const PHRASES = [
  ["<<未翻译>>", "Vật Phẩm Bí Ẩn"],
  ["越南自定义道具", "Vật Phẩm Tùy Chỉnh "],
  ["（绑定）", " (Khóa)"],
  ["(绑定)", " (Khóa)"],
  ["（废弃）", " (Cũ)"],
  ["（变身）", " (Biến Thân)"],
  ["（限时）", " (Có Hạn)"],
  ["(限时)", " (Có Hạn)"],
  ["（可续期）", " (Gia Hạn)"],
  ["(可续期)", " (Gia Hạn)"],
  ["（测试版）", " (Thử Nghiệm)"],
  ["(测试版)", " (Thử Nghiệm)"],
  ["测试版", "[Thử Nghiệm] "],
  ["(男)", " (Nam)"],
  ["(女)", " (Nữ)"],
  ["（男）", " (Nam)"],
  ["（女）", " (Nữ)"],
  ["易容面具-", "Mặt Nạ Dịch Dung - "],
  ["伏魔之", "Phục Ma - "],
  ["四空之", "Tứ Không - "],
  ["撼天之", "Hám Thiên - "],
  ["继业之", "Kế Nghiệp - "],
  ["御龙之", "Ngự Long - "],
  ["无间之", "Vô Gian - "],
  ["无魇之", "Vô Yểm - "],
  ["栖凰之", "Tê Hoàng - "],
  ["碧海之", "Bích Hải - "],
  ["幽胧之", "U Lung - "],
  ["冥幻之", "Minh Huyễn - "],
  ["冰寒之", "Băng Hàn - "],
  ["天光之", "Thiên Quang - "],
  ["倾城之", "Khuynh Thành - "],
  ["赤霄之", "Xích Tiêu - "],
  ["太乙之", "Thái Ất - "],
  ["上善之", "Thượng Thiện - "],
  ["两仪之", "Lưỡng Nghi - "],
  ["坐忘之", "Tọa Vong - "],
  ["纯阳之", "Thuần Dương - "],
  ["乾坤之", "Càn Khôn - "],
  ["菩提之", "Bồ Đề - "],
  ["少林", "Thiếu Lâm"],
  ["天王", "Thiên Vương"],
  ["峨嵋", "Nga My"],
  ["峨眉", "Nga My"],
  ["翠烟", "Thúy Yên"],
  ["五毒", "Ngũ Độc"],
  ["唐门", "Đường Môn"],
  ["丐帮", "Cái Bang"],
  ["天忍", "Thiên Nhẫn"],
  ["武当", "Võ Đang"],
  ["昆仑", "Côn Lôn"],
  ["华山", "Hoa Sơn"],
  ["万宝箱", "Vạn Bảo Rương"],
  ["马匹", "Chiến Mã"],
  ["羊驼", "Dương Đà"],
  ["汗血", "Hãn Huyết"],
  ["追电", "Truy Điện"],
  ["麒麟", "Kỳ Lân"],
  ["朱雀", "Chu Tước"],
  ["礼盒", "Lễ Hộp"],
  ["礼包", "Lễ Bao"],
  ["碎片", "Mảnh"],
  ["令牌", "Lệnh Bài"],
  ["面具", "Mặt Nạ"],
  ["披风", "Phi Phong"],
  ["袈裟", "Cà Sa"],
  ["指环", "Chỉ Hoàn"],
  ["项圈", "Hạng Khuyên"],
  ["项链", "Hạng Liên"],
  ["玉佩", "Ngọc Bội"],
  ["挂坠", "Quải Trụy"],
  ["护腕", "Hộ Uyển"],
  ["束腕", "Thúc Uyển"],
  ["腰带", "Yêu Đái"],
  ["法带", "Pháp Đái"],
  ["僧帽", "Tăng Mão"],
  ["佛珠", "Phật Châu"],
  ["佛戒", "Phật Giới"],
  ["软扣", "Nhuyễn Khấu"],
  ["黄金铠", "Hoàng Kim Khải"],
  ["达摩", "Đạt Ma"],
  ["罗汉", "La Hán"],
  ["清明节", "Tiết Thanh Minh"],
  ["圣诞", "Giáng Sinh"],
  ["端午", "Đoan Ngọ"],
  ["乞巧", "Thất Tịch"],
  ["经验", "Kinh Nghiệm"],
  ["补偿", "Bồi Thường"],
  ["推荐", "Đề Cử"],
  ["材料", "Nguyên Liệu"],
  ["奖励", "Phần Thưởng"],
  ["任务", "Nhiệm Vụ"],
  ["传送", "Truyền Tống"],
  ["充值", "Nạp Thẻ"],
  ["活动", "Hoạt Động"],
  ["跨服", "Liên Server"],
  ["鲁班", "Lỗ Ban"],
  ["鹊桥", "Ô Thước Kiều"],
  ["屈原", "Khuất Nguyên"],
  ["装备", "Trang Bị"],
  ["图谱", "Đồ Phổ"],
  ["小助手", "Tiểu Trợ Thủ"],
  ["感恩", "Cảm Ân"],
  ["激动", "Kích Động"],
  ["欢庆", "Hoan Khánh"],
  ["春宵", "Xuân Tiêu"],
  ["元旦", "Nguyên Đán"],
  ["粽子", "Bánh Chưng"],
  ["饺子", "Sủi Cảo"],
  ["酥饼", "Bánh Nướng"],
  ["猪肉", "Thịt Heo"],
  ["稻米", "Gạo"],
  ["甘蔗", "Mía"],
  ["盆栽", "Chậu Cảnh"],
  ["口哨", "Còi"],
  ["狐裘", "Áo Lông Cáo"],
  ["机票", "Vé Máy Bay"],
  ["周边", "Quà Lưu Niệm"],
  ["企鹅", "Chim Cánh Cụt"],
  ["死鼠", "Chuột Chết"],
  ["被抢走", "Bị Cướp"],
  ["请求", "Thỉnh Cầu"],
  ["宫女的信物", "Tín Vật Cung Nữ"],
  ["的", " "],
  ["“", "\""], ["”", "\""], ["‘", "'"], ["’", "'"],
  ["（", "("], ["）", ")"], ["【", "["], ["】", "]"],
  ["《", "<"], ["》", ">"], ["·", " · "], ["、", ", "], ["，", ", "], ["。", "."], ["：", ": "],
];

// 4. Bảng Hán-Việt đầy đủ cho toàn bộ 978 chữ Hán xuất hiện trong dữ liệu ACEV5
const HV = {
  "一": "Nhất", "二": "Nhị", "三": "Tam", "四": "Tứ", "五": "Ngũ", "六": "Lục", "七": "Thất", "八": "Bát", "九": "Cửu", "十": "Thập",
  "百": "Bách", "千": "Thiên", "万": "Vạn", "亿": "Ức", "零": "Linh", "半": "Bán", "双": "Song", "单": "Đơn", "全": "Toàn", "多": "Đa",
  "剑": "Kiếm", "网": "Võng", "之": "Chi", "夏": "Hạ", "风": "Phong", "云": "Vân", "人": "Nhân", "物": "Vật", "侠": "Hiệp", "情": "Tình",
  "缘": "Duyên", "大": "Đại", "猛": "Mãnh", "将": "Tướng", "区": "Khu", "服": "Phục", "团": "Đoàn", "队": "Đội", "赛": "Tái", "冠": "Quán",
  "军": "Quân", "亚": "Á", "季": "Quý", "宋": "Tống", "督": "Đốc", "金": "Kim", "武": "Võ", "林": "Lâm", "高": "Cao", "手": "Thủ",
  "豪": "Hào", "杰": "Kiệt", "才": "Tài", "斗": "Đẩu", "第": "Đệ", "子": "Tử", "女": "Nữ", "无": "Vô", "所": "Sở", "不": "Bất",
  "知": "Tri", "状": "Trạng", "元": "Nguyên", "郎": "Lang", "学": "Học", "富": "Phú", "车": "Xa", "江": "Giang", "湖": "Hồ", "士": "Sĩ",
  "前": "Tiền", "辈": "Bối", "老": "Lão", "飞": "Phi", "虎": "Hổ", "城": "Thành", "主": "Chủ", "书": "Thư", "香": "Hương", "墨": "Mặc",
  "影": "Ảnh", "傲": "Ngạo", "群": "Quần", "世": "Thế", "杯": "Bôi", "饮": "Ẩm", "骨": "Cốt", "丹": "Đan", "心": "Tâm", "耀": "Diệu",
  "州": "Châu", "诀": "Quyết", "震": "Chấn", "苍": "Thương", "穹": "Khung", "天": "Thiên", "息": "Tức", "下": "Hạ", "英": "Anh", "雄": "Hùng",
  "莫": "Mạc", "能": "Năng", "当": "Đương", "帮": "Bang", "会": "Hội", "首": "Thủ", "届": "Giới", "中": "Trung", "越": "Việt", "对": "Đối",
  "抗": "Kháng", "总": "Tổng", "山": "Sơn", "聚": "Tụ", "至": "Chí", "尊": "Tôn", "独": "Độc", "步": "Bộ", "昔": "Tích", "日": "Nhật",
  "骄": "Kiêu", "初": "Sơ", "窥": "Khuy", "门": "Môn", "径": "Kính", "选": "Tuyển", "拨": "Bát", "拔": "Bạt", "强": "Cường", "龙": "Long",
  "兄": "Huynh", "弟": "Đệ", "数": "Số", "级": "Cấp", "儿": "Nhi", "海": "Hải", "客": "Khách", "得": "Đắc", "道": "Đạo", "腾": "Đằng",
  "阳": "Dương", "开": "Khai", "泰": "Thái", "方": "Phương", "辐": "Bức", "辏": "Thấu", "福": "Phúc", "临": "Lâm", "合": "Hợp", "同": "Đồng",
  "星": "Tinh", "照": "Chiếu", "面": "Diện", "威": "Uy", "转": "Chuyển", "功": "Công", "成": "Thành", "美": "Mỹ", "舞": "Vũ", "勺": "Thược",
  "豆": "Đậu", "蔻": "Khấu", "桃": "Đào", "李": "Lý", "花": "Hoa", "信": "Tín", "弱": "Nhược", "而": "Nhi", "立": "Lập", "惑": "Hoặc",
  "年": "Niên", "有": "Hữu", "拥": "Ủng", "余": "Dư", "贵": "Quý", "鹏": "Bằng", "程": "Trình", "里": "Lý", "展": "Triển", "宏": "Hoành",
  "图": "Đồ", "阖": "Hạp", "家": "Gia", "圆": "Viên", "岁": "Tuế", "平": "Bình", "安": "An", "升": "Thăng", "鸿": "Hồng", "案": "Án",
  "齐": "Tề", "眉": "Mi", "椿": "Xuân", "萱": "Huyên", "并": "Tịnh", "茂": "Mậu", "吉": "Cát", "利": "Lợi", "凤": "Phụng", "呈": "Trình",
  "祥": "Tường", "玉": "Ngọc", "堂": "Đường", "满": "Mãn", "如": "Như", "东": "Đông", "寿": "Thọ", "比": "Tỷ", "南": "Nam", "线": "Tuyến",
  "见": "Kiến", "纪": "Kỷ", "念": "Niệm", "王": "Vương", "盖": "Cái", "狮": "Sư", "登": "Đăng", "峰": "Phong", "造": "Tạo", "极": "Cực",
  "微": "Vi", "屠": "Đồ", "狼": "Lang", "戈": "Qua", "铁": "Thiết", "马": "Mã", "镇": "Trấn", "远": "Viễn", "宣": "Tuyên", "定": "Định",
  "游": "Du", "骑": "Kỵ", "仁": "Nhân", "校": "Hiệu", "尉": "Úy", "甲": "Giáp", "骁": "Kiêu", "绝": "Tuyệt", "力": "Lực", "惊": "Kinh",
  "阵": "Trận", "戎": "Nhung", "伍": "Ngũ", "姿": "Tư", "发": "Phát", "凡": "Phàm", "战": "Chiến", "牵": "Khiên", "华": "Hoa", "易": "Dịch",
  "容": "Dung", "具": "Cụ", "废": "Phế", "弃": "Khí", "变": "Biến", "身": "Thân", "煌": "Hoàng", "男": "Nam", "胡": "Hồ", "斐": "Phỉ",
  "苗": "Miêu", "兰": "Lan", "伏": "Phục", "魔": "Ma", "慈": "Từ", "佛": "Phật", "戒": "Giới", "悲": "Bi", "空": "Không", "舍": "Xá",
  "珠": "Châu", "相": "Tướng", "僧": "Tăng", "帽": "Mão", "愿": "Nguyện", "袈": "Cà", "裟": "Sa", "乐": "Lạc", "软": "Nhuyễn", "扣": "Khấu",
  "归": "Quy", "撼": "Hám", "雷": "Lôi", "挂": "Quải", "坠": "Trụy", "胆": "Đảm", "盔": "Khôi", "锐": "Nhuệ", "佩": "Bội", "明": "Minh",
  "幻": "Huyễn", "灭": "Diệt", "继": "Kế", "业": "Nghiệp", "霸": "Bá", "岳": "Nhạc", "青": "Thanh", "啸": "Khiếu", "月": "Nguyệt", "共": "Cộng",
  "工": "Công", "邪": "Tà", "睛": "Tình", "环": "Hoàn", "彩": "Thải", "血": "Huyết", "溶": "Dung", "御": "Ngự", "靴": "Ngoa", "光": "Quang",
  "黄": "Hoàng", "铠": "Khải", "咒": "Chú", "束": "Thúc", "腕": "Uyển", "正": "Chính", "气": "Khí", "指": "Chỉ", "间": "Gian", "水": "Thủy",
  "禅": "Thiền", "链": "Liên", "琼": "Quỳnh", "霜": "Sương", "蕴": "Uẩn", "沐": "Mộc", "秋": "Thu", "裳": "Thường", "轮": "Luân", "冰": "Băng",
  "泪": "Lệ", "静": "Tĩnh", "魇": "Yểm", "繁": "Phồn", "结": "Kết", "凝": "Ngưng", "灵": "Linh", "韵": "Vận", "袖": "Tụ", "偈": "Kệ",
  "般": "Bát", "栖": "Tê", "凰": "Hoàng", "梧": "Ngô", "桐": "Đồng", "听": "Thính", "雨": "Vũ", "踏": "Đạp", "留": "Lưu", "屐": "Kịch",
  "语": "Ngữ", "晓": "Hiểu", "寒": "Hàn", "纱": "Sa", "衣": "Y", "映": "Ánh", "碧": "Bích", "绣": "Tú", "织": "Chức", "藤": "Đằng",
  "雪": "Tuyết", "岚": "Lam", "魅": "Mị", "幽": "U", "胧": "Lung", "夺": "Đoạt", "命": "Mệnh", "项": "Hạng", "圈": "Khuyên", "白": "Bạch",
  "爪": "Trảo", "焰": "Diễm", "噬": "Phệ", "魂": "Hồn", "滴": "Trích", "冥": "Minh", "符": "Phù", "毒": "Độc", "焚": "Phần", "摄": "Nhiếp",
  "鬼": "Quỷ", "枯": "Khô", "木": "Mộc", "断": "Đoạn", "尸": "Thi", "神": "Thần", "我": "Ngã", "缎": "Đoạn", "巾": "Cân", "暗": "Ám",
  "浮": "Phù", "掠": "Lược", "烟": "Yên", "缥": "Phiêu", "缈": "Diểu", "粹": "Túy", "倾": "Khuynh", "森": "Sâm", "荒": "Hoang", "思": "Tư",
  "纵": "Tung", "寻": "Tầm", "踪": "Tung", "摘": "Trích", "叶": "Diệp", "仇": "Cừu", "戏": "Hý", "擒": "Cầm", "缠": "Triền", "摆": "Bãi",
  "尾": "Vĩ", "在": "Tại", "布": "Bố", "敌": "Địch", "忾": "Khái", "浑": "Hồn", "逍": "Tiêu", "遥": "Dao", "草": "Thảo", "盘": "Bàn",
  "头": "Đầu", "通": "Thông", "煞": "Sát", "弑": "Thí", "卸": "Tá", "破": "Phá", "顿": "Đốn", "絮": "Nhứ", "逐": "Trục", "灼": "Chước",
  "炽": "Sí", "地": "Địa", "淬": "Thối", "火": "Hỏa", "燿": "Diệu", "嗜": "Thị", "赤": "Xích", "霄": "Tiêu", "藏": "Tàng", "刀": "Đao",
  "炼": "Luyện", "炎": "Viêm", "护": "Hộ", "殇": "Thương", "凌": "Lăng", "太": "Thái", "乙": "Ất", "羽": "Vũ", "化": "Hóa", "仙": "Tiên",
  "象": "Tượng", "袍": "Bào", "上": "Thượng", "善": "Thiện", "及": "Cập", "丰": "Phong", "凭": "Bằng", "虚": "Hư", "两": "Lưỡng", "仪": "Nghi",
  "紫": "Tử", "霞": "Hà", "蝶": "Điệp", "坐": "Tọa", "忘": "Vong", "晶": "Tinh", "罡": "Cương", "玄": "Huyền", "典": "Điển", "纯": "Thuần",
  "驱": "Khu", "北": "Bắc", "乾": "Càn", "枢": "Khu", "辰": "Thần", "落": "Lạc", "梦": "Mộng", "净": "Tịnh", "沙": "Sa", "菩": "Bồ",
  "提": "Đề", "渡": "Độ", "降": "Hàng", "涯": "Nhai", "镜": "Kính", "往": "Vãng", "生": "Sinh", "测": "Trắc", "试": "Thí", "版": "Bản",
  "印": "Ấn", "披": "Phi", "限": "Hạn", "时": "Thời", "丝": "Ty", "红": "Hồng", "法": "Pháp", "带": "Đái", "棍": "Côn", "量": "Lượng",
  "刚": "Cương", "乌": "Ô", "绦": "Thao", "普": "Phổ", "鞋": "Hài", "达": "Đạt", "摩": "Ma", "腰": "Yêu", "皮": "Bì", "律": "Luật",
  "眼": "Nhãn", "锤": "Chùy", "镶": "Tương", "紧": "Khẩn", "乘": "Thừa", "奔": "Bôn", "钻": "Toản", "枪": "Thương", "麒": "Kỳ", "麟": "Lân",
  "朱": "Chu", "雀": "Tước", "亮": "Lượng", "银": "Ngân", "宝": "Bảo", "迅": "Tấn", "箍": "Cô", "倚": "Ỷ", "清": "Thanh", "拂": "Phất",
  "琴": "Cầm", "尼": "Ni", "流": "Lưu", "洗": "Tẩy", "缁": "Tri", "禢": "Tháp", "尘": "Trần", "素": "Tố", "向": "Hướng", "苏": "Tô",
  "慧": "Tuệ", "长": "Trường", "锦": "Cẩm", "翠": "Thúy", "鸳": "Uyên", "鸯": "Ương", "连": "Liên", "铃": "Linh", "波": "Ba", "纤": "Tiêm",
  "细": "Tế", "蛇": "Xà", "蝎": "Yết", "秘": "Bí", "装": "Trang", "蜈": "Ngô", "蟾": "Thiềm", "蛛": "Thù", "履": "Lý", "刹": "Sát",
  "刃": "Nhận", "蛊": "Cổ", "腐": "Hủ", "缚": "Phược", "颈": "Cảnh", "穿": "Xuyên", "蚀": "Thực", "弹": "Đạn", "箭": "Tiễn", "漫": "Mạn",
  "罗": "La", "行": "Hành", "钱": "Tiền", "咬": "Giảo", "陨": "Vẫn", "魄": "Phách", "黑": "Hắc", "冲": "Xung", "霹": "Phích", "雳": "Lịch",
  "镯": "Trạc", "丐": "Cái", "潜": "Tiềm", "亢": "Kháng", "扳": "Ban", "绿": "Lục", "杖": "Trượng", "袋": "Đại", "莽": "Mãng", "狗": "Cẩu",
  "脊": "Tích", "石": "Thạch", "谷": "Cốc", "残": "Tàn", "骥": "Ký", "锁": "Tỏa", "举": "Cử", "燎": "Liệu", "吐": "Thổ", "按": "Án",
  "出": "Xuất", "溪": "Khê", "兽": "Thú", "熔": "Dung", "烈": "Liệt", "冕": "Miện", "厉": "Lệ", "杀": "Sát", "怒": "Nộ", "真": "Chân",
  "段": "Đoạn", "松": "Tùng", "赶": "Cản", "缕": "Lũ", "暴": "Bạo", "柏": "Bách", "引": "Dẫn", "雾": "Vụ", "渊": "Uyên", "争": "Tranh",
  "笑": "Tiếu", "拳": "Quyền", "少": "Thiếu", "峨": "Nga", "掌": "Chưởng", "内": "Nội", "唐": "Đường", "弩": "Nỗ", "镖": "Tiêu", "忍": "Nhẫn",
  "昆": "Côn", "仑": "Lôn", "入": "Nhập", "室": "Thất", "坤": "Khôn", "楼": "Lâu", "驹": "Câu", "囊": "Nang", "鹿": "Lộc", "逸": "Dật",
  "舟": "Chu", "竹": "Trúc", "猿": "Viên", "野": "Dã", "萍": "Bình", "鸣": "Minh", "蟒": "Mãng", "篱": "Ly", "芦": "Lô", "洲": "Châu",
  "君": "Quân", "故": "Cố", "衿": "Khâm", "蒹": "Kiêm", "葭": "Gia", "采": "Thái", "薇": "Vi", "湛": "Trạm", "宇": "Vũ", "溯": "Tố",
  "伊": "Y", "启": "Khải", "壮": "Tráng", "志": "Chí", "壁": "Bích", "羊": "Dương", "驼": "Đà", "友": "Hữu", "谊": "Nghị", "汗": "Hãn",
  "追": "Truy", "电": "Điện", "可": "Khả", "续": "Tục", "期": "Kỳ", "荣": "Vinh", "尽": "Tận", "精": "Tinh", "准": "Chuẩn", "未": "Vị",
  "翻": "Phiên", "译": "Dịch", "箱": "Rương", "祭": "Tế", "幡": "Phiên", "自": "Tự", "义": "Nghĩa", "节": "Tiết", "纸": "Chỉ", "跃": "Dược",
  "毫": "Hào", "笔": "Bút", "朵": "Đóa", "诱": "Dụ", "饵": "Nhĩ", "骸": "Hài", "绑": "Bảng", "宫": "Cung", "的": "Chi", "卷": "Quyển",
  "贡": "Cống", "品": "Phẩm", "挑": "Khiêu", "令": "Lệnh", "牌": "Bài", "者": "Giả", "芝": "Chi", "露": "Lộ", "饰": "Sức", "碎": "Toái",
  "片": "Phiến", "匹": "Thất", "备": "Bị", "礼": "Lễ", "盒": "Hộp", "谱": "Phổ", "国": "Quốc", "邦": "Bang", "柔": "Nhu", "技": "Kỹ",
  "绸": "Trù", "乞": "Khất", "巧": "Xảo", "果": "Quả", "狂": "Cuồng", "包": "Bao", "冢": "Trủng", "重": "Trùng", "回": "Hồi", "音": "Âm",
  "貌": "Mạo", "旧": "Cựu", "事": "Sự", "菜": "Thái", "猪": "Trư", "肉": "Nhục", "厨": "Trù", "篇": "Thiên", "打": "Đả", "已": "Dĩ",
  "笏": "Hốt", "板": "Bản", "汉": "Hán", "冬": "Đông", "味": "Vị", "珍": "Trân", "饺": "Giảo", "圣": "Thánh", "诞": "Đản", "跨": "Khóa",
  "活": "Hoạt", "动": "Động", "卡": "Thẻ", "鲁": "Lỗ", "班": "Ban", "籍": "Tịch", "帖": "Thiếp", "稽": "Kê", "查": "Tra", "章": "Chương",
  "经": "Kinh", "验": "Nghiệm", "补": "Bổ", "偿": "Thường", "推": "Thôi", "荐": "Tiến", "材": "Tài", "料": "Liệu", "奖": "Tưởng", "励": "Lệ",
  "酒": "Tửu", "芷": "Chỉ", "菖": "Xương", "蒲": "Bồ", "粽": "Tống", "奠": "Điện", "篮": "Lam", "使": "Sứ", "脉": "Mạch", "卓": "Trác",
  "嘉": "Gia", "优": "Ưu", "秀": "Tú", "众": "Chúng", "营": "Doanh", "更": "Canh", "换": "Hoán", "小": "Tiểu", "助": "Trợ", "迢": "Thiều",
  "度": "Độ", "鹊": "Thước", "桥": "Kiều", "庆": "Khánh", "轴": "Trục", "敬": "Kính", "师": "Sư", "茶": "Trà", "徒": "Đồ", "丸": "Hoàn",
  "莲": "Liên", "特": "Đặc", "穴": "Huyệt", "层": "Tầng", "酥": "Tô", "饼": "Bính", "雕": "Điêu", "岛": "Đảo", "倭": "Oa", "旗": "Kỳ",
  "帜": "Xí", "洞": "Động", "察": "Sát", "完": "Hoàn", "套": "Sáo", "伴": "Bạn", "煮": "Chử", "锅": "Oa", "位": "Vị", "矿": "Khoáng",
  "本": "Bản", "充": "Sung", "值": "Trị", "调": "Điều", "腊": "Lạp", "鲜": "Tiên", "馐": "Tu", "汤": "Thang", "胖": "Bàn", "请": "Thỉnh",
  "求": "Cầu", "被": "Bị", "抢": "Thưởng", "走": "Tẩu", "球": "Cầu", "熊": "Hùng", "企": "Xí", "鹅": "Nga", "投": "Đầu", "遣": "Khiển",
  "周": "Chu", "边": "Biên", "机": "Cơ", "票": "Phiếu", "新": "Tân", "漠": "Mạc", "砸": "Tạp", "蛋": "Đản", "条": "Điều", "灯": "Đăng",
  "旦": "Đán", "贺": "Hạ", "河": "Hà", "春": "Xuân", "宵": "Tiêu", "实": "Thực", "炮": "Pháo", "任": "Nhiệm", "务": "Vụ", "传": "Truyền",
  "送": "Tống", "馅": "Hãm", "麻": "Ma", "唯": "Duy", "古": "Cổ", "币": "Tệ", "赐": "Tứ", "穆": "Mục", "遗": "Di", "页": "Hiệt",
  "脏": "Tạng", "兮": "Hề", "袱": "Phục", "冷": "Lãnh", "食": "Thực", "超": "Siêu", "钩": "Câu", "稻": "Đạo", "米": "Mễ", "甘": "Cam",
  "蔗": "Giá", "浆": "Tương", "瓜": "Qua", "薯": "Thự", "供": "Cung", "恶": "Ác", "树": "Thụ", "盆": "Bồn", "栽": "Tài", "纹": "Văn",
  "土": "Thổ", "逆": "Nghịch", "口": "Khẩu", "哨": "Tiêu", "死": "Tử", "鼠": "Thử", "筐": "Khuông", "柿": "Thị", "狐": "Hồ", "裘": "Cầu",
  "收": "Thu", "硕": "Thạc", "累": "Lũy", "抓": "Trảo", "点": "Điểm", "先": "Tiên", "到": "Đáo", "运": "Vận", "占": "Chiếm", "整": "Chỉnh",
  "鉴": "Giám", "封": "Phong", "块": "Khối", "暖": "Noãn", "芸": "Vân", "桂": "Quế", "糖": "Đường", "盐": "Diêm", "甜": "Điềm", "粥": "Chúc",
  "咸": "Hàm", "缺": "Khuyết", "珣": "Tuân", "玗": "Vu", "琪": "Kỳ", "蒜": "Toán", "勋": "Huân", "泉": "Tuyền", "肥": "Phì", "种": "Chủng",
  "劳": "Lao", "簿": "Bạ", "粗": "Thô", "糙": "Tháo", "画": "Họa", "致": "Trí", "册": "Sách", "感": "Cảm", "恩": "Ân", "激": "Kích",
  "欢": "Hoan", "枣": "Táo", "屈": "Khuất", "原": "Nguyên", "作": "Tác", "集": "Tập", "凉": "Lương", "荔": "Lệ", "枝": "Chi", "膏": "Cao",
  "皇": "Hoàng", "窍": "Khiếu", "速": "Tốc", "砚": "Nghiễn", "研": "Nghiên", "读": "Độc", "抄": "Sao", "名": "Danh", "孤": "Cô", "个": "Cá",
  "悟": "Ngộ", "惜": "Tích", "馈": "Quỹ", "瓶": "Bình", "权": "Quyền", "次": "Thứ", "券": "Khoán", "端": "Đoan", "午": "Ngọ", "论": "Luận",
  "战": "Chiến", "绩": "Tích", "伦": "Luân", "眉": "Mi", "帮": "Bang", "服": "Phục", "饰": "Sức", "若": "Nhược",
};

function translateZh(zh) {
  if (!zh) return "";
  let s = zh.trim();
  // Thay cụm từ JX1 trước
  for (const [k, v] of PHRASES) {
    if (s.includes(k)) s = s.split(k).join(` ${v} `);
  }
  // Thay từng chữ Hán còn lại bằng Hán-Việt
  let out = "";
  for (const ch of s) {
    if (HV[ch]) {
      out += ` ${HV[ch]} `;
    } else if (/[\u4e00-\u9fff]/.test(ch)) {
      out += ch; // giữ lại để bước verify phát hiện thiếu từ
    } else {
      out += ch;
    }
  }
  return out
    .replace(/\s+/g, " ")
    .replace(/\s+([,.)\]!?:;])/g, "$1")
    .replace(/([(\[])\s+/g, "$1")
    .replace(/\s*-\s*/g, " - ")
    .replace(/\s*·\s*/g, " · ")
    .trim();
}

// Đọc bảng GBK gốc từ client
const geLines = readGbkLines(path.join(ACE_ITEM_DIR, "goldequip.txt"));
const peLines = readGbkLines(path.join(ACE_ITEM_DIR, "platinaequip.txt"));
const mkLines = readGbkLines(path.join(ACE_ITEM_DIR, "mask.txt"));
const msLines = readGbkLines(path.join(ACE_ITEM_DIR, "magicscript.txt"));

const geGbk = new Map();
for (let i = 1; i < geLines.length; i++) { const c = geLines[i].split("\t"); if (c[0]) geGbk.set(`ace:ge:${i}`, c[0].trim()); }
const peGbk = new Map();
for (let i = 1; i < peLines.length; i++) { const c = peLines[i].split("\t"); if (c[0]) peGbk.set(`ace:pe:${i}`, c[0].trim()); }
const mkGbk = new Map();
for (let i = 1; i < mkLines.length; i++) { const c = mkLines[i].split("\t"); if (c[0]) mkGbk.set(`ace:mk:${i}`, c[0].trim()); }
const msGbkByP = new Map();
for (let i = 1; i < msLines.length; i++) { const c = msLines[i].split("\t"); const p = +c[3] | 0; if (p > 0 && c[0]) msGbkByP.set(p, c[0].trim()); }

// === 1. Dịch ace-titles.json ===
const tt = JSON.parse(fs.readFileSync(TITLES_JSON, "utf8"));
const reportTitles = [];
for (const t of tt.titles) {
  if (TITLE_VI[t.id]) {
    if (t.name !== TITLE_VI[t.id]) {
      reportTitles.push({ id: t.id, old: t.name, neu: TITLE_VI[t.id], hasGfx: !!t.gfx });
      t.name = TITLE_VI[t.id];
    }
  } else if (isBad(t.name)) {
    console.warn("UNHANDLED TITLE:", t.id, t.name);
  }
}
fs.writeFileSync(TITLES_JSON, JSON.stringify(tt, null, 2), "utf8");

// === 2. Dịch ace-items.json ===
const ace = JSON.parse(fs.readFileSync(ITEMS_JSON, "utf8"));
const reportItems = { mk: [], ge: [], pe: [], ms: [], other: [], introCleaned: 0 };
const missingHanzi = new Set();

for (const [k, v] of Object.entries(ace.items || {})) {
  if (!isBad(v.n)) continue;
  let neu = "";
  if (MASK_VI[k]) {
    neu = MASK_VI[k];
  } else {
    let zh = "";
    if (k.startsWith("ace:ge:")) zh = geGbk.get(k) || "";
    else if (k.startsWith("ace:pe:")) zh = peGbk.get(k) || "";
    else if (k.startsWith("ace:mk:")) zh = mkGbk.get(k) || "";
    else if (k.startsWith("ace:ms:")) zh = msGbkByP.get(+k.split(":")[2]) || "";
    if (!zh) continue;
    neu = translateZh(zh);
    for (const ch of neu) if (/[\u4e00-\u9fff]/.test(ch)) missingHanzi.add(ch);
  }
  if (neu && neu !== v.n) {
    const bucket = k.startsWith("ace:mk:") ? "mk"
      : k.startsWith("ace:ge:") ? "ge"
      : k.startsWith("ace:pe:") ? "pe"
      : k.startsWith("ace:ms:") ? "ms" : "other";
    reportItems[bucket].push({ k, old: v.n, neu });
    v.n = neu;
  }
}

// Dọn luôn intro bị lỗi mã GBK trong ace.base (nếu có)
for (const [k, b] of Object.entries(ace.base || {})) {
  if (b && b.intro && isBad(b.intro)) {
    const it = ace.items[k];
    b.intro = it ? `${it.n}.` : "";
    reportItems.introCleaned++;
  }
}
// Dọn tên bộ (suites) nếu có lỗi mã
for (const [k, s] of Object.entries(ace.suites || {})) {
  if (s && s.n && isBad(s.n)) {
    s.n = translateZh(s.n);
  }
}

fs.writeFileSync(ITEMS_JSON, JSON.stringify(ace), "utf8");

console.log(`=== TRANSLATION SUMMARY ===`);
console.log(`Titles translated: ${reportTitles.length} (with aura gfx: ${reportTitles.filter(x => x.hasGfx).length})`);
console.log(`Masks (ace:mk): ${reportItems.mk.length}`);
console.log(`Gold Equip (ace:ge): ${reportItems.ge.length}`);
console.log(`Platina Equip (ace:pe): ${reportItems.pe.length}`);
console.log(`MagicScript (ace:ms): ${reportItems.ms.length}`);
console.log(`Other: ${reportItems.other.length}`);
console.log(`Base intro cleaned: ${reportItems.introCleaned}`);
console.log(`Missing Hanzi (${missingHanzi.size}): ${[...missingHanzi].join("")}`);

// Lưu báo cáo chi tiết
const reportPath = "C:/Users/empty/.gemini/antigravity/brain/cb396c84-7c70-4c06-ac49-50fb0725f7ac/scratch/translation-report.json";
fs.writeFileSync(reportPath, JSON.stringify({ titles: reportTitles, items: reportItems }, null, 2), "utf8");
