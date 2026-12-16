// The globe uses geographic coordinates. Each city below has its own miniature street plan in metres.
const cities = [
  {id:'sh', name:'上海', en:'Shanghai', country:'中国', zone:'Asia/Shanghai', lat:31.236, lon:121.49, width:178, time:'dusk',
    sites:[['东方明珠','pearl',266,5,468],['上海中心大厦','twist',514,-240,632],['环球金融中心','bottle',710,-178,492]]},
  {id:'ny', name:'纽约', en:'New York', country:'美国', zone:'America/New_York', lat:40.741, lon:-74.018, width:308, time:'day',
    sites:[['帝国大厦','empire',486,52,443],['自由女神像','liberty',-132,210,93],['世贸中心一号楼','one',590,-505,541]]},
  {id:'sf', name:'旧金山', en:'San Francisco', country:'美国', zone:'America/Los_Angeles', lat:37.806, lon:-122.436, width:261, time:'day',
    sites:[['金门大桥','golden',0,0,150],['泛美金字塔','pyramid',525,-490,260],['科伊特塔','coit',378,187,64]]},
  {id:'dx', name:'迪拜', en:'Dubai', country:'阿联酋', zone:'Asia/Dubai', lat:25.192, lon:55.269, width:216, time:'night',
    sites:[['哈利法塔','burj',412,-100,828],['帆船酒店','sail',-154,118,321],['迪拜之框','frame',342,454,150]]},
  {id:'ty', name:'东京', en:'Tokyo', country:'日本', zone:'Asia/Tokyo', lat:35.673, lon:139.766, width:116, time:'dusk',
    sites:[['东京塔','tokyo',224,0,333],['东京晴空塔','sky',-433,-628,634],['浅草寺五重塔','pagoda',245,491,53]]},
  {id:'pa', name:'巴黎', en:'Paris', country:'法国', zone:'Europe/Paris', lat:48.859, lon:2.312, width:91, time:'dusk',
    sites:[['埃菲尔铁塔','eiffel',222,0,324],['凯旋门','arc',-328,134,50],['卢浮宫金字塔','louvre',184,-515,26]]},
  {id:'lo', name:'伦敦', en:'London', country:'英国', zone:'Europe/London', lat:51.503, lon:-0.121, width:132, time:'day',
    sites:[['大本钟','ben',190,0,96],['伦敦眼','eye',-291,-264,135],['碎片大厦','shard',425,-590,310]]},
  {id:'sy', name:'悉尼', en:'Sydney', country:'澳大利亚', zone:'Australia/Sydney', lat:-33.86, lon:151.214, width:262, time:'day',
    sites:[['悉尼歌剧院','opera',190,82,66],['海港大桥','harbour',0,-315,135],['悉尼塔','sydney',543,-38,309]]}
];

const STEP = 112, LIMIT = 2016;
const {sin,cos,PI,hypot,abs,min,max,round,floor,atan2} = Math;
const clamp = THREE.MathUtils.clamp, mix = THREE.MathUtils.lerp;
function randomSeq(seed) {
  return () => ((seed = Math.imul(seed,1664525)+1013904223 >>> 0) / 4294967296);
}
function river(city,z) {
  switch(city.id) {
    case 'sh': return 203*(cos(z/495)-1)+30*sin(z/330);
    case 'ny': return z*.07;
    case 'sf': return 82*(1-cos(z/527));
    case 'dx': return -62*sin(z/360);
    case 'pa': return 96*sin(z/304);
    case 'ty': return 54*sin(z/343);
    case 'lo': return 93*sin(z/405);
    case 'sy': return 89*sin((z+315)/389);
  }
}
function bank(city,z,side=1) { return river(city,z)+side*(city.width+24); }
function roadYaw(city,z,side=1) {
  return -Math.atan((bank(city,z+1,side)-bank(city,z-1,side))*.5);
}
