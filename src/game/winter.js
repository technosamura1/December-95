const clamp=(x,lo=0,hi=1)=>Math.max(lo,Math.min(hi,x));
const er=t=>t<=0?0:t>=1?1:t*t*(3-2*t);

export function createWinterFronts(options, uniforms, random=Math.random){
 // Dynamic weather regimes: snowDensity, groundFog, crosswindMps, gustStrength, gripMult, tempOffset, label
 const regimes=[
  {snow:.04,fog:.04,wind:.24,gust:.10,grip:1.00,temp:-3,label:'Ясно · мороз'},
  {snow:.46,fog:.18,wind:.78,gust:.34,grip:.96,temp:-1,label:'Лёгкий снег'},
  {snow:.18,fog:1.08,wind:.32,gust:.15,grip:.92,temp:-2,label:'Морозный туман'},
  {snow:1.18,fog:.48,wind:1.85,gust:.78,grip:.87,temp:0,label:'Снегопад'},
  {snow:1.82,fog:1.02,wind:5.75,gust:1.95,grip:.77,temp:-5,label:'Метель'}
 ];
 const profiles={clear:0,light:1,fog:2,snow:3,blizzard:4};
 const toArr=r=>[r.snow,r.fog,r.wind,r.gust,r.grip,r.temp];
 // Snow has its own schedule (snowFreq from 1.9). Fog & wind continue during clear spells.
 let phase=0,period=72,initial=true;
 function snowfall(dt){
  const duty=(options.snowFreq??80)/100;
  phase+=dt;
  if(phase>=period){initial=false;phase-=period;period=62+random()*36}
  if(duty<=0)return 0;
  if(duty>=1)return 1;
  const end=period*duty;
  const edge=Math.min(3.6,end*.32,(period-end)*.38);
  const rise=initial?1:er(phase/edge),fall=er((end-phase)/edge);
  return rise*fall;
 }
 let idx=1,nextIdx=3,from=toArr(regimes[1]),to=toArr(regimes[3]),time=0,span=36,sign=1;
 const air=from.slice();let drift=0;
 const fixed=regimes.map(toArr);
 const state={storm:0,label:regimes[1].label,grip:.96,tempOff:-1,changed:null};
 function advance(dt,terrain,clock){
  const rate=clamp((options.snowRate||100)/100,.3,2.5);
  const amt=clamp((options.snowAmt??100)/100,0,2);
  state.changed=null;
  // Fixed weather pauses the automatic schedule. Its wind still gusts in real time.
  const preset=Object.hasOwn(profiles,options.weatherMode)?profiles[options.weatherMode]:null;
  let activeIdx=preset,flakes=1,fogWeight=preset===2?1:0;
  if(preset===null){
   time+=dt*(.7+.3*rate);
   if(time>span){
    time-=span;span=30+random()*20;
    from=to.slice();
    idx=nextIdx;
    const pool=[0,1,2,3,4].filter(k=>k!==idx);
    nextIdx=pool[Math.floor(random()*pool.length)];
    if((nextIdx===4||nextIdx===3)&&random()<.65)sign=-sign;
    to=toArr(regimes[nextIdx]);to[2]*=sign;
   }
   const w=er((time/span-.22)/.78);
   for(let j=0;j<air.length;j++)air[j]=from[j]+w*(to[j]-from[j]);
   activeIdx=w>.58?nextIdx:idx;
   fogWeight=(idx===2?1-w:0)+(nextIdx===2?w:0);
   flakes=snowfall(dt);
  }else{
   for(let j=0;j<air.length;j++)air[j]=fixed[preset][j];
   if(preset===0||preset===2)flakes=0;
  }
  if(amt===0)flakes=0;
  const effLabel=flakes<.06&&activeIdx!==2?regimes[0].label:regimes[activeIdx].label;
  if(state.label!==effLabel){
   state.label=effLabel;
   state.changed=effLabel;
  }
  state.grip=air[4]+(1-air[4])*(1-flakes)*(activeIdx===2?0:.35);
  state.tempOff=air[5];
  const squall=er((Math.sin(clock*.33)+.46*Math.sin(clock*.73)-.12)/1.07)*clamp((Math.abs(air[2])-1.2)*.35);
  // Two overlapping wind bands vary sight distance without random frame flicker.
  const front=er((Math.abs(air[2])-1.9)/3.65)*flakes*Math.min(1,amt);
  const surge=er(.5+.32*Math.sin(clock*.58)+.23*Math.sin(clock*1.19+.7));
  state.storm=front*(.57+.26*surge+.17*squall);
  if(uniforms.storm)uniforms.storm.value=state.storm;
  const gust=Math.sin(clock*.91)+.47*Math.sin(clock*1.67)+Math.sign(air[2])*squall*1.65;
  let wind=uniforms.driftWind.value;
  wind.x=(wind.x+dt*(air[2]+air[3]*gust))%44;
  wind.y=(wind.y+dt*(-.14+air[3]*.45*Math.sin(clock*.46)))%44;
  uniforms.snowFall.value+=dt*rate;
  const velocity=air[2]+air[3]*gust;
  drift+=dt*velocity*1.36;
  const spindrift=clamp((Math.abs(velocity)-.16)*.19+.12*terrain+.38*state.storm)*clamp(amt,0,1.5)*flakes;
  const groundFog=air[1]*.87+terrain*.24-.04;
  const fogScale=.38+.62*(flakes+(1-flakes)*fogWeight);
  uniforms.flurry.value=clamp(groundFog*fogScale+squall*flakes*.39+.16*state.storm,0,1.28);
  uniforms.winter.value.set(velocity,spindrift,drift,1-clamp(uniforms.flurry.value*.96));
  const freqFactor=.75+.25*rate;
  return flakes*clamp((air[0]*(.9+terrain*.16)+gust*air[3]*.055+squall*.42)*freqFactor,.18,1.95);
 }
 advance.state=state;
 advance.reset=()=>{
  phase=0;period=72;initial=true;
  idx=1;nextIdx=3;from=toArr(regimes[1]);to=toArr(regimes[3]);
  for(let j=0;j<air.length;j++)air[j]=from[j];
  time=0;span=36;sign=1;drift=0;state.storm=0;
  if(uniforms.storm)uniforms.storm.value=0;
  state.label=regimes[1].label;state.grip=.96;state.tempOff=-1;state.changed=null;
 };
 return advance;
}
