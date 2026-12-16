// Batch repeated scenery into one draw call per geometry and material.
function batch(group, night) {
  const pools={}, dummy=new THREE.Object3D(), color=new THREE.Color();
  function add(kind,x,y,z,w,h,d,c,rx=0,ry=0,rz=0){
    dummy.position.set(x,y,z);
    dummy.rotation.set(rx,ry,rz);
    dummy.scale.set(w,h,d);
    dummy.updateMatrix();
    (pools[kind] ||= []).push([dummy.matrix.clone(),c]);
  }
  function box(...args){add('box',...args);}
  function glow(...args){add('light',...args);}
  function dome(x,y,z,w,h,d,c){add('ball',x,y,z,w,h,d,c);}
  function pillar(x,y,z,r,h,c){add('pillar',x,y,z,r,h,r,c);}
  function cone(x,y,z,r,h,c,sides=8){add(sides===4?'spire':'cone',x,y,z,r,h,r,c,0,sides===4?PI/4:0);}
  function link(a,b,r,c,lit=false){
    const v=new THREE.Vector3().subVectors(b,a);
    dummy.position.lerpVectors(a,b,.5);
    dummy.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v.clone().normalize());
    dummy.scale.set(r,v.length(),r);
    dummy.updateMatrix();
    (pools[lit?'light':'box'] ||= []).push([dummy.matrix.clone(),c]);
  }
  function finish(){
    const geo={
      box:()=>new THREE.BoxGeometry(), facade:()=>new THREE.BoxGeometry(), light:()=>new THREE.BoxGeometry(),
      ball:()=>new THREE.IcosahedronGeometry(1,0),pillar:()=>new THREE.CylinderGeometry(1,1,1,12),
      spire:()=>new THREE.ConeGeometry(1,1,4),cone:()=>new THREE.ConeGeometry(1,1,8)
    };
    for (const [type,list] of Object.entries(pools)){
      const mat=type==='light'?new THREE.MeshBasicMaterial():new THREE.MeshLambertMaterial({flatShading:true});
      if(type==='facade') facadeShader(mat,night);
      const mesh=new THREE.InstancedMesh(geo[type](),mat,list.length);
      list.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,color.set(c));});
      mesh.receiveShadow=mesh.castShadow=type!=='light';
      group.add(mesh);
      delete pools[type];
    }
  }
  return {box,glow,dome,pillar,cone,link,finish,add};
}

function facadeShader(mat,night){
  mat.onBeforeCompile=s=>{
    s.uniforms.dark=night;
    s.vertexShader='varying vec4 walls; varying vec3 site;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec3 size=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
      walls=vec4((position.x*size.x+position.z*size.z), (position.y+.5)*size.y, abs(normal.y), position.y+.5);
      site=instanceMatrix[3].xyz;
    `);
    s.fragmentShader='varying vec4 walls; varying vec3 site; uniform float dark;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float block=fract(site.x*.328+site.z*.07);
      vec2 cells=walls.xy/vec2(mix(2.25,4.22,block),3.85);
      vec2 aa=min(vec2(.5),.5*fwidth(cells));
      vec2 f=abs(fract(cells)-.5);
      vec2 panel=1.-smoothstep(vec2(.355,.31)-aa,vec2(.381,.335)+aa,f);
      float distant=smoothstep(.43,1.6,length(fwidth(cells)));
      float streak=step(.59,block);
      float windowMask=mix(mix(panel.x,1.,streak)*panel.y,mix(.51,.68,streak),distant)*(1.-walls.z);
      vec3 hue=mix(vec3(.28,.49,.69),vec3(.60,.80,.97),walls.w);
      diffuseColor.rgb*=mix(.50,1.14,walls.w)*mix(vec3(1.),hue,windowMask);
      diffuseColor.rgb*=1.-.21*streak*(1.-walls.z);
      diffuseColor.rgb+=.055*windowMask*step(.74,fract(walls.w*1.8+walls.x*.009));
      diffuseColor.rgb*=1.-dark*.62;
      float dice=fract(sin(dot(floor(cells),vec2(4.187,91.11))+site.x*.107)*4362.242);
      float shine=mix(step(.65,dice),.28,distant)*windowMask;
      vec3 lamp=mix(vec3(1.,.51,.12),vec3(.31,.68,1.),step(.65,block));
      totalEmissiveRadiance+=lamp*(.026+.91*dark)*shine;
      totalEmissiveRadiance+=dark*.58*lamp*step(.986,walls.w)*(1.-walls.z);
    `);
  };
}

function banks(group,city,night){
  const verts=[],uv=[],indices=[];
  for(const side of [-1,1]){
    for(let z=-4800;z<=4800;z+=16){
      const x=river(city,z)+side*city.width,i=verts.length/3;
      verts.push(x,-4,z,x,0,z,x+side*5000,0,z);
      uv.push(-4,0,0,0,5000,0);
      if(z>-4800) indices.push(i-3,i-2,i,i,i-2,i+1,i-2,i-1,i+1,i+1,i-1,i+2);
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mat=new THREE.MeshLambertMaterial({side:THREE.DoubleSide});
  mat.onBeforeCompile=s=>{
    s.uniforms.dark=night;
    s.vertexShader='varying vec3 gpos;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      gpos=vec3(position.x,position.z,uv.x);
    `);
    s.fragmentShader='varying vec3 gpos;uniform float dark;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 p=gpos.xy;
      float coast=gpos.z;
      vec2 grid=abs(mod(p+56.,112.)-56.);
      bool promenade=coast<35.;
      float road=promenade?abs(coast-24.):min(grid.x,grid.y);
      float reach=promenade?p.y:(grid.x<grid.y?p.y:p.x);
      float cross=promenade?100.:max(grid.x,grid.y);
      vec3 ground=vec3(${city.id==='dx'?'.65,.47,.27':'.126,.34,.18'});
      vec3 sidewalk=vec3(.52,.48,.44);
      if(road<13. || coast<38.) ground=sidewalk;
      if(coast<2.)ground=vec3(.30,.31,.33);
      if(road<9.) {
        ground=vec3(.099,.122,.158);
        if(road>8.42)ground=vec3(.67);
        if(cross>11.){
          if(road<.21)ground=vec3(1.,.68,.13);
          if(abs(road-4.25)<.115 && mod(reach,7.)<3.3)ground=vec3(.84);
        }
        if(cross>8.9 && cross<11.4 && mod(road,1.)<.56)ground=vec3(.86);
      }
      ground*=1.-.09*step(.48,fract(sin(dot(floor(p*.55),vec2(31.51,7.2)))*521.));
      if(coast>2.&&coast<14.6){
        vec2 tile=abs(fract(vec2(p.y,coast)/vec2(2.5,1.25))-.5);
        ground*=1.-.28*smoothstep(.476,.5,max(tile.x,tile.y));
        float pool=length(vec2(coast-13.,mod(p.y+18.,36.)-18.));
        totalEmissiveRadiance+=dark*vec3(.68,.32,.094)*(1.-smoothstep(0.,8.,pool));
      }
      diffuseColor.rgb=ground;
      totalEmissiveRadiance+=dark*vec3(.17,.083,.024)*(1.-smoothstep(2.,12.,road));
    `);
  };
  const land=new THREE.Mesh(geo,mat);land.receiveShadow=true; group.add(land);
}
