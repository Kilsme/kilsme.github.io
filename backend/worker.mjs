import {posts} from '../articles.mjs'

const ORIGIN='https://kilsme.github.io'
const OWNER=230324977
const originals=new Set(posts.map(p=>p.id))
const categories=['AI Agent','后端开发','学习笔记','随笔']
const toHex=b=>Array.from(new Uint8Array(b),v=>v.toString(16).padStart(2,'0')).join('')
const digest=async s=>toHex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))
const role=row=>({id:row.id,login:row.login,role:row.id===OWNER?'owner':row.editor?'editor':'reader'})
class Problem extends Error {
 constructor(status,message){super(message);this.status=status}
}
function requireThat(ok,status,msg){if(!ok)throw new Problem(status,msg)}
function field(value,limit,allowEmpty=false){
 requireThat(typeof value==='string'&&value.length<=limit&&(allowEmpty||value.trim()),400,'请检查内容是否为空或超长。')
 return value.trim()
}
async function readJSON(req){
 requireThat(req.headers.get('content-type')?.split(';')[0]==='application/json',415,'需要 JSON 数据。')
 const reader=req.body?.getReader()
 requireThat(reader,400,'请填写内容。')
 const decoder=new TextDecoder()
 let raw='',size=0
 for(;;){
  const {value,done}=await reader.read()
  if(done)break
  size+=value.length
  requireThat(size<=512000,413,'请求过大。')
  raw+=decoder.decode(value,{stream:true})
 }
 let data
 try{data=JSON.parse(raw+decoder.decode())}catch{}
 requireThat(data&&typeof data==='object'&&!Array.isArray(data),400,'请求格式有误。')
 return data
}
async function github(env,data){
 requireThat(env.GH_CLIENT&&env.GH_SECRET,503,'GitHub 登录尚未开通。')
 const code=field(data.code,256),verifier=field(data.verifier,128)
 requireThat(/^[\w.-]{43,128}$/.test(verifier),400,'登录验证无效。')
 const headers={Accept:'application/json','User-Agent':'Kilsme-Journal'}
 const response=await fetch('https://github.com/login/oauth/access_token',{
  method:'POST',headers,body:new URLSearchParams({client_id:env.GH_CLIENT,client_secret:env.GH_SECRET,code,code_verifier:verifier,redirect_uri:ORIGIN+(data.callback==='/'?'/':'/authorize/')})
 })
 requireThat(response.ok,502,'GitHub 暂时无法处理登录。')
 const {access_token}=await response.json()
 requireThat(access_token,401,'登录链接已失效，请重新登录。')
 const user=await fetch('https://api.github.com/user',{headers:{...headers,Authorization:'Bearer '+access_token}})
 requireThat(user.ok,401,'无法核实 GitHub 身份。')
 const {id,login}=await user.json()
 requireThat(Number.isSafeInteger(id)&&typeof login==='string'&&/^[\w-]+$/.test(login),401,'GitHub 身份无效。')
 return {id,login}
}
function validate(data){
 const title=field(data.title,100),summary=field(data.summary,240,true),body=field(data.body,80000)
 const {category,cover,tags}=data
 requireThat(categories.includes(category)&&Number.isInteger(cover)&&cover>=0&&cover<=5,400,'请选择分类和封面。')
 requireThat(Array.isArray(tags)&&tags.length<=8,400,'每篇最多添加 8 个标签。')
 return {title,summary:summary||body.replace(/[#*>\x60]/g,'').slice(0,96),body,category,cover,tags:[...new Set(tags.map(t=>field(t,30)))]}
}
async function route(req,env){
 const url=new URL(req.url)
 const path=req.method+' '+url.pathname
 const now=Date.now()
 const sql=(s,...args)=>args.length?env.DB.prepare(s).bind(...args):env.DB.prepare(s)
 const all=async(...args)=>(await sql(...args).all()).results
 const first=(...args)=>sql(...args).first()
 const data=req.method==='POST'?await readJSON(req):{}
 const id=url.searchParams.get('id')
 const thread=id||''
 const threadExists=async()=>thread==='guestbook'||originals.has(thread)||!!await first('SELECT id FROM drafts WHERE id=? AND snapshot IS NOT NULL',thread)
 if(path==='GET /config')return {client:env.GH_SECRET?env.GH_CLIENT:null,callback:env.GH_CALLBACK==='/'?'/':'/authorize/'}
 if(path==='POST /auth'){
  const u=await github(env,data)
  const token=toHex(crypto.getRandomValues(new Uint8Array(32)))
  await env.DB.batch([
   sql('INSERT INTO users(id,login) VALUES(?,?) ON CONFLICT(id) DO UPDATE SET login=excluded.login',u.id,u.login),
   sql('DELETE FROM sessions WHERE expires<=?',now),
   sql('INSERT INTO sessions(hash,uid,expires) VALUES(?,?,?)',await digest(token),u.id,now+7*86400000)
  ])
  return {token,user:role(await first('SELECT * FROM users WHERE id=?',u.id))}
 }
 if(path==='GET /posts'){
  const rows=await all('SELECT d.id,d.snapshot,d.released,u.login FROM drafts d JOIN users u ON u.id=d.author WHERE snapshot IS NOT NULL ORDER BY released DESC')
  return rows.map(r=>({...JSON.parse(r.snapshot),id:r.id,date:new Date(r.released).toISOString().slice(0,10),author:originals.has(r.id)?'Kilsme':r.login}))
 }
 if(path==='GET /comments'){
  const before=Number(url.searchParams.get('before'))||Number.MAX_SAFE_INTEGER
  return all('SELECT c.id,c.uid,c.created,c.body,u.login FROM comments c JOIN users u ON u.id=c.uid WHERE thread=? AND c.id<? ORDER BY c.id DESC LIMIT 30',thread,before)
 }
 const bearer=req.headers.get('authorization')?.match(/^Bearer ([0-9a-f]{64})$/)?.[1]
 const hash=bearer&&await digest(bearer)
 const user=hash&&await first('SELECT u.* FROM sessions s JOIN users u ON s.uid=u.id WHERE s.hash=? AND s.expires>?',hash,now)
 requireThat(user,401,'请先登录 GitHub。')
 const me=role(user)
 if(path==='GET /me')return me
 if(path==='POST /logout'){
  await sql('DELETE FROM sessions WHERE hash=?',hash).run()
  return {ok:true}
 }
 if(path==='POST /comments'){
  requireThat(await threadExists(),404,'文章不存在。')
  const body=field(data.body,1500)
  const r=await sql('INSERT INTO comments(thread,uid,body,created) SELECT ?,?,?,? WHERE NOT EXISTS(SELECT 1 FROM comments WHERE uid=? AND created>?)',thread,me.id,body,now,me.id,now-10000).run()
  requireThat(r.meta.changes,429,'留言太快，请稍等 10 秒。')
  return {ok:true}
 }
 if(path==='DELETE /comments'){
  const r=await sql('DELETE FROM comments WHERE id=? AND (uid=? OR ?=1)',id,me.id,Number(me.role==='owner')).run()
  requireThat(r.meta.changes,403,'没有删除这条留言的权限。')
  return {ok:true}
 }
 const owner=me.role==='owner'
 requireThat(me.role!=='reader',403,'仅作者和受邀协作者可以查看草稿。')
 if(path==='GET /drafts'){
  if(id){
   const row=await first('SELECT * FROM drafts WHERE id=?',id)
   requireThat(row,404,'未找到草稿。')
   return {...JSON.parse(row.content),id,rev:row.rev,published:row.published_rev}
  }
  return all(`SELECT d.id,d.rev,d.published_rev AS published,d.updated,u.login AS editor,json_extract(d.content,'$.title') AS title
   FROM drafts d JOIN users u ON d.editor=u.id ORDER BY d.updated DESC`)
 }
 if(path==='POST /drafts'){
  const content=JSON.stringify(validate(data))
  const key=data.id||crypto.randomUUID()
  const rev=data.rev
  requireThat(Number.isSafeInteger(rev)&&rev>=0,400,'草稿版本无效。')
  const conflict='其他人已保存了新版本。请先复制自己的修改，刷新后合并。'
  if(rev===0){
   requireThat(!data.id||originals.has(key),400,'文章编号无效。')
   const inserted=await sql('INSERT OR IGNORE INTO drafts(id,content,author,rev,updated,editor) VALUES(?,?,?,1,?,?)',key,content,me.id,now,me.id).run()
   requireThat(inserted.meta.changes,409,conflict)
  }else{
   const changed=await sql('UPDATE drafts SET content=?,updated=?,editor=?,rev=rev+1 WHERE id=? AND rev=?',content,now,me.id,key,rev).run()
   requireThat(changed.meta.changes,409,conflict)
  }
  return {id:key,rev:rev+1}
 }
 requireThat(owner,403,'仅站长可以执行此操作。')
 if(path==='POST /publish'){
  requireThat(typeof data.id==='string'&&Number.isSafeInteger(data.rev),400,'请选择已保存的版本。')
  const result=data.withdraw
   ?await sql('UPDATE drafts SET snapshot=NULL,published_rev=NULL,released=NULL WHERE id=? AND rev=?',data.id,data.rev).run()
   :await sql('UPDATE drafts SET snapshot=content,published_rev=rev,released=coalesce(released,?) WHERE id=? AND rev=?',now,data.id,data.rev).run()
  requireThat(result.meta.changes,409,'草稿版本已变更，请刷新并确认最新内容。')
  return {ok:true}
 }
 if(path==='GET /editors')return all('SELECT id,login FROM users WHERE editor=1 ORDER BY login')
 if(path==='POST /editors'){
  const login=field(data.login,48)
  requireThat(typeof data.add==='boolean'&&/^[a-z\d-]+$/i.test(login),400,'请填写有效的 GitHub 用户名。')
  const matches=await all('SELECT id FROM users WHERE login=? COLLATE NOCASE',login)
  const uid=data.add?matches[0]?.id:data.id
  requireThat(!data.add||matches.length===1,404,'请对方先通过 GitHub 登录博客，再添加协作权限。')
  requireThat(Number.isSafeInteger(uid)&&uid!==OWNER,400,'不能修改站长身份。')
  if(data.add){
   const response=await fetch('https://api.github.com/users/'+login,{headers:{'User-Agent':'Kilsme-Journal'}})
   requireThat(response.ok&&(await response.json()).id===uid,409,'GitHub 用户名有变化，请对方重新登录后再试。')
  }
  await sql('UPDATE users SET editor=? WHERE id=?',Number(data.add),uid).run()
  return {ok:true}
 }
 throw new Problem(404,'没有这个接口。')
}
export default {
 async fetch(req,env){
  const headers={'Access-Control-Allow-Origin':ORIGIN,'Access-Control-Allow-Methods':'GET, POST, DELETE, OPTIONS','Access-Control-Allow-Headers':'authorization, content-type','Access-Control-Max-Age':'3600','Vary':'Origin','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}
  const send=(data,status=200)=>Response.json(data,{status,headers})
  try{
   const origin=req.headers.get('origin')
   requireThat(origin===ORIGIN||(!origin&&req.method==='GET'),403,'不支持该来源。')
   if(req.method==='OPTIONS')return new Response(null,{status:204,headers})
   return send(await route(req,env))
  }catch(e){
   return e instanceof Problem?send({error:e.message},e.status):send({error:'后台暂时不可用，请稍后重试。'},500)
  }
 }
}
