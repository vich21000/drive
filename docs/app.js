const $=id=>document.getElementById(id), app=$('app'), esc=t=>String(t).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),valid=i=>/^[\w-]{11}$/.test(i||'')
const groups=['ทั้งหมด','สถาปัตยกรรม','เที่ยวเมือง','ดนตรี','อวกาศ']
const db=[
['2sR5SufWrkc','Shanghai by Drone','เซี่ยงไฮ้จากมุมสูง · 4K HDR',2],
['bhb0P5GGpys','The Case for Radically Human Buildings','Thomas Heatherwick · TED',1],
['avjI3_GIZBw','Laufey · Tiny Desk Concert','NPR Music',3],
['9CJLtzzUphU','Tokyo Snowy Night Walk','Shibuya → Shinjuku · 4K',2],
['4AYE3w5TWHs','3 Warp-Speed Architecture Tales','Bjarke Ingels · TED',1],
['q43uXdOKPD8','Emergency Shelters Made From Paper','Shigeru Ban · TED',1],
['Cgw9oHDfJ4k','In Search of the Human Scale','Jan Gehl · TEDxKEA',1],
['3WRm-wBdadg','Kyoto · Japan’s Ancient Capital','เดินชมเกียวโต · 4K',2],
['3CRJWy5zXvg','Bangkok Walking Tour','กรุงเทพฯ · 4K',2],
['ze4xcmBFvaE','Jon Batiste · Tiny Desk Concert','NPR Music',3],
['QrR_gm6RqCo','Mac Miller · Tiny Desk Concert','NPR Music',3],
['M3HKLzjvKPc','International Space Station','NASA · สถานีอวกาศนานาชาติ',4]]
const ids=db.map(x=>x[0]), catalog=Object.fromEntries(db.map(x=>[x[0],x])), url=i=>'https://www.youtube.com/watch?v='+i
function read(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}}
let q=[...new Set(read('aves1',[]).filter(valid))],hist=read('avesHist',[]).filter(valid),pos=read('avesPos',{}),meta=read('avesMeta',{}),page=0,feature=0,group=0,active='',player,tick,timer,term='',auto=read('avesAuto',false),generation=0
function say(t){$('msg').textContent=t;clearTimeout(timer);timer=setTimeout(()=>$('msg').textContent='',2600)}
function save(){try{for(const [k,v] of Object.entries({aves1:q,avesHist:hist,avesPos:pos,avesMeta:meta,avesAuto:auto}))localStorage.setItem(k,JSON.stringify(v))}catch{say('บันทึกได้เฉพาะระหว่างเปิดหน้านี้')}}
const info=i=>account.info(i)||catalog[i]||meta[i]||[i,'YouTube · '+i,'เพิ่มจากลิงก์',0],thumb=i=>'https://i.ytimg.com/vi/'+i+'/hqdefault.jpg'
const time=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0')
function nav(){$('nav').innerHTML=['หน้าแรก','สำรวจ','คิว ('+q.length+')','ประวัติ'].map((t,n)=>'<button class="'+(page===n&&!active?'selected':'')+'" onclick="go('+n+')">'+t+'</button>').join('')}
function card(i,row=false){let [,name,author]=info(i),[sec,total]=pos[i]||[0,0];return `<button class="card" onclick="play('${i}')"><span class="cover"><img loading="lazy" src="${thumb(i)}" alt="" onerror="this.hidden=true">${sec&&total?'<span class="bar" style="width:'+Math.min(100,100*sec/total)+'%"></span>':''}</span><span class="title">${esc(name)}</span>${row?'':'<small>'+(sec?'ดูต่อ '+time(sec)+' · ':'')+esc(author)+'</small>'}</button>`}
const add=i=>`<button aria-label="${q.includes(i)?'นำออกจากคิว':'เพิ่มเข้าคิว'} ${esc(info(i)[1])}" class="add ${q.includes(i)?'done':''}" onclick="toggle('${i}')">${q.includes(i)?'✓':'+'}</button>`
const grid=a=>'<div class="grid">'+a.map(i=>'<div class="tile">'+card(i)+add(i)+'</div>').join('')+'</div>'
const heading=(t,b='')=>'<div class="line"><h2>'+t+'</h2>'+b+'</div>'
function rows(){return q.map((i,n)=>`<div class="row">${card(i,true)}<button aria-label="เลื่อนขึ้น" ${n?'':'disabled'} onclick="move(${n})">↑</button><button aria-label="นำออก" onclick="toggle('${i}')">×</button></div>`).join('')||'<p class="empty">แตะ + บนภาพปกเพื่อเพิ่มคลิปเข้าคิว</p><button onclick="go(1)">สำรวจวิดีโอ</button>'}
function move(n){[q[n-1],q[n]]=[q[n],q[n-1]];save();refresh()}
function refresh(){nav();if(active){$('side').innerHTML=rows();$('switch').textContent=q.includes(active)?'✓ ในคิว':'＋ เพิ่มเข้าคิว'}else render()}
function toggle(i){let has=q.includes(i);q=has?q.filter(x=>x!==i):[...q,i];save();refresh();say(has?'นำออกจากคิวแล้ว':'เพิ่มเข้าคิวแล้ว')}
function hero(){let i=ids[feature],[,name,sub]=info(i);return `<section id="hero"><img src="https://i.ytimg.com/vi/${i}/maxresdefault.jpg" alt="" onerror="this.remove()"><span class="eyebrow">AVES PICKS　 /　 0${feature+1}　—　04</span><h1>${esc(name)}</h1><p>${esc(sub)}</p><div class="flex"><button class="primary" onclick="play('${i}')">▶　${pos[i]?.[0]?'ดูต่อ':'เล่นวิดีโอ'}</button><button onclick="toggle('${i}')">${q.includes(i)?'✓ ในคิว':'＋ เพิ่มเข้าคิว'}</button></div><div class="heroNav"><button aria-label="ก่อนหน้า" onclick="slide(-1)">‹</button><button aria-label="ถัดไป" onclick="slide(1)">›</button></div></section>`}
function slide(n){feature=(feature+n+4)%4;render()}
function go(n){stop();page=n;render();scrollTo(0,0);if(n===4)$('query').focus()}
function render(){nav();let cont=hist.filter(i=>pos[i]?.[0]).slice(0,4)
if(page===0)app.innerHTML=hero()+account.home()+(cont.length?heading('ดูต่อจากครั้งก่อน')+grid(cont):'')+heading('คลิปคัดสรร','<button class="clear" onclick="go(1)">ดูทั้งหมด　↗</button>')+grid(ids.filter(i=>i!==ids[feature]).slice(0,4))+heading('เที่ยวเมือง')+grid(ids.filter(i=>info(i)[3]===2))+heading('ดนตรี')+grid(ids.filter(i=>info(i)[3]===3))
if(page===5)app.innerHTML=account.libraryView()
if(page===1)app.innerHTML=heading('สำรวจวิดีโอ')+'<div class="flex" id="modes">'+groups.map((g,n)=>`<button class="${group===n?'selected':''}" onclick="group=${n};render()">${g}</button>`).join('')+'</div>'+grid(ids.filter(i=>!group||info(i)[3]===group))
if(page===2)app.innerHTML=heading('คิวของฉัน',q.length?'<button class="primary" onclick="play(q[0])">▶ เล่นตั้งแต่ต้นคิว</button>':'')+rows()
if(page===3)app.innerHTML=heading('ประวัติในเครื่องนี้',hist.length?'<button onclick="clearHist()">ล้างประวัติ</button>':'')+(hist.length?grid(hist):'<p>คลิปที่เล่นในเว็บนี้จะแสดงที่นี่</p>')
if(page===4){app.innerHTML=heading('ค้นหาคลิปใหม่')+`<form onsubmit="submitSearch(event)"><input id="query" value="${esc(term)}" oninput="term=this.value;results()" placeholder="ชื่อคลิป ช่อง หรือลิงก์ YouTube" aria-label="ค้นหา" required><button class="primary" id="action"></button></form><div id="results"></div>`;results()}}
function clearHist(){if(confirm('ลบประวัติและตำแหน่งดูต่อในเครื่องนี้?')){hist=[];pos={};save();render()}}
function parse(s){try{const u=new URL(/^https?:/i.test(s)?s:'https://'+s),h=u.hostname.replace(/^(www|m|music)\./,''),p=u.pathname.split('/'),v=h==='youtu.be'?p[1]:h==='youtube.com'?(p[1]==='watch'?u.searchParams.get('v'):['shorts','live','embed'].includes(p[1])?p[2]:''):'';return valid(v)?v:''}catch{return ''}}
let searchData={query:'',items:[],next:'',error:'',pending:false}
function resetSearch(){searchData={query:'',items:[],next:'',error:'',pending:false}}
function youtubeURL(s){return 'https://www.youtube.com/results?search_query='+encodeURIComponent(s)}
function results(){
 let s=term.trim(),i=parse(s),online=account.connected(),matches=[...new Set([...ids,...q,...hist])].filter(k=>info(k).join(' ').toLowerCase().includes(s.toLowerCase()))
 let data=searchData.query===s&&s?searchData:null
 $('action').textContent=i?'＋ เข้าคิว':online?'ค้นหา':'ค้นหาใน YouTube ↗'
 $('action').disabled=!!data?.pending
 if(i){$('results').innerHTML=grid([i]);return}
 let remote=''
 if(data&&online){
  remote=heading('YouTube · '+esc(s),'<a href="'+youtubeURL(s)+'">เปิดใน YouTube ↗</a>')+grid(data.items)
  remote+=data.pending?'<p role="status">กำลังค้นหา…</p>':data.error?'<p role="alert">'+esc(data.error)+'</p>':!data.items.length?'<p>ไม่พบคลิปที่ฝังในเว็บได้ ลองเปลี่ยนคำค้น</p>':data.next?'<button class="more" onclick="searchOnline(true)">โหลดเพิ่ม</button>':''
 }
 let note=online?'':'<p class="hint">ค้นหาคลิปใหม่บน YouTube ได้ทันที กลับมาวางลิงก์คลิปที่นี่เพื่อเล่นหรือเพิ่มเข้าคิว</p>'
 $('results').innerHTML=note+remote+heading('ในคลังนี้ · '+matches.length)+grid(matches)
}
async function searchOnline(more=false){
 const s=term.trim()
 if(!more){resetSearch();searchData.query=s}
 let data=searchData
 if(data.pending||!s||s!==data.query)return
 data.pending=true;data.error='';results()
 try{
   let r=await account.search(s,data.next)
   if(searchData!==data)return
   data.items=[...new Set([...data.items,...r.ids])];data.next=r.next
 }catch(e){data.error=e.message==='403'?'ค้นหาไม่ได้ โปรดตรวจสิทธิ์หรือโควตา YouTube API':'โหลดผลค้นหาไม่ได้ ลองอีกครั้งหรือเปิดใน YouTube'}
 finally{data.pending=false;if(page===4&&!active&&$('results'))results()}
}
function submitSearch(e){
 e.preventDefault();let s=term.trim(),i=parse(s)
 if(i){if(!q.includes(i))q.push(i);save();term='';go(2);metadata(i)}
 else if(/https?:|youtu\.be|youtube\.com/i.test(s))say('กรุณาวางลิงก์วิดีโอรายคลิป')
 else if(s&&account.connected())searchOnline()
 else if(s)location.href=youtubeURL(s)
}
async function expandVideo(){
 const frame=$('video')
 try{
  const request=frame.requestFullscreen||frame.webkitRequestFullscreen
  if(!request)throw Error()
  await request.call(frame)
 }catch{say('เบราว์เซอร์ไม่อนุญาตให้เต็มจอ ลองปุ่มเต็มจอในวิดีโอ')}
}
async function metadata(i){if(catalog[i]||meta[i])return;try{let r=await fetch('https://www.youtube.com/oembed?format=json&url='+encodeURIComponent(url(i)));if(!r.ok)return;let a=await r.json();meta[i]=[i,a.title,a.author_name,0];save();if(!active&&page===2)render()}catch{}}
function remember(){try{if(player?.getPlayerState()===1||player?.getPlayerState()===2){let t=player.getCurrentTime(),d=player.getDuration();if(d>0&&t>2){pos[active]=[t,d];save()}}}catch{}}
function stop(){document.body?.classList.remove('cinema');remember();clearInterval(tick);generation++;try{player?.destroy()}catch{}player=null;active=''}
function play(i){stop();let gen=generation;active=i;document.body?.classList.add('cinema');nav();scrollTo(0,0);app.innerHTML=`<div id="player"><div><div class="frame"><iframe id="video" allow="autoplay; fullscreen; encrypted-media" allowfullscreen referrerpolicy="strict-origin-when-cross-origin" title="YouTube" src="https://www.youtube.com/embed/${i}?enablejsapi=1&fs=1&autoplay=1&playsinline=1&origin=${encodeURIComponent(location.origin)}&start=${Math.floor(pos[i]?.[0]||0)}"></iframe></div><div class="cinemaBar"><button onclick="go(page)">‹ กลับ</button><button onclick="seekTime(-10)" aria-label="ย้อน 10 วินาที">↶ 10 วิ</button><button id="playToggle" class="primary" onclick="toggleVideo()">▶ เล่น</button><button onclick="seekTime(10)" aria-label="ข้าม 10 วินาที">10 วิ ↷</button><button onclick="expandVideo()">⛶ เต็มจอ</button></div>${heading(esc(info(i)[1]))}<div class="flex wrap"><button id="switch" onclick="toggle(active)"></button><a href="${url(i)}">เปิดใน YouTube ↗</a><button onclick="go(4)">ค้นหาคลิป</button></div><p id="error"></p></div><aside><div class="line"><h2>คิว</h2><div class="flex"><button onclick="stepClip(-1)">ก่อนหน้า</button><button onclick="stepClip(1)">ถัดไป</button></div><button id="auto" onclick="auto=!auto;save();autoLabel()"></button></div><div id="side"></div></aside></div>`;refresh();autoLabel()
function bind(){if(gen!==generation)return;player=new YT.Player('video',{events:{onReady:e=>{if(gen===generation)syncButton(e.target.getPlayerState())},onStateChange:e=>{if(gen!==generation)return;syncButton(e.data);if(e.data===2)remember();if(e.data===1){hist=[i,...hist.filter(x=>x!==i)].slice(0,100);save();clearInterval(tick);tick=setInterval(remember,4000)}if(e.data===0){clearInterval(tick);delete pos[i];save();if(auto)next()}},onError:()=>{if(gen===generation)$('error').textContent='เล่นในเว็บไม่ได้ ลองเปิดใน YouTube โดยตรง'}}})}
if(window.YT?.Player)bind();else window.onYouTubeIframeAPIReady=bind}
function autoLabel(){$('auto').textContent='เล่นต่อเนื่อง · '+(auto?'เปิด':'ปิด')}
function next(){let i=q[q.indexOf(active)+1];if(i)play(i);else say('ไม่มีคลิปถัดไปในคิว')}
window.addEventListener('pagehide',remember);render();q.forEach(metadata);let script=document.createElement('script');script.src='https://www.youtube.com/iframe_api';document.head.append(script)

function syncButton(state){
 const b=$('playToggle')
 if(b)b.textContent=state===1||state===3?'Ⅱ พัก':'▶ เล่น'
}
function toggleVideo(){
 if(typeof player?.getPlayerState!=='function'){say('แตะปุ่มเล่นบนภาพวิดีโอ');return}
 const state=player.getPlayerState()
 if(state===1||state===3)player.pauseVideo()
 else player.playVideo()
}
function stepClip(direction){
 let list=q.includes(active)?q:searchData.items.includes(active)?searchData.items:page===1?ids.filter(i=>!group||info(i)[3]===group):page===3?hist:ids
 let index=list.indexOf(active)
 if(index<0&&direction===1&&q.length){play(q[0]);return}
 let id=index<0?null:list[index+direction]
 if(id)play(id)
 else say(direction===1?'ไม่มีคลิปถัดไป':'ไม่มีคลิปก่อนหน้า')
}

function seekTime(offset){
 if(typeof player?.seekTo!=='function'||!player.getDuration()){say('เริ่มเล่นคลิปก่อนเลื่อนเวลา');return}
 player.seekTo(Math.max(0,Math.min(player.getDuration(),player.getCurrentTime()+offset)),true)
}
