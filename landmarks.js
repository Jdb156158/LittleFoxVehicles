// Low-poly landmark meshes. Coordinates are in metres, with the entrance facing +Z.
(() => {
  const T = THREE, tau = Math.PI * 2
  const glass = 0x1000000, lit = 0x2000000
  const ivory = 0xffefd2, white = 0xf8f5ea, silver = 0xbdd0db, steel = 0x537693
  const gold = 0xffb244, aqua = lit + 0x6ffaff, amber = lit + 0xffcf70

  window.makeLandmark = function (key) {
    // Batch all solid, glazed and luminous facets separately.
    const batches = Array.from({length: 3}, () => ({positions: [], colors: []}))
    const color = new T.Color()
    function tri(c, a, b, d) {
      const {positions, colors} = batches[c >> 24]
      positions.push(...a, ...b, ...d)
      color.setHex(c & 0xffffff)
      for (let i = 0; i < 3; i++) colors.push(color.r, color.g, color.b)
    }
    function quad(c, a, b, d, e) {
      tri(c, a, b, d)
      tri(c, a, d, e)
    }
    const series = (n, fn) => Array.from({length: n}, (_, i) => fn(i * tau / n, i))
    const radial = (r, y, a, x = 0, z = 0) => [x + r * Math.sin(a), y, z + r * Math.cos(a)]
    const ring = (r, y, n, x, z) => series(n, a => radial(r, y, a, x, z))
    function join(c, a, b) {
      a.forEach((p, i) => {
        const j = (i + 1) % a.length
        quad(Array.isArray(c) ? c[i % c.length] : c, p, a[j], b[j], b[i])
      })
    }
    function cap(c, a) {
      for (let i = 1; i < a.length - 1; i++) tri(c, a[0], a[i], a[i + 1])
    }
    function solid(c, a, b) {
      join(c, a, b)
      cap(Array.isArray(c) ? c[0] : c, b)
      cap(Array.isArray(c) ? c[0] : c, a.reverse())
    }
    function rect(x, y, z, w, d) {
      return [[x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],[x-w/2,y,z-d/2]]
    }
    function box(c, x, y, z, w, h, d) {
      solid(c, rect(x,y,z,w,d), rect(x,y+h,z,w,d))
    }
    function disc(c, y, h, r, top = r, n = 16, x = 0, z = 0) {
      solid(c, ring(r,y,n,x,z), ring(top,y+h,n,x,z))
    }
    function rod(c, a, b, r, end = r, n = 6) {
      const up = new T.Vector3().fromArray(b).sub(new T.Vector3().fromArray(a)).normalize()
      const u = new T.Vector3(0, Math.abs(up.z) > .95 ? 1 : 0, Math.abs(up.z) > .95 ? 0 : 1).cross(up).normalize()
      const v = u.clone().cross(up)
      const section = (p, s) => series(n, angle => new T.Vector3().fromArray(p)
        .addScaledVector(u, s * Math.sin(angle)).addScaledVector(v, s * Math.cos(angle)).toArray())
      solid(c, section(a,r), section(b,end))
    }
    function orb(c, x, y, z, w, h = w, d = w, n = 12) {
      const level = i => {
        const lat = (i / 8 - .5) * Math.PI
        return series(n, a => [x+w*Math.cos(lat)*Math.sin(a), y+h*Math.sin(lat), z+d*Math.cos(lat)*Math.cos(a)])
      }
      for (let i = 0; i < 8; i++) join(c, level(i), level(i+1))
    }
    function antenna(y, h, r, c) {
      for (let i = 0; i < 8; i++)
        disc(i % 2 ? c : white, y+h*i/8, h/8, r*(1-i*.11), r*(.89-i*.11), 8)
      orb(lit + 0xff4434, 0, y+h, 0, 1.2, 1.2, 1.2, 6)
    }

    if (key === 'pearl') {
      const red = 0xd4365e, rose = glass + 0xf45278, wine = glass + 0x9f244c
      disc(steel,0,6,48,46,24)
      disc(white,6,5,46,36,24)
      disc(glass+0x27738a,11,7,29,26,24)
      disc(ivory,18,3,32,24,24)
      disc(glass+0x4c9dbe,15,250,8,7,12)
      for (let i = 0; i < 3; i++) {
        const a = tau * i / 3 + .65
        rod(white,radial(42,4,a),radial(11,76,a),6.5,4.2,10)
        rod(silver,radial(47,0,a),radial(37,11,a),4,3)
        rod(white,radial(10,8,a),radial(10,268,a),4.6,4,10)
        rod(lit+0xffc9ab,radial(14.3,114,a),radial(14,245,a),.5)
      }
      for (let i = 0; i < 5; i++) {
        const y = 133 + 22*i
        orb(white,0,y,0,13,9,13)
        disc(glass+0x427799,y-2,4,13.4,13.4,12)
        disc(lit+0xff6591,y+1.7,.7,13.5,13.5,12)
      }
      disc(steel,264,83,6,5,12)
      for (let i = 0; i < 3; i++) {
        const a = tau * i / 3 + .65
        rod(ivory,radial(11,272,a),radial(5,347,a),2.6,1.5)
      }
      disc(white,292,3,12,12)
      disc(aqua,294,1.3,12.2,12.2)
      disc(white,329,7,9,6)
      // Faceted ruby observation pods with paired viewing balconies.
      for (const [y, r] of [[96,25],[263,23],[350,9]]) {
        orb([rose,glass+0xe63665,glass+0xee688e,rose],0,y,0,r,r,r,24)
        for (const s of [-1,1]) {
          disc(wine,y+s*r*.64-1,2,r*.78,r*.78,24)
          disc(lit+0xff86ba,y+s*r*.59-.5,1,r*.824,r*.824,24)
          disc(white,y+s*r*.18-.75,1.5,r*1.04,r*1.04,24)
          disc(amber,y+s*r*.12-.38,.76,r*1.05,r*1.05,24)
        }
        disc([glass+0x313559,glass+0x407994,glass+0x514873],y-r*.16,r*.32,r*1.015,r*1.015,24)
        for (let i = 0; i < 24; i++) {
          const a = tau*i/24
          rod(ivory,radial(r*1.016,y-r*.18,a),radial(r*1.016,y+r*.18,a),.33,.33,4)
        }
      }
      disc(white,358,8,6,4)
      antenna(366,101,3.5,red)
    }

    if (key === 'twist') {
      const windows = [0x579fbe,0x4792b3,0x56a4c5,0x73bece,0x92d7de,0x76bfd3,0x5499b6,0x3c819c,0x327e9e,0x3687a0].map(c => glass+c)
      function section(y, extra = 0) {
        const t = y / 632
        return series(30, a => {
          const r = (58-25*t) * (1+.095*Math.cos(3*a)) + extra
          return radial(r,y,a-2.095*t+.2)
        })
      }
      disc(steel,0,6,65,64,30)
      disc(silver,6,3,64,64,30)
      for (let i = 0; i < 56; i++) {
        const y = 11*i
        const band = i % 7 === 6
        join(windows, section(y), section(y+11))
        join(band ? silver : glass+0x346482, section(y+8,.25), section(y+10,.25))
        const a = section(y+4,.55), b = section(y+6,.55)
        for (let j = i%4; j < 30; j += 5+i%5) {
          const k = (j+1)%30
          quad((i+j)%3 ? aqua : amber,a[j],a[k],b[k],b[j])
        }
      }
      for (let i = 0; i < 12; i++) {
        const a = section(i*51,1), b = section(i*51+51,1)
        for (let j = 0; j < 30; j += 5) rod(j%10 ? aqua : silver,a[j],b[j],1,.94,5)
      }
      const crown = section(632).map(([x,y,z],i) => [x,y-8+8*Math.cos(tau*i/30),z])
      join(glass + 0xb5e9ee,section(616),crown)
      join(aqua,crown,crown.map(([x,y,z])=>[x,y-2,z]))
      cap(steel,section(616))
      disc(silver,615,9,22,22,20)
      disc(white,623,3,21,21,20)
    }

    if (key === 'bottle') {
      const body = glass+0x397ca4
      const hull = (y,extra = 0) => rect(0,y,0,96-y*.068+extra,58-y*.058+extra)
      solid([body,glass+0x68b6d2],hull(0),hull(432))
      for (let i = 0; i < 54; i++) {
        const y = i*8
        join(glass+0x29688b,hull(y+6,1),hull(y+8,1))
        if (i%3) {
          const x = ((17*i)%56)-28
          for (const s of [-1,1]) box(i%4 ? aqua : amber,x,y+2,s*(29-y*.029),9,2,1.2)
        }
      }
      // Structural diagonals and a hollow trapezoid cut straight through the crown.
      for (const s of [-1,1]) {
        for (let i = 0; i < 8; i++) {
          const y = i*54, p = (k, h) => [k*(47-h*.034),h,s*(29.6-h*.029)]
          rod(glass+0x79bbda,p(-1,y),p(1,y+54),1.2)
          rod(glass+0x79bbda,p(1,y),p(-1,y+54),1.2)
        }
        solid(body,rect(27*s,432,0,13,33),rect(29*s,479,0,6,30))
        for (const z of [-1,1]) {
          rod(silver,[s*48,0,z*29],[s*31.4,492,z*14.8],1.7)
          rod(aqua,[s*20,432,z*16.7],[s*26,479,z*15],1.7)
        }
      }
      box(silver,0,429,0,67,3,34)
      box(aqua,0,431,0,66,1,35)
      box(steel,0,478,0,64,14,31)
      box(glass+0x65bbe4,0,479,0,64,8,32)
      box(aqua,0,487,0,65,1.8,33)
      box(white,0,490,0,64,2,32)
    }


    if (key === 'empire') {
      const stone = 0xeacba3, shadow = 0xa27b67
      function tier(y, h, w, d, rows) {
        box(stone,0,y,0,w,h,d)
        for (let row = 0; row < rows; row++) {
          const dy = y + (row+.2)*(h-2)/rows
          box(glass+0x335675,0,dy,0,w+.5,(h-2)*.64/rows,d+.5)
          for (const s of [-1,1]) {
            if (row % 2) box(amber,s*w*((row%5)-2)/6,dy,s*d/2,6,3,1)
            if (row % 3) box(amber,s*w/2,dy,s*d*((row%7)-3)/8,1,3,5)
          }
        }
        for (const s of [-1,1]) {
          for (let i = -5; i <= 5; i++)
            box(i%3 ? stone : ivory,w*i/10,y,s*d/2,i%3 ? 1.9 : 3,h,3)
          for (let i = -4; i <= 4; i++)
            box(i%2 ? stone : ivory,s*w/2,y,d*i/8,3,h,2.1)
        }
        box(shadow,0,y+h-3,0,w+4,2,d+4)
        box(ivory,0,y+h-1,0,w+5,1,d+5)
      }
      tier(0,28,125,72,4)
      tier(28,39,102,64,6)
      tier(67,48,84,58,7)
      tier(115,203,60,53,30)
      tier(318,18,49,45,3)
      box(amber,0,335,0,48,2,43)
      tier(337,12,38,35,2)
      disc(steel,349,13,17,12,12)
      disc(amber,362,3,13,13,12)
      disc(ivory,365,11,10,9,12)
      disc(amber,376,4,10,10,12)
      disc(silver,380,9,9,4,12)
      antenna(389,53,3,steel)
    }

    if (key === 'liberty') {
      const mint = 0x73ceb6, bronze = 0x45a494, patina = 0x30857e, sand = 0xe4b68a
      disc(0xa67d66,0,7,30,27,10)
      box(ivory,0,7,0,37,2,37)
      solid(sand,rect(0,9,0,34,34),rect(0,30,0,22,22))
      box(ivory,0,29,0,26,2,26)
      box(0x704f48,0,31,0,21,8,21)
      for (const s of [-1,1]) {
        box(amber,0,34,s*10.7,20,2,.5)
        box(amber,s*10.7,34,0,.5,2,20)
        for (let i = -2; i <= 2; i++) {
          box(sand,5*i,31,s*11,2.2,8,2.2)
          box(sand,s*11,31,5*i,2.2,8,2.2)
        }
      }
      box(sand,0,39,0,24,3,24)
      box(ivory,0,42,0,26,1,26)
      box(0xc88e65,0,43,0,18,4,18)
      disc(patina,47,1,10,10,12)
      // Folded robe, tablet, raised torch and seven rays.
      const gown = (y,r,x,a) => series(18,(u,i)=>radial(r*(i%2 ? 1.1 : .82),y,u+a,x,0))
      const a = gown(48,8,0,0), b = gown(62,4.8,1,.37), c = gown(70,6,0,.87)
      join([bronze,mint,patina,mint],a,b)
      join([mint,bronze,bronze,mint],b,c)
      cap(bronze,c)
      rod(mint,[-4,71,0],[4.8,60,3],2.1,1)
      rod(bronze,[-4,68,0],[-7.7,75,0],4,2.2)
      rod(mint,[-7.7,75,0],[-9,84,1],2,1.2)
      rod(bronze,[4,68,0],[7,61,0],3,2.6)
      rod(mint,[7,61,0],[5.5,64,4],2.1)
      solid(patina,rect(5,61,5,5,1.7),rect(7,69,4,5,1.7))
      rod(mint,[5,62,6],[7,70,5],.6)
      orb(mint,0,73,0,3.4,4.1,3.6)
      orb(bronze,0,74,-1,4,4,3.8)
      orb(mint,0,72.5,3.4,.55,.8,.55)
      disc(patina,75,1,4.4,4.1,10)
      for (let i = -3; i <= 3; i++) {
        const t = i*.5
        rod(mint,[0,75,0],[7*Math.sin(t),75+6*Math.cos(t),0],1,.05)
      }
      disc(bronze,81,5,1,1.8,8,-9,1)
      disc(mint,86,1.3,2,3.4,10,-9,1)
      disc(gold,87.3,1.2,3.4,1.6,10,-9,1)
      orb(amber,-9,89.5,1,1.8,1.9,1.8)
      rod(amber,[-9,90,1],[-8,93,.4],1.7,.06)
    }

    if (key === 'golden') {
      const red = 0xef4626, coral = 0xff7046, maroon = 0xa63020
      box(maroon,0,29,0,600,4,24)
      box(0x4a5263,0,33,0,600,1,24)
      box(amber,0,34,0,600,.08,.23)
      for (const s of [-1,1]) {
        const x = 150*s
        box(steel,x,-5,0,26,13,48)
        box(steel,296*s,0,0,8,29,26)
        box(silver,x,8,0,23,2,46)
        box(red,0,33,s*11.8,600,2.5,.7)
        box(coral,0,28,s*11.8,600,1,.9)
        box(amber,0,35.5,s*11.8,600,.14,.7)
        for (let i = -300; i < 300; i += 12) {
          box(white,i+3,34,s*5.4,6,.085,.22)
          rod(red,[i,29,12*s],[i+6,33,12*s],.44,.44,4)
          rod(red,[i+6,33,12*s],[i+12,29,12*s],.44,.44,4)
        }
        for (const z of [-15,15]) {
          solid(red,rect(x,10,z,18,9),rect(x,150,z,9,6))
          for (const k of [-1,1])
            rod(coral,[x+8*k,10,z+4.5],[x+4*k,149,z+3],.85,.5,4)
          box(maroon,x,142,z,11,7,8)
          box(coral,x,148,z,11,2,8)
          box(amber,x,149.5,z,8,1,6)
        }
        for (const y of [16,26,77,99,120,140]) {
          box(red,x,y,0,10,5,28)
          box(coral,x,y+4,0,11,1,28)
        }
        const cable = k => [k, 42+106*((Math.abs(k) <= 150 ? k : 300-Math.abs(k))/150)**2, 14*s]
        for (let i = -300; i < 300; i += 10) {
          rod(red,cable(i),cable(i+10),1.08)
          if (i%150) rod(coral,[i,34,11.8*s],cable(i),.32,.32,4)
          if (i%30 === 0) {
            rod(steel,[i,34,11*s],[i,41,11*s],.16,.16,4)
            box(amber,i,41,10*s,.5,.4,2.3)
          }
        }
      }
    }

    if (key === 'pyramid') {
      const floor = y => rect(0,y,0,56-y*.21,56-y*.21)
      disc(0xbeb9ac,0,5,42,42,8)
      for (const s of [-1,1]) {
        for (let i = -25; i < 25; i += 10) {
          rod(ivory,[i,4,26*s],[i+5,17,25*s],1.2)
          rod(ivory,[i+10,4,26*s],[i+5,17,25*s],1.2)
          rod(ivory,[26*s,4,i],[25*s,17,i+5],1.2)
          rod(ivory,[26*s,4,i+10],[25*s,17,i+5],1.2)
        }
        box(white,18*s,118,0,6,56,17)
        box(silver,18*s,132,0,6.2,39,10)
      }
      solid(white,floor(16),floor(260))
      for (let i = 0; i < 44; i++) {
        const y = 19+i*4.1
        const band = h => rect(0,h,0,56.3-h*.21,56.3-h*.21)
        join(i%8 ? glass+0x5f7892 : amber,band(y),band(y+1.8))
      }
      for (let i = 0; i < 4; i++) rod(white,floor(16)[i],floor(256)[i],1.2,.45)
      orb(lit+0xfe5345,0,259,0,1)
    }


    if (key === 'burj') {
      // Three radial wings spiral back in steps toward a narrow central spire.
      const glassBands = [0x4c7794,0x69a1bb,0x87c4d3,0x629ab4,0x467999,0x31618c].map(c=>glass+c)
      function shaft(x,z,r,y,h,step) {
        const top = y+h
        disc(glassBands,y,h,r,r,12,x,z)
        disc(silver,top-4,4,r+1,r,12,x,z)
        disc(aqua,top-7,2,r+.4,r+.4,12,x,z)
        for (let k = 0; k < 6; k++) {
          const a = tau*k/6
          rod(silver,radial(r,y,a,x,z),radial(r,top,a,x,z),.72,.72,4)
        }
        for (let i = y+6; i < top-8; i += step) {
          const line = ring(r+.3,i,12,x,z)
          const next = ring(r+.3,i+1.4,12,x,z)
          const k = Math.round(i/step)%4
          join([glass+0x274d6e,k === 1 ? amber : steel,glass+0x305779,k === 3 ? aqua : glass+0x355775],line,next)
        }
      }
      shaft(0,0,31,0,503,10)
      shaft(0,0,21,503,99,10)
      shaft(0,0,14,602,74,10)
      for (let i = 0; i < 3; i++) {
        const a = .4 + i*tau/3
        for (let j = 0; j < 4; j++) {
          const [x,,z] = radial(30+j*17,0,a)
          shaft(x,z,18,0,550-35*i-116*j,13)
        }
      }
      disc(silver,676,46,10,6)
      disc(lit+0xeceaff,721,65,5,2)
      antenna(786,41,2.6,steel)
    }

    if (key === 'sail') {
      const sky = glass+0x2894bd, pale = 0xccedfa
      disc(silver,0,7,77,75,32)
      disc(0x66ab9d,7,1,74,74,32)
      disc(white,8,11,66,55,24)
      const edge = y => 16+Math.sin((y-48)*.0138)*54
      const mast = y => -52+y*.16
      const wall = (y,s) => {
        const span = edge(y)-mast(y)
        return [[mast(y),y,32*s],[mast(y)+span*.55,y,40*s],[edge(y),y,24*s]]
      }
      for (let i = 0; i < 22; i++) {
        const y = 19+i*11
        for (const s of [-1,1]) {
          const a = wall(y,s), b = wall(y+11,s)
          quad(sky,a[0],a[1],b[1],b[0])
          quad(i%2 ? white : pale,a[1],a[2],b[2],b[1])
          rod(aqua,a[0],a[1],.55)
          rod(silver,a[1],a[2],.66)
          rod(white,a[2],b[2],3.4)
          rod(white,a[1],b[1],2.7)
        }
        quad(pale,wall(y,-1)[2],wall(y,1)[2],wall(y+11,1)[2],wall(y+11,-1)[2])
        quad(sky,wall(y,-1)[0],wall(y,1)[0],wall(y+11,1)[0],wall(y+11,-1)[0])
        rod(aqua,wall(y,-1)[2],wall(y,1)[2],.74)
      }
      cap(silver,[...wall(261,1),...wall(261,-1).reverse()])
      for (const s of [-1,1]) {
        rod(white,[-53,10,s*38],[-5,272,s*34],6,3)
        rod(white,[-5,272,s*34],[0,321,0],3,.7)
        rod(white,[-53,10,s*38],wall(118,s)[1],4)
        rod(white,wall(118,s)[1],[-10,251,s*35],4)
        rod(aqua,[-56,10,s*43],[-8,272,s*37],1)
        rod(aqua,[-8,272,s*37],[0,321,0],1,.6)
        rod(white,[25,177,s*19],[72,211,s*10],3.5)
      }
      box(steel,-36,213,0,54,12,97)
      box(aqua,-36,222,0,55,2,98)
      disc(white,209,4,21,22,20,71)
      disc(0x218194,213,1,20,20,20,71)
      for (const x of [66,76]) box(white,x,214,0,2,.15,16)
      box(white,71,214,0,10,.16,2)
    }

    if (key === 'eiffel' || key === 'tokyo') {
      const paris = key === 'eiffel'
      const metal = paris ? 0xb66936 : 0xf04328
      const decks = paris ? [[0,59],[26,46],[57,33],[89,24],[115,17],[160,10],[218,7],[276,5]]
        : [[0,47],[34,36],[72,26],[109,17],[145,11],[183,9],[220,6],[247,5]]
      for (let k = 1; k < decks.length; k++) {
        const [y1,r1] = decks[k-1], [y2,r2] = decks[k]
        const c = !paris && k%2 === 0 ? white : metal
        const count = Math.ceil((y2-y1)/14)
        function beam(j,s,t) {
          const f = j/count, r = r1+(r2-r1)*f
          return [s*r, y1+(y2-y1)*f, t*r]
        }
        for (const s of [-1,1]) for (const t of [-1,1]) {
          const size = k < 4 ? 2.8 : 1.5
          rod(c,beam(0,s,t),beam(count,s,t),size,size*.86)
          rod(amber,beam(0,s*1.03,t*1.03),beam(count,s*1.03,t*1.03),.47,.47,4)
          for (let j = 0; j < count; j++) {
            const inside = k < 5 ? .64 : -1
            for (const [a,b] of [[s*inside,t],[s,t*inside]]) {
              if (k >= 5 && (a === 1 && s === -1 || b === 1 && t === -1)) continue
              const p = beam(j,s,t), q = beam(j+1,s,t)
              const u = beam(j,a,b), v = beam(j+1,a,b)
              rod(c,p,v,.82,.82,4)
              rod(c,u,q,.82,.82,4)
              rod(c,p,u,.95,.95,4)
              if (k < 5) rod(c,u,v,1.45,1.45,4)
            }
          }
        }
      }
      if (paris) {
        for (const s of [-1,1]) {
          for (let i = -8; i < 8; i++) {
            const p = k => {
              const y = 17+32*Math.sqrt(1-(k/8)**2)
              return [k*5.1,y,s*(58-y*.46)]
            }
            const a = p(i), b = p(i+1)
            rod(metal,a,b,1.9)
            rod(metal,a,[a[0],56,33*s],.82)
            rod(metal,[a[2],a[1],a[0]],[b[2],b[1],b[0]],1.9)
            rod(metal,[a[2],a[1],a[0]],[33*s,56,a[0]],.82)
          }
        }
        for (const s of [-54,54]) for (const t of [-54,54]) box(0xa06e55,s,0,t,19,5,19)
      }
      for (const [y,w,h] of paris ? [[55,76,6],[113,42,5],[273,19,8]] : [[142,40,14],[244,21,10]]) {
        box(metal,0,y,0,w,h,w)
        box(glass+0x3c5572,0,y+h*.2,0,w+.8,h*.65,w+.8)
        box(amber,0,y+h*.75,0,w+1,1,w+1)
        box(metal,0,y+h,0,w+2,2,w+2)
      }
      if (paris) {
        disc(metal,282,16,7,4,10)
        disc(amber,298,2,4.7)
        disc(steel,300,24,2,.6,8)
      } else antenna(256,76,4.7,metal)
    }


    if (key === 'ben') {
      const stone = 0xe3b073, slate = 0x35405a
      box(stone,0,0,0,13,69,13)
      for (let k = 0; k < 6; k++) {
        box(glass+0x565873,0,k*8+5,0,13.1,6,13.1)
        box(ivory,0,k*8+11,0,13.7,.9,13.7)
      }
      for (const s of [-1,1]) {
        for (let i = -4; i <= 4; i++) {
          box(ivory,1.48*i,3,6.6*s,.5,50,.5)
          box(ivory,6.6*s,3,1.48*i,.5,50,.5)
        }
        for (const t of [-1,1]) {
          box(stone,6.4*s,0,6.4*t,1.7,71,1.7)
          disc(gold,71,7,1.2,.05,6,s*6.4,t*6.4)
        }
      }
      for (const y of [53,55,66,69]) box(ivory,0,y,0,15,.9,15)
      for (let i = 0; i < 4; i++) {
        const a = i*tau/4
        const point = (x,y,r) => [r*Math.sin(a)+x*Math.cos(a),61+y,r*Math.cos(a)-x*Math.sin(a)]
        rod(slate,point(0,0,6.5),point(0,0,6.8),4.94,4.94,24)
        rod(lit+0xffeeae,point(0,0,6.8),point(0,0,6.9),4.46,4.46,24)
        for (let j = 0; j < 12; j++) {
          const th = j*tau/12
          const mark = r => point(Math.sin(th)*r,Math.cos(th)*r,7)
          rod(slate,mark(3.45),mark(4.28),.17,.17,4)
        }
        rod(slate,point(0,0,7),point(-2,1.2,7),.28)
        rod(slate,point(0,0,7),point(2.2,1.95,7),.22)
      }
      solid(slate,rect(0,70,0,14,14),rect(0,77,0,8,8))
      box(stone,0,77,0,8,4,8)
      box(amber,0,78,0,8.1,2,8.1)
      solid(slate,rect(0,81,0,10,10),rect(0,92,0,1,1))
      for (let i = 0; i < 4; i++) rod(gold,rect(0,81,0,10,10)[i],[0,93,0],.22)
      disc(gold,92,4,.74,.08)
    }

    if (key === 'opera') {
      const tile = [0xfdfbf1,0xffeddf,0xefe7e3,0xe5e4eb,0xdfe0ea,0xc5d6e2]
      box(0xae7764,0,0,0,176,6,116)
      for (let k = 0; k < 6; k++) box(k%2 ? 0xe7b99e : 0xd69f80,0,6+k,-k*1.6,174-k*2,1,115-4*k)
      // Separate folded shells converge along a sharp cantilevered ridge.
      function shell(x,z,w,d,h,s) {
        const point = (t,u) => {
          const bend = Math.sin(t*Math.PI)*.18
          const rise = 1-(1-t)**1.58
          return [x+s*w*(t+.22*bend-.2*u*u),12+h*rise*(1-u*u),z+d*u*(.65+.35*t)]
        }
        for (let k = 0; k < 8; k++) {
          const t = k/8, next = t+.125
          for (let j = -6; j < 6; j++) {
            const u = j/6, v = (j+1)/6
            quad(tile[Math.floor(Math.abs(j+.5))],point(t,u),point(next,u),point(next,v),point(t,v))
            if (k === 7) {
              const a = point(1,u), b = point(1,v)
              const foot = p => [p[0]-.34*w*s,12,p[2]*.75+z*.25]
              quad(glass+0x305471,a,b,foot(b),foot(a))
              rod(white,a,b,.77)
              rod(j%3 ? silver : amber,a,foot(a),.35,.35,4)
            }
          }
          for (const u of [-.66,0,.66]) rod(white,point(t,u),point(next,u),.42,.42,4)
        }
      }
      for (const [z,offset,scale] of [[-23,0,1],[20,14,.76]]) {
        shell(-31+offset,z,44,23*scale,54*scale,1)
        shell(-51+offset,z,33,22*scale,39*scale,1)
        shell(-68+offset,z,24,20*scale,27*scale,1)
        shell(47+offset,z,31,22*scale,38*scale,-1)
        shell(66+offset,z,26,21*scale,27*scale,-1)
      }
      shell(-32,35,27,15,21,-1)
      shell(-33,35,21,15,17,1)
    }

    if (key === 'one') {
      const blue = glass+0x4ca1c4, light = glass+0x85c6d4
      box(steel,0,0,0,62,56,62)
      for (let y = 3; y < 56; y += 6) box(glass+0x337190,0,y,0,63,3,63)
      const foot = rect(0,56,0,62,62), crown = ring(31,417,4)
      for (let i = 0; i < 4; i++) {
        const j = (i+1)%4
        tri(blue,foot[i],foot[j],crown[i])
        tri(light,foot[j],crown[j],crown[i])
        rod(silver,foot[i],crown[i],1)
        rod(aqua,foot[j],crown[i],.86)
      }
      cap(silver,crown)
      for (let k = 1; k < 45; k++) {
        const t = k/45
        const floor = series(8,(_,i) => {
          const p = foot[Math.ceil(i/2)%4], q = crown[Math.floor(i/2)]
          return [p[0]*(1-t)+q[0]*t,56+361*t,p[2]*(1-t)+q[2]*t]
        })
        join([steel,glass+0x4f91b8,steel,k%5 ? steel : aqua],floor,floor.map(([x,y,z])=>[x*1.01,y+1.3,z*1.01]))
      }
      disc(steel,416,6,21,20,16)
      for (const y of [424,432,440]) disc(white,y,2,17)
      disc(steel,421,30,7)
      antenna(451,89,4,steel)
    }

    if (key === 'coit') {
      disc(ivory,0,4,13)
      disc(ivory,4,47,8,7,16)
      for (let i = 0; i < 12; i++) {
        const a = i*tau/12
        rod(0xe2c69e,radial(8,5,a),radial(7,52,a),.75)
        rod(ivory,radial(7.5,52,a),radial(7.5,60,a),1.3)
      }
      disc(silver,50,3,9)
      disc(glass+0x44698b,52,8,6.8)
      disc(amber,58,1,7)
      disc(ivory,60,4,9,8.8)
    }

    if (key === 'frame') {
      for (const s of [-1,1]) {
        box(gold,s*41,0,0,11,150,12)
        box(0xb77735,s*41,0,0,7,150,12.3)
        for (let i = 0; i < 15; i++) {
          const k = i%2 ? 1 : -1
          for (const t of [-1,1]) {
            rod(amber,[41*s+4*k,i*10,t*6.3],[41*s-4*k,i*10+10,t*6.3],.82)
          }
        }
      }
      box(gold,0,0,0,93,11,13)
      box(gold,0,139,0,93,11,13)
      box(glass+0x356e96,0,141,0,70,6,13.4)
      for (const y of [11,138,148]) box(amber,0,y,0,93,1,14)
      for (let x = -34; x < 36; x += 4) box(gold,x,140,0,.85,8,14)
    }


    if (key === 'sky') {
      disc(steel,0,448,13,9,12)
      const cross = (k,i) => {
        const t = k/22
        const a = i*tau/12
        return radial(43-33*t+(1-t)*10*Math.cos(3*a),20*k,a)
      }
      for (let k = 0; k < 22; k++) {
        for (let i = 0; i < 12; i++) {
          const a = cross(k,i), b = cross(k,i+1), c = cross(k+1,i), d = cross(k+1,i+1)
          rod(i%4 ? silver : aqua,a,c,1.6,1.5,4)
          rod(white,a,b,.8,.8,4)
          rod(white,a,d,.84,.84,4)
          rod(white,b,c,.84,.84,4)
        }
      }
      disc(silver,439,48,10,8,12)
      for (const [y,r] of [[332,34],[438,21]]) {
        disc(silver,y,13,r*.68,r,24)
        disc(glass+0x39799b,y+13,10,r,1.05*r,24)
        disc(white,y+23,3,r*1.08,r*1.08,24)
        disc(aqua,y+24,1.4,r*1.09,r*1.09,24)
        disc(steel,y+26,5,r,r*.54,24)
      }
      disc(white,487,48,7,5,12)
      for (let i = 0; i < 6; i++) disc(silver,486+8*i,3,9-i*.57)
      antenna(535,98,5,0xc9c2bb)
    }

    if (key === 'pagoda') {
      const red = 0xd63b27, tile = 0x35445e
      box(silver,0,0,0,20,2,20)
      for (let i = 0; i < 5; i++) {
        const y = 2+i*8, r = 9-i*.6
        box(red,0,y,0,r*1.32,5,r*1.32)
        box(amber,0,y+.6,0,r*1.34,2.7,r*1.34)
        box(red,0,y,0,r*1.72,.55,r*1.72)
        for (const s of [-1,1]) {
          for (let j = -3; j <= 3; j++) {
            box(red,j*r*.22,y,r*.68*s,.48,4,.48)
            box(red,r*.68*s,y,j*r*.22,.48,4,.48)
          }
          box(ivory,0,y+3.5,r*.69*s,r*1.42,.42,.4)
          box(ivory,r*.69*s,y+3.5,0,.4,.42,r*1.42)
        }
        for (let j = 0; j < 4; j++) {
          const point = (scale,h,u) => {
            const q = [u*scale*r,y+h,scale*r]
            for (let k = 0; k < j; k++) [q[0],q[2]] = [q[2],-q[0]]
            return q
          }
          for (let k = -4; k < 4; k++) {
            const outer = t => point(1,4.3+t*t*.075,t/4)
            const inner = t => point(i === 4 ? .01 : .48,8,t/4)
            quad(tile,outer(k),outer(k+1),inner(k+1),inner(k))
            rod(0x232c44,outer(k),inner(k),.09,.09,4)
            rod(gold,outer(k),outer(k+1),.12,.12,4)
          }
        }
      }
      disc(gold,41,12,.48,.09)
      for (let i = 0; i < 9; i++) disc(gold,43+i*.8,.34,1.2-i*.08)
    }

    if (key === 'arc') {
      const stone = 0xe4c59a, relief = 0xc29a6d
      for (const s of [-1,1]) {
        box(stone,s*14.5,0,0,15,38,22)
        box(relief,s*14.5,0,0,16,3,23)
        box(ivory,s*14.5,23,0,15.7,1,23)
        for (const t of [-1,1]) {
          box(relief,s*14.5,5,t*11,8,16,.8)
          for (let j = -1; j <= 1; j++)
            rod(stone,[14.5*s+j*2.2,5,11.5*t],[14.5*s+j*2.8,18-3*Math.abs(j),11.5*t],1.7,1)
          orb(ivory,14.5*s,18,t*11.5,1.4,1.5,1)
          box(ivory,14.5*s,27,11.5*t,12,4,1)
        }
      }
      for (let j = 0; j < 16; j++) {
        const edge = (i,z,r=7) => [-r*Math.cos(tau*i/32),23+r*Math.sin(tau*i/32),z]
        for (const z of [-11,11]) {
          const a = edge(j,z), b = edge(j+1,z)
          quad(stone,a,b,[b[0],38,z],[a[0],38,z])
          rod(ivory,a,b,.64)
        }
        quad(relief,edge(j,-11),edge(j+1,-11),edge(j+1,11),edge(j,11))
      }
      box(ivory,0,35,0,46,2,24)
      box(relief,0,37,0,44,3,22)
      box(ivory,0,40,0,46,1,24)
      box(stone,0,41,0,44,8,22)
      for (let i = -5; i <= 5; i++) box(relief,i*3.8,42,0,2.4,6,22.2)
      box(ivory,0,49,0,46,1,24)
      box(amber,0,35,0,46.2,.32,24.2)
    }

    if (key === 'louvre') {
      box(ivory,0,0,0,47,1,47)
      solid([glass+0x77bfcd,glass+0x488eaf],rect(0,1,0,43,43),rect(0,26,0,.1,.1))
      for (let j = 0; j < 4; j++) {
        const a = rect(0,1,0,43.4,43.4)[j], b = rect(0,1,0,43.4,43.4)[(j+1)%4]
        const top = [0,26,0]
        const between = (p,q,t) => p.map((v,k)=>v+(q[k]-v)*t)
        for (let i = 1; i < 15; i++) {
          const t = i/15, p = between(a,b,t)
          rod(steel,p,between(b,top,1-t),.084,.084,4)
          rod(steel,p,between(a,top,t),.084,.084,4)
        }
        rod(amber,a,top,.19)
      }
    }

    if (key === 'eye') {
      const spoke = (i,z,r=60) => [r*Math.cos(i*tau/64),70+r*Math.sin(i*tau/64),z]
      box(steel,0,0,-11,67,4,42)
      rod(white,[-30,0,-27],[0,70,-4],3.6,2.5)
      rod(white,[30,0,-27],[0,70,-4],3.6,2.5)
      rod(steel,[0,70,-10],[0,70,4],4)
      for (let i = 0; i < 64; i++) {
        for (const s of [-1,1]) {
          rod(white,spoke(i,2*s),spoke(i+1,2*s),.78)
          rod(i%2 ? silver : aqua,spoke(i,2*s),spoke(i+.5,0,57),.32,.32,4)
          rod(silver,[0,70,3*s],spoke(i,2*s),.09,.09,4)
        }
        rod(white,spoke(i,0,57),spoke(i+1,0,57),.66)
        if (!(i%2)) {
          const [x,y] = spoke(i,0,62)
          orb(glass+0x4b93b6,x,y,0,2.7,2.4,3.5,8)
          box(amber,x,y-1.6,0,3.3,.65,5.5)
        }
      }
    }

    if (key === 'shard') {
      const hues = [0x3682a6,0x9cd7d8,0x5eadce,0x5b93b5,0x6eafca,0x478aaa,0x9fd8e4]
      const floor = (i,y) => radial(45-y*.142,y,tau*i/7)
      for (let i = 0; i < 7; i++) {
        const h = [295,310,303,279,285,297,289][i]
        const edge = (t,y) => {
          const a = floor(i,y), b = floor(i+1,y)
          return [a[0]*(1-t)+b[0]*t,y,a[2]*(1-t)+b[2]*t]
        }
        const a = edge(-.11,0), b = edge(1,0), c = edge(-.11,h), d = edge(1,h-17)
        quad(glass+hues[i],a,b,d,c)
        rod(silver,a,c,.8,.28)
        for (let k = 5; k < 258; k+= 6) {
          rod((i+k)%9 ? steel : aqua,edge(0,k),edge(1,k),.41,.41,4)
        }
      }
    }

    if (key === 'harbour') {
      const iron = 0x314458, stone = 0xc1afa0
      box(iron,0,28,0,600,6,26)
      box(amber,0,34,0,600,.08,.22)
      for (const s of [-1,1]) {
        box(silver,0,34,s*12.8,600,1.6,.75)
        for (let i = -300; i < 300; i += 12) box(white,i+3,34,s*6.4,6,.075,.22)
        box(iron,260*s,-5,0,40,31,74)
        box(stone,296*s,0,0,8,28,28)
        for (const t of [-1,1]) {
          const x = 260*s, z = 23*t
          solid(stone,rect(x,21,z,35,20),rect(x,89,z,21,15))
          box(ivory,x,86,z,25,4,16)
          box(steel,x,78,z,24,5,16)
        }
        const arch = (i,h) => [i,10+104*(1-(i/240)**2)+h,16*s]
        for (let i = -240; i < 240; i += 15) {
          const a = arch(i,0), b = arch(i+15,0), c = arch(i,18), d = arch(i+15,18)
          rod(iron,a,b,2.6,2.6,4)
          rod(iron,c,d,2.3,2.3,4)
          rod(iron,a,c,1.1,1.1,4)
          rod(iron,a,d,1.3,1.3,4)
          rod(iron,b,c,1.3,1.3,4)
          if (a[1] > 33) rod(iron,a,[i,31,13*s],.83,.83,4)
          if (s === 1) {
            rod(iron,c,[i,c[1],-16],1.3,1.3,4)
            rod(iron,c,[i+15,d[1],-16],1.1,1.1,4)
          }
        }
      }
    }

    if (key === 'sydney') {
      disc(steel,0,12,30,28)
      disc(silver,12,220,6,5)
      for (let i = 0; i < 12; i++) {
        const a = i*tau/12
        rod(silver,radial(24,5,a),radial(10,225,a+Math.PI),.53,.53,4)
        rod(silver,radial(24,5,a),radial(10,225,a-Math.PI/3),.42,.42,4)
      }
      for (const h of [66,132,197,210]) disc(0xb09780,h,4,h > 190 ? 7 : 10)
      disc(gold,218,11,9,17)
      for (let i = 0; i < 5; i++) {
        disc(gold,229+6*i,3,17)
        disc(glass+0x4f657e,232+6*i,3,16.5)
        disc(amber,232+6*i,1,17)
      }
      disc(gold,259,9,17,6)
      antenna(268,40,3.8,0xf53f25)
    }

    const group = new T.Group()
    group.name = key
    const options = {vertexColors: true, side: T.DoubleSide}
    const materials = [
      new T.MeshLambertMaterial(options),
      new T.MeshPhongMaterial({...options, shininess: 25, specular: 0x43627a}),
      new T.MeshBasicMaterial(options)
    ]
    batches.forEach(({positions, colors}, i) => {
      if (!positions.length) return
      const geo = new T.BufferGeometry()
      geo.setAttribute('position', new T.Float32BufferAttribute(positions,3))
      geo.setAttribute('color', new T.Float32BufferAttribute(colors,3))
      geo.computeVertexNormals()
      const mesh = new T.Mesh(geo,materials[i])
      mesh.castShadow = i !== 2
      mesh.receiveShadow = i !== 2
      group.add(mesh)
    })
    group.userData.setNight = n => {
      materials[1].emissive.setRGB(.013*n,.049*n,.095*n)
      materials[2].color.setScalar(.78+.63*n)
    }
    group.userData.setNight(0)
    return group
  }
})()
