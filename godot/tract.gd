extends Node3D
# Samples of the original seed 1995 at two metre intervals. +s is north (-Z).
const END = 2032.0
const START = 32.0
var road := ShaderMaterial.new()
var world := ShaderMaterial.new()
var geo: Array
var areas: Array
var meshes := {}
var stretches := []
var lights := []
var rng := RandomNumberGenerator.new()
var amber := StandardMaterial3D.new()
var glow := ShaderMaterial.new()
var iron := StandardMaterial3D.new()

func sample(s: float) -> Vector3:
 var t = clampf(s*.5,0,geo.size()-1.001)
 var a = geo[int(t)]
 var b = geo[int(t)+1]
 return Vector3(a[0],a[1],a[2]).lerp(Vector3(b[0],b[1],b[2]),t-floor(t))

func tangent(s: float) -> float:
 return atan((sample(s+2).x-sample(s-2).x)*.25)

func region(s: float) -> String:
 return areas[clampi(int(s/120),0,areas.size()-1)][1]

func build():
 var data = JSON.parse_string(FileAccess.get_file_as_string("res://route.json"))
 geo=data.geo
 areas=data.areas
 rng.seed=1995
 world.shader=preload("res://world.gdshader")
 road.shader=preload("res://road.gdshader")
 glow.shader=preload("res://glow.gdshader")
 glow.set_shader_parameter("tint",Color(1,.48,.122,1.4))
 amber.shading_mode=BaseMaterial3D.SHADING_MODE_UNSHADED
 amber.albedo_color=Color("fff4b7")
 iron.shading_mode=BaseMaterial3D.SHADING_MODE_UNSHADED
 iron.albedo_color=Color("1a2441")
 for item in data.meta:
  bake(item,data.meta[item])
 build_fir()
 for k in 36:
  var chunk=Node3D.new()
  chunk.name="Section_%02d"%k
  add_child(chunk)
  stretches.append(chunk)
  surface(chunk,60*k)
  decorate(chunk,k)
  chunk.visible=k<2

# Collapse all material slots to one vertex-coloured surface per model.
func bake(id: String, meta: Array):
 var scene=load("res://art/"+id+".glb").instantiate()
 var node=scene.find_children("*","MeshInstance3D",true,false)[0]
 var src=node.mesh
 var box=node.get_aabb()
 var sc = float(meta[0])/box.size.y
 var origin=Vector3(box.get_center().x,box.position.y,box.get_center().z)
 var st=SurfaceTool.new()
 st.begin(Mesh.PRIMITIVE_TRIANGLES)
 var first=0
 for i in src.get_surface_count():
  var mat=src.surface_get_material(i)
  var m=mat.resource_name.to_lower()
  if m.begins_with("flor_") or m=="folha":continue
  var col:Color=mat.albedo_color
  col.a=.52
  if m in ["vidro","glass","light"] and id!="sedan_90s":col.a=.09
  if m in ["snow","grama","piso"]:col=Color(.284,.389,.568,1)
  if m in ["green","verde","verde_escuro"]:col=Color(.034,.102,.12,.48)
  if m in ["vidro_escuro","black","dark","escuro"]:col=Color(.055,.087,.135,.38)
  var a=src.surface_get_arrays(i)
  var vs:PackedVector3Array=a[Mesh.ARRAY_VERTEX]
  var ns:PackedVector3Array=a[Mesh.ARRAY_NORMAL]
  for j in vs.size():
   st.set_color(col)
   st.set_normal(ns[j])
   st.add_vertex((vs[j]-origin)*Vector3(meta[1],1,meta[2])*sc)
  if a[Mesh.ARRAY_INDEX]!=null:
   for j in a[Mesh.ARRAY_INDEX]:st.add_index(first+j)
  else:
   for j in vs.size():st.add_index(first+j)
  first+=vs.size()
 meshes[id]=st.commit()
 scene.free()

