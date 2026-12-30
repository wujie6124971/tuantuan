/* 小屋。落地物 (x,v) 是底面中心，壁挂 (x,v) 是沿墙距离和中心高度。 */
const DX=72*.70711, DY=72*.35355, DZ=72*.86603, EPS=1e-6;
const project=(x,v,z=0)=>[(x-v)*DX,(x+v-10)*DY-z*DZ];
const unproject=(u,y)=>[(y/DY+10+u/DX)/2,(y/DY+10-u/DX)/2];
const isWall=t=>FUR[t.k].t==='wall';
const pointOf=t=>isWall(t)?project(t.f?0:t.x,t.f?t.x:0,t.v):project(t.x,t.v);
const half=n=>Math.round(n*2)/2;
function faceWall(t,u){
  if(t.manual||FUR[t.k].t!=='floor')return;
  // 中线附近保留上一个朝向，避免手指轻微抖动时反复换图。
  if(Math.abs(u)>DX/4)t.f=+(u<0);
}
function boxOf(t){
  const [w,d]=FUR[t.k].size;
  const [a,b]=t.f&&!isWall(t)?[d/2,w/2]:[w/2,d/2];
  return {l:t.x-a,r:t.x+a,b:t.v-b,f:t.v+b};
}
const separated=(a,b)=>a.r<=b.l+EPS||a.f<=b.b+EPS;
function legal(t,items,yard=false){
  const a=boxOf(t),wall=isWall(t);
  if(!Number.isFinite(t.x)||!Number.isFinite(t.v))return false;
  if(!wall&&(half(t.x)!==t.x||half(t.v)!==t.v))return false;
  if((wall&&yard)||a.l < -EPS||a.r>10+EPS||a.b<(wall ? .9 : 0)-EPS||a.f>(wall?8.4:10)+EPS)return false;
  return !items.some(q=>{
    if(q===t||q.k==='cat'||FUR[q.k].t!==FUR[t.k].t||wall&&q.f!==t.f)return false;
    const b=boxOf(q);
    return !separated(a,b)&&!separated(b,a);
  });
}
// 地面穷举半格中心。墙面还有非整格挂件，补齐贴边、贴邻和原位置的候选点。
function nearest(t,items,yard=false){
  if(isWall(t)&&yard)return null;
  const xs=new Set(),vs=new Set(),a=boxOf({...t,x:0,v:0});
  for(let i=0;i<=10;i+=.5){xs.add(i);vs.add(i)}
  if(isWall(t)){
    xs.add(t.x).add(a.r).add(10-a.r);vs.add(t.v).add(.9+a.f).add(8.4-a.f);
    for(const o of items)if(isWall(o)&&o.f===t.f){
      const b=boxOf(o);xs.add(b.l-a.r).add(b.r+a.r);vs.add(b.b-a.f).add(b.f+a.f);
    }
  }
  let best=null,dist=Infinity;
  for(const x of xs)for(const v of vs){
    const d=(x-t.x)**2+(v-t.v)**2;
    if(d>=dist)continue;
    const p={...t,x,v};
    if(legal(p,items,yard)){dist=d;best=p}
  }
  return best;
}
function turn(t,items,yard=false){
  const q={...t,f:1-t.f},rest=items.filter(o=>o!==t);
  if(FUR[t.k].t==='floor')q.manual=true;
  return legal(q,rest,yard)?q:nearest(q,rest,yard);
}
// 所有落地长方体的 z 区间都从零开始。沿视线 x、v 同增，
// 若两轴给出相反顺序，投影只可能在边界相切，不建立依赖。
function depthOrder(items){
  const boxes=items.map(boxOf),edges=items.map(()=>[]),degree=items.map(()=>0);
  for(let i=0;i<items.length;i++)for(let j=i+1;j<items.length;j++){
    const ab=separated(boxes[i],boxes[j]),ba=separated(boxes[j],boxes[i]);
    if(ab===ba)continue;
    const [from,to]=ab?[i,j]:[j,i];
    edges[from].push(to);degree[to]++;
  }
  const queue=[];
  degree.forEach((d,i)=>{if(!d)queue.push(i)});
  for(const i of queue)for(const j of edges[i])if(!--degree[j])queue.push(j);
  if(queue.length!==items.length)throw Error('家具遮挡顺序成环');
  return queue.map(i=>items[i]);
}
function storeFurniture(p,t,keepSlots){
  p.bag[t.k]=(p.bag[t.k]||0)+1;
  if(t.manual){
    p.facing??={};(p.facing[t.k]??=[]).unshift(t.f);
  }
  if(!t.s)return;
  if(keepSlots&&t.s.some(Boolean)){
    p.packed??={};(p.packed[t.k]??=[]).push(t.s);
  }else for(const k of t.s)if(k)p.goods[k]=(p.goods[k]||0)+1;
}
function migrate(p){
  if(p.v===4)return p;
  p.bag??={};p.goods??={};
  p.uid=Math.max(p.uid||1,...Object.values(p.put).flat().map(t=>(t.id||0)+1));
  for(const [room,old] of Object.entries(p.put)){
    const items=p.put[room]=[],yard=!!ROOM[room].out;
    // 每种主家具先预留一件，避免旧档中的零散物品占住床头或货架位置。
    const first=new Set(Object.keys(DEFAULT_POSE).map(k=>old.find(o=>o.k===k)).filter(Boolean));
    for(const o of [...first,...old.filter(o=>!first.has(o))]){
      const {x=200,y=420,...t}=o;
      t.id??=p.uid++;t.f=+!!o.f;
      if(DEFAULT_POSE[t.k]){
        Object.assign(t,DEFAULT_POSE[t.k]);
      }else if(isWall(t)){
        t.f=+(x<200);t.x=Math.abs(x-200)/20;t.v=8.4-y/48;
      }else{
        // 保留旧画面左右关系，尽量让柜子靠墙，空出屋子中间。
        const d=FUR[t.k].size[1];
        t.x=5+(x-200)/40;t.v=5-(x-200)/40;
        if(FUR[t.k].st||['stove','vanity','sofa'].includes(t.k)){
          if(t.f)t.x=d/2;else t.v=d/2;
        }else if(FUR[t.k].t==='floor'){
          const offset=(y-430)/25;
          t.x+=offset;t.v+=offset;
        }
      }
      let dest=nearest(t,items,yard);
      if(!dest)dest=nearest({...t,f:1-t.f},items,yard);
      if(dest)items.push(dest);else storeFurniture(p,t,true);
    }
  }
  p.v=4;
  return p;
}

