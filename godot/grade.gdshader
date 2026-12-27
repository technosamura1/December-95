shader_type canvas_item;
uniform sampler2D source:hint_screen_texture,filter_nearest,repeat_disable;
const float uDither=1.;
const float uBloom=1.1;
const float uOutline=1.;
const float uScanlines=.15;
const float uColorSteps=16.;
const float uLumaSteps=14.;
const float brightness=1.;

    const vec3 luma=vec3(.24,.65,.11);
    const float bayer[16]=float[16](
       0., 8., 2.,10., 12.,4.,14.,6.,
       3.,11., 1., 9., 15.,7.,13.,5.);
    void fragment(){
      ivec2 p=ivec2(floor(SCREEN_UV / SCREEN_PIXEL_SIZE));
      ivec2 hi=textureSize(source,0)-ivec2(1);
      vec2 res=vec2(hi+ivec2(1));
      vec2 uv=(vec2(p)+.5)/res;
      vec2 edge=uv*2.-1.;

      vec3 c=texelFetch(source,p,0).rgb;
      vec3 cL=texelFetch(source,max(ivec2(0),p-ivec2(1,0)),0).rgb;
      vec3 cR=texelFetch(source,min(hi,p+ivec2(1,0)),0).rgb;
      vec3 cU=texelFetch(source,max(ivec2(0),p-ivec2(0,1)),0).rgb;
      vec3 cD=texelFetch(source,min(hi,p+ivec2(0,1)),0).rgb;
      vec3 near4=cL+cR+cD+cU;
      vec3 diag4=texelFetch(source,clamp(p+ivec2(1,1),ivec2(0),hi),0).rgb
                +texelFetch(source,clamp(p+ivec2(-1,1),ivec2(0),hi),0).rgb
                +texelFetch(source,clamp(p+ivec2(1,-1),ivec2(0),hi),0).rgb
                +texelFetch(source,clamp(p+ivec2(-1,-1),ivec2(0),hi),0).rgb;
      vec3 far4=texelFetch(source,clamp(p+ivec2(2,0),ivec2(0),hi),0).rgb
               +texelFetch(source,clamp(p-ivec2(2,0),ivec2(0),hi),0).rgb
               +texelFetch(source,clamp(p+ivec2(0,2),ivec2(0),hi),0).rgb
               +texelFetch(source,clamp(p-ivec2(0,2),ivec2(0),hi),0).rgb;

      // 1. Directional pixel-art 1px ink outlines + top-left catchlight bevel (Signalis / t3ssel8r / Eastward feel)
      float yC=dot(c,luma);
      float yL=dot(cL,luma),yR=dot(cR,luma),yU=dot(cU,luma),yD=dot(cD,luma);
      float yN=(yL+yR+yU+yD)*.25;
      float lumaLap=yC-yN;
      float dL=length(c-cL),dR=length(c-cR),dU=length(c-cU),dD=length(c-cD);
      float colStep=max(max(dL,dR),max(dU,dD));
      float silDark=smoothstep(.14,.38,colStep)*smoothstep(.035,.28,yN)*(.40+.60*step(yC,yN));
      float topBevel=smoothstep(.06,.22,max(yC-yU,(yC-yL)*.65))*smoothstep(.10,.44,yC)*smoothstep(.09,.30,max(dU,dL*.75));

      // 2. Upgraded 2-ring pixel-locked light halation (headlights, amber sodium lamps, ruby taillights)
      vec3 pxBloom=max(vec3(0.),near4*.25-.36)*.34
                  +max(vec3(0.),diag4*.25-.40)*.20
                  +max(vec3(0.),far4*.25-.44)*.15;
      float redPop=max(0.,pxBloom.r-pxBloom.g*1.16);
      vec3 bloomTint=vec3(1.14,.88,.62);
      c+=(pxBloom*bloomTint+vec3(.36,.024,.048)*redPop)*uBloom;

      // Apply light-aware 1px bevel catchlight & dark pixel ink outline
      vec3 bevelCol=vec3(.082,.094,.124);
      vec3 inkCol=vec3(.016,.022,.056);
      c+=bevelCol*topBevel*uOutline;
      c+=clamp(lumaLap*.46,-.032,.062)*min(1.2,uOutline+.25);
      float outlineMask=clamp(silDark*.56*uOutline,0.,.76)*(1.-smoothstep(.58,.95,yC));
      c=mix(c,inkCol,outlineMask);

      // Single winter grade, with a 15% warm white-balance blend.
      float y2=dot(c,luma);
      float shM=1.-smoothstep(.04,.44,y2);
      float hiM=smoothstep(.26,.88,y2);
      float rubyM=smoothstep(.08,.36,c.r-max(c.g*1.25,c.b*1.15));

      c=mix(vec3(y2),c,1.25);
      c=c*mix(vec3(.88,.95,1.13),vec3(1.11,1.02,.87),hiM);
      c+=vec3(.012,.018,.048)*shM;
      c+=vec3(.034,.010,-.024)*hiM*(1.-rubyM);
      c+=vec3(.068,-.012,.008)*rubyM;
      c=mix(c,c*vec3(1.22,1.035,.72),.15);

      // Soft highlight shoulder & gentle corner vignette
      c=min(c,vec3(.87))+.13*(vec3(1.)-exp(-max(c-vec3(.87),vec3(0.))*4.5));
      c*=1.-.14*smoothstep(.42,1.72,dot(edge,edge));
      c=max(c,inkCol*.82);

      // 4. Crisp hi-bit stepped shading + ordered 4x4 Bayer dithering
      float d=((bayer[(p.x&3)+(p.y&3)*4]-7.5)/16.)*uDither;
      float v=max(.001,dot(c,luma));
      float qL=floor(sqrt(v)*uLumaSteps+.5+d*.72)/uLumaSteps;
      c*=clamp((qL*qL)/v,.76,1.26);
      vec3 palSteps=vec3(uColorSteps,uColorSteps+1.,uColorSteps);
      c=floor(clamp(c,0.,1.)*palSteps+.5+d*.58)/palSteps;

      // 5. Optional crisp pixel-locked CRT scanlines (aligned 1:1 with pixel rows, zero moire)
      if(uScanlines>.005){
        float rowMask=1.-uScanlines*.22*float(p.y&1);
        c*=rowMask;
      }

      COLOR=vec4(max(c,inkCol*.82)*brightness,1.);
    }
