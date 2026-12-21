// node --test backend/test.mjs. No network services or credentials are required.
import {DatabaseSync} from 'node:sqlite'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import worker from './worker.mjs'
const db=new DatabaseSync(':memory:')
db.exec(readFileSync(new URL('./schema.sql',import.meta.url),'utf8'))
const DB={
 prepare(sql){
  const stmt=db.prepare(sql)
  let args=[]
  return {bind(...values){args=values;return this},
   first:()=>stmt.get(...args),all:()=>({results:stmt.all(...args)}),run:()=>({meta:stmt.run(...args)})}
 },batch:items=>items.map(s=>s.run())
}
const origin='https://kilsme.github.io'
async function call(path,token,body,expected=200,from=origin){
 const headers={Origin:from,'Content-Type':'application/json'}
 if(token)headers.Authorization='Bearer '+token
 const req=new Request('https://example.test/'+path,{method:body==='delete'?'DELETE':body?'POST':'GET',body:body&&body!=='delete'?JSON.stringify(body):undefined,headers})
 const res=await worker.fetch(req,{DB,GH_CLIENT:'app',GH_SECRET:'test'})
 assert.equal(res.status,expected,path+' '+res.status+' '+(res.status===expected?'':await res.clone().text()))
 return res.json()
}
test('sign in, guest access, editorial collaboration, publication and moderation',async t=>{
 const logins={230324977:'Kilsme',100:'reader',200:'contributor'}
 let id=0
 t.mock.method(globalThis,'fetch',async(url,options)=>{
  if(url==='https://github.com/login/oauth/access_token'){
   assert.equal(options.body.get('code_verifier'),'x'.repeat(64))
   assert.equal(options.body.get('redirect_uri'),origin+(id===230324977?'/':'/authorize/'))
   return Response.json({access_token:'test-only'})
  }
  if(url==='https://api.github.com/users/contributor')return Response.json({id:200})
  assert.equal(url,'https://api.github.com/user')
  return Response.json({id,login:logins[id]})
 })
 const auth=uid=>{id=uid;return call('auth',null,{code:'code',verifier:'x'.repeat(64),callback:uid===230324977?'/':'/authorize/'})}
 const {token:a,user}=await auth(230324977)
 assert.equal(user.role,'owner')
 const {token:b}=await auth(100)
 const {token:c}=await auth(200)
 await call('me',a,null,403,'https://evil.example')
 await call('me',null,null,401)
 await call('drafts',b,null,403)
 await call('editors',b,{login:'reader',add:true},403)
 await call('editors',a,{login:'contributor',add:true})
 assert.equal((await call('me',c)).role,'editor')
 const content={title:'稿件',body:'文字',summary:'',tags:['Java'],category:'随笔',cover:1,rev:0}
 const draft=await call('drafts',c,content)
 assert.equal((await call('posts')).length,0)
 assert.equal((await call('drafts?id='+draft.id,a)).title,'稿件')
 await call('publish',c,draft,403)
 await call('publish',a,draft)
 assert.equal((await call('posts'))[0].title,'稿件')
 const next=await call('drafts',c,{...content,...draft,title:'未发布'})
 await call('drafts',a,{...content,...draft},409)
 await call('publish',a,draft,409)
 assert.equal((await call('posts'))[0].title,'稿件')
 await call('publish',a,next)
 assert.equal((await call('posts'))[0].title,'未发布')
 const path='comments?id='+draft.id
 await call(path,null,{body:'anon'},401)
 await call(path,b,{body:'测试'})
 await call(path,b,{body:'重复'},429)
 const [comment]=await call(path)
 assert.equal(comment.body,'测试')
 await call('comments?id='+comment.id,c,'delete',403)
 await call('comments?id='+comment.id,a,'delete')
 assert.deepEqual(await call(path),[])
 await call('comments?id=guestbook',a,{body:'留言'})
 assert.equal((await call('comments?id=guestbook')).length,1)
 await call('comments?id=go-slice',c,{body:'旧文章'})
 await call('publish',a,{...next,withdraw:true})
 assert.deepEqual(await call('posts'),[])
 await call('editors',a,{login:'contributor',add:false,id:200})
 await call('drafts',c,null,403)
 await call('logout',a,{})
 await call('me',a,null,401)
 db.prepare('UPDATE sessions SET expires=0').run()
 await call('me',b,null,401)
})
