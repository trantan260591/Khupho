#!/usr/bin/env node
/* Tạo "Phiếu thông tin cơ sở" dạng Word (.docx) để cơ sở tự điền (gõ trong Word hoặc in ra điền tay).

   Cách chạy:  node cong-cu/tao-phieu-word.js [tệp-kết-quả.docx]
               (mặc định: Phieu-thong-tin-co-so.docx ở thư mục gốc kho mã)

   Tên các mục được chọn để khi cán bộ chép bảng đã điền trong Word (Ctrl+A, Ctrl+C) và dán vào ô
   "Dán nhanh" của phần mềm, các dòng "Tên mục:<Tab>nội dung" tự vào đúng chỗ. Vì vậy:
   - mục nào phần mềm đọc được thì tên mục phải khớp ALIAS trong phuong-an-pccc.html (xem DOC bên dưới);
   - mục còn lại tránh các chữ mà ALIAS bắt nhầm (đường, mặt tiền, điện thoại, trụ nước, hướng/thường…);
   - lời dặn, tiêu đề không dùng dấu hai chấm.
   Nút "Nhập file" của phần mềm đọc thẳng tệp Word đã điền (WORD_MUC, WORD_PT, WORD_TANG trong phuong-an-pccc.html):
   đổi, thêm nhãn ở đây thì sửa cả bảng đó; kiem-tra-dong-bo.js báo nếu lệch. */
'use strict';
const fs=require('fs'),path=require('path');
const {Document,Packer,Paragraph,TextRun,Table,TableRow,TableCell,WidthType,AlignmentType,BorderStyle,ShadingType,
  HeightRule,VerticalAlign,Footer,PageNumber}=require('docx');

const OUT=path.resolve(process.argv[2]||path.join(__dirname,'..','Phieu-thong-tin-co-so.docx'));
const FONT='Times New Roman',SZ=24,SZN=21;/* 12pt, chữ nhỏ 10,5pt */
const W=9638;/* A4 rộng 11906, lề trái phải 2cm (1134) */
const LINE={style:BorderStyle.SINGLE,size:4,color:'8C8C8C'};
const BORD={top:LINE,bottom:LINE,left:LINE,right:LINE};
const NONE={style:BorderStyle.NONE,size:0,color:'FFFFFF'};
const NOB={top:NONE,bottom:NONE,left:NONE,right:NONE};

/* [nhãn, lời dặn trong ngoặc (không bắt buộc), mục phần mềm đọc được khi dán (chỉ để ghi nhớ)] */
const MUC=[
 {t:'1. THÔNG TIN CƠ SỞ',r:[
  ['Tên cơ sở','', 'ten'],
  ['Ngành nghề kinh doanh','bán gì, làm gì','nganhNghe'],
  ['Địa chỉ','số nhà, tên đường','diaChi'],
  ['Phường xã','','phuongXa'],
  ['Tỉnh thành phố','','tinhTp'],
  ['Năm đưa vào hoạt động','','namHD'],
  ['Giấy thẩm duyệt, nghiệm thu PCCC','nếu có thì ghi số, ngày',''],
 ]},
 {t:'2. CHỦ CƠ SỞ',r:[
  ['Họ tên chủ cơ sở','','chuCoSo'],
  ['Năm sinh','',''],
  ['Số điện thoại','','sdt'],
  ['Nơi ở hiện nay','',''],
  ['Người quản lý trực tiếp','nếu có',''],
 ]},
 {t:'3. NHÀ, CÔNG TRÌNH',r:[
  ['Chiều ngang mặt tiền','mét','rong'],
  ['Chiều dài nhà','mét','dai'],
  ['Số tầng','kể cả tầng trệt','soTang'],
  ['Tầng lửng','có/không','coLung'],
  ['Sân thượng','có/không',''],
  ['Kết cấu nhà','tường gạch, sàn bê tông, mái tôn, khung thép…','ketCau'],
 ],tang:1,r2:[
  ['Cầu thang','mấy cái, đặt ở đâu',''],
  ['Cửa ra vào chính','cửa cuốn, cửa kéo, cửa kính…',''],
  ['Lối ra phía sau','có/không, ra đâu',''],
  ['Ban công, cửa sổ có khung sắt bịt kín','có/không',''],
 ]},
 {t:'4. HOẠT ĐỘNG CỦA CƠ SỞ',r:[
  ['Nhà dùng để','bán hàng, ở, kho, để xe, văn phòng…',''],
  ['Kho hàng','ở đâu, rộng khoảng bao nhiêu m²',''],
  ['Hàng hóa, vật dụng dễ cháy chủ yếu','','chatChay'],
  ['Số người làm việc hằng ngày','',''],
  ['Số người ngủ lại ban đêm','',''],
  ['Giờ mở cửa','',''],
  ['Số xe máy để trong nhà','',''],
  ['Xe điện, sạc pin trong nhà','có/không',''],
  ['Nấu ăn bằng','bếp gas, bếp điện hay không nấu; bếp đặt ở đâu',''],
  ['Thờ cúng, thắp nhang','có/không',''],
  ['Bán gas, xăng dầu','có/không',''],
  ['Cất chất dễ cháy nổ','xăng, sơn, cồn…; để ở đâu',''],
  ['Tủ điện, cầu dao tổng','đặt ở đâu',''],
 ]},
 {t:'5. XUNG QUANH CƠ SỞ',r:[
  ['Hướng nhà','mặt trước nhìn về Đông, Tây, Nam hay Bắc','huong'],
  ['Tên đường trước nhà','','duong'],
  ['Lối đi, hẻm trước nhà rộng khoảng','mét',''],
  ['Xe chữa cháy vào tới trước nhà','được/không',''],
  ['Đường chính gần nhất','','duongChinh'],
  ['Trụ cứu hỏa gần nhà','ở đâu, cách bao xa',''],
  ['Bồn nước','bao nhiêu lít, đặt ở đâu',''],
  ['Ao, hồ, sông gần nhà','',''],
 ]},
];
const PT=['Bình bột chữa cháy 4kg','Bình bột chữa cháy 8kg','Bình khí CO2 3kg','Bình khí CO2 5kg','Bình chữa cháy gốc nước',
 'Đèn chỉ dẫn thoát nạn (đèn EXIT)','Đèn sự cố (tự sáng khi mất điện)','Đầu báo cháy, báo khói','Nội quy, tiêu lệnh PCCC',
 'Biển, bảng chỉ dẫn PCCC','Búa','Xà beng','Kìm cộng lực','Mặt nạ phòng độc','Thang (thang nhôm, thang dây)',
 'Chăn chữa cháy (chăn chiên)','Cáng cứu thương','Túi sơ cứu, cứu thương','Đèn pin','',''];
