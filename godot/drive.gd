extends Node3D

const Road=preload("res://tract.gd")
const Car=preload("res://bmw.gd")
var road=Road.new()
var car=Car.new()
var cam=Camera3D.new()
var audio=preload("res://motor.gd").new()
var ui=preload("res://hud.gd").new()
var s=Road.START
var offset=2.38
var speed=0.
var steer=0.
var sideways=0.
var gas=0.
var brake=false
var slip=false
var flank=false
var clock=0.
var weather=0
var haze=.32
var storm=.12
var flakes=.6
var run_time=0.
var best=0.
var paused=false
var finished=false
var started=false
var flash=0.
var camera_mode=0
var bumps=0
var traffic=[]
var trial=false
var testing=false
var test_time=0.
var config=ConfigFile.new()
var last_part=""
var caption=3.

func _ready():
 var args=OS.get_cmdline_user_args()
 testing="--drive-test" in args
 trial="--shots" in args
 if config.load("user://tract.cfg")==OK:
  best=float(config.get_value("times","record",0.))
  audio.muted=config.get_value("options","mute",false)
 add_child(road)
 road.build()
 add_child(car)
 car.build(road)
 add_child(cam)
 cam.projection=Camera3D.PROJECTION_ORTHOGONAL
 cam.current=true
 cam.far=240
 var env=Environment.new()
 env.background_mode=Environment.BG_COLOR
 env.background_color=Color("101d38")
 env.ambient_light_source=Environment.AMBIENT_SOURCE_COLOR
 env.ambient_light_color=Color("b1cfff")
 env.ambient_light_energy=.78
 cam.environment=env
 var moon=DirectionalLight3D.new()
 add_child(moon)
 moon.rotation_degrees=Vector3(-49,-26,0)
 moon.light_color=Color("9ecaff")
 moon.light_energy=.82
 add_child(audio)
 var layer=CanvasLayer.new()
 add_child(layer)
 var grade=ColorRect.new()
 grade.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
 grade.mouse_filter=Control.MOUSE_FILTER_IGNORE
 var mat=ShaderMaterial.new()
 mat.shader=preload("res://grade.gdshader")
 grade.material=mat
 layer.add_child(grade)
 layer.add_child(ui)
 ui.game=self
 for i in 9:
  var other=road.prop(road,"sedan_90s",120+i*218,0.)
  for side in [-1,1]:
   road.box(other,Vector3(side*.58,.63,-1.77),Vector3(.31,.16,.12),road.amber)
   road.flare(other,Vector3(side*.58,.65,-1.87),1.95,road.glow)
   road.box(other,Vector3(side*.58,.63,1.79),Vector3(.39,.14,.1),car.tail_mat)
  traffic.append([other,120.+i*218,-1. if i%3!=1 else 1.,false])
 restart()
 display(0.)
 if trial:shots()

func restart():
 s=Road.START
 offset=2.38
 speed=0.
 sideways=0.
 steer=0.
 clock=0.
 bumps=0
 run_time=0.
 started=false
 paused=false
 finished=false
 flash=0.
 caption=4.
 car.prints.clear()
 for i in traffic.size():
  traffic[i][1]=120.+i*218
  traffic[i][3]=false
 if testing:weather=3
 gas=0.;brake=false;slip=false;flank=false;last_part=""

func save_options():
 if trial or testing:return
 config.set_value("times","record",best)
 config.set_value("options","mute",audio.muted)
 config.save("user://tract.cfg")

