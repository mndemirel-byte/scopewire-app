/* Scopewire okuyucusu.
   Veri: data/index.json (tarih listesi, en yeni başta) ve data/YYYY-AA-GG.json (gün dosyası).
   Gün dosyaları ilk açıldıklarında yüklenir ve oturum boyunca bellekte tutulur. */

const SEC={S:"Son Dakika",G:"Stratejik Gelişmeler",R:"Söylentiler"};
const BOLUM={"son-dakika":"S","stratejik":"G","soylenti":"R"};
const ARSIV_SITESI="https://mndemirel-byte.github.io/ai-bulten/";

const $=id=>document.getElementById(id), root=document.documentElement;
const deck=$("deck");
const MODES=["newsprint","terminal","epaper","oled"];
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const p2=n=>String(n).padStart(2,"0");
const AY=["Ocak","Şubat","Mart","Nisan","Mayıs","Haziran","Temmuz","Ağustos","Eylül","Ekim","Kasım","Aralık"];
const GUN=["Pazar","Pazartesi","Salı","Çarşamba","Perşembe","Cuma","Cumartesi"];
function dmeta(id){const y=+id.slice(0,4),m=+id.slice(4,6),d=+id.slice(6);
  return{y,m,d,label:d+" "+AY[m-1]+" "+y,dow:GUN[new Date(Date.UTC(y,m-1,d)).getUTCDay()]}}

let DAYS=[];              // tarih listesi; items/radar/scope gün yüklenince dolar
let dayIx=0,page=0,total=0,quiet=false,req=0;
const pref={o:"auto",anim:"on"};

function store(k,v){try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}}

/* ---------- Veri ---------- */
async function getJSON(url){
  const r=await fetch(url,{cache:"no-cache"});
  if(!r.ok)throw new Error(url+" "+r.status);
  return r.json();
}
async function loadDay(i){
  const d=DAYS[i]; if(d.items)return d;
  const g=await getJSON("data/"+d.date+".json");
  d.scope=g.kapsam;
  d.items=g.maddeler.map(m=>({s:BOLUM[m.bolum]||"G",v:m.onayli?1:0,t:m.baslik,b:m.ozet,w:m.neden,c:m.cekince,k:m.kaynaklar.map(k=>[k.ad,k.url])}));
  d.radar=(g.radar||[]).map(r=>[r.metin,r.kaynak||""]);
  return d;
}