const TANG=['Tầng trệt','Tầng lửng','Lầu 1','Lầu 2','Lầu 3','Sân thượng'];

/* ---------- dựng khối ---------- */
const run=(text,o={})=>new TextRun({text,font:FONT,size:o.size||SZ,bold:o.bold,italics:o.italics,color:o.color});
const para=(kids,o={})=>new Paragraph({children:Array.isArray(kids)?kids:[run(kids,o)],alignment:o.align,keepNext:o.keepNext,
  spacing:{before:o.before??0,after:o.after??0,line:o.line??264}});
const cell=(kids,w,o={})=>new TableCell({children:Array.isArray(kids)?kids:[kids],width:{size:w,type:WidthType.DXA},borders:o.borders||BORD,
  verticalAlign:o.va||VerticalAlign.CENTER,shading:o.fill?{type:ShadingType.CLEAR,color:'auto',fill:o.fill}:undefined,columnSpan:o.span});
const table=(cols,rows,o={})=>new Table({width:{size:W,type:WidthType.DXA},columnWidths:cols,rows,
  margins:{top:50,bottom:50,left:100,right:100},alignment:AlignmentType.CENTER});
const row=(cells,h=480,o={})=>new TableRow({children:cells,height:{value:h,rule:HeightRule.ATLEAST},cantSplit:true,tableHeader:o.header});
const tieuDe=t=>para([run(t,{bold:true})],{before:220,after:80,keepNext:true});
const loiDan=t=>para([run(t,{italics:true,size:SZN})],{after:60,keepNext:true});

/* bảng 2 cột: nhãn (lời dặn): | ô trống để điền */
const C1=4100,C2=W-C1;
function kv(rows){
  return table([C1,C2],rows.map(([l,h])=>row([
    cell(para([run(l),...(h?[run(' ('+h+')',{italics:true,size:SZN})]:[]),run(':')]),C1,{fill:'F5F5F5'}),
    cell(para(''),C2)])));
}
/* giu=true: cả bảng nằm trên một trang (mỗi dòng "đi liền dòng sau") */
function bang(cols,head,rows,h=470,giu=false){
  const kn=j=>giu&&j<rows.length-1;
  return table(cols,[row(head.map((t,i)=>cell(para([run(t,{bold:true,size:SZN})],{align:AlignmentType.CENTER,keepNext:giu}),cols[i],{fill:'E3E3E3'})),400,{header:true}),
    ...rows.map((r,j)=>row(r.map((t,i)=>cell(para(t?[run(String(t),{size:i===0?SZN:SZ})]:[run('')],{align:i===0?AlignmentType.CENTER:undefined,keepNext:kn(j)}),cols[i])),h))]);
}

