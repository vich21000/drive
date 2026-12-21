const account = (() => {
  let access='',expiry,version=0,loading=false,message='',view='playlists',selected=null
  let collections=[],likes=[],subscriptions=[],channel='',videoMap={},next='',records=[],busy=false
  function paint(){
    $('accountBtn').textContent=access?'✓ YouTube ของฉัน':'เข้าสู่ระบบ YouTube'
    if(!active && (page===5||page===0||page===4))render()
  }
  function clear(msg=''){
    resetSearch();version++;clearTimeout(expiry);access='';loading=false;busy=false
    collections=[];likes=[];subscriptions=[];videoMap={};records=[];next='';channel='';view='playlists';selected=null;message=msg;paint()
  }
  function accept(token,seconds){
    clearTimeout(expiry)
    access=token;version++
    expiry=setTimeout(()=>clear('สิทธิ์หมดอายุ กรุณาเชื่อมต่อใหม่'),Math.max(1,seconds-30)*1000)
    load()
  }
  function logout(revoke=false){
    let old=access;clear('ออกจากระบบในแท็บนี้แล้ว')
    if(revoke&&old)fetch('https://oauth2.googleapis.com/revoke',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({token:old})}).then(r=>say(r.ok?'ยกเลิกสิทธิ์แล้ว':'โปรดตรวจสิทธิ์ในบัญชี Google')).catch(()=>say('โปรดตรวจสิทธิ์ในบัญชี Google'))
  }
  async function get(method,params){
    let r=await fetch('https://www.googleapis.com/youtube/v3/'+method+'?'+new URLSearchParams({maxResults:50,...params}),{headers:{Authorization:'Bearer '+access},credentials:'omit',cache:'no-store',redirect:'error'})
    if(!r.ok)throw Error(String(r.status))
    return r.json()
  }
  function vids(items,playlist=false){
    let out=[]
    for(let x of items){
      let s=x.snippet,id=playlist?s?.resourceId?.videoId:x.id
      if(!valid(id)||!s||['Deleted video','Private video'].includes(s.title))continue
      videoMap[id]=[id,s.title,s.videoOwnerChannelTitle||s.channelTitle||'YouTube',0];out.push(id)
    }
    return out
  }
  function problem(e){
    if(e.message==='401'){clear('กรุณาเข้าสู่ระบบอีกครั้ง');return}
    message=e.message==='403'?'Google ปฏิเสธคำขอ ตรวจสิทธิ์ YouTube Data API และโควตา':'โหลดข้อมูลบางส่วนไม่ได้ ลองอีกครั้งเมื่ออินเทอร์เน็ตพร้อม'
  }
  async function load(){
    if(loading||!access)return
    let v=++version;message='';loading=true;selected=null;busy=false;paint()
    let res=await Promise.allSettled([get('channels',{part:'snippet',mine:true}),get('playlists',{part:'snippet',mine:true}),get('videos',{part:'snippet',myRating:'like'}),get('subscriptions',{part:'snippet',mine:true,order:'alphabetical'})])
    if(v!==version)return
    loading=false
    channel=res[0].value?.items?.[0]?.snippet?.title||'YouTube'
    collections=(res[1].value?.items||[]).filter(x=>/^[\w-]+$/.test(x.id))
    likes=vids(res[2].value?.items||[])
    subscriptions=res[3].value?.items||[]
    const error=res.find(x=>x.reason?.message==='401')||res.find(x=>x.reason)
    if(error)problem(error.reason)
    paint()
  }
  async function open(index,more=false){
    if(!access||busy||!collections[index])return
    const v=++version
    if(!more){selected=index;records=[];next=''}
    busy=true;message='';paint()
    try{
      let data=await get('playlistItems',{part:'snippet',playlistId:collections[index].id,...(next?{pageToken:next}:{})})
      if(v!==version)return
      records.push(...vids(data.items||[],true));next=data.nextPageToken||''
    }catch(e){if(v===version)problem(e)}
    if(v===version){busy=false;paint()}
  }
  function tab(t){if(busy)version++;busy=false;selected=null;view=t;paint()}
  function home(){return access&&likes.length?heading('วิดีโอที่ชอบ','<button onclick="account.tab(\'likes\');go(5)">YouTube ของฉัน ↗</button>')+grid(likes.slice(0,4)):''}
  function libraryView(){
    const note=message?'<p role="status">'+esc(message)+'</p>':''
    if(!access){
      return pairing.panel(note)
    }
    const top=heading(esc(channel||'YouTube ของฉัน'))+'<div class="flex wrap"><button onclick="account.load()">โหลดใหม่</button><button onclick="account.logout()">ออกจากระบบ</button><button onclick="account.logout(true)">ยกเลิกสิทธิ์ Google</button></div>'+note
    if(loading)return top+'<p>กำลังโหลดคลัง YouTube…</p>'
    let tabs='<div class="flex wrap" id="modes">'+[['playlists','เพลย์ลิสต์'],['likes','วิดีโอที่ชอบ'],['channels','ช่องที่ติดตาม']].map(([id,t])=>`<button class="${view===id?'selected':''}" onclick="account.tab('${id}')">${t}</button>`).join('')+'</div>'
    let body=''
    if(selected!==null)body=heading(esc(collections[selected].snippet.title),'<button onclick="account.tab(\'playlists\')">กลับ</button>')+grid(records)+(busy?'<p>กำลังโหลด…</p>':next?'<button onclick="account.open('+selected+',true)">โหลดเพิ่ม</button>':records.length?'':'<p>ไม่มีวิดีโอที่เปิดได้</p>')
    else if(view==='likes'&&likes.length)body=grid(likes)
    else if(view==='playlists')body=collections.map((x,k)=>`<button class="ytrow" onclick="account.open(${k})">▤　${esc(x.snippet.title)}　›</button>`).join('')
    else if(view==='channels')body=subscriptions.filter(x=>/^[\w-]+$/.test(x.snippet?.resourceId?.channelId||'')).map(x=>`<a class="ytrow" href="https://www.youtube.com/channel/${x.snippet.resourceId.channelId}" target="_blank" rel="noopener">${esc(x.snippet.title)} ↗</a>`).join('')
    return top+tabs+(body||'<p>ไม่มีรายการที่แสดงได้</p>')+(selected===null?'<p><small>แสดงสูงสุด 50 รายการต่อหมวด</small></p>':'')
  }
  async function search(query,token){
    if(!access)throw Error('401')
    const auth=access
    let data
    try{data=await get('search',{part:'snippet',type:'video',videoEmbeddable:'true',videoSyndicated:'true',q:query,maxResults:16,relevanceLanguage:'th',regionCode:'TH',...(token?{pageToken:token}:{})})}
    catch(err){if(err.message==='401'&&access===auth)problem(err);throw err}
    if(access!==auth)throw Error('401')
    let out=[]
    const decode=s=>String(s||'').replace(/&(amp|quot|#39|lt|gt);/g,(_,k)=>({amp:'&',quot:'"', '#39':"'",lt:'<',gt:'>'})[k])
    for(const row of data.items||[]){
      const id=row.id?.videoId,s=row.snippet
      if(!valid(id)||!s)continue
      videoMap[id]=[id,decode(s.title),decode(s.channelTitle),0]
      out.push(id)
    }
    return {ids:out,next:data.nextPageToken||''}
  }
  return {search,connected:()=>Boolean(access),accept,logout,load,open,tab,home,libraryView,info:i=>videoMap[i]}
})()