const things=()=>P.put[P.cur]||(P.put[P.cur]=[]);
const yard=()=>!!ROOM[P.cur].out;
let pickId=0,M=null,view=null;
const furPic=k=>FUR[k].a();
function model(k,v){
  const img=images['f_'+k+'_'+v];
  if(img)return img;
  const st=FUR[k].st;
  // 缺图只用可交互的占位，不依赖源图目录。
  if(!st)return {w:200,h:200,ox:100,oy:isWall({k})?100:160};
  const front=v==='f',slots=[];
  for(let r=0;r<st.r;r++)for(let c=0;c<st.c;c++)
    slots.push(front?[60+90*c,145+125*r]:[70+40*c,132+78*r+20*(v==='r1'?st.c-1-c:c)]);
  return {w:front?30+90*st.c:146+40*st.c,h:front?100+125*st.r:534,cols:st.c,rows:st.r,ox:173,oy:437,slot:[.8,1],slots};
}
function scene(wall,floor){
  // 踢脚线和院子花丛需要遮住地板后沿的接影区。
  let names=[floorName(floor),wallName(wall)];
  if(names.some(n=>!images[n]))names=['floor_wood','wall_old'];
  const layers=names.map(n=>({n,...(images[n]||{w:1069,h:1087,ox:534.5,oy:802.5})}));
  const ox=Math.max(...layers.map(m=>m.ox)),oy=Math.max(...layers.map(m=>m.oy),wall==='sky'?600:0);
  const w=ox+Math.max(...layers.map(m=>m.w-m.ox)),h=oy+Math.max(...layers.map(m=>m.h-m.oy));
  const html=layers.map(m=>`<div class="base" style="left:${(ox-m.ox)/w*100}%;top:${(oy-m.oy)/h*100}%;width:${m.w/w*100}%;height:${m.h/h*100}%">${pic(m.n)}</div>`).join('');
  return {w,h,ox,oy,html};
}
function roomPic(k,preview=false){
  const s=scene(ROOM[k].w,ROOM[k].f);
  const attrs=`class="roomPic" style="aspect-ratio:${s.w}/${s.h}"`;
  return preview?`<button ${attrs} data-preview="${k}" aria-label="查看${ROOM[k].n}介绍">${s.html}</button>`:
    `<div ${attrs}>${s.html}</div>`;
}
function goodsLayer(t,m){
  if(!m.slots||!t.s)return '';
  const size=Math.min(m.slot[0]*DX,m.slot[1]*DZ);
  // 锚点在板内，正面小图画在层板的前缘，否则最外一列会盖住侧板。
  const side=t.f?1:-1;
  const center=(m.slots[0][0]+m.slots[FUR[t.k].st.c-1][0])/2;
  const shift=Math.max(0,(FUR[t.k].size[1]/2-.24)*DX-Math.abs(center-m.ox));
  return t.s.map((k,i)=>{
    if(!k||!m.slots[i])return '';
    const [x,y]=m.slots[i];
    return `<div class="miniGood" style="left:${x+side*shift-size/2}px;top:${y+shift*DY/DX-size*.96}px;width:${size}px;height:${size}px">${goodArt(k)}</div>`;
  }).join('');
}
const offsetOf=(t,m)=>{
  const [u,y]=pointOf(t);
  return [view.ox+u-m.ox,view.oy+y-m.oy];
};
const translate=([x,y])=>`translate3d(${x}px,${y}px,0)`;
function moveNode(g,t){
  const v='r'+t.f,m=model(t.k,v);
  const off=t.off&&images['f_'+t.k+'_off_'+v],key=off?'off_'+v:v;
  if(g.dataset.view!==key){
    g.dataset.view=key;
    g.style.width=m.w+'px';g.style.height=m.h+'px';
    g.innerHTML=`<div class="figure">${FUR[t.k].a(key)}${goodsLayer(t,m)}</div>`;
  }
  g.style.transform=translate(offsetOf(t,m));
}
function makeNode(t){
  const g=document.createElement('div');g.className='fu';g.dataset.id=t.id;
  moveNode(g,t);$('world').append(g);return g;
}
const nodeOf=t=>$('world').querySelector(`[data-id="${t.id}"]`);
// 先生成会影响可用高度的顶部与底部控件，再测量房间。
function drawRoom(){
  const s=scene(P.wall[P.cur],P.floor[P.cur]),world=$('world'),r=$('room').getBoundingClientRect();
  const scale=Math.min(r.width/s.w,r.height/s.h);
  view={...s,scale,left:r.left+(r.width-s.w*scale)/2,top:r.top+(r.height-s.h*scale)/2};
  Object.assign(world.style,{width:s.w+'px',height:s.h+'px',transform:`translate(-50%,-50%) scale(${scale})`});
  world.innerHTML=s.html+'<div id="footprint" hidden></div>';
  const group=ty=>things().filter(t=>FUR[t.k].t===ty&&!(P.cat&&t.k==='cat'));
  view.order=[...group('rug'),...group('wall'),...depthOrder(group('floor'))];
  view.order.forEach(makeNode);
  Life.mount();
  tool();
}
const rowNeat=(t,r)=>{const c=FUR[t.k].st.c,a=(t.s||[]).slice(r*c,r*c+c);return a.length===c&&a[0]&&a.every(k=>k===a[0])};
function comfort(){
  let n=0; const cnt={};
  for(const r in P.put){ n+=(ROOM[r].m||0)+(WALL[P.wall[r]].m||0)+(FLOOR[P.floor[r]].m||0);
    P.put[r].forEach(t=>{const F=FUR[t.k];cnt[t.k]=(cnt[t.k]||0)+1;n+=cnt[t.k]>1?Math.ceil(F.m/2):F.m; if(F.st&&t.s){n+=t.s.filter(Boolean).length;for(let i=0;i<F.st.r;i++)if(rowNeat(t,i))n+=4}}) }
  return n;
}
const LV=[0,20,45,75,115,165,225,300,390,490,600], need=l=>LV[l]??600+(l-10)*130;
const GIFT={1:'g_flower2',2:'g_beauty2',3:'g_craft2',4:'cat',5:'g_sweet2 g_flower1',6:'g_beauty2',7:'g_craft2 coin3',8:'g_sweet2 coin3',9:'g_flower2 g_beauty1',10:'g_craft2 g_sweet2'};
function drawHome(){
  const m=comfort(), a=need(P.lv), b=need(P.lv+1), pc=Math.max(0,Math.min(100,(m-a)/(b-a)*100));
  $('cozy').innerHTML=`<span class="heart">♥</span><b>温馨${P.lv}级</b><i><u style="width:${pc}%"></u></i><span>${m}/${b}</span>`;
  $('tabs').innerHTML=Object.keys(ROOM).map(k=>`<button data-r="${k}" class="${k===P.cur?'on':''}">${ROOM[k].n}${P.rooms.includes(k)?'':`<small>${coin}${ROOM[k].c}</small>`}</button>`).join('');
  revealTab($('tabs'));
  const bag=Object.keys(P.bag).filter(k=>P.bag[k]>0);
  $('bag').innerHTML=bag.length?bag.map(k=>`<button data-k="${k}" aria-label="摆放${FUR[k].n}">${furPic(k)}${P.bag[k]>1?`<small>×${P.bag[k]}</small>`:''}</button>`).join(''):'<p>买来的家具会放在这里，拖进屋里就能摆</p>';
  $('go').textContent=P.closed?`开始第${P.day+1}天`:`去收拾（第${P.day}天）`; purse(); save();
}
function home(){
  $('game').hidden=true;$('win').hidden=true;$('hand').hidden=true;$('banner').hidden=true;$('home').hidden=false;pickId=0;drawHome();drawRoom();setTimeout(levelUp,250);
  if(!P.seen.put&&Object.values(P.bag).some(n=>n>0))setTimeout(()=>!P.seen.put&&!$('home').hidden&&$('shop').hidden&&$('stock').hidden&&$('win').hidden&&toast('把下面的家具拖进屋里，想摆哪就摆哪'),500);
}
// 同一轮跨级时按原顺序发奖，猫入住带来的温馨值也计入这一轮。
function collectLevels(){
  let m=comfort(),cat=false;
  const gifts=[],start=P.lv;
  while(m>=need(P.lv+1)){
    const gift=GIFT[++P.lv]||'g_sweet2 coin3';
    if(gift==='cat'){
      cat=true;P.cat=1;
      for(const items of Object.values(P.put))for(const t of items)if(t.k==='catbox')t.k='cat';
      P.inbox.push(cut('g_flower1'),cut('coin3'));
      m=comfort();
    }else{
      const batch=gift.split(' ').map(cut);
      P.inbox.push(...batch);gifts.push(...batch);
    }
  }
  return {start,cat,gifts};
}
function welcomeCat(){
  modal(`<h2>纸箱里有动静……</h2><div class="pv one">${furPic('cat')}</div><p>家里越来越温馨，猫咪圈圈决定住下来！<br>它还带了花草袋和金币袋当见面礼。</p><button class="btn big" data-a="close">欢迎回家</button>`);
}
function levelUp(){
  if(M||$('home').hidden||!$('win').hidden||!$('stock').hidden||!$('shop').hidden)return;
  const {start,cat,gifts}=collectLevels();
  if(start===P.lv)return;
  SFX.win();sparks(innerWidth/2,innerHeight*.3,18);
  drawHome();
  if(cat)drawRoom();
  if(!gifts.length){welcomeCat();return}
  const counts=new Map();
  for(const t of gifts){
    const key=t.c+t.l;
    counts.set(key,(counts.get(key)||0)+1);
  }
  const all=Array.from(counts,([key,n])=>{
    const {c,l}=cut(key);
    return `<div>${sprite(c,l)}<small>${nameOf(c,l)}${n>1?' ×'+n:''}</small></div>`;
  }).join('');
  modal(`<h2>温馨${P.lv}级！</h2><p>邻居送来的礼物，去收拾的时候收下吧</p><div class="gifts">${all}</div><button class="btn big" data-a="${cat?'welcome':'close'}">收下</button>`);
}
/* 工具条使用屏幕像素，不受房间缩放影响。 */
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function tool(){
  const e=$('tool'),t=things().find(q=>q.id===pickId);
  $('world').querySelector('.picked')?.classList.remove('picked');
  if(!t||t.k==='cat'){e.hidden=true;return}
  const g=nodeOf(t),F=FUR[t.k];g.classList.add('picked');
  e.innerHTML=`${F.st?'<button data-a="stock" class="y">码货</button>':''}<button data-a="flip">转向</button>${F.keep?'':'<button data-a="bag">收起</button>'}`;
  e.hidden=false;
  const a=g.getBoundingClientRect(),r=$('room').getBoundingClientRect(),h=e.offsetHeight;
  e.style.left=clamp(a.left-r.left+(a.width-e.offsetWidth)/2,4,r.width-e.offsetWidth-4)+'px';
  const above=a.top-h-8,below=a.bottom+8;
  const y=above>=r.top||below+h>r.bottom&&above>=4?above:below;
  e.style.top=clamp(y,4,innerHeight-h-4)-r.top+'px';
}
const hitMasks=new Map();
function hit(t,x,y){
  const m=model(t.k,'r'+t.f),[l,b]=offsetOf(t,m);
  // 投影与锚点相减可能留下约 1e-14 的误差，避免边界像素落入相邻采样格。
  const u=x-l+EPS,v=y-b+EPS;
  if(u<0||v<0||u>=m.w||v>=m.h)return false;
  if(!m.hit)return ((u/m.w-.5)**2+(v/m.h-.5)**2)<.24;
  if(!hitMasks.has(m))hitMasks.set(m,atob(m.hit));
  const i=Math.floor(v/3)*Math.ceil(m.w/3)+Math.floor(u/3);
  return !!(hitMasks.get(m).charCodeAt(i>>3)&(128>>(i%8)));
}
function local(e){return [(e.clientX-view.left)/view.scale,(e.clientY-view.top)/view.scale]}
function mark(t,ok){
  const a=boxOf(t),mark=$('footprint');
  const corners=[[a.l,a.b],[a.r,a.b],[a.r,a.f],[a.l,a.f]];
  const points=corners.map(([x,v])=>pointOf({...t,x,v}).map((p,i)=>p+(i?view.oy:view.ox)).join('px ')+'px');
  mark.style.clipPath='polygon('+points.join(',')+')';
  mark.classList.toggle('bad',!ok);mark.hidden=false;
}
const motion=(g,frames,duration)=>{if(!calm)g.animate(frames,{duration,easing:'ease-out'})};
function land(t,from){
  const g=nodeOf(t);
  if(from&&from!==g.style.transform)motion(g,[{transform:from},{transform:g.style.transform}],205);
  motion(g.firstElementChild,[{transform:'translateY(-16px)'},{transform:'scale(1.04,.95)',offset:.68},{transform:'none'}],300);
}
function meow(t){
  SFX.meow();const g=nodeOf(t);
  motion(g.firstElementChild,[{transform:'none'},{transform:'translateY(-48px) rotate(-6deg)'},{transform:'none'}],370);
  const heart=document.createElement('span');heart.className='love';heart.textContent='♥';
  g.append(heart);setTimeout(()=>heart.remove(),850);
}
// 只在松手且未拖动时触发。粒子留在世界坐标，不跟随下一次拖动。
function interact(t,g){
  const k=t.k;
  if(k==='piano'){
    [523.25,659.25,783.99].forEach((hz,i)=>tone(hz,i*.135,.48,.12));
    return;
  }
  SFX.up();
  const count={gacha:1,record:3,fountain:7,tub:6}[k];
  if(calm||!count)return;
  const m=model(k,'r'+t.f),[x,y]=offsetOf(t,m),side=t.f?1:-1;
  if(k==='gacha')motion(g.firstElementChild,[0,-6,5,-3,0].map(a=>({transform:`rotate(${a}deg)`})),320);
  for(let i=0;i<count;i++){
    const el=document.createElement('span'),j=i-(count-1)/2;
    el.className='playFx '+k;
    let dx=0,dy=0,frames,delay=i*78;
    const frame=(x,y,scale=1,opacity=1)=>({transform:`translate(${x}px,${y}px) scale(${scale})`,opacity});
    if(k==='gacha'){
      dx=side*m.w*.17;dy=m.h*.72;delay=180;
      frames=[frame(0,0,.3),frame(side*30,35),frame(side*56,100),frame(side*88,58),frame(side*108,96),frame(side*130,102,.6,0)];
    }else if(k==='record'){
      el.textContent=i===1?'♫':'♪';dy=m.h*.24;
      frames=[frame(0,0,.4),frame(j*54,-70),frame(j*85,-175,1.1,0)];
    }else if(k==='fountain'){
      dy=m.h*.36;delay=i%3*40;
      frames=[frame(0,0,.3),frame(j*18,-106+Math.abs(j)*18),frame(j*36,-62+Math.abs(j)*14),frame(j*49,84,.75,0)];
    }else{
      dx=j*40;dy=m.h*.42-dx*side*.5;
      frames=[frame(0,0,.3),frame(j*16,-78,1-i%2*.34),frame(j*10,-172,.8,0)];
    }
    el.style.left=x+m.w/2+dx+'px';el.style.top=y+dy+'px';
    $('world').append(el);
    const anim=el.animate(frames,{duration:k==='fountain'?620:830,delay,fill:'both'});
    anim.onfinish=anim.oncancel=()=>el.remove();
  }
}
function fromBag(k){
  const st=FUR[k].st;
  const t={id:P.uid,k,x:5,v:isWall({k})?4.5:5,f:0,...DEFAULT_POSE[k]};
  const locked=P.facing?.[k]?.[0];
  if(locked!=null){t.manual=true;t.f=locked}
  if(st)t.s=(!t.manual&&P.packed?.[k]?.[0])||Array(st.c*st.r).fill(0);
  return t;
}
// 仅用于轻点背包。沿墙物件记沿墙距离和朝向，实际进深由占地决定。
const wallSeats={
  bed:[8,0],rack:[3.5,1],fridge:[2.5,1],stove:[7.5,0],cabinet:[3,1],
  vanity:[7,0],sofa:[7,0],lamp:[2,0],plant:[8,1],cattree:[2.5,1],
  bench:[7,0],planter:[4,1],
  towel:[2,1],tub:[7,1],sink:[3.5,0],washer:[6.5,0],toilet:[9,0],
  bookcase:[2,1],piano:[6.5,1],record:[3,0],desk:[7.5,0],
  flowerstand:[3,1],sunflower:[4.5,0],eggchair:[8.5,0],
  bigshelf:[3,1],cooler:[3.5,0],candycase:[7.5,0]
};
const tapSeats={
  table:[5.5,6],bathmat:[5.5,5.5],beanbag:[8,6.5],moonrug:[6,6],
  fountain:[6,5],teacart:[3,7.5,1],leafrug:[7,8],counter:[6.5,6],gacha:[2,8,1],shopmat:[6,8],
  photo:[4,5.5,1],clock:[7,6],shelf:[6,5],window:[5,5.5,1],lights:[5,7],
  mirror:[3.5,4.5],map:[7,5],wreath:[5.5,5.5],sign:[7.5,5.5]
};
function tapSpot(t,items,out=false){
  const edge=wallSeats[t.k];
  if(edge){
    const [along,side]=edge,[width,depth]=FUR[t.k].size;
    const faces=t.manual?[t.f]:[side,1-side];
    // 两面墙（院子的两条后沿）都试完才往里退，不挪动原有物件。
    for(let inset=depth/2;inset<=10-depth/2;inset+=.5){
      for(const f of faces){
        let best=null,dist=Infinity;
        for(let u=width/2;u<=10-width/2;u+=.5){
          if(Math.abs(u-along)>=dist)continue;
          const q={...t,f,x:f?inset:u,v:f?u:inset};
          if(legal(q,items,out)){best=q;dist=Math.abs(u-along)}
        }
        if(best)return best;
      }
    }
    return null;
  }
  const [x,v,side=0]=tapSeats[t.k]||[t.x,t.v,t.f];
  const target={...t,x,v,f:t.manual?t.f:side};
  if(legal(target,items,out))return target;
  const a=nearest(target,items,out);
  if(t.manual||FUR[t.k].t==='rug')return a;
  const b=nearest({...target,f:1-target.f},items,out);
  const distance=q=>(q.x-x)**2+(q.v-v)**2;
  return b&&(!a||distance(b)<distance(a))?b:a;
}
function place(m){
  const t=m.t,items=things(),rest=items.filter(o=>o!==m.original);
  let q;
  if(m.k&&!m.on)q=tapSpot(t,rest,yard());
  else{
    q=legal(t,rest,yard())?t:nearest(t,rest,yard());
    if(!q&&isWall(t))q=nearest({...t,f:1-t.f},rest,yard());
  }
  if(!q){
    if(m.original){P.put[P.cur]=rest;storeFurniture(P,t,true)}
    pickId=0;drawHome();drawRoom();toast('没有空位啦，已放回背包');return;
  }
  if(m.k){
    P.uid++;P.bag[m.k]--;
    if(t.manual)P.facing[m.k].shift();
    else P.packed?.[m.k]?.shift();
    items.push(q);P.seen.put=1;
    if(FUR[q.k].st&&!P.seen.st)toast(`点「码货」，把东西放上${FUR[q.k].n}`);
  }else Object.assign(m.original,q);
  pickId=q.id;SFX.put();buzz(10);drawHome();drawRoom();land(q,m.g?.style.transform);
  if(!m.on)sparks(...mid(nodeOf(q)),8);
  levelUp();
}
$('room').addEventListener('pointerdown',e=>{
  if(M||e.button>0||e.target.closest('#tool,#sun'))return;
  const [u,y]=local(e);
  let t,index=-1;
  for(let i=view.order.length-1;i>=0;i--){
    if(hit(view.order[i],u,y)){t=view.order[i];index=i;break}
  }
  const actor=Life.pick(u,y,index);
  if(actor){
    e.preventDefault();pickId=0;tool();Life.pause();
    M={actor,x:e.clientX,y:e.clientY,dx:actor.px-u,dy:actor.py-y,id:e.pointerId};return;
  }
  if(!t){pickId=0;tool();return}
  e.preventDefault();const [x,v]=pointOf(t),g=nodeOf(t);
  g.classList.add('lift');$('tool').hidden=true;
  M={original:t,t:{...t},g,dx:view.ox+x-u,dy:view.oy+v-y,x:e.clientX,y:e.clientY,id:e.pointerId};
});
$('bag').addEventListener('pointerdown',e=>{
  const k=e.target.closest('[data-k]')?.dataset.k;
  if(!k||M||e.button>0)return;
  if(yard()&&FUR[k].t==='wall'){toast('院子没有墙，回屋里挂吧');return}
  M={k,t:fromBag(k),x:e.clientX,y:e.clientY,id:e.pointerId,dx:0,dy:0};
});
addEventListener('pointermove',e=>{
  if(!M||e.pointerId!==M.id)return;
  if(M.actor){Life.drag(M,e);return}
  const mx=e.clientX-M.x,my=e.clientY-M.y;
  if(!M.on){
    if(Math.hypot(mx,my)<7)return;
    if(M.k&&(my>=0||Math.abs(mx)>Math.abs(my)*1.3)){M=null;Life.resume();return}
    M.on=true;
    if(M.k){
      M.g=makeNode(M.t);M.g.classList.add('lift');
    }
    $('tool').hidden=true;SFX.up();
  }
  const [x,y]=local(e),u=x+M.dx-view.ox,t=M.t;
  if(M.k){
    faceWall(t,u);
    const m=model(t.k,'r'+(isWall(t)?+(u<0):t.f));
    M.dy=m.oy-m.h/2;
  }
  const v=y+M.dy-view.oy;
  if(isWall(t)){
    t.f=+(u<0);t.x=half(Math.abs(u)/DX);t.v=half(((t.x-10)*DY-v)/DZ);
  }else [t.x,t.v]=unproject(u,v).map(half);
  mark(t,legal(t,things().filter(o=>o!==M.original),yard()));
  moveNode(M.g,t);
  if(Life.isLit(t)&&Life.dark(P))Life.lighting(t);
});
function endM(e,ok){
  if(!M||e.pointerId!==M.id)return;
  const m=M;M=null;
  if(m.actor){Life.release(m,e,ok);return}
  Life.resume();
  if(!ok){drawRoom();return}
  if(m.on||m.k){place(m);return}
  m.g.classList.remove('lift');
  if(m.t.k==='cat'||m.t.k==='catbox')meow(m.t);else if(!Life.toggle(m.original))interact(m.t,m.g);
  if(FUR[m.t.k].st&&pickId===m.t.id){openStock(m.original);return}
  pickId=m.t.id;tool();
}
addEventListener('pointerup',e=>endM(e,true));addEventListener('pointercancel',e=>endM(e,false));
addEventListener('blur',()=>{if(M)endM({pointerId:M.id},false)});
$('tool').onclick=e=>{
  const a=e.target.closest('button')?.dataset.a,t=things().find(t=>t.id===pickId);
  if(!a||!t||M)return;
  if(a==='flip'){
    const q=turn(t,things(),yard());
    if(!q){toast('转向后放不下，先挪开旁边的家具吧');return}
    const from=nodeOf(t).style.transform;
    Object.assign(t,q);SFX.put();drawRoom();land(t,from);save();
  }else if(a==='stock')openStock(t);
  else{
    storeFurniture(P,t,false);P.put[P.cur]=things().filter(q=>q!==t);
    pickId=0;SFX.put();drawHome();drawRoom();
  }
};
// 触屏保留原生惯性滑动。鼠标拖动超过阈值才接管，避免松手时误买或换房。
for(const rail of [$('tabs'),$('themes')]){
  let start,slid=false;
  rail.addEventListener('scroll',()=>fadeEdges(rail),{passive:true});
  rail.addEventListener('pointerdown',e=>{
    if(!e.isPrimary)return;
    slid=false;start={id:e.pointerId,x:e.clientX,left:rail.scrollLeft};
  });
  rail.addEventListener('pointermove',e=>{
    if(!start||start.id!==e.pointerId)return;
    if(e.pointerType==='mouse'&&!(e.buttons&1)){start=null;return}
    const dx=e.clientX-start.x;
    if(!slid&&Math.abs(dx)<7)return;
    if(e.pointerType==='mouse'){
      if(!slid)rail.setPointerCapture(e.pointerId);
      rail.scrollLeft=start.left-dx;
    }
    slid=true;
  });
  rail.addEventListener('pointerup',()=>{start=null});
  rail.addEventListener('pointercancel',()=>{start=null;slid=true});
  rail.addEventListener('click',e=>{
    if(slid&&e.detail){e.preventDefault();e.stopImmediatePropagation()}
  },true);
}
function fadeEdges(rail){
  rail.classList.toggle('moreLeft',rail.scrollLeft>1);
  rail.classList.toggle('moreRight',rail.scrollWidth-rail.clientWidth-rail.scrollLeft>1);
}
function revealTab(rail){
  const active=rail.querySelector('.on');
  if(!active)return;
  const r=rail.getBoundingClientRect(),a=active.getBoundingClientRect();
  const center=rail.scrollLeft+(a.left+a.right-r.left-r.right)/2;
  rail.scrollLeft=clamp(center,0,rail.scrollWidth-rail.clientWidth);
  fadeEdges(rail);
}
function ownsDecor(p,t,k){
  const prop=t==='wall'?'w':'f';
  return !(t==='wall'?WALL:FLOOR)[k].c||!!p.own[t+k]||p.rooms.some(r=>ROOM[r][prop]===k);
}
function buyRoom(k){
  if(P.rooms.includes(k)||P.gold<ROOM[k].c)return;
  P.own['wall'+ROOM[k].w]=P.own['floor'+ROOM[k].f]=1;
  P.gold-=ROOM[k].c;P.rooms.push(k);P.cur=k;P.wall[k]=ROOM[k].w;P.floor[k]=ROOM[k].f;P.put[k]=[];pickId=0;$('shop').hidden=true;$('win').hidden=true;SFX.win();drawHome();drawRoom();sparks(innerWidth/2,innerHeight*.4,18);toast(`${ROOM[k].n}是你的啦，来布置吧`);setTimeout(levelUp,900);
}
$('tabs').onclick=e=>{
  const k=e.target.closest('[data-r]')?.dataset.r; if(!k||M)return;
  if(P.rooms.includes(k)){P.cur=k;pickId=0;SFX.up();drawHome();drawRoom();return} roomCard(k);
};
function roomCard(k){
  const R=ROOM[k],no=P.gold<R.c;
  const ideas=R.show.map(key=>`<div>${furPic(key)}${FUR[key].n}</div>`).join('');
  modal(`<h2>${R.n}</h2><div class="pv one">${roomPic(k)}</div><small>搭配灵感 · 家具另购</small><div class="ideas">${ideas}</div><p>${no?`要 ${R.c} 金币，还差 ${R.c-P.gold}`:`花 ${R.c} 金币买下来，马上就能布置`}</p><button class="btn" data-a="close">再想想</button><button class="btn y" data-a="room" data-k="${k}" ${no?'disabled':''}>买下来</button>`);
}

