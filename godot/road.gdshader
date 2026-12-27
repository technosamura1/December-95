shader_type spatial;
render_mode unshaded,cull_disabled;
#include "res://winter.gdshaderinc"
void vertex(){
 pos=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;N=vec3(0.,1.,0.);
}
void fragment(){
 float x=abs(UV.x),s=UV.y,w=UV2.x,ice=UV2.y;
 float grain=hsh(floor(pos.xz*12.));
 float rough=cloud(pos.xz*.82);
 float strip=cloud(vec2(x*4.,s*.062));
 float patch=cloud(vec2(x*1.2,s*.112));
 float edge=smoothstep(w-.58,w+.66,x+rough*.47-.2);
 float snow=smoothstep(.47,.98,patch*.47+strip*.27+rough*.19+climate.z*.25);
 float rut=1.-smoothstep(.06,.28,abs(abs(x-w*.5)-.78));
 vec3 bed=vec3(.084,.128,.226)+vec3(.043,.073,.113)*(rough+strip-.7);
 bed+=ice*vec3(.04,.11,.16)*(.28+.72*patch);
 bed+=vec3(.158,.19,.223)*snow;
 bed*=1.-rut*.36;
 float line=step(x,.082)*step(mod(s,9.),3.9)+step(abs(x-w+.4),.064);
 bed+=vec3(.32,.32,.295)*line*(.12+.88*rough)*(1.-snow);
 vec3 bank=mix(vec3(.12,.19,.315),vec3(.36,.46,.628),.24+.53*rough+.22*patch);
 vec3 terrain=mix(bed,bank,edge)+vec3(.09)*(grain-.5);
 float gust=cloud(pos.xz*vec2(.24,1.05)-climate.x*vec2(1.46,.27));
 terrain+=vec3(.15,.185,.21)*smoothstep(.49,.84,gust)*climate.z;
 ALBEDO=illuminate(terrain,(.23+.67*ice+.42*rut)*(.4+grain));
}
