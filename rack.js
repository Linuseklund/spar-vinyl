'use strict';
// Original jacket designs for the fictional demo records only.
const inks=[
 ['#eb4a27','#171823','#ffebbb'],['#053869','#67e3ed','#e6fbf3'],
 ['#f1cc82','#a9351c','#312732'],['#372250','#d589ec','#fff0e3'],
 ['#152a48','#ff774a','#ffe8cb'],['#27377b','#7ee5d6','#f5eede'],
 ['#f8cbca','#bd3d54','#471d32'],['#204943','#c3eb79','#f9f4d0']
];
function demoSleeve(r,reverse=false){
 const n=Number(String(r.id).split('-')[1])||0;
 const [paper,ink,type]=inks[Math.abs(Math.trunc(n))%inks.length]||inks[0];
 if(reverse)return '<div class="sleeve-design" style="background:'+paper+';color:'+type+'"><strong>'+esc(r.artist)+'</strong><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="32" fill="#141418"/><circle cx="50" cy="50" r="12" fill="'+ink+'"/><circle cx="50" cy="50" r="2" fill="'+paper+'"/></svg><small>'+esc(r.label)+' · '+esc(r.year)+'</small></div>';
 const repeat=(count,draw)=>Array.from({length:count},(_,i)=>draw(i)).join('');
 const patterns=[
  ()=>repeat(16,i=>'<ellipse cx="46" cy="58" rx="43" ry="18" transform="rotate('+i*9+' 46 58)"/>'),
  ()=>repeat(24,i=>'<path d="M-5 '+(42+i*2)+'q30 -39 54 -9t60 -1"/>'),
  ()=>repeat(9,i=>'<circle cx="'+(23+7*i)+'" cy="56" r="26"/>'),
  ()=>repeat(17,i=>'<rect x="22" y="24" width="56" height="56" transform="rotate('+i*5+' 50 52)"/>')
 ];
 const pattern=patterns[Math.abs(Math.trunc(n))%4]||patterns[0];
 return '<div class="front sleeve-design" style="background:'+paper+';color:'+type+'"><svg viewBox="0 0 100 100" fill="none" stroke="'+ink+'" stroke-width="1.1" aria-hidden="true">'+pattern()+'</svg><strong>'+esc(r.title)+'</strong><small>'+esc(r.artist)+'</small></div>';
}

const reduceRackMotion=matchMedia('(prefers-reduced-motion: reduce)');
let mode='covers', gesture=null, frame=0, suppressUntil=0;
const clampIndex=x=>Math.max(0,Math.min(rackList.length-1,x));
function updateCaption(){
 const item=rackList[Math.round(rackCenter)];
 const back=item?.id===selected&&side==='back';
 const title=item?.title||'';
 const artist=item?[item.artist,item.year,back?'Baksida':''].filter(Boolean).join(' · '):'';
 if($('#rackTitle').textContent!==title)$('#rackTitle').textContent=title;
 if($('#rackArtist').textContent!==artist)$('#rackArtist').textContent=artist;
 $('#turnRecord').disabled=!item;
 $('#turnRecord').setAttribute('aria-label',back?'Visa framsidan':'Visa baksidan');
 const color=/^#[0-9a-f]{6}$/i.test(item?.color)?item.color:'#435373';
 rack.parentElement.style.setProperty('--glow',color+'99');
 const position=(item?Math.round(rackCenter)+1:0)+' / '+rackList.length;
 $('.land-count').textContent=$('#position').textContent=position;
 $('#scrubber').value=Math.round(rackCenter);
}

function layoutRack(center){
 if(!rackList.length)return;
 const w=Math.round(landMedia.matches?Math.min(rack.clientHeight*.86,rack.clientWidth*.51):Math.min(330,rack.clientWidth*.56));
 const compact=mode==='spines';
 rack.style.setProperty('--cover',w+'px');
 rack.style.setProperty('--thickness',Math.max(7,w*(compact ? .059:.032))+'px');
 const range=compact?15:8;
 const visible=new Set();
 for(let i=Math.max(0,Math.floor(center)-range);i<=Math.min(rackList.length-1,Math.ceil(center)+range);i++){
  const r=rackList[i],d=i-center,k=Math.abs(d),sign=Math.sign(d);
  visible.add(r.id);
  let entry=rackNodes.get(r.id);
  if(!entry||entry.record!==r){
   entry?.node.remove();
   entry={node:recordNode(r),record:r};
   rackNodes.set(r.id,entry);
   rack.append(entry.node);
  }
  const b=entry.node,active=i===Math.round(center);
  const t=Math.min(1,k),far=Math.max(0,k-1);
  // Arc outward quickly, then stack progressively deeper into the shelf.
  const x=sign*w*((compact ? .62:.80)*(t+.28*t*(1-t))+far*(compact ? .093:.235));
  const z=-w*((compact ? .19:.36)*t+far*.115);
  const yaw=-sign*((compact?87:54)*t+Math.min(15,far*(compact ? .2:5)));
  const flip=r.id===selected&&side==='back'?180*(1-t):0;
  b.style.transform='translate3d(calc(-50% + '+x+'px),-50%,'+z+'px) rotateY('+(yaw+flip)+'deg)';
  b.style.zIndex=String(200-Math.round(10*k));
  b.style.setProperty('--shade',Math.min(.76,.14*t+far*(compact ? .046 : .14)));
  b.classList.toggle('selected',active);
  b.tabIndex=active?0:-1;
  b.setAttribute('aria-pressed',String(active));
 }
 for(const [id,entry]of rackNodes)if(!visible.has(id)){entry.node.remove();rackNodes.delete(id)}
 updateCaption();
}

