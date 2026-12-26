#!/usr/bin/env python3
"""Làm sạch mẫu Excel CT12 / KV8 / CV777: bỏ mọi số liệu, chữ, tên người còn sót của kỳ cũ,
bỏ cài đặt máy in, đường dẫn máy tính; tách công thức dùng chung thành công thức riêng từng ô.
Kết quả là một tệp JSON (các tệp XML bên trong xlsx + danh sách ô phải nhập) để nhúng vào gói mã hóa.

Dùng:  python3 -I lam-sach-mau.py mau-goc.xlsx mau.json
"""
import json, re, sys, zipfile
import openpyxl
from openpyxl.utils import get_column_letter as L, range_boundaries as RB

vao, ra = sys.argv[1], sys.argv[2]
z = zipfile.ZipFile(vao)
wb = openpyxl.load_workbook(vao)
SHEET = {'CT12': 'xl/worksheets/sheet1.xml', 'KV8 (TT89)': 'xl/worksheets/sheet2.xml', 'CV777-TTCT': 'xl/worksheets/sheet3.xml'}
MA = {'CT12': 'CT12', 'KV8 (TT89)': 'KV8', 'CV777-TTCT': 'CV777'}
HANG_CUOI = {'CT12': 102, 'KV8 (TT89)': 125, 'CV777-TTCT': 22}
esc = lambda s: s.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')

# Ô chữ thay đổi theo kỳ: phần mềm tự ghi lúc xuất.
CHU = {'CT12': ['A1', 'F1', 'S1', 'A95', 'O95'], 'KV8': ['A1', 'A2', 'A4', 'A6', 'A116', 'Y119', 'A120', 'AE1'],
       'CV777': ['A2', 'A5', 'Y16', 'B12']}
# Công thức bổ sung phần mẫu gốc bỏ sót (xem HUONG-DAN.md)
SUA_CT = {'KV8': {'L35': "'CT12'!A39+'CT12'!S27"}, 'CV777': {'Q12': "'CT12'!A39+'CT12'!S27", 'Y12': 'AA12+AC12'}}
# Dòng cuối của từng bảng: chỉ ngắt trang in ở đây để không cắt đôi bảng; số sau là chiều cao một trang A4 ngang (điểm)
NGAT = {'CT12': ([5, 18, 28, 40, 52, 62, 69, 77, 86, 94], 595 - 108), 'KV8': ([6, 15, 28, 41, 50, 60, 71, 79, 91, 104, 115], (595 - 72) * 0.93), 'CV777': ([], 0)}
# Dòng số liệu của từng trang
DONG = {
    'CT12': [14, 15, 16, 17, 24, 25, 26, 27, 36, 37, 38, 39, 48, 49, 50, 51, 61, 68, 76, 85, 93],
    'KV8': [14, 22, 27, 35, 40, 50, 54, 60, 65, 70, 78, 85, 90, 99, 103, 110, 111, 112, 113, 114],
    'CV777': [12],
}
# Dòng tiêu đề bắt đầu của từng bảng (để ghép nhãn cho ô)
DAU = {
    'CT12': {14: 8, 24: 19, 36: 30, 48: 43, 61: 55, 68: 63, 76: 70, 85: 80, 93: 88},
    'KV8': {14: 11, 22: 18, 27: 23, 35: 31, 40: 36, 50: 44, 54: 51, 60: 55, 65: 61, 70: 66, 78: 74, 85: 82, 90: 86, 99: 94, 103: 100, 110: 107},
    'CV777': {12: 7},
}
KHOA = {'KV8': {65, 78}}  # mục nghiệp vụ mật: để trống, người dùng tự điền trên Excel

