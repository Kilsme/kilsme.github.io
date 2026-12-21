'use strict'
;(()=>{
let {api,catalog}=document.currentScript.dataset
const q=s=>document.querySelector(s)
const params=new URLSearchParams(location.search)
const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const each=(list,fn)=>list.map(fn).join('')
const choices=['AI Agent','后端开发','学习笔记','随笔']
const pretty=ts=>new Date(ts).toLocaleString('zh-CN',{dateStyle:'medium',timeStyle:'short'})
const link=p=>p.link||'/read/?id='+encodeURIComponent(p.id)
const art=(p,cls='')=>`<div class="cover ${cls}"><div class="art art-${Number(p.cover)}"></div></div>`
const badge=p=>`<span class="category c${choices.indexOf(p.category)+1}">${escape(p.category)}</span>`
const minutes=p=>Math.max(1,Math.ceil(p.body.length/350))+' 分钟阅读'
const ghIcon=q('footer svg').outerHTML
let user=null,token='',dirty=false
const key='lake-session'
const offline='博客后台尚未开通，文章可以正常阅读。'
let toastTimeout
function toast(message){
 const el=q('#toast')
 el.textContent=message
 el.hidden=false
 clearTimeout(toastTimeout)
 toastTimeout=setTimeout(()=>el.hidden=true,4500)
}
async function request(url,body,method=body?'POST':'GET'){
 if(!api)throw Error(offline)
 const headers={}
 if(token)headers.Authorization='Bearer '+token
 if(body)headers['Content-Type']='application/json'
 let res,data
 try{
  res=await fetch(api+url,{headers,body:body?JSON.stringify(body):undefined,method,credentials:'omit',redirect:'error',signal:AbortSignal.timeout(url==='/config'?6000:18000)})
  data=await res.json()
 }catch{throw Error('暂时连不上博客后台，请稍后再试。')}
 if(!res.ok){
  if(res.status===401&&token){sessionStorage.removeItem(key);token='';user=null;account()}
  throw Error(data.error||'操作未完成，请再试一次。')
 }
 return data
}
const base64=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')
async function login(){
 const {client,callback:route}=await request('/config')
 const callbackPath=route==='/'?'/':'/authorize/'
 if(!client)throw Error('GitHub 登录应用尚未开通。')
 const state=base64(crypto.getRandomValues(new Uint8Array(32)))
 const verifier=base64(crypto.getRandomValues(new Uint8Array(48)))
 const challenge=base64(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier)))
 sessionStorage.setItem('lake-login',JSON.stringify({state,verifier,callbackPath,path:location.pathname+location.search+location.hash,time:Date.now()}))
 location.assign('https://github.com/login/oauth/authorize?'+new URLSearchParams({client_id:client,redirect_uri:location.origin+callbackPath,state,code_challenge:challenge,code_challenge_method:'S256'}))
}
async function callback(){
 history.replaceState(null,'',location.pathname)
 try{
  const context=JSON.parse(sessionStorage.getItem('lake-login')||'null')
  sessionStorage.removeItem('lake-login')
  if(params.has('error'))throw Error('你取消了 GitHub 授权。')
  if(!context||!context.state||params.get('state')!==context.state||!params.get('code')||Date.now()-context.time>600000)throw Error('本次登录已失效，请从博客重新登录。')
  const result=await request('/auth',{code:params.get('code'),verifier:context.verifier,callback:context.callbackPath})
  sessionStorage.setItem(key,result.token)
  const dest=new URL(context.path,location.origin)
  location.replace(dest.origin===location.origin?dest.href:'/')
 }catch(e){q('#callback').innerHTML=`<h1>登录未完成</h1><p>${escape(e.message)}</p><a href="/">返回首页</a>`}
}
const owner=()=>user?.role==='owner'
const writer=()=>owner()||user?.role==='editor'
const loginButton=()=>api?`<button type="button" class="pill solid" data-login>${ghIcon}使用 GitHub 登录</button>`:`<p class="hint">${offline}</p>`
const avatar=(id,size=36)=>`<img class="avatar" src="https://avatars.githubusercontent.com/u/${Number(id)}?s=${size*2}" width="${size}" height="${size}" alt="">`
function account(){
 if(!api)return
 const button=q('#account')
 const box=q('#identity-body')
 button.innerHTML=user?avatar(user.id,32):ghIcon+'<span>登录</span>'
 button.setAttribute('aria-label',user?'账号 · '+user.login:'GitHub 登录')
 button.onclick=()=>{
  box.innerHTML=user?`${avatar(user.id,64)}<h2 id="identity-title">${escape(user.login)}</h2>
  <p>${owner()?'站长':writer()?'协作者':'读者'} · 已通过 GitHub 登录</p>
  <div class="actions">${writer()?'<a class="pill solid" href="/studio/">进入写作室</a>':'<a class="pill solid" href="/guestbook/">去留言</a>'}
  <button class="pill" id="signout">退出登录</button></div>`:
  `<img class="avatar" width="66" height="66" alt="" src="/assets/avatar.jpg"><h2 id="identity-title">欢迎来到湖畔</h2>
  <p>登录后可以评论和留言。作者和协作者可进入写作室。</p><div class="actions">${loginButton()}<button class="pill" id="browse">继续浏览</button></div>`
  if(q('#browse'))q('#browse').onclick=()=>q('#identity').close()
  if(q('#signout'))q('#signout').onclick=async()=>{
   if(dirty&&!confirm('有尚未保存的修改。仍然退出吗？'))return
   try{await request('/logout',{})}catch(e){toast(e.message)}
   dirty=false
   sessionStorage.removeItem(key)
   location.reload()
  }
  q('#identity').showModal()
 }
}
document.addEventListener('click',async e=>{
 const button=e.target.closest('[data-login]')
 if(!button)return
 button.disabled=true
 try{await login()}catch(err){q('#identity').close();toast(err.message);button.disabled=false}
})
async function identify(){
 account()
 if(!api)return
 try{
  token=sessionStorage.getItem(key)||''
  if(token){user=await request('/me');account()}
 }catch(e){toast(e.message)}
}
function markdown(target,text){
 const html=marked.parse(text,{gfm:true})
 const clean=DOMPurify.sanitize(html,{
  ALLOWED_TAGS:['p','h1','h2','h3','h4','h5','h6','ul','ol','li','a','b','i','strong','em','del','blockquote','pre','code','br','hr','table','thead','tbody','th','tr','td'],
  ALLOWED_ATTR:['href','title'],ALLOW_DATA_ATTR:false,ALLOW_ARIA_ATTR:false,RETURN_DOM_FRAGMENT:true
 })
 clean.querySelectorAll('a').forEach(a=>{
  if(!/^(https?:\/\/|\/(?!\/)|#|mailto:)/i.test(a.getAttribute('href')||''))a.removeAttribute('href')
  a.rel='noopener noreferrer nofollow'
 })
 target.replaceChildren(clean)
}
const tagHref=t=>'/tags/?tag='+encodeURIComponent(t)
const tags=ts=>each(ts,t=>`<a href="${tagHref(t)}">${escape(t)}</a>`)
function article(p){
 document.title=p.title+' · Kilsme 的博客'
 const node=q('.post')
 node.innerHTML=`<header>${badge(p)}<h1>${escape(p.title)}</h1><div class="post-info">${escape(p.author)} · ${escape(p.date)} · ${minutes(p)}</div></header>
 ${art(p,'lead-art')}<div class="copy"><div class="md"></div><div class="cloud">${tags(p.tags)}</div>
 ${p.source?`<div class="source"><a href="${escape(p.source)}" rel="noopener noreferrer">在 GitHub 查看 ${escape(p.project)} →</a></div>`:''}</div>`
 markdown(q('.post .md'),p.body)
 const headings=[...node.querySelectorAll('.md h2')]
 if(headings.length){
  node.querySelector('.copy').insertAdjacentHTML('afterbegin',`<details class="toc"><summary>文章目录<span>${headings.length} 节</span></summary><ol>${each(headings,(h,i)=>{
   h.id='section-'+(i+1)
   return `<li><a href="#${h.id}">${escape(h.textContent)}</a></li>`
  })}</ol></details>`)
 }
 copyButtons()
 q('#discussion').dataset.thread=p.id
 q('#discussion').hidden=false
}
const row=p=>`<a class="entry" href="${link(p)}" data-category="${escape(p.category)}">${art(p,'thumb')}<div class="entry-content"><h3>${escape(p.title)}</h3><span>${escape(p.date)}　·　${minutes(p)}</span></div>${badge(p)}</a>`
function renderList(list){
 const feed=q('.feed')
 const archive=q('.listing:has(.filters)')
 if(feed||archive){
  if(list.some(p=>p.category==='随笔'))q('.filters').insertAdjacentHTML('beforeend','<button type="button" data-filter="随笔" aria-pressed="false">随笔</button>')
  if(feed)feed.innerHTML=each(list,p=>`<article data-category="${escape(p.category)}"><a class="card" href="${link(p)}">${art(p)}
   <div class="card-inner"><div class="byline">${badge(p)}<div class="meta">${escape(p.date)} · ${minutes(p)}</div></div><h3>${escape(p.title)}</h3><p>${escape(p.summary)}</p></div></a></article>`)
  else{
   archive.querySelectorAll('.rows,.count').forEach(el=>el.remove())
   const months=new Map()
   for(const p of list){
    const month=p.date.slice(0,7)
    if(!months.has(month))months.set(month,[])
    months.get(month).push(p)
   }
   for(const [month,items] of months)archive.insertAdjacentHTML('beforeend',`<p class="count">${escape(month)} · 共 <span>${items.length}</span> 篇</p><div class="rows">${each(items,row)}</div>`)
  }
  setupFilters()
 }
 if(feed){
  const all=[...new Set(list.flatMap(p=>p.tags))]
  q('#post-count').textContent=list.length
  q('#tag-count').textContent=all.length
  q('#topics').innerHTML=tags(all)
 }
}
function tagPage(list){
 const all=[...new Set(list.flatMap(p=>p.tags))]
 const tag=params.get('tag')
 q('#tag-cloud').innerHTML='<a href="/tags/">全部</a>'+tags(all)
 const active=[...q('#tag-cloud').children].find(a=>a.textContent===(tag||'全部'))
 active?.setAttribute('aria-current','true')
 const items=tag?list.filter(p=>p.tags.includes(tag)):list
 q('.tag-title').textContent=(tag||'全部文章')+' · '+items.length+' 篇'
 q('#tag-rows').innerHTML=each(items,row)
}
async function discussion(){
 const el=q('#discussion'),thread=el.dataset.thread
 if(!thread)return
 const guest=thread==='guestbook'
 const what=guest?'留言':'评论'
 if(!api){
  const title=guest?'湖畔留言 · ':document.title.split(' · ')[0]+' · '
  el.innerHTML=`<h2>${guest?'给我留言':'参与讨论'}</h2><p class="hint">站内评论开通前，欢迎在 GitHub 上公开交流。</p>
  <div class="actions"><a class="pill solid" href="https://github.com/Kilsme/kilsme.github.io/issues/new?title=${encodeURIComponent(title)}" rel="noopener noreferrer" target="_blank">${ghIcon}去 GitHub ${what} ↗</a><a class="pill" href="https://github.com/Kilsme/kilsme.github.io/issues" rel="noopener noreferrer" target="_blank">查看讨论</a></div>`
  return
 }
 el.innerHTML=`<h2>${guest?'最新留言':'文章评论'}</h2>${user?`<form id="reply"><label>${escape(user.login)}<textarea rows="3" required maxlength="1500" placeholder="写下你的${what}…"></textarea></label><div class="submit-line"><span>内容将公开显示</span><button class="pill solid">发表${what}</button></div></form>`:loginButton()}<div id="replies"></div><button id="older" class="pill" hidden>更早的${what}</button>`
 if(!api)return
 const endpoint='/comments?id='+encodeURIComponent(thread)
 const list=q('#replies'),older=q('#older')
 async function load(before){
  older.disabled=true
  try{
   const comments=await request(endpoint+(before?'&before='+before:''))
   if(!before)list.replaceChildren()
   for(const c of comments)list.insertAdjacentHTML('beforeend',`<div class="reply">${avatar(c.uid)}<div><div class="reply-by"><strong>${escape(c.login)}</strong><time>${pretty(c.created)}</time>${owner()||user?.id===c.uid?`<button data-remove="${c.id}">删除</button>`:''}</div><p>${escape(c.body)}</p></div></div>`)
   if(!comments.length&&!before)list.innerHTML=`<p class="hint">还没有${what}。</p>`
   older.hidden=comments.length!==30
   older.onclick=()=>load(comments.at(-1).id)
  }catch(e){if(!before)list.textContent=e.message;else toast(e.message)}
  finally{older.disabled=false}
 }
 list.onclick=async e=>{
  const id=e.target.dataset.remove
  if(!id||!confirm('确定删除这条'+what+'吗？'))return
  try{await request('/comments?id='+id,null,'DELETE');await load()}catch(e){toast(e.message)}
 }
 if(user)q('#reply').onsubmit=async e=>{
  e.preventDefault()
  const field=q('#reply textarea'),btn=q('#reply button')
  if(!field.value.trim())return toast('请写点内容再发表。')
  btn.disabled=true
  try{await request(endpoint,{body:field.value});field.value='';await load()}
  catch(err){toast(err.message)}finally{btn.disabled=false}
 }
 await load()
}
async function manage(){
 const el=q('#editors')
 el.innerHTML=`<h2>协作者</h2><p class="hint">请对方先登录一次博客。协作者可以查看和修改所有草稿，只有你能发布。</p><form class="actions" id="invite"><input id="who" aria-label="GitHub 用户名" placeholder="GitHub 用户名" maxlength="48" required><button class="pill">添加协作者</button></form><div id="members"></div>`
 async function reload(){
  const editors=await request('/editors')
  q('#members').innerHTML=each(editors,u=>`<div class="member">${avatar(u.id)} ${escape(u.login)} <button data-id="${u.id}" data-name="${escape(u.login)}">移除</button></div>`)
 }
 el.querySelector('form').onsubmit=async e=>{
  e.preventDefault()
  const login=q('#who').value.trim().replace(/^@/,'')
  if(!confirm('让 '+login+' 查看并编辑所有共享草稿吗？'))return
  try{await request('/editors',{login,add:true});q('#who').value='';await reload()}catch(err){toast(err.message)}
 }
 q('#members').onclick=async e=>{
  const {id,name}=e.target.dataset
  if(!id||!confirm('移除 '+name+' 的协作权限吗？'))return
  try{await request('/editors',{login:name,id:Number(id),add:false});await reload()}catch(err){toast(err.message)}
 }
 await reload()
}
const studioLink=id=>'/studio/?edit='+encodeURIComponent(id)
async function studio(base){
 const el=q('#studio')
 if(!api)return editor({body:'',category:choices[0],tags:[],cover:0},false,true)
 if(!writer()){
  el.innerHTML=`<div class="panel box"><h1>写作室</h1>${user?'<p>你当前是读者。请将 GitHub 用户名告诉站长，由站长开通协作权限。</p><a href="/">返回首页</a>':'<p>使用作者或受邀协作者的 GitHub 账号登录。</p>'+loginButton()}</div>`
  return
 }
 const edit=params.get('edit')
 const drafts=await request('/drafts')
 if(edit){
  const existing=drafts.find(p=>p.id===edit)
  const item=existing?await request('/drafts?id='+encodeURIComponent(edit)):base.find(p=>p.id===edit)
  if(!item&&edit!=='new')throw Error('没有找到这篇文章。')
  return editor(item||{body:'',category:choices[0],tags:[],cover:0},!!base.find(p=>p.id===edit))
 }
 const items=[...drafts,...base.filter(p=>!drafts.some(d=>d.id===p.id))]
 el.innerHTML=`<div class="section-head"><h1>写作室</h1><a class="pill solid" href="/studio/?edit=new">＋ 写文章</a></div>
 <div class="rows">${each(items,p=>`<a class="entry" href="${studioLink(p.id)}"><div class="entry-content"><h3>${escape(p.title)}</h3><span>${p.rev?'上次编辑 · '+escape(p.editor)+' · '+pretty(p.updated):'原站文章'}</span></div><b>${p.rev?(p.rev===p.published?'已发布':p.published?'有新修改':'共享草稿'):'已发布'}</b></a>`)}</div>${owner()?'<div id="editors" class="panel box"></div>':''}`
 if(owner())await manage()
}
function editor(item,original,localOnly=false){
 let {id,rev=0,published}=item
 const coverNames=['海边列车','落日书桌','林间阅读','城市','山野','餐桌']
 const backup=()=>`lake-draft:${user?.id||'local'}:${id||'new'}`
 const el=q('#studio')
 el.innerHTML=`<div class="section-head"><h1>${id?'编辑文章':'写文章'}</h1><a class="pill" href="/studio/">返回写作室</a></div>
 <form id="editor" class="panel box">
 <label>标题<input name="title" maxlength="100" required placeholder="文章标题"></label>
 <div class="fields"><label>分类<select name="category">${each(choices,c=>`<option>${c}</option>`)}</select></label><label>标签<input name="tags" placeholder="用逗号分隔，最多 8 个"></label></div>
 <label>摘要<textarea name="summary" maxlength="240" rows="2" placeholder="不填时自动截取正文"></textarea></label>
 <fieldset><legend>封面</legend><div class="covers">${each(coverNames,(name,cover)=>`<label><input type="radio" name="cover" value="${cover}" aria-label="封面 ${cover+1}">${art({cover})}</label>`)}</div></fieldset>
 <div class="actions tabs"><button type="button" id="write" aria-pressed="true">正文</button><button type="button" id="preview" aria-pressed="false">预览</button><span>Markdown</span></div>
 <textarea name="body" aria-label="文章正文" rows="18" maxlength="80000" placeholder="## 第一节" required></textarea>
 <div class="copy md" hidden id="rendered"></div>
 <p id="save-info" role="status"></p>
 <div class="actions"><button type="submit" class="pill" id="save">保存共享草稿</button>${owner()?`<button type="button" class="pill solid" id="publish">发布文章</button><button type="button" class="pill" id="withdraw" ${published?'':'hidden'}>${original?'恢复原站版本':'撤回发布'}</button>`:''}</div>
 </form>`
 const form=q('#editor'),fields=form.elements,info=q('#save-info')
 const download=document.createElement('button')
 download.type='button'
 download.className='pill'
 download.textContent='导出 Markdown'
 download.onclick=()=>{
  const data=values()
  const blob=new Blob(['# '+data.title+'\n\n'+data.body+'\n'],{type:'text/markdown;charset=utf-8'})
  const a=document.createElement('a')
  a.href=URL.createObjectURL(blob)
  a.download=(data.title.trim().replace(/[\\/:*?"<>|]/g,'-')||'湖畔草稿')+'.md'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),5000)
 }
 q('#save').parentElement.append(download)
 if(localOnly){
  q('#studio .section-head').innerHTML='<h1>写作室</h1><a class="pill" href="/">返回首页</a>'
  form.insertAdjacentHTML('afterbegin','<p class="offline-info">本机草稿仅保存在当前浏览器，清除浏览数据前请导出。GitHub 登录和协作发布尚未开通。</p>')
  q('#save').textContent='保存到本机'
  download.classList.add('solid')
 }
 function fill(post){
  for(const name of ['title','summary','category','body','cover'])fields[name].value=post[name]??''
  fields.tags.value=post.tags.join('，')
 }
 fill(item)
 function values(){
  return {title:fields.title.value,summary:fields.summary.value,body:fields.body.value,cover:Number(fields.cover.value),category:fields.category.value,tags:fields.tags.value.split(/[,，]/).map(s=>s.trim()).filter(Boolean)}
 }
 info.textContent=localOnly?'输入内容后自动暂存。':rev?'共享草稿 · 第 '+rev+' 版':'保存后，所有协作者均可修改此稿。'
 try{
  const local=JSON.parse(localStorage.getItem(backup())||'null')
  if(localOnly&&local){fill(local.content);info.textContent='已恢复本机草稿。'}
  else if(local&&confirm('恢复这台设备上尚未保存的修改吗？')){
   fill(local.content);dirty=true
   if(local.rev!==rev){rev=local.rev;info.textContent='云端版本有变化。请复制本地修改，刷新后合并。'}
  }else if(local)localStorage.removeItem(backup())
  else if(!id&&!localOnly){
   const previous=JSON.parse(localStorage.getItem('lake-draft:local:new')||'null')
   if(previous&&confirm('导入登录前写在这台设备上的草稿吗？')){fill(previous.content);dirty=true}
  }
 }catch{}
 form.oninput=()=>{
  dirty=true
  try{
   localStorage.setItem(backup(),JSON.stringify({rev,content:values()}))
   if(localOnly)dirty=false
   info.textContent=localOnly?'已保存到这台设备。':'已暂存到这台设备，尚未共享。'
  }catch{info.textContent='无法在本机暂存，请及时导出。'}
 }
 addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=true}})
 function mode(preview){
  q('#write').setAttribute('aria-pressed',!preview)
  q('#preview').setAttribute('aria-pressed',preview)
  q('#rendered').hidden=!preview
  fields.body.hidden=preview
  if(preview)markdown(q('#rendered'),fields.body.value)
 }
 q('#preview').onclick=()=>mode(true)
 q('#write').onclick=()=>mode(false)
 fields.body.oninvalid=()=>mode(false)
 async function save(publish=false,withdraw=false){
  if(localOnly){form.oninput();return}
  if(!withdraw&&!form.reportValidity())return
  if(publish&&!confirm('确认将这篇文章公开发布到博客吗？'))return
  if(withdraw&&!confirm(original?'恢复静态原文并保留共享草稿吗？':'撤下公开文章并保留共享草稿吗？'))return
  const data=values()
  form.inert=true
  try{
   if(!withdraw&&(!rev||dirty)){
    const result=await request('/drafts',{...data,id,rev})
    try{localStorage.removeItem(backup())}catch{}
    id=result.id;rev=result.rev;dirty=false
    history.replaceState(null,'',studioLink(id))
   }
   info.textContent='共享草稿已保存 · 第 '+rev+' 版'
   if(publish||withdraw){
    await request('/publish',{id,rev,withdraw})
    q('#withdraw').hidden=withdraw
    if(withdraw)info.textContent=original?'已恢复原站文章。':'文章已撤回。'
    else info.innerHTML=`文章已发布。<a href="${original?'/posts/'+id+'/':link({id})}">查看文章 →</a>`
   }
  }catch(err){info.textContent=err.message}
  finally{form.inert=false}
 }
 form.noValidate=localOnly
 form.onsubmit=e=>{e.preventDefault();save()}
 if(owner()){
  q('#publish').onclick=()=>save(true)
  q('#withdraw').onclick=()=>save(false,true)
 }
}
async function start(){
 if(location.pathname==='/'&&(params.has('code')||params.has('error'))&&params.has('state')){
  q('#main').innerHTML='<section class="wrap narrow listing"><div id="callback" class="panel box" role="status">正在验证 GitHub 身份…</div></section>'
 }
 if(q('#callback'))return callback()
 const button=q('#account')
 const config=api?request('/config').catch(()=>null):null
 if(api)button.disabled=true
 const basePromise=fetch(catalog).then(res=>res.json())
 const livePromise=api?request('/posts').catch(()=>null):Promise.resolve(null)
 const settings=await config
 if(api&&!settings?.client){
  api=''
  button.innerHTML='<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round"><path d="m16 4 4 4m-5-3 2-2a2.8 2.8 0 0 1 4 4L9 19l-6 2 2-6z"/></svg><span>写稿</span>'
  button.removeAttribute('aria-haspopup')
  button.setAttribute('aria-label','写作室')
  button.onclick=()=>location.assign('/studio/')
 }
 button.disabled=false
 await identify()
 if(q('#studio'))return studio(await basePromise)
 const [base,live]=await Promise.all([basePromise,settings?livePromise:null])
 const list=base.slice()
 if(live?.length){
  for(const p of live){
   const old=list.find(x=>x.id===p.id)
   if(old)Object.assign(old,p,{date:old.date})
   else list.push(p)
  }
  list.sort((a,b)=>b.date.localeCompare(a.date)||Number(!b.link)-Number(!a.link))
  renderList(list)
  index=list.map(p=>({...p,link:link(p),project:p.project||p.author,terms:[p.title,p.category,p.project,...p.tags,p.summary,p.body].join(' ').toLowerCase()}))
  if(dialog.open)updateSearch()
 }
 if(q('#tag-cloud'))tagPage(list)
 if(q('.post')){
  const thread=q('#discussion').dataset.thread||params.get('id')
  const post=list.find(p=>p.id===thread)
  if(!post){
   q('.post .copy').textContent=live?'文章未找到或已撤回。':'无法读取文章，请稍后再试。'
   return
  }
  if(post.author)article(post)
  if(writer())q('.post header').insertAdjacentHTML('beforeend',`<a class="edit" href="${studioLink(thread)}">编辑文章 →</a>`)
 }
 if(q('#discussion'))await discussion()
}
start().catch(e=>{
 if(q('#studio'))q('#studio').textContent=e.message
 else toast('部分内容暂时无法显示，请刷新重试。')
})
})()