function stopRack(){
 cancelAnimationFrame(frame);
 frame=0;
 gesture=null;
 rack.classList.remove('dragging');
}
function settleAt(index){
 const item=rackList[clampIndex(Math.round(index))];
 if(!item)return;
 if(item.id===selected){stopRack();rackCenter=rackList.indexOf(item);layoutRack(rackCenter)}
 else select(item.id);
}
function turn(){
 if(!rackList.length)return;
 if(frame)settleAt(rackCenter);
 side=side==='front'?'back':'front';
 layoutRack(rackCenter);
 renderDetail(rackList[Math.round(rackCenter)]);
}
$('#turnRecord').onclick=turn;
for(const button of $$('[data-mode]'))button.onclick=()=>{
 mode=button.dataset.mode;
 for(const option of $$('[data-mode]'))option.setAttribute('aria-pressed',String(option===button));
 layoutRack(rackCenter);
};
rack.onclick=e=>{
 if(e.detail&&performance.now()<suppressUntil)return;
 landClosePanels();
 const b=e.target.closest('[data-id]');
 if(!b)return;
 if(b.dataset.id===selected)turn();else select(b.dataset.id);
};
rack.onkeydown=e=>{
 const index=Math.round(rackCenter);
 const keys={ArrowLeft:index-1,ArrowRight:index+1,Home:0,End:rackList.length-1};
 if(!Object.hasOwn(keys,e.key))return;
 e.preventDefault();
 settleAt(keys[e.key]);
 rack.querySelector('.selected')?.focus({preventScroll:true});
};
$('#scrubber').oninput=e=>settleAt(+e.target.value);
rack.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0||rackList.length<2)return;
 if(frame)settleAt(rackCenter);
 suppressUntil=0;
 gesture={id:e.pointerId,x:e.clientX,y:e.clientY,last:e.clientX,time:e.timeStamp,start:rackCenter,v:0,moved:false};
};
rack.onpointermove=e=>{
 const g=gesture;
 if(!g||e.pointerId!==g.id)return;
 const dx=e.clientX-g.x,dy=e.clientY-g.y;
 if(!g.moved){
  if(Math.abs(dy)>7&&Math.abs(dy)>Math.abs(dx)){gesture=null;return}
  if(Math.abs(dx)<7)return;
  g.moved=true;
  rack.setPointerCapture(g.id);
  rack.classList.add('dragging');
 }
 const step=Math.max(48,rack.clientWidth*(landMedia.matches ? .18:.34)*(mode==='spines' ? .52:1));
 const dt=Math.max(8,e.timeStamp-g.time);
 g.v=.55*g.v+.45*(g.last-e.clientX)/step/dt;
 g.time=e.timeStamp;g.last=e.clientX;
 rackCenter=clampIndex(g.start-dx/step);
 layoutRack(rackCenter);
};
function endGesture(e){
 const g=gesture;
 if(!g||g.id!==e.pointerId)return;
 gesture=null;
 if(!g.moved)return;
 suppressUntil=performance.now()+320;
 const from=rackCenter;
 const momentum=e.type==='pointerup'&&e.timeStamp-g.time<90&&!reduceRackMotion.matches?Math.max(-3,Math.min(3,g.v*115)):0;
 const target=clampIndex(Math.round(from+momentum));
 if(reduceRackMotion.matches||Math.abs(from-target)<.01)return settleAt(target);
 const start=performance.now(),duration=190+Math.abs(from-target)*70;
 function glide(now){
  const progress=Math.max(0,Math.min(1,(now-start)/duration));
  rackCenter=from+(target-from)*(1-(1-progress)**3);
  layoutRack(rackCenter);
  if(progress<1)frame=requestAnimationFrame(glide);
  else settleAt(target);
 }
 frame=requestAnimationFrame(glide);
}
rack.onpointerup=rack.onpointercancel=endGesture;
// Touch transfers implicit capture from the jacket to the shelf. Ignore the child event.
rack.onlostpointercapture=e=>{if(e.target===rack)endGesture(e)};
rack.onpointerleave=()=>{if(!gesture?.moved)gesture=null};
rack.ondragstart=()=>false;
new ResizeObserver(()=>layoutRack(rackCenter)).observe(rack);
