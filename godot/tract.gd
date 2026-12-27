extends Node3D
const START = 50.0
const END = 2050.0
var road=ShaderMaterial.new()
var world=ShaderMaterial.new()
var geo:Array
var areas:Array
var meshes={}
var stretches=[]
var lights=[]
var amber=StandardMaterial3D.new()
var glow=ShaderMaterial.new()
var materials=[]
var models=[]
var surfaces=[]
var maps={}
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
 world.shader=preload("res://world.gdshader")
 road.shader=preload("res://road.gdshader")
 glow.shader=preload("res://glow.gdshader")
 glow.set_shader_parameter("tint",Color(1,.48,.122,1.4))
 amber.shading_mode=BaseMaterial3D.SHADING_MODE_UNSHADED
 amber.albedo_color=Color("fff4b7")
 var textures={"noiseTex":"noise.png","asphaltTex":"asphalt_diff.jpg","asphaltNor":"asphalt_nor.jpg","snowTex":"snow_diff.jpg","snowNor":"snow_nor.jpg","facadeTex":"plaster_facade_diff.jpg","propTex":"concrete_diff.jpg","woodTex":"wood_diff.jpg","metalTex":"metal_diff.jpg","cliffTex":"cliff_diff.jpg","brickTex":"brick_old_diff.jpg","corrugatedTex":"corrugated_metal_diff.jpg","slateTex":"slate_roof_diff.jpg","plasterTex":"plaster_facade_diff.jpg","slushTex":"slush_mud_diff.jpg","asphaltSnowTex":"asphalt_snow_diff.jpg"}
 for key in textures:maps[key]=load("res://maps/"+textures[key])
 bind_lighting(road)
 bind_lighting(world)
 world.set_shader_parameter("uBaseColor",Vector3.ONE)
 bake("sedan_90s",data.meta.sedan_90s)
 var source=stream("models")
 for meta in JSON.parse_string(FileAccess.get_file_as_string("res://tract/catalog.json")):
  models.append(read_mesh(source,false))
  if meta[1]<0:
   surfaces.append(road)
   continue
  var mat=ShaderMaterial.new()
  mat.shader=world.shader
  bind_lighting(mat)
  var color=meta[2]
  mat.set_shader_parameter("uBaseColor",Vector3(color[0],color[1],color[2]))
  mat.set_shader_parameter("uRole",float(meta[1]))
  mat.set_shader_parameter("uLitWindows",1. if meta[4] else 0.)
  mat.set_shader_parameter("uRoofY",maxf(4.,meta[5]-2.9))
  var texture="res://maps/"+meta[0]+".png"
  if meta[3] and ResourceLoader.exists(texture):
   mat.set_shader_parameter("uMap",load(texture))
   mat.set_shader_parameter("uHasMap",1.)
  surfaces.append(mat)
 for i in 18:load_section(i)

func bind_lighting(mat):
 materials.append(mat)
 for key in maps:mat.set_shader_parameter(key,maps[key])
 mat.set_shader_parameter("highway",1.)
 mat.set_shader_parameter("headSides",Vector2.ONE)
 mat.set_shader_parameter("bodyY",.63)
 mat.set_shader_parameter("tailLight",1.)
 mat.set_shader_parameter("dimensions",PackedFloat32Array([2.,2.,2.]))
 var far=Vector4(5000,5000,0,-1)
 mat.set_shader_parameter("traffic",PackedVector4Array([far,far,far]))

# Little-endian, byte-count-prefixed mesh arrays from the browser route.
func stream(id):
 var io=StreamPeerBuffer.new()
 io.data_array=FileAccess.get_file_as_bytes("res://tract/"+id+".bin").decompress_dynamic(64000000,FileAccess.COMPRESSION_GZIP)
 return io

func buf(io)->PackedByteArray:
 var length=io.get_u32()
 return io.get_data(length)[1] if length else PackedByteArray()

func read_mesh(io,terrain):
 var a=[]
 a.resize(Mesh.ARRAY_MAX)
 a[Mesh.ARRAY_VERTEX]=buf(io).to_vector3_array()
 a[Mesh.ARRAY_NORMAL]=buf(io).to_vector3_array()
 var uv=buf(io)
 if uv.size():a[Mesh.ARRAY_TEX_UV]=uv.to_vector2_array()
 if terrain:
  a[Mesh.ARRAY_COLOR]=buf(io).to_color_array()
  var flag=PackedVector2Array()
  flag.resize(a[Mesh.ARRAY_VERTEX].size())
  flag.fill(Vector2(5.,0.))
  a[Mesh.ARRAY_TEX_UV2]=flag
 a[Mesh.ARRAY_INDEX]=buf(io).to_int32_array()
 var mesh=ArrayMesh.new()
 mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,a)
 return mesh

func vec(d,j):
 return Vector3(d[j],d[j+1],d[j+2])

func load_section(k):
 var io=stream("zone%02d"%k)
 var part=Node3D.new()
 part.name="Section_%02d"%k
 add_child(part)
 part.position.z=-120.*k
 stretches.append(part)
 var surface=MeshInstance3D.new()
 surface.mesh=read_mesh(io,true)
 surface.material_override=road
 part.add_child(surface)
 var lamps=buf(io).to_float32_array()
 for j in range(0,lamps.size(),4):
  var lamp=vec(lamps,j)
  lights.append(Vector4(lamp.x,lamp.y,lamp.z+part.position.z,lamps[j+3]))
  if lamp.y>5.:flare(part,lamp+Vector3(.08,.16,.1),4.1,glow)
 for group in io.get_u32():
  var id=io.get_u32()
  var d=buf(io).to_float32_array()
  var mm=MultiMesh.new()
  mm.transform_format=MultiMesh.TRANSFORM_3D
  mm.use_colors=true
  mm.use_custom_data=true
  mm.mesh=models[id]
  mm.instance_count=int(d.size()/16.)
  for i in mm.instance_count:
   var j=i*16
   mm.set_instance_transform(i,Transform3D(Basis(vec(d,j),vec(d,j+3),vec(d,j+6)),vec(d,j+9)))
   mm.set_instance_color(i,Color(d[j+12],d[j+13],d[j+14]))
   mm.set_instance_custom_data(i,Color(d[j+15]/16.,0,0,0))
  var instance=MultiMeshInstance3D.new()
  instance.multimesh=mm
  instance.material_override=surfaces[id]
  part.add_child(instance)
 part.visible=k==0

func update_view(car:Vector3,heading:float,climate:Vector4,braking:float,sunset:float,running:bool):
 for part in stretches:
  part.visible=absf(part.position.z-60.-car.z)<128.
 var nearby=lights.filter(func(l):return absf(l.z-car.z)<60.)
 nearby.sort_custom(func(a,b):return absf(a.z-car.z)<absf(b.z-car.z))
 var lamps=PackedVector4Array(nearby)
 lamps.resize(9)
 var cover=1. if region(-car.z)=="Тоннель Северный" else 0.
 var wind=.25+climate.z
 var params={"lights":lamps,"car":Vector4(car.x,car.z,sin(heading),-cos(heading)),"rotation":Basis(Vector3.UP,heading),"night":Vector4(cover,0,.5,0),"winter":Vector4(wind,climate.z,climate.x*wind,1.-clampf(climate.y*.96,0,1)),"clock":climate.x,"flurry":climate.y,"storm":climate.z,"highBeam":climate.w,"head":1. if running else .38,"brake":braking,"sunset":sunset*.87}
 for mat in materials:
  for key in params:mat.set_shader_parameter(key,params[key])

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

