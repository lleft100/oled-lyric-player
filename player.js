let cues=[]

const $=id=>document.getElementById(id),icon=d=>'<svg viewBox="0 0 24 24">'+d+'</svg>',path=d=>icon('<path d="'+d+'"/>')
function add(id,d){$(id).insertAdjacentHTML('afterbegin',path(d))}
add('full','M3 9V3H9M15 3H21V9M21 15V21H15M9 21H3V15')
add('original','M2 9v6M7 4v16M12 7v10M17 2v20M22 9v6')
add('coded','M1 17H5V7H12V17H19V7H23')
add('language','M4 7H20M16 3L20 7L16 11M20 17H4M8 13L4 17L8 21')
add('loop','M3 11V6H20L16 2M21 13V18H4L8 22')
for(let id of ['back','forward'])$(id).innerHTML=icon('<g '+(id=='forward'?'transform="translate(24 0) scale(-1 1)"':'')+'><path d="M3 9A10 10 0 1 1 4 18M3 3V9H9"/></g><text x="6" y="16" stroke="none" font-size="10" fill="currentColor">10</text>')
const raw=$('song'),position=()=>raw.currentTime
let mode=true,script=1,running=false,last=75,repeat=false,ctx,an,gain,previous='',active=-1
function sync(sec){
let i=cues.findLastIndex(c=>c[0][0]<=sec),cue=cues[i],show=mode&&!!cue?.[1],key=[i,mode,script].join('-')
if(previous!==key){
previous=key;active=-1
$('cover').hidden=show;$('lyrics').hidden=!show
$('status').textContent=!raw.src?'Choose audio to begin':!cues.length?'No synced lyrics':!mode?'Visuals':show?'Sing along':cues[i+1]?'Lyrics • '+clock(cues[i+1][0][0]):'Outro'
if(show){
let w=$('words');w.lang=script===2?'ta':'ta-Latn';w.replaceChildren()
cue[script].split(' ').forEach((word,j)=>{let span=document.createElement('span');span.textContent=word;if(j)w.append(' ');w.append(span)})
$('next').textContent=cues[i+1]?.[script]||'✦'
}}
if(show){let j=cue[0].findLastIndex(a=>a<=sec)
if(j!==active){active=j;Array.from($('words').children).forEach((el,k)=>el.className=k===j?'bounce':k<j?'lit':'')}}
}
$('language').onclick=()=>{script=3-script;$('language').textContent=script===1?'Tanglish ⇄':'தமிழ் ⇄';$('coded').click()}
for(let id of ['original','coded'])$(id).onclick=()=>{mode=id==='coded';$('original').setAttribute('aria-pressed',!mode);$('coded').setAttribute('aria-pressed',mode);sync(position())}

$('back').textContent='↶ 10s'
$('forward').textContent='10s ↷'
let wet, dry, dragging=false
function mix(){
 const speed=+$('speed').value, amount=+$('room').value
 raw.preservesPitch=false
 raw.playbackRate=speed
 $('rate').textContent=speed.toFixed(2)+'×'
 $('amount').textContent=amount+'%'
 if(wet){
  wet.gain.setTargetAtTime(amount/100,ctx.currentTime,.02)
  dry.gain.setTargetAtTime(1-.4*amount/100,ctx.currentTime,.02)
 }
}
$('preset').onchange=e=>{
 $('speed').value=e.target.value
 $('room').value=+e.target.value===.8?42:0
 mix()
}
$('speed').oninput=$('room').oninput=()=>{$('preset').value='custom';mix()}
// Several damped reflections with different delay times diffuse the recording.
function setupAudio(){
 ctx=new AudioContext()
 an=ctx.createAnalyser();an.fftSize=256
 gain=ctx.createGain();an.connect(gain);gain.connect(ctx.destination)
 const input=ctx.createMediaElementSource(raw)
 dry=ctx.createGain();wet=ctx.createGain();wet.gain.value=0
 input.connect(dry).connect(an);wet.connect(an)
 for(const seconds of [.0311,.0377,.0437,.0533,.0617,.0731,.0893,.1019]){
  const delay=ctx.createDelay(),feedback=ctx.createGain(),filter=ctx.createBiquadFilter(),level=ctx.createGain()
  delay.delayTime.value=seconds
  filter.frequency.value=4200;filter.Q.value=-3
  feedback.gain.value=Math.pow(.001,seconds/1.9);level.gain.value=.19
  input.connect(delay).connect(filter).connect(feedback).connect(delay)
  filter.connect(level).connect(wet)
 }
 volume();mix()
}
function ready(ok){
 for(let id of ['seek','play','back','forward'])$(id).disabled=!ok
 $('state').textContent=ok?'READY':'LOADING'
}
ready(false)

