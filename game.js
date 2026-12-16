const canvas=$('#view'),renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false});
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFShadowMap;
renderer.shadowMap.autoUpdate=false;
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(55,1,.18,9600),sky=makeSky(scene);
function resize(){
  renderer.setPixelRatio(min(devicePixelRatio,1.6,1800/innerWidth));
  renderer.setSize(innerWidth,innerHeight,false);
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
}
resize();window.addEventListener('resize',resize);
const settings={
  plane:{max:65,cruise:19,back:15.8,lift:6.42,pitch:.222,turn:.87},
  fox:{max:6.8,cruise:3.4,back:4.26,lift:1.71,pitch:.191,turn:2.4},
  bike:{max:14,cruise:6.8,back:6.21,lift:2.39,pitch:.206,turn:1.7},
  car:{max:37,cruise:14.5,back:9.05,lift:3.13,pitch:.209,turn:1.43}
};
const models={};
for(const m of Object.keys(settings)) {
  const obj=makeTraveler(m);obj.visible=false;scene.add(obj);models[m]=obj;
}
const contact=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.ShaderMaterial({
  transparent:true,depthWrite:false,
  vertexShader:'varying vec2 v; void main(){v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 v; void main(){gl_FragColor=vec4(.03,.03,.08,.61*(1.-smoothstep(.16,.5,length(v-.5))));}'
}));
scene.add(contact);
const pos=new THREE.Vector3(),keys=new Set(),pointers=new Map();
let city,world,mode='plane',timeMode,auto=true,direction=1,bankSide=1;
let speed=0,yaw=0,orbit=0,tilt=0,zoom=1,steer=0,climb=0,course,progress=0,distance=0;
let t=0,lastTime=0,lastHUD=-1,lastClock=-100,joyX=0,joyY=0,stickId;
const hours={day:12.25,dusk:17.78,night:21.5};
function setTime(key){
  timeMode=key;
  const stamp=new Date().toLocaleTimeString('en-GB',{timeZone:city.zone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
  const hour=key==='live'?Number(stamp.slice(0,2))+Number(stamp.slice(3))/60:hours[key];
  const dark=sky.set(hour);
  world.setNight(dark);
  for(const model of Object.values(models))model.traverse(o=>{
    if(o.material?.isMeshStandardMaterial){
      o.castShadow=false;
      o.material.color.setScalar(1.12+1.55*dark);
      o.material.emissive.setRGB(.013+.018*dark,.004+.008*dark,.003+.006*dark);
    }
  });
  lastClock=t;
  renderer.shadowMap.needsUpdate=true;
  $('#timeValue').textContent=key==='live'?stamp:({day:'12:15',dusk:'17:47',night:'21:30'})[key];
  $('#timeIcon').innerHTML=icon(key==='live'?'clock':dark>.65?'moon':hour>16?'dusk':'sun');
  all('[data-hour]').forEach(b=>b.classList.toggle('active',b.dataset.hour===key));
}
function pauseControls(){
  keys.clear();pointers.clear();joyX=joyY=0;stickId=undefined;
  $('#stick div').style.transform='';
}
function flash(){
  const el=$('#flash');
  el.style.transition='none';el.style.opacity='.82';
  requestAnimationFrame(()=>requestAnimationFrame(()=>{el.style.transition='';el.style.opacity='0';}));
}
function flightPath(){
  const v=(x,y,z)=>new THREE.Vector3(x,y,z);
  const a={sh:351,ny:290,sf:136,dx:400,ty:248,pa:198,lo:140,sy:135}[city.id];
  const p=[];
  for(let z=960;z>=-1440;z-=240){
    let x=river(city,z);
    if(city.id==='ny'||city.id==='dx')x+=60;
    p.push(v(x,a+sin((z-960)/295)*min(44,a*.2),z));
  }
  p.push(v(river(city,-1570)-397,a+47,-1750),v(-1090,a+96,-1340),v(-1230,a+137,-316),v(-941,a+104,1050),v(-727,a+60,1450),v(river(city,1360)-36,a+27,1340));
  course=new THREE.CatmullRomCurve3(p,true);
  distance=course.getLength();progress=0;
}
function angleDiff(to,from){return atan2(sin(to-from),cos(to-from));}
function followFlight(dt){
  progress=(progress+speed*dt/distance)%1;
  course.getPointAt(progress,pos);
  const aim=course.getPointAt((progress+105/distance)%1);
  const head=atan2(aim.x-pos.x,pos.z-aim.z);
  steer=dt?clamp(angleDiff(head,yaw)*6,-.6,.6):0;
  yaw=dt?yaw+angleDiff(head,yaw)*min(1,dt*3):head;
}
function followStreet(dt){
  pos.z-=direction*speed*dt/hypot(1,bank(city,pos.z+1,bankSide)-bank(city,pos.z,bankSide));
  if(abs(pos.z)>1860){direction*=-1;pos.z=clamp(pos.z,-1860,1860);flash();}
  const lane=mode==='fox'?-13.67:mode==='bike'?-2.3:2.25;
  pos.x=bank(city,pos.z,bankSide)+bankSide*lane;
  pos.y=0;
  const a=roadYaw(city,pos.z,bankSide)+(direction<0?PI:0);
  steer=clamp(angleDiff(a,yaw)*30,-.35,.35);yaw=a;
}
function setAuto(value){
  auto=value;
  $('#auto').classList.toggle('active',auto);
  $('#auto').setAttribute('aria-pressed',auto);
  if(auto)speed=settings[mode].cruise;
}
function enterMode(m,initial=false){
  mode=m;
  for(const key in models)models[key].visible=key===mode;
  all('[data-mode]').forEach(b=>{b.classList.toggle('active',b.dataset.mode===mode);b.setAttribute('aria-pressed',b.dataset.mode===mode);});
  $('#vertical').hidden=$('#climb').hidden=mode!=='plane';
  zoom=1;orbit=tilt=steer=climb=0;
  setAuto(true);
  if(mode==='plane'){
    if(initial)progress=0;
    else{
      let nearest=Infinity;
      for(let i=0;i<160;i++){
        const p=course.getPointAt(i/160),d=hypot(pos.x-p.x,pos.z-p.z);
        if(d<nearest){nearest=d;progress=i/160;}
      }
    }
    followFlight(0);
  }else{
    if(initial){pos.z=788;bankSide=1;direction=1;}
    else{
      bankSide=pos.x<river(city,pos.z)-city.width?-1:1;
      pos.z=clamp(pos.z,-1750,1750);direction=cos(yaw)>0?1:-1;
    }
    followStreet(0);
  }
  lastHUD=-1;
}
function arrive(target,site){
  const changed=target!==city;
  if(world)flash();
  pauseControls();
  if(changed){
    if(world){scene.remove(world.group);world.dispose();}
    city=target;
    world=buildWorld(city);scene.add(world.group);
    $('#cityName').textContent=city.name;$('#cityEn').textContent=city.en;
    flightPath();
    setTime(timeMode==='live'?'live':city.time);
  }
  enterMode(site?'plane':mode,true);
  if(site){
    const [,key,x,z,h]=site;
    const sign=x>=river(city,z)?1:-1;
    const wide=['golden','harbour'].includes(key);
    const a=({opera:.94,frame:.82,liberty:-.83,sky:-.78,one:.85,shard:.72,pagoda:.83,twist:.19,bottle:-.23})[key]??(wide?.32:sign*.42);
    const l=wide?680:max(key==='opera'?332:115,h*1.57);
    pos.set(x-sin(a)*l,max(63,h*.81,wide?184:0),z+cos(a)*l);
    pos.y=max(pos.y,roof(pos.x,pos.z,16)+17);
    yaw=a-(wide?0:sign*min(.39,camera.aspect*.235));
    tilt=clamp(Math.atan((pos.y-h*.5)/l)-.172,0,.63);
    setAuto(false);speed=0;
    stamp(site);
  }else if(changed&&t>0)toast('抵达 '+city.name+'　·　'+city.en);
}
function toggleAuto(){
  if(auto){setAuto(false);speed=climb=0;}
  else enterMode(mode);
}
$('#auto').onclick=toggleAuto;
all('[data-mode]').forEach(b=>b.onclick=()=>{if(mode!==b.dataset.mode){flash();enterMode(b.dataset.mode);}});
function roof(x,z,r){
  let h=0;
  for(const [a,b,w,d,y] of world.blocks)if((mode==='plane'||w<300)&&abs(x-a)<w+r&&abs(z-b)<d+r)h=max(h,y);
  return h;
}
function manual(dt,thrust,turn,vertical){
  const plane=mode==='plane',info=settings[mode];
  const target=thrust*info.max*(thrust<0 ? .42 : 1);
  if(!plane||thrust)speed=mix(speed,target,min(1,dt*(plane?1.15:4)));
  if(abs(speed)<.03||down(' '))speed=0;
  steer=mix(steer,turn,min(1,dt*6));
  yaw+=steer*dt*info.turn*(speed<0&&!plane?-1:1);
  const x=clamp(pos.x+sin(yaw)*speed*dt,-LIMIT,LIMIT),z=clamp(pos.z-cos(yaw)*speed*dt,-LIMIT,LIMIT);
  if(plane){
    climb=mix(climb,vertical,min(1,dt*4));
    pos.y=clamp(pos.y+climb*dt*58,23,900);
    const safety=roof(x,z,10)+12;
    if(safety>pos.y+6){
      pos.y=min(safety,pos.y+dt*145);speed*=.78;
    }else{
      pos.x=x;pos.z=z;pos.y=max(safety,pos.y);
    }
  }else{
    const allow=(a,b)=>abs(a-river(city,b))>=city.width+3&&roof(a,b,mode==='car'?2.35:1)===0;
    if(allow(x,z)){pos.x=x;pos.z=z;}
    else if(allow(pos.x,z))pos.z=z;
    else if(allow(x,pos.z))pos.x=x;
    else speed=0;
  }
  if(abs(pos.x)>=LIMIT||abs(pos.z)>=LIMIT){
    if(abs(speed)>1)toast('到达城市边缘，转向或按 H 返回');
    speed=0;
  }
}
const down=(...names)=>names.some(k=>keys.has(k));
function step(dt){
  const thrust=clamp(+down('w','arrowup')-down('s','arrowdown')+joyY,-1,1);
  const turn=clamp(+down('d','arrowright')-down('a','arrowleft')+joyX,-1,1);
  const vertical=+down('e')-down('q');
  if(thrust||turn||vertical||down(' ')){
    if(auto)setAuto(false);
    if(!pointers.size){orbit=angleDiff(orbit,0)*Math.exp(-dt*5);tilt*=Math.exp(-dt*5);}
  }
  if(auto){if(mode==='plane')followFlight(dt);else followStreet(dt);}
  else manual(dt,thrust,turn,vertical);
  if(down(' '))climb=0;
  const obj=models[mode],air=mode==='plane';
  obj.position.copy(pos);
  if(air)obj.position.y+=.18*sin(t*1.9);
  contact.visible=!air;
  if(!air){
    contact.position.set(pos.x,.035,pos.z);
    contact.rotation.set(-PI/2,-yaw,0,'YXZ');
    const car=mode==='car';
    contact.scale.set(car?3.65:1.6,car?6.41:mode==='bike'?2.92:1.75,1);
  }
  obj.rotation.set(air?climb*.15:.0,-yaw,-steer*(air?.49:mode==='bike'?.15:.028)+(auto&&air?.034*sin(t*.94):0),'YXZ');
  obj.userData.animate(t,speed,steer);
  const info=settings[mode],a=yaw+orbit;
  const back=info.back*zoom*max(1,(air?.91:.75)/camera.aspect);
  const pitch=clamp(info.pitch+tilt,air?-.22:-.07,1.07);
  const offset=atan2(info.lift,info.back)-info.pitch-min(.15,max(0,(630-innerHeight)*.00043));
  const followPitch=pitch+offset;
  const radius=back/cos(info.pitch+offset);
  let r=radius*cos(followPitch);
  if(!air){
    for(let n=1;n<6;n++){
      const dist=r*n/5;
      if(roof(pos.x-sin(a)*dist,pos.z+cos(a)*dist,.25)>0){r=max(1.2,dist-r/5);break;}
    }
  }
  camera.position.set(pos.x-sin(a)*r,max(.55,pos.y+radius*sin(followPitch)),pos.z+cos(a)*r);
  camera.rotation.set(-pitch,-a,air?-steer*.035:0,'YXZ');
  sky.update(camera,t);world.update(t,camera.position);
  if(t-lastClock>15&&timeMode==='live')setTime('live');
  if(t-lastHUD>.1){
    hud();lastHUD=t;
    for(const site of city.sites){
      const [,key,x,z]=site;if(!visited.has(key)&&hypot(pos.x-x,pos.z-z)<(air?284:108))stamp(site);
    }
  }
  soundUpdate();
}
function snapshot(){
  renderer.render(scene,camera);
  const a=document.createElement('a');
  a.href=canvas.toDataURL('image/jpeg',.96);
  a.download='云游行星-'+city.name+'-'+Date.now()+'.jpg';a.click();flash();
}
$('#photo').onclick=snapshot;
window.addEventListener('keydown',e=>{
  const k=e.key.toLowerCase();
  if(e.ctrlKey||e.metaKey||e.altKey||e.target===search)return;
  if(explorer.open||guide.open){
    if(k==='m'&&explorer.open)explorer.close();
    return;
  }
  if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k))e.preventDefault();
  keys.add(k);if(e.repeat)return;
  if(k===' '){setAuto(false);speed=climb=0;}
  if(k==='m')openMap();
  if(k==='r')toggleAuto();
  if(k==='h')arrive(city);
  if(k==='p')snapshot();
  if(k==='?'||k==='/')$('#help').click();
  if(k==='escape'){$('#lighting').hidden=true;zoom=1;tilt=orbit=0;}
  if(['1','2','3','4'].includes(k))all('[data-mode]')[Number(k)-1].click();
});
window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
window.addEventListener('blur',pauseControls);
canvas.onpointerdown=e=>{
  canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,e);
};
canvas.onpointermove=e=>{
  const prev=pointers.get(e.pointerId);if(!prev)return;
  if(pointers.size===1){
    orbit-=(e.clientX-prev.clientX)*.006;
    tilt=clamp(tilt-(e.clientY-prev.clientY)*.004,-.4,.88);
  }else{
    const p=[...pointers.values()].find(k=>k.pointerId!==e.pointerId);
    const d=o=>hypot(o.clientX-p.clientX,o.clientY-p.clientY);
    zoom=clamp(zoom*(d(prev)+.1)/(d(e)+.1),.69,2.2);
  }
  pointers.set(e.pointerId,e);
};
canvas.onlostpointercapture=e=>pointers.delete(e.pointerId);
canvas.onwheel=e=>{e.preventDefault();zoom=clamp(zoom*Math.exp(e.deltaY*.001),.69,2.2);};
canvas.ondblclick=()=>{tilt=orbit=0;zoom=1;};
const stick=$('#stick');
stick.onpointerdown=e=>{stickId=e.pointerId;stick.setPointerCapture(stickId);stick.onpointermove(e);};
stick.onpointermove=e=>{
  if(stickId!==e.pointerId)return;
  const r=stick.getBoundingClientRect(),x=e.clientX-r.left-r.width*.5,y=e.clientY-r.top-r.height*.5;
  const len=max(r.width*.32,hypot(x,y));
  joyX=x/len;joyY=-y/len;
  stick.firstElementChild.style.transform='translate('+joyX*29+'px,'+(-joyY*29)+'px)';
};
stick.onlostpointercapture=()=>{
  if(!auto&&mode==='plane')speed=0;
  stickId=undefined;joyX=joyY=0;stick.firstElementChild.style.transform='';
};
all('[data-key]').forEach(b=>{
  b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys.add(b.dataset.key);};
  b.onlostpointercapture=()=>keys.delete(b.dataset.key);
});
let audio;
$('#audio').onclick=async()=>{
  if(!audio){
    const ctx=new AudioContext();
    const data=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate);
    const samples=data.getChannelData(0);
    for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
    const wind=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),volume=ctx.createGain(),pan=ctx.createStereoPanner();
    wind.buffer=data;wind.loop=true;filter.type='lowpass';volume.gain.value=0;
    wind.connect(filter).connect(volume).connect(pan).connect(ctx.destination);wind.start();
    // A short loop of uneven air pulses gives the propeller and motor a mechanical rumble.
    const pulse=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);
    const air=pulse.getChannelData(0);
    for(let i=0;i<air.length;i++){
      const phase=i/air.length*42%1;
      air[i]=(1-phase*6)*Math.exp(-phase*8)*(1+Math.random()*.47);
    }
    const motor=ctx.createBufferSource(),low=ctx.createBiquadFilter(),gain=ctx.createGain();
    motor.buffer=pulse;motor.loop=true;gain.gain.value=0;
    low.type='lowpass';low.frequency.value=270;
    motor.connect(low).connect(gain).connect(ctx.destination);motor.start();
    audio={ctx,filter,volume,pan,motor,gain,on:false};
  }
  audio.on=!audio.on;
  if(audio.on)await audio.ctx.resume();else await audio.ctx.suspend();
  $('#audio').innerHTML=icon(audio.on?'sound':'mute');
  $('#audio').setAttribute('aria-label',audio.on?'关闭环境声':'开启环境声');
};
function soundUpdate(){
  if(!audio?.on)return;
  const {ctx,volume,filter,pan,gain,motor}=audio,f=abs(speed)/settings[mode].max;
  const engine=mode==='car'||mode==='plane';
  gain.gain.setTargetAtTime(engine?.062+f*.15:0,ctx.currentTime,.12);
  motor.playbackRate.setTargetAtTime((mode==='car'?.55:.87)+1.24*f,ctx.currentTime,.16);
  filter.frequency.setTargetAtTime(310+f*656,ctx.currentTime,.12);
  pan.pan.setTargetAtTime(clamp(.5*steer+.4*sin(orbit),-1,1),ctx.currentTime,.12);
  volume.gain.setTargetAtTime(.032+f*.173+.008*sin(t*4),ctx.currentTime,.12);
}
document.addEventListener('visibilitychange',()=>{
  if(audio?.on){if(document.hidden)audio.ctx.suspend();else audio.ctx.resume();}
});
function loop(ms){
  const dt=min(.066,max(0,(ms-lastTime)*.001));lastTime=ms;
  if(!document.hidden&&!explorer.open&&!guide.open){
    t+=dt;step(dt);renderer.render(scene,camera);
  }
  requestAnimationFrame(loop);
}
arrive(cities[0]);
requestAnimationFrame(loop);