func surface(parent:Node3D, start:int):
 var st=SurfaceTool.new()
 st.begin(Mesh.PRIMITIVE_TRIANGLES)
 var edges=[-85.,-18.,-8.,-6.,0.,6.,8.,18.,85.]
 for i in range(31):
  var s=start+i*2
  var a=sample(s)
  for x in edges:
   st.set_normal(Vector3.UP)
   st.set_uv(Vector2(x,s))
   st.set_uv2(Vector2(a.y,a.z))
   var height=0.
   if (s>=720 and s<=840) or (s>=1080 and s<=1320):
    height=-minf(3.,maxf(0.,(absf(x)-6.)*.6))
   st.add_vertex(Vector3(a.x+x,height,-s))
  if i:
   for j in range(8):
    var v=(i-1)*9+j
    for n in [0,1,9,1,10,9]:st.add_index(v+n)
 var mesh=MeshInstance3D.new()
 mesh.mesh=st.commit()
 mesh.material_override=road
 parent.add_child(mesh)

func prop(parent: Node3D, id:String, s:float, offset:float, scale_factor=1., angle=0.):
 var item=MeshInstance3D.new()
 item.mesh=meshes[id]
 item.material_override=world
 parent.add_child(item)
 item.position=Vector3(sample(s).x+offset,0,-s)
 item.rotation.y=angle
 item.scale=Vector3.ONE*scale_factor
 return item

func box(parent:Node3D,p:Vector3,sz:Vector3,mat:Material) -> MeshInstance3D:
 var item=MeshInstance3D.new()
 var mesh=BoxMesh.new()
 mesh.size=sz
 item.mesh=mesh
 item.material_override=mat
 parent.add_child(item)
 item.position=p
 return item

func flare(parent:Node3D,p:Vector3,diameter:float,mat:Material):
 var quad=MeshInstance3D.new()
 var q=QuadMesh.new()
 q.size=Vector2.ONE*diameter
 quad.mesh=q
 quad.material_override=mat
 parent.add_child(quad)
 quad.position=p
 quad.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
 return quad

func lantern(chunk:Node3D,s:float,side:float,h:float):
 var a=sample(s)
 var x=a.x+side*(a.y+1.5)
 box(chunk,Vector3(x,h*.5,-s),Vector3(.147,h,.147),iron)
 box(chunk,Vector3(x-side*1.08,h,-s),Vector3(2.27,.105,.105),iron)
 var tip=Vector3(x-side*2.12,h-.136,-s)
 box(chunk,tip,Vector3(.66,.18,.36),amber)
 flare(chunk,tip,8.,glow)
 lights.append(Vector4(tip.x,tip.z,1.,1.))