/* ---------- Posterler ---------- */
function poster(kind,d,n,inner,src){
  return `<section class="slide" aria-label="Poster ${n} / ${total}"><div class="frame"><article class="poster ${kind}">
    <header class="p-top"><span class="p-brand">Günlük Yapay Zeka Bülteni</span><span class="p-date">${d.label}</span><span class="p-pg">${p2(n)}/${p2(total)}</span></header>
    ${inner}<footer class="p-src">${src}</footer></article></div></section>`;
}
function render(){
  const d=DAYS[dayIx], hasR=d.radar.length>0; total=d.items.length+1+(hasR?1:0);
  let h=poster("cover",d,1,`<div class="p-main cover fit"><div class="c-head"><div class="c-mast">Günlük Yapay Zeka Bülteni</div>
    <div class="c-date">${d.label} · ${d.dow}</div><div class="c-scope">Kapsam: ${esc(d.scope)}</div></div>
    <ol class="c-list">${d.items.map((it,i)=>`<li><button type="button" data-go="${i+1}"><span class="c-n">${p2(i+1)}</span><span class="c-t">${esc(it.t)}</span></button></li>`).join("")}</ol></div>`,
    `<span>${d.items.length} haber${hasR?` · Radarda ${d.radar.length} kısa not`:""} · Bir habere dokunun, doğrudan posterine gidin</span>`);
  d.items.forEach((it,i)=>{
    const notes=(it.w?`<div class="p-why"><b>Neden önemli</b><p>${esc(it.w)}</p></div>`:"")+(it.c?`<div class="p-cav"><b>Çekince</b><p>${esc(it.c)}</p></div>`:"");
    h+=poster("item",d,i+2,`<div class="p-main item fit"><div class="p-kick"><span class="p-sec">${SEC[it.s]}</span><span class="p-no">${p2(i+1)}</span>
      <span class="p-ver" data-v="${it.v}">${it.v?"Teyitli":"Teyit yok"}</span></div>
      <h2 class="p-title">${esc(it.t)}</h2><ul class="p-sum${/^\p{L}/u.test(it.b[0])?" dc":""}">${it.b.map(x=>`<li>${esc(x)}</li>`).join("")}</ul><div class="p-notes">${notes}</div></div>`,
      `<span>Kaynak:</span>`+it.k.map(k=>`<a href="${esc(k[1])}" target="_blank" rel="noopener">${esc(k[0])}</a>`).join(""));
  });
  if(hasR)h+=poster("radar",d,total,`<div class="p-main radar fit"><div class="p-kick"><span class="p-sec">Radarda</span><span class="p-no">${p2(d.items.length+1)}</span></div>
    <h2 class="p-title">Kısa kısa</h2><ul class="p-sum">${d.radar.map(r=>`<li>${esc(r[0])}${r[1]?`<small>${esc(r[1])}</small>`:""}</li>`).join("")}</ul></div>`,
    `<span>Bülten otomatik hazırlanır. Yatırım tavsiyesi değildir.</span>`);
  deck.innerHTML=h;
  $("segs").innerHTML=Array.from({length:total},(_,i)=>`<button class="seg" type="button" data-go="${i}" aria-label="Poster ${i+1}"></button>`).join("");
  paintDays();
  size();
}
/* Yükleniyor ve hata durumları: deste yerine tek bir bilgi kartı */
function state(msg,retry){
  total=0;
  deck.innerHTML=`<section class="slide"><div class="state"><p>${esc(msg)}</p>${retry?`<button class="btn" type="button" id="retry">Yeniden dene</button>`:""}</div></section>`;
  $("segs").innerHTML=""; $("num").textContent="–"; $("ascii").textContent="";
  for(const b of ["first","prev","next","last"])$(b).disabled=true;
}
function size(){
  const w=deck.clientWidth,h=deck.clientHeight; if(!w||!h||!total)return;
  const o=pref.o==="auto"?(w/h<1.05?"p":"l"):pref.o,[W,H]=o==="p"?[600,960]:[1280,800];
  root.dataset.o=o; root.style.setProperty("--W",W); root.style.setProperty("--H",H);
  root.style.setProperty("--s",Math.min((w-20)/W,(h-16)/H).toFixed(4));
  fit(); go(page,true);
}
/* Metin posteri dolduracak kadar büyük başlar, sığana kadar küçülür; yetmezse özet üç maddeye iner */
function fit(){
  deck.querySelectorAll(".fit").forEach(el=>{
    let k=1.36; el.classList.remove("tight"); el.style.setProperty("--k",k);
    const over=()=>el.scrollHeight>el.clientHeight+1;
    while(over()&&k>.82){k-=.03;el.style.setProperty("--k",k)}
    if(over())el.classList.add("tight");
    while(over()&&k>.48){k-=.03;el.style.setProperty("--k",k)}
    el.style.setProperty("--k",k-.02); // yuvarlama payı
  });
}