tep, o_nhap = {}, []
for ten, duong in SHEET.items():
    ma, ws = MA[ten], wb[ten]
    x = z.read(duong).decode('utf-8')
    # ô gộp
    gop = {}
    for m in ws.merged_cells.ranges:
        for r in range(m.min_row, m.max_row + 1):
            for c in range(m.min_col, m.max_col + 1):
                gop[(r, c)] = (m.min_row, m.min_col)
    hang_so = set(DONG[ma])

    def nhan(r, c):
        dau = [v for k, v in DAU[ma].items()]
        goc = max(v for v in dau if v < r)
        out = []
        for rr in range(goc, r):
            a = gop.get((rr, c), (rr, c))
            if a[0] < goc:
                continue
            v = ws.cell(*a).value
            if v is None:
                continue
            v = re.sub(r'\s+', ' ', str(v)).strip()
            if re.fullmatch(r'\d+', v) or v.startswith('=') or not v:
                continue
            if v not in out:
                out.append(v)
        return out

    def o(m):
        ref, thuoc = m.group(1), m.group(0)
        cot, hang = re.match(r'([A-Z]+)(\d+)', ref).groups()
        hang = int(hang)
        s = re.search(r'\ss="(\d+)"', m.group(2) or '')
        s = f' s="{s.group(1)}"' if s else ''
        v = ws[ref].value
        if ref in CHU[ma]:
            return f'<c r="{ref}"{s}/>'
        if ref in SUA_CT.get(ma, {}):
            v = '=' + SUA_CT[ma][ref]
        if isinstance(v, str) and v.startswith('='):
            return f'<c r="{ref}"{s}><f>{esc(v[1:])}</f><v>0</v></c>'
        if hang in hang_so:
            c = openpyxl.utils.column_index_from_string(cot)
            if gop.get((hang, c), (hang, c)) != (hang, c):
                return f'<c r="{ref}"{s}/>'
            if isinstance(v, str) and not re.fullmatch(r'[\d.,]+', v):
                return thuoc          # chữ nhãn trong dòng số liệu (CAP, Kỳ trước, tên tổ chức…)
            if ws.column_dimensions[cot].hidden:
                return f'<c r="{ref}"{s}/>'
            nh = nhan(hang, c)
            if nh and nh[-1] in ('TT', 'STT', 'PHƯỜNG'):
                return thuoc
            if nh:
                o_nhap.append([ma, ref, nh, 1 if hang in KHOA.get(ma, ()) else 0])
            return f'<c r="{ref}"{s}/>'
        return thuoc

    x = re.sub(r'<c r="([A-Z]+\d+)"([^>]*?)(?:/>|>.*?</c>)', o, x, flags=re.S)
    # bỏ các dòng trống dư ở cuối
    x = re.sub(r'<row r="(\d+)"[^>]*?(?:/>|>.*?</row>)', lambda m: m.group(0) if int(m.group(1)) <= HANG_CUOI[ten] else '', x, flags=re.S)
    x = re.sub(r'<dimension ref="[^"]*"/>', '', x)
    x = re.sub(r'(<pageSetup[^>]*?) r:id="[^"]*"', r'\1', x)
    x = re.sub(r' xr:uid="[^"]*"', '', x)
    x = re.sub(r'<sheetView [^>]*?(/>|>.*?</sheetView>)', '<sheetView ' + ('tabSelected="1" ' if ma == 'CT12' else '') + 'zoomScale="85" zoomScaleNormal="85" workbookViewId="0"/>', x, flags=re.S)
    x = re.sub(r'<sheetProtection[^>]*/>', '', x)
    # khổ A4 ngang, tỉ lệ cố định, ngắt trang ở cuối bảng
    x = re.sub(r' fitToPage="1"', '', x)
    x = re.sub(r'<pageSetup(?![^>]*paperSize)', '<pageSetup paperSize="9"', x)
    x = re.sub(r' (?:horizontalDpi|verticalDpi|fitToHeight|firstPageNumber)="\d+"', '', x)
    cho, trang = NGAT[ma]
    if cho:
        tl = int(re.search(r'<pageSetup[^>]*scale="(\d+)"', x).group(1)) / 100
        cao = lambda a, b: sum(ws.row_dimensions[r].height or 15 for r in range(a, b + 1))
        dau_, ngat = 1, []
        for i, c in enumerate(cho):
            ke = cho[i + 1] if i + 1 < len(cho) else HANG_CUOI[ten]
            if cao(dau_, ke) * tl > trang:
                ngat.append(c); dau_ = c + 1
        brk = f'<rowBreaks count="{len(ngat)}" manualBreakCount="{len(ngat)}">' + ''.join(f'<brk id="{c}" max="16383" man="1"/>' for c in ngat) + '</rowBreaks>'
        x = re.sub(r'(<headerFooter[^>]*/>|<pageSetup[^>]*/>(?!\s*<headerFooter))', lambda m: m.group(1) + brk, x, count=1)
        print(ma, 'ngắt trang sau dòng', ngat)
    tep[duong] = x