func decorate(chunk:Node3D,k:int):
 var s=k*60
 var kind=areas[int(k/2.)][0]
 var bridge=kind in ["gorge","bridge"]
 var city=kind in ["town","rest","stop","tunnel"]
 if !bridge:
  if city or k%2==0:
   lantern(chunk,s+7,-1.,6.6)
   lantern(chunk,s+37,1.,6.6)
  if city:
   if kind=="stop" and k%2==0:
    prop(chunk,"gas_station",s+31,-18,.88,PI/2)
   elif kind=="town":
    prop(chunk,"panel_5floor" if k%2==0 else "brick_3floor",s+28,-25,.95,PI*.5)
    prop(chunk,"wood_fence",s+10,-10,1.,PI*.5)
   elif k==0:
    prop(chunk,"cafe_roadside",s+44,-16,.82,PI*.5)
    prop(chunk,"bus_stop",s+20,-9,.92,PI*.5)
    prop(chunk,"sedan_90s",s+31,-8,1.,-.14)
   elif kind!="tunnel":
    prop(chunk,"village_wood" if k%2==0 else "garage_box",s+34,-17,.95,PI*.5)
    prop(chunk,"kiosk",s+15,-11,.97,PI*.5)
  if kind!="tunnel":
   for i in (34 if city else 70):
    var at=s+rng.randf_range(0,60)
    var flank=-1 if i%2==0 else 1
    var off=flank*rng.randf_range(11 if !city else 19,46)
    var id=["pine_snow_1","pine_snow_2","pine_snow_1","birch_dead_snow"][rng.randi_range(0,3)]
    if i%5<4:id="fir"
    var factor=rng.randf_range(.62,1.42)
    if flank>0 and off<20:factor*=.54
    if city and flank<0 and abs(at-s-30)<17:continue
    prop(chunk,id,at,off,factor,rng.randf_range(-PI,PI))
   for i in 24:
    var at=s+rng.randf_range(0,60)
    var off=(1 if i%2 else -1)*(sample(at).y+rng.randf_range(2.6,5.7))
    prop(chunk,"bush_snow" if i%3 else "rock_snow",at,off,rng.randf_range(.4,1.28),rng.randf()*TAU)
   if !city or k==0:
    for j in range(0,60,30):
     var a=s+j
     prop(chunk,"power_pole",a,-10)
     for wire in [-.79,.79]:
      var prev=Vector3(sample(a).x-10+wire,7.5,-a)
      for m in range(1,7):
       var at=a+m*5
       var v=Vector3(lerpf(sample(a).x,sample(a+30).x,m/6.)-10+wire,7.5-.8*sin(m*PI/6.),-at)
       var cable=box(chunk,(prev+v)*.5,Vector3(.052,.052,prev.distance_to(v)),iron)
       cable.look_at(v)
       prev=v
 if bridge or kind=="tunnel":
  var x=sample(s+30).x
  for side in [-1,1]:
   var off=x+side*6.2
   if kind=="tunnel":
    box(chunk,Vector3(off,1.25,-s-30),Vector3(.44,2.5,60),iron)
   for i in range(0,60,5):
    box(chunk,Vector3(off,.58,-s-i),Vector3(.16,1.16,.16),iron)
    if kind=="tunnel" and i%15==0:
     box(chunk,Vector3(off,2.7,-s-i),Vector3(.55,.4,.55),amber)
     flare(chunk,Vector3(off,2.74,-s-i),4.,glow)
   box(chunk,Vector3(off,.94,-s-30),Vector3(.19,.21,60),iron)
  if bridge:lantern(chunk,s+27,-1.,6.)
 if !city and !bridge:
  for dx in [-1,1]:
   for j in [0,20,40]:
    var a=s+j
    var off=sample(a).x+dx*(sample(a).y+.72)
    box(chunk,Vector3(off,.43,-a),Vector3(.17,.86,.17),iron)
    box(chunk,Vector3(off,.81,-a),Vector3(.19,.12,.19),amber)
 if k==1 or k==33:
  var at=94 if k==1 else 2032
  var x=sample(at).x
  for side in [-1,1]:box(chunk,Vector3(x+side*6,2.8,-at),Vector3(.21,5.6,.21),iron)
  box(chunk,Vector3(x,5.6,-at),Vector3(12.35,1.35,.2),iron)
  var sign=Label3D.new()
  sign.text="НЕВСК     ↑    2 км" if k==1 else "Ф И Н И Ш"
  sign.font=load("res://art/cyrillic.ttf")
  sign.pixel_size=.027
  sign.font_size=33
  sign.modulate=Color("ffda91")
  sign.position=Vector3(x,5.64,-at+.12)
  chunk.add_child(sign)

func update_view(car:Vector3,heading:float,climate:Vector4,braking:float):
 var start=clampi(int(-car.z/60.),0,35)
 for i in stretches.size():stretches[i].visible=abs(start-i)<=1 or i==start+2
 var near=PackedVector4Array()
 for light in lights:
  if abs(light.y-car.z)<64.:near.append(light)
 near.resize(6)
 for mat in [road,world]:
  mat.set_shader_parameter("driver",Vector4(car.x,car.z,sin(heading),-cos(heading)))
  mat.set_shader_parameter("climate",climate)
  mat.set_shader_parameter("lamps",near)
  mat.set_shader_parameter("brake",braking)

func build_fir():
 var st=SurfaceTool.new()
 st.begin(Mesh.PRIMITIVE_TRIANGLES)
 var snow=Color(.26,.37,.54,1)
 var needles=Color(.021,.069,.108,1)
 for level in 6:
  var y=.82+level*1.18
  var radius=2.31-level*.31
  for i in 11:
   var a=i*TAU/11.+level
   var b=(i+1)*TAU/11.+level
   var l=Vector3(cos(a)*radius,y+.19*sin(31.*a),sin(a)*radius)
   var r=Vector3(cos(b)*radius,y+.19*sin(31.*b),sin(b)*radius)
   var peak=Vector3(0,y+2.97-level*.12,0)
   var l2=l.lerp(peak,.12+.078*sin(a*21.))
   var r2=r.lerp(peak,.12+.078*sin(b*21.))
   for v in [l,r,l2,r,r2,l2]:
    st.set_color(needles)
    st.add_vertex(v)
   for v in [l2,r2,peak]:
    st.set_color(snow.darkened(.23*(.5+.5*sin(a*7.))))
    st.add_vertex(v)
 st.generate_normals()
 meshes.fir=st.commit()
