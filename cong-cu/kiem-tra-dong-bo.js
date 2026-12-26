#!/usr/bin/env node
/* Kiểm tra khối dùng chung PHIEU (giữa "<<PHIEU-CHUNG" và "PHIEU-CHUNG>>") có y hệt nhau ở
   phieu-thong-tin.html và phuong-an-pccc.html, danh mục loại hình LOAI của phần mềm khớp với khối đó,
   và phiếu Word nhúng trong phần mềm (PHIEU_WORD, nút "Gửi phiếu cho cơ sở") giống tệp Phieu-thong-tin-co-so.docx.

   Cách chạy:  node cong-cu/kiem-tra-dong-bo.js          (chỉ kiểm tra)
               node cong-cu/kiem-tra-dong-bo.js --chep   (chép khối từ phiếu và tệp Word vào phần mềm rồi kiểm tra)

   Thoát với mã 1 nếu có chỗ lệch. */
'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm');
const GOC=path.resolve(__dirname,'..');
const F_PHIEU=path.join(GOC,'phieu-thong-tin.html'),F_APP=path.join(GOC,'phuong-an-pccc.html'),F_WORD=path.join(GOC,'Phieu-thong-tin-co-so.docx');
const W_DAU="const PHIEU_WORD='",W_CUOI="';\n/* PHIEU-WORD>> */";
const DAU='/* <<PHIEU-CHUNG',CUOI='/* PHIEU-CHUNG>> */';
function khoi(s,ten){
  const a=s.indexOf(DAU),b=s.indexOf(CUOI);
  if(a<0||b<a)throw new Error('Không thấy khối PHIEU-CHUNG trong '+ten);
  if(s.indexOf(DAU,a+1)>=0)throw new Error('Có hơn một khối PHIEU-CHUNG trong '+ten);
  return {a,b:b+CUOI.length,text:s.slice(a,b+CUOI.length)};
}
let phieu=fs.readFileSync(F_PHIEU,'utf8'),app=fs.readFileSync(F_APP,'utf8');
const kp=khoi(phieu,'phieu-thong-tin.html');
if(process.argv.includes('--chep')){
  const ka=khoi(app,'phuong-an-pccc.html');
  app=app.slice(0,ka.a)+kp.text+app.slice(ka.b);fs.writeFileSync(F_APP,app);
  console.log('Đã chép khối PHIEU-CHUNG từ phiếu sang phần mềm.');
}
/* phiếu Word nhúng trong phần mềm */
const word=fs.readFileSync(F_WORD).toString('base64');
function viTriWord(s){const a=s.indexOf(W_DAU),b=s.indexOf(W_CUOI);if(a<0||b<a)throw new Error('Không thấy PHIEU_WORD trong phuong-an-pccc.html');return{a:a+W_DAU.length,b}}
if(process.argv.includes('--chep')){const w=viTriWord(app);if(app.slice(w.a,w.b)!==word){app=app.slice(0,w.a)+word+app.slice(w.b);fs.writeFileSync(F_APP,app);console.log('Đã chép phiếu Word vào phần mềm.')}}
const ka=khoi(app,'phuong-an-pccc.html');
let loi=0;
{const w=viTriWord(app);if(app.slice(w.a,w.b)!==word){loi++;console.log('LỆCH: phiếu Word nhúng trong phần mềm khác tệp Phieu-thong-tin-co-so.docx (chạy lại với --chep).')}else console.log('Phiếu Word nhúng trong phần mềm: giống tệp gốc ('+Math.round(word.length/1024)+' KB).')}
if(kp.text!==ka.text){
  loi++;const x=kp.text.split('\n'),y=ka.text.split('\n');let i=0;while(i<x.length&&x[i]===y[i])i++;
  console.log('LỆCH: khối PHIEU-CHUNG khác nhau từ dòng '+(i+1)+' của khối:\n  phiếu:     '+(x[i]||'(hết)').slice(0,160)+'\n  phần mềm:  '+(y[i]||'(hết)').slice(0,160));
}else console.log('Khối PHIEU-CHUNG: hai tệp giống nhau ('+kp.text.split('\n').length+' dòng).');
/* LOAI của phần mềm (khai báo đầu tiên, ngoài khối) so với LOAI trong khối */
function layLOAI(s){
  const a=s.indexOf('const LOAI={');if(a<0)throw new Error('Không thấy LOAI của phần mềm');
  let i=s.indexOf('{',a),sau=0,q=null;
  for(let j=i;j<s.length;j++){const c=s[j];
    if(q){if(c==='\\'){j++;continue}if(c===q)q=null;continue}
    if(c==="'"||c==='"'||c==='`'){q=c;continue}
    if(c==='{')sau++;else if(c==='}'&&--sau===0)return vm.runInNewContext('('+s.slice(i,j+1)+')');
  }
  throw new Error('LOAI của phần mềm không đóng ngoặc');
}
const ngoai=layLOAI(app.slice(0,ka.a))||{};
const ctx={Blob:class{},Response:class{},TextEncoder,TextDecoder,console};
const P=vm.runInNewContext(kp.text+';PHIEU',ctx);
for(const [ten,L] of Object.entries(P.LOAI)){
  const A=ngoai[ten];if(!A){loi++;console.log('LỆCH: loại hình "'+ten+'" có trong phiếu nhưng phần mềm không có');continue}
  for(const k of ['nn','kd','chat','xang','kho','vp'])if((L[k]||'')!==(A[k]||'')){loi++;console.log(`LỆCH: LOAI["${ten}"].${k} khác nhau`)}
}
for(const ten of Object.keys(ngoai))if(!P.LOAI[ten]){loi++;console.log('LỆCH: loại hình "'+ten+'" có trong phần mềm nhưng phiếu không có')}
if(!loi)console.log('Danh mục loại hình: khớp ('+Object.keys(P.LOAI).length+' loại).');
/* nhãn phiếu Word (tao-phieu-word.js) so với bảng đọc phiếu Word của phần mềm (WORD_MUC, WORD_TANG) và tên phương tiện (PHIEU.PTL) */
{const W=require('./tao-phieu-word.js');let l0=loi;
  const a=app.indexOf('const WORD_MUC={'),b=app.indexOf('\n};',a);if(a<0||b<0){loi++;console.log('LỆCH: không thấy WORD_MUC trong phần mềm')}
  else{const coMuc=new Set([...app.slice(a,b).matchAll(/^ '([^']+)':/gm)].map(m=>m[1])),nhan=W.MUC.flatMap(m=>[...m.r,...(m.r2||[])].map(r=>r[0]));
    for(const t of nhan)if(!coMuc.has(t)){loi++;console.log('LỆCH: mục "'+t+'" của phiếu Word chưa có trong WORD_MUC của phần mềm')}
    for(const t of coMuc)if(!nhan.includes(t)){loi++;console.log('LỆCH: WORD_MUC có mục "'+t+'" nhưng phiếu Word không có')}}
  const mt=app.match(/const WORD_TANG=\{([^}]*)\}/),tg=mt?[...mt[1].matchAll(/'([^']+)':/g)].map(m=>m[1]):[];
  for(const t of W.TANG)if(!tg.includes(t)){loi++;console.log('LỆCH: tầng "'+t+'" của phiếu Word chưa có trong WORD_TANG')}
  const ptl=P.PTL.map(r=>r[3]);for(const t of W.PT.filter(Boolean))if(!ptl.includes(t)){loi++;console.log('LỆCH: phương tiện "'+t+'" của phiếu Word không có trong PHIEU.PTL')}
  if(loi===l0)console.log('Phiếu Word và phần đọc phiếu Word của phần mềm: khớp ('+W.MUC.flatMap(m=>[...m.r,...(m.r2||[])]).length+' mục, '+W.TANG.length+' tầng, '+W.PT.filter(Boolean).length+' phương tiện).');}
process.exit(loi?1:0);