/* ---------- 商店 ---------- */
let aisle='fur',theme='all';
function furnitureKeys(room,filter){
  return Object.keys(FUR).filter(k=>FUR[k].c&&(filter==='all'||FUR[k].r===filter))
    .sort((a,b)=>(FUR[b].r===room)-(FUR[a].r===room)||FUR[a].c-FUR[b].c);
}
const TABS={fur:'家具',goods:'生活用品',deco:'墙和地板',room:'房间'};
function floorThumb(k){
  const m=images[floorName(k)];
  if(!m)return FLOOR[k].a();
  // 按房间投影裁出地板顶面，去掉伸到墙背面的接影，保留前沿厚度。
  const y=(m.oy-9.6*DY)/m.h*100;
  const edge=y+m.w*DY/(2*DX*m.h)*100;
  return `<div class="floorThumb"><div style="aspect-ratio:${m.w}/${m.h};clip-path:polygon(0 ${edge}%,50% ${y}%,100% ${edge}%,100% 100%,0 100%)">${FLOOR[k].a()}</div></div>`;
}
function shop(){
  if($('shop').hidden){
    theme='all';$('shop').hidden=false;$('goods').scrollTop=0;
  }
  const themes=$('themes');
  themes.hidden=aisle!=='fur';
  if(!themes.hidden){
    themes.innerHTML=['all',...Object.keys(ROOM)].map(k=>
      `<button data-theme="${k}" class="${theme===k?'on':''}">${k==='all'?'推荐':ROOM[k].tag||ROOM[k].n}</button>`).join('');
    revealTab(themes);
  }
  const card=(pic,n,sub,c,a,k,own,count)=>`<div class="it">${pic}
    ${a==='fur'&&FUR[k].st?'<span class="stockBadge">可码货</span>':''}
    ${count?`<span class="owned">已有${count}</span>`:''}
    <b>${n}</b><small>${sub}</small><button class="buy" data-b="${a}" data-k="${k}" ${!own&&P.gold<c?'disabled':''}>${own||coin+c}</button></div>`;
  $('aisles').innerHTML=Object.keys(TABS).map(k=>`<button data-t="${k}" class="${k===aisle?'on':''}">${TABS[k]}</button>`).join('');
  $('goods').innerHTML=aisle==='fur'?furnitureKeys(P.cur,theme).map(k=>{const F=FUR[k],n=(P.bag[k]||0)+Object.values(P.put).flat().filter(t=>t.k===k).length;return card(furPic(k),F.n,`温馨 +${n?Math.ceil(F.m/2):F.m}`,F.c,'fur',k,'',n)}).join('')
   :aisle==='goods'?Object.keys(GD).map(k=>card(goodArt(k),GD[k].n+' ×6',`家里还有 ${P.goods[k]||0}`,GD[k].c,'goods',k)).join('')
   :aisle==='deco'?(ROOM[P.cur].out?'<p>院子不用贴墙纸，回屋里再来看看</p>':[['wall',WALL],['floor',FLOOR]].flatMap(([t,T])=>Object.keys(T).filter(k=>T[k].c||k==='wood').map(k=>{const on=P[t][P.cur]===k,own=ownsDecor(P,t,k);return card(t==='floor'?floorThumb(k):T[k].a(),T[k].n,T[k].m?`温馨 +${T[k].m}`:'原来的地板',T[k].c||0,t,k,on?'正在用':own?`铺到${ROOM[P.cur].n}`:'')})).join(''))
   :Object.keys(ROOM).filter(k=>ROOM[k].c).map(k=>card(roomPic(k,!P.rooms.includes(k)),ROOM[k].n,`温馨 +${ROOM[k].m}`,ROOM[k].c,'room',k,P.rooms.includes(k)?'已经买了':'')).join('');
  purse();
}
$('themes').onclick=e=>{
  const k=e.target.closest('[data-theme]')?.dataset.theme;
  if(!k||k===theme)return;
  theme=k;SFX.up();shop();$('goods').scrollTop=0;
};
$('aisles').onclick=e=>{const t=e.target.closest('[data-t]')?.dataset.t;if(t){aisle=t;SFX.up();shop();$('goods').scrollTop=0}};
$('goods').onclick=e=>{
  const preview=e.target.closest('[data-preview]')?.dataset.preview;
  if(preview){roomCard(preview);return}
  const b=e.target.closest('.buy'); if(!b||b.disabled)return; const k=b.dataset.k,a=b.dataset.b,xy=mid(b);
  if(a==='room'){if(!P.rooms.includes(k)&&P.gold>=ROOM[k].c)buyRoom(k);return}
  if(a==='fur'){if(P.gold<FUR[k].c)return;P.gold-=FUR[k].c;P.bag[k]=(P.bag[k]||0)+1;toast(`买到${FUR[k].n}，回屋里拖进去摆`)}
  else if(a==='goods'){if(P.gold<GD[k].c)return;P.gold-=GD[k].c;P.goods[k]=(P.goods[k]||0)+6;toast(`${GD[k].n} 6 件，去货架上码整齐`)}
  else{const T=a==='wall'?WALL:FLOOR; if(P[a][P.cur]===k)return; if(!ownsDecor(P,a,k)){if(P.gold<T[k].c)return;P.gold-=T[k].c;P.own[a+k]=1} P[a][P.cur]=k;toast(`${ROOM[P.cur].n}换上了${T[k].n}`)}
  SFX.coin();buzz(12);sparks(...xy,8);const y=$('goods').scrollTop;shop();$('goods').scrollTop=y;save();
};
$('shopX').onclick=()=>{$('shop').hidden=true;home()};

