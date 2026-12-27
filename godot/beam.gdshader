shader_type spatial;
render_mode unshaded,blend_add,cull_disabled,depth_draw_never;
uniform float haze;
void fragment(){
 float z=1.-UV.y;
 float wx=(UV.x-.5)/(.029+.48*z);
 ALBEDO=vec3(1.,.8,.4);
 ALPHA=(.17+.34*haze)*exp(-wx*wx*3.2)*pow(1.-z,1.8);
}
