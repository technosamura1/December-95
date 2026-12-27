// Shared lights and visibility from December 95, web v3.2.

uniform vec4 car;
uniform vec4 lights[9];
uniform vec4 siren;
uniform vec4 beacon;
uniform float cabinFog;
uniform float grime;

uniform mat3 rotation;
uniform float velvet;
uniform float camView;
uniform float sunset;
uniform float studioView;
uniform vec3 salute;
uniform vec4 night;
uniform vec4 expressPos;
uniform vec4 blink;
uniform vec4 frost;
uniform vec4 glassDmg;
uniform float highBeam;
uniform float wiping;
uniform float bodyY;
uniform float flurry;
uniform float storm;
 uniform vec4 winter;
uniform vec2 headSides;
uniform float brake;
uniform float head;
uniform float retro;
uniform float tailLight;
uniform float bodyFrost;
uniform float reverseLight;
uniform float rotorHeat;
uniform vec4 traffic[3];
 uniform float dimensions[3];
 uniform vec4 neonColor;
uniform vec4 paintMeta;

vec3 beams(vec3 p){
 vec2 d=p.xz-car.xy;
 vec3 local=rotation*vec3(d.x,p.y-bodyY,d.y);
 float z=-local.z-1.87;
 float side=local.x;float x=abs(side);
 float width=.38+max(0.,z)*.282;
 float h=max(0.,abs(local.y+.26)-.33)*(1.+.57*max(0.,local.y));
 float f=(side<0.?headSides.x:headSides.y)*(1.-smoothstep(.03,1.25,length(vec2(x-.69,h*2.5))/width));
 f+=(side<0.?headSides.y:headSides.x)*.63*(1.-smoothstep(.04,1.25,length(vec2(x+.69,h*2.5))/width));
 float spotWidth=.61+max(z,0.)*.132;
 float spot=(1.-smoothstep(.10,1.21,length(vec2(x*.76,local.y*1.4))/spotWidth));
 float extinction=clamp(.38*flurry+.45*storm,0.,1.)*(1.-night.x);
 float high=highBeam*spot*smoothstep(3.,12.,z)*(1.-smoothstep(10.,38.-18.*extinction,z));
 float amber=0.;
 if(dot(d,d)<32.){
  float signal=side<0.?(local.z>0.?blink.z:blink.x):(local.z>0.?blink.w:blink.y);
  amber=signal*(1.-smoothstep(.05,1.88,length(vec3(x-1.,abs(local.z)-2.49,local.y*.62))));
 }
 vec3 hlLo=paintMeta.z>2.5?vec3(1.,.86,.22):paintMeta.z>1.5?vec3(.76,.92,1.18):paintMeta.z>.5?vec3(.96,.98,1.06):vec3(1.,.855,.61);
 vec3 hlHi=paintMeta.z>2.5?vec3(1.,.90,.34):paintMeta.z>1.5?vec3(.84,.96,1.24):paintMeta.z>.5?vec3(.98,.99,1.08):vec3(1.,.94,.79);
 vec3 underGlow=vec3(0.);
 if(neonColor.w>.01&&dot(d,d)<18.&&p.y<bodyY+.55){
  vec2 nb=max(abs(vec2(local.x,local.z))-vec2(.86,2.10),vec2(0.));
  float nd=length(nb);
  float underFall=(1.-smoothstep(.04,1.85,nd))*(1.-smoothstep(-.15,.62,p.y-bodyY+.63));
  underGlow=neonColor.rgb*neonColor.w*underFall*1.38;
 }
 return vec3(1.,.34,.024)*amber*.68
  +underGlow
  +hlHi*head*high*mix(headSides.x,headSides.y,smoothstep(-.9,.9,side))*.98
  +hlLo*head*f*smoothstep(-.14,1.05,z)*
 (1.-smoothstep(3.,25.-9.*extinction,z))*(1.22-.48*extinction)
  +vec3(1.,.048,.012)*tailLight*(.78+1.18*brake)*smoothstep(3.6,4.35,-z)*(1.-smoothstep(.32,3.1,length(vec3(x-.66,z+4.,local.y+.63))))
  +vec3(.92,.96,1.06)*reverseLight*smoothstep(3.55,4.30,-z)*(1.-smoothstep(.24,3.4,length(vec3(x-.42,z+4.1,local.y+.62))))*.92;
}
// Shared by the road, world geometry and traffic. Distance is measured
// from the driver, never from the high isometric camera.
float whiteout(float d){
 float cover=1.-night.x;
 float depth=storm*cover;
 float d95_range=mix(38.,16.,depth);
 return max(depth,smoothstep(.35,1.1,flurry)*.56*cover)*smoothstep(4.,d95_range,d);
}
vec3 fogBank(){
 return mix(vec3(.149,.214,.304),vec3(.39,.227,.259),sunset*.77);
}
