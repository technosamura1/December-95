shader_type spatial;
render_mode unshaded,cull_disabled,fog_disabled;

   uniform sampler2D uMap : repeat_enable, filter_linear_mipmap;
uniform sampler2D noiseTex : repeat_enable, filter_linear_mipmap;
uniform sampler2D snowTex : repeat_enable, filter_linear_mipmap;
uniform sampler2D propTex : repeat_enable, filter_linear_mipmap;
uniform sampler2D woodTex : repeat_enable, filter_linear_mipmap;
uniform sampler2D metalTex : repeat_enable, filter_linear_mipmap;
uniform sampler2D brickTex : repeat_enable, filter_linear_mipmap;
uniform sampler2D corrugatedTex : repeat_enable, filter_linear_mipmap;
uniform sampler2D slateTex : repeat_enable, filter_linear_mipmap;
uniform sampler2D plasterTex : repeat_enable, filter_linear_mipmap;
uniform sampler2D slushTex : repeat_enable, filter_linear_mipmap;
uniform sampler2D asphaltSnowTex : repeat_enable, filter_linear_mipmap;

   uniform float highway;
uniform float clock;
uniform float uHasMap;
uniform float uRole;
uniform float uLitWindows;
uniform float uRoofY;

   uniform vec3 uBaseColor;

   varying vec2 vUv;

   varying vec3 pos;
