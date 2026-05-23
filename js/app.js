/**
 * GitWorld — Every Developer Has a Home
 * Realistic satellite-style HD terrain. Land territories scale with stars.
 */
const $=id=>document.getElementById(id);
const W=4800,H=4800,HALF_CELL=2;
const canvas=$('wc'),ctx=canvas.getContext('2d');
const mm=$('mm'),mctx=mm.getContext('2d');
const loader=$('loader'),lt=$('lt'),err=$('err');
const hint=$('hint'),tt=$('tt'),zl=$('zl'),hud=$('hud');
const sdd=$('sdd'),sinp=$('sinp'),sbtn=$('sbtn');
const menuBtn=$('menuBtn'),sb=$('sb');

// ═══════════════ Noise ═══════════════
const N=(function(){
  const G=[[1,1,0],[-1,1,0],[1,-1,0],[-1,-1,0],[1,0,1],[-1,0,1],[1,0,-1],[-1,0,-1],[0,1,1],[0,-1,1],[0,1,-1],[0,-1,-1]];
  const P=new Uint8Array([151,160,137,91,90,15,131,13,201,95,96,53,194,233,7,225,140,36,103,30,69,142,8,99,37,240,21,10,23,190,6,148,247,120,234,75,0,26,197,62,94,252,219,203,117,35,11,32,57,177,33,88,237,149,56,87,174,20,125,136,171,168,68,175,74,165,71,134,139,48,27,166,77,146,158,231,83,111,229,122,60,211,133,230,220,105,92,41,55,46,245,40,244,102,143,54,65,25,63,161,1,216,80,73,209,76,132,187,208,89,18,169,200,196,135,130,116,188,159,86,164,100,109,198,173,186,3,64,52,217,226,250,124,123,5,202,38,147,118,126,255,82,85,212,207,206,59,227,47,16,58,17,182,189,28,42,223,183,170,213,119,248,152,2,44,154,163,70,221,153,101,155,167,43,172,9,129,22,39,253,19,98,108,110,79,113,224,232,178,185,112,104,218,246,97,228,251,34,242,193,238,210,144,12,191,179,162,241,81,51,145,235,249,14,239,107,49,192,214,31,181,199,106,157,184,84,204,176,115,121,50,45,127,4,150,254,138,236,205,93,222,114,67,29,24,72,243,141,128,195,78,66,215,61,156,180]);
  const perm=new Uint8Array(512);for(let i=0;i<512;i++)perm[i]=P[i&255];
  function n2d(x,y){const X=Math.floor(x)&255,Y=Math.floor(y)&255;x-=Math.floor(x);y-=Math.floor(y);const u=x*x*x*(x*(x*6-15)+10),v=y*y*y*(y*(y*6-15)+10),a=perm[X]+Y,b=perm[X+1]+Y;const L=(t,a,b)=>a+t*(b-a);return L(v,L(u,((G[perm[a]%12][0]*x+G[perm[a]%12][1]*y)),((G[perm[b]%12][0]*(x-1)+G[perm[b]%12][1]*y))),L(u,((G[perm[a+1]%12][0]*x+G[perm[a+1]%12][1]*(y-1))),((G[perm[b+1]%12][0]*(x-1)+G[perm[b+1]%12][1]*(y-1)))));}
  function fbm(x,y,o,l,g){let v=0,a=1,f=1,m=0;for(let i=0;i<o;i++){v+=a*n2d(x*f,y*f);m+=a;a*=g;f*=l;}return v/m;}
  return{n2d,fbm};
})();
function hash(s){let h=0;for(let i=0;i<s.length;i++){h=((h<<5)-h)+s.charCodeAt(i);h|=0;}return Math.abs(h);}
function fmt(n){return n>=1e6?(n/1e6).toFixed(1)+'M':n>=1e3?(n/1e3).toFixed(1)+'k':String(n);}
function rng(s){let h=hash(s);return function(){h=(h*16807+0)%2147483647;return(h-1)/2147483646;};}

// ═══════════════ Land Tiers ═══════════════
function territoryRadius(stars){if(stars>=200000)return 52;if(stars>=50000)return 40;if(stars>=10000)return 28;if(stars>=2000)return 20;if(stars>=500)return 14;if(stars>=100)return 9;if(stars>=20)return 6;if(stars>=5)return 4;return 3;}
function tierName(r){if(r>=52)return'👑 Empire';if(r>=40)return'🏰 Kingdom';if(r>=28)return'🏗️ Province';if(r>=20)return'🏠 Territory';if(r>=14)return'🏡 District';if(r>=9)return'🌳 Settlement';if(r>=6)return'🌱 Outpost';return'🍃 Camp';}
function tierColor(r){if(r>=52)return'#fbbf24';if(r>=40)return'#a78bfa';if(r>=28)return'#60a5fa';if(r>=20)return'#34d399';if(r>=14)return'#f472b6';if(r>=9)return'#fb923c';if(r>=6)return'#a3e635';return'#86efac';}
const LAND_COLORS=['#3b82f6','#ef4444','#22c55e','#f59e0b','#8b5cf6','#ec4899','#06b6d4','#f97316','#14b8a6','#6366f1','#84cc16','#e11d48','#0ea5e9','#d946ef','#10b981','#f43f5e','#0284c7','#a855f7','#65a30d','#0891b2','#be123c','#7c3aed','#15803d','#b45309','#db2777'];
const LAND_NAMES=['Azure','Crimson','Verdant','Golden','Violet','Rose','Cyan','Ember','Teal','Indigo','Lime','Ruby','Sky','Magenta','Jade','Coral','Ocean','Amethyst','Olive','Aqua','Scarlet','Royal','Forest','Copper','Fuchsia'];
function landColor(login){const i=hash(login)%LAND_COLORS.length;return{hex:LAND_COLORS[i],name:LAND_NAMES[i]};}

