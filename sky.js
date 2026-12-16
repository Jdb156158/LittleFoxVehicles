function makeSky(scene) {
  const {Vector3, Color} = THREE;
  const sun = new THREE.DirectionalLight(0xffffff,2);
  const ambient = new THREE.HemisphereLight(0xfff7fc,0xe1bfc4,1.55);
  const fill = new THREE.DirectionalLight(0xffeadb,.65);
  fill.position.set(200,320,290);
  scene.add(ambient,sun,sun.target,fill);
  scene.fog = new THREE.FogExp2(0xffb5a1, .00048);
  sun.castShadow=true;
  sun.shadow.mapSize.set(2048,2048);
  Object.assign(sun.shadow.camera,{near:1,far:4300,left:-1200,right:1200,top:1200,bottom:-1200});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias=-.00014;
  sun.shadow.normalBias=1.6;
  const u = {clock:{value:0},dark:{value:0},sunDir:{value:new Vector3()},evening:{value:1}};
  const vert = [
    'varying vec3 wp;',
    'void main(){wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}'
  ].join('\n');
  const common = `
    varying vec3 wp;
    uniform vec3 sunDir;
    uniform float clock, dark, evening;
    float hash(vec2 p) {
      vec3 p3=fract(p.xyx*.1031);
      p3+=dot(p3,p3.yzx+33.33);
      return fract((p3.x+p3.y)*p3.z);
    }
    float noise(vec2 p) {
      vec2 v=floor(p),a=fract(p);
      a=a*a*(3.-2.*a);
      return mix(mix(hash(v),hash(v+vec2(1,0)),a.x),
                 mix(hash(v+vec2(0,1)),hash(v+1.),a.x),a.y);
    }
    vec3 atmosphere(vec3 d) {
      float y=max(0.,d.y);
      vec3 horizon=mix(vec3(.73,.85,.957),vec3(.90,.57,.64),evening);
      vec3 top=mix(vec3(.11,.50,.88),vec3(.32,.235,.57),evening);
      vec3 c=mix(horizon,top,pow(smoothstep(.0,.64,y),.45));
      c+=evening*vec3(.34,.072,.01)*exp(-abs(y-.096)*11.)*smoothstep(0.,.048,y);
      c=mix(c,mix(vec3(.27,.30,.50),vec3(.025,.043,.14),pow(smoothstep(0.,.52,y),.37)),dark);
      float a=distance(d,sunDir);
      c+=mix(vec3(1.,.61,.22),vec3(.35,.57,.8),dark)*(.53*exp(-a*8.)+.22*exp(-a*26.));
      c=mix(c,mix(vec3(1.,1.,.89),vec3(.9,.97,1.),dark),1.-smoothstep(.034,.037,a));
      return mix(mix(mix(vec3(.73,.85,.957),vec3(.90,.57,.64),evening),vec3(.27,.30,.50),dark),c,smoothstep(-.02,.065,d.y));
    }
  `;
  const sky=new THREE.Mesh(new THREE.SphereGeometry(7700,32,20),new THREE.ShaderMaterial({
    uniforms:u,side:THREE.BackSide,depthWrite:false,vertexShader:vert,fragmentShader:common+`
      void main(){
        vec3 d=normalize(wp-cameraPosition);
        vec3 c=atmosphere(d);
        if(d.y>.012) {
          vec2 q=d.xz/(d.y+.045)*vec2(1.4,2.3)+clock*.004;
          float n=noise(q)*.54+noise(q*2.1)*.26+noise(q*4.2)*.13+noise(q*8.4)*.07;
          float m=smoothstep(.516,.65,n)*smoothstep(.016,.18,d.y);
          vec3 cream=mix(vec3(1.,.99,.96),vec3(1.,.72,.54),evening);
          vec3 base=mix(vec3(.77,.88,.99),vec3(.60,.39,.61),evening);
          vec3 cl=mix(cream,base,smoothstep(.55,.80,n));
          vec2 st=380.*d.xz/(d.y+1.);
          float stars=step(.993,hash(floor(st)))*(1.-smoothstep(.08,.35,length(fract(st)-.5)));
          c+=stars*dark*smoothstep(.05,.3,d.y);
          c=mix(c,mix(cl,vec3(.12,.14,.28),dark),m*(.84-.47*dark));
        }
        gl_FragColor=vec4(c,1.);
      }`
  }));
  sky.frustumCulled=false;
  sky.renderOrder=-10;
  const water = new THREE.Mesh(new THREE.PlaneGeometry(11200,11200),new THREE.ShaderMaterial({
    uniforms:u,vertexShader:vert,fragmentShader:common+`
      void main(){
        vec3 d=normalize(wp-cameraPosition);
        vec2 q=wp.xz*.14;
        float n=noise(q*vec2(.25,1.)+clock*.44)*.52+noise(q*vec2(.6,2.4)-clock*.55)*.33+noise(q*vec2(1.2,6.)+.21*clock)*.15;
        vec3 r=reflect(d,normalize(vec3(.11*(n-.5),1.,(noise(q.yx+clock*.36)-.5)*.18)));
        vec3 deep=mix(mix(vec3(.04,.47,.58),vec3(.155,.23,.415),evening),vec3(.024,.08,.18),dark);
        float a=distance(r,sunDir);
        vec3 c=mix(deep,atmosphere(r),.83*pow(1.+d.y,2.4));
        float sunpath=exp(-abs(r.x-sunDir.x)*9.)*smoothstep(.4,.91,dot(r,sunDir));
        c+=sunpath*vec3(1.,.52,.33)*smoothstep(.36,.81,n)*.85;
        c+=(n-.5)*.128;
        c+=smoothstep(.76,.88,n)*.28;
        c=mix(c,atmosphere(vec3(0.,0.,1.)),smoothstep(1180.,3380.,length(wp-cameraPosition)));
        gl_FragColor=vec4(c,1.);
      }`
  }));
  water.rotation.x=-PI/2;water.position.y=-3.7;
  scene.add(sky,water);
  return {
    set(hour){
      const h=abs(hour-12), e=clamp((h-2.8)/2.72,0,1), n=clamp((h-5.95)/1.12,0,1);
      u.evening.value=e;
      u.dark.value=n;
      u.sunDir.value.set(.066-.40*n,1.05-.951*e+.095*n,-1).normalize();
      const fog=new Color(0xbad9f4).lerp(new Color(0xe191a3),e).lerp(new Color(0x454d80),n);
      scene.fog.color.copy(fog);
      scene.fog.density=.00045+e*.000032;
      sun.color.set(0xfff2d5).lerp(new Color(0xffa461),e).lerp(new Color(0xc2caff),n);
      sun.intensity=2.34+e*1.28-3.03*n;
      sun.position.set(-1550,1970-e*1190,-660);
      ambient.color.set(0xe5f4ff).lerp(new Color(0xb1b6f8),e).lerp(new Color(0x6e8cdd),n);
      ambient.groundColor.set(0xf7d5be).lerp(new Color(0xffaaa6),e).lerp(new Color(0x8571ba),n);
      ambient.intensity=1.8-.38*e-.46*n;
      fill.intensity=.48+.07*e-.29*n;
      return n;
    },
    update(cam,t){sky.position.copy(cam.position);u.clock.value=t;}
  }
}
