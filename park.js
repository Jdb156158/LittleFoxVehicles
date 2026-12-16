// Waterfront walkers and pigeons share one instanced mesh of coloured facets.
function makePark(group,city){
  const parts=new THREE.Group(),b=batch(parts);
  let count=0;
  function oval(x,y,z,w,h,d,c,tilt=0){
    b.add('ball',x,y,z,w,h,d,c,0,0,tilt);
    return count++;
  }
  const ink=0x34232b,cream=0xffedcd,shoes=0x58352d;
  function walker(rabbit,fur,coat,scarf){
    const start=count;
    oval(0,.017,0,.48,.015,.36,0x726d70);
    oval(0,.53,0,.324,.368,.258,coat);
    oval(0,.793,0,.336,.122,.279,scarf);
    oval(.18,.68,-.185,.085,.154,.072,scarf,-.27);
    oval(0,.56,.213,.219,.191,.114,shoes);
    oval(0,.61,.252,.216,.12,.099,0xeb9e4c);
    oval(0,.559,.339,.041,.043,.019,0xffcf62);
    oval(0,1.102,0,.472,.399,.387,fur);
    for(const s of [-1,1]){
      if(rabbit){
        oval(s*.198,1.518,0,.134,.331,.103,fur,-s*.24);
        oval(s*.201,1.526,-.074,.074,.242,.051,0xffaa9a,-s*.24);
      }else{
        oval(s*.317,1.36,0,.166,.169,.123,fur);
        oval(s*.317,1.366,-.071,.102,.104,.063,0xf6a277);
      }
      oval(s*.167,1.111,-.325,.045,.064,.042,ink);
      oval(s*.254,1.038,-.279,.069,.042,.038,0xff9c83);
    }
    oval(0,1.004,-.325,.172,.13,.101,cream);
    oval(0,1.047,-.412,.058,.046,.047,rabbit?0xe36272:ink);
    const limbs=count;
    for(const s of [-1,1]){
      oval(s*.293,.522,-.008,.108,.191,.137,fur,s*.164);
      oval(s*.128,.257,0,.117,.176,.131,fur);
      oval(s*.139,.145,-.021,.127,.161,.156,shoes);
    }
    return {start,end:count,limbs};
  }
  const friends=[
    walker(false,0xc56f35,0x148c98,0xffcb3d),
    walker(true,0xfff8eb,0xff675a,0xffd14d),
    walker(false,0xe99744,0x4872cc,0xf35a46),
    walker(true,0xe2e5ec,0xfdb239,0x16b79c)
  ];
  const pigeon={start:count};
  oval(0,.017,0,.229,.014,.301,0x797375);
  oval(0,.192,.194,.112,.058,.222,0x434965);
  oval(0,.215,0,.17,.167,.236,0x9daec4);
  for(const s of [-1,1]){
    oval(s*.128,.236,.043,.081,.105,.217,0x58627a);
    oval(s*.066,.042,-.03,.04,.042,.088,0xeb8836);
  }
  pigeon.neck=count;
  oval(0,.336,-.129,.119,.145,.123,0x258995);
  oval(0,.462,-.167,.135,.129,.126,0x4e5c76);
  oval(0,.444,-.292,.047,.041,.108,0xffad41);
  for(const s of [-1,1])oval(s*.101,.473,-.212,.026,.031,.029,ink);
  pigeon.end=count;
  b.finish();

  const src=parts.children[0],actors=[];
  const rand=randomSeq(591+city.id.charCodeAt(0));
  for(const side of [-1,1]){
    // Benches, trees and lights stand 4, 9 and 13 metres from the rail. The road starts at 15.
    for(let i=0;i<176;i++){
      const d=i%2?1:-1,shape=friends[floor(rand()*friends.length)];
      actors.push({shape,side,d,z:i*24+rand()*15,x:d>0?11.3:6.63,size:.83+rand()*.22,phase:rand()*PI*2});
    }
    for(let z=-1872;z<=1872;z+=96){
      for(let i=0;i<3;i++){
        actors.push({shape:pigeon,side,d:0,z:z+5+i*.78,x:12.86+rand()*1.12,size:.85+rand()*.34,phase:rand()*PI*2});
      }
    }
  }
  const capacity=actors.reduce((n,a)=>n+a.shape.end-a.shape.start,0);
  const mesh=new THREE.InstancedMesh(src.geometry,src.material,capacity);
  mesh.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(capacity*3),3);
  mesh.frustumCulled=false;
  mesh.receiveShadow=true;
  mesh.count=0;
  group.add(mesh);
  const pose=new THREE.Object3D(),mat=new THREE.Matrix4();
  for(const attr of [mesh.instanceMatrix,mesh.instanceColor])attr.setUsage(THREE.DynamicDrawUsage);
  return (t,eye)=>{
    let index=0;
    for(const a of actors){
      const {shape,side,d,phase}=a;
      const z=d?((a.z+1.44*t)%4224-2112)*d:a.z;
      if(eye&&(eye.y>250||abs(eye.z-z)>250))continue;
      const x=river(city,z)+side*(city.width+a.x+.155*sin(phase+t*.77));
      if(eye&&(x-eye.x)**2+(z-eye.z)**2+eye.y**2>62500)continue;
      const beat=t*8+phase,stride=sin(beat),step=cos(beat);
      const hop=d?.04*abs(stride):.19*max(0,sin(beat)-.46);
      const peck=d?0:max(0,sin(phase+t*3.14))**5;
      pose.position.set(x,0,z);
      pose.rotation.y=d?(d>0?PI:0)-roadYaw(city,z):phase+.36*sin(phase+t);
      pose.scale.setScalar(a.size);
      pose.updateMatrix();
      mesh.instanceColor.array.set(src.instanceColor.array.subarray(shape.start*3,shape.end*3),index*3);
      for(let j=shape.start;j<shape.end;j++){
        src.getMatrixAt(j,mat);
        const e=mat.elements;
        if(j>shape.start)e[13]+=hop;
        if(shape===pigeon){
          if(j>=shape.neck){e[13]-=.228*peck;e[14]-=.121*peck;}
        }else if(j>=shape.limbs){
          const part=(j-shape.limbs)%3,sign=j-shape.limbs<3?1:-1;
          e[14]+=sign*stride*(part?.095*part:-.12);
          e[13]+=(.145*max(0,-sign*step)-hop)*part*.5;
        }
        mesh.setMatrixAt(index++,mat.premultiply(pose.matrix));
      }
    }
    mesh.count=index;
    for(const attr of [mesh.instanceMatrix,mesh.instanceColor]){
      attr.clearUpdateRanges();
      if(index){attr.addUpdateRange(0,index*attr.itemSize);attr.needsUpdate=true;}
    }
  };
}
