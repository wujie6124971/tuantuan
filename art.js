const $=i=>document.getElementById(i);
const INK='#6B4636';
const star=()=>'<span class="star">★</span>';
const IT={
 sweet:{n:['糖果','曲奇','甜甜圈','杯子蛋糕','草莓蛋糕','三层蛋糕'],from:'零食篮'},
 drink:{n:['清水','牛奶','橙汁','珍珠奶茶','草莓奶昔','花茶壶'],from:'零食车（3级）'},
 flower:{n:['种子','小芽','小雏菊','郁金香','仙人球','大花束'],from:'花草篮'},
 beauty:{n:['发夹','指甲油','口红','粉饼','香水','化妆包'],from:'梳妆篮'},
 craft:{n:['纽扣','蝴蝶结','毛线球','小鱼抱枕','猫猫玩偶','猫咪小窝'],from:'手工篮'},
 coin:{n:['金币','金币堆','金币袋']}
};
const GK={sweet:['#ff9db2','零食'],flower:['#8fd6a4','花草'],beauty:['#c3a5ff','梳妆'],craft:['#8fc9f5','手工']};
const GN=['袋','篮','车','柜'];
const isGen=c=>c[0]==='g';
const maxL=c=>isGen(c)?4:c==='coin'?3:6;
const nameOf=(c,l)=>isGen(c)?GK[c.slice(2)][1]+GN[l-1]:IT[c].n[l-1];
const FUR={
 rug:{r:'bed',n:'薄荷圆地毯',c:15,m:6,t:'rug',size:[6,6]},
 plaidrug:{r:'yard',n:'格子野餐垫',c:18,m:7,t:'rug',size:[6,4]},
 photo:{r:'bed',n:'小兔画像',c:12,m:5,t:'wall',size:[2,2.4]},
 clock:{r:'live',n:'云朵挂钟',c:14,m:6,t:'wall',size:[2.4,2]},
 plant:{r:'live',n:'龟背竹',c:14,m:6,t:'floor',size:[2,2]},
 lamp:{r:'bed',n:'蘑菇落地灯',c:20,m:8,t:'floor',size:[2,2]},
 shelf:{r:'kit',n:'花花置物架',c:28,m:11,t:'wall',size:[4,2]},
 window:{r:'live',n:'亮堂堂的窗',c:30,m:12,t:'wall',size:[5,5]},
 lights:{r:'bed',n:'星星灯串',c:35,m:14,t:'wall',size:[7,1.8]},
 table:{r:'kit',n:'小圆餐桌',c:40,m:15,t:'floor',size:[4,4]},
 rack:{r:'live',n:'原木货架',c:45,m:14,t:'floor',size:[5,2],st:{r:4,c:5}},
 cabinet:{r:'bed',n:'玻璃梳妆柜',c:50,m:16,t:'floor',size:[4,2],st:{r:3,c:4}},
 cattree:{r:'live',n:'猫爬架',c:55,m:20,t:'floor',size:[3,3]},
 bed:{r:'bed',n:'软软小床',c:60,m:22,t:'floor',size:[4,6]},
 bench:{r:'yard',n:'秋千长椅',c:60,m:22,t:'floor',size:[5,3]},
 sofa:{r:'live',n:'云朵沙发',c:65,m:24,t:'floor',size:[6,3]},
 fridge:{r:'kit',n:'薄荷大冰箱',c:70,m:22,t:'floor',size:[4,2],st:{r:4,c:4}},
 stove:{r:'kit',n:'奶油灶台',c:75,m:26,t:'floor',size:[5,2]},
 vanity:{r:'bed',n:'云朵梳妆台',c:80,m:28,t:'floor',size:[4,2]},
 planter:{r:'yard',n:'小花圃',c:26,m:10,t:'floor',size:[4,2]},
 catbox:{r:'bed',n:'会动的纸箱',m:0,t:'floor',keep:1,size:[2,2]},
 cat:{r:'bed',n:'猫咪团团',m:15,t:'floor',keep:1,size:[2,2]},
 tub:{r:'bath',n:'泡泡浴缸',c:130,t:'floor',size:[6,3]},
 sink:{r:'bath',n:'圆圆洗手台',c:80,t:'floor',size:[3,2]},
 washer:{r:'bath',n:'滚筒洗衣机',c:95,t:'floor',size:[3,3]},
 towel:{r:'bath',n:'浴室置物架',c:75,t:'floor',size:[4,2],st:{c:4,r:3}},
 toilet:{r:'bath',n:'毛绒小马桶',c:60,t:'floor',size:[2,3]},
 bathmat:{r:'bath',n:'云朵浴垫',c:28,t:'rug',size:[4,3]},
 mirror:{r:'bath',n:'贝壳镜',c:45,t:'wall',size:[2.4,3]},
 desk:{r:'study',n:'橡木书桌',c:110,t:'floor',size:[5,3]},
 bookcase:{r:'study',n:'满满书柜',c:95,t:'floor',size:[4,2]},
 piano:{r:'study',n:'奶油小钢琴',c:180,t:'floor',size:[5,4]},
 beanbag:{r:'study',n:'小熊懒人沙发',c:58,t:'floor',size:[3,3]},
 record:{r:'study',n:'喇叭唱片机',c:72,t:'floor',size:[2,2]},
 moonrug:{r:'study',n:'月亮地毯',c:40,t:'rug',size:[5,5]},
 map:{r:'study',n:'软木照片板',c:38,t:'wall',size:[4,2.8]},
 fountain:{r:'green',n:'小鸟喷泉',c:160,t:'floor',size:[4,4]},
 eggchair:{r:'green',n:'藤编吊篮椅',c:105,t:'floor',size:[3,3]},
 flowerstand:{r:'green',n:'铁艺花架',c:85,t:'floor',size:[4,2],st:{c:4,r:3}},
 sunflower:{r:'green',n:'向日葵盆栽',c:42,t:'floor',size:[2,2]},
 teacart:{r:'green',n:'下午茶推车',c:78,t:'floor',size:[3,2]},
 leafrug:{r:'green',n:'叶子地垫',c:34,t:'rug',size:[5,4]},
 wreath:{r:'green',n:'丝带花环',c:32,t:'wall',size:[2.4,2.6]},
 counter:{r:'shop',n:'波浪收银台',c:120,t:'floor',size:[5,2]},
 bigshelf:{r:'shop',n:'大货架',c:140,t:'floor',size:[6,2],st:{c:6,r:4}},
 candycase:{r:'shop',n:'玻璃糖果柜',c:98,t:'floor',size:[5,2],st:{c:5,r:2}},
 cooler:{r:'shop',n:'饮料冷柜',c:115,t:'floor',size:[3,2],st:{c:3,r:4}},
 gacha:{r:'shop',n:'扭蛋机',c:88,t:'floor',size:[2,2]},
 shopmat:{r:'shop',n:'猫爪脚垫',c:22,t:'rug',size:[3,2]},
 sign:{r:'shop',n:'糖果店招',c:65,t:'wall',size:[5,2.2]},
};
// 新档、点击背包和旧档共用摆位。只摆玩家已经拥有的家具。
const DEFAULT_POSE={
  bed:{x:8,v:3,f:0},rack:{x:1,v:3.5,f:1},
  cat:{x:5,v:7,f:0},catbox:{x:5,v:7,f:0},
  rug:{x:5,v:6.5,f:0},plaidrug:{x:5,v:7,f:0}
};
const GD={
 milk:{n:'牛奶',c:8},
 juice:{n:'橙汁',c:8},
 chips:{n:'薯片',c:9},
 can:{n:'猫罐头',c:9},
 jam:{n:'草莓酱',c:10},
 tissue:{n:'抽纸',c:8},
 soap:{n:'沐浴露',c:10},
 polish:{n:'指甲油',c:10},
 scent:{n:'香水',c:14}
};
const goodName=k=>k.includes(':')?nameOf(...k.split(':').map((v,i)=>i?+v:v)):GD[k].n;
const WALL={
 old:{n:'旧墙'},
 heart:{n:'爱心墙纸',c:30,m:10},
 mint:{n:'薄荷条纹',c:30,m:10},
 night:{n:'星空墙纸',c:45,m:15},
 tile:{n:'厨房瓷砖',c:35,m:11},
 sky:{n:'蓝天'},
 bubble:{n:'泡泡圆砖',c:45,m:15},
 cloud:{n:'云朵墙纸',c:50,m:16},
 glass:{n:'藤蔓玻璃窗',c:55,m:17},
 candy:{n:'糖果雨棚',c:60,m:18}
};
const FLOOR={
 wood:{n:'原木地板'},
 check:{n:'奶油方砖',c:30,m:9},
 plush:{n:'软绒地毯',c:35,m:11},
 grass:{n:'草地'},
 aqua:{n:'水蓝花砖',c:40,m:13},
 herring:{n:'橡木人字拼',c:45,m:14},
 terra:{n:'青苔陶土砖',c:50,m:15},
 mosaic:{n:'珊瑚菱花砖',c:55,m:16}
};
const ROOM={
 bed:{n:'卧室',w:'old',f:'wood',show:['bed','lamp','vanity']},
 kit:{n:'厨房',c:150,m:18,w:'tile',f:'check',show:['stove','fridge','table']},
 live:{n:'客厅',c:260,m:24,w:'mint',f:'wood',show:['sofa','plant','rack']},
 yard:{n:'小院子',tag:'院子',c:400,m:32,w:'sky',f:'grass',out:1,show:['bench','planter','plaidrug']},
 bath:{n:'浴室',c:500,m:36,w:'bubble',f:'aqua',show:['tub','sink','washer']},
 study:{n:'书房',c:620,m:42,w:'cloud',f:'herring',show:['desk','piano','beanbag']},
 green:{n:'阳光花房',tag:'花房',c:760,m:48,w:'glass',f:'terra',show:['eggchair','fountain','teacart']},
 shop:{n:'小卖部',c:900,m:56,w:'candy',f:'mosaic',show:['bigshelf','candycase','gacha']}
};