// ═══════════════ Realistic Terrain ═══════════════
const GRID=2400,GW=GRID,GH=GRID;

function genGrid(seed){
  const g=new Uint8Array(GRID*GRID),nc=5+((seed*7)%3),rand=rng('terrain'+seed);
  for(let y=0;y<GH;y++)for(let x=0;x<GW;x++){
    const sx=x+seed*.1,sy=y+seed*.1;
    // Multi-octave elevation — 9 layers for HD detail
    let e=N.fbm(sx*.002,sy*.002,9,2.3,.47)*.35+N.fbm(sx*.006+20,sy*.006+20,7,2.2,.5)*.25+N.fbm(sx*.015+40,sy*.015+40,5,2.1,.53)*.18+N.fbm(sx*.04+60,sy*.04+60,4,2,.55)*.12+N.fbm(sx*.08+80,sy*.08+80,3,2.1,.5)*.1;
    // Continents
    for(let c=0;c<nc;c++){
      const cx=((seed*(c+1)*137+c*251)%(GW-160))+80,cy=((seed*(c+1)*311+c*173)%(GH-160))+80;
      const d=Math.hypot(x-cx,y-cy),r=55+((seed*(c+7)*89)%75);
      if(d<r){const f=1-d/r;e+=f*f*.45+(rand()*.06);}
    }
    // Mountain ridges
    const ridge=N.fbm(sx*.006+100,sy*.006+100,5,2.2,.52);
    if(ridge>.4)e+=ridge*.3;
    // Erosion channels
    const er=N.n2d(sx*.015,sy*.015);
    if(er>-.04&&er<.04&&e>.07)e-=.03;

    // Realistic thresholds — smooth transitions
    const sl=.05;
    if(e<sl)g[y*GW+x]=0;         // deep ocean
    else if(e<sl+.018)g[y*GW+x]=1; // mid ocean
    else if(e<sl+.038)g[y*GW+x]=2; // shallow/coastal
    else if(e<sl+.058)g[y*GW+x]=3; // beach
    else if(e<sl+.12)g[y*GW+x]=4;  // grassland
    else if(e<sl+.23)g[y*GW+x]=5;  // forest
    else if(e<sl+.40)g[y*GW+x]=6;  // hills
    else if(e<sl+.58)g[y*GW+x]=7;  // mountains
    else g[y*GW+x]=8;              // snow/ice
  }
  return g;
}

// Satellite-style realistic colors with 4-layer noise texture
function terrainRealistic(t,x,y,elev){
  // 4-layer noise for rich texture
  const n1=N.n2d(x*.12,y*.12)*14; // medium texture
  const n2=N.n2d(x*.06,y*.06)*8;  // fine texture
  const n3=N.n2d(x*.25,y*.25)*5;  // coarse variation
  const n4=N.n2d(x*.5,y*.5)*3;    // micro detail
  const tex=n1+n2+n3+n4;
  const moisture=N.n2d(x*.006+20,y*.006+20);
  const micro=n4;

  switch(t){
    case 0:{ // deep ocean — abyssal navy
      const r=10+tex*0.4|0,g=18+tex*0.35|0,b=48+tex*0.6+micro|0;
      return[Math.max(4,Math.min(40,r)),Math.max(8,Math.min(55,g)),Math.max(18,Math.min(100,b))];
    }
    case 1:{ // mid ocean — ocean blue
      const r=15+tex*0.35|0,g=32+tex*0.45|0,b=72+tex*0.55+micro|0;
      return[Math.max(6,Math.min(42,r)),Math.max(14,Math.min(70,g)),Math.max(32,Math.min(120,b))];
    }
    case 2:{ // shallow/coastal — turquoise reef
      const r=22+tex*0.25|0,g=58+tex*0.45+micro|0,b=105+tex*0.35|0;
      return[Math.max(8,Math.min(48,r)),Math.max(28,Math.min(100,g)),Math.max(60,Math.min(145,b))];
    }
    case 3:{ // beach/sand — warm tan
      const r=195+tex+micro|0,g=175+tex*0.7|0,b=140+tex*0.5|0;
      return[Math.max(170,Math.min(235,r)),Math.max(150,Math.min(210,g)),Math.max(115,Math.min(175,b))];
    }
    case 4:{ // grassland — moisture-driven greens
      const r=65+tex*0.55+moisture*18|0,g=118+tex*0.45+moisture*12+micro|0,b=48+tex*0.35+moisture*10|0;
      return[Math.max(48,Math.min(108,r)),Math.max(92,Math.min(162,g)),Math.max(28,Math.min(82,b))];
    }
    case 5:{ // forest — deep woodland
      const r=32+tex*0.35+micro|0,g=82+tex*0.45|0,b=25+tex*0.25|0;
      return[Math.max(20,Math.min(58,r)),Math.max(58,Math.min(110,g)),Math.max(12,Math.min(50,b))];
    }
    case 6:{ // hills — golden/olive
      const r=128+tex*0.55+micro|0,g=115+tex*0.45|0,b=72+tex*0.35|0;
      return[Math.max(105,Math.min(170,r)),Math.max(90,Math.min(150,g)),Math.max(48,Math.min(108,b))];
    }
    case 7:{ // mountains — granite rock
      const r=135+tex*0.45+micro|0,g=125+tex*0.45|0,b=115+tex*0.35|0;
      return[Math.max(115,Math.min(175,r)),Math.max(105,Math.min(160,g)),Math.max(95,Math.min(150,b))];
    }
    case 8:{ // snow — alpine white
      const r=228+tex*0.25+micro|0,g=235+tex*0.25|0,b=242+tex*0.18|0;
      return[Math.max(215,Math.min(250,r)),Math.max(222,Math.min(248,g)),Math.max(232,Math.min(252,b))];
    }
    default:return[75,125,55];
  }
}

