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
    /* ghi đè các mục: đối tượng (giap, cd, nv…) thì gộp từng khóa, mảng và giá trị thường thì thay hẳn */
    for(const[k,v]of Object.entries(phieu.cs||{})){
      if(!(k in c))warn.push('Mục lạ trong "cs" (vẫn ghi vào): '+k);
      if(v&&typeof v==='object'&&!Array.isArray(v)&&c[k]&&typeof c[k]==='object'&&!Array.isArray(c[k]))Object.assign(c[k],v);else c[k]=v;
    }
    if(!has(c.nganhNghe))c.nganhNghe=(LOAI[c.loaiHinh]||{}).nn||'';
    if(!has(c.chatChay))c.chatChay=(LOAI[c.loaiHinh]||{}).chat||'';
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
    (sd.doi||[]).forEach((q,i)=>{
      const {tim,thu,...set}=q;toXY(set);const hit=c.obj.filter(o=>match(o,tim||{}));
      const pick=thu==null?hit:hit.slice(thu,thu+1);
      if(!pick.length)warn.push(`soDo.doi[${i}]: không tìm thấy ký hiệu khớp ${JSON.stringify(tim)}${thu!=null?' thứ '+thu:''}`);
      pick.forEach(o=>Object.assign(o,set));
    });
    (sd.them||[]).forEach((q,i)=>{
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
  const {chongLan:_c,...tom}=info;console.log(JSON.stringify(tom,null,1));
  if(info.chongLan.length)console.log('\nKÝ HIỆU CHỒNG LÊN NHAU (dời lại trong phiếu):\n- '+info.chongLan.join('\n- '));
  if(res.warn.length)console.log('\nCẢNH BÁO TỪ PHIẾU:\n- '+res.warn.join('\n- '));
  if(errs.length){console.log('\nLỖI TRANG:\n- '+errs.join('\n- '));process.exitCode=1}
})().catch(e=>{console.error('LỖI:',e.message);process.exit(1)});
