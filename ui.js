const $=s=>document.querySelector(s), all=s=>document.querySelectorAll(s);
const paths={
 world:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M4 6l6 1 3 4 5-2 1-4M2.5 12l4-1 5 4 2 6m8-8-4 1-1 4 1 2',
 plane:'M21.4 2.6c1.2 1.2.2 3.7-1.1 5l-4.2 4.2 2.2 8-2.1 2-4.3-6.8-4.4 3.6.2 3.2-1.5.5-1.5-3-3-1.5.5-1.5 3.2.2L9 12.1 2.2 7.8l2-2.1 8 2.2 4.2-4.2c1.3-1.3 3.8-2.3 5-1.1Z',
 fox:'M2 3l6 3q4-1.5 8 0l6-3-1 10 1 3-10 6L2 16l1-3ZM3 14q6-1 9 6 3-7 9-6M8 11v1m8-1v1M11 18h2',
 bike:'M9 16.5a4 4 0 1 1-8 0 4 4 0 0 1 8 0Zm14 0a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM19 16.5 15 4h-3M5 16.5l4-8h7l-5 8H5m6 0L7 6H5',
 car:'M4 10l2.3-5h11.4l2.3 5m-16 0h16l2 3v5H2v-5Zm0 8v2m16-2v2M5 14h2m10 0h2M2 8l2 2m18-2-2 2',
 down:'M5 9l7 7 7-7',up:'M5 15l7-7 7 7',right:'M9 5l7 7-7 7',close:'M5 5l14 14M19 5 5 19',search:'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6',
 camera:'M4 7h3l2-3h6l2 3h3q2 0 2 2v9q0 2-2 2H4q-2 0-2-2V9q0-2 2-2Zm12 6a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM9 9a3 3 0 1 1 5.3 2c-.9 1-2.3 1.2-2.3 3M12 17v.3',
 sound:'M3 9h4l5-4v14l-5-4H3Zm13 0q3 3 0 6m3-9q6 6 0 12',
 mute:'M3 9h4l5-4v14l-5-4H3Zm13 1 5 5m0-5-5 5',
 clock:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM12 6v6l4 2',
 sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0ZM12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5M20 4l-1.5 1.5m-13 13L4 20m14.5-1.5L20 20',
 dusk:'M1 16h22m-19 4h16M6 16a6 6 0 1 1 12 0M12 3v3M3 7l2 2m16-2-2 2',
 moon:'M21 14A9.7 9.7 0 0 1 10 3 9.5 9.5 0 1 0 21 14Z',
 speed:'M3 18a10 10 0 1 1 18 0M12 15l5-6m-8 9h6',
 hill:'M1 20 9 5l4 7 3-4 7 12ZM6.5 10l2.5 2 2-2',
 route:'M7 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Zm0 0h11a3 3 0 0 0 0-6H7a3 3 0 0 1 0-6h11m-2-3 3 3-3 3',
 mouse:'M5 9a7 7 0 1 1 14 0v6a7 7 0 1 1-14 0ZM12 6v4',
 pin:'M20 10q0 5-8 12Q4 15 4 10a8 8 0 1 1 16 0Zm-5 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
 check:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM7 12l3.5 3.5 6.5-7'
};
function icon(id){return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round" stroke-linecap="round"><path d="'+paths[id]+'"/></svg>';}
all('[data-i]').forEach(el=>el.innerHTML=icon(el.dataset.i));
$('.earth').innerHTML=icon('world');
$('#audio').innerHTML=icon('mute');
let toastID;
function toast(text){
  const el=$('#message');el.textContent=text;el.classList.add('show');
  clearTimeout(toastID);toastID=setTimeout(()=>el.classList.remove('show'),2200);
}
const visited=new Set();
try{for(const key of JSON.parse(localStorage.foxWorldLog||'[]'))visited.add(key);}catch{}
function stamp(site){
  if(visited.has(site[1]))return;
  visited.add(site[1]);
  try{localStorage.foxWorldLog=JSON.stringify([...visited]);}catch{}
  toast('足迹 +1　'+site[0]+'　'+visited.size+' / 24');
}
const explorer=$('#explorer'),guide=$('#guide'),search=$('#search');
let globe,selected;
function choose(id){
  selected=cities.find(c=>c.id===id);
  globe.focus(id);
  all('#cities button').forEach(b=>b.classList.toggle('active',b.dataset.city===id));
  const stops=$('#stops');stops.innerHTML='';
  const label=document.createElement('span');
  label.textContent=selected.country+'  ·  '+selected.en+'　/　地标直达';
  stops.append(label);
  for(const site of selected.sites){
    const b=document.createElement('button'),done=visited.has(site[1]);
    b.innerHTML='<i class="'+(done?'done':'')+'">'+icon(done?'check':'pin')+'</i>'+site[0]+'<i>'+icon('right')+'</i>';
    b.onclick=()=>{explorer.close();arrive(selected,site);};
    stops.append(b);
  }
  $('#travel').hidden=false;
  $('#travel').innerHTML=icon(mode)+' 前往'+selected.name;
}
function cityList(){
  const q=search.value.trim().toLowerCase();
  const results=cities.filter(c=>[c.name,c.en,c.country,...c.sites.map(s=>s[0])].some(n=>n.toLowerCase().includes(q)));
  const el=$('#cities');el.innerHTML='';
  for(const c of results){
    const b=document.createElement('button'); b.textContent=c.name;b.dataset.city=c.id;b.onclick=()=>choose(c.id);el.append(b);
  }
  if(results.length)choose((results.includes(selected)?selected:results[0]).id);
  else{$('#stops').innerHTML='<p>没有匹配的地点，试试「东京」或「金门大桥」。</p>';$('#travel').hidden=true;}
}
function openMap(){
  if(explorer.open){explorer.close();return;}
  pauseControls();selected=city;
  $('#progress').textContent='足迹  '+visited.size+' / 24';
  explorer.showModal();search.value='';
  globe=createGlobe($('#globe'),cities,id=>{search.value='';selected=cities.find(c=>c.id===id);cityList();});
  cityList();
  $('#picker').scrollTop=0;
}
$('#travel').onclick=()=>{explorer.close();arrive(selected);};
$('#map').onclick=$('#destination').onclick=openMap;
search.oninput=cityList;
search.onkeydown=e=>{
  if(e.key!=='Enter'||e.isComposing||$('#travel').hidden)return;
  e.preventDefault();
  const term=search.value.trim(),s=term&&selected.sites.find(s=>s[0].includes(term));
  explorer.close();arrive(selected,s||null);
};
explorer.onclose=()=>{globe.destroy();globe=null;};
all('.close').forEach(b=>b.onclick=()=>b.closest('dialog').close());
$('#help').onclick=()=>{pauseControls();guide.showModal();};
$('#reset').onclick=()=>{guide.close();arrive(city);};
$('#time').onclick=()=>$('#lighting').hidden=!$('#lighting').hidden;
all('[data-hour]').forEach(b=>b.onclick=()=>{setTime(b.dataset.hour);$('#lighting').hidden=true;});
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#lighting,#time'))$('#lighting').hidden=true;});
const compass=$('#scale').getContext('2d'),mini=$('#mini').getContext('2d');
function hud(){
  const heading=(round(yaw*180/PI)%360+360)%360;
  $('#heading').textContent=heading+'°';
  compass.clearRect(0,0,640,76);
  compass.textAlign='center';compass.font='bold 22px system-ui';
  for(let a=0;a<360;a+=5){
    const x=320+((a-heading+540)%360-180)*6;
    if(x<0||x>640)continue;
    compass.fillStyle='white';
    if(a%45===0)compass.fillText(['N','NE','E','SE','S','SW','W','NW'][a/45],x,24);
    compass.fillRect(x,a%15===0?34:44,2.6,a%15===0?25:13);
  }
  const f=(n,label)=>abs(n).toFixed(4)+'° '+label[+(n<0)];
  $('#coordinates').textContent=f(city.lat-pos.z/111320,'NS')+'  '+f(city.lon+pos.x/(111320*cos(city.lat*PI/180)),'EW');
  $('#speed').textContent=round(abs(speed)*3.6);
  $('#altitude').textContent=round(pos.y);
  const meters=all('.meter div');
  meters[0].style.width=clamp(abs(speed)/settings[mode].max*100,0,100)+'%';
  meters[1].style.width=pos.y/9+'%';
  const s=mode==='plane'?.215:.69;
  const c=mini;c.setTransform(1,0,0,1,0,0);
  c.fillStyle='#cfddbc';c.fillRect(0,0,380,380);
  c.translate(190,190);c.scale(s,s);c.translate(-pos.x,-pos.z);
  const r=200/s;
  c.fillStyle='#accf90';
  for(const [x,z] of world.parks)c.fillRect(x-48,z-48,96,96);
  c.fillStyle='#dfcdb1';
  for(const [x,z,w,d] of world.map)if(abs(pos.x-x)<r+30&&abs(pos.z-z)<r+30)c.fillRect(x-w/2,z-d/2,w,d);
  c.fillStyle='#fffbdf';
  for(let i=-28;i<=28;i++){
    c.fillRect(i*STEP-8,pos.z-r,16,r*2);c.fillRect(pos.x-r,i*STEP-8,r*2,16);
  }
  c.fillStyle='#73b9cc';c.beginPath();
  for(let z=-2400;z<=2400;z+=16)c.lineTo(river(city,z)-city.width,z);
  for(let z=2400;z>=-2400;z-=16)c.lineTo(river(city,z)+city.width,z);
  c.closePath();c.fill();c.strokeStyle='#ffffe7';c.lineWidth=10;c.stroke();
  for(const side of [-1,1]){
    c.beginPath();
    for(let z=pos.z-r-32;z<pos.z+r+32;z+=12)c.lineTo(bank(city,z,side),z);
    c.lineWidth=22;c.strokeStyle='#fff5d5';c.stroke();
    c.lineWidth=12;c.strokeStyle='#f9c776';c.stroke();
  }
  c.strokeStyle='#fff';
  for(const [,key,x,z] of city.sites){
    c.beginPath();c.arc(x,z,10/s,0,PI*2);c.fillStyle=visited.has(key)?'#129e87':'#fd9955';c.fill();c.lineWidth=3/s;c.stroke();
  }
  c.setTransform(1,0,0,1,190,190);c.rotate(yaw);
  c.beginPath();c.moveTo(0,-31);c.lineTo(-22,22);c.lineTo(0,13);c.lineTo(22,22);c.closePath();
  c.fillStyle='#fc603f';c.strokeStyle='white';c.lineWidth=6;c.stroke();c.fill();
}