/* ---------- 码货：选好一样，手指在格子上划过去就一个个摆好 ---------- */
let K=null, hold='';
function openStock(t){K=t;P.seen.st=1;const st=FUR[t.k].st;if(!t.s)t.s=Array(st.r*st.c).fill(0);hold=goodKeys()[0]||'';$('stock').hidden=false;$('stockT').textContent=FUR[t.k].n;SFX.up();drawStock()}
const goodKeys=()=>Object.keys(P.goods).filter(k=>P.goods[k]>0);
// 用实际锚点间距画格子，触控范围独立于货物图的大小，重叠处归最近格。
function stockLayout(m,width,height){
  const scale=Math.min(width/m.w,height/m.h);
  const pitchX=m.slots[1][0]-m.slots[0][0],pitchY=m.slots[m.cols][1]-m.slots[0][1];
  const size=Math.min(m.slot[0]*110,m.slot[1]*108,pitchX,pitchY)*scale;
  const centers=m.slots.map(([x,y])=>[x*scale,y*scale-size*.47]);
  return {scale,size,centers,w:Math.max(44,pitchX*scale),h:Math.max(44,pitchY*scale)};
}
let stockGrid;
function drawStock(){
  const m=model(K.k,'f'),stage=$('stage');
  stockGrid=stockLayout(m,stage.clientWidth,stage.clientHeight);
  const {scale,size,centers}=stockGrid;
  const slots=centers.map(([x,y],i)=>
    `<div class="slot" data-s="${i}" style="width:${size}px;height:${size}px;left:${x-size/2}px;top:${y-size/2}px">${K.s[i]?goodArt(K.s[i]):''}</div>`).join('');
  stage.innerHTML=`<div id="gl" style="width:${m.w*scale}px;height:${m.h*scale}px">${FUR[K.k].a('f')}${slots}</div>`;
  drawChips();
}
function nearestSlot({centers,w,h},x,y){
  let best=-1,d=Infinity;
  centers.forEach(([u,v],i)=>{
    const dx=Math.abs(x-u),dy=Math.abs(y-v);
    if(dx<=w/2&&dy<=h/2&&dx+dy<d){best=i;d=dx+dy}
  });
  return best;
}
function slotAt(x,y){
  const r=$('gl').getBoundingClientRect();
  return nearestSlot(stockGrid,x-r.left,y-r.top);
}
function drawChips(){
  const ks=goodKeys(); if(!ks.includes(hold))hold=ks[0]||'';
  $('chips').innerHTML=ks.length?ks.map(k=>`<button data-g="${k}" class="${k===hold?'on':''}" aria-label="${goodName(k)}">${goodArt(k)}<small>${P.goods[k]}</small></button>`).join(''):'<p>手上没货啦，去商店买几箱，或从合成棋盘带点回来</p>';
  const F=FUR[K.k].st,n=Array.from({length:F.r},(_,r)=>rowNeat(K,r)).filter(Boolean).length;
  $('stockN').textContent=n===F.r?'每一排都整整齐齐，太舒服了！':n?`整齐的有 ${n} 排，每排温馨 +4`:'一排摆同一种，会更温馨';
}
let Sw=null;
function touchSlot(i){
  if(i<0||Sw.done.has(i))return; Sw.done.add(i); const st=FUR[K.k].st,gl=$('gl');
  if(Sw.mode==='put'){
    if(K.s[i]||!hold||!(P.goods[hold]>0))return; K.s[i]=hold;P.goods[hold]--;SFX.tick(Sw.n++);buzz(7);
    const g=gl.querySelector(`[data-s="${i}"]`);g.innerHTML=goodArt(hold);if(!calm)g.animate([{transform:'translateY(-16px)',opacity:.3},{transform:'translateY(2px)',opacity:1,offset:.7},{transform:'none'}],{duration:190});
    const r=i/st.c|0; if(rowNeat(K,r)){SFX.ok();buzz([15,40,25]);for(let c=0;c<st.c;c+=2){const e=gl.querySelector(`[data-s="${r*st.c+c}"]`);if(e)sparks(...mid(e),5)}toast('这一排整整齐齐！温馨 +4')}
  }else{ const k=K.s[i]; if(!k)return; K.s[i]=0;P.goods[k]=(P.goods[k]||0)+1;SFX.up();gl.querySelector(`[data-s="${i}"]`).innerHTML='' }
  drawChips();
}
$('stage').addEventListener('pointerdown',e=>{if(!K||Sw)return;e.preventDefault();const i=slotAt(e.clientX,e.clientY);if(i<0)return;Sw={mode:K.s[i]?'take':'put',done:new Set(),n:0,id:e.pointerId,x:e.clientX,y:e.clientY};if(Sw.mode==='put'&&!hold)toast('手上没货啦，去商店买几箱');touchSlot(i)});
function sweep(e){if(!Sw||e.pointerId!==Sw.id)return;/* 划得快时手指会跳过格子，把中间的路补上 */
  const n=Math.max(1,Math.ceil(Math.hypot(e.clientX-Sw.x,e.clientY-Sw.y)/12)),x0=Sw.x,y0=Sw.y; for(let k=1;k<=n;k++)touchSlot(slotAt(x0+(e.clientX-x0)*k/n,y0+(e.clientY-y0)*k/n)); Sw.x=e.clientX;Sw.y=e.clientY}