/* 渲染、打包可分批进行。索引有正式图时只用正式图。 */
const images=typeof IMG==='undefined'?{}:IMG;
const srcFor=k=>images[k]?'img/'+k+'.webp':'';
const readyArt=new Set();
addEventListener('load',e=>{
  const el=e.target;
  if(el?.tagName==='IMG'&&el.dataset.art){
    readyArt.add(el.dataset.art);
    el.classList.remove('pending');
  }
},true);
const pic=(k,label='♥',cls='')=>{
  const src=srcFor(k);
  return src? `<img draggable="false" alt="" class="${cls}${readyArt.has(k)?'':' pending'}" data-art="${k}" src="${src}" data-label="${label}">`:
    `<span class="placeholder ${cls}">${label}</span>`;
};
const sprite=(c,l)=>pic(c+l,nameOf(c,l));
// 绵羊的头部占满正方形，按轮廓收窄，避免被相邻卡片切掉。
const guest=w=>pic('guest'+w%12,'♥',w%6===4?'wool':w%6===0||w%6===3?'tall':'');
const goodArt=k=>k.includes(':')?sprite(...k.split(':')):pic('good_'+k,goodName(k));
const coin=pic('coin1','金'), CRATE=pic('crate','箱'), WRAP=pic('wrap','','wp'), HAND=pic('hand','☝');
const CASE=d=>pic('case'+({3:1,5:2,8:3,12:4}[d]||1),'')+`<b>第${d}天</b>`;
const wallName=k=>k==='sky'?'yard_wall':'wall_'+k;
const floorName=k=>k==='grass'?'yard_floor':'floor_'+k;
for(const [k,f] of Object.entries(FUR)){
  f.m??=Math.round(f.c/2.9);
  f.a=(v='r0')=>pic('f_'+k+'_'+v,f.n);
  f.size=images['f_'+k+'_r0']?.size||f.size;
}
for(const [k,w] of Object.entries(WALL))w.a=()=>pic(wallName(k),w.n);
for(const [k,f] of Object.entries(FLOOR))f.a=()=>pic(floorName(k),f.n);

