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

const KEYCAP=preload("res://skin/btn-dark.png")
const BUTTON=preload("res://skin/btn-amber.png")
const ICON=preload("res://skin/btn-sq-dark.png")
const PANEL=preload("res://skin/panel-dark.png")
const GOLD=Color("ffac42")

func digit(origin:Vector2,value:int):
 var mask=[63,6,91,79,102,109,125,7,127,111][value] if value>=0 else 0
 var segments=[Rect2(2,0,6,1.5),Rect2(7,1,1.5,6),Rect2(6,8,1.5,6),Rect2(1,14,6,1.5),Rect2(0,8,1.5,6),Rect2(1,1,1.5,6),Rect2(1,7,6,1.5)]
 for i in 7:
  var r=segments[i]
  r.position+=origin
  draw_rect(r,GOLD if mask&(1<<i) else Color("27190e"))

func dash(g,x,y):
 var pos=Vector2(x,y)
 draw_rect(Rect2(pos-Vector2(1,1),Vector2(137,46)),Color("080914"))
 draw_rect(Rect2(pos,Vector2(135,44)),Color("4a5981"))
 draw_rect(Rect2(pos+Vector2(1,1),Vector2(132,41)),Color("130c09"))
 var m=clampi(int(g.s-50.),0,2000)
 var kmh=int(absf(g.speed)*3.6)
 var gear=0 if kmh<1 else 1+int(kmh>43)+int(kmh>76)+int(kmh>115)+int(kmh>162)
 var minutes=965+int(g.run_time*1.11) if !g.night_mode else 1065+int(g.run_time*.2)
 var rpm=g.audio.rpm*.001 if g.engine_on and !g.trial else (0. if !g.engine_on else .86+kmh/[1.,9.,16.,23.,33.,42.][gear])
 txt(pos+Vector2(5,8),"ДАЛЬН." if g.car.high else "БЛИЖ.",8,Color("88c7ff") if g.car.high else Color("7c684c"))
 txt(pos+Vector2(36,8),"ABS   E-34",8,Color("b37c40"))
 txt(pos+Vector2(79,8),"%02d:%02d  -4°C"%[int(minutes/60)%24,minutes%60],8,GOLD)
 for i in 41:
  var active=i<rpm*6.
  draw_rect(Rect2(x+6+i*3,y+11,2,3),(GOLD if i<33 else Color("ef5325")) if active else Color("39220e"))
 for i in 3:
  var power=int(pow(10.,2-i))
  digit(pos+Vector2(5+i*11,17),int(kmh/power)%10 if kmh>=power or i==2 else -1)
 txt(pos+Vector2(37,31),"КМ/Ч",8,GOLD)
 txt(pos+Vector2(60,23),"ПУТЬ",8,Color("b77a36"))
 txt(pos+Vector2(60,32),"%.2f КМ"%(m*.001),8,GOLD)
 draw_rect(Rect2(x+110,y+16,19,17),Color("533310"),false,1)
 txt(pos+Vector2(111,30),"R" if g.speed<-.2 else ("N" if !gear else str(gear)),16,GOLD,HORIZONTAL_ALIGNMENT_CENTER,17)
 for i in 16:draw_rect(Rect2(x+6+i*3,y+37,2,3),GOLD if i<16.-m*.002 else Color("402915"))
 var status=["МЕТЕЛЬ" if g.storm>.42 else "СНЕГ","ЯСНО","СНЕГ","МЕТЕЛЬ","ТУМАН"][g.weather]
 if !g.engine_on:status="ЗАЖИГАНИЕ ВЫКЛ"
 elif g.flank:status="ОБОЧИНА  R"
 elif g.slip:status="ЗАНОС"
 txt(pos+Vector2(56,41),status,8,GOLD,HORIZONTAL_ALIGNMENT_CENTER,74)

