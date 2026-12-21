const account = (() => {
  const configuredID = ''
  const scope = 'https://www.googleapis.com/auth/youtube.readonly'
  let access='',client=null,expiry,version=0,loading=false,message='',view='playlists',selected=null,connecting=false
  let collections=[],likes=[],subscriptions=[],channel='',videoMap={},next='',records=[],busy=false
  const idPattern=/^[0-9]+-[a-z0-9-]+\.apps\.googleusercontent\.com$/i
  const clientID=()=>configuredID||read('avesGooglePublicId','')
  function paint(){
    $('accountBtn').textContent=access?'✓ YouTube ของฉัน':'เข้าสู่ระบบ YouTube'
    if(!active && (page===5||page===0||page===4))render()
  }
  function clear(msg=''){
    resetSearch();version++;clearTimeout(expiry);access='';connecting=false;loading=false;busy=false
    collections=[];likes=[];subscriptions=[];videoMap={};records=[];next='';channel='';view='playlists';selected=null;message=msg;paint()
  }
  function init(){
    if(!clientID()||!window.google?.accounts?.oauth2)return
    client=google.accounts.oauth2.initTokenClient({client_id:clientID(),scope,include_granted_scopes:false,
      callback:r=>{
        if(!connecting)return
        connecting=false
        if(!r.access_token||r.error||!google.accounts.oauth2.hasGrantedAllScopes(r,scope)){clear('ไม่ได้รับสิทธิ์อ่าน YouTube ลองเลือกบัญชีอีกครั้ง');return}
        access=r.access_token;version++
        expiry=setTimeout(()=>clear('สิทธิ์หมดอายุ กรุณาเชื่อมต่อใหม่'),Math.max(1,(Number(r.expires_in)||3600)-30)*1000)
        load()
      },error_callback:()=>{if(connecting)clear('เปิดหน้าต่าง Google ไม่สำเร็จ หรือหน้าต่างถูกปิด ลองอนุญาตป๊อปอัปในเบราว์เซอร์') }
    })
    paint()
  }
  function sdk(){
    if(!clientID())return
    if(window.google?.accounts?.oauth2){init();return}
    let s=document.createElement('script');s.src='https://accounts.google.com/gsi/client';s.onload=init;s.onerror=()=>clear('โหลด Google ไม่สำเร็จ ตรวจอินเทอร์เน็ตแล้วรีเฟรช');document.head.append(s)
  }
  function setID(e){
    e.preventDefault();let value=$('publicClient').value.trim()
    if(!idPattern.test(value)){say('ใช้เฉพาะ Web Client ID ที่ลงท้ายด้วย .apps.googleusercontent.com');return}
    try{localStorage.setItem('avesGooglePublicId',JSON.stringify(value))}catch{say('เบราว์เซอร์ไม่อนุญาตให้จำ Client ID');return}
    client=null;clear();sdk()
  }
  function login(){
    if(!client||connecting)return
    message='';connecting=true
    try{client.requestAccessToken({prompt:'select_account'});paint()}catch{clear('เปิด Google ไม่สำเร็จ โปรดลองอีกครั้ง')}
  }
  function logout(revoke=false){
    let old=access;clear('ออกจากระบบในแท็บนี้แล้ว')
    if(revoke&&old)google.accounts.oauth2.revoke(old,r=>say(r.success?'ยกเลิกสิทธิ์แล้ว':'ตรวจสิทธิ์อีกครั้งที่บัญชี Google'))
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
      let setup=configuredID?'':'<details '+(clientID()?'':'open')+'><summary>ตั้งค่า Google OAuth บนเครื่องนี้</summary><p>ใช้ Web Client ID ของ AVES Drive ที่เชื่อถือได้เท่านั้น กำหนด JavaScript origin เป็น https://vich21000.github.io และเปิด YouTube Data API v3</p><form onsubmit="account.setID(event)"><input id="publicClient" aria-label="Web Client ID" placeholder="Web Client ID" required autocomplete="off"><button>บันทึก</button></form><small>ห้ามกรอกรหัสผ่านหรือ Client Secret ที่นี่</small></details>'
      return '<section class="ytbox">'+heading('YouTube ของฉัน')+'<p>ดูเพลย์ลิสต์ วิดีโอที่ชอบ และช่องที่ติดตาม ด้วยสิทธิ์อ่านอย่างเดียว</p>'+note+(clientID()?'<button class="googleBtn" onclick="account.login()" '+(!client||connecting?'disabled':'')+'>'+(connecting?'รอยืนยันจาก Google…':client?'เชื่อมต่อบัญชี Google':'กำลังโหลด Google…')+'</button>':'<p>ต้องตั้งค่า Web Client ID ก่อนใช้งานครั้งแรก</p>')+'<p><small>สิทธิ์อยู่ในหน่วยความจำของแท็บนี้ เมื่อรีเฟรชหรือหมดอายุต้องเชื่อมต่อใหม่ คิวและประวัติในเครื่องยังคงอยู่หลังออกจากระบบ</small></p>'+setup+'<a href="https://www.youtube.com/" target="_blank" rel="noopener">เปิด YouTube โดยตรง ↗</a></section>'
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
  return {search,connected:()=>Boolean(access),setID,login,logout,load,open,tab,home,libraryView,sdk,info:i=>videoMap[i]}
})()
