'use strict'
const find = s=>document.querySelector(s)
const root=document.documentElement
const theme=find('#theme')
const hero=find('.hero-art')
const dayImage=hero?.getAttribute('src')
const searchUrl=document.currentScript?.dataset.index||'/search.json'
function repaint(){
 const dark=root.dataset.theme==='dark'
 if(hero){
  const target=dark?hero.dataset.night:dayImage
  if(hero.getAttribute('src')!==target)hero.src=target
 }
 theme.setAttribute('aria-label',dark?'切换浅色模式':'切换深色模式')
 theme.title=theme.getAttribute('aria-label')
 find('[name="theme-color"]').content=dark?'#19263a':'#ffffff'
}
repaint()
theme.addEventListener('click',()=>{
 root.dataset.theme=root.dataset.theme==='dark'?'light':'dark'
 try{localStorage.setItem('kilsme-theme',root.dataset.theme)}catch{}
 repaint()
})
const toggle=find('#nav-toggle')
function menu(show){
 find('#nav').classList.toggle('open',show)
 toggle.setAttribute('aria-expanded',String(show))
 toggle.setAttribute('aria-label',show?'收起导航':'展开导航')
}
toggle.addEventListener('click',()=>menu(toggle.getAttribute('aria-expanded')!=='true'))
document.addEventListener('click',e=>{if(!toggle.contains(e.target))menu(false)})
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&toggle.getAttribute('aria-expanded')==='true'){menu(false);toggle.focus()}
})
let filters=[]
function showCategory(name){
 filters.forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.filter===name)))
 document.querySelectorAll('[data-category]').forEach(el=>{
  el.hidden=name!=='全部'&&el.dataset.category!==name
 })
 document.querySelectorAll('.count').forEach(label=>{
  const rows=label.nextElementSibling
  const count=rows.querySelectorAll('[data-category]:not([hidden])').length
  label.querySelector('span').textContent=count
  label.hidden=rows.hidden=count===0
 })
}
function setupFilters(){
 filters=Array.from(document.querySelectorAll('[data-filter]'))
 if(!filters.length)return
 const selected=new URL(location.href).searchParams.get('category')
 if(filters.some(b=>b.dataset.filter===selected))showCategory(selected)
 filters.forEach(b=>b.onclick=()=>{
  showCategory(b.dataset.filter)
  const url=new URL(location.href)
  if(b===filters[0])url.searchParams.delete('category')
  else url.searchParams.set('category',b.dataset.filter)
  history.replaceState(null,'',url)
 })
}
setupFilters()
const dialog=find('#finder'),query=find('#query'),statusLine=find('.result-title'),results=find('#results')
let index
function updateSearch(){
 if(!index)return
 const keywords=query.value.trim().toLowerCase().split(/\s+/).filter(Boolean)
 const matches=index.filter(p=>keywords.every(term=>p.terms.includes(term)))
 results.replaceChildren()
 statusLine.textContent=keywords.length?`找到 ${matches.length} 篇文章`:'所有文章'
 for(const post of matches){
  const a=document.createElement('a')
  a.href=post.link
  a.innerHTML=`<div class="cover thumb"><div class="art art-${post.cover}"></div></div><div></div>`
  a.lastChild.textContent=post.title
  const label=document.createElement('small')
  label.textContent=post.category+' · '+post.project
  a.lastChild.append(label)
  results.append(a)
 }
 if(!matches.length){
  const msg=document.createElement('p')
  msg.textContent='换个关键词试试，比如 Netty、切片或旅行。'
  results.append(msg)
 }
 results.scrollTop=0
}
async function openSearch(){
 if(dialog.open){query.focus();query.select();return}
 menu(false)
 dialog.showModal()
 query.value=''
 query.focus()
 if(!index){
  statusLine.textContent='正在加载文章…'
  try{
   const res=await fetch(searchUrl)
   if(!res.ok)throw Error()
   index=await res.json()
  }catch{
   statusLine.textContent='文章索引暂时无法加载'
   results.innerHTML='<a href="/archive/">浏览文章归档</a>'
   return
  }
 }
 updateSearch()
}
find('#search').addEventListener('click',openSearch)
find('#dismiss').addEventListener('click',()=>dialog.close())
dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()})
query.addEventListener('input',updateSearch)
query.addEventListener('keydown',e=>{
 if(e.isComposing)return
 if(e.key==='Enter')results.querySelector('a')?.click()
 if(e.key==='ArrowDown'){e.preventDefault();results.querySelector('a')?.focus()}
})
results.addEventListener('keydown',e=>{
 if(e.key==='ArrowDown'){e.preventDefault();e.target.nextElementSibling?.focus()}
 if(e.key==='ArrowUp'){e.preventDefault();(e.target.previousElementSibling||query).focus()}
})
document.addEventListener('keydown',e=>{
 if(e.target.matches('textarea,input,select,[contenteditable]')||find('#identity')?.open)return
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'||e.key==='/'&&!dialog.open){
  e.preventDefault()
  openSearch()
 }
})
const progress=find('.reading-progress')
if(progress){
 const article=find('.post')
 const body=find('.post .copy')
 const draw=()=>{
  const end=body.getBoundingClientRect().bottom
  const start=article.getBoundingClientRect().top
  const ratio=Math.min(1,Math.max(0,-start/Math.max(1,end-start-innerHeight)))
  progress.style.transform='scaleX('+ratio+')'
 }
 addEventListener('scroll',draw,{passive:true})
 addEventListener('resize',draw)
 addEventListener('pageshow',draw)
 find('.toc')?.addEventListener('toggle',draw)
 document.fonts.ready.then(draw)
}
function copyButtons(){
document.querySelectorAll('pre:has(code):not(:has(.code-copy))').forEach(block=>{
 const btn=document.createElement('button')
 const ic=path=>`<svg class="ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${path}</svg>`
 const normal=ic('<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M15 5c0-1 0-2-2-2H5c-1 0-2 1-2 2v8c0 2 1 2 2 2"/>')
 btn.type='button'
 btn.innerHTML=normal
 btn.className='code-copy'
 btn.title='复制代码'
 btn.setAttribute('aria-label','复制代码')
 let timer
 btn.addEventListener('click',async()=>{
  clearTimeout(timer)
  const code=block.querySelector('code')
  try{
   await navigator.clipboard.writeText(code.textContent)
   btn.innerHTML=ic('<path d="m4 12 5 5 11-11"/>')
   btn.title='已复制'
  }catch{
   const r=document.createRange()
   r.selectNodeContents(code)
   const sel=window.getSelection()
   sel.removeAllRanges()
   sel.addRange(r)
   btn.title='已选中，请手动复制'
  }
  btn.setAttribute('aria-label',btn.title)
  timer=setTimeout(()=>{btn.innerHTML=normal;btn.title='复制代码';btn.setAttribute('aria-label',btn.title)},1800)
 })
 block.append(btn)
})
}
copyButtons()