function blend(a,b,f){return[Math.round(a[0]+(b[0]-a[0])*f),Math.round(a[1]+(b[1]-a[1])*f),Math.round(a[2]+(b[2]-a[2])*f)];}
function hex2rgb(h){return[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];}

function renderWorldHD(g,usersList){
  const c=document.createElement('canvas');c.width=W;c.height=H;
  const cx=c.getContext('2d');
  const img=cx.createImageData(W,H),d=img.data;

  // Phase 1: Realistic terrain with multi-scale noise texture
  for(let py=0;py<H;py++){
    for(let px=0;px<W;px++){
      const gx=px>>1,gy=py>>1,gx1=Math.min(gx+1,GW-1),gy1=Math.min(gy+1,GH-1);
      const t00=g[gy*GW+gx],t10=g[gy*GW+gx1],t01=g[gy1*GW+gx],t11=g[gy1*GW+gx1];
      const idx=(py*W+px)*4;

      if(t00===t10&&t00===t01&&t00===t11){
        const base=terrainRealistic(t00,px,py,0);
        d[idx]=base[0];d[idx+1]=base[1];d[idx+2]=base[2];d[idx+3]=255;
      }else{
        const fx=(px%2)/2,fy=(py%2)/2;
        const c00=terrainRealistic(t00,px,py,0),c10=terrainRealistic(t10,px,py,0);
        const c01=terrainRealistic(t01,px,py,0),c11=terrainRealistic(t11,px,py,0);
        const top=blend(c00,c10,fx),bot=blend(c01,c11,fx),fin=blend(top,bot,fy);
        d[idx]=fin[0];d[idx+1]=fin[1];d[idx+2]=fin[2];d[idx+3]=255;
      }
    }
  }

  // Phase 2: Territory tints
  const sorted=[...usersList].sort((a,b)=>b.stars-a.stars);
  for(const u of sorted){
    const cx2=u.x*HALF_CELL+1,cy2=u.y*HALF_CELL+1;
    const rPx=u.radius*HALF_CELL,rPx2=rPx*rPx;
    const landRgb=hex2rgb(u.landHex);
    const tintStrength=0.20;
    const minX=Math.max(0,Math.floor(cx2-rPx)),maxX=Math.min(W-1,Math.ceil(cx2+rPx));
    const minY=Math.max(0,Math.floor(cy2-rPx)),maxY=Math.min(H-1,Math.ceil(cy2+rPx));
    for(let py=minY;py<=maxY;py++){
      for(let px=minX;px<=maxX;px++){
        const dx=px-cx2,dy=py-cy2,dist2=dx*dx+dy*dy;
        if(dist2>rPx2)continue;
        const edgeFade=1-Math.sqrt(dist2)/rPx;
        const strength=tintStrength*(0.35+edgeFade*0.65);
        const idx=(py*W+px)*4;
        d[idx]=Math.min(255,Math.round(d[idx]*(1-strength)+landRgb[0]*strength));
        d[idx+1]=Math.min(255,Math.round(d[idx+1]*(1-strength)+landRgb[1]*strength));
        d[idx+2]=Math.min(255,Math.round(d[idx+2]*(1-strength)+landRgb[2]*strength));
      }
    }
  }
  cx.putImageData(img,0,0);

  // Phase 3: Territory borders
  for(const u of usersList){
    const cx2=u.x*HALF_CELL+1,cy2=u.y*HALF_CELL+1,rPx=u.radius*HALF_CELL;
    cx.strokeStyle=u.landHex+'88';cx.lineWidth=2;
    cx.beginPath();cx.arc(cx2,cy2,rPx,0,Math.PI*2);cx.stroke();
  }

  // Phase 4: Coastline wave foam
  for(let gy=0;gy<GH;gy++)for(let gx=0;gx<GW;gx++){
    const t=g[gy*GW+gx];
    if(t===2||t===3){
      const hasWaterNeighbor=(gx>0&&g[gy*GW+(gx-1)]<=2)||(gx<GW-1&&g[gy*GW+(gx+1)]<=2)||(gy>0&&g[(gy-1)*GW+gx]<=2)||(gy<GH-1&&g[(gy+1)*GW+gx]<=2);
      if(hasWaterNeighbor){
        const foam=Math.sin(gx*.4+gy*.3)*.03;
        if(foam>0){cx.fillStyle='rgba(255,255,255,'+foam+')';cx.fillRect(gx*2,gy*2,2,2);}
      }
    }
  }

  // Phase 5: World trees on land
  for(let gy=0;gy<GH;gy++)for(let gx=0;gx<GW;gx++){
    const t=g[gy*GW+gx];
    if(t>=4&&t<=6&&((gx*13+gy*7)%17)<2){
      const tx=gx*2+1,ty=gy*2;
      cx.fillStyle='#3d5a1e';cx.fillRect(tx-1,ty,2,3);
      cx.fillStyle=t===5?'#4a7a30':'#5a8a40';
      cx.beginPath();cx.arc(tx,ty-1,3,0,Math.PI*2);cx.fill();
    }
  }

  return c;
}