varying vec3 n;
varying vec3 vTint;

   
#include "res://winter.gdshaderinc"
float wHash(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}
   vec3 triTex(sampler2D tx,vec3 p,vec3 wn,float sc){
    vec3 w=abs(wn);w=pow(w,vec3(3.));w/=max(w.x+w.y+w.z,1e-4);
    return texture(tx,p.zy*sc).rgb*w.x+texture(tx,p.xz*sc).rgb*w.y+texture(tx,p.xy*sc).rgb*w.z;
   }
   void vertex(){
 pos=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;
 n=normalize(MODEL_NORMAL_MATRIX*NORMAL);
 vTint=COLOR.rgb;
 vUv=UV;
}
void fragment(){
    vec3 N=normalize(n);
    vec3 V=normalize(CAMERA_POSITION_WORLD-pos);
    vec3 p=pos;

    // Camera-obstruction dither cutout so tall 9-story buildings & roadside pines never block top-down visibility
    vec3 camToCar=vec3(car.x,bodyY+.7,car.y)-CAMERA_POSITION_WORLD;
    float cLen=length(camToCar);
    if(camView<.55&&cLen>2.){
     vec3 dir=camToCar/cLen;
     vec3 toP=p-CAMERA_POSITION_WORLD;
     float proj=dot(toP,dir);
     if(proj>1.2&&proj<cLen-1.8){
      float perp=length(toP-dir*proj);
      if(perp<2.45){
       vec2 px=floor(FRAGCOORD.xy);
       float bayer=fract(dot(px,vec2(.5,.25))+px.y*.5);
       if(smoothstep(.85,2.45,perp)<bayer)discard;
      }
     }
    }

    vec3 base=uBaseColor*mix(vec3(1.),vTint,uRole<1.5?.72:.28);
    float rawTexLuma=.5;
    if(uHasMap>.5){
     vec3 txC=texture(uMap,vUv).rgb;
     rawTexLuma=dot(txC,vec3(.299,.587,.114));
     base=mix(vec3(rawTexLuma),txC,.72)*vec3(.92,.95,1.02);
    }

    float snowMask=0.;
    vec3 emissive=vec3(0.);
    float specPow=0.;

    if(uRole<.5){
     // Concrete / plaster Soviet walls (preserve crisp baked Soviet facade textures when uHasMap > 0.5)
     vec3 detail=mix(triTex(plasterTex,p,N,.24),triTex(propTex,p,N,.28),.45);
     base*=mix(vec3(uHasMap>.5?.92:.74),detail*1.28,uHasMap>.5?.16:.52);
     if(uHasMap<.5){
      float seam=smoothstep(.04,.0,abs(fract(p.y*.36)-.5))*smoothstep(.5,.9,1.-abs(N.y));
      base*=1.-seam*.24;
     }else if(uLitWindows>.5&&p.y>2.0&&p.y<uRoofY){
      // Baked photographic Soviet panel blocks (1LG-600A, 15-floor tower, 5-floor block, Big Panel):
      // Axis-aligned cozy 1995 night windows locked onto dark window rectangles in the photo texture
      float wallMask=smoothstep(.52,.88,1.-abs(N.y));
      float fl=floor((p.y-.5)/2.85);
      float subY=fract((p.y-.5)/2.85);
      float wallU=abs(N.x)>abs(N.z)?p.z:p.x;
      float colId=floor(wallU/2.35);
      float subX=fract(wallU/2.35);
      float pane=smoothstep(.12,.22,subX)*smoothstep(.88,.78,subX)*smoothstep(.20,.32,subY)*smoothstep(.82,.70,subY);
      float bldgSeed=floor(p.x*.035)*17.3+floor(p.z*.035)*29.1;
      float h1=wHash(vec2(colId+bldgSeed,fl));
      float h2=wHash(vec2(colId*2.7+5.1+bldgSeed,fl*4.3+1.9));
      float h3=wHash(vec2(colId*1.9-3.7,fl*2.9+7.4+bldgSeed));
      float isDarkWin=smoothstep(.52,.24,rawTexLuma);
      float isLit=step(.46,h1)*pane*wallMask*mix(.28,1.,isDarkWin);
      vec3 winCol=h2<.46?vec3(1.0,.74,.36):h2<.78?vec3(1.0,.88,.56):h2<.91?vec3(.96,.56,.24):vec3(.52,.74,.98);
      float curt=mix(.78,1.12,smoothstep(.16,.80,subY));
      emissive+=winCol*isLit*(.78+.62*h3)*curt;
      if(isLit>.35&&h3>.89&&subY>.62){
       float tw=.55+.45*sin(clock*3.4+colId*4.1+fl*2.7);
       vec3 garCol=mod(colId+fl,2.)<.5?vec3(1.,.38,.22):vec3(.45,.92,.88);
       emissive+=garCol*tw*.58;
      }
     }
     snowMask=smoothstep(.42,.68,N.y)*.96;
    }else if(uRole<1.5){
     // Old Soviet brick masonry
     vec3 br=triTex(brickTex,p,N,.36);
     base*=mix(vec3(uHasMap>.5?.90:.78),br*1.32,uHasMap>.5?.18:.62);
     snowMask=smoothstep(.44,.70,N.y)*.95;
    }else if(uRole<2.5){
     // Corrugated / slate (shifer) roofs + heavy winter snow accumulation
     vec3 sl=triTex(slateTex,p,N,.32);
     base*=mix(vec3(uHasMap>.5?.88:.76),sl*1.22,uHasMap>.5?.22:.55);
     snowMask=smoothstep(.28,.62,N.y)*.96;
    }else if(uRole<3.5){
     // Weathered northern wood (izbas, fences, trunks, logs)
     vec3 wd=triTex(woodTex,p,N,.42);
     base*=mix(vec3(uHasMap>.5?.88:.76),wd*1.28,uHasMap>.5?.20:.58);
     snowMask=smoothstep(.55,.82,N.y)*.86;
    }else if(uRole<4.5){
     // Industrial corrugated steel / dark iron frames / barrels
     vec3 mt=mix(triTex(corrugatedTex,p,N,.38),triTex(metalTex,p,N,.34),.45);
     base*=mix(vec3(uHasMap>.5?.88:.76),mt*1.28,uHasMap>.5?.18:.55);
     snowMask=smoothstep(.58,.84,N.y)*.78;
     specPow=.26;
    }else if(uRole<5.5){
     // Windows: shader-driven multi-temperature apartment/shop illumination (zero PointLights!)
     specPow=.45;
     if(uLitWindows>.5){
      float fl=floor(p.y/2.35);
      float colId=floor((p.x*.73+p.z*.68)/1.55);
      float h1=wHash(vec2(colId,fl)+floor(p.xz*.045)*13.7);
      float h2=wHash(vec2(colId*3.1+7.3,fl*5.7+2.1));
      float h3=wHash(vec2(colId*1.9-4.2,fl*2.3+9.4));
      float isLit=step(.40,h1);
      // 4 authentic 1995 lighting temperatures: warm incandescent, soft yellow, amber lamp, pale cathode TV
      vec3 winCol=h2<.46?vec3(1.0,.74,.38):h2<.76?vec3(1.0,.88,.58):h2<.90?vec3(.95,.56,.26):vec3(.54,.74,.96);
      float bright=(.42+.76*h3)*isLit;
      // Subtle curtain gradient & mullion frame modulation
      float subY=fract(p.y/2.35);
      float curt=mix(.80,1.12,smoothstep(.12,.85,subY));
      emissive=winCol*bright*curt*1.18;
      // Rare festive December garland twinkle on ~7% of lit apartment windows
      if(isLit>.5&&h3>.87&&subY>.66){
       float tw=.55+.45*sin(clock*3.4+colId*4.1+fl*2.7);
       vec3 garCol=mod(colId+fl,2.)<.5?vec3(1.,.38,.22):vec3(.45,.92,.88);
       emissive+=garCol*tw*.62;
      }
     }
    }else if(uRole<6.5){
     // Cold northern spruce/pine foliage with frost dusting
     float frostD=smoothstep(.35,.78,N.y)*.32;
     base=mix(base,vec3(.78,.86,.96),frostD);
    }else if(uRole<7.5){
     // Winter snow cap & snow-coated yards
     vec3 sn=triTex(snowTex,p,N,.22);
     base=mix(base,sn*vec3(.88,.93,1.02),.42);
     specPow=.16;
    }else if(uRole<8.5){
     // Russian silver-white birch bark with dark horizontal lenticels
     float band=smoothstep(.76,.92,wHash(vec2(floor(p.y*7.5),floor(p.x+p.z))));
     base=mix(base,vec3(.12,.14,.17),band*.58);
    }else if(uRole<9.5){
     // Warm streetlamp sodium lens / porch bulbs / gas station accents
     emissive=base*1.55;
    }else{
     // Dark winter asphalt / concrete plinth with snow drift patches
     vec3 ap=triTex(asphaltSnowTex,p,N,.22);
     base=mix(base,ap*.72,.55);
     snowMask=smoothstep(.72,.95,N.y)*.42*wHash(floor(p.xz*.65));
    }

    // Blend Poly Haven winter snow cap onto upward surfaces
    if(snowMask>.01){
     vec3 snCap=triTex(snowTex,p,N,.22)*vec3(.92,.96,1.04);
     base=mix(base,snCap,snowMask);
    }
    // Subtle winter ground-base slush & contact AO near y=0
    float baseAo=smoothstep(0.,1.35,p.y);
    if(uRole<5.5){
     vec3 sl=triTex(slushTex,p,N,.35);
     base=mix(base*mix(.52,.78,sl.r),base,baseAo);
    }

    // December 1995 winter night & twilight lighting (matching world shader cx)
    vec3 moonDir=normalize(vec3(.32,.68,.44));
    float ndl=max(dot(N,moonDir),0.);
    vec3 skyAmb=mix(vec3(.078,.105,.185),vec3(.125,.108,.145),sunset*.65)*(1.-night.x*.42);
    vec3 gndAmb=vec3(.048,.062,.108);
    vec3 lit=base*(mix(gndAmb,skyAmb,N.y*.5+.5)+vec3(.14,.18,.28)*ndl*(1.-night.x*.45));

    // Player BMW/W140 headlights & beams
    vec3 bm=beams(p);
    lit+=base*bm*1.05;

    // 9 nearest sodium/mercury streetlamps + porch lights
    for(int i=0;i<9;i++){
     vec4 L=lights[i];
     if(abs(L.w)<.01)continue;
     vec3 ld=L.xyz-p;
     float d2=dot(ld,ld);
     if(d2>420.)continue;
     float d=sqrt(d2);
     vec3 ldir=ld/max(d,.001);
     float diff=max(dot(N,ldir),.18);
     float att=abs(L.w)/(1.+d2*.055);
     vec3 lcol=L.w>0.?vec3(1.,.64,.26):vec3(.62,.84,1.);
     lit+=base*lcol*diff*att*.92;
     if(specPow>.01){
      vec3 H=normalize(V+ldir);
      lit+=lcol*pow(max(dot(N,H),0.),24.)*att*specPow*.65;
     }
    }

    // DPS police strobe & KDM amber beacon
    if(siren.w>.01){
     vec3 sd=siren.xyz-p;float sd2=dot(sd,sd);
     if(sd2<240.){
      vec3 sc=siren.w>0.?vec3(.16,.48,1.):vec3(1.,.14,.12);
      lit+=base*sc*(abs(siren.w)/(1.+sd2*.085))*.85;
     }
    }
    if(beacon.w>.01){
     vec3 bd=beacon.xyz-p;float bd2=dot(bd,bd);
     if(bd2<220.)lit+=base*vec3(1.,.48,.06)*(beacon.w/(1.+bd2*.09))*.75;
    }

    // Subtle moonlight / glass rim specular
    if(specPow>.01){
     float fres=pow(1.-max(dot(N,V),0.),3.);
     lit+=vec3(.16,.24,.38)*fres*specPow;
    }

    lit+=emissive;

    // Exact December '95 winter horizon fog & city horizon glow
    float dist=length(p.xz-car.xy);
    vec3 haze=mix(vec3(.026,.042,.088),vec3(.098,.138,.215),min(1.,flurry*.88));
    haze=mix(haze,vec3(.018,.026,.056),night.x*.55);
    float horizCity=exp(-pow(max(0.,p.y*.045-.03),2.)*2.6)*(1.-night.x*.85)*(1.-min(1.,flurry*.62));
    haze+=vec3(.155,.076,.032)*horizCity*(highway>.5?.92:1.12);
    float fade=smoothstep(mix(12.,18.,camView),mix(56.,112.,camView),dist+p.y*.32);
    ALBEDO=vec4(mix(mix(lit,haze,fade*.96),fogBank(),whiteout(dist+p.y*.26)),1.).rgb;
   }