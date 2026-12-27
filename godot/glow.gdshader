shader_type spatial;
render_mode unshaded,blend_add,depth_draw_never,cull_disabled;
uniform vec4 tint : source_color;
void vertex(){
 MODELVIEW_MATRIX=VIEW_MATRIX*mat4(INV_VIEW_MATRIX[0],INV_VIEW_MATRIX[1],INV_VIEW_MATRIX[2],MODEL_MATRIX[3]);
}
void fragment(){
 float d=length(UV-.5);
 ALBEDO=tint.rgb;
 ALPHA=tint.a*(exp(-d*8.)+.47*exp(-d*d*180.)+.7*exp(-d*d*4900.))*(1.-smoothstep(.32,.5,d));
}