/* ---------- Gezinme ---------- */
function calm(){return pref.anim==="off"||matchMedia("(prefers-reduced-motion:reduce)").matches}
function go(i,instant){
  if(!total)return;
  page=Math.max(0,Math.min(total-1,i));
  const s=deck.children[page]; if(!s)return;
  deck.scrollTo({left:s.offsetLeft,behavior:instant||calm()?"auto":"smooth"});
  mark();
}
function mark(){
  if(!total)return;
  $("num").textContent=(page+1)+" / "+total;
  $("ascii").textContent=p2(page+1)+"/"+p2(total)+" ["+"█".repeat(page+1)+"░".repeat(total-page-1)+"]";
  [...$("segs").children].forEach((b,i)=>{b.setAttribute("aria-current",i===page);b.classList.toggle("done",i<page)});
  $("prev").disabled=$("first").disabled=page===0; $("next").disabled=$("last").disabled=page===total-1;
  const h="g"+DAYS[dayIx].id+"-"+(page+1);
  if(location.hash.slice(1)!==h){quiet=true;location.hash=h;setTimeout(()=>quiet=false,0)}
}
async function setDay(i,pg){
  if(!DAYS.length)return;
  const n=Math.max(0,Math.min(DAYS.length-1,i));
  if(n===dayIx&&total&&pg==null)return;
  const my=++req; dayIx=n; page=pg||0; paintDays();
  if(!DAYS[n].items)state("Yükleniyor…");
  try{await loadDay(n)}
  catch(e){if(my===req)state(DAYS[n].label+" bülteni yüklenemedi. Bağlantınızı kontrol edip yeniden deneyin.",true);return}
  if(my===req)render();
}
function setMode(m){
  if(!MODES.includes(m))return; root.dataset.mode=m; store("bulten-mode",m);
  document.querySelectorAll("#modes .btn").forEach(b=>b.setAttribute("aria-pressed",b.dataset.m===m));
  if(total)requestAnimationFrame(()=>{fit();go(page,true)});
}
async function fromHash(){
  const m=/^g(\d{8})-(\d+)$/.exec(location.hash.slice(1)); if(!m)return false;
  const i=DAYS.findIndex(d=>d.id===m[1]); if(i<0)return false;
  await setDay(i,+m[2]-1); return true;
}

/* ---------- Arşiv, alt menü, ayarlar ---------- */
function buildArchive(){
  let ay="",out="";
  DAYS.forEach((d,i)=>{
    const k=d.y+"-"+d.m;
    if(k!==ay){ay=k;out+=`<div class="amon">${AY[d.m-1]} ${d.y}</div>`}
    out+=`<button class="aday" type="button" data-ix="${i}"><b>${d.d} ${AY[d.m-1]}<small>${d.dow}</small></b><span>${esc(d.head)}</span></button>`;
  });
  $("archList").innerHTML=out+`<div class="sh-foot"><a href="${ARSIV_SITESI}" target="_blank" rel="noopener">Bültenlerin tam metni ↗</a></div>`;
}
function paintDays(){
  document.querySelectorAll(".aday").forEach(b=>b.setAttribute("aria-current",+b.dataset.ix===dayIx));
  paintMenu();
}
/* Alt menüde seçili öğe: açık panel varsa o, yoksa son gündeysek Bugün, eski bir gündeysek Arşiv */
function paintMenu(){
  const a=$("archDlg").open,s=$("setDlg").open;
  $("todayBtn").setAttribute("aria-pressed",!a&&!s&&dayIx===0);
  $("archBtn").setAttribute("aria-pressed",a||(!s&&dayIx>0));
  $("setBtn").setAttribute("aria-pressed",s);
}
function paintPrefs(){document.querySelectorAll("[data-pref]").forEach(g=>[...g.children].forEach(b=>b.setAttribute("aria-pressed",pref[g.dataset.pref]===b.dataset.v)))}
const openDlg=d=>{try{d.showModal()}catch(e){d.setAttribute("open","")} paintMenu()};
$("todayBtn").onclick=()=>{dayIx===0&&total?go(0):setDay(0)};
$("archBtn").onclick=()=>{openDlg($("archDlg"));const c=document.querySelector(".aday[aria-current=true]");if(c)c.scrollIntoView({block:"center"})};
$("setBtn").onclick=()=>{paintPrefs();openDlg($("setDlg"))};
document.querySelectorAll("dialog.sheet").forEach(d=>d.addEventListener("close",paintMenu));
document.querySelectorAll("dialog.sheet").forEach(d=>d.addEventListener("click",e=>{if(e.target===d||e.target.closest("[data-close]"))d.close()}));
$("archList").addEventListener("click",e=>{const b=e.target.closest(".aday");if(!b||b.disabled)return;$("archDlg").close();setDay(+b.dataset.ix)});
$("setDlg").addEventListener("click",e=>{const b=e.target.closest("[data-v]");if(!b)return;
  pref[b.parentNode.dataset.pref]=b.dataset.v;store("bulten-pref",JSON.stringify(pref));paintPrefs();size()});

