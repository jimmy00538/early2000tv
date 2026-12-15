(()=>{"use strict";
// 聯絡信箱：想讓權利人能聯絡你，就填上你自己的 email；留空就不顯示這一段
const CONTACT_EMAIL="";
const $=s=>document.querySelector(s),DAY=864e5,TZ=8*36e5,six=360;
const E={};for(const k of["tv","tube","pool","card","fx","osd","info","vol","off","start","guide","gch","gl","gh","dows","bar","clk","barn","backnow","rate","black"])E[k]=$("#"+k);
const LS={g(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},s(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const DBG=location.hash==="#d";let dir=1,vol=LS.g("vol",60),muted=false,wide=LS.g("wide",false),D,on=false,ci=0,blank=null,cur=null,skew=0,digits="",dT,gsel=0,gdow=null,ready=0,zapT=0;
const bad=new Set(LS.g("bad5",[])),gf={},tr=k=>{const q=(D.rk||{})[k];return q==null?3:q};let pend=[],halt=0;try{localStorage.removeItem("bad");localStorage.removeItem("bad4")}catch(e){}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const hash=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0};
const rng=a=>()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const bday=t=>{const x=t+TZ-six*6e4,n=Math.floor(x/DAY);return{n,dow:(n+4)%7,min:(x-n*DAY)/6e4}};
const hm=m=>{m=Math.floor(m+six)%1440;return String(Math.floor(m/60)).padStart(2,"0")+":"+String(m%60).padStart(2,"0")};
const slots=(c,dow)=>c.days[dow].map((s,i,a)=>({s:s[0],e:i+1<a.length?a[i+1][0]:1440,k:s[1],f:s[2],t:s[3]||(D.g[s[1]]||{}).t||"",i}));
const ttl=(s,n)=>/^m6/.test(s.k)?D.g[s.k].v[(n*12+s.i)%D.g[s.k].v.length][2]:s.t;
const slotAt=(c,t)=>{const b=bday(t),s=slots(c,b.dow).find(x=>b.min>=x.s&&b.min<x.e);return Object.assign({n:b.n,dow:b.dow,min:b.min},s,{t:ttl(s,b.n)})};

const cache={};
// 片尾是 YouTube 結尾推薦的位置，提早離開
const dur=(v,k)=>k==="tape"||k==="ad"?v[1]:v[1]>900?v[1]-18:v[1]>150?v[1]-7:v[1];
function segs(c,sl){
  const key="m"+c.n+"|"+sl.n+"|"+sl.s;if(cache[key])return cache[key];
  const L=(sl.e-sl.s)*60;if(sl.k==="off")return cache[key]=[{k:"off",s:0,at:0,len:L}];
  let gk=sl.k,G=D.g[gk];if((gf[gk]||0)>tr(gk)||!G.v.some(v=>!bad.has(v[0]))){gk=[(D.fb||{})[gk],"wc","dgd","ly","fl"].find(k=>k&&(gf[k]||0)<=tr(k)&&k!==sl.k)||gk;G=D.g[gk]}
  const V=G.v.filter(v=>!bad.has(v[0])),R=rng(hash(key)),plain=c.th==="x"||sl.k==="gq"||sl.k==="era",mv=c.th==="mv",pick1=a=>a[Math.floor(R()*a.length)];
  if(!V.length)return cache[key]=[{k:"gap",skip:1,s:0,at:0,len:L}];
  const head=[],tail=[],clip=id=>({k:"clip",id,s:0,len:D.clips[id]}),ok=a=>a.filter(i=>!bad.has(i));
  const rt=D.rate[sl.k]===undefined?0:D.rate[sl.k];
  if(!plain){const id=ok(c.idn),op=c.op.find(o=>new RegExp(o[0]).test(sl.t)),o2=op?ok(op[1]):[];if(id.length&&!o2.length&&L>=1200)head.push(clip(pick1(id)));const rc=(c.rt||{})[rt];if(rc&&!bad.has(rc))head.push(clip(rc));if(o2.length)head.push(clip(pick1(o2)))}
  const sumL=a=>a.reduce((x,y)=>x+y.len,0);let left=L-sumL(head)-sumL(tail);
  const DV=v=>dur(v,gk),avg=V.reduce((a,v)=>a+DV(v),0)/V.length,per=Math.max(1,Math.floor(left/(avg*1.05)));
  let i=((sl.n*per)+(sl.f===1?0:hash(c.n+sl.k+sl.s)))%V.length;
  if(/^m6/.test(gk))i=(sl.n*12+sl.i)%V.length;if(sl.k==="kx"&&sl.f===1){const d=new Date(sl.n*DAY).toISOString().slice(5,10).replace("-",".");let b=-1,bd="";V.forEach((v,j)=>{const x=v[2].slice(5,10);if(x<=d&&x>=bd){bd=x;b=j}});if(b>=0)i=b}
  // 節目一律從頭播。整捲側錄帶和長合輯沒有每集起點，才接著上次往下播
  const psa=c.ads==="psa"||c.ads==="end",noad=c.ads==="no"||psa,roll=["tape","dm","tx","gdr","cmx"].includes(gk),pk=[];let sum=0,g=0;const has1=v=>pk.some(p=>p.v===v);
  // 年代新聞：有當年同一個鐘點的錄影就播那個鐘點，日期挑離今天最近的
  if(gk==="era"){const bd=new Date(sl.n*DAY),td=(bd.getUTCMonth()*30.5+bd.getUTCDate()),hh=hm(sl.s).slice(0,2),S={};for(const v of V){const m=/^(\d\d)\.(\d\d) (\d{4}) (\d)\/\d (\d{4})/.exec(v[2]),k=m[5]+m[1]+m[2]+m[3];(S[k]=S[k]||{h:m[3].slice(0,2),q:Math.abs((m[1]-1)*30.5+ +m[2]-td),v:[]}).v.push([+m[4],v])}
    const A=Object.values(S).map(o=>(o.q=Math.min(o.q,366-o.q),o)).filter(o=>o.v[0][0]===1).sort((a,b)=>a.q-b.q);let l=A.filter(o=>o.h===hh);if(l.length<3){const k=(sl.i*7+sl.n)%Math.min(60,A.length);l=l.concat(A.slice(k),A.slice(0,k))}
    for(const o of l){if(sum>=left*.9)break;for(const[,v]of o.v.sort((a,b)=>a[0]-b[0])){const len=Math.min(v[1]-4,left*.985-sum);if(len<120)break;pk.push({v,s:0,len});sum+=len}}}
  else while(g++<600){const v=V[i%V.length],d=DV(v);
    if(d>left){if(!pk.length){const p=roll?(sl.n+sl.i)%Math.max(1,Math.floor(d/left)):0,len=Math.min(left*(c.ads==="no"?1:psa?.97:.86),d-p*left);pk.push({v,s:p*left,len});sum=len}break}
    if(pk.length&&(sum+d>left*(c.ads==="no"?1:.96)||(has1(v)&&gk!=="ad")))break;pk.push({v,s:0,len:d});sum+=d;i++}
  // 排不滿：差很多就接下一集，差一點就補整支短片
  const fl=(D.fl||{})[gk],goal=fl?.985:c.ads==="no"?1:psa?.95:mv?.9:.8,FL=fl?fl:c.th==="yoyo"?["dor","yy"]:c.th==="toon"?["dor"]:c.th==="pts"?["sg","hua","dao"]:[];
  if(sl.k!=="gq"&&gk!=="era")for(let z=0;z<40&&sum<left*goal-(fl?40:c.ads==="no"?14:90);z++){const room=left*(fl?.99:c.ads==="no"?1:.95)-sum,fit=(a,k)=>a.filter(v=>!bad.has(v[0])&&dur(v,k)<=room&&!has1(v));let k=gk,l=fit(V,gk);
    if(!fl&&!l.length&&left*goal-sum>(c.th==="yoyo"&&!(D.fb||{})[gk]?100:c.ads==="no"?0:FL.length?720:/^m6/.test(gk)?1900:600)){let v=V[i%V.length];for(let q=0;q<V.length&&has1(v);q++)v=V[(i+q)%V.length];const len=Math.min(DV(v),left*goal-sum);pk.push({v,s:0,len});sum+=len;break}
    for(const q of FL)if(!l.length){l=fit(D.g[q].v,q);k=q}
    if(!l.length)break;const v=pick1(l),d=dur(v,k);pk.push({v,s:0,len:d,g:k});sum+=d}
  const gap=left-sum,body=[],nb=c.ads==="no"||gap<12?0:psa?1:Math.max(1,Math.min(Math.round(sum/(mv?700:720)),Math.floor(gap/(mv?55:70)))),bl=nb?gap/nb:0,seen=new Set();
  // 廣告：一支一支完整播，湊到剛好填滿
  const pool=c.ads==="psa"?c.ad.map(i=>D.g.ad.v[i]).concat(c.adg?D.g[c.adg].v:[]):D.g.ad.v,ads=()=>{let q=bl;const a=ok(c.brk);if(a.length&&q>60&&R()<.7){const p=clip(pick1(a));body.push(p);q-=p.len}let last=null;const free=f=>pool.filter(v=>f(v[1])&&!seen.has(v[0])&&!bad.has(v[0]));
    for(let h=0;q>=9&&h<60;h++){let l=q>75?null:free(d=>d<=q&&d>q-1.2);if(!l||!l.length)l=free(d=>d<=q-10);if(!l.length)l=free(d=>d<=q);if(!l.length)l=pool.filter(v=>v[1]<=q&&!bad.has(v[0]));if(!l.length)break;const v=pick1(l);seen.add(v[0]);last={k:"ad",id:v[0],d:v[1],s:0,len:v[1],t:v[2]||""};body.push(last);q-=v[1]}
    if(q>0){if(last&&q<1.3)last.len+=q;else body.push({k:"gap",skip:1,s:0,len:q})}};
  const step=nb?sum/nb:1e9;let acc=0,nb2=step*(mv?1:.45+R()*.55),used=0;const pg=(p,s,len)=>body.push({k:"pg",g:p.g||gk,id:p.v[0],d:dur(p.v,p.g||gk),s,len,t:p.v[2]||""});
  for(const p of pk){let s=p.s,r=p.len;while(nb&&!psa&&used<nb&&acc+r>=nb2-1){let x=Math.min(r,Math.max(0,nb2-acc));if(s===p.s&&x<45&&body.length)x=0;else if(r-x<60)x=r;if(x>0)pg(p,s,x);s+=x;r-=x;acc+=x;nb2+=step;used++;ads();if(x===0&&r>0&&acc+r<nb2-1)break}if(r>1){pg(p,s,r);acc+=r}}
  while(used<nb){used++;ads()}
  const out=[...head,...body,...tail];let a=0;for(const x of out){x.at=a;a+=x.len}
  if(a<L-.02)out.push({k:"gap",skip:1,s:0,at:a,len:L-a});
  return cache[key]=out}
const uid=(c,sl,x)=>"m"+[c.n,sl.n,sl.s,Math.round(x.at),x.id||x.k].join("|");
function at(c,t){t+=(c.sh||0)*1000;const sl=slotAt(c,t),S=segs(c,sl),sec=(sl.min-sl.s)*60;let j=S.length-1;for(let q=0;q<S.length;q++)if(sec>=S[q].at&&sec<S[q].at+S[q].len){j=q;break}
  const x=S[j];return{c,sl,x,j,S,off:Math.max(0,sec-x.at),pos:x.s+Math.max(0,sec-x.at),rem:x.at+x.len-sec,uid:uid(c,sl,x)}}
const now=()=>Date.now()+skew;
// ---------- 聲音 ----------
let ac,mg;const AC=()=>{if(!ac){ac=new(window.AudioContext||window.webkitAudioContext)();mg=ac.createGain();mg.connect(ac.destination)}mg.gain.value=muted?0:vol/100;return ac};
let nb;const nbuf=()=>{if(!nb){nb=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}return nb};
function burst(f,q,t,g,type="bandpass"){try{AC();const s=ac.createBufferSource(),b=ac.createBiquadFilter(),a=ac.createGain(),n=ac.currentTime;s.buffer=nbuf();b.type=type;b.frequency.value=f;b.Q.value=q;a.gain.setValueAtTime(g,n);a.gain.exponentialRampToValueAtTime(.0001,n+t);s.connect(b).connect(a).connect(mg);s.start(n);s.stop(n+t)}catch(e){}}
function tone(f,st,t,g,ty="sine"){const o=ac.createOscillator(),a=ac.createGain(),n=ac.currentTime+st;o.type=ty;o.frequency.value=f;a.gain.setValueAtTime(0,n);a.gain.linearRampToValueAtTime(g,n+.02);a.gain.exponentialRampToValueAtTime(.0001,n+t);o.connect(a).connect(mg);o.start(n);o.stop(n+t+.05)}
let sus=[];const hush=()=>{sus.forEach(s=>{try{s.stop()}catch(e){}});sus=[]};
function hold(kind){hush();try{AC();const g=ac.createGain();g.connect(mg);let s;if(kind==="snow"){s=ac.createBufferSource();s.buffer=nbuf();s.loop=true;g.gain.value=.07}else{s=ac.createOscillator();s.frequency.value=1000;g.gain.value=.025}s.connect(g);s.start();sus.push(s)}catch(e){}}
// ---------- 畫布：轉台撕裂、空頻道雪花 ----------
const cx=E.fx.getContext("2d");let fxm=null;
function fxLoop(){if(!fxm)return;const w=E.fx.width=200,h=E.fx.height=150;
  if(fxm.k==="snow"){const im=cx.createImageData(w,h);for(let i=0;i<im.data.length;i+=4){const v=Math.random()**1.4*235;im.data[i]=im.data[i+1]=im.data[i+2]=v;im.data[i+3]=255}cx.putImageData(im,0,0)}
  else{const p=(performance.now()-fxm.t)/fxm.d;cx.fillStyle="#050505";cx.fillRect(0,0,w,h);const sk=fxm.sk*(1-p*.4);
    for(let y=0;y<h;y+=1){const r=Math.random();if(r<.28*p)continue;const x0=((y*sk+fxm.ph*w)%w+w)%w,l=20+Math.random()*90;for(let b=0;b<3;b++){const c=fxm.col[(b+(y>>4))%fxm.col.length];cx.fillStyle=`hsla(${c+Math.random()*24},${30+Math.random()*50}%,${25+Math.random()*50}%,${.75-p*.5})`;cx.fillRect((x0+b*62)%w,y,l*(.3+Math.random()*.5),1)}}
    cx.fillStyle=`rgba(0,0,0,${.15+p*.5})`;const by=(fxm.ph*h+p*h*1.4)%h;cx.fillRect(0,by,w,16);if(p>=1){fxm=null;E.fx.className="";return}}
  setTimeout(()=>requestAnimationFrame(fxLoop),fxm.k==="snow"?38:24)}
function fx(k){const run=!fxm;if(!k){if(fxm&&fxm.k==="snow"){fxm=null;E.fx.className=""}return}fxm={k,t:performance.now(),d:150+Math.random()*170,sk:(Math.random()<.5?-1:1)*(1.5+Math.random()*5),ph:Math.random(),col:[0,1,2,3].map(()=>Math.random()*360)};E.fx.className="on";if(run)fxLoop()}
// ---------- 播放器（輪替使用，下一段先備好） ----------
const P=[];let front=null;const coarse=matchMedia("(pointer:coarse)").matches,NEED=4000,old=p=>{const T=performance.now();return p.live&&p.st===1&&T-(p.sk||0)>=900&&T-p.f1>=NEED};
const rdy=p=>p.live&&p.st===1&&performance.now()-(p.sk||0)>=250;
const rate=(p,v)=>{if(p.rt!==v){p.rt=v;try{p.yt.setPlaybackRate(v)}catch(e){}}};
// 字幕：YouTube 靜音起播時會自己打開，載入、開聲音、換片後都關一次
const ccOff=p=>{try{p.yt.setOption("captions","track",{})}catch(e){}for(const m of["captions","cc"])try{p.yt.unloadModule(m)}catch(e){}};
const noCC=p=>{clearTimeout(p.cc);let n=0;const f=()=>{ccOff(p);if(++n<7)p.cc=setTimeout(f,n<4?350:1500)};f()};
const setCls=(p,id)=>{p.box.className="clip "+(D.cls[id]||"n")+(p===front?" show":"")};
function mk(i){const box=document.createElement("div"),h=document.createElement("div");box.className="clip n";h.id="yp"+i;box.append(h);E.pool.append(box);const p={i,box,uid:null,live:false,st:-1,t:0,ok:false};P.push(p);
  p.yt=new YT.Player(h,{width:"100%",height:"100%",playerVars:{controls:0,disablekb:1,fs:0,rel:0,playsinline:1,iv_load_policy:3,autoplay:0,origin:location.origin},events:{
    onReady:()=>{p.ok=true;p.yt.mute();ready++},
    onApiChange:()=>noCC(p),
    onStateChange:e=>{p.st=e.data;if(e.data===1){noCC(p);p.live=true;p.t1=performance.now();if(!p.f1){p.f1=p.t1;nf=0;quiet=Math.min(quiet,p.t1+500);if(p.t1-p.t>9000&&!late)LS.s("late",late=1)}if(p.hold||p.warm)p.rt=0;rate(p,p.hold||p.warm?.25:1);if(p.f1===p.t1&&p.warm){lt.push(p.t1-p.t);if(lt.length>=6){if(lt.reduce((a,b)=>a+b)/lt.length>9000&&K>3)K--;lt=[]}}if(cur&&cur.p===p&&!cur.shown)for(const m of[30,80,130])setTimeout(loop,m)}
      if(e.data===2&&p.um&&performance.now()-p.um<1500&&(p.pk=(p.pk||0)+1)>(AP||IN?0:1))hush1(p);
      else if(e.data===2&&p.uid&&p.uid!=="stuck"){if(p===front)p.paus=1;again(p)}},
    onError:e=>fail(p,[100,101,150].includes(e.data))}})}
// hold 1＝下一段：背後靜音慢慢播，控制鍵消失後拉回開頭一次，輪到它時直接亮相；2＝隔壁台：背後靜音跟著播
function load(p,a,hold){p.uid=a.uid;p.x=a.x;p.live=false;p.cl=0;p.hold=hold===1;p.hs=a.x.s>2?a.x.s-.6:a.x.s;p.need=1e9;p.fin=0;p.f1=0;p.warm=hold===2;p.raw=false;p.sk=0;p.tu=null;p.au=0;p.paus=0;p.bf=0;p.b1=0;p.t=performance.now();p.box.classList.remove("raw");setCls(p,a.x.id);rq.push(Date.now());LS.s("rq",rq=rq.slice(-600));p.yt.mute();p.yt.loadVideoById({videoId:a.x.id,startSeconds:hold===1?p.hs:Math.floor(a.pos)})}
const tm=p=>{try{return p.yt.getCurrentTime()||0}catch(e){return 0}},du=p=>{try{return p.yt.getDuration()||0}catch(e){return 0}};
const has=u=>P.find(p=>p.uid===u),spare=k=>P.filter(p=>p.ok&&p!==front&&!(k||[]).includes(p.uid)).sort((a,b)=>(a.uid?1:0)-(b.uid?1:0)||a.t-b.t)[0];
const idle=p=>{if(p.uid||p.live){p.uid=null;p.live=false;p.cl=0;p.hold=false;p.warm=false;try{p.yt.mute();p.yt.stopVideo()}catch(e){}}};
const veil=p=>{if(cur){cur.blk=1;p.b1=performance.now()+400}E.black.classList.add("on")};
// 用量：一小時內要太多支會被 YouTube 擋，接近上限就少備幾台
const AP=/iP(hone|ad|od)|Macintosh.*Version\/.*Safari/.test(navigator.userAgent);
let nf=0,quiet=0,hk=0,late=LS.g("late",0),noS=false,rq=LS.g("rq",[]);const calm=()=>performance.now()>Math.max(quiet,halt);
const room=()=>{const t=Date.now();if(rq.length&&t-rq[0]>36e5)rq=rq.filter(x=>t-x<36e5);return rq.length<200?K:rq.length<300?Math.min(K,2):0};
let skT=-1e9,K=4,lt=[],okd=0,errs=0,offT=0,zapF=false;
// 連續失敗代表是連線或 YouTube 暫時阻擋，不是影片壞掉：停下來、把剛剛標壞的還原，過一陣子再試
function fail(p,keep){const x=p.x;if(!x||!p.uid)return;const u=p.uid;p.uid=null;const T=performance.now();if(T<halt)return;nf++;const bk=!on||cur&&cur.p&&cur.p!==p&&cur.shown;
  if(bk){quiet=T+[2000,6000,20000,60000,120000][Math.min(nf,5)-1];if(nf>2)return}
  bad.add(x.id);pend.push([x.id,keep]);if(x.g)gf[x.g]=(gf[x.g]||0)+1;
  if(bk)errs=0;else errs++;if(errs>=(okd?4:3)){pend.forEach(q=>bad.delete(q[0]));pend=[];errs=0;for(const k in gf)delete gf[k];for(const k in cache)delete cache[k];cur=null;halt=T+Math.min(45000*2**hk++,6e5);quiet=halt+20000;stuck(p,x);return}
  for(const k in cache)for(const s of cache[k])if(s.id===x.id)alt(s);
  if(cur&&cur.uid===u)cur=null}
const peek=p=>{pw=0;ras.className="";for(const q of P)q.box.classList.toggle("show",q===p);p.box.classList.add("raw");E.black.classList.remove("on");E.card.hidden=true;fx(null)};
function stuck(p,x){p.uid="stuck";p.x=x;peek(p);info("<b>YouTube 暫時不給播</b><i>過一陣子會自己再試，不用一直重新整理；畫面如果要你登入，點它登入</i>",1)}
const good=()=>{errs=0;okd=1;hk=0;if(pend.length){const k=pend.filter(q=>q[1]).map(q=>q[0]);if(k.length)LS.s("bad5",[...new Set(LS.g("bad5",[]).concat(k))].slice(-400));pend=[]}};
function alt(s){const no=()=>{s.k="gap";s.skip=1;s.id=null};if(s.k==="clip")return no();
  if(s.k==="ad"){const l=D.g.ad.v.filter(v=>!bad.has(v[0])&&v[1]<=s.len&&v[1]>s.len-2.5);if(!l.length)return no();const v=l[(hash(s.id)+Math.round(s.at))%l.length];s.id=v[0];s.d=v[1];s.s=0;s.t=v[2]||"";return}
  const F=(D.fb||{})[s.g],k=(gf[s.g]||0)>tr(s.g)||F&&!D.g[s.g].v.some(v=>!bad.has(v[0]))?F||"wc":s.g,a=D.g[k].v.filter(v=>!bad.has(v[0]));let l=a.filter(v=>dur(v,k)>=s.s+s.len);if(!l.length){s.s=0;l=a.filter(v=>dur(v,k)>=s.len)}if(!l.length)l=a;if(!l.length)return no();const v=l[(hash(s.id)+Math.round(s.at))%l.length];s.id=v[0];s.d=dur(v,k);s.g=k;s.t=v[2]||""}
// 影片比預計早結束：差一點就直接接下一段，差很多就補一支從頭播的節目
function early(c,a){const x=a.x,e=a.off,l=a.rem>900&&x.g?D.g[x.g].v.filter(v=>!bad.has(v[0])&&v[0]!==x.id&&dur(v,x.g)>=a.rem):[];if(!l.length){c.sh=(c.sh||0)+a.rem+.02;return}const v=l[Math.floor(a.rem*7)%l.length];x.len=e;a.S.splice(a.j+1,0,{k:"pg",g:x.g,id:v[0],d:dur(v,x.g),s:0,at:x.at+e,len:a.rem,t:v[2]||""})}
// 轉台過去一定是播到一半
function mid(c){if(performance.now()-(c.seen||-1e9)>9e5)c.sh=0;const a=at(c,now());if(!a.x.id||a.pos>=6)return;const k=a.x.k==="pg"?30+Math.random()*60:Math.min(a.rem-4,6+a.x.len*.2);if(k>0&&a.rem>k+2)c.sh=(c.sh||0)+k}
// 有些瀏覽器（App 裡面開的網頁）沒在影片上點過就不准有聲音，一開聲音就暫停：先靜音播，點一下畫面再開
const IN=/; wv\)|FBAN|FBAV|Instagram|Barcelona|Line\//.test(navigator.userAgent);
const again=p=>{const T=performance.now();if(T-(p.lp||-1e9)>250){p.lp=T;p.yt.playVideo()}else if(!p.lq)p.lq=setTimeout(()=>{p.lq=0;p.lp=performance.now();if(p.uid&&p.st===2)p.yt.playVideo()},250)};
const hush1=p=>{noS=true;p.snd=p.um=p.paus=0;p.yt.mute();p.yt.playVideo();if(p===front)tip(p)};
const tip=p=>{const y=noS&&!p.snd&&!muted;p.box.classList.toggle("tap",y);if(y)info("<b>點一下畫面開聲音</b>")};
const setVol=p=>{if(!p)return;p.yt.setVolume(vol);if(muted||noS&&!p.snd)p.yt.mute();else{p.um=performance.now();p.yt.unMute()}};
addEventListener("blur",()=>setTimeout(()=>{const p=front;if(noS&&p&&!p.snd&&p.box.contains(document.activeElement)){p.snd=1;p.pk=-1;p.box.classList.remove("tap");E.info.classList.remove("on");setVol(p);if(!AP)for(const q of P)if(q!==p&&q.ok&&!q.snd){q.snd=1;q.yt.setVolume(0);q.yt.unMute();q.yt.mute()}window.focus()}},60));
function reveal(p,lock){for(const q of P)q.box.classList.toggle("show",q===p);front=p;p.pk=0;setVol(p);tip(p);noCC(p);good();if(p.x.g)gf[p.x.g]=0;E.card.hidden=true;E.black.classList.remove("on");E.off.hidden=true;hush();fx(null);
  if(pw){pw=0;lock=false;ras.classList.add("bye");setTimeout(()=>{if(ras.classList.contains("bye"))ras.className=""},260);E.tube.classList.remove("heat");void E.tube.offsetWidth;E.tube.classList.add("heat")}
  if(lock){E.tube.classList.remove("lock");void E.tube.offsetWidth;E.tube.style.setProperty("--j",(Math.random()*8-4).toFixed(1)+"%");E.tube.classList.add("lock")}
}
// ---------- 主迴圈 ----------
function loop(){if(!D)return;const d=new Date(now()+TZ);E.clk.textContent="週"+"日一二三四五六"[d.getUTCDay()]+" "+d.toISOString().slice(11,16);E.backnow.hidden=!skew;if(DBG)E.clk.textContent+=" "+(cur?(cur.shown?"播":"等")+Math.round((performance.now()-cur.t)/1000)+"s":"無")+(noS?" 禁聲":"")+(halt?" 停":"")+" 錯"+nf+" 量"+rq.length+" "+P.map(p=>(p===front?"*":"")+(p.uid?p.st:"_")).join(",");
  if(!on&&ready){if(performance.now()-offT>3e5)P.forEach(idle);else{const c=D.ch[ci];let n=at(c,now());for(let z=0;z<60&&(n.x.k!=="pg"||n.rem<40);z++){c.sh=(c.sh||0)+n.rem+.02;n=at(c,now())}c.seen=performance.now();if(!has(n.uid)&&calm()){const p=P.find(p=>p.ok&&p.uid)||P.find(p=>p.ok);if(p){if(n.off<30&&n.rem>200)c.sh=(c.sh||0)+60;load(p,at(c,now()),2)}}}}
  if(!on||!ready||blank!=null)return;if(halt){if(performance.now()<halt)return;halt=0;errs=okd?3:2;E.info.classList.remove("on");for(const q of P){q.box.classList.remove("raw","show");q.uid=null}}const c=D.ch[ci];let a=at(c,now());for(let n=0;n<9&&a.x.skip;n++){c.sh=(c.sh||0)+a.rem+.01;a=at(c,now())}c.seen=performance.now();const zap=performance.now()-zapT<60000&&zapT;
  if(!cur||cur.uid!==a.uid){const first=!cur;cur=a;cur.shown=false;cur.fix=0;cur.zap=!!zap;cur.t=performance.now();
    if(a.x.k==="off"){for(const p of P){p.box.classList.remove("show")}if(front)front.yt.mute();front=null;E.card.hidden=true;E.off.hidden=false;E.black.classList.remove("on");hold("tone");cur.shown=true;zapT=0}
    else if(!a.x.id){cur=null;return}
    else{let p=has(a.uid);if(!p){if(zap&&zapF&&performance.now()-zapT<220)return cur=null;p=spare([]);if(!p)return cur=null;load(p,a,false)}else{if(p.hold||p.warm){p.hold=p.warm=false;rate(p,1)}else if(p.warm&&Math.abs(a.pos-tm(p))>70){p.sk=performance.now();p.yt.seekTo(a.pos,true)}if(!zap&&old(p)){p.warm=false;cur.p=p;cur.shown=true;reveal(p,false)}}
      if(!cur.shown&&(zap||first&&!front))E.black.classList.add("on");p.warm=false;cur.p=p}
    bar()}
  cur.off=a.off;cur.pos=a.pos;cur.rem=a.rem;const p=cur.p,T=performance.now();
  for(const q of P)if(q!==p&&q!==front&&q.uid&&!q.live&&q.st!==3&&T-q.t>45000)fail(q,true);
  for(const q of P){if(q.live&&q.st===1&&!q.cl&&T-q.t1>=NEED)q.cl=1;if(!q.hold||q.st!==1)continue;if(q.need<.5)rate(q,1);else if(q.cl&&T-(q.sk||0)>3500){const t=tm(q);if(q.need<3.4?q.need>2.3&&!q.fin&&t>q.hs+.3:q.need>7&&t>q.hs+5){if(q.need<3.4)q.fin=1;q.sk=T;q.yt.seekTo(q.hs,true)}}}
  if(p&&!cur.shown&&p.uid===cur.uid){const w=T-cur.t,t=tm(p);
    if(p.st===1){if(p.tu!==cur.uid){p.t0=t;p.tu=cur.uid}
      if(pw&&!p.au&&T>pw+120){p.au=1;setVol(p);noCC(p)}
      if((cur.zap||!front||front.st!==1||T-skT<9000?rdy(p)&&t-p.t0>.04:old(p))&&T>zapT){cur.shown=true;reveal(p,cur.zap);zapT=0}}
    else{const z=okd&&!late?9000:45000;if(w>z&&p.st!==3&&T-p.t>z){fail(p,true);return}
      if(!p.raw&&w>(p.st===3?15000:6000)&&(z>9000||p.st===3)){p.raw=true;if(front&&front!==p)front.yt.mute();peek(p)}}
    if(!cur.shown&&front&&front!==p&&!p.raw&&(front.st!==1||w>1600||du(front)&&tm(front)>du(front)-.25)){E.black.classList.add("on");front.yt.mute()}
    if(cur.shown&&p.raw){p.raw=false;p.box.classList.remove("raw")}
    if(w>50000)fail(p,false)}
  // 開了聲音之後沒有在播：當成被瀏覽器擋聲音
  if(p&&cur.shown&&p===front&&p.um&&T-p.um>900&&T-p.um<6000&&(p.st===2||p.st===-1||p.st===5)&&!muted)hush1(p);
  // 播到一半卡住時蓋黑，不露出轉圈圈或按鍵
  if(p&&cur.shown&&p===front&&p.uid===cur.uid){if(p.st===1){p.bf=0;if(cur.blk){if(!p.b1)p.b1=T;if(T-p.b1>150){E.black.classList.remove("on");cur.blk=p.paus=p.b1=0}}}else if(p.st===3||p.st===2){p.b1=0;if(!p.bf)p.bf=T;if(T-cur.t>4000&&(p.st===2||T-p.bf>400)){cur.blk=1;E.black.classList.add("on")}}}
  // 以畫面實際播到哪裡為準，前一支播完才接下一支；慢掉的時間在字卡和廣告補回來
  if(p&&cur.shown&&p===front&&p.uid===cur.uid){if(p.st===0)return early(c,a);if(p.st===1){const t=tm(p),D=du(p);
    if(D>4&&t>D-.6)return early(c,a);const dl=Math.max(t,a.x.s+.05)-a.pos;if(Math.abs(dl)>.4&&t>0){if(Math.abs(dl)<75)c.sh=(c.sh||0)+dl;else if(cur.fix<3&&T-cur.t>3000){cur.fix++;cur.t=T;veil(p);p.yt.seekTo(a.pos,true)}}}}
  // 先備好接下來的片段
  const prep=k=>{const c=D.ch[(ci+k+6*D.ch.length)%D.ch.length];if(performance.now()-(c.seen||-1e9)>9e5||c.sh<-420){c.sh=0;c.goal=0}let n=at(c,now()),h=has(n.uid);
    if(h&&h.live){const q=tm(h);if(q>n.x.s&&q<n.x.s+n.x.len-2){c.sh=(c.sh||0)+q-n.pos;n=at(c,now())}}
    const fit=g=>n.x.id&&!n.x.skip&&(h=has(n.uid),h?n.rem>=(n.x.k==="ad"?3:12):n.x.k===g&&(g==="ad"?n.x.len>=20&&n.rem>=10:n.rem>=Math.min(60,n.x.len*.4+12)));
    if(!c.goal)c.goal=h?"pg":Math.random()<.2?"ad":"pg";if(!fit(c.goal)){if(h)c.goal="pg";const s0=c.sh||0;for(const g of[c.goal,"pg"]){c.sh=s0;n=at(c,now());let z=0;for(;z<60&&!fit(g);z++){c.sh+=n.rem+.02;n=at(c,now())}if(z<60){c.goal=g;break}}
      if(!h&&n.x.k==="ad"&&n.off<n.x.len*.3){c.sh+=n.x.len*.3-n.off;n=at(c,now())}else if(!h&&n.off<8&&n.rem>90){c.sh+=40;n=at(c,now())}}
    c.seen=performance.now();return n};
  const want=[a.uid];let r=a.rem,j=a.j+1,S=a.S,sl=a.sl;for(let n=0;n<4&&r<16&&want.length<3;n++){if(j>=S.length){const t2=now()+((c.sh||0)+r)*1000+400;sl=slotAt(c,t2);S=segs(c,sl);j=0}const x=S[j++];if(!x)break;if(x.skip)continue;if(x.k==="ad"&&(c.sh||0)<-x.len&&!has(uid(c,sl,x))&&!x.chk){x.skip=1;continue}x.chk=1;if(x.id){const u=uid(c,sl,x);want.push(u);if(!has(u)&&calm()){const q=spare(want);if(q&&want.length<=P.length)load(q,{uid:u,x,pos:x.s},1)}const h=has(u);if(h)h.need=r}r+=x.len}
  // 廣告時段：廣告後面的節目也先備好，按跳過就直接接上
  if(cur.shown&&a.x.k==="ad"&&want.length<P.length-2){const x=a.S.slice(a.j+1).find(x=>x.k==="pg");if(x){const u=uid(c,a.sl,x);if(!want.includes(u)){want.push(u);if(!has(u)){const q=calm()&&spare(want);if(q)load(q,{uid:u,x,pos:x.s},1)}else has(u).need=1e9}}}
  // 轉台方向的前四台、反方向兩台，先在背後播著
  const go2=cur.shown?T-cur.t>80:p&&p.live,nb=(!E.guide.hidden&&gsel!==ci?[gsel-ci]:[]).concat([1,2,-1,3].slice(0,room()).map(k=>k*dir)).map(prep).filter(n=>n.x.id&&!n.x.skip&&n.rem>=3);
  for(const n of nb)if(want.length<P.length&&has(n.uid)&&!want.includes(n.uid))want.push(n.uid);
  if(go2&&calm()){let ld=P.filter(q=>q.uid&&!q.live&&q!==p&&T-q.t<12000).length;for(const n of nb)if(ld<2&&want.length<P.length&&n.rem>=3&&!want.includes(n.uid)){want.push(n.uid);const q=spare(want);if(q){load(q,n,2);ld++}}}
  for(const q of P)if(q!==front&&q!==p&&q.live&&q.uid&&!q.hold&&q.st===1){q.warm=true;rate(q,.25)}
  for(const q of P)if(q.uid&&!want.includes(q.uid)&&q!==front&&(!cur.p||q!==cur.p))idle(q)}
// ---------- 操作 ----------
let oT,iT,vT;function num(n){E.osd.textContent=n;E.osd.classList.add("on");clearTimeout(oT);oT=setTimeout(()=>E.osd.classList.remove("on"),3200)}
function info(t,keep){if(!t){const a=at(D.ch[ci],now());t=`<b>${esc(nm(a))}</b><span>${hm(a.sl.s)}－${hm(a.sl.e)}</span>`+(a.sl.f===3?`<i>這段找不到影片，改播《${esc(D.g[a.sl.k].t)}》</i>`:"")}E.info.innerHTML=t;E.info.classList.add("on");clearTimeout(iT);if(!keep)iT=setTimeout(()=>E.info.classList.remove("on"),5000)}
const nm=a=>a.x.k==="pg"&&a.x.g&&a.x.g!==a.sl.k&&D.g[a.x.g]?(/^m6/.test(a.x.g)?a.x.t:D.g[a.x.g].t):a.sl.t;
function bar(){const c=D.ch[ci],s={t:nm(at(c,now()))};E.barn.textContent=blank!=null?blank+" 沒有節目":c.n+" "+c.name+"｜"+s.t}
function cutOut(){if(noS)E.info.classList.remove("on");if(on&&pw){pw=0;ras.className=""}if(halt){halt=0;errs=okd?3:2;E.info.classList.remove("on");for(const q of P)q.uid=null}zapF=performance.now()-zapT<600;zapT=performance.now();cur=null;E.card.hidden=true;E.off.hidden=true;hush();if(front){front.yt.mute();front.box.classList.remove("show");front=null}for(const p of P)p.box.classList.remove("show","raw");E.black.classList.add("on");E.tube.classList.remove("lock");if(Math.random()<.75){fx("tear")}else{fx(null)}burst(180,.7,.05,.12,"lowpass")}
function swift(){const c=D.ch[ci],a=at(c,now()),p=a.x.id&&!a.x.skip&&has(a.uid);if(!on||pw||halt||!p||p===front||!rdy(p))return false;
  const q=tm(p);if(Math.abs(q-a.pos)>70&&!(q>a.x.s&&q<a.x.s+a.x.len-3))return false;if(q>a.x.s&&q<a.x.s+a.x.len-3)c.sh=(c.sh||0)+q-a.pos;
  cur=at(c,now());if(cur.uid!==p.uid){cur=null;return false}if(front)front.yt.mute();E.off.hidden=true;hush();fxm=null;E.fx.className="";Object.assign(cur,{zap:true,fix:0,t:performance.now(),shown:true,p});p.warm=p.hold=false;rate(p,1);p.bf=p.b1=0;zapF=false;zapT=0;reveal(p,true);burst(180,.7,.05,.12,"lowpass");return true}
function tune(i,raw){blank=null;ci=(i+D.ch.length)%D.ch.length;if(raw)D.ch[ci].sh=0;else mid(D.ch[ci]);LS.s("ch",ci);D.ch[ci].goal=0;if(raw||!swift())cutOut();num(D.ch[ci].n);bar();setTimeout(loop,125);if(!E.guide.hidden)drawGuide()}
function tuneN(n){const j=D.ch.findIndex(c=>c.n===n);if(j>=0)return tune(j);cutOut();blank=n;num(n);bar();setTimeout(()=>{if(blank===n){E.black.classList.remove("on");fxm=null;fx("snow");hold("snow")}},260)}
function go(t,c){skew=t==null?0:t-Date.now();if(c!=null)ci=c;gdow=null;tune(ci,t!=null)}
function drawGuide(){const t=now(),b=bday(t),c=D.ch[gsel],dow=gdow==null?b.dow:gdow;
  E.gch.innerHTML=D.ch.map((x,i)=>`<button data-c="${i}" class="${i===gsel?"sel":""}${i===ci?" cur":""}"><b>${x.n}</b><span>${esc(x.name)}<small>${esc(slotAt(x,t).t)}</small></span></button>`).join("");
  E.dows.innerHTML="一二三四五六日".split("").map((x,i)=>{const d=(i+1)%7;return`<button data-d="${d}" class="${d===dow?"sel":""}">${x}</button>`}).join("");
  E.gh.textContent=c.n+" "+c.name;
  E.gl.innerHTML=slots(c,dow).map(s=>{const live=dow===b.dow&&b.min>=s.s&&b.min<s.e;return`<button data-s="${s.s}" class="${live?"live":""}"><time>${hm(s.s)}</time><span>${esc(ttl(s,b.n+((dow-b.dow+10)%7-3)))}${s.f===3?`<small>改播《${esc(D.g[s.k].t)}》</small>`:""}</span>${s.f===1?`<em>當年時段</em>`:""}</button>`}).join("");
  const l=E.gl.querySelector(".live");if(l)l.scrollIntoView({block:"center"});const g=E.gch.querySelector(".sel");if(g)g.scrollIntoView({block:"nearest",inline:"center"})}
function guide(b){E.guide.hidden=!b;SQ.value="";find();if(b){gsel=ci;gdow=null;drawGuide()}else SQ.blur()}
// ---------- 節目表搜尋：節目、電影片名、頻道名稱或號碼，點了直接看 ----------
const SQ=document.createElement("input"),SR=document.createElement("div");SR.id="gs";SR.hidden=true;Object.assign(SQ,{id:"gq",type:"search",placeholder:"搜尋節目或頻道",autocomplete:"off",enterKeyHint:"search"});SQ.setAttribute("aria-label","搜尋節目或頻道");
E.guide.querySelector("header button").before(SQ);E.guide.append(SR);
const nz=x=>String(x).normalize("NFKC").toLowerCase().replace(/臺/g,"台").replace(/范/g,"範").replace(/[^\p{L}\p{N}]/gu,""),WD="日一二三四五六";let sx,sn;
// 往後七天每一段節目，同一台同一個節目收成一筆
function sIdx(b){if(sx&&sn===b.n)return sx;const M=new Map();D.ch.forEach((c,i)=>{for(let d=0;d<7;d++){const w=(b.dow+d)%7;for(const s of slots(c,w)){if(s.k==="off")continue;const t=ttl(s,b.n+d),k=i+"|"+t;let o=M.get(k);if(!o)M.set(k,o={i,t,z:nz(t),film:/^m6/.test(s.k),a:[]});o.a.push([d,s.s,s.e,w])}}});sn=b.n;return sx=[...M.values()]}
const wk=a=>{const T={},G=[];for(const[,s,,w]of a)(T[s]=T[s]||new Set()).add(s>=1080?(w+1)%7:w);for(const s in T){const k=[1,2,3,4,5,6,0].filter(x=>T[s].has(x)).join(""),n=k==="1234560"?"每天":k==="12345"?"平日":k==="60"?"週末":"週"+[...k].map(x=>WD[x]).join(""),N=n+(s>=1080?"凌晨":""),g=G.find(g=>g[0]===N);g?g[1].push(hm(+s)):G.push([N,[hm(+s)]])}return G.map(g=>g[0]+" "+g[1].join("、")).join("；")};
function find(){const v=nz(SQ.value);SR.hidden=!v;E.guide.classList.toggle("q",!!v);if(!v){SR.innerHTML="";return}const b=bday(now()),O=[];
  D.ch.forEach((c,i)=>{const z=nz(c.name);if(z.includes(v)||String(c.n)===v)O.push({r:String(c.n)===v||z===v?-2:-1,at:-1,i,s:null,h:`<b>${c.n}</b><span>${esc(c.name)}<small>正在播 ${esc(slotAt(c,now()).t)}</small></span><em>看這台</em>`})});
  for(const o of sIdx(b)){if(!o.z.includes(v))continue;const n=o.a.filter(x=>x[0]>0||x[2]>b.min).sort((x,y)=>x[0]-y[0]||x[1]-y[1])[0];if(!n)continue;const live=!n[0]&&n[1]<=b.min,late=+(n[1]>=1080),y=n[0]+late-(b.min>=1080),d=(y===0?"今天":y===1?"明天":y===7?"下週"+WD[(n[3]+late)%7]:"週"+WD[(n[3]+late)%7])+(late?"凌晨":""),C=D.ch[o.i];
    O.push({r:o.z===v?0:o.z.startsWith(v)?1:2,at:live?-1:n[0]*1440+n[1],i:o.i,s:live?null:[b.n+n[0],n[1]],h:`<b>${C.n}</b><span>${esc(o.t)}<small>${esc(C.name)}${o.film?"":"　"+wk(o.a)}</small></span><em class="${live?"on":""}">${live?"正在播":d+" "+hm(n[1])}</em>`})}
  O.sort((x,y)=>x.r-y.r||x.at-y.at||x.i-y.i);SR.scrollTop=0;SR.innerHTML=O.length?O.slice(0,60).map(o=>`<button type="button" data-i="${o.i}"${o.s?` data-n="${o.s[0]}" data-s="${o.s[1]}"`:""}>${o.h}</button>`).join(""):`<p>找不到「${esc(SQ.value.trim())}」</p>`}
SQ.oninput=find;SQ.onkeydown=e=>{e.stopPropagation();if(e.isComposing||e.keyCode===229)return;if(e.key==="Enter"){e.preventDefault();SQ.blur()}else if(e.key==="Escape"){e.preventDefault();if(SQ.value){SQ.value="";find()}else SQ.blur()}else if(e.key==="ArrowDown"){const f=SR.querySelector("button");if(f){e.preventDefault();f.focus()}}};
SR.onkeydown=e=>{const t=document.activeElement,k=e.key;if(k==="Enter"||k===" "||k==="Tab")return e.stopPropagation();if(k==="ArrowDown"||k==="ArrowUp"){e.preventDefault();e.stopPropagation();const n=k==="ArrowDown"?t.nextElementSibling:t.previousElementSibling||SQ;if(n)n.focus()}};
SR.onclick=e=>{const b=e.target.closest("button");if(!b)return;const i=+b.dataset.i,d=b.dataset;guide(false);if(d.s==null)return tune(i);go(+d.n*DAY+(+d.s+six)*6e4-TZ+300,i)};
// ---------- 待會播出：節目最後兩分半，角落出現下一個節目 ----------
const SN=document.createElement("div");SN.id="soon";SN.setAttribute("aria-hidden","true");E.osd.before(SN);let snK="";
function soon(){let t="";try{const c=D&&D.ch[ci];
  if(c&&on&&ready&&blank==null&&!halt&&cur&&cur.shown&&![59,60,90,91].includes(+c.n)&&!E.osd.classList.contains("on")&&!E.info.classList.contains("on")&&!(zapT&&performance.now()-zapT<5000)){
    const a=at(c,now()),sl=a.sl;
    if(a.x.k==="pg"&&a.rem<=150&&sl.e-sl.min<=8&&!a.S.slice(a.j+1).some(z=>z.k==="pg")){
      const L=slots(c,sl.dow);let x=L[sl.i+1],n=sl.n;if(!x){n++;x=slots(c,(sl.dow+1)%7)[0]}
      const nt=x&&x.k!=="off"&&x.k!=="gap"?ttl(x,n):"";if(nt&&nt!==sl.t)t=nt}}}catch(e){t=""}
  if(t!==snK){snK=t;if(t)SN.innerHTML=`<b>待會播出</b><span>${esc(t)}</span>`;SN.classList.toggle("on",!!t)}}
setInterval(soon,500);
// ---------- 手機才有：開機前提示轉橫放；第一次開機教左右滑換台（只出現一次）----------
const TC=matchMedia("(pointer:coarse)").matches;
const T0=document.createElement("p");T0.id="tip0";T0.textContent="手機轉橫放，看全螢幕";T0.hidden=!TC;E.start.append(T0);
const TU=document.createElement("div");TU.id="tut";TU.setAttribute("aria-hidden","true");TU.innerHTML='<span class="sw"><i></i></span><b>左右滑動　換頻道</b>';E.osd.before(TU);
let tuS=0,tuT=0;const tuOff=()=>{TU.classList.remove("on");LS.s("tut1",1);clearInterval(tuI)};
const tuI=setInterval(()=>{if(!TC||LS.g("tut1",0))return clearInterval(tuI);
  if(TU.classList.contains("on")){if(!on||performance.now()-tuT>9000)tuOff();return}
  const ok=on&&cur&&cur.shown&&E.guide.hidden&&!E.info.classList.contains("on")&&!E.osd.classList.contains("on");
  if(!ok){tuS=0;return}if(!tuS)tuS=performance.now();if(performance.now()-tuS>1500){TU.classList.add("on");tuT=performance.now()}},300);
addEventListener("pointerdown",()=>{if(TU.classList.contains("on"))setTimeout(tuOff,250)},true);
// ---------- 影片來源：遙控列最下面標註上傳頻道，附原始影片連結（畫面上不出現）----------
const LOGO="data:image/png;base64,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";const SC=document.createElement("div");SC.id="src";SC.hidden=true;SC.innerHTML='<a class="dwy" target="_blank" rel="noopener" title="在 YouTube 觀看原始影片"><img alt="Developed with YouTube" src="'+LOGO+'"></a><span><b></b></span><a class="org" target="_blank" rel="noopener"><span class="w">觀看</span>原始影片 ↗</a><button type="button" class="abt">關於本站</button>';E.barn.after(SC);
{const st=document.createElement("style");st.textContent=`#root-tv #bar #src{display:flex;align-items:center;gap:8px;flex-basis:100%;grid-column:1/-1;order:99;margin:0;padding:6px 2px 0;border-top:1px solid #2a2c35;font-size:13px;line-height:1.3;color:#9aa0a8;min-width:0}#root-tv #bar #src[hidden]{display:none}
#root-tv #src i{font-style:normal;color:#e5484d;font-size:11px;flex:none}#root-tv #src span{flex:1;min-width:0;display:flex;align-items:baseline;gap:8px;overflow:hidden;white-space:nowrap}#root-tv #src b{min-width:0;overflow:hidden;text-overflow:ellipsis;color:#e8eaed;font-weight:700}#root-tv #src small{flex:none;font-size:12px;color:#7d838c}
#root-tv #src a{flex:none;color:#c9cdd2;text-decoration:none;white-space:nowrap}#root-tv #src a:hover{color:#fff;text-decoration:underline}
@media(max-width:640px) and (orientation:portrait){#root-tv #bar{overflow-y:auto}#root-tv #barn{order:-3}#root-tv #clk{order:-2}#root-tv #bar #src{order:-1;border-top:0;padding:0 0 4px;font-size:14px}#root-tv #src small{display:none}}
@media(max-width:1000px) and (orientation:landscape){#root-tv #bar{flex-wrap:wrap;gap:6px;padding:6px 10px;font-size:14px}#root-tv #bar button{padding:0 9px;min-height:38px}#root-tv .grp{gap:2px}#root-tv #bar #src{padding-top:5px;font-size:12px}}
@media(max-width:760px) and (orientation:landscape){#root-tv #src small{display:none}}`;document.head.append(st)}
const scB=SC.querySelector("b"),scA=SC.querySelector("a.org"),scL=SC.querySelector("a.dwy");let scK="";
const srcOf=x=>{if(!x||!x.id||!D.up)return"";const u=D.ux[x.id];if(u!=null)return D.up[u];const g=D.ug[x.k==="ad"?"ad":x.g];return g!=null?D.up[g]:""};
const scUrl=()=>{try{const a=at(D.ch[ci],now());if(a.x.id)return"https://www.youtube.com/watch?v="+a.x.id+"&t="+Math.max(0,Math.floor(a.pos))+"s"}catch(e){}return scA.href};
setInterval(()=>{const x=on&&cur&&cur.x&&cur.x.id&&cur.x.k!=="off"?cur.x:null,n=srcOf(x),k=x?x.id+"|"+n:"";if(k===scK)return;scK=k;SC.hidden=!n;if(n){scB.textContent="影片來源："+n;scA.href=scL.href="https://www.youtube.com/watch?v="+x.id}},500);
for(const l of[scA,scL]){for(const ev of["pointerdown","focus"])l.addEventListener(ev,()=>{l.href=scUrl()});l.addEventListener("keydown",e=>e.stopPropagation())}
// ---------- 關於本站與版權聲明（點了才出現，不在電視畫面上）----------
const AB=document.createElement("div");AB.id="about";AB.hidden=true;AB.setAttribute("role","dialog");AB.setAttribute("aria-modal","true");AB.setAttribute("aria-label","關於本站與版權聲明");
AB.innerHTML=`<div class="box"><h2>關於本站與版權聲明</h2>
<p>本站為個人獨立開發的非營利懷舊娛樂專案，旨在重現 2000 年代台灣電視的收視體驗。本站不放廣告、不收費，也不接受贊助。</p>
<p>本站透過 YouTube 官方嵌入播放器播放第三方影片，不儲存、不下載、也不重新上傳任何影片。所有影音內容、節目名稱、電視台名稱、商標及相關權利，均屬各權利人所有。每支影片的上傳頻道都標示在遙控列，並附原始影片連結。</p>
<p>本站與所提及的電視台、製作公司、廣告主、品牌及 YouTube 均無任何隸屬、合作、贊助或代理關係。頻道編號、頻道名稱、節目表與廣告穿插皆為懷舊情境模擬，並非當年實際播出紀錄；廣告內容僅作懷舊展示，不代表本站推薦任何商品或服務。</p>
<p>影片能否播放，由上傳者與 YouTube 的設定決定。上傳者刪除影片或限制嵌入後，本站即無法播放該影片。</p>
${CONTACT_EMAIL?`<p>權利人若對本站收錄的內容有任何疑慮，請來信至 <a href="mailto:${esc(CONTACT_EMAIL)}">${esc(CONTACT_EMAIL)}</a>，並附上影片網址或節目名稱。我們收到後將儘速查核，並移除相關影片連結。</p>`:""}
<button type="button" class="x">關閉</button></div>`;document.getElementById("root-tv").append(AB);
const AB2=document.createElement("button");AB2.type="button";AB2.id="abt2";AB2.textContent="關於本站與版權聲明";E.bar.append(AB2);
const abOpen=b=>{AB.hidden=!b;if(b)AB.querySelector(".x").focus()};
for(const b of[SC.querySelector(".abt"),AB2])b.addEventListener("click",e=>{e.stopPropagation();abOpen(true)});
AB.addEventListener("click",e=>{if(e.target===AB||e.target.closest(".x"))abOpen(false)});
AB.addEventListener("keydown",e=>{e.stopPropagation();if(e.key==="Escape")abOpen(false)});
AB.addEventListener("pointerdown",e=>e.stopPropagation());
{const st=document.createElement("style");st.textContent=`#root-tv #src a.dwy{flex:none;display:flex;align-items:center;padding:3px 4px}#root-tv #src a.dwy img{display:block;height:14px;width:auto}
#root-tv #src button.abt{flex:none;min-height:0;padding:0 0 0 10px;margin-left:2px;border:0;border-left:1px solid #2f323a;background:none;color:#9aa0a8;font:inherit;cursor:pointer}#root-tv #src button.abt:hover{color:#fff;text-decoration:underline}
#root-tv #bar #abt2{display:none}
#about{position:fixed;inset:0;z-index:50;display:grid;place-items:center;padding:16px;background:rgba(0,0,0,.72)}#about[hidden]{display:none}
#about .box{max-width:620px;max-height:100%;overflow:auto;background:#15171c;color:#d6d9de;border:1px solid #2a2c35;border-radius:10px;padding:22px 24px;font-size:15px;line-height:1.7}
#about h2{margin:0 0 10px;font-size:19px;color:#fff}#about p{margin:0 0 12px}#about a{color:#8ab4ff}
#about .x{display:block;margin:16px auto 0;min-height:44px;padding:0 28px;border:0;border-radius:6px;background:#2a2c35;color:#fff;font:inherit;font-weight:700;cursor:pointer}
@media(max-width:640px) and (orientation:portrait){#root-tv #src button.abt{display:none}#root-tv #bar #abt2{display:block;grid-column:1/-1;order:100;min-height:40px;background:none;color:#8a9099;font-size:14px;text-decoration:underline}#root-tv #src a.dwy img{height:12px}#root-tv #src a.org .w{display:none}}
@media(max-width:760px) and (orientation:landscape){#root-tv #src a.org{display:none}}`;document.head.append(st)}
E.gch.onclick=e=>{const b=e.target.closest("button");if(!b)return;const i=+b.dataset.c;if(i===gsel){guide(false);tune(i)}else{gsel=i;drawGuide()}};
E.dows.onclick=e=>{const b=e.target.closest("button");if(b){gdow=+b.dataset.d;drawGuide()}};
E.gl.onclick=e=>{const b=e.target.closest("button");if(!b)return;const n=bday(now()),dow=gdow==null?n.dow:gdow,dn=n.n+((dow-n.dow+10)%7-3);guide(false);if(b.classList.contains("live"))return tune(gsel);go(dn*DAY+(+b.dataset.s+six)*6e4-TZ+300,gsel)};
const sv=()=>{if(front)setVol(front);if(mg)mg.gain.value=muted?0:vol/100;LS.s("vol",vol);E.vol.innerHTML=muted?"靜音":`<span>音量</span><u>${"<i></i>".repeat(Math.round(vol/4))}</u><span>${Math.round(vol/2)}</span>`;E.vol.classList.add("on");clearTimeout(vT);if(!muted)vT=setTimeout(()=>E.vol.classList.remove("on"),2000)};
const shape=()=>{document.body.classList.toggle("flat",wide);LS.s("wide",wide)};
const REC=["era","tape","gdr","cmx","sm","gx","yov"];
function skipAd(){if(blank!=null||!cur)return;skT=performance.now();const c=D.ch[ci],a=at(c,now()),x=a.x;
  if(x.k==="pg"&&(x.g==="ad"||x.g==="adr"||x.g!==a.sl.k)){c.sh=(c.sh||0)+a.rem+.02;return}
  if(x.k==="pg"){if(!REC.includes(x.g))return info("<b>現在不是廣告</b>");if(cur.shown&&front){veil(front);front.yt.seekTo(tm(front)+60,true);info("<b>往後跳一分鐘</b><i>這台是當年的錄影，廣告錄在影片裡面</i>")}return}
  let r=a.rem,j=a.j+1;while(j<a.S.length&&a.S[j].k!=="pg")r+=a.S[j++].len;c.sh=(c.sh||0)+r+.02}
const A={skip:skipAd,up:()=>{dir=1;tune(ci+1)},down:()=>{dir=-1;tune(ci-1)},guide:()=>guide(E.guide.hidden),volup:()=>{muted=false;vol=Math.min(100,vol+4);sv()},voldn:()=>{muted=false;vol=Math.max(0,vol-4);sv()},mute:()=>{muted=!muted;sv()},full:()=>{document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen&&document.documentElement.requestFullscreen().catch(()=>{})},now:()=>{guide(false);go(null)},info:()=>info(),next:()=>{if(cur&&cur.p){const p=cur.p;cutOut();p.uid=p.uid||"x";fail(p,false)}},shape:()=>{wide=!wide;shape()},power:()=>on?off():power()};
document.addEventListener("click",e=>{const b=e.target.closest("[data-a]");if(b){if(on||b.dataset.a==="power")A[b.dataset.a]();b.blur()}});
// 開機：喀一聲、中間一條亮線撐開、消磁嗡一下、先有聲音再慢慢有畫面
const ras=document.createElement("div");ras.id="ras";E.black.after(ras);let pw=0;
function power(){if(on||!D)return;on=true;pw=performance.now();E.start.classList.add("gone");document.body.classList.add("on");
  try{AC();burst(2600,1.2,.03,.5);burst(140,.8,.12,.6,"lowpass");tone(60,.12,.6,.34,"sawtooth");tone(120,.12,.42,.16,"square");tone(50,.12,.3,.3);tone(11800,.1,1.1,.004)}catch(e){}
  E.tube.classList.remove("poff","heat");ras.className="";void ras.offsetWidth;ras.className="on";blank=null;cur=null;if(!skew)mid(D.ch[ci]);zapT=pw+250;E.black.classList.add("on");fx(null);setTimeout(()=>{if(on)num(D.ch[ci].n)},260);bar();if(!coarse)wake()}
function off(){const k=cur&&cur.shown&&cur.p;on=false;pw=0;offT=performance.now();cutOut();fxm=null;E.fx.className="";zapT=0;E.osd.classList.remove("on");E.info.classList.remove("on");guide(false);for(const p of P)if(p!==k)idle(p);try{burst(2200,1.2,.03,.45);burst(120,.8,.14,.5,"lowpass");for(let i=0;i<9;i++)setTimeout(()=>burst(5200+Math.random()*2500,1.5,.02,.05),120+i*70+Math.random()*50)}catch(e){}
  E.tube.classList.remove("heat");ras.className="";void ras.offsetWidth;ras.className="dot";setTimeout(()=>{if(on)return;ras.className="";E.start.classList.remove("gone");document.body.classList.remove("on")},1500)}
addEventListener("keydown",e=>{const k=e.key;if(!on){if(["Enter"," ","p","P"].includes(k)){e.preventDefault();power()}return}
  if(!E.guide.hidden){if(k==="ArrowUp"){gsel=(gsel-1+D.ch.length)%D.ch.length;drawGuide()}else if(k==="ArrowDown"){gsel=(gsel+1)%D.ch.length;drawGuide()}else if(k==="Enter"){guide(false);tune(gsel)}else if(["Escape","g","G","Backspace","GoBack","BrowserBack"].includes(k))guide(false);else return;e.preventDefault();return}
  const m={ArrowUp:"up",ChannelUp:"up",PageUp:"up",ArrowDown:"down",ChannelDown:"down",PageDown:"down",ArrowRight:"volup",ArrowLeft:"voldn",Enter:"guide",g:"guide",G:"guide",m:"mute",M:"mute",f:"full",F:"full",i:"info",I:"info",n:"next",N:"next",s:"skip",S:"skip",a:"shape",A:"shape",p:"power",P:"power"};
  if(m[k]){e.preventDefault();A[m[k]]()}else if(/^\d$/.test(k)){digits=(digits+k).slice(-2);num(digits.length<2?digits+"–":digits);clearTimeout(dT);dT=setTimeout(()=>{const n=+digits;digits="";tuneN(n)},digits.length<2?1500:500)}});
for(const n of["mousedown","pointerdown"])E.bar.addEventListener(n,e=>{if(e.target.closest("[data-a]"))e.preventDefault()});
let sw=null;E.tv.addEventListener("pointerdown",e=>{sw=on&&e.isPrimary?{x:e.clientX,y:e.clientY,t:performance.now()}:null});
addEventListener("pointerup",e=>{if(!sw)return;const x=e.clientX-sw.x,y=e.clientY-sw.y,t=performance.now()-sw.t;sw=null;if(on&&Math.abs(x)>40&&Math.abs(x)>Math.abs(y)*1.3&&t<900)A[x<0?"up":"down"]();else if(on&&e.pointerType!=="mouse"&&Math.abs(x)<14&&Math.abs(y)<14&&t<600)document.body.classList.contains("awake")?doze():wake(5000)});addEventListener("pointercancel",()=>{sw=null});
let wT;const doze=()=>{clearTimeout(wT);document.body.classList.remove("awake")},wake=ms=>{document.body.classList.add("awake");clearTimeout(wT);wT=setTimeout(doze,ms||2800)};
addEventListener("pointermove",e=>{if(e.pointerType==="mouse")wake()},{passive:true});E.bar.addEventListener("pointerdown",e=>{if(document.body.classList.contains("awake"))wake(5000)},{passive:true});
addEventListener("blur",()=>setTimeout(()=>{const a=document.activeElement;if(a&&a.tagName==="IFRAME"){a.blur();window.focus()}},250));
$("#power").onclick=power;E.start.onclick=power;shape();
window.onYouTubeIframeAPIReady=()=>{const m=navigator.deviceMemory||8,n=AP||(navigator.hardwareConcurrency||4)<4||m<3?4:m<4?6:9;K=Math.min(4,n-3);for(let i=0;i<n;i++)i?setTimeout(mk,700+i*130,i):mk(0)};
{const s=document.createElement("script");s.src="https://www.youtube.com/iframe_api";document.head.append(s)}
fetch("tv.json?v=36").then(r=>r.json()).then(j=>{D=j;ci=Math.min(LS.g("ch",2),D.ch.length-1);$("#power").disabled=false;loop();setInterval(loop,120);
  window.__tv={D,at,segs,slots,slotAt,bday,tune,tuneN,go,P,state:()=>({ci,on,ready,bad:[...bad],shown:cur&&cur.shown,k:cur&&cur.x.k,ty:cur&&cur.x.ty,id:cur&&cur.x.id,st:cur&&cur.p&&cur.p.st,w:cur&&cur.p&&cur.p.raw,pool:P.map(p=>(p===front?"*":"")+(p.uid?p.x.k:"-")+p.st+(p.hold?"h":p.warm?"w":""))})}}).catch(()=>{$("#power").title="節目資料載入失敗，請重新整理"});
})();
