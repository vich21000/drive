const pairing=(()=>{
 const cfg=DRIVE_CONFIG
 const ready=/^\d+-[a-z0-9-]+\.apps\.googleusercontent\.com$/i.test(cfg.clientId)&&/^https:\/\/[a-z0-9.-]+$/i.test(cfg.relay)
 const bytes=n=>crypto.getRandomValues(new Uint8Array(n))
 const encode=a=>btoa(String.fromCharCode(...new Uint8Array(a))).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
 const decode=s=>Uint8Array.from(atob(s.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0))
 const keyFor=raw=>crypto.subtle.importKey('raw',decode(raw),'AES-GCM',false,['encrypt','decrypt'])
 const code=async raw=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',decode(raw))).slice(0,3),v=>v.toString(16).padStart(2,'0')).join('').toUpperCase()
 async function call(action,data){
   const res=await fetch(cfg.relay+'/'+action,{method:'POST',credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(10000)})
   if(!res.ok)throw Error(String(res.status))
   return res.json()
 }
 let run=0,timeout,interval,session
 function cancel(){
   run++;clearTimeout(timeout);clearInterval(interval)
   if(session)call('cancel',session).catch(()=>{})
   session=null
 }
 function panel(note){
   return '<section class="ytbox pairing">'+heading('YouTube ของฉัน')+note+
    (ready?'<div id="pairZone" role="status">กำลังสร้างรหัสจับคู่…</div>':'<p>ระบบรับส่ง QR พร้อมแล้ว กำลังรอการเปิดใช้ Google OAuth</p><p>ยังไม่สามารถเข้าสู่ระบบ YouTube ได้จนกว่าจะตั้งค่า Google Client ID</p><p>ระหว่างนี้ค้นหาในคลังหรือวางลิงก์คลิปเพื่อเล่นใน AVES DRIVE ได้</p>')+
    '<button onclick="go(4)">ค้นหาในคลัง</button></section>'
 }
 function mount(){if(ready&&$('pairZone'))start()}
 async function start(){
   cancel()
   const seq=run,zone=$('pairZone')
   if(!zone)return
   const fail=text=>{if(seq!==run)return;cancel();zone.innerHTML='<p>'+text+'</p><button onclick="pairing.start()">สร้าง QR ใหม่</button>'}
   try{
    const key=encode(bytes(32)),secret=encode(bytes(32)),id=encode(bytes(24))
    const aes=await keyFor(key),pin=await code(key)
    await call('start',{secret,id})
    if(seq!==run)return
    session={secret,id}
    let end=Date.now()+300000
    const qr=new DriveQR(0,0)
    qr.addData(new URL('connect.html',location.href).href+'#'+id+'.'+key);qr.make()
    const n=qr.getModuleCount()
    let path=''
    for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(qr.isDark(y,x))path+='M'+x+' '+y+'h1v1h-1z'
    zone.innerHTML='<div class="pairGrid"><svg aria-label="QR จับคู่บัญชี" viewBox="-4 -4 '+(n+8)+' '+(n+8)+'" shape-rendering="crispEdges"><rect x="-4" y="-4" width="100%" height="100%" fill="white"/><path d="'+path+'" fill="black"/></svg><div>สแกนด้วยกล้องมือถือ แล้วตรวจว่ารหัสตรงกันก่อนให้สิทธิ์อ่าน YouTube<h2>'+pin+'</h2><p id="remaining"></p><button onclick="go(0)">ยกเลิก</button></div></div>'
    const count=()=>{let left=Math.ceil((end-Date.now())/1000);if(left<=0)return fail('รหัสหมดอายุแล้ว');if($('remaining'))$('remaining').textContent='เหลือ '+Math.floor(left/60)+':'+String(left%60).padStart(2,'0')}
    interval=setInterval(count,1000);count()
    async function poll(){
      if(seq!==run)return
      try{
       const result=await call('poll',session)
       if(seq!==run)return
       if(result.payload){
         let packet=decode(result.payload)
         let clear=await crypto.subtle.decrypt({name:'AES-GCM',iv:packet.slice(0,12)},aes,packet.slice(12))
         let {token,expires}=JSON.parse(new TextDecoder().decode(clear))
         if(seq!==run)return
         if(typeof token!=='string'||!token||!(expires>Date.now()))throw Error('invalid')
         session=null;cancel();account.accept(token,Math.min(3600,(expires-Date.now())/1000));return
       }
      }catch(e){if(e.message!=='Failed to fetch')return fail('การจับคู่สิ้นสุดแล้ว')}
      if(seq===run)timeout=setTimeout(poll,3500)
    }
    timeout=setTimeout(poll,2500)
   }catch{fail('ยังติดต่อบริการจับคู่ไม่ได้')}
 }
 async function mobile(){
   const el=document.getElementById('state'),btn=document.getElementById('confirm')
   const [id,key]=location.hash.slice(1).split('.')
   history.replaceState(null,'',location.pathname)
   if(!ready||!/^[-_a-zA-Z0-9]{32}$/.test(id||'')||!/^[-_a-zA-Z0-9]{43}$/.test(key||'')){el.textContent='กลับไปสแกน QR ใหม่จาก AVES DRIVE';return}
   const pin=await code(key)
   try{await call('check',{id})}catch{el.textContent='รหัสหมดอายุหรือใช้ไปแล้ว';return}
   document.getElementById('pin').textContent=pin
   const scope='https://www.googleapis.com/auth/youtube.readonly'
   const loader=document.createElement('script')
   loader.src='https://accounts.google.com/gsi/client'
   loader.onerror=()=>el.textContent='โหลด Google ไม่สำเร็จ กรุณาสแกนใหม่'
   loader.onload=()=>{
    let client=google.accounts.oauth2.initTokenClient({client_id:cfg.clientId,scope,include_granted_scopes:false,
     error_callback:()=>{btn.disabled=false;el.textContent='หน้าต่างถูกปิด ลองอีกครั้ง'},
     callback:async r=>{
      if(r.error||!r.access_token||!google.accounts.oauth2.hasGrantedAllScopes(r,scope)){el.textContent='ไม่ได้รับสิทธิ์อ่าน YouTube';btn.disabled=false;return}
      try{
       const iv=bytes(12),aes=await keyFor(key)
       const data=new TextEncoder().encode(JSON.stringify({token:r.access_token,expires:Date.now()+r.expires_in*1000}))
       const encrypted=await crypto.subtle.encrypt({name:'AES-GCM',iv},aes,data)
       await call('send',{id,payload:encode([...iv,...new Uint8Array(encrypted)])})
       btn.hidden=true;el.textContent='ส่งสิทธิ์แล้ว ตรวจหน้าจอรถเพื่อยืนยันการเชื่อมต่อ'
      }catch{el.textContent='ส่งสิทธิ์ไม่ได้ โปรดสร้าง QR ใหม่บนรถ'}
     }})
    el.textContent='ยืนยันเฉพาะเมื่อรหัสตรงกับจอรถของคุณ บัญชีนี้จะอนุญาตให้จอรถอ่านคลัง YouTube ได้จนกว่าสิทธิ์จะหมดอายุหรือออกจากระบบ'
    btn.hidden=false;btn.onclick=()=>{btn.disabled=true;client.requestAccessToken({prompt:'select_account'})}
   }
   document.head.append(loader)
 }
 window.addEventListener('pagehide',cancel)
 return {cancel,panel,mount,start,mobile}
})()
