shader_type spatial;
render_mode unshaded,cull_disabled,fog_disabled;

uniform float highway;
uniform float clock;
uniform float wreck;
uniform sampler2D road : repeat_enable, filter_linear_mipmap;
uniform sampler2D noiseTex : repeat_enable, filter_linear_mipmap;
uniform sampler2D asphaltTex : repeat_enable, filter_linear_mipmap;
uniform sampler2D asphaltNor : repeat_enable, filter_linear_mipmap;
uniform sampler2D snowTex : repeat_enable, filter_linear_mipmap;
uniform sampler2D snowNor : repeat_enable, filter_linear_mipmap;
uniform sampler2D facadeTex : repeat_enable, filter_linear_mipmap;
uniform sampler2D propTex : repeat_enable, filter_linear_mipmap;
uniform sampler2D woodTex : repeat_enable, filter_linear_mipmap;
uniform sampler2D metalTex : repeat_enable, filter_linear_mipmap;
uniform sampler2D cliffTex : repeat_enable, filter_linear_mipmap;
varying float visibility;

varying vec3 pos;
varying vec3 n;
varying vec3 col;



varying float kind;
varying vec2 pavement;


#include "res://winter.gdshaderinc"

float d95GGX(vec3 N,vec3 V,vec3 L,float rough){
 vec3 H=normalize(V+L);
 float ndh=max(dot(N,H),0.);
 float ndl=max(dot(N,L),0.);
 float ndv=max(dot(N,V),0.001);
 float a2=rough*rough;a2=a2*a2;
 float denom=ndh*ndh*(a2-1.)+1.;
 float D=a2/(3.14159265*denom*denom+1e-4);
 float k=(rough+1.)*(rough+1.)*.125;
 float G=(ndl/(ndl*(1.-k)+k))*(ndv/(ndv*(1.-k)+k));
 return clamp((D*G)/(4.*ndv*ndl+0.02),0.,12.)*ndl;
}
float d95Fresnel(float ndv,float f0){
 return f0+(1.-f0)*pow(clamp(1.-ndv,0.,1.),5.);
}
vec3 d95ACES(vec3 x){
 return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);
}
void vertex(){
 pos=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;
 n=normalize(MODEL_NORMAL_MATRIX*NORMAL);
 col=COLOR.rgb;
 kind=UV2.x>4.5?5.:round(INSTANCE_CUSTOM.r*16.);
 pavement=UV; visibility=1.;
}
void fragment(){
 if(visibility<1.&&fract(52.982*fract(dot(FRAGCOORD.xy,vec2(.06711056,.00583715))))>visibility)discard;
 vec3 N=normalize(n),V=normalize(CAMERA_POSITION_WORLD-pos);
 vec3 p=pos;
 if(p.z< -968. && p.z> -1072. && p.x> -15.7 && p.y>.92 && p.x<6.)discard;
 vec2 d=p.xz-car.xy;
 vec3 dir=normalize(CAMERA_POSITION_WORLD-vec3(car.x,0.,car.y));
 float along=dot(vec3(d.x,p.y-wreck*(bodyY-.63),d.y),dir);
 float radius=length(vec3(d.x,p.y-bodyY+.63,d.y)-dir*along);
 bool tree=highway>.5&&kind>5.5&&kind<6.5;
 if((kind<4.5||tree||highway>.5&&kind>8.5)&&along>2.75&&p.y>bodyY+.5){
   float cut=2.3+along*.085;
   if(velvet>.5&&highway>.5&&night.x<.5){
     vec3 lane=vec3(d.x,p.y-bodyY,d.y)-dir*along;
     vec3 sight=vec3(car.z,0.,car.w);
     sight-=dir*dot(dir,sight);
     float progress=clamp(dot(lane,sight)/max(.1,dot(sight,sight)),0.,12.);
     float limit=length(lane-sight*progress);
     if(limit<cut+.8+progress*.085)discard;
   }
   if(radius<cut*(1.-.42*velvet*night.x))discard;
 }
 if(wreck>.5&&along>-.6&&(tree||kind<.5&&along>1.3)&&radius<3.55+along*.12)discard;
 vec2 st=(p.xz+p.y*vec2(.735,.912));
 vec3 fine=texture(noiseTex,st*.064).rgb-.5;
 float a=texture(noiseTex,st*.008).r-.5;
 float b=texture(noiseTex,st*.002).g-.5;
 vec3 base=col;
 float ice=0.,sandMask=0.;
 if(kind>4.5&&kind<5.5){
   vec2 uv=vec2(.5)+vec2(p.x,-p.z)/1024.+fine.xy*.0001+a*.00009;
   vec3 marks=texture(road,uv).rgb;
   // High-resolution crisp asphalt & snow maps with real bump-mapped micro-relief!
   vec2 roadUV=(highway>.5?pavement:p.xz)*vec2(.22,.22);
   vec2 snowUV=(highway>.5?pavement:p.xz)*vec2(.14,.14);
   vec3 aspSamp=texture(asphaltTex,roadUV).rgb;
   vec3 snwSamp=texture(snowTex,snowUV).rgb;
   float aspLum=dot(aspSamp,vec3(.3,.55,.15));
   float snwLum=dot(snwSamp,vec3(.3,.55,.15));
   float snowBankMask=smoothstep(.66,.88,marks.r);
   if(highway>.5){
     float x=abs(pavement.x+.07*fine.y+.12*a);
     float rutAmt=clamp(col.b,0.,1.);
     float rut=abs(abs(x-2.57+.095*sin(pavement.y*.29))-.81);
     float slush=smoothstep(.08,.38,rut);
     float centerSlush=smoothstep(.62,.08,x)*(.42+.58*snwLum);
     float snow=smoothstep(4.88,6.38,x+.76*b+.30*fine.g);
     snowBankMask=snow;
     // Real granular asphalt with tar cracks + wheel ruts + worn dashed paint
     float asphalt=mix(.24,.64,aspLum)+.06*b+.04*a;
     float wear=smoothstep(.16,.52,aspLum);
     float centerLine=smoothstep(.105,.060,x)*step(mod(pavement.y,10.),4.)*(.52+.48*wear);
     float edgeLine=smoothstep(.098,.050,abs(x-5.06))*(.50+.50*wear);
     float paint=clamp(centerLine+edgeLine,0.,1.)*(1.-snow*.85);
     float rutShade=mix(.10,.26,rutAmt);
     float snowShade=mix(.78,1.06,snwLum)-.07*smoothstep(5.3,6.9,x)*(.5-fine.b);
     float value=mix(asphalt*(1.-.26*rutAmt*(1.-slush))+rutShade*slush+centerSlush*.18,snowShade,snow)+paint*(.64+.18*wear);
     value*=1.-.52*(1.-smoothstep(.0,.88,abs(x-7.45)));
     value*=1.-.26*smoothstep(8.,14.,x);
     // Fresh powder catches in the ruts last. Keep the centre line readable.
     float fill=storm*(1.-night.x)*(.23+.53*slush+.24*snwLum);
     value=mix(value,max(value,snowShade),fill*(1.-paint*.85)*.66);
     snowBankMask=max(snowBankMask,fill*.73);
     marks=vec3(value);
     float icePatch=clamp(col.r,0.,1.)*(1.-snow);
     sandMask=clamp(col.g,0.,1.)*(1.-snow);
     marks.b+=(.055+.058*(1.-slush)+.62*icePatch)*(1.-.85*sandMask);
   }
   // Real Poly Haven PBR normal maps + photographic asphalt & snow micro-relief!
   vec3 aspN=texture(asphaltNor,roadUV).rgb*2.-1.;
   vec3 snwN=texture(snowNor,snowUV).rgb*2.-1.;
   vec3 pbrN=mix(aspN,snwN,snowBankMask);
   float bumpStr=mix(.54,.44,snowBankMask)*(1.-clamp(marks.b-marks.r,0.,1.)*.65);
   N=normalize(N+vec3(pbrN.x*bumpStr,0.,pbrN.y*bumpStr));
   ice=max(0.,marks.b-marks.r);
   vec3 texTint=mix(aspSamp*1.75,snwSamp*1.16,snowBankMask);
   base=mix(vec3(marks.r),marks.r*texTint,.74)+vec3(a*.05+b*.04)+ice*vec3(.025,.14,.35);
   if(snowBankMask>.05)base=mix(base,base*vec3(.92,.97,1.08),snowBankMask*.42);
   if(sandMask>.01){
     vec3 sandCol=vec3(.58,.43,.25)*(.72+.58*aspLum+.20*a);
     base=mix(base,sandCol,sandMask*.70);
   }
   float fore=dot(d,car.zw),side=dot(d,vec2(-car.w,car.z));
   float sh=length(max(vec2(abs(side)-.76,abs(fore)-1.96),0.));
   float shCore=1.-smoothstep(0.,.32,sh);
   float shSoft=1.-smoothstep(.05,.92,sh);
   float shH=1.-smoothstep(.65,2.8,bodyY-p.y);
   base*=1.-(.56*shCore+.35*shSoft)*shH;
 }else if(kind<.5){
   // Cohesive Poly Haven PBR triplanar routing: weathered wood, galvanized/rusty metal, precast concrete + snow caps!
   vec2 pUV=abs(N.y)>.6?p.xz*.28:vec2(dot(p.xz,vec2(N.z,-N.x)),p.y)*.30;
   float isWood=smoothstep(.035,.15,base.r-base.b)*smoothstep(.10,.32,base.r)*smoothstep(.96,.68,base.g/max(base.r,.01));
   float isMetal=smoothstep(-.02,.08,base.b-base.r)*(1.-isWood)*(smoothstep(.16,.55,base.b)+smoothstep(.28,.08,dot(base,vec3(.33)))*.7);
   vec3 cSamp=texture(propTex,pUV).rgb;
   vec3 wSamp=texture(woodTex,pUV*1.15).rgb;
   vec3 mSamp=texture(metalTex,pUV*1.08).rgb;
   vec3 pSamp=mix(mix(cSamp,mSamp,clamp(isMetal,0.,1.)),wSamp,clamp(isWood,0.,1.));
   float pLum=dot(pSamp,vec3(.33));
   float pLx=dot(texture(propTex,pUV+vec2(.007,0.)).rgb,vec3(.33));
   float pLy=dot(texture(propTex,pUV+vec2(0.,.007)).rgb,vec3(.33));
   N=normalize(N+vec3((pLum-pLx)*.34,(pLum-pLy)*.34,(pLum-pLx)*.22));
   float gndAO=.72+.28*smoothstep(0.,1.5,p.y);
   float isWall=1.-abs(N.y);
   float wallU=dot(p.xz,vec2(N.z,-N.x));
   float corr=sin(wallU*18.)*.06*isWall*isMetal;
   float dirtBase=smoothstep(1.30,.04,p.y)*(.20+.10*fine.g);
   base=mix(base*(.58+.92*pLum+corr),base*pSamp*1.78,.58)*(1.-dirtBase)*gndAO;
   // Tactile winter snow accumulation on roofs, guardrails, barriers, fences & ledges
   float snowCap=smoothstep(.54,.84,N.y+.22*fine.g)*smoothstep(.22,1.1,p.y)*(1.-smoothstep(.76,.95,dot(base,vec3(.33))));
   vec3 rimeTex=texture(snowTex,p.xz*.18).rgb;
   base=mix(base,rimeTex*.76,snowCap*.72);
 }
 // Expressive night chiaroscuro: deep indigo hemisphere, crisp moonlight key & cool rim light
 vec3 moonDir=normalize(vec3(.34,.86,-.48));
 float moonN=dot(N,moonDir);
 float moonKey=max(0.,moonN);
 float moonWrap=smoothstep(-.35,.85,moonN);
 float hemi=.5+.5*N.y;
 float rimLight=pow(1.-max(dot(V,N),0.),3.2)*smoothstep(-.15,.65,N.y);
 vec3 cold=mix(vec3(.032,.054,.112),vec3(.082,.132,.222),hemi)
          +vec3(.115,.168,.245)*(moonKey*.76+moonWrap*.24)
          +vec3(.048,.078,.125)*rimLight;
 cold*=vec3(.78,.829,.895)+vec3(.08,.104,.15)*winter.w;
 if(highway>.5){
   cold*=vec3(.367,.449,.602)*(.77+.17*winter.w+.12*night.z);
   cold+=vec3(.009,.012,.016)*smoothstep(.52,1.,N.y);
   if(kind<.5||tree)cold+=vec3(.04,.07,.112)*max(0.,dot(N,normalize(vec3(-.45,.41,.76))))*smoothstep(1.,6.,p.y);
   float sunVis=sunset*(1.-night.x);
   if(sunVis>.001){
     vec3 sunDir=normalize(vec3(-.72,.15+.14*sunVis,-.67));
     float sunDot=max(0.,dot(N,sunDir));
     float sunWrap=smoothstep(-.25,.85,dot(N,sunDir));
     vec3 crimson=mix(vec3(.34,.045,.10),vec3(.78,.16,.075),sunVis);
     vec3 duskAmb=mix(vec3(.07,.035,.085),vec3(.24,.068,.078),sunVis);
     cold+=duskAmb*(.45+.55*max(0.,N.y))*sunVis;
     cold+=crimson*(sunDot*.78+sunWrap*.22)*sunVis*(1.-.42*flurry);
   }
 }
 if(velvet>.5){
  float key=dot(N,normalize(vec3(.78,.48,.29)));
  cold+=vec3(.072,.054,.032)*smoothstep(.1,.8,key);
  if(kind>4.5&&kind<5.5){
    float bank=highway>.5?smoothstep(5.,7.6,abs(pavement.x)):smoothstep(.69,.92,base.r);
    cold+=vec3(.1,.08,.055)*bank;
  }
 }
 vec3 bmwLight=beams(p);
 float headMask=smoothstep(.004,.72,bmwLight.g-bmwLight.r*.39);
 
 vec3 direct=bmwLight*(kind>4.5?1.:.68)+salute*(.19+max(0.,N.y));
 if(kind>4.5&&kind<5.5){
   for(int i=0;i<3;i++){
    vec2 off=p.xz-traffic[i].xy;
    float Z=dot(off,traffic[i].zw);
    float X=abs(dot(off,vec2(-traffic[i].w,traffic[i].z)));
    float body=length(max(vec2(X-.7,abs(Z)-dimensions[i]+.36),0.)); Z-=sign(Z)*(dimensions[i]-2.13);
    base*=.33+.67*smoothstep(0.,.54,body);
    float crossingBeam=smoothstep(1.85,2.55,Z)*(1.-smoothstep(3.2,12.5,Z))*(1.-smoothstep(.12,.64,X/max(Z,.01)))*1.12;
    direct+=vec3(1.,.78,.42)*crossingBeam;headMask=max(headMask,crossingBeam*.92);
    float tPool=1.-smoothstep(.2,1.65,length(vec2(X-.6,Z+2.2)));
    float tStreak=smoothstep(1.8,2.5,-Z)*(1.-smoothstep(2.6,7.2,-Z))*(1.-smoothstep(.08,.56,abs(X-.6)));
    direct+=vec3(.76,.032,.012)*tPool+vec3(.62,.024,.010)*tStreak*(.55+.45*fine.g);
   }
 }
 float shine=0.,specStreet=0.,streetFog=0.;vec3 fogLight=vec3(0.);
 vec2 viewDir=normalize(V.xz+vec2(.0001));
 for(int i=0;i<9;i++){
   vec3 delta=lights[i].xyz-p;
   float d2=dot(delta,delta);
   if(d2>171.)continue;
   vec3 L=delta*inversesqrt(.01+d2);
   float l=lights[i].w*max(0.,1.-d2*.0071);
   l*=l/(1.+.036*d2)*(.19+.81*max(dot(N,L),0.));
   l*=1.-smoothstep(0.,4.,-delta.y);
   vec3 hue=lights[i].w<0.?mix(vec3(.47,.884,1.),vec3(.97,.93,.85),velvet):mix(vec3(1.,.395,.107),vec3(.96,.56,.218),velvet);
   direct+=hue*l;
   if(delta.y>.0){
      vec3 rayDist=delta-V*clamp(dot(delta,V),0.,13.);
      float r=dot(rayDist,rayDist);
      float beam=abs(lights[i].w)*max(0.,1.-r*.036)/(1.65+.57*r)*smoothstep(0.,1.6,delta.y);
      streetFog+=beam;fogLight+=hue*beam;
      if(kind>4.5&&kind<5.5){
        vec2 mirror=delta.xz+V.xz*delta.y/max(.2,V.y);
        float crossLine=dot(mirror,vec2(-viewDir.y,viewDir.x))+fine.x*.48;
        float fall=dot(mirror,viewDir);
        specStreet+=abs(lights[i].w)*max(0.,1.-d2/164.)/(1.+crossLine*crossLine*2.4+fall*fall*.13);
      }
   }
   shine+=pow(max(0.,dot(reflect(-V,N),L)),26.)*l;
 }
 if(abs(siren.w)>.01){
  vec3 sd=siren.xyz-p;float sd2=dot(sd,sd);
  if(sd2<960.){
   vec3 sL=sd*inversesqrt(.01+sd2);
   float sl=abs(siren.w)*max(0.,1.-sd2/960.);
   sl=sl*sl/(1.+.022*sd2)*(.26+.74*max(dot(N,sL),0.));
   vec3 sHue=siren.w>0.?vec3(.14,.48,1.):vec3(1.,.10,.08);
   direct+=sHue*sl*2.15;
   vec3 sRay=sd-V*clamp(dot(sd,V),0.,26.);
   float sr=dot(sRay,sRay);
   float sBeam=abs(siren.w)*max(0.,1.-sr*.015)/(1.35+.30*sr);
   streetFog+=sBeam*.85;fogLight+=sHue*sBeam*1.55;
   if(kind>4.5&&kind<5.5){
    vec2 sm=sd.xz+V.xz*sd.y/max(.2,V.y);
    float sc=dot(sm,vec2(-viewDir.y,viewDir.x))+fine.x*.48;
    float sf2=dot(sm,viewDir);
    direct+=sHue*abs(siren.w)*max(0.,1.-sd2/420.)*.28/(1.+sc*sc*2.2+sf2*sf2*.12);
   }
  }
 }
 if(beacon.w>.01){
  vec3 bd=beacon.xyz-p;float bd2=dot(bd,bd);
  if(bd2<625.){
   vec3 bL=bd*inversesqrt(.01+bd2);
   float bl=beacon.w*max(0.,1.-bd2/625.);
   bl=bl*bl/(1.+.024*bd2)*(.24+.76*max(dot(N,bL),0.));
   vec3 bHue=vec3(1.,.48,.05);
   direct+=bHue*bl*1.90;
   vec3 bRay=bd-V*clamp(dot(bd,V),0.,19.);
   float br=dot(bRay,bRay);
   float bBeam=beacon.w*max(0.,1.-br*.020)/(1.45+.36*br);
   streetFog+=bBeam*.75;fogLight+=bHue*bBeam*1.38;
  }
 }
 vec3 rgb=base*(cold+direct);
  if(kind>4.5&&kind<5.5&&p.y>-.6){
   float lane=highway>.5?1.-smoothstep(5.,6.28,abs(pavement.x)):1.-smoothstep(.5,.92,base.r);
   float ahead=dot(d,car.zw);
   float across=dot(d,vec2(-car.w,car.z));
   float tails=abs(abs(across)-.63);
   float sheen=clamp((.58+ice*1.85+.48*fine.y+.38*b+.38*a)*(1.-.74*sandMask),.06,1.38);
   float melt=lane*sheen;
   float mirror=melt*(.92+.76*fine.g);
   float iceGlaze=ice*lane*smoothstep(.04,.60,bmwLight.r+bmwLight.g+specStreet*.68);
   rgb+=vec3(.052,.084,.142)*melt*(.42+ice*1.52)+vec3(.24,.35,.50)*iceGlaze*(.62+fine.r*.78);
   float sp1=texture(noiseTex,st*.92+V.xz*.015).r;
   float sp2=texture(noiseTex,st*1.47-V.xz*.022).b;
   float snowSparkle=(1.-lane)*smoothstep(.76,.94,sp1*sp2*1.45)*smoothstep(.05,.65,bmwLight.r+bmwLight.g+streetFog+.18);
   rgb+=vec3(.88,.95,1.)*snowSparkle*.66;
   rgb+=mix(vec3(1.,.48,.12),vec3(.95,.56,.19),velvet)*mirror*(1.34*specStreet+.28*shine);
   // Broken streaks on the wet strip between compacted snow and grit.
   float throwLen=smoothstep(2.2,3.8,ahead)*(1.-smoothstep(5.,17.,ahead));
   float beamLine=abs(abs(across+.14*(fine.g-.5))-(.67+.023*ahead));
   float streak=1.-smoothstep(.035,.36+.029*max(ahead,0.),beamLine);
   rgb+=min(bmwLight,vec3(1.2))*mirror*throwLen*streak*(.13+.48*smoothstep(.22,.74,fine.r));
   vec2 nearCorner=ahead>0.?blink.xy:blink.zw;
   float amberTrail=across<0.?nearCorner.x:nearCorner.y;
   rgb+=vec3(1.,.31,.018)*mirror*amberTrail*(1.-smoothstep(.1,.64,abs(abs(across)-.88)+fine.y*.24))*
     (1.-smoothstep(2.4,6.2,abs(ahead)))*smoothstep(1.85,2.28,abs(ahead));
   float red=smoothstep(1.92,2.6,-ahead)*(1.-smoothstep(2.6,9.4+2.4*brake,-ahead));
   red*=1.-smoothstep(.02,.46+.05*abs(ahead),tails+.18*fine.z+.125*a);
   rgb+=vec3(.86,.028,.010)*tailLight*(.66+1.36*brake)*red*mirror;
   // Thin crosswind-driven spindrift skimming the ground.
   if(winter.y>.012 && night.x<.92 && dot(d,d)<1280.){
     vec2 world=p.xz;
     vec2 flow=world-vec2(winter.z,clock*.13);
     float eddy=texture(noiseTex,flow*.00048).b;
     flow.y+=2.84*eddy+1.27*sin(flow.x*.23+flow.y*.31);
     float ridge=texture(noiseTex,flow*vec2(.00051,.0021)+.00032*b).g;
     float filaments=texture(noiseTex,(flow-vec2(winter.z*.27+eddy,clock*.014))*vec2(.00073,.0094)+ridge*.002).r;
     float gust=smoothstep(.31,.89,ridge*.66+filaments*.34);
     float blown=(.32+.61*filaments)*gust*winter.y*(.3+eddy)*(1.-night.x);
     float ribbons=smoothstep(.34,.77,filaments*.62+ridge*.38);
     float stream=clamp(blown*.42+.35*ribbons*storm*(1.-night.x),0.,.68);
     rgb=mix(rgb,vec3(.38,.49,.66)+direct*.48,stream);
   }
 }
if(kind>11.5){
  if(kind<12.5){
    vec2 cell=p.xz*1.36;
    float tile=mod(floor(cell.x)+floor(cell.y),2.);
    vec2 gap=abs(fract(cell)-.5);
    vec3 porcelain=mix(vec3(.51,.071,.059),vec3(.9,.736,.596),tile);
    float pool=.64+.16*cos(p.z*1.689)+.12*sin(p.x*2.1);
    rgb=porcelain*pool*(1.-.31*smoothstep(.464,.497,max(gap.x,gap.y)));
    rgb+=vec3(.21,.068,.021)*min(.73,shine);
  }else if(kind<13.5){
    float key=.49+.43*max(N.y,0.)+.14*N.z-.09*min(N.x,.0);
    rgb=base*vec3(1.,.875,.716)*key+.18*base*direct;
    rgb+=vec3(.088,.012,.014)*smoothstep(1.,3.1,p.y)+.037*max(.0,N.y);
  }else rgb=kind>14.5?base:base*(cold+direct);
 }else if(kind>8.5&&kind<9.5){
   // High-resolution painted 1995 Soviet panel-block facadeTex + per-apartment lighting & balconies
   vec2 uv=vec2(dot(p.xz,vec2(N.z,-N.x))/2.65,(p.y-.34)/2.64);
   vec2 f=fract(uv),id=floor(uv);
   float seed=fract(52.982*fract(dot(id,vec2(.06711056,.00583715))+.23*N.x));
   float seed2=fract(seed*37.17+.41);
   float bayCol=mod(abs(id.x),5.);
   bool isStair=bayCol<.5;
   bool isBalcony=!isStair&&mod(abs(id.x),2.)>.5&&id.y>=1.;
   vec2 e=abs(f-.50);
   if(N.y>.7){
    vec3 roofSnow=texture(snowTex,p.xz*.14).rgb;
    rgb=roofSnow*(cold*1.8+direct*.9+.08);
   }else if(p.y>.4){
    vec2 fUV=vec2(f.x,f.y);
    vec3 fac=texture(facadeTex,fUV).rgb;
    float gndFade=.70+.30*smoothstep(.4,3.2,p.y);
    // Window glass region in facadeTex: x in [86/512..426/512], y(flipped) in [124/512..428/512]
    bool inGlass=!isStair&&f.x>.172&&f.x<.828&&f.y>.248&&f.y<.832;
    if(isStair){
     // Precast wall + d95_half-floor Soviet stairwell landing window
     vec3 wallCol=texture(propTex,uv*vec2(.5,.5)).rgb*base*(cold*1.35+direct)*gndFade;
     if(f.x<.028||f.y<.030)wallCol*=.48;
     vec2 sf=vec2(f.x,fract(uv.y+.5));
     vec2 se=abs(sf-vec2(.50,.52));
     if(se.x<.24&&se.y<.36){
      wallCol*=.25;
      if(se.x<.20&&se.y<.32){
       float stLit=step(.24,fract(seed*13.7));
       vec3 stCol=mix(vec3(.025,.045,.085),mix(vec3(.45,.62,.72),vec3(.88,.58,.24),step(.52,seed2)),stLit);
       stCol*=.65+.35*(1.-abs(sf.y-.52)*1.5);
       if(abs(sf.x-.50)<.02||abs(fract(sf.y*3.)-.5)>.44)stCol*=.20;
       wallCol=stCol;
      }
      if(sf.y<.20&&sf.y>.16)wallCol=mix(wallCol,vec3(.38,.46,.58)+direct*.25,.7);
     }
     rgb=wallCol;
    }else if(inGlass){
     // Detect painted wooden mullions inside facadeTex (darker pixels than glass #d8e2f0)
     float frameMask=smoothstep(.58,.38,fac.r);
     vec3 pane;
     if(seed>.54){
      vec3 warmRoom=mix(vec3(.96,.42,.12),vec3(1.,.90,.62),(seed-.54)*2.15);
      float lampGrad=.66+.36*smoothstep(.24,.82,f.y);
      pane=warmRoom*lampGrad*(.86+.26*fac.r);
      if(seed>.925){
       float tvPulse=.74+.16*sin(clock*4.3+seed*710.)+.08*sin(clock*12.1+id.y);
       pane=vec3(.44,.76,1.)*tvPulse;
      }
      pane*=1.+.22*retro;
      float drape=smoothstep(.24,.32,abs(f.x-.50)+.05*sin(f.y*14.+seed*6.));
      pane*=1.-drape*.42;
     }else{
      float skyGlint=.038+.072*smoothstep(.24,.84,f.y);
      pane=vec3(.022,.042,.088)+vec3(skyGlint*.62,skyGlint*.88,skyGlint*1.20)+seed*.04;
     }
     rgb=mix(pane,fac*(cold*1.4+direct+.06),frameMask);
    }else{
     // Textured tiled concrete panel wall + snow-covered metal sill with subtle warm apartment spill
     rgb=base*fac*1.55*(cold*1.15+direct)*gndFade;
     if(!isStair&&seed>.54&&f.x>.16&&f.x<.84&&f.y>.16&&f.y<=.255){
      vec3 spillCol=seed>.925?vec3(.24,.46,.68):vec3(.68,.36,.12);
      rgb+=spillCol*.34*smoothstep(.16,.25,f.y);
     }
    }
    if(isBalcony&&e.x<.45){
     if(f.y<.37){
      float railBar=smoothstep(.045,0.,abs(f.y-.36));
      float balcConcrete=smoothstep(.35,.02,f.y);
      vec3 balcTex=texture(propTex,vec2(f.x,f.y)*1.2).rgb;
      vec3 parapet=mix(rgb*.52,base*balcTex*(cold*1.8+direct*.9+.12),balcConcrete*.88);
      rgb=mix(parapet,vec3(.48,.58,.74)+direct*.30,railBar*.85);
     }else if(f.y>.86){
      rgb*=.55;
     }
    }
   }
 }else if(kind>7.5){
   // Glossy tinted automotive glass with d95_smooth Fresnel reflection & sky/lamp sweeps
   vec3 R=reflect(-V,N);
   float ndv=max(dot(V,N),0.);
   float fres=0.06+0.94*pow(1.-ndv,3.4);
   float horizon=smoothstep(-.18,.38,R.y);
   vec3 skyTint=mix(vec3(.04,.065,.115),vec3(.24,.34,.48),horizon);
   if(highway>.5&&sunset>.01)skyTint=mix(skyTint,vec3(.62,.21,.16),sunset*(1.-night.x)*smoothstep(-.05,.32,R.y)*.65);
   float strip=smoothstep(.45,.92,sin(R.x*5.2+R.z*3.6)*.5+.5);
   vec3 d95MoonG=normalize(vec3(.35,.85,-.4));
   float d95GlassGgx=d95GGX(N,V,d95MoonG,0.06);
   float d95GlassF=mix(fres,d95Fresnel(ndv,0.06),.45);
   float tintLvl=clamp(paintMeta.y/3.,0.,1.);
   vec3 glassBase=mix(vec3(.036,.050,.074),vec3(.005,.008,.014),tintLvl);
   rgb=glassBase+skyTint*d95GlassF*mix(.56,.92,tintLvl)*(.65+.35*strip);
   rgb+=vec3(.70,.84,1.)*d95GlassGgx*(.22+.12*tintLvl);
   rgb+=vec3(.92,.76,.56)*min(.38,shine*.32+direct.r*.055);
   
   rgb+=retro*vec3(.02,.038,.065)*fres;
 }else if(kind>6.5){
   // Deep two-coat BMW metallic clearcoat with crisp city-night reflections & glossy highlights
   vec3 R=reflect(-V,N);
   float ndv=max(dot(V,N),0.);
   float fres=0.08+0.92*pow(1.-ndv,3.2);
   float horizBand=exp(-pow((R.y-.07)*5.2,2.));
   float lampStreak=exp(-pow((R.y-.22)*8.5,2.))*(.5+.5*sin(R.x*7.5+R.z*6.5));
   float skyGrad=smoothstep(-.14,.62,R.y);
   vec3 envCol=mix(vec3(.024,.035,.060),vec3(.24,.34,.50),skyGrad);
   envCol+=vec3(.36,.46,.62)*horizBand*(.56+.42*sin(R.x*4.4+R.z*3.1));
   envCol+=vec3(.42,.30,.18)*lampStreak*.42;
   if(highway>.5&&sunset>.01){
     float sAmt=sunset*(1.-night.x);
     envCol=mix(envCol,vec3(.72,.20,.14)*(.62+.68*horizBand),sAmt*.78);
   }
   float flake=texture(noiseTex,st*4.2).r;
   float isCarbon=step(kind,6.82);
   float isTrimSilver=step(6.82,kind)*step(kind,6.96);
   float pFin=paintMeta.x;
   vec3 baseCoat=base*(.92+.24*flake);
   if(isCarbon>.5){
    float cw=sin((st.x+st.y)*85.)*sin((st.x-st.y)*85.);
    baseCoat=mix(vec3(.045,.052,.064),vec3(.13,.145,.17),cw*.5+.5);
   }else if(isTrimSilver<.5&&pFin>.5&&pFin<1.5){
    // Pearl iridescent flip
    vec3 pearlShift=mix(vec3(.04,.12,.26),vec3(.14,.04,.24),pow(1.-ndv,1.8));
    baseCoat=mix(baseCoat*1.12,baseCoat*1.18+pearlShift*.16,smoothstep(.20,.88,1.-ndv));
   }
   vec3 d95KeyL=normalize(vec3(.38,.86,-.46));
   float isMatte=(isTrimSilver<.5&&isCarbon<.5&&pFin>2.5)?1.:0.;
   float isGloss=(isTrimSilver<.5&&isCarbon<.5&&pFin>1.5&&pFin<2.5)?1.:0.;
   float flRough=mix(0.26,0.48,isMatte);
   float ctRough=isMatte>.5?0.36:isGloss>.5?0.052:isTrimSilver>.5?0.18:0.072;
   float d95FlakeGgx=d95GGX(N,V,d95KeyL,flRough);
   float d95CoatGgx=d95GGX(N,V,d95KeyL,ctRough);
   float d95CoatF=mix(fres,d95Fresnel(ndv,isMatte>.5?0.025:0.055),.46)*mix(1.,.34,isMatte);
   rgb=baseCoat*(cold*1.42+direct*1.16);
   rgb+=envCol*d95CoatF*(isGloss>.5?1.32:1.06+.22*flake);
   rgb+=baseCoat*d95FlakeGgx*(isMatte>.5?.35:.54)+vec3(.90,.95,1.)*d95CoatGgx*(isMatte>.5?.14:isGloss>.5?.62:.48)+vec3(.10,.15,.24)*d95CoatF*skyGrad;
   rgb+=vec3(.94,.82,.68)*(min(shine,1.25)*(isMatte>.5?.36:.78)+direct.r*.08);
   
   rgb+=retro*vec3(.05,.075,.11)*skyGrad*(.35+.65*fres);
 }else if(kind>5.5&&kind<6.5){
   // Rich layered spruce/pine needles with photographic Poly Haven snow frost crust & deep inner bough shadow
   float moon=smoothstep(.15,.88,dot(N,normalize(vec3(-.80,.52,.58))));
   float needle1=texture(noiseTex,st*.42+vec2(p.y*.27)).r;
   float needle2=texture(noiseTex,st*1.15).b;
   float needle=needle1*.65+needle2*.35;
   vec3 frostSamp=texture(snowTex,st*.24).rgb;
   float frostDust=smoothstep(.36,.76,N.y+.26*(fine.g-.42));
   float boughAO=.52+.48*smoothstep(-.25,.75,N.y);
   vec3 pineCol=mix(base*(.80+.40*needle),frostSamp*vec3(.78,.88,1.04)*(.84+.24*needle1),frostDust*.52);
   rgb=pineCol*(vec3(.018,.034,.068)+vec3(.145,.208,.285)*moon*(.68+.40*winter.w)+direct)*boughAO;
 }else if(kind>1.5&&kind<3.5){
   // Polished chrome & machined alloy (kidney grilles, window trim, deep-dish rims)
   vec3 R=reflect(-V,N);
   float ndv=max(dot(V,N),0.);
   float rim=pow(1.-ndv,3.0);
   float sky=smoothstep(-.22,.48,R.y);
   float chromeBand=exp(-pow((R.y-.11)*5.0,2.));
   vec3 envChrome=mix(vec3(.07,.10,.17),vec3(.48,.62,.80),sky)+vec3(.56,.66,.80)*chromeBand*(.52+.42*sin(R.x*11.+R.z*7.));
   if(highway>.5&&sunset>.01)envChrome=mix(envChrome,vec3(.82,.34,.22),sunset*(1.-night.x)*.48*chromeBand);
   vec3 spec=envChrome*(.60+.78*rim);
   float d95ChrGgx=d95GGX(N,V,normalize(vec3(.36,.86,-.44)),kind>2.5?0.10:0.16);
   rgb=base*(cold*1.48+direct*.86)+spec*(kind>2.5?1.22:.76)+vec3(.84,.91,1.)*d95ChrGgx*(kind>2.5?.38:.24)+vec3(1.,.70,.36)*min(shine,1.35)*(kind>2.5?.54:.82);
 }else if(kind>4.5&&kind<5.5){
   float d95RoadRough=mix(0.34,0.075,clamp(ice*1.65,0.,1.));
   float d95RoadGgx=d95GGX(N,V,normalize(vec3(.34,.86,-.48)),d95RoadRough);
   float d95RoadF=d95Fresnel(max(dot(N,V),0.),0.045);
   vec3 d95WetCol=mix(vec3(.32,.44,.64),vec3(.88,.38,.24),clamp(sunset*(1.-night.x)*highway,0.,1.)*.65);
   rgb+=d95WetCol*d95RoadGgx*(.20+ice*1.26)*(.50+d95RoadF*1.25);
   rgb+=vec3(1.,.62,.31)*shine*(.16+ice*2.25)*(.82+fine.g*.95);
 }else if(kind>.5&&kind<4.5){
   rgb=base*(kind>3.5?.76+brake*.78:1.);
   
 }
  

 vec3 d95OrigTone=1.-(1.-min(rgb,vec3(.79)))*exp(-max(rgb-.79,vec3(0.))*4.);
 rgb=mix(d95OrigTone,d95ACES(rgb*1.14),.42);
 if(highway>.5&&kind>4.5&&kind<5.5&&expressPos.w>.0){
   float dx=abs(p.x-expressPos.x),dz=p.z-expressPos.y;
   float lamp=max(.0,1.-abs(dx-1.65)*.32);
   float carriage=mod(dz-14.,16.36);
   float panels=smoothstep(.1,.43,fract(carriage/1.35));
   float slit=smoothstep(1.,2.,carriage)*(1.-smoothstep(14.,15.,carriage));
   rgb+=vec3(.31,.135,.032)*expressPos.w*lamp*lamp*(.35+panels*.65)*slit*smoothstep(12.,19.,dz)*(1.-smoothstep(139.,150.,dz));
   rgb+=vec3(.72,.46,.18)*expressPos.w*(1.-smoothstep(1.,18.,-dz))*smoothstep(-1.,1.,-dz)*(1.-smoothstep(.0,1.3,dx/(1.+max(0.,-dz)*.32)));
 }
 if(highway>.5&&kind>4.5&&kind<5.5&&p.y< -1.75){
   bool isWater=(p.y< -19.2)||(p.y< -3.05&&N.y>.72&&p.y> -6.5);
   if(isWater){
    float deepGorge=smoothstep(-8.,-18.,p.y);
    float band=exp(-abs(p.x-car.x+13.+2.2*b+1.5*a)*mix(.36,.17,deepGorge));
    float ripple=texture(noiseTex,p.xz*vec2(.002,.047)+vec2(0.,clock*.003)).r;
    float wave2=texture(noiseTex,p.xz*vec2(.008,.019)-vec2(clock*.002,0.)).g;
    vec3 waterBase=mix(vec3(.026,.068,.128),vec3(.018,.058,.122),deepGorge);
    rgb=waterBase+vec3(.32,.56,.80)*band*(.24+.80*ripple)*(.85+b*.55);
    rgb+=vec3(.07,.12,.21)*smoothstep(.48,.68,ripple*.65+wave2*.35+b*.5);
    rgb=mix(rgb,vec3(.07,.12,.21),deepGorge*.28);
   }else{
    vec2 cUV=vec2(dot(p.xz,vec2(N.z,-N.x))*.12,p.y*.14);
    vec3 rockSamp=texture(cliffTex,cUV).rgb;
    vec3 snwL=texture(snowTex,p.xz*.12).rgb;
    float crag=dot(rockSamp,vec3(.33));
    float ledge=smoothstep(.38,.66,N.y+.20*(crag-.45));
    vec3 granite=rockSamp*(cold*2.2+direct*.85+vec3(.035,.045,.065));
    vec3 snowLedge=snwL*vec3(.60,.72,.88)*(cold*1.8+direct*.7+.12);
    float depthMist=smoothstep(-5.,-21.,p.y);
    rgb=mix(granite,snowLedge,ledge*(1.-depthMist*.55));
    rgb=mix(rgb,vec3(.07,.11,.19),depthMist*.48);
   }
 }
  // Integrate a low layer of fog over the visible segment of the view ray.
 float distanceToCar=length(d);
 vec2 windUV=vec2(winter.z,clock*.16);
 vec2 column=p.xz+V.xz*max(0.,1.7-p.y)/max(V.y,.3);
 float mist=texture(noiseTex,(column-windUV*.18)*.000205).r;
 mist=mix(mist,texture(noiseTex,(column-windUV*.32)*vec2(.00039,.00077)).g,.41);
 float density=clamp(flurry*(.41+1.05*mist)+night.y*.29*mist,.0,1.26)*(1.-.94*night.x);
 float low=(1.-smoothstep(.25,4.5,p.y));
 float drift=smoothstep(.34,.82,mist)*(.25+flurry)*(1.-night.x);
 if(highway>.5)rgb+=vec3(.056,.079,.121)*low*drift*night.y*smoothstep(4.,22.,distanceToCar);

 float deep=smoothstep(5.,36.,distanceToCar);
 float sheet=storm*(1.-night.x)*smoothstep(.26,.86,mist);
 float veil=1.-exp(-density*(.11*low+.41*deep+.19*deep*low)
    -sheet*smoothstep(2.8,16.,distanceToCar)*1.12);
 vec3 air=mix(vec3(.057,.094,.171),vec3(.184,.255,.348),mist);
 if(highway>.5&&sunset>.001){
   float sunAir=sunset*(1.-night.x);
   vec3 duskAir=mix(vec3(.17,.048,.092),vec3(.44,.105,.095),sunAir);
   air=mix(air,duskAir,sunAir*.82);
 }
 air+=vec3(.17,.063,.009)*min(.76,streetFog);
 rgb=mix(rgb,air,veil);
 // Seven samples along the line of sight through the twin headlight cones.
 // Opaque geometry bounds the ray, so the shafts stop at roofs and walls.
 if(head>.01 && distanceToCar<31. && p.y<bodyY+3.4 && dot(d,car.zw)>-3.){
   float rise=min(5.,max(0.,bodyY+3.4-p.y)/max(.31,V.y));
   vec3 origin=rotation*vec3(d.x,p.y-bodyY,d.y);
   vec3 inc=(rotation*V)*(rise/7.);
   float scattering=0.;
   float bloom=0.;
   for(int j=0;j<7;j++){
     vec3 ray=origin+inc*(float(j)+.5);
     float z=-ray.z-2.04;
     float width=.19+max(0.,z)*.163;
     float thick=.115+max(0.,z)*.091;
     vec2 lobes=(ray.xx+vec2(.65,-.65))/width;
     float h=(ray.y+.023*z)/thick;
     vec2 r2=lobes*lobes+h*h;
     vec2 strength=max(vec2(0.),1.-r2*.56);
     float reach=mix(22.+highBeam*11.,13.+highBeam*4.,min(1.,.34*density+.5*storm*(1.-night.x)));
     float falloff=smoothstep(-.22,.3,z)*(1.-smoothstep(3.+highBeam*2.,reach,z))/(1.+.105*max(z,0.));
     scattering+=dot(strength*strength,headSides)*falloff;
     vec2 fringe=max(vec2(0.),1.-r2*.113);
     bloom+=dot(fringe*fringe,headSides)*falloff;
   }
   float shaft=scattering*rise/7.*head;
   headMask=max(headMask,clamp(shaft*.30,0.,1.));
   vec3 tint=paintMeta.z>2.5?vec3(1.,.84,.38):paintMeta.z>1.5?vec3(.66,.84,1.):paintMeta.z>.5?vec3(.87,.94,1.):vec3(1.,.815,.56);
   float cloudLight=(.62+.64*mist+.24*sheet)*density;
   // Forward scatter in the core and a diffuse halo from suspended ice.
   float halo=bloom*rise/7.*head*cloudLight*(.056+.075*highBeam);
   rgb+=tint*(shaft*(.072+.36*cloudLight)*(1.+highBeam*.29)+halo);
 }
 rgb+=fogLight*(.046+.125*density);
 vec3 haze=mix(vec3(.012,.024,.064),vec3(.128,.186,.282),min(1.,density*.92));
 // Warm distant metropolis sodium glow along winter horizon (muted in tunnels & blizzards)
 float horizCity=exp(-pow(max(0.,p.y*.045-.03),2.)*2.6)*(1.-night.x*.85)*(1.-min(1.,density*.62));
 haze+=vec3(.155,.076,.032)*horizCity*(highway>.5?.92:1.12);
 if(highway>.5&&sunset>.001){
   float sunH=sunset*(1.-night.x);
   vec2 viewDir=normalize(d+vec2(1e-4));
   float towardSun=smoothstep(-.4,.92,dot(viewDir,normalize(vec2(-.52,-.85))));
   vec3 scarletHaze=mix(vec3(.14,.032,.075),vec3(.48,.092,.072),sunH);
   scarletHaze+=vec3(.30,.095,.035)*towardSun*sunH*sunH*(1.-.4*min(1.,density));
   haze=mix(haze,scarletHaze,sunH*.92);
 }
 float fadeNear=mix(7.,14.,camView)-density*2.+highBeam*3.*(1.-min(1.,density));
 float fadeFar=mix(42.,98.,camView)-density*mix(10.,18.,camView)+highBeam*mix(7.,18.,camView);
 float fade=smoothstep(fadeNear,fadeFar,distanceToCar+p.y*mix(.54,.36,camView));
 float bank=whiteout(distanceToCar+p.y*.26);
 vec3 airColor=mix(fogBank(),air,.23+.24*sheet)+fogLight*.052;
 ALBEDO=vec4(mix(mix(rgb,haze,fade*.96),airColor,bank),1.-headMask*(1.-max(fade,bank))).rgb;

}