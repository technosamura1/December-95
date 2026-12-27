shader_type canvas_item;
uniform sampler2D frame:hint_screen_texture,filter_nearest,repeat_disable;
void fragment(){
 vec2 uv=SCREEN_UV;
 vec3 c=texture(frame,uv).rgb;
 vec2 d=(uv-.5)*vec2(1.11,.92);
 float vign=1.-.68*dot(d,d);
 vec2 p=FRAGCOORD.xy;
 float noise=fract(52.982*fract(dot(floor(p),vec2(.06711056,.00583715))));
 c*=vign;
 c=pow(c,vec3(.925,.946,.94));
 c=floor(c*36.+noise*.82+.13)/36.;
 COLOR=vec4(c,1.);
}
