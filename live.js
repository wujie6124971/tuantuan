/* 小屋里的时间只在前台推进。角色、路线和客人都不挂到存档上。 */
const Life=(()=>{
  const lamps=new Set(['lamp','desk','lights']);
  const isLit=t=>lamps.has(t.k)&&!t.off;
  const dark=p=>!!p.night?.[p.cur];
  function switchRoom(p){(p.night??={})[p.cur]=!dark(p)}
  function switchLamp(t){if(lamps.has(t.k))t.off=!t.off}
  const floor=t=>FUR[t.k].t==='floor'&&t.k!=='cat';
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.v-b.v);
  const nearestTo=(list,p)=>list.reduce((a,b)=>!a||dist(b,p)<dist(a,p)?b:a,null);
  const steps=[[0,1],[1,0],[0,-1],[-1,0]];
  // 半格网，脚边留出半格。家具边界也落在半格上，节点间不会穿过薄边。
  function grid(items){
    const boxes=items.filter(floor).map(boxOf),cells=[],map=new Map();
    for(let i=1;i<20;i++)for(let j=1;j<20;j++){
      const x=i/2,v=j/2;
      if(boxes.some(b=>x>=b.l&&x<=b.r&&v>=b.b&&v<=b.f))continue;
      const c={x,v,id:i*21+j};cells.push(c);map.set(c.id,c);
    }
    const front=cells.filter(c=>c.x===9.5||c.v===9.5);
    function search(start){
      const first=nearestTo(cells,start),all=first?[first]:[],prev=new Map();
      if(first)prev.set(first,null);
      for(const c of all)for(const [dx,dv] of steps){
        const q=map.get(c.id+dx*21+dv);
        if(q&&!prev.has(q)){prev.set(q,c);all.push(q)}
      }
      function path(end){
        if(!prev.has(end))return null;
        const list=[];
        for(let q=end;q!==first;q=prev.get(q))list.push(q);
        return list.reverse();
      }
      return {all,path};
    }
    return {cells,front,search};
  }

  // 家具局部坐标：左右、向前、座面高度。转向时与模型一同绕原点旋转。
  const seats={bed:[0,.8,1.94],sofa:[.45,.58,1.43],beanbag:[0,.36,1.22],
    bench:[.28,.26,1.46],cattree:[.4,-.28,4.52],eggchair:[0,.39,1.84]};
  function anchor(t,[u,v,z]){
    return {x:t.x+(t.f?v:u),v:t.v+(t.f?-u:v),z};
  }
  function approach(t){
    if(isWall(t))return {x:t.f ? .5 : t.x,v:t.f?t.x:.5};
    if(!floor(t))return t;
    return anchor(t,[0,FUR[t.k].size[1]/2+.5,0]);
  }
  function create(p,random=Math.random,quiet=false,write=()=>{}){
    const rand=(lo,hi)=>lo+random()*(hi-lo);
    const choose=list=>list[Math.floor(random()*list.length)];
    const state={room:null,cat:null,guests:[],actors:[],time:0};
    let board,items,layouts='',nextVisit,follow,record,lastGuest=-1;
    function actor(kind,pos){
      return {kind,x:pos.x,v:pos.v,z:0,f:0,pose:kind==='cat'?'sit':'stand',
        action:'wait',left:0,path:[],heart:0,age:0,seen:[],seat:null};
    }
    function wait(a,action,duration,pose){
      a.action=action;a.left=duration;a.pose=pose;a.elapsed=0;
      a.path=[];a.f%=2;
    }
    function storeCat(a){
      const id=a.seat?.id;
      const x=half(a.x),v=half(a.v);
      if(record.x===x&&record.v===v&&record.f===a.f&&record.seat===id)return;
      Object.assign(record,{x,v,f:a.f});
      if(id!=null)record.seat=id;else delete record.seat;
      write();
    }
    function rest(a,pose){
      const sleep=!pose&&random()<(dark(p) ? .8 : .24);
      wait(a,'rest',sleep?rand(13,26):rand(5,11),pose||(sleep?'sleep':random()<.33?'lick0':'sit'));
      storeCat(a);
    }
    function jump(a,to,seat=null){
      a.start={x:a.x,v:a.v,z:a.z};a.end=to;a.seat=seat;
      a.f=seat?seat.f:a.f;
      wait(a,'jump',.58,'jump');
      const dx=to.x-a.x,dv=to.v-a.v;
      a.f=Math.abs(dx)>Math.abs(dv)?(dx>0?1:3):(dv>0?0:2);
    }
    function walk(a,path,after){
      a.path=path;a.after=after;a.action='walk';a.elapsed=0;a.step=0;
      a.start={x:a.x,v:a.v};
      if(!path.length)arrive(a);
    }
    function moveCat(){
      const a=state.cat;
      if(a.seat){
        const below=nearestTo(board.cells,approach(a.seat));
        if(below)jump(a,below);else rest(a);
        return;
      }
      const tree=board.search(a);
      const options=items.filter(t=>seats[t.k]&&!occupied(t)).map(t=>({t,point:nearestTo(tree.all,approach(t))}))
        .filter(o=>o.point&&dist(o.point,approach(o.t))<=1.6);
      if(options.length&&random()<.42){
        const {t,point}=choose(options);a.target=t;walk(a,tree.path(point),'perch');return;
      }
      const near=tree.all.filter(c=>c!==tree.all[0]&&dist(c,a)<=4&&tree.path(c).length<=10);
      if(near.length)walk(a,tree.path(choose(near)),'rest');else rest(a);
    }
    function occupied(t,except){
      return state.actors.some(a=>a!==except&&(a.seat===t||a.target===t));
    }
    function arrive(a){
      a.f%=2;
      switch(a.after){
        case 'perch': {
          const t=a.target;a.target=null;
          if(t&&items.includes(t)&&!occupied(t))jump(a,anchor(t,seats[t.k]),t);
          else rest(a);
          break;
        }
        case 'rest':rest(a);break;
        case 'hello':wait(a,'hello',2,'wave');break;
        case 'exit':a.gone=true;break;
        case 'bye':stand(a);wait(a,'bye',1.65,'wave');break;
        case 'look':{
          const t=a.target;a.target=null;
          a.bubble=t.k;a.seen.push(t.id);
          if(seats[t.k]&&t.k!=='cattree'&&!occupied(t)){
            a.returnPoint={x:a.x,v:a.v};a.seat=t;
            Object.assign(a,anchor(t,seats[t.k]));a.f=t.f;
          }
          wait(a,'look',rand(4.5,6.5),a.seat?'sit':'stand');
          break;
        }
        case 'wander':wait(a,'wander',rand(2,4),'stand');break;
      }
    }
    function stand(a){
      if(a.returnPoint)Object.assign(a,a.returnPoint);
      a.returnPoint=null;a.seat=null;a.z=0;a.bubble=null;a.target=null;
    }
    function leave(a){
      // 关灯可能发生在半步中间。先沿原方向走完这一步，避免回程斜穿柜角。
      if(a.action==='walk'&&a.path.length){
        a.path.length=1;a.after='bye';a.leaving=true;return;
      }
      stand(a);a.leaving=true;
      wait(a,'bye',1.65,'wave');
    }
    function visit(a){
      stand(a);
      const tree=board.search(a);
      if(!tree.all.some(q=>dist(q,a)>=2)){leave(a);return}
      if(a.seen.length<a.goal){
        const options=[];
        for(const t of items){
          if(t.k==='cat'||a.seen.includes(t.id)||occupied(t))continue;
          const aim=approach(t),q=nearestTo(tree.all,aim);
          if(dist(q,aim)>2)continue;
          const path=tree.path(q);
          if(path.length<=24)options.push({t,path});
        }
        const chairs=options.filter(o=>seats[o.t.k]&&o.t.k!=='cattree');
        if(options.length){
          const {t,path}=choose(chairs.length?chairs:options);
          a.target=t;walk(a,path,'look');return;
        }
      }
      if(a.age>=23.5){leave(a);return}
      const nearby=tree.all.filter(q=>dist(q,a)>1&&dist(q,a)<4&&tree.path(q).length<=12);
      if(nearby.length)walk(a,tree.path(choose(nearby)),'wander');
      else wait(a,'wander',3,'stand');
    }
    function enterGuest(){
      const free=board.front.filter(q=>state.actors.every(a=>dist(q,a)>1));
      const doors=free.length?free:board.front;
      const open=doors.filter(c=>board.cells.some(q=>q.x<9.5&&q.v<9.5&&dist(q,c)===.5));
      const door=choose(open.length?open:doors);
      if(!door)return;
      const available=n=>n!==lastGuest&&!state.guests.some(a=>a.who===n);
      const recent=[...new Set(p.od.map(q=>q.who%12))].filter(available);
      const who=choose(recent.length?recent:Array.from({length:12},(_,i)=>i).filter(available));
      const a=actor('guest',door);
      a.who=lastGuest=who;a.goal=random()<.5?2:3;
      state.guests.push(a);state.actors.push(a);
      const tree=board.search(door);
      if(!tree.all.some(q=>dist(q,a)>=2)){leave(a);return}
      const inside=tree.all.filter(q=>q.x<9.5&&q.v<9.5&&tree.path(q).length<=5);
      walk(a,inside.length?tree.path(choose(inside)):[],'hello');
    }
    function enterCat(initial){
      if(!record)return;
      const saved=initial&&items.find(t=>t.id===record.seat&&seats[t.k]);
      let pos=initial?nearestTo(board.cells,record):choose(board.front)||nearestTo(board.cells,{x:9,v:9});
      const seat=saved||(!pos&&items.find(t=>seats[t.k]&&!occupied(t)));
      if(!pos&&!seat)pos={x:9.5,v:9.5};
      const a=state.cat=actor('cat',seat?anchor(seat,seats[seat.k]):pos);
      state.actors.push(a);
      a.f=record.f%2||0;
      if(seat){a.seat=seat;a.z=seats[seat.k][2];a.f=seat.f}
      if(initial||seat||!board.cells.length)rest(a,'sit');
      else{
        const tree=board.search(a);
        const inward=tree.all.filter(q=>q.x+q.v<a.x+a.v-1&&tree.path(q).length<=7);
        walk(a,inward.length?tree.path(choose(inward)):[],'rest');
      }
    }
    function sync(){
      items=p.put[p.cur];
      const switched=state.room!==p.cur;
      const signature=items.filter(t=>t.k!=='cat').map(t=>[t.id,t.k,t.x,t.v,t.f].join('/')).join(',');
      if(!switched&&signature===layouts&&!!record===!!p.cat)return;
      layouts=signature;board=grid(items);
      if(switched){
        state.room=p.cur;state.cat=null;state.actors=[];state.guests=[];
        nextVisit=rand(6,14);follow=Infinity;
      }
      if(p.cat&&!state.cat){
        const source=Object.values(p.put).find(list=>list.some(t=>t.k==='cat'));
        record=source?.find(t=>t.k==='cat');
        if(!record){
          record={id:p.uid++,k:'cat',x:5,v:7,f:0};items.push(record);write();
        }else if(source!==items){
          source.splice(source.indexOf(record),1);items.push(record);
          delete record.seat;follow=rand(2,4);write();
        }
        if(!Number.isFinite(follow))enterCat(true);
      }
      if(switched)return;
      // 布局变化时取消旧路线，座位仍在就随座位移动，否则就近跳开。
      for(const a of state.actors){
        if(!a.seat&&!a.target&&a.action!=='jump'&&board.cells.some(c=>dist(a,c)<.26)&&
           a.path.every(q=>board.cells.some(c=>c.id===q.id)))continue;
        a.target=null;
        if(a.seat&&items.includes(a.seat)){
          Object.assign(a,anchor(a.seat,seats[a.seat.k]));a.f=a.seat.f;
          if(a.kind==='cat')rest(a);else a.returnPoint=nearestTo(board.cells,approach(a.seat));
          continue;
        }
        const pos=nearestTo(board.cells,a);
        if(a.kind==='cat'){
          if(pos&&(a.seat||a.z||dist(a,pos)>.36))jump(a,pos);
          else if(pos){a.x=pos.x;a.v=pos.v;rest(a,'sit')}
          else{
            const seat=items.find(t=>seats[t.k]&&!occupied(t));
            if(seat)jump(a,anchor(seat,seats[seat.k]),seat);
            else{a.seat=null;a.z=0;rest(a,'sit')}
          }
        }else if(pos){
          stand(a);a.x=pos.x;a.v=pos.v;
          if(a.leaving)wait(a,'bye',1.65,'wave');else wait(a,'wander',1,'stand');
        }else a.gone=true;
      }
    }
    function advance(a,dt){
      if(a.heart>0){a.heart=Math.max(0,a.heart-dt);return}
      a.age+=dt;a.elapsed+=dt;
      if(a.kind==='guest'&&!a.leaving&&(dark(p)||a.age>=36))leave(a);
      if(a.action==='walk'){
        const end=a.path[0],from=a.start;
        const dx=end.x-from.x,dv=end.v-from.v;
        a.f=Math.abs(dx)>Math.abs(dv)?(dx>0?1:3):(dv>0?0:2);
        a.step+=dt/(a.leaving ? .19 : .26);
        const u=Math.min(1,a.step);
        a.x=from.x+dx*u;a.v=from.v+dv*u;
        a.pose='walk'+(Math.floor(a.elapsed/.13)%4);
        if(u===1){
          a.step-=1;a.start=a.path.shift();
          if(!a.path.length)arrive(a);
        }
        return;
      }
      a.left-=dt;
      if(a.action==='jump'){
        const u=Math.min(1,a.elapsed/.58);
        for(const k of ['x','v','z'])a[k]=a.start[k]+((a.end[k]||0)-a.start[k])*u;
        a.z+=4*u*(1-u)*1.6;
        if(a.left<=0){a.f=a.seat?.f??(a.f%2);rest(a)}
        return;
      }
      if(a.action==='rest'&&a.pose.startsWith('lick')&&!quiet){
        a.pose=a.elapsed>2.6?'sit':'lick'+(Math.floor(a.elapsed/.35)%2);
      }
      if(a.left>0)return;
      if(a.kind==='cat'){
        if(dark(p)&&random()<.58)rest(a,'sleep');else moveCat();
      }else if(a.action==='bye'){
        const tree=board.search(a),exit=tree.all.find(q=>board.front.includes(q));
        if(exit)walk(a,tree.path(exit),'exit');else a.gone=true;
      }else visit(a);
    }
    function tick(dt){
      state.time+=dt;
      if(!state.cat&&record&&(follow-=dt)<=0)enterCat(false);
      if(!dark(p)&&state.guests.length<(p.lv>=8?2:1)&&(nextVisit-=dt)<=0){
        enterGuest();nextVisit=rand(14,20);
      }
      for(const a of state.actors)advance(a,dt);
      for(const a of state.guests.filter(a=>a.gone)){
        state.guests.splice(state.guests.indexOf(a),1);
        state.actors.splice(state.actors.indexOf(a),1);
        a.el?.remove();nextVisit=rand(20,45);
      }
    }
    function drop(point,seat){
      const a=state.cat;
      a.target=null;a.heart=0;
      // 手动放猫优先于客人选座。客人回到座前，或走完原路后另找目标。
      if(seat)for(const guest of state.guests){
        if(guest.seat===seat){stand(guest);wait(guest,'wander',1,'stand')}
        else if(guest.target===seat){guest.target=null;guest.after='wander'}
      }
      const q=seat?anchor(seat,seats[seat.k]):nearestTo(board.cells,point);
      if(!q)return;
      a.seat=seat;a.x=q.x;a.v=q.v;a.z=q.z||0;a.f=seat?.f??(a.x<a.v?1:0);
      rest(a,'sit');
    }
    sync();
    return Object.assign(state,{sync,tick,drop});
  }

  let sim,owner,timer,last=0;
  // 角色和落地家具一起排前后。只比家具再插角色会出错：两件互不遮挡的家具
  // 先后任意，夹在中间的角色却可能既要在这件之前、又要在那件之后。
  const before=(a,b)=>a.r<=b.l||a.f<=b.b;
  function stack(items,actors){
    const nodes=[...items.map(t=>({t,box:boxOf(t)})),
      ...actors.map(a=>({a,box:{l:a.drawPos.x,r:a.drawPos.x,b:a.drawPos.v,f:a.drawPos.v}}))];
    const over=(n,m)=>{ // n 必须先画
      if(m.a&&n.t){
        const {x,v}=m.a.drawPos;
        // 坐着或正从上面跳下时，角色总在这件家具上方。
        if(n.t===m.a.seat||x>n.box.l&&x<n.box.r&&v>n.box.b&&v<n.box.f)return true;
      }
      if(n.a&&m.t&&over(m,n))return false;
      const p=before(n.box,m.box),q=before(m.box,n.box);
      return p&&!q;
    };
    const list=[],left=nodes.slice();
    while(left.length){
      const i=left.findIndex(m=>left.every(n=>n===m||!over(n,m)));
      list.push(left.splice(Math.max(0,i),1)[0]);
    }
    return list;
  }
  function orderActors(){
    const world=$('world'),flat=view.order.filter(t=>!floor(t)),order=[...flat];
    const sequence=flat.map(nodeOf);
    for(const n of stack(view.order.filter(floor),sim.actors)){
      if(n.a){n.a.layer=order.length;sequence.push(n.a.el)}
      else{order.push(n.t);sequence.push(nodeOf(n.t))}
    }
    view.order=order;
    // 从后往前，只搬动位置不对的节点。
    const known=new Set(sequence);let next=null;
    for(const el of sequence.reverse()){
      if(!el)continue;
      let after=el.nextSibling;
      while(after&&!known.has(after))after=after.nextSibling; // 爱心、落点框不算
      if(el.parentNode!==world||after!==next)world.insertBefore(el,next);
      next=el;
    }
  }
  function spriteNode(a){
    const el=document.createElement('div');
    el.className='actor '+a.kind;
    const key=a.kind==='cat'?'a_cat':'a_guest'+a.who;
    const sheet=images[key];
    const [w,h]=sheet?.cell||(a.kind==='cat'?[200,220]:[216,245]);
    const [x,y]=sheet?.foot||[w/2,h-24];
    el.innerHTML='<div class="sprite"></div><div class="thought" hidden></div>';
    a.el=el;a.body=el.firstElementChild;a.note=el.lastElementChild;
    a.sheet=sheet;a.frame=null;a.shown=null;
    Object.assign(a.body.style,{left:-x+'px',top:-y+'px',width:w+'px',height:h+'px',transformOrigin:x+'px '+y+'px'});
    const fallback=()=>{a.sheet=null;a.body.innerHTML=a.kind==='cat'?furPic('cat'):guest(a.who)};
    if(sheet){
      // 只为到访的客人取图，整张表只创建一个 img；各帧裁切共用脚底锚点。
      const img=document.createElement('img');
      img.alt='';img.draggable=false;img.onerror=fallback;img.width=sheet.w;img.height=sheet.h;
      img.style.width=sheet.w+'px';img.style.height=sheet.h+'px';
      a.body.append(img);img.src=srcFor(key);
    }else fallback();
    return el;
  }
  function paint(force=false){
    if(!sim)return;
    let sort=force;
    for(const a of sim.actors){
      if(!a.el){spriteNode(a);sort=true}
      const cat=a.kind==='cat',moving=a.action==='walk'||a.action==='jump';
      // 减少动态效果时，绘制与命中都停在出发点。临近抵达淡出，再在终点淡入。
      const still=calm&&moving&&a.drawPos;
      if(!still){
        const [x,y]=project(a.x,a.v,a.z);
        a.px=view.ox+x;a.py=view.oy+y;
        const cell=[half(a.x),half(a.v),a.seat?.id].join('/');
        if(a.cell!==cell||!a.drawPos){
          sort=true;a.cell=cell;a.drawPos={x:a.x,v:a.v,seat:a.seat,f:a.f%2};
        }
      }
      const react=a.heart>0;
      const pose=react?(cat?'sit':'happy'):calm&&moving?(cat?'sit':'stand'):a.pose;
      const dir=calm&&moving?a.drawPos.f:react?a.f%2:a.f;
      const frame=pose+dir;
      if(a.sheet&&a.frame!==frame){
        const [col,row]=a.sheet.frames[pose][dir], [w,h]=a.sheet.cell;
        a.body.firstElementChild.style.transform=translate([-w*col,-h*row]);
        a.frame=frame;
      }
      const transform=translate([a.px,a.py]);
      if(force||transform!==a.transform){a.el.style.transform=transform;a.transform=transform}
      const remaining=a.action==='walk'?(a.path.length-a.step)*(a.leaving ? .19 : .26):a.left;
      const fade=still&&remaining<.4?0:a.leaving&&a.action==='walk'&&a.path.length===1?1-a.step:
        a.age<.4?a.age/.4:1;
      const opacity=String(clamp(fade,0,1));
      if(a.el.style.opacity!==opacity)a.el.style.opacity=opacity;
      a.el.classList.toggle('air',!calm&&a.action==='jump');
      const note=react?'heart':a.bubble;
      if(a.shown!==note){
        const top=Math.min(a.sheet?.foot[1]||200,a.py-102);
        a.note.style.bottom=Math.max(80,top-18)+'px';
        a.note.hidden=!note;a.note.innerHTML=(note&&note!=='heart'?furPic(note):'')+'<b>♥</b>';
        a.note.classList.toggle('justHeart',note==='heart');
        a.shown=note;
      }
    }
    if(sort)orderActors();
  }
  function canRun(){
    return sim&&!document.hidden&&!$('home').hidden&&$('shop').hidden&&$('stock').hidden&&$('win').hidden&&$('loading').hidden&&!M;
  }
  function loop(){
    timer=null;
    if(!canRun())return;
    const now=performance.now();
    sim.tick(Math.min(.25,(now-last)/1000));last=now;paint();
    const active=sim.actors.some(a=>a.age<.5||a.action==='jump'||a.action==='walk');
    timer=setTimeout(loop,active&&!calm?33:180);
  }
  function pause(){clearTimeout(timer);timer=null}
  function resume(){
    if(!canRun()){pause();return}
    if(timer==null){last=performance.now();timer=setTimeout(loop,32)}
  }
  if(typeof MutationObserver!=='undefined'){
    const observer=new MutationObserver(resume);
    for(const id of ['home','shop','stock','win','loading'])observer.observe($(id),{attributes:true,attributeFilter:['hidden']});
  }
  addEventListener('visibilitychange',resume);
  addEventListener('pagehide',pause);addEventListener('pageshow',resume);
  function mount(){
    if(owner!==P){owner=P;sim=create(P,Math.random,calm,save)}
    else sim.sync();
    paint(true);lighting();resume();
  }
  function lighting(drag){
    const home=$('home'),night=dark(P);
    home.classList.toggle('night',night);
    $('flies').hidden=!night||!ROOM[P.cur].out;
    $('sun').setAttribute('aria-label',night?'开大灯':'关大灯');
    $('sun').setAttribute('aria-pressed',String(night));
    const sources=things().filter(t=>t!==M?.original&&isLit(t));
    if(drag&&isLit(drag))sources.push(drag);
    const light=[],glow=[],r=home.getBoundingClientRect(),q=$('room').getBoundingClientRect();
    // 夜色铺满整页，按钮和文字另在上层。
    for(const id of ['dusk','glow'])Object.assign($(id).style,{left:r.left-q.left+'px',top:r.top-q.top+'px',width:r.width+'px',height:r.height+'px'});
    for(const t of sources){
      let points;
      if(t.k==='lights'){
        points=[-2.9,-1.45,0,1.45,2.9].map(u=>pointOf({...t,x:t.x+u,v:t.v+.078*u*u-.39}));
      }else{
        const q=anchor(t,t.k==='desk'?[-1.12,-.41,2.88]:[0,0,3.62]);
        points=[project(q.x,q.v,q.z)];
      }
      for(const [u,v] of points){
        const x=view.left-r.left+(view.ox+u)*view.scale,y=view.top-r.top+(view.oy+v)*view.scale;
        const size=(t.k==='lights'?150:340)*view.scale;
        const origin=`circle ${size}px at ${x}px ${y}px`;
        light.push(`radial-gradient(${origin},#ffce7b 6%,#ffab484d 55%,transparent)`);
        glow.push(`radial-gradient(${origin},#ffcf6342,transparent 90%)`);
      }
    }
    $('dusk').style.backgroundImage=[...light,'linear-gradient(170deg,#7c70b4,#a29ddd 60%,#b3a9e2)'].join(',');
    $('glow').style.backgroundImage=glow.join(',')||'none';
  }
  function clickSound(){tone(930,0,.045,.07,'triangle');tone(570,.035,.06,.055)}
  $('sun').onclick=()=>{
    if(M)return;
    switchRoom(P);clickSound();lighting();save();
    if(dark(P)&&sim.cat?.action==='rest')sim.cat.pose='sleep';
  };
  function toggle(t){
    if(!lamps.has(t.k))return false;
    switchLamp(t);moveNode(nodeOf(t),t);lighting();clickSound();save();return true;
  }
  function pick(x,y,index){
    const candidates=sim.actors.filter(a=>{
      if(a.el.style.opacity==='0')return false;
      const w=a.kind==='cat'?82:89,h=a.kind==='cat'?(a.pose==='sleep'?103:158):220;
      return ((x-a.px)/w)**2+((y-a.py+h*.46)/(h*.59))**2<=1;
    });
    return candidates.find(a=>a.kind==='cat'&&index<a.layer)||
      (index<0&&candidates.find(a=>a.kind==='guest'));
  }
  function drag(m,e){
    if(!m.on&&Math.hypot(e.clientX-m.x,e.clientY-m.y)<7)return;
    m.on=true;
    const a=m.actor;
    if(a.kind!=='cat')return;
    const [x,y]=local(e);
    a.el.classList.add('held');
    a.el.style.transform=translate([x+m.dx,y+m.dy-24]);
  }
  function release(m,e,ok){
    const a=m.actor;
    a.el.classList.remove('held');
    if(m.on&&a.kind==='cat')a.transform=null;
    if(ok&&m.on&&a.kind==='cat'){
      const [x,y]=local(e),[u,v]=unproject(x+m.dx-view.ox,y+m.dy-view.oy);
      const seat=view.order.slice().reverse().find(t=>seats[t.k]&&hit(t,x,y));
      sim.drop({x:u,v},seat);SFX.put();
      motion(a.body,[0,-7,6,-3,0].map(d=>({transform:`rotate(${d}deg)`})),360);
    }else if(ok&&!m.on){
      if(a.kind==='cat'){
        SFX.meow();
        if(a.action==='rest'){a.pose='sit';a.left=4}
      }else tone(880,0,.14,.09);
      a.heart=1.1;
      motion(a.body,[{transform:'scale(1.08,.93)'},{transform:'translateY(-36px) scale(.96,1.06)'},{transform:'none'}],390);
    }
    paint(true);resume();
  }
  return {create,stack,grid,anchor,seats,lamps,isLit,dark,switchRoom,switchLamp,mount,lighting,toggle,pick,drag,release,resume,pause};
})();
startHome();