function findLand(g,cx,cy){
  for(let r=0;r<160;r++)for(let a=0;a<Math.PI*2;a+=.2){
    const x=Math.floor(cx+Math.cos(a)*r),y=Math.floor(cy+Math.sin(a)*r);
    if(x>=2&&x<GW-2&&y>=2&&y<GH-2&&g[y*GW+x]>=4)return{x,y};
  }
  return{x:Math.floor(cx),y:Math.floor(cy)};
}

// ═══════════════ Famous Developers ═══════════════
const FAMOUS=[
  {login:'torvalds',stars:285000,followers:220000,lang:'C'},{login:'yyx990803',stars:285000,followers:60000,lang:'TypeScript'},
  {login:'tj',stars:4500,followers:45000,lang:'JavaScript'},{login:'gaearon',stars:2500,followers:90000,lang:'JavaScript'},
  {login:'dhh',stars:1200,followers:22000,lang:'Ruby'},{login:'sindresorhus',stars:150000,followers:85000,lang:'JavaScript'},
  {login:'mitsuhiko',stars:1000,followers:12000,lang:'Python'},{login:'rauchg',stars:900,followers:18000,lang:'JavaScript'},
  {login:'Rich-Harris',stars:700,followers:15000,lang:'JavaScript'},{login:'kentcdodds',stars:650,followers:30000,lang:'JavaScript'},
  {login:'shiffman',stars:550,followers:40000,lang:'JavaScript'},{login:'developit',stars:500,followers:12000,lang:'JavaScript'},
  {login:'mattt',stars:500,followers:10000,lang:'Swift'},{login:'hakimel',stars:400,followers:8000,lang:'JavaScript'},
  {login:'simonw',stars:400,followers:15000,lang:'Python'},{login:'mojombo',stars:400,followers:25000,lang:'Ruby'},
  {login:'defunkt',stars:300,followers:40000,lang:'JavaScript'},{login:'antirez',stars:350,followers:20000,lang:'C'},
  {login:'tinydev',stars:20,followers:15,lang:'Python'},{login:'b0neskull',stars:35,followers:20,lang:'JavaScript'},
  {login:'codecrafter',stars:45,followers:30,lang:'TypeScript'},{login:'pixelpusher',stars:15,followers:25,lang:'CSS'},
  {login:'bytewizard',stars:30,followers:18,lang:'Rust'},{login:'syntaxSam',stars:40,followers:22,lang:'Go'},
  {login:'bitmage',stars:10,followers:8,lang:'Shell'},{login:'c0der',stars:5,followers:12,lang:'Lua'},
  {login:'nullptrdk',stars:25,followers:10,lang:'C++'},{login:'devnull42',stars:50,followers:40,lang:'Python'},
];

// ═══════════════ Camera ═══════════════
const cam={x:W/2,y:H/2,z:.5,tz:.5,vx:0,vy:0,minZ:.45,maxZ:7};
const mouse={sx:0,sy:0,down:false,lx:0,ly:0,ld:0,nt:0};
let grid=null,tImg=null,users=[],hov=-1,target=null,cProf=null;

