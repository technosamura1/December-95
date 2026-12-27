// XZ location and forward vector in world space.
uniform vec4 driver;
uniform vec4 climate; // seconds, haze, snow transport, high beams
uniform vec4 lamps[6]; // x, z, power, warmth
uniform float brake;
varying vec3 pos;
varying vec3 N;
float hsh(vec2 v){
 vec3 p=fract(v.xyx*vec3(.1031,.1030,.0973));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);
}
float cloud(vec2 p){
 vec2 u=floor(p),f=fract(p); f=f*f*(3.-2.*f);
 return mix(mix(hsh(u),hsh(u+vec2(1,0)),f.x),mix(hsh(u+vec2(0,1)),hsh(u+1.),f.x),f.y);
}
vec3 illuminate(vec3 base,float shine){
 vec2 d=pos.xz-driver.xy;
 float z=dot(d,driver.zw), x=dot(d,vec2(-driver.w,driver.z));
 float dist=length(d);
 float high=climate.w, storm=climate.z, haze=climate.y;
 float reach=mix(18.,30.,high)*(1.-.34*storm);
 float widening=.40+max(z-2.,0.)*.173;
 float side=abs(abs(x)-.64)/widening;
 float fade=(1.-smoothstep(3.,reach,z))*smoothstep(1.84,2.34,z);
 float beam=exp(-side*side*1.4)*fade*(1.-smoothstep(.4,1.+.064*z,pos.y));
 float wash=exp(-side*side*.33)*fade;
 vec3 light=vec3(.98,.88,1.)*(.56+.44*max(0.,N.y)) + vec3(.12,.21,.29)*max(0.,dot(N,normalize(vec3(-1.,.4,-.52))));
 vec3 glow=vec3(0.);
 for(int i=0;i<6;i++){
  vec2 v=pos.xz-lamps[i].xy;
  float r=dot(v,v);
  float power=lamps[i].z;
  vec3 tint=mix(vec3(.32,.64,1.),vec3(1.,.39,.09),lamps[i].w);
  float pool=power*exp(-r*.021)*max(0.,1.-.082*pos.y);
  light+=tint*pool*2.1;
  glow+=tint*(pool*.245+power*exp(-r*.23)*(.33+.36*shine));
 }
 vec3 hot=vec3(1.,.79,.39);
 glow+=hot*(beam*(.63+shine*.53)+wash*(.095+.14*haze));
 light+=hot*beam*2.0;
 float back=exp(-pow(abs(abs(x)-.64)*1.48,2.)-abs(z+2.65)*.83);
 glow+=vec3(.95,.048,.009)*back*(.5+brake*.85);
 float contact=(1.-smoothstep(.77,1.18,abs(x)))*(1.-smoothstep(1.9,2.66,abs(z)));
 vec3 color=(base*light+glow)*(1.-.81*contact);
 vec2 drift=pos.xz*vec2(.087,.17)-climate.x*vec2(.06+.54*storm,.042);
 float ice=cloud(drift);
 float veil=smoothstep(3.,mix(54.,17.,storm),dist);
 float f=clamp(veil*(.72+.37*haze)+haze*(.04+.11*ice),0.,1.);
 vec3 mist=mix(vec3(.063,.115,.222),vec3(.255,.373,.565),haze*(.44+.56*ice));
 color=mix(color,mist,f);
 return color;
}