let url, selection=0
function validate(data){
  let last=-1
  if(!Array.isArray(data)||!data.length)throw Error()
  for(const row of data){
   const [times,latin,tamil]=row
   if(!Array.isArray(times)||!times.length||typeof latin!=='string'||typeof tamil!=='string')throw Error()
   for(const time of times){
    if(!Number.isFinite(time)||time<0||time<=last)throw Error()
    last=time
   }
   if([latin,tamil].some(line=>line.split(' ').length!==times.length))throw Error()
  }

  return data
}
// Read the player's timed-text tag from ID3v2.3. Skip unrelated metadata.
async function songLyrics(file){
 const bytes=new Uint8Array(await file.slice(0,1024*1024).arrayBuffer())
 const view=new DataView(bytes.buffer)
 const str=(a,b)=>new TextDecoder().decode(bytes.subarray(a,b))
 if(bytes.length>=10 && str(0,3)==='ID3' && bytes[3]===3){
  const limit=Math.min(bytes.length,10+bytes.slice(6,10).reduce((n,v)=>n*128+v,0))
  for(let pos=10;pos+10<=limit && bytes[pos];){
   const begin=pos+10, end=begin+view.getUint32(pos+4)
   if(end>limit)break
   if(str(pos,pos+4)==='PRIV' && str(begin,begin+15)==='oled-lyrics-v1\0'){
    return validate(JSON.parse(str(begin+15,end)))
   }
   pos=end
  }
 }
 // Local fallback
 return []
}
function setLyrics(data){
 cues=data
 previous=''
 $('timing').textContent=cues.length?'Lyrics ✓':'+ Lyrics'
 if(cues.length)$('coded').click()
 sync(position())
}
$('choose').onclick=()=>$('file').click()
$('timing').onclick=()=>$('json').click()
$('file').onchange=async e=>{
 const file=e.target.files[0]
 if(!file)return
 const id=++selection
 e.target.value=''
 raw.pause()
 if(url)URL.revokeObjectURL(url)
 ready(false)
 raw.src=url=URL.createObjectURL(file)
 $('track').textContent=file.name
 setLyrics([])
 const data=await songLyrics(file).catch(()=>[])
 if(id===selection)setLyrics(data)
}
raw.onerror=()=>{ready(false);$('state').textContent='ERROR';$('status').textContent='Try another audio format'}
$('json').onchange=async e=>{
 const f=e.target.files[0]
 if(!f)return
 const id=++selection
 e.target.value=''
 try{
  const data=validate(JSON.parse(await f.text()))
  if(id===selection)setLyrics(data)
 }catch{alert('Use the timed JSON format in README.md.')}
}
function state(){
running=!raw.paused;document.body.classList.toggle('rest',!running)
$('state').textContent=running?'PLAYING':position()?'PAUSED':'READY'
$('play').innerHTML=icon('<path fill="currentColor" d="'+(running?'M6 4H9V20H6ZM15 4H18V20H15Z':'M7 4L20 12L7 20Z')+'"/>')
$('play').ariaLabel=running?'Pause':'Play'

}
raw.onplay=raw.onpause=raw.onended=state
raw.onloadedmetadata=()=>{ready(true);mix();$('end').textContent=clock(raw.duration);$('seek').max=raw.duration}
if(raw.readyState)raw.onloadedmetadata()
function play(){
if(!ctx && window.AudioContext)setupAudio()
ctx?.resume();raw.play().catch(()=>{$('status').textContent='Playback failed. Reload and press Play.'})}
function stop(){raw.pause()}
function seek(v){if(Number.isFinite(raw.duration)){raw.currentTime=Math.min(raw.duration,Math.max(0,v));sync(position());state()}}
function volume(){let v=+$('vol').value;if(gain){raw.volume=1;gain.gain.value=v/100}else raw.volume=v/100;$('mute').innerHTML=path('M2 9H6L11 5V19L6 15H2Z '+(v?'M15 8Q19 12 15 16M18 4Q26 12 18 20':'M15 9L22 16M22 9L15 16'));$('mute').ariaLabel=v?'Mute':'Unmute'}
$('vol').oninput=volume;$('mute').onclick=()=>{let v=+$('vol').value;if(v)last=v;$('vol').value=v?0:last;volume()}
const bar=$('seek')
bar.onpointerdown=e=>{dragging=true;bar.setPointerCapture(e.pointerId)}
bar.oninput=()=>{if(!dragging)seek(+bar.value)}
bar.onchange=bar.onlostpointercapture=()=>{if(dragging){dragging=false;seek(+bar.value)}}
document.addEventListener('keydown',e=>{
 if(!raw.src||e.target.matches('input,select')||!['ArrowLeft','ArrowRight'].includes(e.key))return
 e.preventDefault();seek(position()+(e.key==='ArrowLeft'?-10:10))
})
$('back').onclick=()=>seek(position()-10);$('forward').onclick=()=>seek(position()+10)
$('loop').onclick=()=>{$('loop').setAttribute('aria-pressed',raw.loop=repeat=!repeat)}
$('play').onclick=()=>running?stop():play();
$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{$('status').textContent='Fullscreen unavailable here. Try F11 on desktop.'}}
function clock(s){return Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0')}
volume();state();ready(false);$('state').textContent="STANDBY"
document.onkeydown=e=>{if(e.code=='Space'&&e.target===document.body){e.preventDefault();$('play').click()}}


const art=$('art'),g=art.getContext('2d'),bins=new Uint8Array(128),sin=Math.sin
function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(Math.floor(x),Math.floor(y),Math.floor(w),Math.floor(h))}
function frame(ms){
let sec=dragging?+bar.value:position();sync(sec);$('now').textContent=clock(sec);if(!dragging)bar.value=sec;$('seek').style.setProperty('--p',100*sec/(raw?.duration||1)+'%')
let W=Math.round(112*art.clientWidth/art.clientHeight),m=W>>1
if(art.width!=W||art.height!=112){art.width=W;art.height=112}
let seed=38,rand=()=>((seed=seed*16807%2147483647)/2147483647),time=ms/1000
rect(0,0,W,112,'#020909')
for(let i=0;i<W*.43;i++){let x=rand()*W,y=rand()*64;rect(x,y,1,1,sin(i+time)>.4?'#99ffda':'#276054');if(i%15==0){rect(x-1,y,3,1,'#6abca2');rect(x,y-2,1,5,'#6abca2')}}
for(let y=-23;y<=23;y++){let r=Math.round(Math.sqrt(535-y*y));rect(m-r,35+y,2*r+1,1,'#a3ffda')}
for(let i=0;i<20;i++)rect(m-20+rand()*32,38+rand()*18,rand()*20,1,'#64c7ab')
for(let layer=0;layer<3;layer++){
for(let x=0;x<W;x++){let a=Math.abs(x-m)/m,k=x+layer*82
let h=Math.floor((12+layer*3+9*sin(k*.057)+4*sin(k*.16)+rand()*2)*(a+.13)+a*17-layer*6)
let y=72-Math.max(0,h),c=['#347965','#185043','#092c27'][layer]
rect(x,y,1,73-y,c);if(rand()>.55)rect(x,y,1,1,'#56a38c')
if(layer==2&&a>.58&&rand()<.19){let size=rand()*30*a+5;for(let j=0;j<size;j++){let r=Math.floor(j*.15*(.6+rand()*.6));rect(x-r,y-size+j,2*r+1,2,'#061b18')}}}}
rect(0,73,W,39,'#08241f')
for(let i=0;i<W*1.9;i++){let y=rand()*38,x=rand()*W;rect(x+2*sin(time+i),73+y,1+rand()*10,1,rand()>.7?'#205747':'#10372f')}
for(let i=0;i<146;i++){let y=rand()*39;rect(m+(rand()-.5)*(36+y)-6+3*sin(time*1.4+i),73+y,rand()*12+2,1,rand()>.45?'#8cebc8':'#42947b')}
for(let x=0;x<W;x++){let y=115-40*(Math.abs(x-m)/m)**3+2*sin(x*.12)+rand()*2;rect(x,y,1,112,'#020909')}
let x=m+35+3*sin(time*.3),y=85+sin(time)
for(let j=0;j<4;j++)rect(x+j,y+j,24-j*2,1,'#020909')
rect(x+12,y-6,4,6,'#020909');rect(x+12,y-9,3,3,'#020909')
for(let i=0;i<16;i++)rect(x+7+i,y-3+i*.55,2,1,'#020909')
if(running&&an){an.getByteFrequencyData(bins);for(let j=0;j<Math.min(45,W/7);j++)for(let k=0;k<bins[j]/17;k++)for(let s of [-1,1])rect(m+s*(j*3+2)-1,110-k*2,2,1,'#afffe0')}
requestAnimationFrame(frame)}
requestAnimationFrame(frame)