// ═══════════════ World Builder ═══════════════
function buildWorld(prof,repos,ts){
  const seed=hash(prof.login);
  grid=genGrid(seed);users=[];
  const allUsers=[];
  addUserToList(allUsers,prof,repos,ts,GW/2,GH/2,true);
  for(const f of FAMOUS){
    if(f.login===prof.login)continue;
    const cx=((hash(f.login)*137+seed)%(GW-200))+100,cy=((hash(f.login)*311+seed*7)%(GH-200))+100;
    addUserToList(allUsers,{login:f.login,name:f.login,avatar_url:'https://github.com/'+f.login+'.png',bio:'',followers:f.followers||0,following:0},[],f.stars||0,cx,cy,false,f.lang);
  }
  const placed=[];
  for(const u of allUsers){
    const pos=findLand(grid,u._cx,u._cy);
    const r=territoryRadius(u.stars),lc=landColor(u.login);
    placed.push({x:pos.x,y:pos.y,login:u.login,name:u.name,avatar:u.avatar,bio:u.bio,repos:u.repos,stars:u.stars,followers:u.followers,radius:r,tier:tierName(r),tierColor:tierColor(r),landHex:lc.hex,landName:lc.name,lang:u.lang,url:u.url,isMain:u.isMain});
  }
  users=placed;tImg=renderWorldHD(grid,users);
  target=users[0];cam.tz=2.2;
  cProf={profile:prof,repos,totalStars:ts};updateProf(prof,repos,ts);
  try{localStorage.setItem('gwlast',prof.login);}catch(e){}
}
function addUserToList(list,prof,repos,ts,cx,cy,isMain,forcedLang){
  list.push({_cx:cx,_cy:cy,login:prof.login,name:prof.name||prof.login,avatar:prof.avatar_url||'https://github.com/'+prof.login+'.png',bio:prof.bio||'',repos:repos.length||0,stars:ts||0,followers:prof.followers||0,lang:forcedLang||(repos[0]?.primaryLanguage)||'default',url:'https://github.com/'+prof.login,isMain:!!isMain});
}

// ═══════════════ Render ═══════════════
function update(){
  if(!mouse.down){cam.vx*=.88;cam.vy*=.88;if(Math.abs(cam.vx)<.05)cam.vx=0;if(Math.abs(cam.vy)<.05)cam.vy=0;}
  cam.x+=cam.vx;cam.y+=cam.vy;cam.z+=(cam.tz-cam.z)*.07;
  if(target&&users.length){const tx=target.x*HALF_CELL,tz=target.y*HALF_CELL;cam.x+=(tx-cam.x)*.06;cam.y+=(tz-cam.y)*.06;if(Math.abs(cam.x-tx)<1.5&&Math.abs(cam.y-tz)<1.5)target=null;}
  cam.x=Math.max(0,Math.min(W,cam.x));cam.y=Math.max(0,Math.min(H,cam.y));
  hov=-1;if(!users.length)return;
  const W2=canvas.width/(window.devicePixelRatio||1),H2=canvas.height/(window.devicePixelRatio||1);
  const mx=(mouse.sx-W2/2)/cam.z+cam.x,my=(mouse.sy-H2/2)/cam.z+cam.y;let bd=Infinity;
  for(let i=0;i<users.length;i++){const u=users[i];const d=Math.hypot(u.x*HALF_CELL-mx,u.y*HALF_CELL-my);if(d<u.radius*HALF_CELL*.9&&d<bd){bd=d;hov=i;}}
}

