#!/usr/bin/env node
/* Tạo tệp sao lưu (.json) để bấm "Nhập file" trong phần mềm Hồ sơ PCCC (phuong-an-pccc.html),
   từ một PHIẾU mô tả cơ sở: thông tin, ảnh, vị trí thật của các ký hiệu trên sơ đồ.

   Cách chạy:  node cong-cu/tao-file-nhap.js <phieu.json> <thư-mục-kết-quả> [--pdf]

   Kết quả trong thư mục:
     saoluu_PCCC_<tên>_<ngày>.json  – tệp gửi cho người dùng để "Nhập file"
     sd_XX_<tên sơ đồ>.png         – ảnh xem trước từng sơ đồ (để soát trước khi gửi)
     tronbo.pdf                    – cả bộ hồ sơ (khi có --pdf)

   Tệp .json được thử nhập lại bằng đúng nút "Nhập file" của phần mềm trước khi vẽ ảnh xem trước,
   nên nếu công cụ chạy xong không báo lỗi thì người dùng nhập được.
   Mô tả phiếu: xem cong-cu/HUONG-DAN.md. */
const {chromium}=require('playwright');
const fs=require('fs'),path=require('path');
const APP=path.resolve(__dirname,'..','phuong-an-pccc.html');

const [,,PHIEU,OUT,...FLAG]=process.argv;
if(!PHIEU||!OUT){console.error('Cách dùng: node cong-cu/tao-file-nhap.js <phieu.json> <thư-mục-kết-quả> [--pdf]');process.exit(2)}
const phieu=JSON.parse(fs.readFileSync(PHIEU,'utf8'));
const BASE=path.dirname(path.resolve(PHIEU));
fs.mkdirSync(OUT,{recursive:true});

/* ảnh: đọc từ đĩa, gửi vào trang dưới dạng base64 để phần mềm tự thu nhỏ như khi người dùng chọn ảnh */
const MIME={'.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png','.webp':'image/webp','.gif':'image/gif','.bmp':'image/bmp'};
const readImg=p=>{if(!p)return null;const f=path.resolve(BASE,p);if(!fs.existsSync(f))throw new Error('Không thấy ảnh: '+f);
  const ext=path.extname(f).toLowerCase();if(!MIME[ext])throw new Error('Không đọc được loại ảnh này (dùng jpg, png, webp): '+f);
  return{b64:fs.readFileSync(f).toString('base64'),type:MIME[ext]}};
/* tepCoSo: cái cơ sở tự gửi qua "Phiếu thông tin cơ sở" (phieu-thong-tin.html) – dùng làm nền, giữ nguyên mã hồ sơ và ảnh.
   Nhận tệp .json, tệp chữ (.txt) chứa tin nhắn Zalo có mã PCCC1Z[…] / PCCC1J[…], và phiếu Word đã điền (.docx, đọc bằng
   docWord của phần mềm, giống nút "Nhập file"). */
