// 云游行星 · 阿栗的旅行装备。前进方向 -Z，米制，时间单位为秒。
(() => {
  const T = THREE, { PI, sin, cos } = Math, V = T.Vector3;
  const sides = [-1, 1], up = new V(0, 1, 0);
  const dark = 0x242433, steel = 0x93a7b5, white = 0xfff6e4, gold = 0xffb52a;
  const fur = 0xff812c, cream = 0xffefcd, russet = 0xc44718, brown = 0x552a28, mint = 0x0fc8b0;
  const cube = new T.BoxGeometry(), sphere = new T.SphereGeometry(1, 12, 8);
  const batch = new WeakMap();
  const at = (p, x, y, z) => {
    const o = new T.Group();
    p.add(o);
    o.position.set(x, y, z);
    return o;
  };

  // Build one vertex-coloured mesh per moving part. Keep glass and lamps separate.
  function add(p, g, color, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, rotation) {
    if (!batch.has(p)) batch.set(p, { points: [], rgb: [] });
    const { points, rgb } = batch.get(p), c = new T.Color(color), q = new T.Quaternion();
    if (rotation) {
      if (rotation.isQuaternion) q.copy(rotation);
      else q.setFromEuler(new T.Euler(...rotation));
    }
    const m = new T.Matrix4().compose(new V(x,y,z), q, new V(sx,sy,sz));
    const v = new V(), a = g.attributes.position;
    for (let i = 0, n = g.index ? g.index.count : a.count; i < n; i++) {
      v.fromBufferAttribute(a, g.index ? g.index.getX(i) : i).applyMatrix4(m);
      points.push(v.x, v.y, v.z);
      rgb.push(c.r, c.g, c.b);
    }
  }
  function bake(model) {
    const paint = new T.MeshStandardMaterial({
      vertexColors: true, side: T.DoubleSide, flatShading: true, roughness: .67
    });
    model.traverse(p => {
      if (!batch.has(p)) return;
      const {points, rgb} = batch.get(p), g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(points, 3));
      g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3));
      g.computeVertexNormals();
      const m = new T.Mesh(g, paint);
      m.castShadow = m.receiveShadow = true;
      p.add(m);
      batch.delete(p);
    });
  }
  function box(p,c,x,y,z,w,h,d,rot) { add(p,cube,c,x,y,z,w,h,d,rot); }
  function ball(p,c,x,y,z,w,h,d,rot) { add(p,sphere,c,x,y,z,w,h,d,rot); }
  function rod(p,c,a,b,r,end = r,n = 10) {
    const dir = new V(...b).sub(new V(...a));
    const q = new T.Quaternion().setFromUnitVectors(up,dir.clone().normalize());
    const mid = new V(...a).addScaledVector(dir,.5);
    add(p,new T.CylinderGeometry(end,r,dir.length(),n),c,mid.x,mid.y,mid.z,1,1,1,q);
  }
  function ring(p,c,x,y,z,r,d,rot) {
    add(p,new T.TorusGeometry(r,d,6,24),c,x,y,z,1,1,1,rot);
  }
  function pane(p,geo,c,opacity,x,y,z,rot = 0) {
    const mesh = new T.Mesh(geo,new T.MeshBasicMaterial({
      color:c,side:T.DoubleSide,transparent:opacity<1,opacity,depthWrite:opacity===1
    }));
    mesh.position.set(x,y,z);
    mesh.rotation.x = rot;
    p.add(mesh);
    return mesh;
  }
  function faces(p,c,pts) {
    const geo = new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pts.flat(),3));
    add(p,geo,c);
  }
  // Loft a shell through sections given as [z, centreY, halfWidth, halfHeight, centreX].
  function shell(p,c,rows,power = 1,n = 12) {
    const shape = a => Math.sign(a)*Math.abs(a)**power;
    const loops = rows.map(([z,y,w,h,x = 0]) => Array.from({length:n},(_,i) => {
      const a = i*2*PI/n;
      return [x+w*shape(cos(a)),y+h*shape(sin(a)),z];
    }));
    const pts = [];
    for (let k=1;k<loops.length;k++) {
      const a = loops[k-1], b = loops[k];
      for (let i=0;i<n;i++) {
        const j=(i+1)%n;
        pts.push(a[i],a[j],b[j],a[i],b[j],b[i]);
        if (i && j && k===1) pts.push(a[0],a[j],a[i]);
        if (i && j && k===loops.length-1) pts.push(b[0],b[i],b[j]);
      }
    }
    faces(p,c,pts);
  }
  function badge(p,x,y,z,r,side = 0) {
    const pts = [];
    const point = i => {
      const a = i*PI/5, d = i%2 ? .46*r : r;
      return side ? [x,y+d*cos(a),z+d*sin(a)] : [x+d*sin(a),y,z+d*cos(a)];
    };
    for (let i=0;i<10;i++) pts.push([x,y,z],point(i),point(i+1));
    faces(p,gold,pts);
  }

  function foxHead(parent,x,y,z,s) {
    const p = at(parent,x,y,z);
    p.scale.setScalar(s);
    ball(p,fur,0,0,0,.356,.29,.294);
    ball(p,cream,0,-.113,-.092,.342,.17,.253);
    for (const a of sides) {
      const u = a*.21;
      // Four-sided ears, with separate inner triangles and dark tips.
      const tip=[.309*a,.438,.012], outside=[.346*a,.10,-.106], inside=[.072*a,.195,-.12];
      const back=[.235*a,.121,.165];
      const rim=[inside,outside,back], cap=rim.map(v=>v.map((n,i)=>tip[i]*.708+n*.292));
      for(let j=0;j<3;j++) {
        const k=(j+1)%3;
        faces(p,brown,[tip,cap[j],cap[k]]);
        faces(p,fur,[cap[j],rim[j],rim[k],cap[j],rim[k],cap[k]]);
      }
      faces(p,0xff9976,[[a*.292,.345,-.04],[a*.306,.157,-.111],[a*.141,.205,-.12]]);
      rod(p,cream,[u,-.13,-.1],[a*.409,-.052,-.068],.133,.006,6);
      ball(p,0x29181b,a*.151,-.018,-.266,.032,.05,.021);
      ball(p,0xffffff,a*.145,-.003,-.286,.01,.012,.007);
      ball(p,0xff9b72,a*.223,-.067,-.236,.048,.023,.012,[0,-a*.6,0]);
    }
    ball(p,cream,0,-.098,-.286,.131,.079,.111);
    ball(p,dark,0,-.074,-.39,.048,.029,.033);
    // Leather band and brass-rimmed sky goggles.
    add(p,new T.CylinderGeometry(.323,.352,.065,20),brown,0,.111,0,1,1,.84);
    box(p,gold,0,.111,.286,.104,.071,.016);
    box(p,brown,0,.111,.295,.073,.044,.01);
    for (const a of sides) {
      const r=[.49,-a*.29,0];
      ball(p,brown,.131*a,.158,-.25,.14,.12,.061,r);
      ball(p,gold,.132*a,.164,-.268,.127,.106,.058,r);
      ball(p,0x19566d,.135*a,.171,-.281,.108,.092,.058,r);
      ball(p,0x72e4ec,.139*a,.19,-.30,.084,.047,.03,r);
    }
    return p;
  }
  function scarf(p,x,y,z,s,long=false) {
    const group=at(p,x,y,z);
    group.scale.setScalar(s);
    ball(group,0x009587,0,-.032,0,.232,.081,.213);
    ball(group,mint,0,.011,0,.246,.079,.224);
    ball(group,mint,-.181,.012,.127,.069,.079,.085);
    const flap=at(group,-.181,.012,.14), end=at(flap,0,0,.254);
    if(long) flap.scale.set(1.2,1.2,1.65);
    box(flap,mint,0,0,.13,.116,.035,.265);
    box(end,mint,0,0,.08,.116,.034,.18);
    box(end,cream,0,0,.184,.116,.034,.028);
    box(end,mint,0,0,.224,.116,.034,.052);
    return (t,speed) => {
      flap.rotation.y=-.67+.19*sin(4*t);
      flap.rotation.x=.61-.66*Math.min(1,speed/5)+.11*sin(9*t);
      flap.rotation.z=.33*sin(5*t);
      end.rotation.x=.33*cos(9*t);
      end.rotation.y=.21*sin(6*t);
    };
  }
  function foxTail(p,x,y,z,s) {
    const tail=at(p,x,y,z);
    tail.scale.setScalar(s);
    const seam=[.48,.198,.164,.173];
    shell(tail,fur,[[0,0,.07,.07],[.19,.053,.12,.13],[.366,.122,.158,.164],seam]);
    shell(tail,cream,[seam,[.59,.253,.135,.145],[.69,.315,.085,.096],[.79,.408,.003,.004]]);
    return tail;
  }

  function plane(p) {
    const red=0xf12926, cherry=0xb71024, hot=0xff4332;
    shell(p,red,[[-2.43,-.016,.535,.521],[-1.98,0,.619,.585],[-.91,0,.672,.625],
      [-.29,0,.646,.602],[.59,.009,.548,.519],[1.78,.047,.327,.345],[2.92,.09,.135,.137],[3.14,.092,.035,.036]]);
    for (const a of sides) {
      const rib1=[a*.651,.024,-.88],rib2=[a*.564,.042,.57],rib3=[a*.336,.065,1.78],rib4=[a*.135,.093,2.91];
      rod(p,white,rib1,rib2,.079,.061);
      rod(p,white,rib2,rib3,.061,.048);
      rod(p,white,rib3,rib4,.048,.014);
      // Cambered wing panels with rising tips and inset ailerons.
      const edge = (x,z,y=.08) => [a*x, -.146 + x*.065 + y, z];
      const profile=(x,front,back,th) => [
        edge(x,front,0),edge(x,front+.09,th*.8),edge(x,front+.48,th),
        edge(x,back-.04,.02),edge(x,back,-.01),edge(x,front+.15,-th*.72)
      ];
      let prev=profile(.36,-1.51,.447,.183);
      for (const [x,f,b,h,c] of [
        [2.77,-1.34,.324,.143,red],[2.864,-1.333,.319,.14,gold],[3.074,-1.316,.31,.14,red],
        [3.48,-1.284,.291,.133,white],[3.66,-1.27,.282,.132,red],[3.77,-1.26,.276,.13,white],
        [4.192,-1.226,.257,.122,red],[4.441,-1.089,.16,.101,hot],[4.592,-.846,-.083,.079,red],
        [4.63,-.688,-.292,.055,cherry]
      ]) {
        const curr=profile(x,f,b,h), pts=[];
        prev.forEach((v,i) => {
          const j=(i+1)%prev.length;
          pts.push(v,prev[j],curr[j],v,curr[j],curr[i]);
        });
        faces(p,c,pts);
        prev=curr;
      }
      faces(p,cherry,[prev[0],prev[1],prev[2],prev[0],prev[2],prev[3],prev[0],prev[3],prev[4],prev[0],prev[4],prev[5]]);
      rod(p,cherry,edge(1.12,.075,.062),edge(4.21,-.051,.048),.018);
      rod(p,hot,edge(1.12,.111,.055),edge(4.21,-.016,.043),.019);
      for (const u of [1.18,2.69,4.126]) rod(p,cherry,edge(u,.15-u*.044,.055),edge(u,.42-u*.042,.02),.012);
      rod(p,white,[a*1.96,.104,-.773],[a*1.96,.127,-.773],.462,.462,24);
      rod(p,0x185170,[a*1.96,.125,-.773],[a*1.96,.136,-.773],.388,.388,24);
      badge(p,a*1.96,.14,-.773,.349);
      pane(p,new T.SphereGeometry(.066,8,5),a>0?0x4bffe4:0xffb744,1,a*4.598,.191,-.449);
      // Fixed landing gear.
      rod(p,dark,[a*.39,-.365,-.989],[a*.846,-1.028,-.92],.067);
      rod(p,steel,[a*.273,-.357,.003],[a*.846,-1.028,-.92],.041);
      rod(p,dark,[a*.74,-1.028,-.92],[a*.956,-1.028,-.92],.297,.297,16);
      rod(p,white,[a*.961,-1.028,-.92],[a*.968,-1.028,-.92],.151,.151,16);
      ball(p,red,a*.851,-.941,-.937,.156,.243,.442);
      // Rear horizontal stabilisers.
      const tailRows=[[.071,2.001,3.025,.103],[.95,2.18,2.981,.091],[1.174,2.233,2.963,.086],[1.388,2.278,2.946,.078],[1.559,2.47,2.761,.041]];
      const slab=([x,f,b,h]) => [[a*x,.126,f],[a*x,.126+h,f+.205],[a*x,.127,b],[a*x,.126-h,f+.205]];
      for(let k=1;k<tailRows.length;k++) {
        const q=slab(tailRows[k-1]),u=slab(tailRows[k]),pts=[];
        q.forEach((v,i)=>{const j=(i+1)%4;pts.push(v,q[j],u[j],v,u[j],u[i]);});
        faces(p,k===2?white:k===4?gold:red,pts);
        if(k===4) faces(p,red,[u[0],u[1],u[2],u[0],u[2],u[3]]);
      }
    }
    shell(p,red,[[1.94,.23,.021,.02],[2.32,.44,.09,.393],[2.59,.571,.099,.539],[2.906,.596,.079,.551],[3.077,.538,.026,.411]],.65);
    for(const a of sides) {
      rod(p,white,[a*.094,.719,2.657],[a*.108,.719,2.657],.225,.225,16);
      badge(p,a*.112,.719,2.657,.199,a);
    }
    ball(p,gold,0,1.121,2.802,.079,.067,.204);
    rod(p,gold,[0,0,-2.427],[0,0,-2.204],.565,.609,16);
    rod(p,white,[0,0,-2.206],[0,0,-2.102],.61,.613,16);
    rod(p,dark,[0,0,-2.471],[0,0,-2.427],.51,.539,16);
    for (let i=0;i<10;i++) {
      const u=2*PI*i/10;
      rod(p,steel,[sin(u)*.343,cos(u)*.343,-2.469],[sin(u)*.343,cos(u)*.343,-2.516],.093);
    }
    const prop=at(p,0,0,-2.602);
    pane(prop,new T.CircleGeometry(1.246,48),white,.092,0,0,0);
    for (const a of sides) {
      ball(prop,dark,0,.603*a,0,.111,.63,.044,[0,.27,0]);
      ball(prop,gold,0,1.143*a,0,.07,.106,.037);
    }
    ball(p,hot,0,0,-2.657,.246,.246,.329);
    // Open cockpit, pilot and windscreen.
    ball(p,brown,0,.552,-.28,.517,.115,.663);
    ball(p,dark,0,.581,-.28,.462,.098,.609);
    ball(p,0x853426,0,.673,.092,.416,.384,.139);
    pane(p,new T.SphereGeometry(.523,16,6,0,PI*2,0,PI/2),0x80e8ff,.36,0,.593,-.879,-.197).scale.z=.443;
    ball(p,fur,0,.801,-.242,.354,.339,.293);
    const head=foxHead(p,0,1.181,-.211,1.578);
    const cloth=scarf(p,0,.892,-.191,1.631,true);
    for (const a of sides) ball(p,brown,.312*a,.728,-.555,.117,.126,.183);
    return (t,speed,steer,dt) => {
      prop.rotation.z+=dt*(36+speed*1.21);
      head.rotation.y=-steer*.42+.103*sin(t*1.3);
      head.rotation.z=.061*sin(t*2)-.17*steer;
      cloth(t,Math.max(7,speed));
    };
  }

  function car(p) {
    const blue=0x168dff, deep=0x1053b8, light=0x33bbff, leather=0x9c562d;
    const axles=[], wheels=[];
    // Low-slung roadster with broad rounded fenders and two racing stripes.
    shell(p,deep,[[-2.103,.37,.779,.14],[0,.34,.904,.169],[2.084,.36,.81,.16]],.35,16);
    shell(p,blue,[[-2.169,.543,.764,.163],[-1.97,.571,.842,.26],[-.796,.583,.874,.333],
      [.47,.564,.867,.317],[1.173,.58,.872,.32],[2.008,.56,.852,.29],[2.151,.55,.761,.199]],.39,16);
    box(p,dark,0,.913,.021,1.538,.072,1.47);
    box(p,dark,0,.528,-2.168,.976,.208,.028);
    box(p,steel,0,.547,-2.186,.862,.042,.011);
    box(p,dark,0,.467,2.144,1.375,.245,.044);
    box(p,gold,0,.474,2.18,.424,.175,.026);
    box(p,dark,0,.474,2.195,.321,.104,.01);
    // FOX plate
    for (const x of [-.126,-.025,.025]) box(p,white,x,.474,2.203,.013,.073,.007);
    for (const [x,y] of [[-.101,.504],[-.101,.474],[0,.504],[0,.444]]) box(p,white,x,y,2.203,.058,.013,.007);
    for (const a of sides) box(p,white,.098,.474,2.203,.013,.085,.007,[0,0,a*.663]);
    box(p,steel,0,.306,2.061,1.649,.081,.171);
    for (const a of sides) {
      for(const e of sides) {
        const z=e*1.352;
        shell(p,blue,[[z-.648,.585,.112,.236,a*.809],[z-.325,.633,.164,.343,a*.825],
          [z,.652,.18,.364,a*.833],[z+.337,.634,.16,.316,a*.827],[z+.626,.58,.12,.236,a*.812]],.64);
        const axle=at(p,.894*a,.366,z), wheel=at(axle,0,0,0);
        if(e<0) axles.push(axle);
        wheels.push(wheel);
        rod(wheel,dark,[-.132,0,0],[.132,0,0],.364,.364,24);
        ring(wheel,dark,a*.124,0,0,.325,.041,[0,PI/2,0]);
        rod(wheel,steel,[a*.131,0,0],[a*.166,0,0],.264,.264,20);
        rod(wheel,0x3c4753,[a*.166,0,0],[a*.172,0,0],.222,.222,20);
        for(let i=0;i<6;i++) {
          const b=i*PI/3;
          rod(wheel,white,[a*.175,0,0],[a*.179,.217*cos(b),.217*sin(b)],.027,.042,5);
        }
        rod(wheel,gold,[a*.182,0,0],[a*.198,0,0],.071,.067);
      }
      box(p,white,a*.136,.876,-1.388,.166,.019,1.185,[-.071,0,0]);
      box(p,white,a*.136,.898,.939,.166,.019,.488);
      box(p,white,a*.136,.878,1.6,.166,.019,.849,[.061,0,0]);
      box(p,white,a*.136,.801,2.079,.166,.019,.196,[.615,0,0]);
      box(p,white,a*.136,.685,2.153,.166,.126,.014);
      rod(p,steel,[a*.663,.613,-2.082],[a*.663,.636,-2.186],.155,.142,16);
      pane(p,new T.SphereGeometry(.122,12,8),0xffefac,1,a*.663,.636,-2.143);
      for(const [u,r] of [[.669,.115],[.463,.092]]) {
        rod(p,dark,[a*u,.631,2.097],[a*u,.631,2.183],r,r,16);
        pane(p,new T.CylinderGeometry(r*.755,r*.755,.033,16),u>.5?0xff2730:0xff7528,1,a*u,.631,2.195,PI/2);
      }
      rod(p,steel,[a*.553,.234,1.929],[a*.553,.234,2.197],.083,.083);
      rod(p,dark,[a*.553,.234,2.187],[a*.553,.234,2.204],.063);
      box(p,white,a*.885,.582,0,.031,.065,1.582);
      box(p,steel,a*.878,.779,.36,.039,.051,.204);
      rod(p,steel,[a*.861,.686,-.292],[a*.898,.686,-.292],.173,.173,18);
      rod(p,white,[a*.898,.686,-.292],[a*.908,.686,-.292],.151,.151,18);
      badge(p,a*.911,.686,-.292,.134,a);
      rod(p,dark,[a*.799,.903,-.586],[a*.714,1.326,-.339],.039);
      rod(p,deep,[a*.769,.945,-.564],[a*.996,1.003,-.555],.031);
      ball(p,blue,a*.991,1.013,-.554,.142,.092,.082);
      ball(p,steel,a*.991,1.017,-.525,.116,.075,.063);
      ball(p,leather,a*.399,1.017,.466,.336,.316,.136);
      ball(p,0xe58b43,a*.399,1.046,.415,.301,.281,.122);
      ball(p,leather,a*.399,1.253,.476,.192,.143,.101);
      rod(p,steel,[a*.617,.917,1.038],[a*.617,.985,1.038],.038);
    }
    rod(p,steel,[-.621,.982,1.038],[.621,.982,1.038],.028);
    rod(p,dark,[-.718,1.332,-.339],[.718,1.332,-.339],.031);
    pane(p,new T.BoxGeometry(1.488,.469,.014),0x84e2ff,.35,0,1.113,-.457,.519);
    // Pilot, wheel, and vintage travel bag.
    ball(p,fur,-.388,1.069,.114,.249,.294,.223);
    const head=foxHead(p,-.397,1.463,.079,1.093),cloth=scarf(p,-.386,1.243,.067,1.147);
    ring(p,dark,-.39,1.14,-.307,.193,.024,[.44,0,0]);
    for (const a of sides) {
      rod(p,fur,[-.388+a*.153,1.117,.154],[-.388+a*.187,1.111,-.269],.097,.064);
      ball(p,brown,-.388+a*.187,1.111,-.269,.069,.066,.066);
      box(p,brown,.38+a*.131,1.068,.139,.045,.303,.416);
    }
    box(p,0xee9e36,.38,1.068,.139,.504,.288,.401);
    rod(p,leather,[.287,1.224,.139],[.473,1.224,.139],.027);
    return (t,speed,steer,dt) => {
      for(const a of axles) a.rotation.y=-.39*steer;
      for(const w of wheels) w.rotation.x-=dt*speed/.368;
      cloth(t,speed);
      head.rotation.y=.061*sin(t*1.72)-.495*steer;
      head.rotation.z=.04*sin(t*2.1)+.131*steer;
    };
  }

  function fox(p) {
    const body=at(p,0,.416,0), legs=[], arms=[];
    ball(body,fur,0,.086,0,.218,.262,.174);
    ball(body,cream,0,.095,-.063,.176,.224,.142);
    const head=foxHead(body,0,.502,-.019,1), cloth=scarf(body,0,.289,0,1);
    const tail=foxTail(body,0,-.041,.118,1);
    // Little travel satchel with a rolled blanket.
    box(body,0x904021,0,.108,.175,.295,.265,.138);
    box(body,0xcb6331,0,.152,.237,.305,.114,.036);
    box(body,gold,0,.115,.261,.063,.051,.015);
    rod(body,0x537e8e,[-.196,.239,.193],[.196,.239,.193],.052,.052);
    for(const a of sides) {
      rod(body,brown,[a*.111,.239,.193],[a*.145,.239,.193],.056);
      const leg=at(p,a*.109,.355,0);
      ball(leg,fur,0,-.096,0,.091,.146,.098);
      rod(leg,russet,[0,-.134,0],[0,-.246,0],.08,.056);
      ball(leg,brown,0,-.287,-.032,.079,.068,.117);
      const arm=at(body,a*.195,.158,0);
      rod(arm,fur,[0,0,0],[a*.071,-.163,-.013],.086,.063);
      ball(arm,brown,a*.071,-.187,-.032,.072,.087,.067);
      arms.push(arm);
      legs.push(leg);
    }
    let phase=0;
    return (t,speed,steer,dt) => {
      const power=Math.min(1,Math.abs(speed)/3.1);
      phase+=dt*speed*3.83;
      body.position.y=.418+.038*power*Math.abs(sin(phase))+.009*sin(3.9*t);
      body.rotation.x=-.179*power;
      body.rotation.z=.056*cos(phase)*power-.092*steer;
      head.rotation.y=.127*sin(t*1.618)-.437*steer;
      head.rotation.x=.036*sin(4*t)+.169*power;
      head.rotation.z=.05*sin(t*1.916);
      tail.rotation.y=.246*sin(phase)*power+.138*sin(t*2.5)+.233*steer+.681;
      tail.rotation.x=.34-.17*power+.108*cos(t*4.14);
      cloth(t,Math.abs(speed));
      for(let i=0;i<2;i++) {
        const stride=sin(phase)*sides[i]*power;
        legs[i].rotation.x=.858*stride;
        legs[i].position.y=.358+.064*power*Math.max(0,cos(phase)*sides[i]);
        arms[i].rotation.x=-.877*stride+.136*power+.057*cos(3*t);
      }
    };
  }

  function bike(p) {
    const frame=0xffad19, fork=at(p,0,0,-.604), wheels=[], legs=[], arms=[];
    for (const a of sides) {
      const wheel=a>0 ? at(p,0,.346,.604) : at(fork,0,.346,0);
      wheels.push(wheel);
      ring(wheel,dark,0,0,0,.306,.04,[0,PI/2,0]);
      ring(wheel,white,0,0,0,.279,.016,[0,PI/2,0]);
      for(let i=0;i<10;i++) {
        const b=i*PI/5;
        rod(wheel,steel,[0,0,0],[0,.278*cos(b),.278*sin(b)],.006,.006,4);
      }
      rod(wheel,dark,[-.07,0,0],[.07,0,0],.044,.044);
      rod(p,frame,[a*.074,.345,.604],[0,.38,0],.023);
      rod(p,frame,[a*.074,.345,.604],[0,.867,.165],.019);
      rod(fork,frame,[a*.069,.346,0],[a*.046,.799,.096],.027);
      rod(fork,steel,[a*.046,.799,.096],[0,1.094,.143],.019);
      rod(fork,dark,[a*.209,1.094,.143],[a*.336,1.094,.143],.035);
    }
    rod(p,frame,[0,.38,0],[0,.938,.189],.029);
    rod(p,frame,[0,.38,0],[0,.826,-.498],.035);
    rod(p,frame,[0,.792,.135],[0,.896,-.483],.026);
    rod(fork,steel,[-.287,1.094,.143],[.287,1.094,.143],.023);
    rod(fork,dark,[0,.929,.113],[0,.929,-.02],.091,.09);
    pane(fork,new T.SphereGeometry(.081,12,8),0xfff8b6,1,0,.929,-.009).scale.z=.411;
    ball(p,brown,0,.933,.171,.164,.057,.189);
    ball(p,dark,0,.861,.296,.079,.06,.039);
    pane(p,new T.SphereGeometry(.05,10,6),0xff3342,1,0,.861,.327);
    rod(p,steel,[-.087,.378,0],[.087,.378,0],.108,.108,16);
    for(const a of sides) rod(p,dark,[.068,.378+a*.092,0],[.068,.347+a*.052,.604],.009);
    const crank=at(p,0,.378,0);
    // Pedals drive the two-link legs; solve both joints to keep the paws on the pedals.
    for (const a of sides) {
      rod(crank,steel,[a*.092,0,0],[a*.163,0,a*.142],.023);
      const foot=at(p,a*.18,0,0), thigh=at(p,a*.18,.991,.134), shin=at(p,a*.18,0,0);
      ball(thigh,fur,0,.463,0,.093,.599,.094);
      rod(shin,russet,[0,0,0],[0,1,0],.076,.047);
      box(foot,dark,0,0,0,.136,.035,.11);
      ball(foot,brown,0,.075,-.019,.072,.067,.101);
      legs.push({a,foot,thigh,shin});
      const arm=at(p,a*.143,1.23,.004);
      rod(arm,fur,[0,0,0],[0,1,0],.081,.053);
      ball(fork,brown,a*.265,1.093,.143,.062,.074,.073);
      arms.push({a,arm,grip:new V()});
    }
    ball(p,fur,0,1.132,.061,.217,.281,.172,[-.392,0,0]);
    ball(p,cream,0,1.161,-.022,.198,.21,.122,[-.392,0,0]);
    const head=foxHead(p,0,1.523,-.092,.997);
    const cloth=scarf(p,0,1.326,-.021,.941), tail=foxTail(p,0,1.03,.212,.872);
    const placeLeg = (segment,y,z,dy,dz) => {
      segment.position.y=y;
      segment.position.z=z;
      segment.scale.y=Math.hypot(dy,dz);
      segment.rotation.x=Math.atan2(dz,dy);
    };
    return (t,speed,steer,dt) => {
      for(const w of wheels) w.rotation.x-=dt*speed/.346;
      fork.rotation.y=-.428*steer;
      fork.position.set(0,0,-.106).applyQuaternion(fork.quaternion);
      fork.position.z-=.498;
      for(const {a,arm,grip} of arms) {
        grip.set(a*.265,1.093,.143).applyQuaternion(fork.quaternion).add(fork.position).sub(arm.position);
        arm.scale.y=grip.length();
        arm.quaternion.setFromUnitVectors(up,grip.normalize());
      }
      head.rotation.y=-.386*steer+.087*cos(t*1.371);
      head.rotation.z=.032*sin(t*3.44);
      tail.rotation.y=.617+.172*sin(4*t)+.231*steer;
      tail.rotation.x=.348+.087*cos(5*t);
      cloth(t,Math.abs(speed));
      crank.rotation.x-=dt*speed*1.362;
      for(const {a,foot,thigh,shin} of legs) {
        const y=.378-a*.142*sin(crank.rotation.x), z=a*.142*cos(crank.rotation.x);
        foot.position.set(a*.18,y,z);
        const dy=y+.078-.991,dz=z-.134;
        const h=Math.sqrt(.351**2/(dy*dy+dz*dz)-.25);
        const ky=dy/2-dz*h, kz=dz/2+dy*h;
        placeLeg(thigh,.991,.134,ky,kz);
        placeLeg(shin,.991+ky,.134+kz,dy-ky,dz-kz);
      }
    };
  }
  window.makeTraveler = mode => {
    const root = new T.Group();
    root.name = mode;
    const step = ({plane,car,fox,bike})[mode](root);
    bake(root);
    step(0,0,0,0);
    let lastT;
    root.userData.animate = (t, speed=0, steer=0) => {
      const dt = lastT===undefined ? 0 : T.MathUtils.clamp(t-lastT,0,.1);
      step(t,speed,steer,dt);
      lastT=t;
    };
    return root;
  };
})();