function render(){
  const dpr=window.devicePixelRatio||1,W2=canvas.width/dpr,H2=canvas.height/dpr,z=cam.z,t=performance.now()*.001;
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.fillStyle='#0a1628';ctx.fillRect(0,0,W2,H2);
  if(!tImg)return;
  const vw=W2/z,vh=H2/z,vx=cam.x-vw/2,vy=cam.y-vh/2;
  const sx=Math.max(0,vx),sy=Math.max(0,vy),sw=Math.min(W-sx,vx+vw-sx),sh=Math.min(H-sy,vy+vh-sy);
  if(sw>0&&sh>0){ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.drawImage(tImg,sx,sy,sw,sh,(sx-vx)*z,(sy-vy)*z,sw*z,sh*z);}

  for(let i=0;i<users.length;i++){
    const u=users[i],ux=(u.x*HALF_CELL-vx)*z+HALF_CELL*z,uy=(u.y*HALF_CELL-vy)*z+HALF_CELL*z;
    if(ux<-120||ux>W2+120||uy<-120||uy>H2+120)continue;
    const hovered=hov===i,rPx=u.radius*HALF_CELL,screenR=rPx*z;

    if(hovered){
      ctx.strokeStyle=u.landHex;ctx.lineWidth=Math.max(2,z*1.8);
      ctx.shadowColor=u.landHex;ctx.shadowBlur=14*z;
      ctx.beginPath();ctx.arc(ux,uy,screenR,0,Math.PI*2);ctx.stroke();
      ctx.shadowBlur=0;
      ctx.strokeStyle='rgba(255,255,255,.35)';ctx.lineWidth=Math.max(1,z*.7);
      ctx.beginPath();ctx.arc(ux,uy,screenR*.93,0,Math.PI*2);ctx.stroke();
    }else if(z>.3||u.isMain){
      ctx.strokeStyle=u.landHex+'55';ctx.lineWidth=Math.max(.5,z*.4);
      ctx.beginPath();ctx.arc(ux,uy,screenR,0,Math.PI*2);ctx.stroke();
    }

    const mr=Math.max(4,z*3),pulse=hovered?1+Math.sin(t*4)*.12:1;
    const grd=ctx.createRadialGradient(ux,uy,0,ux,uy,mr*2.5*pulse);
    grd.addColorStop(0,u.landHex+'50');grd.addColorStop(1,'transparent');
    ctx.fillStyle=grd;ctx.beginPath();ctx.arc(ux,uy,mr*2.5*pulse,0,Math.PI*2);ctx.fill();
    ctx.fillStyle=hovered?u.landHex:'#fff';ctx.beginPath();ctx.arc(ux,uy,mr*pulse,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle=u.landHex;ctx.lineWidth=Math.max(1,z*.4);ctx.beginPath();ctx.arc(ux,uy,mr*pulse,0,Math.PI*2);ctx.stroke();

    if(z>.4||u.isMain||hovered){
      const fs=Math.max(9,13-u.name.length*.2);
      ctx.font=(hovered?'bold ':'')+fs+'px Inter,sans-serif';ctx.textAlign='center';ctx.textBaseline='top';
      ctx.fillStyle='rgba(0,0,0,.35)';ctx.fillText(u.name,ux+1,uy+mr*2.5*pulse+2);
      ctx.fillStyle=hovered?u.landHex:'#e2e8f0';ctx.fillText(u.name,ux,uy+mr*2.5*pulse+1);
      if(u.stars>0&&(z>.55||u.isMain||hovered)){
        ctx.font='bold '+Math.max(7,fs*.6)+'px Inter,sans-serif';ctx.textAlign='center';
        ctx.fillStyle='#fbbf24';ctx.fillText('⭐'+fmt(u.stars),ux,uy+mr*2.5*pulse+fs+4);
      }
    }
  }
  drawMM();
}

function drawMM(){
  const M=mm.width;mctx.fillStyle='#0a1628';mctx.fillRect(0,0,M,M);
  if(!tImg)return;const sc=M/Math.max(W,H);
  mctx.drawImage(tImg,0,0,W,H,0,0,W*sc,H*sc);
  for(const u of users){mctx.fillStyle=u.landHex;mctx.beginPath();mctx.arc(u.x*HALF_CELL*sc,u.y*HALF_CELL*sc,u.radius*HALF_CELL*sc*.3,0,Math.PI*2);mctx.fill();}
  const z=cam.z,vw=canvas.width/(window.devicePixelRatio||1)/z,vh=canvas.height/(window.devicePixelRatio||1)/z;
  mctx.strokeStyle='#fbbf24';mctx.lineWidth=2;mctx.strokeRect((cam.x-vw/2)*sc,(cam.y-vh/2)*sc,vw*sc,vh*sc);
}

// ═══════════════ Profile ═══════════════
const LC={JavaScript:'#f0c000',TypeScript:'#3178c6',Python:'#3572A5',Rust:'#dea584',Go:'#00ADD8',Java:'#b07219','C++':'#f34b7d',C:'#555',"C#":'#178600',Ruby:'#701516',PHP:'#4F5D95',Swift:'#F05138',Kotlin:'#A97BFF',Dart:'#00B4AB',Shell:'#89e051',HTML:'#e34c26',CSS:'#563d7c',Vue:'#41b883',Svelte:'#ff3e00',Scala:'#c22d40',Elixir:'#6e4a7e',Haskell:'#5e5086',Lua:'#000080',R:'#198CE7',Julia:'#a270ba',Zig:'#ec915c',default:'#555'};
function lc(l){return LC[l]||LC.default;}
function updateProf(prof,repos,ts){
  const r=territoryRadius(ts);$('pa').src=prof.avatar_url;$('pn').textContent=prof.name||prof.login;
  $('pb').textContent=(prof.bio||'')+' · '+tierName(r)+' · '+landColor(prof.login).name+' Land';
  $('pr').textContent=repos.length;$('pst').textContent=fmt(ts);$('pf').textContent=fmt(prof.followers);$('pfg').textContent=fmt(prof.following);
  const lm={};for(const r2 of repos){const l=r2.primaryLanguage||'Other';lm[l]=(lm[l]||0)+1;}
  const ls=Object.entries(lm).sort((a,b)=>b[1]-a[1]).slice(0,8),total=ls.reduce((s,x)=>s+x[1],0);
  $('pl').innerHTML=ls.map(([l,c])=>{const p=Math.round(c/total*100);return'<div class="lbr"><span class="ln">'+l+'</span><div class="lf"><div style="width:'+p+'%;background:'+lc(l)+'"></div></div><span class="lp">'+p+'%</span></div>';}).join('');
  $('prl').innerHTML=repos.slice(0,10).map(r2=>'<div class="ri" onclick="window.open(\''+r2.url+'\',\'_blank\')"><span class="rn">'+r2.name+'</span><span class="rd">'+(r2.description||'')+'</span><span class="rs">⭐'+r2.stars+'</span></div>').join('');
}

// ═══════════════ API ═══════════════
async function fetchUser(u){
  const h={Accept:'application/vnd.github.v3+json'};const t=localStorage.getItem('gwtoken');if(t)h.Authorization='Bearer '+t;
  const pRes=await fetch('https://api.github.com/users/'+u,{headers:h});if(!pRes.ok)throw pRes.status;
  const p=await pRes.json();let all=[];
  for(let pg=1;pg<=3;pg++){const rRes=await fetch('https://api.github.com/users/'+u+'/repos?per_page=100&page='+pg+'&sort=stars',{headers:h});if(!rRes.ok)break;const r=await rRes.json();all.push(...r);if(r.length<100)break;}
  const repos=all.map(x=>({name:x.name,description:x.description,url:x.html_url,stars:x.stargazers_count,forks:x.forks_count,language:x.language,primaryLanguage:x.language,topics:x.topics||[],isFork:x.fork}));
  return{profile:{login:p.login,name:p.name,avatar_url:p.avatar_url,bio:p.bio,followers:p.followers,following:p.following,public_repos:p.public_repos},repos,totalStars:repos.reduce((s,x)=>s+x.stars,0)};
}
function getC(u){try{const x=localStorage.getItem('gwfinal_'+u);if(!x)return null;const e=JSON.parse(x);if(Date.now()-e.t>864e5){localStorage.removeItem('gwfinal_'+u);return null}return e.d;}catch(e){return null}}
function setC(u,d){try{localStorage.setItem('gwfinal_'+u,JSON.stringify({d,t:Date.now()}));}catch(e){}}
function off(u){return{profile:{login:u,name:u,avatar_url:'https://github.com/'+u+'.png',bio:'',followers:0,following:0},repos:[],totalStars:0};}

async function go(username){
  if(!username)return;err.style.display='none';loader.style.display='flex';lt.textContent='Mapping '+username+'...';
  try{let d;const c=getC(username);if(c){d=c;await sleep(100);}else{try{d=await Promise.race([fetchUser(username),timeout(12000)]);setC(username,d);}catch(e){d=off(username);}}
    buildWorld(d.profile,d.repos,d.totalStars);const r=territoryRadius(d.totalStars);
    hud.style.display='flex';$('ha').src=d.profile.avatar_url;$('hn').textContent=d.profile.name||d.profile.login;
    $('hb').textContent=tierName(r)+' · '+landColor(d.profile.login).name+' Land';
    $('hr').textContent=d.repos.length;$('hst').textContent=fmt(d.totalStars);$('hf').textContent=fmt(d.profile.followers);
    mm.style.display='block';zl.style.display='block';hint.style.opacity='1';
    // Enable profile link now that user is loaded
    const pl=$('profileLink');if(pl){pl.classList.remove('disabled');}
    try{history.replaceState({},'','?user='+username);}catch(e){}
  }catch(e){err.textContent=e===404?'User not found':'Network error — try again';err.style.display='block';}
  loader.style.display='none';
}

async function searchUsers(q){
  const ql=q.toLowerCase();
  try{const h={Accept:'application/vnd.github.v3+json'};const t=localStorage.getItem('gwtoken');if(t)h.Authorization='Bearer '+t;const r=await fetch('https://api.github.com/search/users?q='+encodeURIComponent(q)+'+type:user&per_page=6&sort=followers',{headers:h});if(r.ok){const d=await r.json();if(d.items&&d.items.length){sd(d.items.slice(0,6));return;}}}catch(e){}
  const m=FAMOUS.filter(x=>x.login.toLowerCase().includes(ql)).slice(0,6).map(u=>({login:u.login,avatar_url:'https://github.com/'+u.login+'.png'}));
  if(m.length)sd(m);else sdd.classList.remove('open');
}
function sd(list){sdd.innerHTML=list.map(u=>'<div class="dr" data-u="'+u.login+'"><img src="'+u.avatar_url+'"><span>'+u.login+'</span></div>').join('');sdd.classList.add('open');}
function sleep(ms){return new Promise(r=>setTimeout(r,ms));}
function timeout(ms){return new Promise((_,r)=>setTimeout(()=>r(new Error('timeout')),ms));}

// ═══════════════ Pages ═══════════════
function showPage(n){document.querySelectorAll('.page').forEach(p=>p.classList.remove('active'));const page=$('p-'+n);if(page)page.classList.add('active');document.querySelectorAll('.sb-link').forEach(l=>l.classList.remove('active'));const link=document.querySelector('.sb-link[data-p="'+n+'"]');if(link)link.classList.add('active');}
document.querySelectorAll('.sb-link[data-p]').forEach(l=>{l.addEventListener('click',e=>{e.preventDefault();showPage(l.dataset.p);});});
menuBtn.addEventListener('click',()=>{sb.classList.toggle('closed');menuBtn.textContent=sb.classList.contains('closed')?'☰':'✕';});

// ═══════════════ Mouse ═══════════════
canvas.addEventListener('mousedown',e=>{mouse.down=true;mouse.lx=e.clientX;mouse.ly=e.clientY;$('ca').classList.add('panning');});
canvas.addEventListener('mousemove',e=>{const r=canvas.getBoundingClientRect();mouse.sx=e.clientX-r.left;mouse.sy=e.clientY-r.top;if(mouse.down){cam.vx=-(e.clientX-mouse.lx)/cam.z*.5;cam.vy=-(e.clientY-mouse.ly)/cam.z*.5;cam.x-=cam.vx;cam.y-=cam.vy;mouse.lx=e.clientX;mouse.ly=e.clientY;}if(hov>=0&&users[hov]){const u=users[hov];tt.innerHTML='<h4>'+u.tier.split(' ')[0]+' '+u.name+'</h4><p>@'+u.login+' · ⭐'+fmt(u.stars)+' · 👥'+fmt(u.followers)+'</p><span class="tt-rarity" style="background:'+u.landHex+'20;color:'+u.landHex+'">'+u.tier+' · '+u.landName+' Land</span>';tt.style.left=e.clientX+'px';tt.style.top=e.clientY+'px';tt.style.display='block';}else{tt.style.display='none';}});
const up=()=>{mouse.down=false;$('ca').classList.remove('panning');};
canvas.addEventListener('mouseup',up);canvas.addEventListener('mouseleave',up);
canvas.addEventListener('wheel',e=>{e.preventDefault();cam.tz=Math.max(cam.minZ,Math.min(cam.maxZ,cam.tz-e.deltaY*.0015));},{passive:false});
canvas.addEventListener('dblclick',()=>{if(hov>=0&&users[hov]&&users[hov].url)window.open(users[hov].url,'_blank');});

// ═══════════════ Touch ═══════════════
canvas.addEventListener('touchstart',e=>{if(e.touches.length===1){e.preventDefault();mouse.down=true;mouse.lx=e.touches[0].clientX;mouse.ly=e.touches[0].clientY;mouse.nt=1;}else if(e.touches.length===2){mouse.nt=2;mouse.ld=Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY);}},{passive:false});
canvas.addEventListener('touchmove',e=>{e.preventDefault();if(e.touches.length===1&&mouse.nt===1){cam.x-=(e.touches[0].clientX-mouse.lx)/cam.z;cam.y-=(e.touches[0].clientY-mouse.ly)/cam.z;mouse.lx=e.touches[0].clientX;mouse.ly=e.touches[0].clientY;}else if(e.touches.length===2&&mouse.nt===2){const d=Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY);cam.tz=Math.max(cam.minZ,Math.min(cam.maxZ,cam.tz*(mouse.ld/d)));mouse.ld=d;}},{passive:false});
canvas.addEventListener('touchend',e=>{if(mouse.nt===1&&hov>=0&&users[hov]&&users[hov].url){window.open(users[hov].url,'_blank');}mouse.down=false;mouse.nt=0;});