function xmlWord(f){/* lấy word/document.xml trong tệp .docx */
  const zlib=require('zlib'),b=fs.readFileSync(path.resolve(BASE,f));let e=-1;
  for(let i=b.length-22;i>=Math.max(0,b.length-65557);i--)if(b.readUInt32LE(i)===0x06054b50){e=i;break}
  if(e<0)throw new Error(f+' không phải tệp Word .docx');
  let q=b.readUInt32LE(e+16);
  for(let k=0,n=b.readUInt16LE(e+10);k<n;k++){
    const met=b.readUInt16LE(q+10),csz=b.readUInt32LE(q+20),nl=b.readUInt16LE(q+28),xl=b.readUInt16LE(q+30),cl=b.readUInt16LE(q+32),off=b.readUInt32LE(q+42);
    if(b.toString('utf8',q+46,q+46+nl)==='word/document.xml'){const a=off+30+b.readUInt16LE(off+26)+b.readUInt16LE(off+28),d=b.subarray(a,a+csz);return (met===8?zlib.inflateRawSync(d):d).toString('utf8')}
    q+=46+nl+xl+cl;
  }
  throw new Error(f+' không có phần nội dung Word');
}
async function docCoSo(f){
  const txt=fs.readFileSync(path.resolve(BASE,f),'utf8');
  if(/PCCC1[ZJ]\s*\[/.test(txt)){
    const vm=require('vm'),h=fs.readFileSync(path.join(__dirname,'..','phieu-thong-tin.html'),'utf8');
    const a=h.indexOf('/* <<PHIEU-CHUNG'),b=h.indexOf('/* PHIEU-CHUNG>> */');if(a<0||b<a)throw new Error('Không thấy khối PHIEU-CHUNG trong phieu-thong-tin.html');
    const P=vm.runInNewContext(h.slice(a,b)+';PHIEU',{Blob,Response,TextEncoder,TextDecoder,CompressionStream,DecompressionStream});
    let j;try{j=await P.giaiMa(txt)}catch(e){throw new Error('Mã phiếu trong '+f+' bị '+({thieu:'thiếu đoạn cuối',sai:'sai ký tự',hong:'hỏng'}[e.ma]||'lỗi')+': chép lại đủ cả tin nhắn')}
    if(j&&j.f&&j.f.id)return P.toCS(P.moRong(j.f));
    if(j&&j.cs&&j.cs.id){delete j.cs._th;return j.cs}
    throw new Error('Mã trong '+f+' không phải phiếu thông tin cơ sở');
  }
  const j=JSON.parse(txt);return (Array.isArray(j)?j:(j.data||[j]))[0];
}
let GOC=null,GOC_XML=null;
const A=phieu.anh||{};
const anh={matTien:readImg(A.matTien),banDo:readImg(A.banDo),khac:(A.khac||[]).map(k=>typeof k==='string'?{img:readImg(k),cap:''}:{img:readImg(k.src),cap:k.cap||k.ghi||''})};

(async()=>{
  if(phieu.tepCoSo&&/\.docx$/i.test(phieu.tepCoSo))GOC_XML=xmlWord(phieu.tepCoSo);/* đọc trong trang, bằng docWord của phần mềm */
  else if(phieu.tepCoSo){GOC=await docCoSo(phieu.tepCoSo);if(!(GOC&&GOC.id))throw new Error('Tệp cơ sở gửi không đúng dạng: '+phieu.tepCoSo)}
  const b=await chromium.launch();
  const errs=[];
  const open=async()=>{const p=await b.newPage({viewport:{width:1500,height:1000},acceptDownloads:true});
    p.on('pageerror',e=>errs.push(e.message));p.on('dialog',d=>d.accept());/* nhập trùng: thay bản cũ */p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
    await p.goto('file://'+APP);await p.waitForFunction(()=>typeof blankCS==='function'&&document.readyState==='complete');
    await p.waitForTimeout(1200);/* chờ phần mềm mở xong kho dữ liệu */return p};

  /* ---------- 1. dựng hồ sơ trong phần mềm ---------- */
  const p=await open();
  const res=await p.evaluate(async({phieu,anh,goc,gocXml})=>{
    const warn=[];
    if(gocXml){const r=docWord(gocXml);if(!r.daDoc)throw new Error('Phiếu Word chưa điền mục nào');goc=PHIEU.toCS(r.x)}
    const c=goc?upgrade(goc):blankCS();ALL.push(c);cur=c;
    if(phieu.thongTin){const n=parsePaste(phieu.thongTin);if(!n)warn.push('Phần "thongTin" không nhận ra mục nào.')}
    if(!goc)cnNganh(c);/* công năng theo loại hình (phiếu của cơ sở thì đã tự có) */
    /* ghi đè các mục: đối tượng (giap, cd, nv…) thì gộp từng khóa, mảng và giá trị thường thì thay hẳn */
    for(const[k,v]of Object.entries(phieu.cs||{})){
      if(!(k in c))warn.push('Mục lạ trong "cs" (vẫn ghi vào): '+k);
      if(v&&typeof v==='object'&&!Array.isArray(v)&&c[k]&&typeof c[k]==='object'&&!Array.isArray(c[k]))Object.assign(c[k],v);else c[k]=v;
    }
    if(!('hangHoa' in (phieu.cs||{})))c.hangHoa=hhTheoLoai(c.loaiHinh,c.hangHoa);/* như khi chọn loại hình trong phần mềm */
    if(danhGia(c).pl2&&!laCo(c.nguyHiem)&&!('nguyHiem' in (phieu.cs||{})))c.nguyHiem='Có';/* thuộc Phụ lục II NĐ 105: PC07 quản lý */
    if(!has(c.nganhNghe))c.nganhNghe=(LOAI[c.loaiHinh]||{}).nn||'';
    if(!has(c.chatChay))c.chatChay=PHIEU.chatLoai(c.loaiHinh,c.nganhNghe);
    apNganh(c);/* tình huống, lưu ý, nguồn nhiệt theo ngành nghề – chỉ thay mục còn để mẫu (phiếu tự ghi "th" thì giữ) */
    /* ảnh */
    const toUrl=async im=>{if(!im)return null;const bin=atob(im.b64),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);return compress(new Blob([u],{type:im.type}))};
    if(anh.matTien||!goc)c.anh.matTien=await toUrl(anh.matTien);if(anh.banDo||!goc)c.anh.banDo=await toUrl(anh.banDo);
    if(!goc)c.anh.khac=[];for(const k of anh.khac)c.anh.khac.push({src:await toUrl(k.img),cap:k.cap});/* có tệp cơ sở gửi: ảnh mới thêm vào sau */
    /* sơ đồ: bắt đầu từ cách tự xếp của phần mềm, bỏ những gì phiếu yêu cầu bỏ, rồi thêm ký hiệu đặt theo vị trí thật */
    const sd=phieu.soDo||{},n=nFloors(c),R=num(c.rong)||4,D=num(c.dai)||16;
    c.obj=sd.tuDong===false?[]:defObj(c);c.objV=2;
    const match=(o,q)=>Object.entries(q).every(([k,v])=>Array.isArray(v)?v.includes(o[k]):o[k]===v);
    for(const q of sd.bo||[])c.obj=c.obj.filter(o=>!match(o,q));
    const PT=new Set(['bc','bco2','bnuoc','binh','exit','den','nq','tn','hong','bom','langA','langB','vA','vB','bachac','nguoi']);
    const RND=x=>+(+x).toFixed(4);
    const toXY=o=>{if(o.sau!=null){o.x=RND(num(o.sau)/D);delete o.sau}if(o.trai!=null){o.y=RND(num(o.trai)/R);delete o.trai}};
    /* dời / sửa ký hiệu do phần mềm tự xếp: {"tim":{điều kiện}, "thu":thứ tự (0 = cái đầu, bỏ trống = tất cả), rồi các mục cần đặt lại} */
    const daDoi=new Set();/* ký hiệu phiếu đã dời tay: giữ nguyên chỗ */
    (sd.doi||[]).forEach((q,i)=>{
      const {tim,thu,...set}=q;toXY(set);const hit=c.obj.filter(o=>match(o,tim||{}));
      const pick=thu==null?hit:hit.slice(thu,thu+1);
      if(!pick.length)warn.push(`soDo.doi[${i}]: không tìm thấy ký hiệu khớp ${JSON.stringify(tim)}${thu!=null?' thứ '+thu:''}`);
      pick.forEach(o=>{Object.assign(o,set);daDoi.add(o)});
    });
    /* nhà trọ, nhà nhiều phòng: tự xếp phòng, cửa, WC, ban công, cầu thang, chỗ để xe, lối thoát nạn, bình chữa cháy (xem HUONG-DAN.md, mục "Nhà trọ") */
    const gen=[];
    if(sd.phongTro){
      const T=sd.phongTro,HL=T.hanhLang||{trai:0,rong:1.2},hl0=num(HL.trai),hl1=hl0+(num(HL.rong)||1.2),hlM=(hl0+hl1)/2;
      const hlTu=HL.tu!=null?num(HL.tu):0,hlDen=HL.den!=null?num(HL.den):D;
      const benMD=hl0>=R-hl1?'trai':'phai';/* dãy phòng nằm phía rộng hơn của hành lang */
      const day=b=>b==='trai'?[0,hl0]:[hl1,R];
      const tangs=[];(T.tang||[]).forEach(t=>[].concat(t.f).forEach(f=>tangs.push({...t,f:Math.round(num(f))})));
      const phu=new Set(tangs.map(t=>t.f));
      c.obj=c.obj.filter(o=>!(phu.has(o.f)&&(o.L==='b'||o.L==='p')));/* bỏ mặt bằng tự xếp kiểu nhà phố ở các tầng này */
      for(const t of tangs){
        const f=t.f,G=o=>gen.push({f,...o});
        const st=t.thang===false?null:(t.thang||T.thang);
        const bc=num(t.banCong);
        if(bc>0){G({t:'phong',sau:bc/2,trai:R/2,w:bc,h:R,l:t.tenBanCong||'BAN CÔNG'});if(t.cuaBanCong!==false)G({t:'cua',sau:bc,trai:+(hl0<0.05?hl1-0.45:hl0+0.45).toFixed(2),r:hl0<0.05?180:0})}
        if(st){const s0=num(st.sau),sd2=num(st.dai)||2.5,t0=num(st.trai),tr=num(st.rong)||2.4;
          G({t:'thang',sau:s0+sd2/2,trai:t0+tr/2,w:sd2,h:tr});
          const [b0,b1]=day(st.ben||benMD),gA=t0-b0,gB=b1-(t0+tr);
          const lt=gA>=gB&&gA>=0.8?(t0-gA/2):gB>=0.8?(t0+tr+gB/2):(t0+tr/2);
          G({t:'chu',sau:s0+sd2/2,trai:+lt.toFixed(2),l:st.nhan||'CẦU THANG',fs:13})}
        for(const p of t.phong||[]){
          const q=Array.isArray(p)?{l:p[0],tu:p[1],den:p[2],ben:p[3]}:p;
          const ben=q.ben||benMD,[b0,b1]=day(ben),tu=num(q.tu),den=num(q.den),l=String(q.l||'PHÒNG').replace('{f}',f).replace('{lau}',f-1);
          G({t:'phong',sau:(tu+den)/2,trai:(b0+b1)/2,w:den-tu,h:b1-b0,l});
          if(q.cua!==false)G({t:'cua',sau:tu+(num(q.cua)||0.6),trai:ben==='phai'?hl1:hl0,r:ben==='phai'?90:270});
          if(q.wc??t.wc){const xa=ben==='phai'?b1-0.65:b0+0.65;G({t:'phong',sau:den-0.75,trai:xa,w:1.3,h:1.2,l:'WC'})}
        }
        if(t.xe){const[a,b]=t.xe.map(num),so=num(t.soXe)||99;let k=0;
          for(let s=a+1.4;s<=b-0.9&&k<so;s+=2.4)for(let y=0.6;y<=R-0.5&&k<so;y+=0.9){if(Math.abs(y-hlM)<0.75)continue;/* chừa lối đi dọc hành lang */G({t:'xemay',sau:+s.toFixed(2),trai:+y.toFixed(2),r:0});k++}
          G({t:'chu',sau:(a+b)/2,trai:R/2,l:t.tenXe||'KHU ĐỂ XE MÁY',fs:15})}
        /* mũi tên thoát nạn dọc hành lang: tầng trệt chạy ra cửa trước, tầng lầu chạy về cầu thang */
        const sc=st?num(st.sau)+(num(st.dai)||2.5)/2:0,sh=st?(num(st.dai)||2.5)/2+1.2:0;
        if(t.thoatNan!==false)for(let s=Math.max(hlTu,bc)+1.8;s<=hlDen-1.2;s+=3.6){
          if(f>1&&st&&Math.abs(s-sc)<sh)continue;
          const veBC=t.thoatBanCong&&bc>0&&s<(bc+sc)/2;/* lối thoát khẩn cấp ra ban công (có ô cửa mở được trên lồng sắt, thang) */
          G({t:'tn',sau:+s.toFixed(2),trai:+hlM.toFixed(2),r:f===1||!st||s>sc||veBC?180:0})}
        c.obj.filter(o=>o.f===f&&o.L==='c'&&o.t==='tn').forEach(o=>{o.y=+(hlM/R).toFixed(4);o.x=+((f>1&&st?Math.max(bc+0.8,num(st.sau)-1.6):Math.max(bc,hlTu)+1.6)/D).toFixed(4);o.r=f>1&&st?0:180});/* mũi tên tình huống tai nạn: đặt vào hành lang */
        {const dc=c.obj.filter(o=>o.f===f&&o.L==='c'&&['cang','tuicc','bua','xabeng','kim'].includes(o.t)),sau0=st?num(st.sau)+(num(st.dai)||2.5)+0.8:Math.max(bc,hlTu)+1;
         const lui=sau0+dc.length*1.0>hlDen-0.3;/* hành lang sau cầu thang ngắn quá thì xếp phía trước cầu thang */
         dc.forEach((o,i)=>{const sv=lui?Math.max(bc,hlTu)+0.7+i*0.9:sau0+i*1.0;o.x=+(sv/D).toFixed(4);o.y=+(hlM/R).toFixed(4)})}/* dụng cụ cứu nạn xếp dọc hành lang */
        const sat=hl0<0.05?hl0+0.25:hl1>R-0.05?hl1-0.25:hlM;/* sát tường bên hành lang */
        const truoc=st?Math.max(0.5,num(st.sau)-0.4):hlTu+1;
        const viTri=(v,i)=>Array.isArray(v)?{sau:v[0],trai:v[1]}:{sau:i?bc+0.6:truoc,trai:i?Math.min(R-0.3,sat+0.9):sat};
        const dat=(tt,v)=>{if(Array.isArray(v)&&Array.isArray(v[0]))v.forEach(x=>G({t:tt,...viTri(x)}));else for(let i=0;i<Math.round(num(v));i++)G({t:tt,...viTri(null,i)})};
        if(t.binh)dat('bc',t.binh);
        if(t.den){const a=Math.max(hlTu,bc),n2=Math.round(num(t.den))||1;dat('den',Array.isArray(t.den)?t.den:Array.from({length:n2},(_,i)=>[+(a+(hlDen-a)*(i+0.6)/(n2+0.2)).toFixed(2),hlM]))}
      }
    }
    [...gen,...(sd.them||[])].forEach((q,i)=>{
      const o={...q};const tag=`soDo.them[${i}] (${q.t})`;
      if(!SYM[o.t]){warn.push(tag+': không có ký hiệu này – bỏ qua');return}
      o.f=Math.round(num(o.f))||1;if(o.f>n){warn.push(`${tag}: tầng ${o.f} nhưng cơ sở chỉ có ${n} tầng – bỏ qua`);return}
      o.L=o.L||(PT.has(o.t)?'p':'b');
      toXY(o);
      if(o.x==null||o.y==null){warn.push(tag+': thiếu vị trí (sau/trai hoặc x/y) – bỏ qua');return}
      if(RECT[o.t]&&(o.w==null||o.h==null))warn.push(tag+': hình chữ nhật nên có w (theo chiều sâu, m) và h (theo chiều ngang, m)');
      if(o.x<-.1||o.x>1.1||o.y<-.1||o.y>1.1)warn.push(`${tag}: nằm ngoài nhà (x=${o.x}, y=${o.y})`);
      c.obj.push(o);
    });
    /* người chữa cháy của tình huống (phiếu không dời tay) bị đồ đạc đặt tay hoặc vùng cháy đè lên: tự dời quanh vùng cháy cho khỏi chồng */
    {const g=geo(c),SOLID=new Set(['ke','thang','be']);
     const box=o=>{const[x,y]=posOf(g,o);if(RECT[o.t]){const w=(num(o.w)||1)*g.sc,h=(num(o.h)||1)*g.scY;return[x-w/2,y-h/2,x+w/2,y+h/2]}if(o.t==='vc'){const r=vcR(g,o)*symK(g,o);return[x-r,y-r,x+r,y+r]}return symAABB(g,o)};
     const ar=b=>Math.max(0,b[2]-b[0])*Math.max(0,b[3]-b[1]),cat=(a,b)=>ar([Math.max(a[0],b[0]),Math.max(a[1],b[1]),Math.min(a[2],b[2]),Math.min(a[3],b[3])]);
     const de=n=>{const B=box(n);return c.obj.filter(o=>o!==n&&o.f===n.f&&(o.L==='b'||o.L==='p'||o.L===n.L)&&SYM[o.t]&&o.t!=='chu'&&o.t!=='tn'&&!(RECT[o.t]&&!SOLID.has(o.t))).reduce((m,o)=>{const b=box(o);return Math.max(m,cat(B,b)/(Math.min(ar(B),ar(b))||1))},0)};
     c.obj.filter(o=>o.t==='nguoi'&&/^h\d$/.test(o.L||'')&&!daDoi.has(o)).forEach(n=>{
       if(de(n)<=.1)return;const v=c.obj.find(o=>o.t==='vc'&&o.L===n.L&&o.f===n.f);if(!v)return;
       const C=[[-.13,.33],[-.13,-.33],[.13,.33],[.13,-.33],[-.2,.15],[.2,-.15],[-.25,0],[.25,0],[0,.42],[0,-.42],[-.3,.3],[.3,-.3],[-.3,-.3],[.3,.3]]
         .map(([dx,dy])=>[Math.max(.05,Math.min(.95,num(v.x)+dx)),Math.max(.08,Math.min(.86,num(v.y)+dy))]);
       const x0=n.x,y0=n.y;let best=null;
       for(const[x,y]of C){n.x=+x.toFixed(4);n.y=+y.toFixed(4);const d=de(n);if(!best||d<best[2])best=[n.x,n.y,d];if(d<=.05)break}
       if(best[2]<de({...n,x:x0,y:y0})){n.x=best[0];n.y=best[1];warn.push(`Đã tự dời người chữa cháy của tình huống ${+n.L.slice(1)+1} cho khỏi chồng lên ký hiệu khác.`)}else{n.x=x0;n.y=y0}
     })}
    c.updated=Date.now();
    const out={app:'hoso_pccc',v:2,data:[c]};
    const name=`saoluu_PCCC_${(c.ten||'co_so').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D').replace(/[^A-Za-z0-9]+/g,'_')}_${new Date().toISOString().slice(0,10)}.json`;
    return{json:JSON.stringify(out),name,warn};
  },{phieu,anh,goc:GOC,gocXml:GOC_XML});
  await p.close();
  const file=path.join(OUT,res.name);fs.writeFileSync(file,res.json);
  /* giữ cố định mã hồ sơ trong phiếu: lần sau sửa phiếu và tạo lại thì "Nhập file" sẽ THAY cơ sở cũ, không sinh bản trùng */
  if(!(phieu.cs&&phieu.cs.id)){const id=JSON.parse(res.json).data[0].id;phieu.cs={id,...(phieu.cs||{})};
    fs.writeFileSync(PHIEU,JSON.stringify(phieu,null,1));console.log('Đã ghi mã hồ sơ vào phiếu (cs.id = '+id+').')}

  /* ---------- 2. thử "Nhập file" đúng như người dùng làm, trên một trang mới ---------- */
  const q=await open();
  await q.evaluate(()=>{
    /* tìm ký hiệu che lấp nhau trên từng sơ đồ (đúng như khi phần mềm vẽ) – soát kỹ trước khi gửi */
    window.chongLan=cs=>{
      const SOLID=new Set(['ke','thang','be']),AREA=new Set(['vc','sapdo']),out=[],seen=new Set();
      const nm=o=>SYM[o.t].n+(o.l?' "'+o.l+'"':'')+(o.L==='b'||o.L==='p'?'':o.L==='c'?' [tai nạn]':' [tình huống '+(+o.L.slice(1)+1)+']');
      const g=geo(cs);
      const box=o=>{const[x,y]=posOf(g,o);
        if(RECT[o.t]){const w=(num(o.w)||1)*g.sc,h=(num(o.h)||1)*g.scY;return[x-w/2,y-h/2,x+w/2,y+h/2]}
        if(o.t==='vc'){const r=vcR(g,o)*symK(g,o);return[x-r,y-r,x+r,y+r]}
        return symAABB(g,o)};
      const area=b=>Math.max(0,b[2]-b[0])*Math.max(0,b[3]-b[1]);
      const inter=(a,b)=>area([Math.max(a[0],b[0]),Math.max(a[1],b[1]),Math.min(a[2],b[2]),Math.min(a[3],b[3])]);
      for(const d of diagList(cs)){
        const it=cs.obj.map((o,i)=>({o,i})).filter(({o})=>SYM[o.t]&&visible(d,o)&&o.t!=='chu'&&o.t!=='tn'&&!(RECT[o.t]&&!SOLID.has(o.t)));
        it.forEach(e=>e.b=box(e.o));
        for(let a=0;a<it.length;a++)for(let b=a+1;b<it.length;b++){
          const A=it[a],B=it[b],sa=SOLID.has(A.o.t),sb=SOLID.has(B.o.t),fa=AREA.has(A.o.t),fb=AREA.has(B.o.t);
          if((sa&&sb)||(sa&&fb)||(sb&&fa))continue;
          if((fa&&SYM[B.o.t].real)||(fb&&SYM[A.o.t].real))continue;/* đám cháy, sập đổ trùm lên đồ đạc là bình thường */
          const k=A.i+'-'+B.i;if(seen.has(k))continue;
          const I=inter(A.b,B.b);if(!I)continue;
          const small=sa?area(B.b):sb?area(A.b):Math.min(area(A.b),area(B.b));
          if(I>small*(sa||sb?.4:.25)){seen.add(k);out.push(`${d.name}: ${nm(A.o)} chồng lên ${nm(B.o)} (${Math.round(100*I/small)}%)`)}
        }
      }
      return out};
  });
  await q.setInputFiles('#fImport',file);
  await q.waitForFunction(()=>ALL.length>0,null,{timeout:15000});
  const info=await q.evaluate(()=>{cur=ALL[0];renderAll();
    const L=diagList(cur);
    return{ten:cur.ten,diaChi:fullAddr(cur),tang:floors(cur),kt:cur.rong+' x '+cur.dai+' m',huong:cur.huong,
      anh:(cur.anh.matTien?1:0)+(cur.anh.banDo?1:0)+cur.anh.khac.length,soKyHieu:cur.obj.length,
      soDo:L.map(d=>d.name),canhBao:lintCS(cur),chongLan:chongLan(cur)}});
  /* ---------- soát hồ sơ: đọc lại toàn bộ chữ in ra và đối chiếu với sơ đồ (xem HUONG-DAN.md, mục "Soát hồ sơ trước khi gửi") ---------- */
  info.soat=await q.evaluate(()=>{const c=cur,E=[],W=[];
    const div=document.createElement('div');div.innerHTML=buildHS(c)+buildPA(c);
    const ps=[...div.querySelectorAll('p,li,td')].filter(e=>!e.querySelector('p,td,table,li')).map(e=>e.textContent.replace(/\s+/g,' ').trim()).filter(Boolean);
    const txt=ps.join('\n'),N=norm(txt),cut=s=>s.length>90?s.slice(0,90)+'…':s;
    /* 1. thông tin cá nhân không được in: số định danh (12 số), email */
    for(const m of new Set([...txt.matchAll(/(?<!\d)\d{12}(?!\d)/g)].map(m=>m[0])))E.push(`Có dãy 12 chữ số (giống số định danh, CCCD): ${m}`);
    for(const m of new Set([...txt.matchAll(/[\w.+-]+@[\w-]+\.[\w.]+/g)].map(m=>m[0])))E.push(`Có địa chỉ email: ${m}`);
    /* 2. chữ lỗi của chương trình */
    for(const w of ['undefined','NaN','[object','null'])if(new RegExp('(^|[^A-Za-z])'+w.replace('[','\\[')+'([^A-Za-z]|$)').test(txt))E.push(`Có chữ lỗi "${w}" trong hồ sơ`);
    /* 3. câu lặp lại trong cùng một đoạn */
    for(const p of ps){const seen=new Set();for(const s of p.split(/(?<=[.;:])\s+/).map(s=>s.replace(/^[-+]\s*/,'').trim()).filter(s=>s.length>=30)){if(seen.has(s))W.push(`Câu lặp lại trong cùng đoạn: "${cut(s)}"`);seen.add(s)}}
    /* 4. chữ không hợp với cơ sở (ngành khác, chỗ ở, gas, thang máy, tầng hầm) */
    const kN=PHIEU.nganhKey(c.loaiHinh,c.nganhNghe),dl=norm(JSON.stringify({a:c.congNang,b:c.cauThang,d:c.nguonNhiet,e:c.chatChay,f:c.th,g:c.cn,h:c.ghiChu}));
    const tim=(re,s)=>{const p=ps.find(p=>re.test(norm(p)));if(p)W.push(`${s}: "${cut(p)}"`)};
    if(!coNguoiO(c))tim(/dang ngu\b|phong ngu\b|ngu lai\b|chan man\b/,'Có chữ về người ngủ, phòng ngủ nhưng cơ sở không có người ở lại');
    if(!coGas(c))tim(/binh gas|bep gas/,'Có chữ về gas nhưng cơ sở không dùng gas');
    if(!/\bbep\b|nau an|dun nau/.test(dl)&&!(c.hangHoa==='anuong'&&!/spa|toc|lam dep/.test(norm(c.loaiHinh||''))))tim(/dau mo|may hut khoi|ong thoat khoi/,'Có chữ về dầu mỡ, máy hút khói nhưng cơ sở không nấu ăn');
    if(kN==='Spa, chăm sóc da'){const p=ps.find(p=>/tóc/i.test(p));if(p)W.push(`Spa chăm sóc da mà có chữ "tóc": "${cut(p)}"`)}
    if(!/thang may/.test(dl))tim(/thang may/,'Có chữ về thang máy, kiểm tra cơ sở có thang máy không');
    if(!/ham/.test(norm(floors(c).join(' '))))tim(/tang ham/,'Có chữ về tầng hầm nhưng cơ sở không có tầng hầm');
    /* 5. số phương tiện ở bảng thống kê so với ký hiệu trên sơ đồ tổng mặt bằng */
    const pt=(c.pt||[]).filter(r=>has(r.ten)&&num(r.sl)>0),sl=re=>pt.filter(r=>re.test(norm(r.ten))).reduce((a,r)=>a+Math.round(num(r.sl)),0);
    const kh=ts=>c.obj.filter(o=>ts.includes(o.t)&&(o.L==='p'||o.L==='b'||!o.L)).length;
    for(const[ten,a,b]of[['Bình chữa cháy',sl(/^binh|binh (bot|co2|khi|chua chay)/),kh(['bc','bco2','bnuoc','binh'])],['Nội quy, tiêu lệnh',Math.max(sl(/noi quy/),sl(/tieu lenh/)),kh(['nq'])],['Đèn chỉ dẫn thoát nạn (EXIT)',sl(/den chi dan|chi dan thoat nan|exit|den thoat nan/),kh(['exit'])],['Đèn chiếu sáng sự cố',sl(/su co/),kh(['den'])],['Họng nước chữa cháy',sl(/hong nuoc|tu chua chay/),kh(['hong'])]])
      if(a!==b)W.push(`${ten}: bảng thống kê ghi ${a}, sơ đồ tổng mặt bằng vẽ ${b} ký hiệu`);
    /* 6. tình huống cháy: tầng, giờ, số người, diện tích, đám cháy trên sơ đồ */
    const nT=nFloors(c),S=num(c.rong)*num(c.dai);
    (c.th||[]).forEach((t,j)=>{const n=Math.round(num(t.soNguoi))||0,f=t.tang||1,TH=`Tình huống cháy ${j+1}`;
      if(f>nT)E.push(`${TH} ghi tầng ${f}, nhà chỉ có ${nT} tầng`);
      if(laDem(t)&&n>0&&!coNguoiO(c))W.push(`${TH} xảy ra ngoài giờ mà có ${n} người, trong khi cơ sở không có người ở lại`);
      if(!laDem(t)&&has(t.soNguoi)&&!n)W.push(`${TH} xảy ra trong giờ làm việc mà ghi 0 người`);
      if(S>0&&num(t.dienTich)>S)E.push(`${TH}: diện tích cháy ${t.dienTich} m² lớn hơn diện tích một sàn ${Math.round(S)} m²`);
      if(!c.obj.some(o=>o.L==='h'+j&&o.t==='vc'&&(o.f||1)===f))E.push(`Sơ đồ ${TH.toLowerCase()} chưa có đám cháy ở ${(floors(c)[f-1]||'tầng '+f).toLowerCase()}`)});
    if(c.th&&c.th.length&&!c.th.some(t=>laDem(t)))W.push('Chưa có tình huống cháy ngoài giờ làm việc (NĐ 105/2025 yêu cầu cả trong và ngoài giờ)');
    if(c.cnch&&(c.cnch.tang||1)>nT)E.push(`Tình huống tai nạn, sự cố ghi tầng ${c.cnch.tang}, nhà chỉ có ${nT} tầng`);
    /* 7. ký hiệu bên trong nhà mà vẽ ra ngoài khung nhà */
    for(const o of c.obj)if(['bc','bco2','bnuoc','binh','exit','den','nq','hong','vc','nguoi','nannhan','sapdo'].includes(o.t)&&(o.x<-0.01||o.x>1.01||o.y<-0.01||o.y>1.01))W.push(`Ký hiệu ${o.t} (lớp ${o.L||'?'}, tầng ${o.f||1}) nằm ngoài khung nhà`);
    /* 8. chỗ chấm "……" do thiếu thông tin cơ sở (không tính chỗ để trống theo mẫu để ghi tay) */
    const {dem}=timTrong(c),thieu=[];for(const[k,n]of dem)if(!GHI_TAY.has(k))thieu.push(`${nhanTrong(k)||k} (${n} chỗ)`);
    for(const[k,l]of MISS)if(!has(getP(c,k)))thieu.push(l);
    if(thieu.length)W.push('Còn thiếu thông tin, in ra chỗ chấm: '+thieu.join('; '));
    return {E:[...new Set(E)],W:[...new Set(W)],doan:ps.length}});
  /* ---------- 3. ảnh xem trước từng sơ đồ ---------- */
  const shots=await q.evaluate(()=>diagList(cur).map(d=>d.name));
  await q.setViewportSize({width:1414,height:960});
  for(let i=0;i<shots.length;i++){
    await q.evaluate(i=>{let h=document.getElementById('_xem');if(!h){h=document.createElement('div');h.id='_xem';h.style.cssText='position:fixed;left:0;top:0;width:1414px;height:960px;z-index:99999;background:#fff';document.body.appendChild(h)}
      h.innerHTML=svgWrap(diagSVG(cur,diagList(cur)[i]),'width="1414" height="960"')},i);
    const nm=shots[i].normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/gi,'d').replace(/[^A-Za-z0-9]+/g,'_').slice(0,70);
    await (await q.$('#_xem')).screenshot({path:path.join(OUT,`sd_${String(i+1).padStart(2,'0')}_${nm}.png`)});
  }
  await q.evaluate(()=>{const h=document.getElementById('_xem');if(h)h.remove()});
  /* ---------- 4. cả bộ hồ sơ ra PDF (tùy chọn) ---------- */
  if(FLAG.includes('--pdf')){
    await q.setViewportSize({width:1500,height:1000});
    await q.click('[data-tab=doc]');await q.waitForTimeout(400);await q.click('[data-b=all]');await q.waitForTimeout(2500);
    info.soTrang=await q.evaluate(()=>document.querySelectorAll('#doc .page').length);
    await q.pdf({path:path.join(OUT,'tronbo.pdf'),preferCSSPageSize:true,printBackground:true});
  }
  await b.close();

  console.log('Tệp nhập:',file,`(${(fs.statSync(file).size/1024).toFixed(0)} KB)`);
  const {chongLan:_c,soat:S,...tom}=info;console.log(JSON.stringify(tom,null,1));
  const soatTxt=[`SOÁT HỒ SƠ (${S.doan} đoạn văn):`,S.E.length?'LỖI PHẢI SỬA:\n- '+S.E.join('\n- '):'Không có lỗi phải sửa.',S.W.length?'CẦN XEM LẠI:\n- '+S.W.join('\n- '):'Không có chỗ cần xem lại.'].join('\n');
  fs.writeFileSync(path.join(OUT,'soat.txt'),soatTxt+'\n');console.log('\n'+soatTxt);
  if(S.E.length)process.exitCode=1;
  if(info.chongLan.length)console.log('\nKÝ HIỆU CHỒNG LÊN NHAU (dời lại trong phiếu):\n- '+info.chongLan.join('\n- '));
  if(res.warn.length)console.log('\nCẢNH BÁO TỪ PHIẾU:\n- '+res.warn.join('\n- '));
  if(errs.length){console.log('\nLỖI TRANG:\n- '+errs.join('\n- '));process.exitCode=1}
})().catch(e=>{console.error('LỖI:',e.message);process.exit(1)});
