extends Control
var game
var font=FontVariation.new()
var amber=Color("ffc067")
var soft=Color("9bb8dc")
var paper=Color("eef5ff")
var ink=Color(.021,.042,.094,.86)
var flakes=[]
var wind=0.
var fall_offset=0.
func _ready():
 font.base_font=preload("res://art/latin.ttf")
 font.fallbacks=[preload("res://art/cyrillic.ttf")]
 var random=RandomNumberGenerator.new()
 random.seed=441
 for i in 720:flakes.append(Vector3(random.randf(),random.randf(),random.randf()))
 mouse_filter=Control.MOUSE_FILTER_IGNORE
 set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
func txt(p:Vector2,text:String,sz=10,c=Color.WHITE,alignment=HORIZONTAL_ALIGNMENT_LEFT,width=-1):
 draw_string(font,p+Vector2(1,1),text,alignment,width,sz,Color(.01,.012,.03,.77))
 draw_string(font,p,text,alignment,width,sz,c)
func timer(t):
 return "%02d:%02d.%02d"%[int(t/60),int(t)%60,int(t*100)%100]
func _draw():
 if game==null:return
 var w=size.x
 var h=size.y
 var g=game
 var time=g.clock
 var amt=g.storm
 for i in int(flakes.size()*g.flakes):
  var a=flakes[i]
  var drift=wind*(a.z+.61)
  var fall=fall_offset*(a.z+.48)
  var p=Vector2(fposmod(w*a.x-drift+sin(a.y*34.+time)*5.,w),fposmod(h*a.y+fall,h))
  var c=Color(.82,.93,1.,.23+a.z*.56)
  draw_line(p,p+Vector2(-.42-amt*2.5,.88)*(a.z+.45),c,1.)
 if g.flash>0:draw_rect(Rect2(0,0,w,h),Color(1,.19,.07,g.flash*.31))
 var m=clampi(int(g.s-32.),0,2000)
 draw_rect(Rect2(13,13,175,35),ink)
 draw_rect(Rect2(13,13,3,35),amber)
 txt(Vector2(23,27),"СЕВЕРНЫЙ ТРАКТ",10,amber)
 txt(Vector2(23,40),"%04d / 2000 М"%m,10,paper)
 txt(Vector2(125,40),timer(g.run_time),10,soft)
 draw_rect(Rect2(13,48,175,2),Color("334563"))
 draw_rect(Rect2(13,48,maxf(3.,175.*m/2000.),2),amber)
 txt(Vector2(w-198,25),["АВТО","ЯСНО","СНЕГ","МЕТЕЛЬ","ТУМАН"][g.weather]+("   /   ДАЛЬНИЙ" if g.car.high else "   /   БЛИЖНИЙ"),10,paper,HORIZONTAL_ALIGNMENT_RIGHT,184)
 if g.caption>0 and g.last_part!="":
  txt(Vector2(0,73),g.last_part.to_upper(),16,paper,HORIZONTAL_ALIGNMENT_CENTER,w)
 draw_rect(Rect2(w-126,h-61,112,47),ink)
 txt(Vector2(w-118,h-46),"BMW  525i  /  E34",10,soft)
 txt(Vector2(w-119,h-20),"%03d"%int(abs(g.speed)*3.6),24,paper)
 txt(Vector2(w-57,h-22),"КМ/Ч",10,amber)
 var gear="R" if g.speed<-.1 else str(1+int(g.speed>12)+int(g.speed>21)+int(g.speed>32)+int(g.speed>45))
 txt(Vector2(w-32,h-22),gear,16,amber)
 if !g.started:
  draw_rect(Rect2(13,h-61,271,47),ink)
  txt(Vector2(23,h-46),"ДЕКАБРЬ 1995    /    2 КМ",10,amber)
  txt(Vector2(23,h-33),"WASD   ЕХАТЬ     SPACE   РУЧНИК     ESC   МЕНЮ",10,paper)
  txt(Vector2(23,h-21),"F   ПОГОДА      L   ФАРЫ      C   КАМЕРА",10,soft)
 elif g.flank:txt(Vector2(15,h-21),"СНЕГ  /  R  НА ТРАССУ",10,amber)
 elif g.flash>0:txt(Vector2(15,h-21),"УДАР",10,amber)
 elif g.slip:txt(Vector2(15,h-21),"ЗАНОС",10,amber)
 if g.paused or g.finished:
  draw_rect(Rect2(0,0,w,h),Color(.015,.031,.077,.55))
  var a=Vector2(floor(w*.5)-155,floor(h*.5)-81)
  draw_rect(Rect2(a,Vector2(310,162)),Color("0b142b"))
  draw_rect(Rect2(a,Vector2(310,3)),amber)
  txt(a+Vector2(17,30),"ФИНИШ" if g.finished else "ПАУЗА",16,amber)
  if g.finished:
   txt(a+Vector2(17,62),timer(g.run_time),24,paper)
   txt(a+Vector2(17,85),"РЕКОРД   "+timer(g.best)+"    /    УДАРЫ   "+str(g.bumps),10,soft)
  else:
   txt(a+Vector2(17,52),"WASD   ЕХАТЬ    SPACE   РУЧНИК    R   НА ТРАССУ")
   txt(a+Vector2(17,70),"C   КАМЕРА    L   ФАРЫ    F   ПОГОДА    M   ЗВУК")
   txt(a+Vector2(17,88),"F11   ПОЛНЫЙ ЭКРАН    ESC   ПРОДОЛЖИТЬ",10,soft)
   txt(a+Vector2(17,107),"ГЕЙМПАД    RT / LT   ПЕДАЛИ    A   РУЧНИК",10,soft)
  txt(a+Vector2(17,143),"ENTER   СНАЧАЛА        Q   ВЫХОД",10,amber)