const body=[
  para([run('PHIẾU THÔNG TIN CƠ SỞ',{bold:true,size:32})],{align:AlignmentType.CENTER}),
  para([run('Phục vụ lập hồ sơ phòng cháy, chữa cháy và cứu nạn, cứu hộ',{italics:true})],{align:AlignmentType.CENTER,after:160}),
  table([W],[row([cell([
    para([run('Cách điền',{bold:true})],{after:40}),
    para([run('Anh/chị ghi vào cột bên phải. Câu nào không biết thì để trống. Câu có ghi “có/không” thì ghi Có hoặc Không.',{size:SZ})],{after:40}),
    para([run('Điền xong bấm lưu rồi gửi lại tệp này qua Zalo cho cán bộ. Nếu in ra điền tay thì chụp ảnh rõ từng trang rồi gửi lại.',{size:SZ})])
  ],W,{fill:'FFF8E1',va:VerticalAlign.TOP})],400)]),
];
for(const m of MUC){
  body.push(tieuDe(m.t),kv(m.r));
  if(m.tang){
    body.push(para('',{after:60}),loiDan('Mỗi tầng dùng làm gì'),
      bang([2600,W-2600],['Tầng','Dùng làm gì (bán hàng, để xe, kho, phòng ngủ, thờ cúng…)'],TANG.map(t=>[t,'']),440,true));
    body.push(para('',{after:60}),kv(m.r2));
  }
}
body.push(tieuDe('6. PHƯƠNG TIỆN PHÒNG CHÁY, CHỮA CHÁY ĐANG CÓ'),
  loiDan('Ghi số lượng vào loại đang có, loại không có thì để trống. Dòng trống cuối để ghi loại khác.'),
  bang([700,4300,1300,W-6300],['STT','Loại phương tiện','Số lượng','Để ở đâu'],PT.map((t,i)=>[i+1,t,'','']),390));
body.push(tieuDe('7. NGƯỜI THAM GIA CHỮA CHÁY TẠI CHỖ'),
  loiDan('Người thường có mặt ở cơ sở. Người thứ nhất là người chỉ huy khi có cháy (thường là chủ cơ sở).'),
  bang([700,3900,2500,W-7100],['STT','Họ và tên','Chủ, người nhà hay nhân viên','Số điện thoại'],[1,2,3,4].map(i=>[i,'','','']),520,true));
body.push(tieuDe('8. GHI CHÚ THÊM'),loiDan('Những điều anh/chị muốn báo thêm cho cán bộ.'),
  table([W],[row([cell(para(''),W,{va:VerticalAlign.TOP})],1600)]));
/* chữ ký */
const kyCol=[3800,W-3800];
body.push(para('',{after:120}),table(kyCol,[row([cell(para(''),kyCol[0],{borders:NOB}),cell([
  para([run('……………, ngày …… tháng …… năm 20……',{italics:true})],{align:AlignmentType.CENTER}),
  para([run('NGƯỜI KHAI',{bold:true})],{align:AlignmentType.CENTER,before:60}),
  para([run('(Ký, ghi rõ họ tên)',{italics:true,size:SZN})],{align:AlignmentType.CENTER}),
  para('',{after:900})],kyCol[1],{borders:NOB,va:VerticalAlign.TOP})],400)]));
body.push(para([run('Thông tin chỉ dùng để lập hồ sơ phòng cháy, chữa cháy của cơ sở.',{italics:true,size:SZN})],{before:120}));

const doc=new Document({
  creator:'Hồ sơ PCCC',title:'Phiếu thông tin cơ sở',
  styles:{default:{document:{run:{font:FONT,size:SZ}}}},
  sections:[{properties:{page:{size:{width:11906,height:16838},margin:{top:1134,bottom:1134,left:1134,right:1134,footer:500}}},
    footers:{default:new Footer({children:[new Paragraph({alignment:AlignmentType.CENTER,children:[
      new TextRun({children:['Trang ',PageNumber.CURRENT,'/',PageNumber.TOTAL_PAGES],font:FONT,size:20,color:'666666'})]})]})},
    children:body}]
});
if(require.main===module)Packer.toBuffer(doc).then(b=>{fs.writeFileSync(OUT,b);console.log('Đã tạo',OUT,Math.round(b.length/1024)+' KB');
  console.log('Nhớ chạy: node cong-cu/kiem-tra-dong-bo.js --chep  (chép phiếu Word mới vào phần mềm, kiểm tra nút Nhập file còn đọc đủ các mục)')});
/* danh sách nhãn: cho kiểm thử "Dán nhanh" và cho kiem-tra-dong-bo.js so với bảng đọc phiếu Word (WORD_MUC) của phần mềm */
module.exports={MUC,PT,TANG};
