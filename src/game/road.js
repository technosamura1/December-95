const er = t => t<=0 ? 0 : t>=1 ? 1 : t*t*(3-2*t);

// Северный тракт. Coordinates are in metres, positive station numbers lead north.
export function createRoad(seed){
 const chunks=new Map(),segCache=new Map();
 // Named towns form a directed ring with a second, cross-country connection.
 // Store the leg on the chunk, never in the preview cursor. A fork can be re-entered.
 const cities=[
  {name:'Невск',quarter:'Московский проспект',sites:['market','wash'],roads:['field','forest'],accent:0xb45b43},
  {name:'Ладожск',quarter:'Старый порт',sites:['yard','wheels'],roads:['bridge','village'],accent:0x267481},
  {name:'Рудный',quarter:'Заводская слобода',sites:['power','yard'],roads:['works','bend'],accent:0x9d5033},
  {name:'Сосновск',quarter:'Еловая аллея',sites:['wash','body'],roads:['forest','bend'],accent:0x416456},
  {name:'Приморск',quarter:'Вокзальная площадь',sites:['market','power'],roads:['village','field'],accent:0x475786}
 ];
 const sites={market:'Авторынок',wash:'Автомойка',yard:'Разборка',wheels:'Шиномонтаж',power:'Моторная СТО',body:'Кузовная СТО',barn:'Старая машина'};
 const finds=[
  ['Дом лесника','За зелёной калиткой','А 095 АА'],
  ['Лодочная станция','Рядом с лодкой на берегу','Р 078 МР'],
  ['Старая котельная','У кирпичной трубы','К 333 ТТ'],
  ['Пионерлагерь','Под аркой со звездой','С 007 СС'],
  ['Забытый полустанок','У старого семафора','В 555 ОР']
 ];
 function routeStep(i,prev){
  if(!i)return {city:0,to:0,phase:0,span:20,site:'',find:-1};
  const old=prev.route;
  const phase=(old.phase+1)%old.span;
  const city=phase===0?old.to:old.city;
  const to=prev.fork?(prev.fork.chosen<0?prev.fork.leftCity:prev.fork.rightCity):old.to;
  const span=phase===0?19+Math.floor(hash(i+139,curBranchSeed)*3):old.span;
  const secret=phase>=10&&phase<=12&&phase===10+Math.floor(hash(i-phase+771,seed)*3);
  const site=phase===2||phase===3?cities[city].sites[phase-2]:secret?'barn':'';
  return {city,to,phase,span,site,find:secret?to:-1};
 }
 function visit(info,station,x){
  const u=station-info.i*120,side=info.stopSide,d=(x-info.anchorStart)*side;
  if(!info.route?.site||u<35||u>80||d<8.5||d>17.15)return null;
  return {site:info.route.site,city:info.route.city,find:info.route.find,
    x:info.anchorStart+side*12.2,side};
 }
 let maxGen=-1,minGen=0;
 let curMacro=0,curRemain=1,curAnchor=0,curBranchSeed=seed|0,chunksSinceRest=0,chunksSinceGorge=0;
 let curBlockFirst=0,curBlockLen=1,curBlockKind='rest',curBlockLabel='Стоянка · Север';
 function hash(id,s=curBranchSeed){
  let a=(id|0)^(s|0);
  a=Math.imul(a^a>>>16,2146121005);
  a=Math.imul(a^a>>>15,2221713035);
  return ((a^a>>>16)>>>0)/4294967296
 }
 function random(id){return hash(id,seed)}
 function pick(a,key,s=curBranchSeed){return a[Math.floor(hash(key,s)*a.length)]}
 const names={
  village:['Заречье','Липки','Ольховка','Сосницы','Устье','Лесное','Шапки','Лужки','Межозёрье','Поречье','Снегири','Каменка','Осиново','Зимовье'],
  town:['Северный проспект','Ладожск','Белогорск','Светлогорск','Реченск','Невск','Озёрный','Приозёрск','Мирный','Квартал-4'],
  forest:['Еловый бор','Сосняк','Чёрная падь','Карельский лес','Дальний лес','Таёжный тракт'],
  field:['Белые поля','Низина','Снежная равнина','Сенокосы','Дальние поля'],
  bridge:['р. Вьюн','р. Сестра','р. Охта','р. Рощинка','р. Волчья'],
  bend:['Волчьи петли','Змейка','Крутой лог','Лесные дуги'],
  rail:['Разъезд'],
  express:['Октябрьская линия','Северная ветка'],
  stop:['АЗС · 24 часа','Придорожная АЗС'],
  works:['Промзона · ТЭЦ-4','Северная ТЭЦ','Заводской проезд','Комбинат'],
  tunnel:['Тоннель Сосновый','Тоннель Северный','Каменский тоннель'],
  rest:['Стоянка · Еловый бор','Паркинг · Перевал','Стоянка · Обочина','Паркинг · Север','Стоянка · У скал','Паркинг · Лесной карман'],
  gorge:['Мост над ущельем','Скальный перевал','Чёртово ущелье','Гранитный каньон','Мост · Обрыв'],
  fork:['Развилка']
 };
 const destLabels={
  town:'ГОРОД',works:'ПРОМЗОНА',field:'ПОЛЯ',forest:'ЛЕСНАЯ ТРАССА',
  bend:'СЕРПАНТИН',village:'ПРИГОРОД',bridge:'ЧЕРЕЗ РЕКУ',gorge:'УЩЕЛЬЕ',rest:'СТОЯНКА',stop:'АЗС 24Ч'
 };
 const startThemes=['field','forest','field','bend','gorge','forest'];
 const startTheme=startThemes[Math.floor(hash(777,seed)*startThemes.length)];
 const startRestLabels={
  gorge:'Стоянка · Перед ущельем',forest:'Паркинг · Еловый бор',bend:'Стоянка · Перевал',
  town:'Паркинг · Окраина',field:'Стоянка · Белые поля',works:'Паркинг · Промзона'
 };
 const macroOrder=['field','forest','bend','field','forest','gorge','field','forest','village','field','forest','town','bend','field','forest','works'];
 const defaultWidth={town:5.95,works:5.55,field:5.15,forest:4.65,bend:4.55,village:4.9,bridge:5.05,gorge:5.05,rest:5.2,rail:5.15,express:5.25,stop:5.25,tunnel:5.2,fork:5.2};

 function makeSurface(i,kind,bSeed){
  const r1=hash(i*31+701,bSeed),r2=hash(i*31+702,bSeed),r3=hash(i*31+703,bSeed);
  if(['stop','rest','tunnel','rail','fork'].includes(kind))return {type:'sand',start:8,end:112,lane:0,rutAmt:.12};
  if(kind==='bend')return r1<.55?{type:'sand',start:18,end:98,lane:0,rutAmt:.25}:{type:'ice',start:26+r2*30,end:58+r2*30,lane:r3<.5?-1:1,rutAmt:.35};
  if(kind==='bridge'||kind==='gorge')return r1<.42?{type:'ice',start:22,end:92,lane:0,rutAmt:.18}:{type:'sand',start:14,end:104,lane:0,rutAmt:.14};
  if(kind==='forest'||kind==='field'||kind==='village'){
   if(r1<.34)return {type:'ice',start:24+r2*38,end:54+r2*38,lane:r3<.33?0:(r3<.66?-1:1),rutAmt:.42};
   if(r1<.68)return {type:'rut',start:8,end:112,lane:0,rutAmt:.92};
   if(r1<.86)return {type:'sand',start:20+r2*26,end:62+r2*26,lane:0,rutAmt:.22};
   return {type:'asphalt',start:0,end:0,lane:0,rutAmt:.35};
  }
  if(r1<.32)return {type:'sand',start:16+r2*30,end:66+r2*30,lane:0,rutAmt:.18};
  if(r1<.48)return {type:'ice',start:28+r2*32,end:56+r2*32,lane:r3<.5?-1:1,rutAmt:.22};
  if(r1<.66)return {type:'rut',start:14,end:104,lane:0,rutAmt:.72};
  return {type:'asphalt',start:0,end:0,lane:0,rutAmt:.25};
 }

 function pickNextBlock(i,bSeed,prevKind){
  if(chunksSinceRest>=8 && !['fork','stop','tunnel','bridge','gorge'].includes(prevKind) && hash(i*61+313,bSeed)<.42){
   return {kind:'rest',len:1};
  }
  if(chunksSinceGorge>=8 && !['fork','stop','tunnel','bridge','town','works'].includes(prevKind) && hash(i*47+811,bSeed)<.48){
   return {kind:'gorge',len:hash(i*47+812,bSeed)<.6?2:1};
  }
  curMacro=(curMacro+1)%macroOrder.length;
  let kind=macroOrder[curMacro];
  const r=hash(i*53+909,bSeed);
  if(kind==='forest'&&r<.13)kind='bridge';
  else if(kind==='forest'&&r>.91)kind='tunnel';
  else if(kind==='field'&&r<.10)kind='rail';
  else if(kind==='field'&&r>.92)kind='express';
  else if(kind==='town')kind='village';
  let len=kind==='gorge'?(r<.6?2:1):kind==='town'?(r<.35?2:1):kind==='works'?1:kind==='forest'?2+(r<.65?1:0):kind==='field'?2+(r<.6?1:0):kind==='bend'?2:kind==='express'?2:kind==='village'?1:1;
  return {kind,len};
 }

 function buildChunk(i){
  const prev=chunks.get(i-1);
  if(i<0){
   const bSeed=seed^(i*7919);
   const backKind=startTheme==='gorge'?'forest':startTheme==='bend'?'forest':startTheme;
   const info={i,kind:backKind,label:pick(names[backKind]||names.forest,i*17+3,bSeed),first:-4,part:0,len:4,roadHalf:defaultWidth[backKind]||5.1,lampStep:backKind==='town'?20:backKind==='works'?28:0,cross:false,busStop:false,stopSide:-1,theme:startTheme,
    anchorStart:0,anchorEnd:0,prevKind:backKind,nextKind:'rest',branchSeed:bSeed,surface:makeSurface(i,backKind,bSeed),fork:null,quiet:backKind==='forest'||backKind==='field'};
   chunks.set(i,info);return info;
  }
  const route=routeStep(i,prev),phase=route.phase,city=cities[route.city];
  const forced=route.site?'rest':phase===1?'town':phase===4?['town','works','works','village','town'][route.city]:
   phase===5?'fork':phase===6?cities[route.to].roads[prev.fork.chosen<0?0:1]:
   phase%7===0?'stop':null;
  if(i===0){
   curBlockKind='rest';curBlockLen=1;curBlockFirst=0;curRemain=1;
   curMacro=Math.max(0,macroOrder.indexOf(startTheme));
   curBlockLabel=startRestLabels[startTheme]||names.rest[0];
   curAnchor=0;chunksSinceRest=0;chunksSinceGorge=startTheme==='gorge'?0:2;
  }else if(forced){
   curBlockFirst=i;curBlockLen=curRemain=1;curBlockKind=forced;
   curBlockLabel=phase===1?city.name:phase===4?city.quarter:route.site==='barn'?'':route.site?city.name+' · '+sites[route.site]:pick(names[forced]||names.forest,i*17,curBranchSeed);
  }else if(curRemain<=0){
   const prevKind=prev?prev.kind:'rest';
   const nxt=pickNextBlock(i,curBranchSeed,prevKind);
   curBlockKind=nxt.kind;curBlockLen=nxt.len;curBlockFirst=i;curRemain=nxt.len;
   let lbl=pick(names[curBlockKind]||names.forest,i*71+53,curBranchSeed);
   if(curBlockKind==='rail')lbl+=' № '+(3+Math.floor(hash(i*71+98,curBranchSeed)*87));
   curBlockLabel=lbl;
  }
  const part=curBlockLen-curRemain;
  curRemain--;
  const kind=curBlockKind;
  if(kind==='rest')chunksSinceRest=0; else chunksSinceRest++;
  if(kind==='gorge')chunksSinceGorge=0; else chunksSinceGorge++;

  const aStart=prev?prev.anchorEnd:0;
  const fixedKinds=['tunnel','stop','rest','works','express','rail','fork','gorge'];
  const rW=hash(i*41+17,curBranchSeed);
  let roadHalf=(defaultWidth[kind]||5.1)+(rW-.5)*(kind==='town'?1.1:kind==='forest'?.55:.4);
  if(fixedKinds.includes(kind))roadHalf=Math.max(5.05,Math.min(5.75,roadHalf));

  let aEnd=aStart;
  let fork=null;
  if(kind==='fork'){
   const leftCity=(route.city+1)%cities.length,rightCity=(route.city+2)%cities.length;
   const leftDest=cities[leftCity].roads[0],rightDest=cities[rightCity].roads[1];
   const leftSeed=(curBranchSeed*1664525+1013904223+(i*37+1))|0;
   const rightSeed=(curBranchSeed*22695477+1+(i*73+2))|0;
   const defSide=aStart>26?-1:aStart<-26?1:(hash(i*19+5,curBranchSeed)<.5?-1:1);
   fork={
    leftDest,rightDest,leftCity,rightCity,
    leftLabel:cities[leftCity].name.toUpperCase(),rightLabel:cities[rightCity].name.toUpperCase(),
    leftSeed,rightSeed,
    chosen:defSide,committed:false,announced:false
   };
   aEnd=aStart+defSide*22;
  }else if(fixedKinds.includes(kind)||kind==='bridge'){
   aEnd=aStart;
  }else{
   const drift=(hash(i*67+29,curBranchSeed)-.5)*(kind==='town'?10:kind==='bend'?26:18);
   const pull=Math.abs(aStart)>42?-Math.sign(aStart)*12:0;
   aEnd=aStart+drift+pull;
   if(Math.abs(aEnd-aStart)>16)aEnd=aStart+Math.sign(aEnd-aStart)*16;
  }

  const lampStep=kind==='town'?(18+Math.floor(hash(i*23+3,curBranchSeed)*7)):
   kind==='works'?(30+Math.floor(hash(i*23+4,curBranchSeed)*8)):
   kind==='village'?64:0;
  const cross=['town','works','village'].includes(kind)&&part===0&&hash(i*29+11,curBranchSeed)<.42;
  const busStop=['town','village','works'].includes(kind)&&!cross&&hash(i*37+88,curBranchSeed)<.22;
  const stopSide=route.site&&route.site!=='barn'?((route.city+phase)%2===0?-1:1):hash(i*1039+1+61151,curBranchSeed)<.65?-1:1;
  const quiet=(kind==='forest'||kind==='field'||kind==='bend')&&lampStep===0;

  const restTheme=i===0?startTheme:(prev?prev.kind:'forest');
  const info={
   i,kind,route,label:curBlockLabel,first:curBlockFirst,part,len:curBlockLen,
   roadHalf,lampStep,cross,busStop,stopSide,quiet,theme:restTheme,
   anchorStart:aStart,anchorEnd:aEnd,
   prevKind:prev?prev.kind:'town',nextKind:kind,
   prevForkGhost:(prev&&prev.fork)?{x:prev.anchorStart-(prev.fork.chosen||1)*22,side:-(prev.fork.chosen||1)}:null,
   branchSeed:curBranchSeed,
   surface:makeSurface(i,kind,curBranchSeed),
   fork
  };
  if(prev)prev.nextKind=kind;
  chunks.set(i,info);
  curAnchor=aEnd;
  return info;
 }

 function ensure(i){
  if(i<minGen){
   for(let j=minGen-1;j>=i;j--)buildChunk(j);
   minGen=i;
  }
  while(maxGen<i+4){
   maxGen++;
   buildChunk(maxGen);
  }
  // Keep the small route records (including actual fork choices) for a return trip.
  // Meshes are streamed separately. The segment spline cache is capped in segment().
  return chunks.get(i);
 }
 ensure(4);

 function district(i){return ensure(i)}
 const area=i=>ensure(i).kind;

 function commitFork(i,side){
  const info=ensure(i);
  if(!info||!info.fork)return false;
  side=side<0?-1:1;
  if(info.fork.committed&&info.fork.chosen===side)return false;
  const changed=info.fork.chosen!==side||!info.fork.committed;
  info.fork.chosen=side;
  info.fork.committed=true;
  info.anchorEnd=info.anchorStart+side*22;
  for(let j=i+1;j<=maxGen;j++){chunks.delete(j);segCache.delete(j)}
  segCache.delete(i);
  station=NaN;
  maxGen=i;
  curBranchSeed=side<0?info.fork.leftSeed:info.fork.rightSeed;
  curMacro=(side<0?info.fork.leftCity:info.fork.rightCity)*3;
  curRemain=0;curAnchor=info.anchorEnd;
  chunksSinceRest=2;chunksSinceGorge=5;
  ensure(i+5);
  return changed;
 }

 // Fixed fuel stops at leg offsets 0, 7 and 14 survive fork regeneration.
 function findNearestStop(fromIdx){
  for(let j=Math.max(0,fromIdx);;j++)if(ensure(j).kind==='stop')return j;
 }
 function ensureGasStationAhead(fromIdx){return findNearestStop(fromIdx+1)}
 // The reserve warning always looks forward. A tow or a map lookup can use either direction.
 function closestStop(st,offset=34){
  const current=Math.max(0,Math.floor(st/120));
  let best=findNearestStop(current);
  for(let i=current-1;i>=0&&st-(i*120+offset)<Math.abs(best*120+offset-st);i--){
   if(ensure(i).kind==='stop'){best=i;break}
  }
  return best;
 }

 function forkBranchX(i,v,side){
  const info=ensure(i),a=info.anchorStart;
  const t=er((v-16)/104);
  return a+side*22*t;
 }

 function segment(i){
  const cached=segCache.get(i);
  if(cached)return cached;
  const info=ensure(i),kind=info.kind,a=info.anchorStart,b=info.anchorEnd;
  const key=i*91+111123,dir=hash(key,info.branchSeed)<.5?1:-1;
  let points=[[0,a,0],[120,b,0]];
  if(kind==='fork'){
   const s=info.fork.chosen||1;
   points=[[0,a,0],[16,a,0],[120,a+s*22,0]];
  }else if(['rail','express','tunnel','stop','rest','works','bridge','gorge'].includes(kind)){
   points=[[0,a,0],[120,a,0]];
  }else if(kind==='bend'||(kind==='forest'&&i>1&&hash(key+3,info.branchSeed)<.48)){
   let amp=dir*(11+hash(key+5,info.branchSeed)*5.5);
   let d=(b-a)*.25; if(Math.abs(d+amp)>15.5)amp=Math.sign(amp)*15.5-d;
   points=[[0,a,0],[34,a+d+amp,0],[86,b-d-amp,0],[120,b,0]];
  }else{
   let amp=kind==='town'?3.5:kind==='village'?7.5:kind==='field'?10:15;
   let pivot=50+hash(key+5,info.branchSeed)*20;
   points.splice(1,0,[pivot,(a+b)*.5+dir*amp*(.5+hash(key+2,info.branchSeed)*.55),(b-a)/100]);
  }
  if(segCache.size>48)segCache.delete(segCache.keys().next().value);
  segCache.set(i,points);
  return points;
 }

 function center(s){
  const i=Math.floor(s/120),v=s-i*120,info=ensure(i);
  if(info.kind==='fork')return info.anchorStart+(info.fork.chosen||1)*22*er((v-16)/104);
  const pts=segment(i);let j=1;
  while(pts[j][0]<v&&j<pts.length-1)j++;
  let [x,a,u]=pts[j-1],[y,b,w]=pts[j],t=(v-x)/(y-x);
  return a+(b-a)*er(t)+(y-x)*t*(1-t)*(u*(1-t)-w*t);
 }

 function roadHalf(s){
  const i=Math.floor(s/120),v=s-i*120,info=ensure(i);
  const cur=info.roadHalf;
  if(info.kind==='fork'){
   if(v<22){const prev=ensure(i-1).roadHalf;return prev+(cur-prev)*er((v+22)/44)}
   return cur;
  }
  if(v<22){const prevInfo=ensure(i-1),prev=prevInfo.roadHalf;return prev+(cur-prev)*er(prevInfo.kind==='fork'?v/22:(v+22)/44)}
  if(v>98){const nextInfo=ensure(i+1);return cur+(nextInfo.roadHalf-cur)*er((v-98)/44)}
  return cur;
 }

 // The mesh builder, tyres and traffic sample the same station repeatedly.
 // One exact key per route. Never round wheel positions or retain an old fork.
 let station=NaN, incline=0, widthFactor=0;
 function slope(s){
  if(s!==station){
   incline=center(s+.35)/.7-center(s-.35)/.7;
   station=s;
   widthFactor=0;
  }
  return incline;
 }
 function stretch(s){
  if(s!==station || !widthFactor)widthFactor=Math.hypot(1,slope(s));
  return widthFactor;
 }
 const lane=(s,dir=1)=>center(s)+Math.min(2.75,roadHalf(s)*.5)*dir*stretch(s);

 function ice(i){
  const sf=ensure(i).surface;
  return {at:sf.type==='ice'?(sf.start+sf.end)*.5:-25,lane:sf.lane*2.57};
 }

 function surfaceInfo(x,s,half=roadHalf(s),axis,scale){
  const i=Math.floor(s/120),v=s-i*120,info=ensure(i);
  let d;
  if(info.kind==='fork'){
   const dL=x-forkBranchX(i,v,-1),dR=x-forkBranchX(i,v,1);
   d=Math.abs(dL)<Math.abs(dR)?dL:dR;
  }else{
   d=(x-(axis??center(s)))/(scale??stretch(s));
  }
  const absD=Math.abs(d);
  if(info.kind==='rest'&&v>=10&&v<=104&&d*info.stopSide>half-1&&d*info.stopSide<19.6){
   return {mu:.76,kind:'sand',rutPull:0,iceVis:0,sandVis:.28,rutVis:0};
  }
  if(info.kind==='stop'&&v>=12&&v<=104&&d*info.stopSide>half-1&&d*info.stopSide<19.5){
   return {mu:.76,kind:'sand',rutPull:0,iceVis:0,sandVis:.45,rutVis:0};
  }
  if(info.cross&&Math.abs(v-60)<5.5&&absD<22){
   return {mu:.68,kind:'asphalt',rutPull:0,iceVis:0,sandVis:.2,rutVis:.1};
  }
  if(absD>half+.55)return {mu:.37,kind:'snow',rutPull:0,iceVis:0,sandVis:0,rutVis:0};
  const sf=info.surface,inZone=v>=sf.start&&v<=sf.end;
  const edgeFade=inZone?er(Math.min(v-sf.start,sf.end-v)/5):0;
  let iceVis=0,sandVis=0,rutVis=sf.rutAmt||.25;
  if(sf.type==='ice'&&inZone){
   const laneMatch=sf.lane===0?1:(1-er((Math.abs(d-sf.lane*(half*.5))-1.4)/1.2));
   iceVis=edgeFade*laneMatch;
  }
  if(sf.type==='sand'&&inZone){
   sandVis=edgeFade*(1-er((absD-half+.6)/1.2));
  }
  if(sf.type==='rut'&&inZone){
   rutVis=Math.max(rutVis,edgeFade*.95);
  }
  let mu=.62;
  let kind='asphalt';
  let rutPull=0;
  if(sandVis>.35){
   mu=.82;kind='sand';
  }else if(iceVis>.35){
   mu=.25;kind='ice';
  }else{
   const laneMid=half*.5;
   const trackOffset=Math.abs(absD-laneMid);
   const inTrack=Math.abs(trackOffset-.78)<.48;
   mu=inTrack?.71:.58;
   if(rutVis>.55&&absD<half-.4){
    kind='rut';
    const nearestLane=d>=0?laneMid:-laneMid;
    const err=nearestLane-d;
    rutPull=Math.tanh(err*1.35)*rutVis*(Math.abs(err)<1.15?.85:.45);
   }
  }
  return {mu,kind,rutPull,iceVis,sandVis,rutVis};
 }

 function grip(x,s,w){
  const sf=surfaceInfo(x,s);
  if(w){w.kind=sf.kind;w.distance=s;w.rut=sf.kind==='rut'?sf.rutVis*(sf.mu>.65?1:.15):0}
  return sf.mu;
 }

 const flat=['express','tunnel','works','stop','rest','fork'];
 const bankReduction={village:1.8,town:2.05,field:1.15,rail:2.05};
 function elevation(x,s,half){
  const i=Math.floor(s/120),info=ensure(i),k=info.kind,d=Math.abs(x),local=s-120*i,edge=Math.min(local,120-local),fade=er(edge/13);
  if(flat.includes(k))return 0;
  if(info.cross&&Math.abs(local-60)<10)return 0;
  const shoulder=(half??roadHalf(s))+2.25;
  if(k==='gorge'){
   const inDrop=info.part===0?er((local-3)/17):1;
   const outDrop=info.part===info.len-1?er((117-local)/17):1;
   const gMask=inDrop*outDrop;
   const wallDrop=er((d-shoulder-.15)/2.9);
   const waterFlat=er((d-shoulder-4.2)/5.5);
   const cragNoise=(.95*Math.sin(s*.19+x*.27)+.65*Math.cos(s*.37-x*.41))*(1-waterFlat);
   return -gMask*wallDrop*(22.0-cragNoise*1.6*(1-waterFlat));
  }
  const ditch=er((d-shoulder)/4.3)*(1-er((d-shoulder-4.55)/4.5)),river=k==='bridge'?er((edge-2)/15):0;
  const depth=2.05-fade*(bankReduction[k]||0);
  let seam=1;
  if(local<15&&flat.includes(info.prevKind))seam*=er(local/15);
  if(120-local<15&&flat.includes(info.nextKind))seam*=er((120-local)/15);
  let rise=k==='rail'?(.24*(1-er((Math.abs(local-60)-1)/3.8))):0;
  const fieldRoll=k==='field'?1.45*er((d-shoulder-5.5)/13)*(.58*Math.sin(s*.048+x*.052)+.42*Math.cos(s*.087-x*.038)):0;
  return (rise+fieldRoll+(-depth*ditch+.35*er((d-shoulder-6.5)/5)*Math.sin(s*.26+x)*(1-fade*(['rail','town'].includes(k)?1:0)))*(1-river)-river*4.6*er((d-shoulder-.2)/.32))*seam;
 }

 function weather(s){
  const i=Math.floor(s/120),u=s/120-i,at=j=>.13+.46*hash(j+2375,ensure(j).branchSeed)+({field:.38,rail:.1,bridge:.3,gorge:.42,forest:.22,bend:.18,rest:.16}[area(j)]||0);
  const current=at(i);
  return current+(at(i+1)-current)*er((u-.57)/.43);
 }

 return{
  random,area,district,center,slope,stretch,lane,ice,grip,surfaceInfo,roadHalf,cities,sites,finds,visit,
  forkBranchX,commitFork,ensureGasStationAhead,findNearestStop,closestStop,
  elevation,height:(x,s)=>elevation((x-center(s))/stretch(s),s),weather
 };
}