func _input(event):
 if event is InputEventKey and event.echo:return
 if !event.is_pressed():return
 var key=event.keycode if event is InputEventKey else 0
 var pad=event.button_index if event is InputEventJoypadButton else -1
 if key==KEY_R or pad==JOY_BUTTON_Y:
  if finished:restart()
  elif !paused:
   offset=2.38;speed=0.;sideways=0.;steer=0.;car.prints.clear()
 elif key in [KEY_ESCAPE,KEY_P] or pad==JOY_BUTTON_START:
  if !finished:paused=!paused
 elif key==KEY_L or pad==JOY_BUTTON_X:car.high=!car.high
 elif key==KEY_F or pad==JOY_BUTTON_RIGHT_SHOULDER:weather=(weather+1)%5
 elif key==KEY_C or pad==JOY_BUTTON_LEFT_SHOULDER:camera_mode=(camera_mode+1)%2
 elif key==KEY_M:
  audio.muted=!audio.muted
  save_options()
 elif key==KEY_F11:
  get_window().mode=Window.MODE_WINDOWED if get_window().mode==Window.MODE_FULLSCREEN else Window.MODE_FULLSCREEN
 elif key==KEY_ENTER or pad==JOY_BUTTON_A:
  if finished or paused:restart()
 elif (key==KEY_Q or pad==JOY_BUTTON_BACK) and (paused or finished):get_tree().quit()

func pedal(a,b):
 return 1. if Input.is_key_pressed(a) or Input.is_key_pressed(b) else 0.

func _physics_process(dt):
 if paused or finished or trial:return
 var turn=pedal(KEY_D,KEY_RIGHT)-pedal(KEY_A,KEY_LEFT)
 var throttle=pedal(KEY_W,KEY_UP)
 var stop=pedal(KEY_S,KEY_DOWN)
 var hand=Input.is_key_pressed(KEY_SPACE)
 if !Input.get_connected_joypads().is_empty():
  var pad=Input.get_connected_joypads()[0]
  var ax=Input.get_joy_axis(pad,JOY_AXIS_LEFT_X)
  if abs(ax)>.14:turn=sign(ax)*(abs(ax)-.14)/.86
  throttle=maxf(throttle,Input.get_joy_axis(pad,JOY_AXIS_TRIGGER_RIGHT))
  stop=maxf(stop,Input.get_joy_axis(pad,JOY_AXIS_TRIGGER_LEFT))
  hand=hand or Input.is_joy_button_pressed(pad,JOY_BUTTON_A)
 if testing:
  throttle=1.
  turn=clampf((2.4-offset)*.35-sideways*.07,-1.,1.)
  test_time+=dt
  if test_time>110:
   push_error("Test timed out")
   get_tree().quit(1)
 simulate(dt,turn,throttle,stop,hand)
 if testing and finished:
  print("PASS: ",s-Road.START," m / ",run_time," s, contacts ",bumps," speed ",speed)
  get_tree().quit(0)

# Road-relative steering keeps small taps useful. Longitudinal speed, lateral tyre
# response and yaw are separate. The route supplies both curvature and grip.
func simulate(dt,turn,throttle,stop,hand):
 clock+=dt
 flash=maxf(0,flash-dt)
 caption=maxf(0,caption-dt)
 if throttle>.05 or stop>.05:started=true
 if started:run_time+=dt
 var section=road.sample(s)
 var theta=road.tangent(s)
 var half=section.y*cos(theta)
 flank=abs(offset)>half-.18
 var ice=section.z
 var grip=(1.-.4*ice)*(1.-.19*storm)*(.62 if flank else 1.)
 steer=move_toward(steer,turn,dt*(6.8 if abs(turn)<abs(steer) else 3.85))
 brake=stop>.04 and speed>0 or hand
 gas=throttle
 if throttle>.02:
  speed=move_toward(speed,63.89,dt*throttle*(13. if speed<0 else (6.5-.058*speed)*grip))
 elif stop>.02:
  speed=move_toward(speed,-9.,dt*stop*(11.7*grip if speed>0 else 4.8))
 else:speed=move_toward(speed,0.,dt*(.94+.00064*speed*speed))
 if hand:speed=move_toward(speed,0.,dt*5.6)
 if flank:speed=move_toward(speed,0.,dt*(.028*speed*speed+.31))
 var v=absf(speed)
 var curve=(road.tangent(s+3)-road.tangent(s-3))/6.
 var pull=clampf(-curve*speed*v*.11,-5.4,5.4)
 slip=hand and v>4.
 var target=steer*sign(speed)*minf(v*.76,9.+v*.087)+pull
 if slip:target*=1.4
 sideways=lerpf(sideways,target,1.-exp(-dt*grip*(2.6 if slip else 9.5)))
 offset+=sideways*dt
 s=clampf(s+speed*cos(theta)*dt,8.,Road.END)
 if s<=8.:speed=maxf(speed,0.)
 var bound=half+(.31 if road.areas[int(s/120)][0] in ["gorge","bridge","tunnel"] else 1.95)
 if abs(offset)>bound:
  offset=sign(offset)*bound
  if abs(sideways)>1.8 and flash<=0.:
   flash=.31;speed*=.69;bumps+=1
  sideways=-sideways*.26
 for t in traffic:
  if started:t[1]+=dt*t[2]*(14. if t[2]>0 else 18.)
  if t[1]<-35:t[1]+=2150.;t[3]=false
  if t[1]>2110:t[1]-=2145.;t[3]=false
  if abs(t[1]-s)>10:t[3]=false
  if !t[3] and abs(t[1]-s)<3.95 and abs(offset-t[2]*2.35)<1.72:
   t[3]=true;flash=.51;bumps+=1
   speed*=.47 if t[2]>0 else .22
   sideways=5. if offset>t[2]*2.35 else -5.
 if s>=Road.END:
  finished=true
  if best<=0 or run_time<best:best=run_time
  save_options()