func _draw():
 if game==null:return
 var w=size.x
 var h=size.y
 var g=game
 if g.last_part!="Тоннель Северный":
  for i in int(flakes.size()*g.flakes*(.52+.48*g.storm)):
   var a=flakes[i]
   var p=Vector2(fposmod(w*a.x-wind*(a.z+.61)+sin(a.y*34.+g.clock)*5.,w),fposmod(h*a.y+fall_offset*(a.z+.48),h))
   var c=Color(.99,.92,.84,.13+a.z*.48)
   draw_line(p,p+Vector2(-.42-g.storm*3.,1.1)*(a.z+.6),c,1.)
 if g.flash>0:draw_rect(Rect2(0,0,w,h),Color(1,.19,.07,g.flash*.31))
 if g.last_part!="":
  var label=g.last_part.to_upper()
  var width=font.get_string_size(label,HORIZONTAL_ALIGNMENT_LEFT,-1,8).x+18
  draw_rect(Rect2(17,20,width,17),Color("080912"))
  draw_rect(Rect2(17,19,width,16),Color("596d9c"))
  draw_rect(Rect2(18,20,width-2,14),Color(.065,.078,.17,.95))
  draw_rect(Rect2(17,19,2,16),GOLD)
  txt(Vector2(25,30),label,8,Color("ffe5b6"))
 for i in 3:
  var p=Vector2(w-90+i*25,17)
  draw_texture_rect(ICON,Rect2(p,Vector2(22,23)),false)
  if i==0:
   draw_rect(Rect2(p+Vector2(6,7),Vector2(10,6)),amber,false,1)
   draw_rect(Rect2(p+Vector2(6,10),Vector2(10,1)),amber)
   for j in [6,14]:draw_rect(Rect2(p+Vector2(j,13),Vector2(2,2)),amber)
  elif i==1:
   for a in [-1,1]:
    for b in [-1,1]:
     var corner=p+Vector2(11+a*4,10+b*4)
     draw_line(corner,corner-Vector2(3*a,0),amber)
     draw_line(corner,corner-Vector2(0,3*b),amber)
  else:
   for j in [8,12]:draw_rect(Rect2(p+Vector2(j,7),Vector2(2,7)),amber)
 dash(g,w-153,h-61)
 if !g.engine_on:
  draw_texture_rect(BUTTON,Rect2(w*.5-62,58,124,26),false)
  draw_string(font,Vector2(w*.5-61,73),"ЗАВЕСТИ ДВИГАТЕЛЬ   I",HORIZONTAL_ALIGNMENT_CENTER,122,8,Color("241202"))
  var panel=Vector2(w*.5-96,83)
  draw_rect(Rect2(panel,Vector2(192,28)),Color("090d19"))
  draw_rect(Rect2(panel+Vector2(1,1),Vector2(190,25)),Color("23304d"),false,1)
  for a in 2:
   for b in 2:
    var corner=Rect2(panel+Vector2(185*a,21*b),Vector2(7,7))
    draw_texture_rect_region(PANEL,corner,Rect2(46*a,46*b,18,18))
  txt(Vector2(w*.5-96,99),g.last_part+" · Заведите двигатель (I)",8,Color("ffdeab"),HORIZONTAL_ALIGNMENT_CENTER,192)
 if !g.started:
  var x=17
  for tip in [["W A S D","Ход"],["Пробел","Ручник"],["L","Свет"],["F","Погода"],["C","Камера"],["N","Ночь"]]:
   var width=font.get_string_size(tip[0],HORIZONTAL_ALIGNMENT_LEFT,-1,8).x+9
   var end=x+width+font.get_string_size(tip[1],HORIZONTAL_ALIGNMENT_LEFT,-1,8).x+10
   if end>w-159:break
   draw_texture_rect(KEYCAP,Rect2(x,h-32,width,14),false)
   txt(Vector2(x,h-23),tip[0],8,amber,HORIZONTAL_ALIGNMENT_CENTER,width)
   txt(Vector2(x+width+3,h-23),tip[1],8,paper)
   x=end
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