addEventListener('pointermove',sweep);
const endS=e=>{
  if(!Sw||e.pointerId!==Sw.id)return;
  if(e.type==='pointerup'&&(e.clientX!==Sw.x||e.clientY!==Sw.y))sweep(e);
  Sw=null;save();
};
addEventListener('pointerup',endS);addEventListener('pointercancel',endS);
addEventListener('blur',()=>{if(Sw)endS({pointerId:Sw.id})});
$('chips').onclick=e=>{const k=e.target.closest('[data-g]')?.dataset.g;if(k&&!Sw){hold=k;SFX.up();drawChips()}};
function closeStock(){
  clearTimeout(toT);$('toast').hidden=true;
  $('stock').hidden=true;K=null;
}
$('stockX').onclick=()=>{if(Sw)return;closeStock();home()};
$('stockShop').onclick=()=>{if(Sw)return;closeStock();aisle='goods';shop()};

/* ---------- 按钮和启动 ---------- */
$('win').onclick=e=>{
  const b=e.target.closest('[data-a]'); if(!b||b.disabled)return; const a=b.dataset.a;
  if(a==='welcome')welcomeCat();else if(a==='next')enter(); else if(a==='mall'){home();aisle='fur';shop()} else if(a==='room')buyRoom(b.dataset.k);
  else if(a==='out'){const to=emptyNear(31);if(to<0){toast('棋盘没有空格了');return}const t=P.store.splice(+b.dataset.k,1)[0];P.cells[to]={...t,s:0};$('win').hidden=true;SFX.put();draw([to])}
  else if(a==='slot'){P.gold-=20+(P.slots-6)*15;P.slots+=2;SFX.coin();draw();storeCard()}
  else{$('win').hidden=true;$('hand').hidden=true;last=Date.now();if(!$('home').hidden)levelUp()}
};
$('board').addEventListener('click',e=>{const p=e.target.closest('.pk');if(p)toast(`这个行李箱第${p.dataset.d}天打开`)});
$('back').onclick=()=>{if(!busy)home()};
$('go').onclick=()=>{if(M)return;SFX.ok();enter()};
$('mall').onclick=()=>{if(M)return;SFX.up();shop()};
const spk=()=>document.querySelectorAll('.mute').forEach(e=>e.innerHTML=`<svg viewBox="0 0 24 24" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9Z"/>${P.mute?'<path d="m17 9 5 6M22 9l-5 6"/>':'<path d="M17 9q3 3 0 6"/>'}</svg>`);
document.querySelectorAll('.mute').forEach(e=>e.onclick=()=>{P.mute=P.mute?0:1;spk();save();SFX.up()});
addEventListener('resize',()=>{
  if(!P||!$('loading').hidden)return;
  if(!$('home').hidden)revealTab($('tabs'));
  if(!$('shop').hidden&&!$('themes').hidden)revealTab($('themes'));
  if(K&&!$('stock').hidden)drawStock();
  if(!$('game').hidden&&!D){layout();draw()}
  else if(!$('home').hidden){
    if(M)endM({pointerId:M.id},false);
    else drawRoom();
  }
});
/* 一、二版沿用修复清单，三版只迁移房间坐标，棋盘字段原样保留。 */
function carry(old){
  const v=old?.P||old;
  if(!v)return;
  const fix=v.un!=null?['rug','bed','vanity','shelf','lights'].slice(0,v.un):v.fix||[];
  P.gold=v.gold||0;P.mute=v.mute||0;
  if(v.goods)P.goods={...v.goods};
  if(v.bag)P.bag={...v.bag};
  const pos={rug:[200,440],window:[202,166],lights:[200,52],shelf:[69,164],bed:[104,406],vanity:[312,408]};
  P.v=3;P.put.bed[0]={id:1,k:'catbox',x:206,y:462};
  for(const k of fix){
    if(k==='wall'){P.wall.bed='heart';P.own.wallheart=1}
    else if(FUR[k]){
      const [x,y]=pos[k]||[200,430];P.put.bed.push({id:P.uid++,k,x,y});
    }
  }
  migrate(P);
}
function readSave(key){
  try{return JSON.parse(localStorage.getItem(key))}catch{return null}
}
function restore(d){
  const snap=d?.P,local=readSave(KEY);
  const v=[snap,local?.P||local].find(p=>p?.v===4||p?.v===3);
  if(v)P=migrate(v);
  else{
    newGame();
    carry(snap||local||readSave('tuantuan-v2')||readSave('tuantuan-v1'));
  }
}
function boot(d){
  spk();home();
  if(d&&d.play)enter();
  if(!P.closed&&P.od.every(q=>q.ok)){enter();closeUI()}
  $('loading').hidden=true;
}
function startHome(){const hot=window.claude?.hot;
if(hot&&hot.snapshot)hot.snapshot(()=>({P,play:!!P&&!$('game').hidden&&!P.closed}));
const start=async d=>{
  restore(d);
  const rest=await preload(P);
  boot(d);
  warmArt(rest);
};
if(hot&&hot.ready)hot.ready(start);else start(hot&&hot.data);}
