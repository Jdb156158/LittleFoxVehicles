function buildWorld(city) {
  const group=new THREE.Group(),night={value:0},rand=randomSeq(city.id.charCodeAt(0)*435+city.id.charCodeAt(1));
  const pick=a=>a[floor(rand()*a.length)];
  const b=batch(group,night),{box,dome,pillar,cone,glow,add,link}=b;
  const is=id=>city.id===id, towers=[],blocks=[],map=[],parks=[];
  const glass=[0x6998b5,0x92b3c8,0x5189ab,0xa1bbcf,0x6699ad,0xb9becd,0x678498];
  const masonry=is('pa')?[0xeee1cf,0xffedcd,0xd3bdab,0xf1d3bb]:is('lo')?[0xc58868,0x8e6358,0xc69984,0xedcfb6]:
    is('ny')?[0xad8473,0xa69fa2,0x726769,0x9c7268,0xdeb498]:is('dx')?[0xf7d3a4,0xfff2c7,0xd9bda2]:
    [0xf1e9da,0xcfd5d6,0xe9c5a7,0xd8b09d,0xf9dabb,0xb3bfcc];
  const leaf=is('ty')?[0xf7acbc,0xf48398,0xffb9c0,0x599657]:is('pa')?[0xe9a741,0xdb753e,0x859b42,0xf3854b]:
    [0x61a351,0x509949,0x347b53,0x80b850,0x80ad43,0x478b64];
  const water=(x,z)=>abs(x-river(city,z))-city.width;
  const V=(x,y,z)=>new THREE.Vector3(x,y,z);
  function tree(x,z,s=1){
    const h=s*(4+rand()*2.8),color=pick(leaf);
    box(x,h*.44,z,.39*s,h*.9,.38*s,0x855240);
    if(is('dx')){
      for(let i=0;i<5;i++){
        const q=i*1.257;
        add('ball',x+1.6*cos(q),h-.3,z-1.6*sin(q),2.45,.52,.84,color,0,q,0);
      }
    }else{
      dome(x,h,z,2.65*s,h*.53,2.55*s,color);
      if(rand()>.56)dome(x+s,h*1.27,z-.6,1.76*s,2*s,1.82*s,pick(leaf));
    }
  }
  function lamp(x,z){
    box(x,3.2,z,.16,6.4,.16,0x3d4754);box(x,6.45,z,.48,.14,.48,0x30384a);
    glow(x,6.9,z,.59,.8,.59,0xffe4a0);
    cone(x,7.45,z,.64,.38,0x354256,4);
  }
  banks(group,city,night);
  const reserved = city.sites.map(([name,key,x,z,h])=>{
    const bridge=['golden','harbour'].includes(key);
    const r=({empire:68,pearl:55,twist:76,bottle:54,burj:95,opera:105,sail:87,liberty:52,ben:20,eye:75,coit:26,eiffel:72})[key]||45;
    const obj=makeLandmark(key);
    obj.position.set(x,0,z);
    group.add(obj);towers.push(obj);
    if(!bridge){
      if(water(x,z)<0){
        pillar(x,-2.24,z,r+15,4.65,0xccb894);
        pillar(x,-.02,z,r+10,.3,0x93b665);
        for(let i=0;i<20;i++)tree(x+cos(i*.314)*r,z+sin(i*.314)*r,.94);
      }else{
        const pad=min(r+9,water(x,z)-37);
        if(pad>12){
          pillar(x,.05,z,pad,.12,0xdacfb9);
          for(let i=0;i<14;i++)tree(x+cos(i*.449)*pad,z+sin(i*.449)*pad,1.16);
        }
      }
      blocks.push([x,z,water(x,z)<0?r*.85:max(7,min(r*.86,water(x,z)-35)),key==='eye'?21:r*.78,h]);
    }else blocks.push([x,z,310,14,40]);
    return key==='frame'?[x,z+30,100,109]:[x,z,bridge?304:r,bridge?30:r];
  });
  const occupied=(x,z,w,d)=>reserved.some(([a,c,s,t])=>abs(x-a)<w+s&&abs(z-c)<d+t);
  // Distant city blocks and the river-side streets share the same grid as the minimap.
  const base={sh:78,ny:112,sf:38,dx:95,pa:19,ty:55,lo:34,sy:51}[city.id];
  for(let i=-31;i<31;i++)for(let j=-31;j<31;j++){
    const cx=(i+.5)*STEP,cz=(j+.5)*STEP,r=hypot(cx,cz);
    if(r>3740||water(cx,cz)<-51)continue;
    const side=Math.sign(cx-river(city,cz)),core=side===1||is('ty')||is('pa')||is('lo');
    const park=rand()<(is('pa')?.14:.075)||is('ny')&&i===6&&j<0&&j>-7;
    if(park&&r<2300)parks.push([cx,cz]);
    const distant=r>2100;
    const size=distant?1:2;
    const tall=core&&cx<1040&&abs(cz)<1000&&r>250;
    const scale=(.33+.67*Math.exp(-r/1560))*(core?1:.52);
    for(let k=0;k<size;k++)for(let l=0;l<size;l++){
      const x=cx+(k-(size-1)/2)*42,z=cz+(l-(size-1)/2)*42;
      const w=(distant?61:28)+rand()*10,d=(distant?62:27)+rand()*11;
      if(water(x,z)<36+w*.55+d*.18||occupied(x,z,w/2,d/2))continue;
      if(park&&!distant){
        for(let m=0;m<5;m++)tree(x+rand()*29-14,z+rand()*31-15,1+rand()*.65);
        continue;
      }
      const high=tall&&rand()<.17;
      let h=9+base*scale*(.28+rand()*.95+(high?rand()*2.2:0));
      if(is('pa'))h=13+rand()*16;
      if(is('ny')&&cx>340&&cx<910&&abs(cz)<730)h*=1.27;
      if(water(x,z)<100&&z>0)h=min(h,46);
      if(is('dx')&&z>350&&z<750&&x>180&&x<460)h=min(h,36);
      if(is('lo')&&x>114&&x<280&&z<400)h=min(h,44);
      const c=pick(h>62?glass:masonry);
      add('facade',x,h*.5,z,w,h,d,c);
      if(distant)continue;
      blocks.push([x,z,w/2,d/2,h+5]);map.push([x,z,w,d]);
      const roof=pick([0x737a8d,0xa75644,0x5d7178,0x727781,0xbf7753]);
      if(is('pa')||is('sf')&&h<42||is('lo')&&h<26){
        box(x,h+.48,z,w+.4,1,d+.4,0xf2e8d4);box(x,h+2.6,z,w-1,3.1,d-1,roof);
        box(x,h+4.9,z,w-5,2.1,d-6,roof);
        box(x+w*.29,h+5,z+4,1.65,6,1.7,0xcb8668);
      }else if(rand()<.78){
        box(x,h+.38,z,w+.55,.78,d+.55,0xbbc5c8);
        box(x+1,h+2.4,z-1,w*.45,4.5,d*.42,0x9cabb2);
        if(h>94){
          box(x,h+5.2,z,w*.3,3.2,d*.23,0x698292);
          if(rand()>.44){
            pillar(x,h+13,z,.48,22,0xb8c2ca);
            glow(x,h+24,z,1.22,1.8,1.22,0xff5555);
          }
        }
      }
      if(r<1450&&rand()<.79)tree(x,z+(l?.5:-.5)*40.7,.86+rand()*.65);
      if(r<1100&&rand()<.64){
        const sign=pick([0xf68556,0xf2c164,0xd94c55,0x31b3ae,0x548bd0]);
        box(x,3.5,z,w+2,.58,d+2,sign);
        if(water(x,z)<183){
          const front=x-side*(w/2+.18);
          box(front,1.6,z,.32,3.1,d*.91,0x295574);
          box(front-side*.72,3.3,z,.8,.75,d*.64,sign);
          for(let m=-3;m<=3;m++){
            box(front-side*.21,1.6,z+m*d*.125,.22,3.1,.22,0xefe3c8);
            glow(front-side*.3,2.86,z+m*d*.125,.24,.17,d*.114,0xffdfac);
          }
        }
        for(const q of [-1,1])box(x,1.68,z+q*d*.5,w*.81,2.8,.25,0x345566);
      }
    }
  }
  for(const side of [-1,1]){
    for(let z=-2232;z<2232;z+=12){
      const edge=river(city,z)+side*city.width;
      if(abs(z)%36===0)lamp(edge+side*13,z);
      else if(!occupied(edge+side*9,z,3,3))tree(edge+side*9,z,1.06);
      if(abs(z)%48===0){
        for(let i=0;i<3;i++)box(edge+side*4,.53+.12*i,z,.87,.12,2.45,0xb9673a);
        box(edge+side*4.4,1,z,.09,.65,2.46,0xc27045);
        for(const dx of [-1,1])box(edge+side*4,.22,z+dx*.92,.51,.43,.21,0x43545d);
      }
      const x=edge+side*1.2;
      box(x,.69,z,.25,1.38,.25,0x5e666a);
      for(const y of [.58,1.25])link(V(x,y,z),V(river(city,z+12)+side*(city.width+1.2),y,z+12),.13,0x737377);
    }
  }
  // Low bridges clear passing boats. Stay clear of the feature bridges.
  for(const z of [-1460,-790,1280,1770]){
    const center=river(city,z),w=city.width;
    box(center,14,z,2*w+18,2,22,0x7e8895);
    for(const side of [-1,1]){
      const x=center+side*w*.62;
      box(x,14,z,6,36,16,0xc8c3bd);
      box(center+side*(w+3),6,z,9,15,23,0x978e8a);
      box(center+side*(w+8),7,z,9,2,31,0x949da3,side*.49);
      for(const direction of [-1,1]){
        box(x,35,z+direction*9,3.2,46,3.2,0xced2d7);
        for(let i=-4;i<=4;i++){
          const dx=i*w*.084;
          link(V(x,55,z+direction*9),V(x+dx,15,z+direction*9),.52,0xd2d3d6);
        }
      }
      glow(center,15.7,z+side*10,w*2,.46,.55,0xffc35a);
    }
  }
  if(is('sf')||is('ty')||is('sy')||is('dx')){
    for(let i=0;i<34;i++){
      const a=i*.185,r=3330+rand()*485;
      cone(r*cos(a),-16,r*sin(a),990+rand()*850,180+rand()*(is('dx')?203:531),is('dx')?0xb98567:0x638679);
    }
    if(is('ty')){
      cone(-1770,0,-3080,1250,1960,0x768cbc);
      cone(-1770,797,-3080,271,435,0xfffaf7);
    }
  }
  b.finish();

  // Boats, moving traffic and gulls are updated in a few shared instance buffers.
  const park=makePark(group,city),moves=[];
  function mobile(n,build,update){
    const template=new THREE.Group(),parts=batch(template,night);
    build(parts);parts.finish();
    const meshes=template.children.map(src=>{
      const m=new THREE.InstancedMesh(src.geometry,src.material,n*src.count);
      for(let i=0;i<m.count;i++)m.setColorAt(i,new THREE.Color().fromBufferAttribute(src.instanceColor,i%src.count));
      m.frustumCulled=false;
      group.add(m);return m;
    });
    const obj=new THREE.Object3D(),mt=new THREE.Matrix4();
    moves.push(t=>{
      for(let i=0;i<n;i++){
        update(obj,i,t);
        obj.updateMatrix();
        template.children.forEach((src,j)=>{
          for(let k=0;k<src.count;k++){
            src.getMatrixAt(k,mt);
            meshes[j].setMatrixAt(i*src.count+k,mt.premultiply(obj.matrix));
          }
        });
      }
      meshes.forEach(m=>m.instanceMatrix.needsUpdate=true);
    });
    template.children.forEach(mesh=>mesh.dispose());
  }
  mobile(22,p=>{
    p.box(0,1,0,6,2.8,19,0x213e61);p.box(0,2.7,0,5.8,1.4,17,0xf6f4de);
    p.box(0,4,2,4.6,1.7,7,0x4285a7);p.box(0,5,2,5,.62,7.6,0xf0f5f6);
    p.box(0,6.2,3,1.5,2.1,1.56,0xe85f44);
    for(const side of [-1,1])p.box(side*4.2,.22,16,1.04,.26,23,0xabdbda,0,side*.19);
  },(o,i,t)=>{
    const d=i%2===0?1:-1,z=((i*179+t*(5+i%4))%3800-1900)*d;
    const x=river(city,z)+d*city.width*(.09+(i%3)*.09)+(is('ny')||is('dx')?39:is('sy')?-34:0);
    o.position.set(x,-3.64+sin(t+i)*.15,z);o.rotation.y=(d===1?PI:0)-roadYaw(city,z);
  });
  for(let lane=0;lane<2;lane++)mobile(49,p=>{
    const c=lane?0xf39926:0xf0eddc;
    p.box(0,.67,0,1.99,.85,4.4,c);p.box(0,1.31,.15,1.7,.6,2.6,0x334560);
    p.box(0,1.66,.15,1.72,.13,2.46,c);
    for(const s of [-1,1]){
      p.glow(s*.67,.78,-2.22,.42,.23,.11,0xfff6bf);p.glow(s*.67,.78,2.22,.42,.27,.1,0xff5346);
      for(const z of [-1.3,1.3])p.box(s*.87,.34,z,.35,.68,.76,0x252837);
    }
  },(o,i,t)=>{
    const d=i%2===0?1:-1,z=((i*343+lane*190+t*(10+i%6))%3800-1900)*d;
    let x=(i%14-7+lane*6)*STEP-d*2.2;
    if(i%4===0||water(x,z)<45||occupied(x,z,2,4))x=bank(city,z,i%3===0?-1:1)-d*6.4;
    o.position.set(x,0,z);o.rotation.y=(d===1?PI:0)+(water(x,z)<36?-roadYaw(city,z):0);
  });
  for(const side of [-1,1]) mobile(20,p=>{
    p.box(side*.58,0,0,1.36,.11,.37,0xfffdf0);
    p.box(side*1.21,0,.078,.42,.1,.3,0x444857);
    if(side===1)p.box(0,0,0,.29,.26,.82,0xfaf8e9);
  },(o,i,t)=>{
    const q=t*.095+i*.08;
    o.position.set(sin(q)*120+river(city,250)+i%4*7,28+(i%4)*2+floor(i/10)*224+4*sin(q),cos(q)*149+351+floor(i/10)*94);
    o.rotation.set(0,q-PI*.5,side*.45*sin(5*t+i));
    o.scale.setScalar(1.85);
  });
  return {group,map,parks,blocks,
    update(t,eye){park(t,eye);for(const move of moves)move(t);},
    setNight(n){night.value=n;for(const obj of towers)obj.userData.setNight(n);},
    dispose(){
      const resources=new Set();
      group.traverse(m=>{if(m.isInstancedMesh)m.dispose();if(m.geometry)resources.add(m.geometry);if(m.material)resources.add(m.material);});
      for(const r of resources)r.dispose();
    }
  };
}
