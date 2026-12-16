(() => {
  const {PI,sin,cos,abs,max,min} = Math, rad = PI/180;
  const {Vector3,Color,BufferGeometry,Float32BufferAttribute,MathUtils} = THREE;
  function point(lon,lat,r=1) {
    return new Vector3(sin(lon*rad)*cos(lat*rad),sin(lat*rad),cos(lon*rad)*cos(lat*rad)).multiplyScalar(r);
  }

  // Lift the triangles above the sea, then connect their unshared edges to form the cliffs.
  function terrain({points,faces}) {
    const verts=[], pos=[], colors=[], edges=new Set();
    const green=new Color(0x40ce91), ice=new Color(0xe5fbff), sand=new Color(0xffdb86);
    const regions=[
      [15,24,38,12],[49,23,12,9],[99,41,23,10],[134,-24,17,11],[-111,30,11,12],[21,-22,10,8]
    ];
    for(let i=0;i<points.length;i+=2) {
      const lon=points[i]/10, lat=points[i+1]/10;
      const relief = sin(lon*.27+lat*.2)*cos(lat*.29)+.5*sin(lon*.13-lat*.4);
      const region=(x,y,rx,ry)=>max(0,1-((lon-x)/rx)**2-((lat-y)/ry)**2);
      const dry=max(...regions.map(([x,y,rx,ry])=>region(x,y,rx,ry)));
      const mountain=max(region(84,31,18,5),region(-113,44,6,20),region(-70,-16,5,28));
      const snow=max(MathUtils.smoothstep(abs(lat)+relief*4,60,75),mountain*mountain);
      const c = green.clone().lerp(sand,dry).lerp(ice,snow);
      const height=1.022+.007*relief+.003*sin(i*157)+.04*mountain;
      verts.push({p:point(lon,lat,height), c});
    }
    function vertex(p,c) { pos.push(p.x,p.y,p.z); colors.push(c.r,c.g,c.b); }
    const count=verts.length;
    for(let i=0;i<faces.length;i++) {
      const a=faces[i], b=faces[i+(i%3===2?-2:1)];
      if(!edges.delete(b*count+a)) edges.add(a*count+b);
      vertex(verts[a].p,verts[a].c.clone().multiplyScalar(1+.125*sin(37*Math.floor(i/3))));
    }
    const top=new Color(0x97f1b3), bottom=new Color(0x32e0d9);
    for(const edge of edges) {
      const a=verts[Math.floor(edge/count)].p,b=verts[edge%count].p;
      const x=a.clone().setLength(.994),y=b.clone().setLength(.994);
      vertex(b,top); vertex(a,top); vertex(x,bottom);
      vertex(b,top); vertex(x,bottom); vertex(y,bottom);
    }
    const geom=new BufferGeometry();
    geom.setAttribute('position',new Float32BufferAttribute(pos,3));
    geom.setAttribute('color',new Float32BufferAttribute(colors,3));
    return geom;
  }

  function makeEarth() {
    const globe=new THREE.Group();
    const material=new THREE.ShaderMaterial({
      vertexColors:true,
      vertexShader:`
        varying vec3 p, tint;
        void main(){
          tint=color;
          p=mat3(modelViewMatrix)*position;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        varying vec3 p, tint;
        void main(){
          vec3 n=normalize(cross(dFdx(p),dFdy(p)));
          float light=max(0.,dot(n,normalize(vec3(-.53,.82,.42))));
          float edge=pow(1.-max(0.,normalize(p).z),2.);
          vec3 col=tint*(.58+.64*light);
          col=mix(col,vec3(.04,.53,1.),.5*edge);
          col+=vec3(.19,.52,.55)*edge*edge;
          gl_FragColor=vec4(col,1.);
          #include <colorspace_fragment>
        }`
    });
    const ocean=new THREE.IcosahedronGeometry(1,20);
    const oceanColors=[], c=new Color();
    for(let i=0;i<ocean.attributes.position.count;i+=3) {
      c.set(0x146dbe).multiplyScalar(1+.115*sin(i*13));
      for(let j=0;j<3;j++) oceanColors.push(c.r,c.g,c.b);
    }
    ocean.setAttribute('color',new Float32BufferAttribute(oceanColors,3));
    globe.add(new THREE.Mesh(ocean,material),new THREE.Mesh(terrain(window.earthLand),material));
    const grid=[];
    for(let lon=-180;lon<180;lon+=20)
      for(let lat=-90;lat<90;lat+=2) grid.push(point(lon,lat,1.001),point(lon,lat+2,1.001));
    for(let lat=-80;lat<=80;lat+=20)
      for(let lon=-180;lon<180;lon+=2) grid.push(point(lon,lat,1.001),point(lon+2,lat,1.001));
    globe.add(new THREE.LineSegments(new BufferGeometry().setFromPoints(grid),
      new THREE.LineBasicMaterial({color:0x97f8ff,transparent:true,opacity:.16})));
    return globe;
  }

  const style = `
    .fox-atlas{position:absolute;inset:0;overflow:hidden;user-select:none;-webkit-user-select:none;touch-action:none}
    .fox-atlas canvas{position:absolute;inset:0;display:block;cursor:grab;outline:none}
    .fox-atlas canvas:active{cursor:grabbing}
    .fox-atlas .air{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);border-radius:50%;
      background:radial-gradient(closest-side,#36c0ff00 60%,#36c0ffa6 71%,#1c91ed49 77%,#027ed900 100%)}
    .fox-atlas .marker{all:unset;position:absolute;top:0;left:0;width:20px;height:20px;cursor:pointer;
      text-align:center;color:#fff;z-index:1;-webkit-tap-highlight-color:transparent}
    .fox-atlas .marker[hidden]{display:none}
    .fox-atlas .marker::before{content:"";position:absolute;inset:5px;border-radius:50%;background:currentColor;
      box-shadow:0 0 0 3px #12305dc9,0 1px 8px #002953}
    .fox-atlas .marker[aria-pressed=true]{color:#ffdf53;z-index:2}
    .fox-atlas .marker[aria-pressed=true]::before{inset:3px}
    .fox-atlas .marker[aria-pressed=true]::after{content:"";position:absolute;inset:0;border-radius:50%;
      box-shadow:0 0 0 2px #ffdf53;animation:fox-beacon 2s ease-out infinite;pointer-events:none}
    @keyframes fox-beacon{from{opacity:1;transform:scale(.9)}to{opacity:0;transform:scale(2.1)}}
    .fox-atlas .marker b{position:absolute;box-sizing:border-box;white-space:nowrap;top:10px;left:10px;
      font:700 13px/26px system-ui,sans-serif;border:1px solid #b5e7ff73;
      border-radius:16px;background:#071d3cdc;box-shadow:0 2px 9px #062e5059}
    .fox-atlas .marker:hover b,.fox-atlas .marker:focus-visible b{
      background:#e0f8ff;color:#172646;border-color:#fff}
    .fox-atlas .marker[aria-pressed=true] b{
      background:#ffdf53;color:#172646;border-color:#fff3b8}
    @media(prefers-reduced-motion:reduce){.fox-atlas .marker[aria-pressed=true]::after{animation:none}}
  `;

  window.createGlobe=function(container,cities,onPick) {
    const root=document.createElement('div');
    root.className='fox-atlas';
    root.innerHTML='<style>'+style+'</style><div class="air"></div>';
    container.appendChild(root);
    const air=root.lastChild;
    const scene=new THREE.Scene(), globe=makeEarth();
    scene.add(globe);
    const camera=new THREE.OrthographicCamera(-1,1,1,-1,.1,10);
    camera.position.z=4;
    const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true});
    renderer.setPixelRatio(min(devicePixelRatio,2));
    const canvas=renderer.domElement;
    root.appendChild(canvas);
    canvas.tabIndex=0;
    canvas.setAttribute('aria-label','旋转地球仪，方向键移动，加减键缩放');
    const pins=cities.map(({name,id,lon,lat})=>{
      const el=document.createElement('button'), label=document.createElement('b');
      el.type='button';
      el.className='marker';
      el.ariaLabel=name;
      label.textContent=name;
      const width=name.length*14+22;
      label.style.width=width+'px';
      el.appendChild(label);
      root.appendChild(el);
      el.onclick=e=>{
        if(e.detail && dragged) return;
        focus(id);
        onPick(id);
      };
      return {id,lon,lat,el,label,width,v:point(lon,lat,1.028),p:new Vector3()};
    });

    let w,h,r,selected,zoom=1,goalZoom=1,yaw=0,pitch=0,goalYaw=0,goalPitch=0;
    let frame=0,previous=0,dragged=false,startX,startY;
    function focus(id) {
      const pin=pins.find(p=>p.id===id);
      if(!pin) return;
      const delta=-pin.lon*rad-yaw;
      goalYaw=yaw+Math.atan2(sin(delta),cos(delta));
      goalPitch=pin.lat*rad;
      if(selected===undefined) { yaw=goalYaw; pitch=goalPitch; }
      selected=id;
      for(const p of pins) p.el.setAttribute('aria-pressed',String(p.id===id));
      requestDraw();
    }

    let overlays=[];
    function placePins() {
      const occupied=[...overlays], front=[];
      for(const pin of pins) {
        const p=pin.p.copy(pin.v).applyQuaternion(globe.quaternion);
        pin.x=Math.round(w/2+p.x*r);
        pin.y=Math.round(h/2-p.y*r);
        pin.el.hidden=p.z<.08||pin.x<8||pin.x>w-8||pin.y<8||pin.y>h-8;
        if(overlays.some(([l,t,r,b])=>pin.x>=l&&pin.x<=r&&pin.y>=t&&pin.y<=b)) pin.el.hidden=true;
        if(!pin.el.hidden) {
          front.push(pin);
          occupied.push([pin.x-9,pin.y-9,pin.x+9,pin.y+9]);
        }
      }
      front.sort((a,b)=>(b.id===selected)-(a.id===selected)||b.p.z-a.p.z);
      for(const {x,y,width,el,label} of front) {
        el.style.transform='translate('+(x-10)+'px,'+(y-10)+'px)';
        label.hidden=true;
        for(const [dx,dy] of [[-width/2,-43],[-width/2,15],[15,-14],[-width-15,-14]]) {
          const l=x+dx,t=y+dy;
          if(l<3||t<3||l+width>w-3||t+28>h-3) continue;
          if(occupied.some(([x1,y1,x2,y2])=>l<x2&&l+width>x1&&t<y2&&t+28>y1)) continue;
          occupied.push([l-3,t-3,l+width+3,t+31]);
          label.style.transform='translate('+dx+'px,'+dy+'px)';
          label.hidden=false;
          break;
        }
      }
    }

    // Render only on interaction and while settling onto the selected city.
    function requestDraw() { if(!frame) frame=requestAnimationFrame(draw); }
    function draw(now) {
      frame=0;
      if(!w||!h) return;
      const k=pointers.size?1:1-Math.exp(-.014*min(70,now-previous));
      previous=now;
      yaw+=(goalYaw-yaw)*k;
      pitch+=(goalPitch-pitch)*k;
      zoom+=(goalZoom-zoom)*k;
      r=min(w,h)*.391*zoom;
      air.style.width=air.style.height=(r*2.84)+'px';
      Object.assign(camera,{left:-w/(2*r),right:w/(2*r),top:h/(2*r),bottom:-h/(2*r)});
      camera.updateProjectionMatrix();
      globe.rotation.set(pitch,yaw,0);
      renderer.render(scene,camera);
      placePins();
      if(abs(goalYaw-yaw)+abs(goalPitch-pitch)+abs(goalZoom-zoom)>.0001) requestDraw();
    }
    function resize() {
      w=root.clientWidth; h=root.clientHeight;
      const rect=root.getBoundingClientRect();
      const ui=root.closest('dialog')?.querySelectorAll('.atlasTitle,.close,.orbitTip')||[];
      overlays=Array.from(ui,el=>el.getBoundingClientRect()).filter(b=>b.width).map(b=>[
        b.left-rect.left-7,b.top-rect.top-7,b.right-rect.left+7,b.bottom-rect.top+7
      ]);
      renderer.setSize(w,h);
      requestDraw();
    }
    function move(dx,dy,scale=1) {
      goalYaw+=dx;
      goalPitch=MathUtils.clamp(goalPitch+dy,-PI/2,PI/2);
      goalZoom=MathUtils.clamp(goalZoom*scale,.72,2.4);
      requestDraw();
    }
    const pointers=new Map();
    function span() {
      const [a,b]=pointers.values();
      return max(4,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY));
    }
    root.onpointerdown=e=>{
      e.target.setPointerCapture(e.pointerId);
      dragged=pointers.size>0;
      startX=e.clientX;
      startY=e.clientY;
      pointers.set(e.pointerId,e);
      goalYaw=yaw; goalPitch=pitch; goalZoom=zoom;
    };
    root.onpointermove=e=>{
      const last=pointers.get(e.pointerId);
      if(!last) return;
      if(!dragged&&Math.hypot(e.clientX-startX,e.clientY-startY)<5) return;
      dragged=true;
      const prev=pointers.size===2?span():0;
      pointers.set(e.pointerId,e);
      if(prev) move(0,0,span()/prev);
      else move((e.clientX-last.clientX)/r,(e.clientY-last.clientY)/r);
    };
    root.onpointerup=root.onpointercancel=root.onlostpointercapture=e=>pointers.delete(e.pointerId);
    root.onwheel=e=>{e.preventDefault();move(0,0,Math.exp(-e.deltaY*.0016))};
    canvas.onkeydown=e=>{
      const direction={ArrowLeft:[.22,0],ArrowRight:[-.22,0],ArrowUp:[0,.22],ArrowDown:[0,-.22],
        '+':[0,0,1.2],'=':[0,0,1.2],'-':[0,0,1/1.2]}[e.key];
      if(direction) { e.preventDefault(); e.stopPropagation(); move(...direction); }
    };
    const observer=new ResizeObserver(resize);
    observer.observe(root);
    resize();
    function destroy() {
      observer.disconnect();
      cancelAnimationFrame(frame);
      const materials=new Set();
      globe.children.forEach(m=>{m.geometry.dispose();materials.add(m.material)});
      materials.forEach(m=>m.dispose());
      renderer.dispose();
      renderer.forceContextLoss();
      root.remove();
    }
    return {focus,resize,destroy};
  };
})();
