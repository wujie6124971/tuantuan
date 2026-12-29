/* ========== 存档与公共 ========== */
const rnd=n=>Math.floor(Math.random()*n), W=7, H=9, KEY='tuantuan-v3';
let P=null;
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(P))}catch(e){}};
const mid=e=>{const r=e.getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2]};
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;

let ac;
function tone(f,t=0,d=.16,v=.13,type='sine'){
  if(P&&P.mute)return; try{ac=ac||new(window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume();
  const a=ac.createOscillator(),g=ac.createGain(),n=ac.currentTime+t;a.type=type;a.frequency.value=f;g.gain.setValueAtTime(0,n);g.gain.linearRampToValueAtTime(v,n+.012);g.gain.exponentialRampToValueAtTime(.001,n+d);a.connect(g).connect(ac.destination);a.start(n);a.stop(n+d+.02)}catch(e){}
}
const SC=[0,2,4,7,9,12,14,16];
const SFX={up:()=>tone(620,0,.07,.06),put:()=>{tone(300,0,.09,.13);tone(440,.04,.09,.08)},no:()=>tone(190,0,.16,.1,'triangle'),
 pop:n=>tone(420*2**(SC[n%8]/12),0,.11,.12,'triangle'), tick:n=>{tone(700*2**(SC[n%8]/12),0,.09,.12);tone(1400*2**(SC[n%8]/12),0,.05,.04)},
 mg:l=>[0,4,7].forEach((s,i)=>tone(440*2**((s+l*2)/12),i*.055,.26,.12)),box:()=>{tone(240,0,.12,.13,'triangle');tone(660,.07,.14,.08)},
 ok:()=>[784,988,1318].forEach((f,i)=>tone(f,i*.08,.35,.12)),coin:()=>{tone(988,0,.08,.09);tone(1318,.07,.25,.09)},win:()=>[523,659,784,1046,1318].forEach((f,i)=>tone(f,i*.12,.5,.13)),meow:()=>{tone(700,0,.14,.1,'triangle');tone(980,.08,.2,.1,'triangle');tone(620,.24,.22,.08,'triangle')}};
const buzz=n=>{try{navigator.vibrate&&navigator.vibrate(n)}catch(e){}};
function sparks(x,y,n=10){
  if(calm)return;
  for(let i=0;i<n;i++){const e=document.createElement('div');e.className='spark';e.style.left=x-8+'px';e.style.top=y-8+'px';
   e.innerHTML=i%2?star():`<span style="color:${['#F2788F','#6DBF8B'][i>>1&1]}">♥</span>`;document.body.append(e);
   const a=i/n*6.283+Math.random()*.5,r=34+rnd(34);
   e.animate([{transform:'scale(.3)'},{transform:`translate(${Math.cos(a)*r}px,${Math.sin(a)*r}px) scale(1.1)`,opacity:1,offset:.6},{transform:`translate(${Math.cos(a)*r*1.2}px,${Math.sin(a)*r*1.2+20}px) scale(.2)`,opacity:0}],{duration:520+rnd(180),easing:'ease-out'}).onfinish=()=>e.remove()}
}
/* 让一个图案从 A 飞到 B */
function fly(html,[x,y],[tx,ty],size,done,ms=420){
  const e=document.createElement('div');e.className='spark';e.innerHTML=html;Object.assign(e.style,{left:x-size/2+'px',top:y-size/2+'px',width:size+'px',height:size+'px'});document.body.append(e);
  e.animate([{transform:'scale(.6)'},{transform:`translate(${(tx-x)*.5}px,${(ty-y)*.5-34}px) scale(1.15)`,offset:.5},{transform:`translate(${tx-x}px,${ty-y}px) scale(.85)`}],{duration:calm?1:ms,easing:'ease-in-out'}).onfinish=()=>{e.remove();done&&done()};
}
let toT;
function toast(t){const e=$('toast');e.textContent=t;e.hidden=false;clearTimeout(toT);toT=setTimeout(()=>e.hidden=true,2100)}
const modal=h=>{$('win').firstElementChild.innerHTML=h;$('win').hidden=false};
const again=(e,c)=>{if(!e)return;e.classList.remove(c);void e.offsetWidth;e.classList.add(c)};
function purse(){document.querySelectorAll('.purse').forEach(e=>e.innerHTML=coin+P.gold)}

/* ========== 棋盘规则 ==========
   格子：null 空；{c,l,s}，s 0 能动 / 1 包着（拿一样的来合就解开）/ 2 纸箱（旁边合成就拆开） */
const PAY=[0,1,2,5,10,19,35], units=l=>2**(l-1);
const LAY=['PPbbbQQ','PPbwbQQ','bbw.wbb','bw.G.wb','bw...wb','bbw.wbb','bbbwbbb','RRbbbTT','RRbbbTT'];
const WR='sweet4 sweet1 sweet2 sweet2 sweet1 sweet3 sweet2 sweet1 sweet3 sweet4'.split(' ');
const BX='flower2 coin1 flower3 flower1 g_flower1 beauty1 flower2 coin1 sweet3 craft1 flower1 drink1 coin1 beauty2 drink2 g_beauty1 sweet2 flower3 coin2 craft2 g_sweet1 beauty1 drink1 craft1 coin1 beauty3 sweet3 g_craft1 coin2 flower2 drink3 craft3'.split(' ');
const cut=s=>({c:s.slice(0,-1),l:+s.slice(-1)});
const PACK={P:[0,0,3,'#ffb3cf','g_flower1 coin2 sweet3'],Q:[5,0,5,'#a9d8f7','g_beauty2 coin2'],R:[0,7,8,'#b8ecdd','g_craft2 coin3'],T:[5,7,12,'#cdb8ff','g_sweet2 coin3 coin3']};
function newGame(){
  let w=0,b=0; const cells=[];
  LAY.join('').split('').forEach(k=>cells.push(k==='b'?{...cut(BX[b++%BX.length]),s:2}:k==='w'?{...cut(WR[w++]),s:1}:k==='G'?{c:'g_sweet',l:2,s:0}:null));
  P={v:4,day:1,gold:0,mute:0,cells,packs:Object.values(PACK).map(([x,y,day,k,g])=>({x,y,day,k,g:g.split(' ').map(cut)})),od:[],earn:0,closed:0,inbox:[],store:[],slots:6,seen:{g_sweet2:1},
     rooms:['bed'],cur:'bed',wall:{bed:'old'},floor:{bed:'wood'},own:{},put:{bed:[{id:1,k:'catbox',...DEFAULT_POSE.catbox}]},bag:{},goods:{},lv:0,cat:0,uid:2};
  P.od=mkOrders(1);
}
const covered=i=>P.packs.some(p=>{const x=i%W,y=i/W|0;return x>=p.x&&x<p.x+2&&y>=p.y&&y<p.y+2});
const nb=i=>{const x=i%W,o=[];if(x)o.push(i-1);if(x<W-1)o.push(i+1);if(i>=W)o.push(i-W);if(i<W*(H-1))o.push(i+W);return o};
const dist=(a,b)=>Math.hypot(a%W-b%W,(a/W|0)-(b/W|0));
const emptyNear=i=>{let b=-1,d=99;P.cells.forEach((c,j)=>{if(c||covered(j))return;const q=dist(i,j)+(j/W|0)*.001;if(q<d){d=q;b=j}});return b};
const canMerge=(a,b)=>{const A=P.cells[a],B=P.cells[b];return a!==b&&A&&B&&!A.s&&B.s<2&&A.c===B.c&&A.l===B.l&&A.l<maxL(A.c)};
const spy=(c,l)=>{const k=c+l;if(P.seen[k])return false;P.seen[k]=1;return true};
/* 手里能产出哪些系列，最高接几级的单 */
function chains(){
  const r={}, up=(c,m)=>r[c]=Math.max(r[c]||0,m);
  [...P.cells.filter(c=>c&&!c.s),...P.store,...P.inbox].forEach(g=>{if(!isGen(g.c)||g.l<2)return;const f=g.c.slice(2);up(f,g.l>2?6:5);if(f==='sweet'&&g.l>2)up('drink',g.l>3?6:5)});
  return r;
}
function mkOrders(day){
  if(day===1)return[[['sweet',2]],[['sweet',3]],[['sweet',2],['sweet',3]],[['sweet',4]]].map((w,i)=>order(w,i));
  const ch=chains(), ks=Object.keys(ch).sort(()=>Math.random()-.5), n=Math.min(8,3+Math.floor(day*.6)), top=[0,3,4,4,5,5,5][day]||6;
  let left=Math.min(210,12+day*15), out=[], t=0;
  for(let i=0;i<n;i++){
    const w=[], m=Math.random()<.45?2:1;
    for(let j=0;j<m;j++){ const c=ks[t++%ks.length], cap=Math.min(top,ch[c]); let l=2+rnd(cap-1); if(i===n-1&&!j)l=cap;
      while(l>2&&units(l)>left/(n-i)*1.7)l--; left-=units(l); w.push([c,l]) }
    out.push(order(w,i+day*3));
  }
  return out;
}
const order=(w,who)=>({w:w.map(([c,l])=>({c,l})),who:who%24,pay:w.reduce((a,[,l])=>a+PAY[l],w.length>1?2:1)});
/* 每个想要的东西对应哪一格；凑不齐的是 -1 */
function plan(q){const used=[];return q.w.map(t=>{const i=P.cells.findIndex((c,i)=>c&&!c.s&&c.c===t.c&&c.l===t.l&&!used.includes(i));if(i>=0)used.push(i);return i})}
const ready=q=>!q.ok&&plan(q).every(i=>i>=0);
const live=()=>{const a=P.od.filter(q=>!q.ok).slice(0,3);return[...a.filter(ready),...a.filter(q=>!ready(q))]};
const DROP={2:[.82,1],3:[.6,.9,1],4:[.4,.78,1]};
function spawn(i){
  const g=P.cells[i], to=emptyNear(i); if(to<0)return -1;
  let c=g.c.slice(2);
  if(c==='sweet'&&g.l>2){ const need={sweet:0,drink:0}; live().forEach(q=>q.w.forEach(t=>{if(t.c in need)need[t.c]++})); const p=need.drink===need.sweet?.5:need.drink>need.sweet?.72:.28; if(Math.random()<p)c='drink' }
  const r=Math.random(), l=DROP[g.l].findIndex(p=>r<p)+1;
  P.cells[to]={c,l,s:0}; return to;
}
function open1(j){const b=P.cells[j];b.s=b.c==='coin'?0:1;return j}
function merge(a,b){
  const A=P.cells[a]; P.cells[a]=null; P.cells[b]={c:A.c,l:A.l+1,s:0};
  return nb(b).filter(j=>P.cells[j]&&P.cells[j].s===2&&!covered(j)).map(open1);
}
function deliver(q){plan(q).forEach(i=>P.cells[i]=null);q.ok=1;P.gold+=q.pay;P.earn+=q.pay}
const sellPrice=t=>Math.floor((PAY[t.l]||0)/3);
const COINV=[0,3,8,20];
const CHEST={1:'g_flower2',2:'g_sweet2 coin1',3:'g_beauty1 coin2',4:'g_beauty1 g_flower1',5:'g_craft1 coin2',6:'g_craft1 g_flower1'};
const FAM=['g_sweet','g_flower','g_beauty','g_craft'];
const chest=d=>(CHEST[d]||`${FAM[d%4]}${d%3?1:2} ${FAM[(d+1)%4]}1 coin2`).split(' ').map(cut);
function newDay(){
  P.day++; P.closed=0; P.earn=0; const op=P.packs.filter(p=>p.day<=P.day); P.packs=P.packs.filter(p=>p.day>P.day);
  op.forEach(p=>p.g.forEach((g,i)=>{P.cells[p.y*W+p.x+(i%2)+(i>>1)*W]={...g,s:0}}));
  P.od=mkOrders(P.day);
  /* 第 4 天起，搬家公司每天早上再送几个箱子，棋盘太满就少送 */
  P.sent=0; if(P.day>3){ const ks=Object.keys(chains()), em=P.cells.map((c,i)=>i).filter(i=>!P.cells[i]&&!covered(i)).sort(()=>Math.random()-.5);
    P.sent=Math.max(0,Math.min(4+rnd(4),em.length-20)); em.slice(0,P.sent).forEach((i,k)=>{P.cells[i]=k%4===3?{c:'coin',l:1+rnd(2),s:2}:{c:ks[rnd(ks.length)],l:1+rnd(3),s:2}}) }
  save(); return op;
}
function shutDay(){const g=chest(P.day);P.closed=1;P.inbox.push(...g);if(P.day===1){P.bag.rack=(P.bag.rack||0)+1;P.goods.chips=(P.goods.chips||0)+6}save();return g}

/* ========== 棋盘画面 ========== */
let cell=48, sel=-1, els=[], keys=[], last=0, sold=null, chain=0;
function layout(){
  const m=$('mid').getBoundingClientRect(); cell=Math.floor(Math.min((m.width-14)/W,(m.height-14)/H,66));
  const b=$('board'); b.style.width=cell*W+'px'; b.style.height=cell*H+'px';
  if(!els.length){b.innerHTML=P.cells.map((_,i)=>`<div class="c${(i+(i/W|0)*0)%2?' o':''}" data-i="${i}"></div>`).join('')+'<div id="packs"></div><div id="frame" hidden></div>';els=[...b.querySelectorAll('.c')]}
  els.forEach((e,i)=>Object.assign(e.style,{left:i%W*cell+'px',top:(i/W|0)*cell+'px',width:cell+'px',height:cell+'px'}));
}
const face1=c=>!c?'':c.s===2?CRATE:c.s===1?sprite(c.c,c.l)+WRAP:sprite(c.c,c.l)+(isGen(c.c)&&c.l>1?'<b class="zap"></b>':'');
function draw(pop=[]){
  const want=new Set(); live().forEach(q=>plan(q).forEach(i=>i>=0&&want.add(i)));
  P.cells.forEach((c,i)=>{const k=c?c.c+c.l+c.s:'';if(keys[i]!==k){keys[i]=k;els[i].innerHTML=face1(c)}
    els[i].className=`c${i%2?' o':''}${c?' s'+c.s:''}${want.has(i)?' want':''}`});
  pop.forEach(i=>again(els[i],'pop'));
  const packKey=cell+'_'+P.packs.map(p=>p.day).join(',');
  if($('packs').dataset.key!==packKey){
    $('packs').dataset.key=packKey;
    $('packs').innerHTML=P.packs.map(p=>`<div class="pk" data-d="${p.day}" style="left:${p.x*cell}px;top:${p.y*cell}px;width:${cell*2}px;height:${cell*2}px">${CASE(p.day,p.k)}</div>`).join('');
  }
  orders(); info(); purse(); save();
}
function orders(){
  const n=P.od.filter(q=>q.ok).length;
  $('day').innerHTML=`第${P.day}天`;
  const box=P.inbox[0]?`<button class="chip in" data-in="1" aria-label="收下${nameOf(P.inbox[0].c,P.inbox[0].l)}">${sprite(P.inbox[0].c,P.inbox[0].l)}<small>${P.inbox.length>1?'收下 ×'+P.inbox.length:'收下'}</small></button>`:'';
  const html=`<div class="orderTools${box?' loaded':''}">${box}<div class="chip">${pic('gift','礼')}<small>${n}/${P.od.length}</small></div></div>`+
   live().map(q=>{const pl=plan(q),ok=pl.every(i=>i>=0);return `<div class="card${ok?' ok':''}" data-q="${P.od.indexOf(q)}"><span class="g">${guest(q.who)}</span><span class="r"><span class="w">${q.w.map((t,i)=>`<button class="t${pl[i]>=0?' y':''}" data-c="${t.c}" data-l="${t.l}" aria-label="${nameOf(t.c,t.l)}">${sprite(t.c,t.l)}</button>`).join('')}</span><button class="b">${ok?'交货':''}${coin}${q.pay}</button></span></div>`}).join('');
  const orders=$('orders');
  if(orders.rendered!==html){orders.innerHTML=html;orders.rendered=html}
}
function info(){
  const c=P.cells[sel], f=$('frame'), i=$('info'); f.hidden=!c||c.s===2; if(c)Object.assign(f.style,{left:sel%W*cell+'px',top:(sel/W|0)*cell+'px',width:cell+'px',height:cell+'px'});
  let t='<p>点篮子出东西，两个一样的拖到一起</p>', a='';
  if(sold&&!c){t=`<p><b>卖掉了${nameOf(sold.c,sold.l)}</b></p>`;a='<button class="mini" data-a="back">撤回</button>'}
  else if(c&&c.s===2)t='<p><b>纸箱</b>在它旁边合成一次就拆开</p>';
  else if(c){
    const nm=nameOf(c.c,c.l), nx=c.l<maxL(c.c)?nameOf(c.c,c.l+1):'';
    t=`<p data-a="chain"><b>${nm} · ${c.l}级</b>${c.s?'拿一个一样的来合，就能解开':isGen(c.c)?(c.l>1?'连着点它出东西':'两个合成篮子才能用'):nx?`再合一次变${nx}`:'已经是最高级啦'}</p>`;
    if(!c.s){ if(c.c==='coin')a=`<button class="mini" data-a="cash">收下 ${COINV[c.l]}</button>`; else if(!isGen(c.c))a=(c.l>2?'<button class="mini m" data-a="take">带回家</button>':'')+`<button class="mini" data-a="sell">${sellPrice(c)?'卖 '+sellPrice(c):'丢掉'}</button>` }
  }
  i.innerHTML=`<button id="box" aria-label="储物柜">${pic('box','柜')}<small>${P.store.length}/${P.slots}</small></button>${t}${a}`;
}
const at=i=>mid(els[i]);
function tapCell(i){
  const c=P.cells[i]; sold=null;
  if(!c){sel=-1;info();return}
  const was=sel===i; sel=i;
  if(c.s===2){again(els[i],'no');SFX.no();info();return}
  if(!c.s&&isGen(c.c)&&c.l>1){
    const to=spawn(i); if(to<0){again(els[i],'no');SFX.no();toast('放满啦，先合一合，或收进储物柜');info();return}
    const n=P.cells[to]; chain++; SFX.pop(chain); buzz(6); again(els[i],'squash');
    const fresh=spy(n.c,n.l); draw(); els[to].classList.add('hide');
    fly(sprite(n.c,n.l),at(i),at(to),cell,()=>{els[to].classList.remove('hide');again(els[to],'pop')},230); if(fresh)toast(`新发现：${nameOf(n.c,n.l)}`); return;
  }
  if(!c.s&&c.c==='coin'&&was){cash(i);return}
  SFX.up(); info();
}
function cash(i){const v=COINV[P.cells[i].l],a=at(i);P.cells[i]=null;P.gold+=v;P.earn+=v;sel=-1;draw();coinTo(a,v)}
function coinTo(a,v){for(let k=0;k<Math.min(5,1+v/5);k++)setTimeout(()=>fly(coin,a,mid($('game').hidden?document.querySelector('#home .purse'):document.querySelector('#game .purse')),26,()=>{SFX.coin();document.querySelectorAll('.purse').forEach(e=>again(e,'up'))},560),k*80)}
function doMergeUI(a,b){
  const op=merge(a,b), n=P.cells[b]; sel=b; chain=0; draw([b,...op]); SFX.mg(n.l); buzz(14); sparks(...at(b),6+n.l*2);
  op.forEach((j,k)=>setTimeout(()=>{SFX.box();sparks(...at(j),6)},120+k*90));
  if(spy(n.c,n.l)){ if(isGen(n.c)&&n.l>2)genCard(n); else toast(`新发现：${nameOf(n.c,n.l)}！`)}
}
function genCard(n){
  const f=n.c.slice(2), more=f==='sweet'?(n.l===3?'现在还会掉出饮品':'更容易掉出高级货'):n.l===3?'能接 6级的订单了':'更容易掉出高级货';
  setTimeout(()=>{SFX.win();modal(`<h2>新工具！</h2><div class="pv one">${sprite(n.c,n.l)}</div><p><b>${nameOf(n.c,n.l)}</b><br>${more}</p><button class="btn big" data-a="close">太好啦</button>`)},420);
}
function chainCard(c,l){
  if(!c)return; const g=isGen(c), m=maxL(c);
  modal(`<h2>${g?GK[c.slice(2)][1]+'工具':{sweet:'甜品',drink:'饮品',flower:'花草',beauty:'梳妆',craft:'手工',coin:'金币'}[c]}</h2><div class="chain">${Array.from({length:m},(_,i)=>{const s=P.seen[c+(i+1)]||i+1<=l;return `<div class="${i+1===l?'on':''}${s?'':' un'}">${s?sprite(c,i+1):'<i>?</i>'}<small>${s?nameOf(c,i+1):'还没见过'}</small></div>`}).join('')}</div><p>${g?'2级起能点出东西，级别越高掉得越好':IT[c].from?`从「${IT[c].from}」里点出来`:'合成更大的再收下更划算'}</p><button class="btn" data-a="close">知道了</button>`);
}
function storeCard(){
  const more=20+(P.slots-6)*15;
  modal(`<h2>储物柜</h2><div class="chain">${Array.from({length:P.slots},(_,i)=>{const t=P.store[i];return t?`<button data-a="out" data-k="${i}" aria-label="拿出${nameOf(t.c,t.l)}">${sprite(t.c,t.l)}<small>${nameOf(t.c,t.l)}</small></button>`:'<div class="un"><i></i><small>空</small></div>'}).join('')}</div><p>把东西拖到柜子图标上就能收进来，点一下拿出来</p><button class="btn" data-a="slot" ${P.gold<more||P.slots>=18?'disabled':''}>${P.slots>=18?'已经最大了':`加 2 格（${more} 金币）`}</button><button class="btn" data-a="close">关上</button>`);
}
let busy=false;
function deliverUI(q){
  const card=$('orders').querySelector(`[data-q="${P.od.indexOf(q)}"]`), g=card.querySelector('.g'), to=mid(g), pl=plan(q), im=pl.map(i=>[sprite(P.cells[i].c,P.cells[i].l),at(i)]);
  busy=true; sel=-1; deliver(q); pl.forEach(i=>{els[i].innerHTML='';keys[i]=''}); save(); g.classList.add('yay'); SFX.ok(); buzz(20);
  im.forEach(([h,a])=>fly(h,a,to,cell)); setTimeout(()=>{sparks(...to,12);coinTo(mid(card),q.pay)},420);
  setTimeout(()=>{busy=false;draw();if(P.od.every(q=>q.ok))setTimeout(closeUI,650)},1000);
}

/* ========== 拖拽 ========== */
let D=null;
function target(x,y){
  const r=els[0].getBoundingClientRect(), fx=(x-r.left)/cell, fy=(y-r.top)/cell;
  if(fx<-.4||fy<-.4||fx>W+.4||fy>H+.4)return -1;
  let best=-1,bd=.95; /* 手指没对准时，优先吸到旁边能合的那格 */
  for(let i=0;i<W*H;i++)if(canMerge(D.i,i)){const d=Math.hypot(i%W+.5-fx,(i/W|0)+.5-fy);if(d<bd){bd=d;best=i}}
  if(best>=0)return best; const cx=Math.floor(fx),cy=Math.floor(fy); return cx<0||cy<0||cx>=W||cy>=H?-1:cy*W+cx;
}
$('game').addEventListener('pointerdown',e=>{
  last=Date.now(); $('hand').hidden=true;
  if(D||busy||(e.button||0)>0)return; const el=e.target.closest('.c'); if(!el)return; e.preventDefault();
  D={i:+el.dataset.i,x:e.clientX,y:e.clientY,id:e.pointerId,on:false};
});
addEventListener('pointermove',e=>{
  if(!D||e.pointerId!==D.id)return; last=Date.now();
  if(!D.on){ if(Math.hypot(e.clientX-D.x,e.clientY-D.y)<7)return; const c=P.cells[D.i]; if(!c||c.s){D=null;return}
    D.on=true; sel=D.i; sold=null; info(); $('frame').hidden=true; D.g=document.createElement('div'); D.g.className='ghost'; D.g.style.width=D.g.style.height=cell+'px'; D.g.innerHTML=sprite(c.c,c.l); document.body.append(D.g); els[D.i].classList.add('hide');
    P.cells.forEach((_,i)=>canMerge(D.i,i)&&els[i].classList.add('same')); }
  D.g.style.transform=`translate(${e.clientX-cell/2}px,${e.clientY-cell/2-(e.pointerType==='mouse'?0:12)}px) scale(1.22)`;
  const b=$('box').getBoundingClientRect(); D.box=e.clientX>b.left-8&&e.clientX<b.right+8&&e.clientY>b.top-8; $('box').classList.toggle('hot',D.box);
  const t=D.box?-1:target(e.clientX,e.clientY); if(t!==D.t){els[D.t]?.classList.remove('aim');D.t=t;if(t>=0&&t!==D.i)els[t].classList.add('aim')}
});
function drop(ok){
  const d=D; D=null; if(!d)return; if(!d.on){if(ok)tapCell(d.i);return}
  d.g.remove(); $('box').classList.remove('hot'); const a=d.i,b=ok?d.t??-1:-1,A=P.cells[a];
  if(ok&&d.box){ if(P.store.length>=P.slots){toast('储物柜满了');SFX.no()}else{P.store.push({c:A.c,l:A.l});P.cells[a]=null;sel=-1;SFX.put()} draw(); return }
  if(b>=0&&canMerge(a,b)){doMergeUI(a,b);return}
  if(b>=0&&b!==a&&!covered(b)&&(!P.cells[b]||!P.cells[b].s)){const B=P.cells[b];P.cells[b]=A;P.cells[a]=B;sel=b;SFX.put();draw([b]);return}
  if(b>=0&&b!==a)SFX.no(); draw();
}
addEventListener('pointerup',e=>{if(D&&e.pointerId===D.id)drop(true)});
addEventListener('pointercancel',e=>{if(D&&e.pointerId===D.id)drop(false)});
$('orders').onclick=e=>{
  if(busy)return; const n=e.target.closest('[data-in]');
  if(n){const to=emptyNear(31);if(to<0){toast('没有空格了，先腾一格');SFX.no();return}const g=P.inbox.shift(),a=mid(n);P.cells[to]={...g,s:0};spy(g.c,g.l);draw();els[to].classList.add('hide');fly(sprite(g.c,g.l),a,at(to),cell,()=>{els[to].classList.remove('hide');again(els[to],'pop');SFX.put()});return}
  const k=e.target.closest('.card'); if(!k)return; const q=P.od[k.dataset.q]; if(ready(q)){deliverUI(q);return}
  const t=e.target.closest('.t'); if(t)chainCard(t.dataset.c,+t.dataset.l); else toast('还没凑齐，点图标看怎么合');
};
$('info').onclick=e=>{
  if(e.target.closest('#box')){storeCard();return} const a=e.target.closest('[data-a]')?.dataset.a, c=P.cells[sel]; if(!a||busy)return;
  if(a==='back'){const to=emptyNear(sold.i);if(to<0)return;P.gold-=sold.v;P.cells[to]={c:sold.c,l:sold.l,s:0};sel=to;sold=null;draw([to]);return}
  if(!c)return;
  if(a==='chain')chainCard(c.c,c.l); else if(a==='cash')cash(sel);
  else if(a==='sell'){const v=sellPrice(c);sold={...c,i:sel,v};P.cells[sel]=null;P.gold+=v;sel=-1;SFX.put();draw()}
  else if(a==='take'){const k=c.c+':'+c.l;P.goods[k]=(P.goods[k]||0)+1;P.cells[sel]=null;sel=-1;SFX.ok();draw();toast(`${nameOf(c.c,c.l)}带回家了，可以摆到货架上`)}
};

/* ========== 小手提示：闲下来就指一步 ========== */
function hintStep(){
  const r=live().find(ready); if(r)return[mid($('orders').querySelector(`[data-q="${P.od.indexOf(r)}"] .b`))];
  const f=[];P.cells.forEach((c,i)=>{if(c&&!c.s)for(let j=0;j<W*H;j++)if(canMerge(i,j)&&(P.cells[j].s||j>i))f.push([i,j])});
  if(f.length){f.sort((a,b)=>(P.cells[b[1]].s-P.cells[a[1]].s)||(P.cells[a[0]].l-P.cells[b[0]].l));return[at(f[0][0]),at(f[0][1])]}
  if(emptyNear(31)<0)return null; const ks=new Set(live().flatMap(q=>q.w.map(t=>t.c==='drink'?'g_sweet':'g_'+t.c))), g=P.cells.findIndex(c=>c&&!c.s&&isGen(c.c)&&c.l>1&&ks.has(c.c)); return g>=0?[at(g)]:null;
}
setInterval(()=>{
  if(!P||$('game').hidden||!$('win').hidden||D||busy||P.closed||!$('hand').hidden)return;
  if(Date.now()-last<(P.day===1&&P.earn<9?2200:9000))return; const s=hintStep(); if(!s)return;
  const h=$('hand'), r=document.querySelector('.app').getBoundingClientRect(), t=([x,y],k=1)=>`translate(${x-r.left-14}px,${y-r.top-6}px) scale(${k})`; h.hidden=false;
  if(calm){
    h.style.transform=t(s[0]);
    const step=last;
    setTimeout(()=>{if(last===step){h.hidden=true;last=Date.now()}},2000);
    return;
  }
  const a=h.animate(s[1]?[{transform:t(s[0]),opacity:0},{transform:t(s[0],.85),opacity:1,offset:.2},{transform:t(s[1],.85),opacity:1,offset:.8},{transform:t(s[1]),opacity:0}]:[{transform:t(s[0]),opacity:0},{transform:t(s[0]),opacity:1,offset:.2},{transform:t(s[0],.8),opacity:1,offset:.5},{transform:t(s[0]),opacity:1,offset:.8},{transform:t(s[0]),opacity:0}],{duration:1500,iterations:2}); a.onfinish=()=>{h.hidden=true;last=Date.now()-(P.day===1?600:4000)};
},500);

/* ========== 打烊与新的一天 ========== */
let bnT;
function banner(t){const b=$('banner');b.innerHTML=`<div><b>第${P.day}天</b>${t}</div>`;b.hidden=true;void b.offsetWidth;b.hidden=false;clearTimeout(bnT);bnT=setTimeout(()=>b.hidden=true,1900)}
function closeUI(){
  if(P.closed||!P.od.every(q=>q.ok))return; const d=P.day,n=P.od.length,e=P.earn,g=shutDay();
  modal(`<h2>第${d}天，打烊啦！</h2><div id="stars">${star(1).repeat(3)}</div><p>招待了 ${n} 位客人，赚了 <b>${e}</b> 金币</p><div class="gifts">${g.map(t=>`<div>${sprite(t.c,t.l)}<small>${nameOf(t.c,t.l)}</small></div>`).join('')}${d===1?`<div>${furPic('rack')}<small>原木货架</small></div><div>${goodArt('chips')}<small>薯片 ×6</small></div>`:''}</div><button class="btn big" data-a="mall">回家逛商店</button><button class="btn" data-a="next">直接开始第${d+1}天</button>`);
  SFX.win(); sparks(innerWidth/2,innerHeight*.3,18);
}
const DT=['','','隔壁都来串门了','晒晒太阳收收货','慢慢来，不着急','今天客人有点多','适合喝奶茶的一天','猫咪在打呼噜','街角飘来花香'];
function enter(){
  let op=[],nw=false; if(P.closed){op=newDay();nw=true}
  $('home').hidden=true;$('game').hidden=false;$('win').hidden=true;$('shop').hidden=true;sel=-1;sold=null;last=Date.now();layout();draw();
  if(nw)banner(op.length?'行李箱可以打开啦！':P.sent&&P.day%2?`搬家公司送来 ${P.sent} 个箱子`:DT[P.day]||DT[2+P.day%7]); else if(P.day===1&&!P.earn&&!P.seen.hi){P.seen.hi=1;banner('搬来新家，先收拾收拾')}
  op.forEach(p=>setTimeout(()=>{const j=p.y*W+p.x;sparks(...at(j),14);SFX.box();draw([j,j+1,j+W,j+W+1].filter(k=>P.cells[k]))},900));
}
