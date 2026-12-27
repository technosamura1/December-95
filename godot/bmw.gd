extends Node3D
var wheels=[]
var tails=[]
var beams=[]
var beam_mat=ShaderMaterial.new()
var tail_mat=StandardMaterial3D.new()
var red=ShaderMaterial.new()
var spin=0.
var lean=Node3D.new()
var tracks=ImmediateMesh.new()
var prints=[]
var last=Vector3.ZERO
var last_left=Vector3.ZERO
var last_right=Vector3.ZERO
var age=0.
var wake=[]
var high=false

func build(road):
 add_child(lean)
 var body=preload("res://art/e34-body.glb").instantiate()
 lean.add_child(body)
 body.rotation.y=-PI/2
 body.scale=Vector3.ONE*.862
 body.position=Vector3(0,.048,-.035)
 for m in body.find_children("*","MeshInstance3D",true,false):
  var mat=m.mesh.surface_get_material(0)
  if mat:
   var new_mat=mat.duplicate()
   new_mat.albedo_color=Color(.44,.57,.72)
   new_mat.metallic=.25
   new_mat.roughness=.31
   m.material_override=new_mat
 beam_mat.shader=preload("res://beam.gdshader")
 tail_mat.shading_mode=BaseMaterial3D.SHADING_MODE_UNSHADED
 tail_mat.albedo_color=Color("f92618")
 red.shader=preload("res://glow.gdshader")
 for side in [-1,1]:
  for axle in [-1.31,1.45]:
   var pivot=Node3D.new()
   add_child(pivot)
   pivot.position=Vector3(.789*side,.317,axle)
   var wheel=preload("res://art/e34-wheel.glb").instantiate()
   pivot.add_child(wheel)
   wheel.rotation.y=side*PI/2.
   wheel.scale=Vector3.ONE*.91
   wheels.append(pivot)
  road.box(lean,Vector3(.598*side,.66,2.402),Vector3(.49,.154,.079),tail_mat)
  tails.append(road.flare(lean,Vector3(.61*side,.679,2.472),2.85,red))
  road.box(lean,Vector3(.571*side,.586,-2.18),Vector3(.38,.136,.1),road.amber)
  road.flare(lean,Vector3(.562*side,.594,-2.255),1.32,road.glow)
  var beam=MeshInstance3D.new()
  var plane=PlaneMesh.new()
  plane.size=Vector2(1,1)
  beam.mesh=plane
  beam.material_override=beam_mat
  add_child(beam)
  beam.position.x=side*.59
  beams.append(beam)
  var p=CPUParticles3D.new()
  add_child(p)
  p.position=Vector3(side*.784,.24,1.62)
  p.local_coords=false
  p.amount=54
  p.lifetime=.86
  p.direction=Vector3(side*.45,.34,1.)
  p.gravity=Vector3(0,-.9,0)
  p.initial_velocity_min=1.2
  p.initial_velocity_max=3.6
  p.spread=26
  p.scale_amount_min=.11
  p.scale_amount_max=.53
  p.mesh=QuadMesh.new()
  var powder=StandardMaterial3D.new()
  powder.transparency=BaseMaterial3D.TRANSPARENCY_ALPHA
  powder.shading_mode=BaseMaterial3D.SHADING_MODE_UNSHADED
  powder.vertex_color_use_as_albedo=true
  powder.billboard_mode=BaseMaterial3D.BILLBOARD_ENABLED
  var cloud=GradientTexture2D.new()
  cloud.width=32
  cloud.height=32
  cloud.fill=GradientTexture2D.FILL_RADIAL
  cloud.fill_from=Vector2(.5,.5)
  cloud.fill_to=Vector2(.5,0.)
  cloud.gradient=Gradient.new()
  cloud.gradient.offsets=PackedFloat32Array([0.,.40,.75,1.])
  cloud.gradient.colors=PackedColorArray([Color.WHITE,Color(1.,1.,1.,.54),Color(1.,1.,1.,.14),Color(1.,1.,1.,0.)])
  powder.albedo_texture=cloud
  p.material_override=powder
  p.color_ramp=Gradient.new()
  p.color_ramp.colors=PackedColorArray([Color(.72,.79,1,.38),Color(.48,.63,.87,0)])
  p.emitting=false
  wake.append(p)
 var imprint=MeshInstance3D.new()
 imprint.mesh=tracks
 road.add_child(imprint)
 var ink=StandardMaterial3D.new()
 ink.shading_mode=BaseMaterial3D.SHADING_MODE_UNSHADED
 ink.transparency=BaseMaterial3D.TRANSPARENCY_ALPHA
 ink.vertex_color_use_as_albedo=true
 ink.cull_mode=BaseMaterial3D.CULL_DISABLED
 imprint.material_override=ink

func update_car(dt:float,vel:float,steer:float,braking:bool,loose:bool,sliding:bool,climate:Vector4):
 spin=fmod(spin-vel*dt/.317,TAU)
 for w in wheels:
  w.rotation=Vector3(spin,-steer*.4 if w.position.z<0 else 0.,0.)
 lean.rotation.z=lerpf(lean.rotation.z,steer*clampf(vel*.003,-.04,.065),dt*7.)
 lean.rotation.x=lerpf(lean.rotation.x,-.04 if braking else .005,dt*7.)
 red.set_shader_parameter("tint",Color(1,.04,.005,2.1 if braking else 1.1))
 tail_mat.albedo_color=Color("ff6951") if braking else Color("f12511")
 var reach=(26. if high else 16.)*(1.-climate.z*.36)
 for b in beams:
  b.scale=Vector3(9. if high else 6.,1,reach)
  b.position.z=-2.16-reach*.5
  b.position.y=.465
  b.rotation.x=-.22/reach
 beam_mat.set_shader_parameter("haze",climate.y)
 for p in wake:
  p.emitting=abs(vel)>1.5
  p.scale_amount_max=.65 if loose or sliding else .32+climate.z*.21
 age+=dt*(1.+climate.z*3.)
 var axle=position+transform.basis.z*1.45
 axle.y=.036
 if axle.distance_to(last)>.34 or prints.is_empty():
  var left=axle-transform.basis.x*.757
  var right=axle+transform.basis.x*.757
  if !prints.is_empty() and last.distance_to(axle)<8.:
   prints.append([age,last_left,last_right,left,right])
  else:prints.append([age,left,right,left,right])
  last_left=left
  last_right=right
  last=axle
 while prints.size()>125 or (!prints.is_empty() and age-prints.front()[0]>10.):prints.pop_front()
 tracks.clear_surfaces()
 if prints.is_empty():return
 tracks.surface_begin(Mesh.PRIMITIVE_TRIANGLES)
 for point in prints:
  var alpha=.68*(1.-smoothstep(2.,10.,age-point[0]))*(1.-smoothstep(14.,38.,position.distance_to(point[1])))
  if alpha<.02:continue
  var dx=(point[2]-point[1])*.11
  tracks.surface_set_color(Color(.029,.045,.102,alpha))
  for j in [1,2]:
   var a=point[j]
   var b=point[j+2]
   for v in [a-dx,a+dx,b+dx,b+dx,b-dx,a-dx]:tracks.surface_add_vertex(v)
 tracks.surface_end()
