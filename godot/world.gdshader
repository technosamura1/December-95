shader_type spatial;
render_mode unshaded,cull_disabled;
#include "res://winter.gdshaderinc"
void vertex(){
 pos=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;
 N=normalize(MODEL_NORMAL_MATRIX*NORMAL);
}
void fragment(){
 vec3 albedo=COLOR.rgb;
 float tag=COLOR.a;
 float facing=dot(N,normalize(vec3(-.55,.75,-.37)));
 vec3 col=(albedo*.37+.037)*vec3(.52,.68,1.05)*(.69+.31*facing);
 if(tag<.85)col=mix(col,vec3(.32,.433,.615),smoothstep(.37,.78,N.y));
 if(tag<.16){
  float seed=hsh(floor(vec2((pos.x+pos.z)*.53,pos.y*.34)));
  col=seed>.57?vec3(1.,.545,.183)*(.48+seed*.66):vec3(.034,.07,.123);
 }
 if(tag>.93)col=albedo;
 ALBEDO=illuminate(col,0.);
}
