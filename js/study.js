// Batch only mistakes and manual changes. Never post guest history.
window.createStudy = function(words, storage, guest, refresh){
 const $=id=>document.getElementById(id), key=WordStudioPreferences.wordKey;
 const guestFlags=new Map(words.map(w=>[key(w),w.unfamiliar]));
 const client=window.supabase?.createClient('https://orqbjmbagxnhjwlllyuu.supabase.co','sb_publishable_cii0aznEnF6owe9PizYnSQ_1Y-KzhUR');
 const read=(name,fallback)=>{try{return JSON.parse(storage.getItem(name))||fallback}catch{return fallback}};
 const save=(name,value)=>{try{storage.setItem(name,JSON.stringify(value));return true}catch{return false}};
 const guestKey='ws:errors:guest';
 let timer,batch=null,user=null, stats=read(guestKey,{}), pending={}, running=false, version=0, loaded=true;
 const outbox=()=> 'ws:pending:'+user.id;
 const status=t=>$('sync').textContent=t;
 function reflect(){
   for(const w of words)w.unfamiliar=user?!!stats[key(w)]?.hard:!!guestFlags.get(key(w));
   refresh();
 }
 function record(w,action){
   if(action.endsWith("_right"))return true;
   const k=key(w), row=stats[k]??={};
   if(action==='hard'||action==='easy'){
     row.hard=action==='hard';
     if(!user){guestFlags.set(k,row.hard);return guest.setMarked(w,row.hard)}
     for(const x of words)if(key(x)===k)x.unfamiliar=row.hard;
   }else if(action.endsWith('_wrong')){
     row.mistakes=(row.mistakes||0)+1;
     const field=action==='card_wrong'?'card_errors':'quiz_errors';
     row[field]=(row[field]||0)+1;
     row.last_missed=new Date().toISOString();
   }
   if(!user){
     if(!save(guestKey,stats))status('暫存中，關閉後會遺失');
     return true;
   }
   const change=pending[k]??={k,c:0,q:0};
   if(action==='card_wrong')change.c++;
   else if(action==='quiz_wrong')change.q++;
   else change.h=row.hard;
   const stored=persist();
   status(stored?'待同步':'暫存中，請勿關閉');
   if(!timer)timer=setTimeout(sync,12000);
   return stored;
 }
 function persist(){return save(outbox(),{batch,pending})}
 async function sync(){
   clearTimeout(timer);timer=null;
   if(!user||running)return;
   running=true;
   const gen=version;
   let success=false;
   try{
     status('同步中…');
     while(batch||Object.keys(pending).length){
       if(!batch){
         const changes=Object.values(pending).slice(0,500);
         batch={p_owner:user.id,p_batch:crypto.randomUUID(),p_changes:changes};
         for(const change of changes)delete pending[change.k];
         persist();
       }
       const {error}=await client.rpc('save_study',batch);
       if(gen!==version)return;
       if(error)throw error;
       batch=null;persist();
     }
     if(!loaded){
       const rows=[];
       for(let i=0;;i+=500){
         const {data,error}=await client.from('word_progress').select('word_key,card_errors,quiz_errors,hard').order('word_key').range(i,i+499);
         if(gen!==version)return;
         if(error)throw error;
         rows.push(...data);
         if(data.length<500)break;
       }
       if(!Object.keys(pending).length){
         stats=Object.fromEntries(rows.map(r=>[r.word_key,{...r,mistakes:r.card_errors+r.quiz_errors}]));
         loaded=true;reflect();
       }
     }
     success=true;status('已同步');
   }catch{if(gen===version)status('尚未同步 · 點此重試')}
   finally{
     running=false;
     if(gen!==version||(success&&Object.keys(pending).length))sync();
   }
 }
 function session(next){
   if(next?.id===user?.id)return;
   version++;user=next;loaded=!user;
   clearTimeout(timer);timer=null;
   const queue=user?read(outbox(),{}):{};
   batch=queue.batch||null;pending=queue.pending||{};
   stats=user?{}:read(guestKey,{});
   $('account').textContent=user?'我的帳號':'登入 / 註冊';
   $('authForm').hidden=!!user;$('member').hidden=!user;
   $('identity').textContent=user?.email?.split('@')[0]||'';
   $('message').textContent='';$('authForm').reset();
   status(user?'載入中…':'訪客 · 本機儲存');reflect();sync();
 }
 $('account').onclick=()=>{
   document.querySelector('[data-nav="dictionary"]').click();
   $('auth').scrollIntoView({block:'center'});
   if(!user)$('username').focus({preventScroll:true});
 };
 $('sync').onclick=()=>{if(user){loaded=false;sync()}else $('account').click()};
 $('signOut').onclick=async()=>{
   await sync();
   if(running||batch||Object.keys(pending).length){$('message').textContent='尚未同步完成，請稍後再試。';return}
   const {error}=await client.auth.signOut({scope:'local'});
   if(error)$('message').textContent='登出失敗，請重試。';
 };
 $('authForm').onsubmit=async e=>{
   e.preventDefault();
   const signup=e.submitter?.id==='register',msg=$('message');
   if(!client){msg.textContent='帳號服務未載入。';return}

   msg.textContent='請稍候…';
   const buttons=e.target.querySelectorAll('button');
   buttons.forEach(b=>b.disabled=true);
   try{
     const credentials=await studyCredentials($('username').value,$('password').value);
     const {data,error}=signup?await client.auth.signUp(credentials):await client.auth.signInWithPassword(credentials);
     if(error)throw error;
     if(!data.session)msg.textContent='請直接登入或更換帳號。';
     e.target.reset();
   }catch(err){
     msg.textContent=err.status===429?'請求過於頻繁，請稍後再試。':signup?'註冊未完成，請更換帳號或檢查網路。':'無法登入，請確認帳密和網路。';
   }finally{buttons.forEach(b=>b.disabled=false)}
 };
 client?.auth.onAuthStateChange((event,s)=>setTimeout(()=>session(s?.user||null),0));
 window.addEventListener('online',sync);
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&(batch||Object.keys(pending).length))sync()});
 return {wrong:w=>Number(stats[key(w)]?.mistakes||0),row:w=>stats[key(w)]||{},
   mark:(w,v)=>record(w,v?'hard':'easy'),grade:(w,right,mode='card')=>record(w,mode+(right?'_right':'_wrong'))};
};