// ═══════════════ Search UI ═══════════════
let dt;sinp.addEventListener('input',()=>{clearTimeout(dt);const q=sinp.value.trim();if(q.length<2){sdd.classList.remove('open');return;}dt=setTimeout(()=>searchUsers(q),250);});
sinp.addEventListener('focus',()=>{const q=sinp.value.trim();if(q.length>=2)searchUsers(q);});
sinp.addEventListener('blur',()=>setTimeout(()=>sdd.classList.remove('open'),200));
sinp.addEventListener('keydown',e=>{if(e.key==='Enter'){sdd.classList.remove('open');go(sinp.value.trim());}});
sbtn.addEventListener('click',()=>{sdd.classList.remove('open');go(sinp.value.trim());});
sdd.addEventListener('click',e=>{const d=e.target.closest('.dr');if(d){sinp.value=d.dataset.u;sdd.classList.remove('open');go(d.dataset.u);}});

// ═══════════════ HUD + KB ═══════════════
let ht;document.addEventListener('mousemove',()=>{if(users.length){hint.style.opacity='1';zl.style.display='block';const z=cam.z;zl.textContent=z<.3?'🌍 Galaxy':z<.6?'🗺️ World':z<1.5?'🏞️ Region':z<3?'🏙️ Local':'🔍 Close-up';clearTimeout(ht);ht=setTimeout(()=>{hint.style.opacity='.12';zl.style.display='none';},3500);}});
document.addEventListener('keydown',e=>{if(document.activeElement===sinp)return;if(e.key==='+'||e.key==='='){cam.tz=Math.min(cam.maxZ,cam.tz*1.3);}if(e.key==='-'){cam.tz=Math.max(cam.minZ,cam.tz*.7);}if(e.key==='0'){cam.tz=cam.minZ;target=users[0]||null;}if(e.key==='r'){const u=FAMOUS[Math.floor(Math.random()*FAMOUS.length)].login;sinp.value=u;go(u);}});

// ═══════════════ Resize + Init ═══════════════
function resize(){const dpr=window.devicePixelRatio||1;const r=canvas.parentElement.getBoundingClientRect();if(canvas.width!==r.width*dpr||canvas.height!==r.height*dpr){canvas.width=r.width*dpr;canvas.height=r.height*dpr;canvas.style.width=r.width+'px';canvas.style.height=r.height+'px';}}
function init(){
  resize();window.addEventListener('resize',resize);
  const uu=new URLSearchParams(location.search).get('user');
  if(uu){sinp.value=uu;go(uu);}
  else{const last=localStorage.getItem('gwlast');if(last){sinp.value=last;go(last);}}
  (function L(){try{resize();update();render();}catch(e){console.error('Frame:',e);}requestAnimationFrame(L);})();
}
init();