// 单张 WebP 损坏时显示名称，让相同等级仍然可辨认，提示手和按钮也有替代内容。
addEventListener('error',e=>{
  const el=e.target;
  if(el?.tagName!=='IMG'||!el.hasAttribute('data-label'))return;
  const alt=document.createElement('span');
  el.classList.remove('pending');
  alt.className='placeholder '+el.className;
  alt.textContent=el.dataset.label;
  el.replaceWith(alt);
},true);

// 首屏只等待棋盘、界面和存档当前可见的物件。商店与切房取图不排在后台队尾。
function priorityKeys(p){
  const room=p.cur;
  const keys=new Set([wallName(p.wall[room]),floorName(p.floor[room])]);
  for(const t of p.put[room]||[]){
    keys.add(t.k==='cat'&&p.cat?'a_cat':'f_'+t.k+(t.off?'_off':'')+'_r'+t.f);
    for(const k of t.s||[])if(k)keys.add('good_'+k);
  }
  for(const k in p.bag)if(p.bag[k]>0)keys.add('f_'+k+'_r0');
  return Object.keys(images).filter(k=>keys.has(k)||images[k].type==='portrait'||
    (images[k].type==='icon'&&!k.startsWith('good_')));
}
const preloaded=[];
function loadArt(key,background=false){
  if(readyArt.has(key))return Promise.resolve();
  return new Promise(resolve=>{
    const im=new Image();preloaded.push(im);
    if(background)im.fetchPriority='low';
    const finish=()=>{
      clearTimeout(timer);im.onload=im.onerror=null;resolve();
    };
    const timer=setTimeout(finish,8000);
    im.onload=()=>{readyArt.add(key);finish()};
    im.onerror=finish;
    im.src=srcFor(key);
  });
}
async function preload(p){
  const first=priorityKeys(p);
  let loaded=0;
  function progress(){
    const value=first.length?Math.round(loaded/first.length*100):100;
    $('meter').style.width=value+'%';$('progress').textContent=value+'%';
  }
  progress();
  await Promise.all(first.map(async key=>{await loadArt(key);loaded++;progress()}));
  const main=new Set(first);
  return Object.keys(images).filter(k=>!main.has(k)&&!k.startsWith('a_guest'));
}
function warmArt(queue){
  async function worker(){while(queue.length)await loadArt(queue.shift(),true)}
  return Promise.all(Array.from({length:4},worker));
}