# chữ dùng chung: chỉ giữ chuỗi còn được dùng
ss = z.read('xl/sharedStrings.xml').decode('utf-8')
dung = set()
for d in SHEET.values():
    for m in re.finditer(r'<c [^>]*t="s"[^>]*><v>(\d+)</v>', tep[d]):
        dung.add(int(m.group(1)))
dem = -1
def si(m):
    global dem
    dem += 1
    return m.group(0) if dem in dung else '<si><t/></si>'
ss = re.sub(r'<si>.*?</si>|<si/>', si, ss, flags=re.S)
tep['xl/sharedStrings.xml'] = ss

tep['xl/styles.xml'] = z.read('xl/styles.xml').decode('utf-8')
tep['xl/theme/theme1.xml'] = z.read('xl/theme/theme1.xml').decode('utf-8')
tep['xl/drawings/drawing1.xml'] = z.read('xl/drawings/drawing1.xml').decode('utf-8')
tep['xl/worksheets/_rels/sheet2.xml.rels'] = ('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
    '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/drawing" Target="../drawings/drawing1.xml"/></Relationships>')
w = z.read('xl/workbook.xml').decode('utf-8')
w = re.sub(r'<mc:AlternateContent.*?</mc:AlternateContent>', '', w, flags=re.S)
w = re.sub(r'<xr:revisionPtr[^>]*/>', '', w)
w = re.sub(r'<extLst>.*?</extLst>', '', w, flags=re.S)
w = re.sub(r'<bookViews>.*?</bookViews>', '<bookViews><workbookView xWindow="0" yWindow="0" windowWidth="20730" windowHeight="11160" activeTab="0"/></bookViews>', w, flags=re.S)
w = re.sub(r'<calcPr[^>]*/>', '<calcPr calcId="191029" fullCalcOnLoad="1"/>', w)
tep['xl/workbook.xml'] = w
r = z.read('xl/_rels/workbook.xml.rels').decode('utf-8')
r = re.sub(r'<Relationship [^>]*calcChain[^>]*/>', '', r)
tep['xl/_rels/workbook.xml.rels'] = r
ct = z.read('[Content_Types].xml').decode('utf-8')
ct = re.sub(r'<Override [^>]*calcChain[^>]*/>', '', ct)
ct = re.sub(r'<Default Extension="bin"[^>]*/>', '', ct)
tep['[Content_Types].xml'] = ct
tep['_rels/.rels'] = z.read('_rels/.rels').decode('utf-8')
tep['docProps/app.xml'] = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>Microsoft Excel</Application></Properties>'
tep['docProps/core.xml'] = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:creator></dc:creator></cp:coreProperties>'
json.dump({'tep': tep, 'o': o_nhap}, open(ra, 'w', encoding='utf-8'), ensure_ascii=False)
print('tệp:', len(tep), '| ô nhập:', len(o_nhap), '| cỡ:', sum(map(len, tep.values())))
print('còn trong gói gốc nhưng bỏ:', [n for n in z.namelist() if n not in tep])
