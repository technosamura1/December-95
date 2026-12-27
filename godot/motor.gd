extends AudioStreamPlayer
# Loopable mono engine, tyre hiss and wind synthesized into one short audio buffer.
var phase=0.
var wind=0.
var rpm=800.
var rng=RandomNumberGenerator.new()
var buffer
var mix_rate=22050.
var muted=false
func _ready():
 if DisplayServer.get_name()=="headless" or "--shots" in OS.get_cmdline_user_args():return
 var synth=AudioStreamGenerator.new()
 synth.mix_rate=mix_rate
 synth.buffer_length=.18
 stream=synth
 play()
 buffer=get_stream_playback()

func sound(dt,v,gas,slip,storm,running):
 if buffer==null:return
 var pitch=absf(v)
 var ratio=[2.9,1.97,1.37,1.04,.84][int(pitch>12)+int(pitch>21)+int(pitch>32)+int(pitch>45)]
 rpm=lerpf(rpm,clampf(780.+pitch*ratio*112.+gas*360.,780,6500) if running else 0.,minf(1,dt*9))
 var n=buffer.get_frames_available()
 var out=PackedVector2Array()
 out.resize(n)
 var gain=(.057+.068*gas) if running and !muted else 0.
 for k in n:
  phase=fmod(phase+TAU*rpm/20./mix_rate,TAU)
  var dust=rng.randf_range(-1.,1.)
  wind=wind*.94+dust*.06
  var a=sin(phase)+.41*sin(phase*2.+.16)+.21*sin(phase*3.)+.15*sin(phase*4.)
  var m=gain*(a+wind*(.7+storm+pitch*.058)+dust*(.009*pitch+.24*slip))
  out[k]=Vector2(m,m)
 if n:buffer.push_buffer(out)

func _exit_tree():
 stop()
 buffer=null
 stream=null