func display(dt):
 var theta=road.tangent(s)
 var heading=theta+clampf(atan2(sideways,maxf(5.,abs(speed))),-.5,.5)*sign(speed)+steer*(.28 if slip else .057)
 car.position=Vector3(road.sample(s).x+offset/cos(theta),0,-s)
 car.rotation.y=-heading
 var name_now=road.region(s)
 if name_now!=last_part:
  last_part=name_now;caption=3.
 var gust=.74+.17*sin(clock*.58)+.09*sin(clock*1.33)
 var front=smoothstep(.19,.89,sin((s-420.)*.006))
 var density=[front*gust,0.,0.,gust,0.][weather]
 storm=lerpf(storm,density,minf(1.,dt*2.4))
 haze=lerpf(haze,[.23+.72*storm,.06,.33,.93,.92][weather],minf(1.,dt*2.4))
 flakes=lerpf(flakes,[.54+.46*storm,0.,.59,1.,.045][weather],minf(1.,dt*2.4))
 var climate=Vector4(clock,haze,storm,float(car.high))
 road.update_view(car.position,heading,climate,float(brake))
 ui.wind+=dt*(12.+storm*92.+speed*.89)
 ui.fall_offset+=dt*(33.+storm*28.+speed*.62)
 car.update_car(dt,speed,steer,brake,flank,slip,climate)
 for t in traffic:
  var other=t[0]
  other.visible=abs(t[1]-s)<57
  if other.visible:
   var a=road.tangent(t[1])
   other.position=Vector3(road.sample(t[1]).x+t[2]*2.35/cos(a),0,-t[1])
   other.rotation.y=-a+(PI if t[2]<0 else 0.)
 var forward=clampf(3.7+speed*.135,1.,10.)
 var look=car.position+Vector3(sin(theta)*forward,0,-cos(theta)*forward)
 cam.size=(42. if camera_mode==0 else 29.)+minf(10.,abs(speed)*.27)
 cam.keep_aspect=Camera3D.KEEP_WIDTH
 cam.size*=maxf(1.,get_viewport().get_visible_rect().size.aspect()/1.85)
 cam.position=look+Vector3(42,57,52)
 cam.look_at(look)
 ui.queue_redraw()

func _process(dt):
 if !paused and !finished and !trial:display(minf(dt,.08))
 else:ui.queue_redraw()
 if !testing and !trial:audio.sound(dt,speed,gas,float(slip),storm,!paused and !finished)

func shots():
 for station in [32.,157.,887.,1830.]:
  s=station
  if station>32.:started=true;speed=26.;car.high=true
  weather=3 if s==157 else 2
  s-=20. if started else 0.
  for i in 25:
   if started:s+=.8
   clock+=.05
   display(.05)
  await RenderingServer.frame_post_draw
  await RenderingServer.frame_post_draw
  get_viewport().get_texture().get_image().save_png("user://shot%d.png"%station)
 get_tree().quit()