/* Tam ekran: tarayıcı izin verirse gerçek tam ekran, vermezse içerik sayfanın tamamını kaplar */
function setFs(on){root.classList.toggle("fs",on);$("fsBtn").setAttribute("aria-pressed",on);requestAnimationFrame(size)}
async function toggleFs(){
  const on=!root.classList.contains("fs"); setFs(on);
  try{if(on)await root.requestFullscreen();else if(document.fullscreenElement)await document.exitFullscreen()}catch(e){}
}
$("fsBtn").onclick=toggleFs; $("fsExit").onclick=toggleFs;
document.addEventListener("fullscreenchange",()=>{if(!document.fullscreenElement&&root.classList.contains("fs"))setFs(false)});

/* ---------- Olaylar ---------- */
$("first").onclick=()=>go(0); $("last").onclick=()=>go(total-1);
$("prev").onclick=()=>go(page-1); $("next").onclick=()=>go(page+1);
$("modes").onclick=e=>{const b=e.target.closest("[data-m]");if(b)setMode(b.dataset.m)};
document.addEventListener("click",e=>{
  const b=e.target.closest("[data-go]"); if(b)return go(+b.dataset.go);
  if(e.target.closest("#retry"))DAYS.length?setDay(dayIx,page):boot();
});
let st; deck.addEventListener("scroll",()=>{clearTimeout(st);st=setTimeout(()=>{
  if(!total)return;
  const i=Math.round(deck.scrollLeft/deck.clientWidth); if(i!==page){page=i;mark()}},90)});
document.addEventListener("keydown",e=>{
  if(e.target.matches("select,input,textarea")||document.querySelector("dialog[open]"))return;
  if(e.key==="f"||e.key==="F"){toggleFs();return}
  if(e.key==="Escape"&&root.classList.contains("fs")){toggleFs();return}
  if(e.key==="ArrowRight"){e.preventDefault();e.shiftKey?setDay(dayIx-1):go(page+1)}
  else if(e.key==="ArrowLeft"){e.preventDefault();e.shiftKey?setDay(dayIx+1):go(page-1)}
  else if(e.key==="Home"){e.preventDefault();go(0)}
  else if(e.key==="End"){e.preventDefault();go(total-1)}
  else if(e.key>="1"&&e.key<="4")setMode(MODES[+e.key-1]);
});
addEventListener("hashchange",()=>{if(!quiet)fromHash()});
new ResizeObserver(()=>size()).observe(deck);

/* ---------- Açılış ---------- */
async function boot(){
  state("Yükleniyor…");
  let liste;
  try{liste=await getJSON("data/index.json")}
  catch(e){state("Bülten listesi yüklenemedi. Bağlantınızı kontrol edip yeniden deneyin.",true);return}
  DAYS=liste.gunler.map(g=>{const id=g.tarih.replace(/-/g,"");return{id,date:g.tarih,head:g.baslik,...dmeta(id)}});
  buildArchive();
  if(!await fromHash())await setDay(0);
}
try{Object.assign(pref,JSON.parse(store("bulten-pref")||"{}"))}catch(e){}
setMode(store("bulten-mode")||(matchMedia("(prefers-color-scheme:dark)").matches?"oled":"newsprint"));
boot();
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>{if(total)fit()});

/* Çevrimdışı kullanım: uygulama kabuğu ve açılmış günler önbelleğe alınır */
if("serviceWorker" in navigator&&(location.protocol==="https:"||location.hostname==="localhost")){
  addEventListener("load",()=>navigator.serviceWorker.register("sw.js").catch(()=>{}));
}
