import {projects,posts} from './articles.mjs'
import {writeFileSync,mkdirSync,readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const gh='https://github.com/Kilsme'
const origin='https://kilsme.github.io/'
const links=[]
const versioned=name=>'/'+name+'?v='+createHash('sha256').update(readFileSync('docs/'+name)).digest('hex').slice(0,10)
const css=versioned('style.css')
const script=versioned('blog.js')
const journal=versioned('journal.js')
const api=(process.env.JOURNAL_API||readFileSync('backend/origin.txt','utf8')).trim()
if(api&&!/^https:\/\/[a-z0-9.-]+\.workers\.dev$/.test(api))throw Error('Invalid API origin')
function markdown(html){
 const tick=String.fromCharCode(96)
 return html.trim().replace(/<pre><code>([\s\S]*?)<\/code><\/pre>/g,(_,body)=>tick.repeat(3)+'\n'+body+'\n'+tick.repeat(3)+'\n')
 .replace(/<code>/g,tick).replace(/<\/code>/g,tick).replace(/<h2>/g,'## ').replace(/<li>/g,'- ')
 .replace(/<\/(?:h2|p|li|ul)>/g,'\n').replace(/<(?:ul|p)>/g,'').replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&amp;','&').trim()
}
writeFileSync('docs/catalog.json',JSON.stringify(posts.map(p=>({...p,body:markdown(p.body),link:archivePath(p),source:urlFor(p)}))))
function urlFor(p){return gh+'/'+p.project+'/'+p.source}
const catalog=versioned('catalog.json')
writeFileSync('docs/search.json',JSON.stringify(posts.map(p=>({link:archivePath(p),title:p.title,category:p.category,project:p.project,cover:p.cover,terms:[p.title,p.category,p.project,...p.tags,p.summary,p.body.replace(/<[^>]+>/g,' ')].join(' ').toLowerCase()}))))
const searchUrl=versioned('search.json')
const icons={
  search:'<circle cx="10.8" cy="10.8" r="7.5"/><path d="m16.3 16.3 4.9 4.9"/>',
  github:'<path stroke="none" fill="currentColor" d="M12 .7a11.6 11.6 0 0 0-3.67 22.6c.58.1.79-.25.79-.56l-.02-2.16c-3.23.7-3.91-1.37-3.91-1.37-.53-1.34-1.29-1.7-1.29-1.7-1.05-.72.08-.7.08-.7 1.17.08 1.78 1.2 1.78 1.2 1.03 1.78 2.72 1.27 3.38.97.1-.75.4-1.26.74-1.55-2.58-.29-5.29-1.29-5.29-5.73 0-1.27.45-2.3 1.2-3.12-.12-.3-.52-1.48.12-3.08 0 0 .98-.31 3.2 1.19a11.14 11.14 0 0 1 5.82 0c2.22-1.5 3.2-1.2 3.2-1.2.64 1.61.24 2.79.12 3.09.75.82 1.2 1.85 1.2 3.12 0 4.46-2.72 5.43-5.3 5.72.41.36.78 1.07.78 2.15l-.02 3.17c0 .31.22.67.8.56A11.6 11.6 0 0 0 12 .7Z"/>',
  moon:'<path d="M20.8 13.35a9.1 9.1 0 0 1-10.2-10.2 9.05 9.05 0 1 0 10.2 10.2Z"/>',
  sun:'<circle cx="12" cy="12" r="4.4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.45 1.45m11.1 11.1L19 19M5 19l1.45-1.45m11.1-11.1L19 5"/>',
  menu:'<path d="M3 5h18M3 12h18M3 19h18"/>',
  close:'<path d="m5 5 14 14M5 19 19 5"/>',
  date:'<rect x="3" y="5" width="18" height="16" rx="2.7"/><path d="M7.5 3v4m9-4v4M3 10h18"/>',
  time:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  folder:'<path d="M3 6a2 2 0 0 1 2-2h5l2.5 3H20a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/>',
  copy:'<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M15 5c0-1 0-2-2-2H5c-1 0-2 1-2 2v8c0 2 1 2 2 2"/>',
  pin:'<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
  check:'<path d="m4 12 5 5 11-11"/>',
  book:'<path d="M3 4c3.5-.7 6.5-.2 9 1.7C14.5 3.8 17.5 3.3 21 4v15c-3.5-.7-6.5-.2-9 1.6C9.5 18.8 6.5 18.3 3 19ZM12 6v14"/>'
}
const i=name=>`<svg class="ico ${name}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg>`
const book=`<svg class="pixel-book" viewBox="0 0 32 28" fill="none" shape-rendering="crispEdges" aria-hidden="true"><path fill="#18366b" d="M0 5h4V2h8v2h3v2h2V4h3V2h8v3h4v19H20v2h-8v-2H0z"/><path fill="#368aff" d="M2 7h28v15h-9v1h-3v1h-4v-1h-3v-1H2z"/><path fill="#fff" d="M5 4h6v1h2v1h2v15h-2v-2H5zm22 0h-6v1h-2v1h-2v15h2v-2h8z"/><path fill="#bedffe" d="M7 8h5v2H7zm0 4h6v2H7zm13-4h5v2h-5zm-1 4h6v2h-6z"/><path fill="#ffae5c" d="M22 3h3v7h-1V9h-1v1h-1z"/></svg>`
const spark=`<svg class="spark" viewBox="0 0 50 46" shape-rendering="crispEdges" aria-hidden="true"><defs><path id="star" d="M11 0h4v7h3v3h7v5h-7v3h-3v7h-4v-7H8v-3H1v-5h7V7h3z"/></defs><g fill="#ffd64d" stroke="#9d611c" stroke-width="1.6" stroke-linejoin="round"><use href="#star" x="3" y="9"/><use href="#star" transform="translate(30 1) scale(.61)"/></g><path fill="white" d="M15 17h2v4h-4v-2h2zM34 28h3v5h5v3h-5v6h-3v-6h-5v-3h5z"/></svg>`
const ext=(url,txt,cls='')=>`<a href="${url}" class="${cls}" target="_blank" rel="noopener noreferrer">${txt}</a>`
const nav=[['','首页'],['archive/','文章'],['tags/','标签'],['projects/','项目'],['guestbook/','留言'],['about/','关于']]
function archivePath(p){return `/posts/${p.id}/`}
const url=urlFor
const categories=['全部','AI Agent','后端开发','学习笔记']
const minutes=p=>Math.ceil(p.body.replace(/<[^>]+>/g,'').length/350)
const cover=(p,cls='')=>`<div class="cover ${cls}" aria-hidden="true"><div class="art art-${p.cover}"></div></div>`
const badge=p=>`<span class="category c${categories.indexOf(p.category)}">${p.category}</span>`
const tags=arr=>`<div class="tags">${arr.map(t=>`<span>${t}</span>`).join('')}</div>`
const folder=`<svg viewBox="0 0 32 28" class="pixel-book" shape-rendering="crispEdges" aria-hidden="true"><path fill="#49354a" d="M1 3h13v2h3v2h13v4h2v5h-1v5h-1v4H0V5h1z"/><path fill="#ed9742" d="M2 5h11v2h3v2h12v3H5v9H2z"/><path fill="#fff9d8" d="M8 9h14v2h4v3H8z"/><path fill="#ffd257" d="M6 13h24v3h-1v5h-1v2H4v-5h1v-3h1z"/><path fill="#fff5a6" d="M6 13h24v2H6z"/></svg>`
const repoIcons=[
 `<path fill="#223e64" d="M12 0h8v3h4v2h3v3h2v4h2v9h-2v4h-3v3h-4v2H10v-2H6v-3H3v-4H1v-9h2V8h2V5h3V3h4z"/><path fill="#ffc15a" d="M9 5h14v2h2v2h2v4h2v7h-2v4h-3v2h-3v2H11v-2H8v-2H5v-4H3v-7h2V9h2V7h2z"/><path fill="#225492" d="M12 7h8v2h4v3h2v9h-2v2h-4v2h-8v-2H8v-2H6v-9h2V9h4z"/><path fill="#8be8f5" d="M12 9h8v2h3v2h1v7h-2v2H10v-2H8v-7h1v-2h3z"/><path fill="#fe555a" d="M21 10v5h-2v3h-6v-4h3v-2h3v-2z"/><path fill="#fff" d="M11 23v-5h2v-3h5v4h-2v2h-3v2z"/><path fill="#263859" d="M15 15h3v3h-3z"/>`,
 `<path fill="#303354" d="M3 4h26v2h2v20h-2v2H3v-2H1V6h2z"/><path fill="#9682dc" d="M3 6h26v9H3zm0 11h26v9H3z"/><path fill="#c7c2ff" d="M3 6h26v2H3zm0 11h26v2H3z"/><path fill="#353763" d="M5 9h22v5H5zm0 11h22v5H5z"/><path fill="#65f3d1" d="M7 10h3v3H7zm0 11h3v3H7z"/><path fill="#faba76" d="M12 10h2v3h-2zm0 11h2v3h-2z"/><path fill="#949bca" d="M19 11h6v1h-6zm0 11h6v1h-6z"/>`
]
function pinned(p,k){
 const notes=posts.filter(post=>post.project===p.name)
 return `<article class="panel pinned"><div class="repo-name"><svg viewBox="0 0 32 32" shape-rendering="crispEdges" aria-hidden="true">${repoIcons[k]}</svg><h3>${p.name}</h3>${ext(gh+'/'+p.name,i('github')+'源码')}</div>
 <p>${p.desc}</p><div class="repo-reading">${notes.map(note=>`<a href="${archivePath(note)}">${i('book')}${note.title}</a>`).join('')}</div></article>`
}
function articleText(p){
 const contents=[]
 const body=p.body.replace(/<h2>(.*?)<\/h2>/g,(_,title)=>{
  const id='section-'+(contents.length+1)
  contents.push(`<li><a href="#${id}">${title}</a></li>`)
  return `<h2 id="${id}" tabindex="-1">${title}</h2>`
 })
 if(!contents.length)return body
 return `<details class="toc"><summary>${i('book')}文章目录<span>${contents.length} 节</span></summary>
 <nav aria-label="文章目录"><ol>${contents.join('')}</ol></nav></details>${body}`
}
const chips=()=>`<div class="filters" role="group" aria-label="筛选文章">${categories.map((c,k)=>`<button type="button" data-filter="${c}" aria-pressed="${!k}">${c}</button>`).join('')}</div>`
const meta=p=>`<div class="meta"><span>${i('date')}<time datetime="${p.date}">${p.date.replaceAll('-','.')}</time></span><span>${i('time')}${minutes(p)} 分钟阅读</span></div>`
function card(p){return `<article data-category="${p.category}" data-slug="${p.id}"><a class="card" href="${archivePath(p)}">
${cover(p)}
<div class="card-inner"><div class="byline">${badge(p)}${meta(p)}</div>
<h3>${p.title}</h3><p>${p.summary}</p></div></a></article>`}
function row(p){return `<a class="entry" href="${archivePath(p)}" data-category="${p.category}">${cover(p,'thumb')}<div class="entry-content"><h3>${p.title}</h3><span>${p.project}　·　${minutes(p)} 分钟阅读</span></div>${badge(p)}</a>`}
function page(path,title,description,body,tab=path){
  const dir='docs/'+path
  const canonical=origin+path
  const internal=['studio/','authorize/','read/'].includes(path)
  if(!internal)links.push(canonical)
  mkdirSync(dir,{recursive:true})
  writeFileSync(dir+'index.html',`<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}${path?' · Kilsme 的博客':''}</title>
<meta name="description" content="${description}">
<meta name="author" content="Kilsme">
${internal?'<meta name="robots" content="noindex">':'<link rel="canonical" href="'+canonical+'">'}
<meta name="referrer" content="no-referrer">
<meta property="og:site_name" content="Kilsme 的博客">
<meta property="og:locale" content="zh_CN">
<meta property="og:type" content="${path.startsWith('posts/')?'article':'website'}">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="${origin}assets/lakeside.webp">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#ffffff">
<link rel="icon" type="image/jpeg" href="/assets/avatar.jpg">
<script>try{if(localStorage.getItem('kilsme-theme')==='dark')document.documentElement.dataset.theme='dark'}catch{}</script>
${path?'':'<link rel="preload" href="/assets/jersey.ttf" as="font" type="font/ttf" crossorigin><link rel="preload" href="/assets/lakeside.webp" as="image">'}
<link rel="stylesheet" href="${css}">
<link rel="stylesheet" href="${versioned('journal.css')}">
<script defer src="${script}" data-index="${searchUrl}"></script>
${['studio/','read/'].includes(path)||path.startsWith('posts/')?'<script defer src="/vendor/marked.js"></script><script defer src="/vendor/purify.js"></script>':''}
<script defer src="${journal}" data-catalog="${catalog}" data-api="${api}"></script>
</head>
<body>
<a class="skip" href="#main">跳到正文</a>
<header class="site-head"><div class="wrap topbar">
<a class="logo" href="/" aria-label="Kilsme 首页"><img width="40" height="40" src="/assets/avatar.jpg" alt="">Kilsme</a>
<nav id="nav" aria-label="站点导航">${nav.map(([href,label])=>`<a href="/${href}"${tab===href?' aria-current="page"':''}>${label}</a>`).join('')}</nav>
<div class="tools">
<button type="button" id="search" aria-label="搜索文章" aria-keyshortcuts="Control+k Meta+k" title="搜索文章 (Ctrl K)">${i('search')}</button>
<button type="button" id="theme" aria-label="切换深色模式">${i('moon')}${i('sun')}</button>
<span class="divider"></span>
${api?`<button type="button" id="account" aria-haspopup="dialog">${i('github')}<span>登录</span></button>`:`<a href="/studio/" id="account" aria-label="写作室"><svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round"><path d="m16 4 4 4m-5-3 2-2a2.8 2.8 0 0 1 4 4L9 19l-6 2 2-6z"/></svg><span>写稿</span></a>`}
<button type="button" id="nav-toggle" aria-expanded="false" aria-controls="nav" aria-label="展开导航">${i('menu')}${i('close')}</button>
</div></div></header>
<main id="main">${body}</main>
<dialog id="identity" class="box" aria-labelledby="identity-title"><form method="dialog"><button class="cross" aria-label="关闭">${i('close')}</button></form>
<div id="identity-body"></div></dialog>
<div id="toast" role="status" hidden></div>
<footer><div class="wrap"><span>© 2026 Kilsme</span><span lang="en">Time allows no backtracking.</span>${ext(gh,i('github')+'GitHub')}</div></footer>
<dialog id="finder" aria-label="搜索文章"><div class="find-input">${i('search')}<input id="query" autocomplete="off" inputmode="search" autofocus placeholder="搜索文章、标签或项目…" aria-label="搜索文章、标签或项目"><button type="button" id="dismiss" aria-label="关闭搜索">${i('close')}</button></div><div class="result-title" aria-live="polite"></div><div id="results"></div></dialog>
</body></html>`)
}
const tagList=[...new Set(posts.flatMap(p=>p.tags))]
const tagLinks=tagList.map(t=>`<a href="/tags/?tag=${encodeURIComponent(t)}">${t}</a>`).join('')
page('','Kilsme 的博客','记录后端开发、AI Agent 和开源项目的学习笔记。分享 TravelScope、RPC-java 与 Go 的实践。',`
<section class="hero">
<img class="hero-art" alt="" src="/assets/lakeside.webp" data-night="/assets/lakeside-night.webp" width="2172" height="724" fetchpriority="high">
<div class="reflections" aria-hidden="true"><b></b><b></b><b></b><b></b><b></b></div>
<div class="wrap intro">
<h1 lang="en">Hi, I'm Kilsme${spark}</h1>
<p class="signature" lang="en">Time allows no backtracking.<span aria-hidden="true"></span></p>
<p class="bio">记录后端开发、AI Agent 与开源实践。</p>
<div class="hero-links"><a class="pill solid" href="#journal">${i('book')}随便看看</a><a class="pill" href="/guestbook/">给我留言 <span aria-hidden="true">↗</span></a></div>
</div>
</section>
<div class="wrap journal" id="journal"><section class="articles" aria-labelledby="latest">
<div class="section-head"><h2 id="latest">${book}最新文章</h2>${chips()}</div>
<div class="feed">${posts.map(card).join('')}</div>
</section>
<aside class="sidebar">
<section class="panel profile">
<div class="skyline"></div><a href="/about/"><img src="/assets/avatar.jpg" width="86" height="86" alt=""><h2>Kilsme</h2></a>
<p>在哈尔滨读书，写代码，也喜欢山和湖。</p>
<div class="stats"><a href="/archive/"><b id="post-count">${posts.length}</b>文章</a><a href="/tags/"><b id="tag-count">${tagList.length}</b>标签</a><a href="/projects/"><b>${projects.length}</b>项目</a></div>
<div class="social">${ext(gh,i('github')+'GitHub')}<a href="/about/">关于我 ↗</a></div></section>
<section class="panel topics"><h2>文章标签</h2><div class="cloud" id="topics">${tagLinks}</div></section>
<section class="panel topics"><h2>从这里开始</h2>${posts.slice(0,3).map(p=>`<a class="pick" href="${archivePath(p)}">${cover(p,'thumb')}${p.title}</a>`).join('')}</section>
</aside></div>
<section class="wrap featured" aria-labelledby="featured">
<div class="section-head"><h2 id="featured">${folder}置顶项目</h2><a href="/projects/">全部项目</a></div>
<div class="featured-grid">${projects.slice(0,2).map(pinned).join('')}</div>
</section>`)
page('archive/','文章归档','浏览 Kilsme 的全部开发文章，按类别筛选技术笔记。',`
<section class="wrap narrow listing"><div class="section-head"><h1>${book}文章归档</h1>${chips()}</div>
${Object.entries(Object.groupBy(posts,p=>p.date.slice(0,7))).map(([date,items])=>{
 const [year,month]=date.split('-')
 return `<p class="count">${year} 年 ${Number(month)} 月 · 共 <span>${items.length}</span> 篇</p><div class="rows">${items.map(row).join('')}</div>`
}).join('')}</section>`)
page('tags/','文章标签','按标签浏览文章。',`
<section class="wrap narrow listing"><div class="section-head"><h1>${book}文章标签</h1></div><div class="cloud" id="tag-cloud">${tagLinks}</div>
<p class="tag-title" aria-live="polite">全部文章</p><div class="rows" id="tag-rows">${posts.map(row).join('')}</div></section>`)
page('guestbook/','留言板','给 Kilsme 留个言，聊聊项目、技术或路上的风景。',`
<div class="wrap narrow listing"><section class="panel"><div class="lake-strip"></div><div class="box"><h1>湖畔留言板</h1><p>可以聊聊最近在写的代码，也可以分享一处喜欢的风景。</p></div></section>
<section class="panel discussion" id="discussion" data-thread="guestbook"></section></div>`)
page('authorize/','GitHub 登录','验证 GitHub 身份。','<section class="wrap narrow listing"><div id="callback" class="panel box" role="status">正在验证 GitHub 身份…</div></section>')
page('studio/','写作室','创建和协作编辑文章。','<section class="wrap listing narrow" id="studio"><h1>写作室</h1><p>正在检查作者权限…</p></section>')
page('read/','阅读文章','湖畔手记。',`<div class="wrap reading"><nav class="crumb"><a href="/">首页</a> / <a href="/archive/">文章归档</a></nav><article class="panel post"><div class="copy">正在读取文章…</div></article><section class="panel discussion" id="discussion" hidden></section></div>`,'archive/')
page('projects/','开源项目','Kilsme 在 GitHub 上的开源项目与相关笔记。',`
<section class="wrap listing projects">
<div class="section-head"><h1>${i('folder')}开源项目</h1>${ext(gh+'?tab=repositories',i('github')+'全部仓库','pill')}</div>
<div class="grid">${projects.map((p,k)=>`<article class="project panel">${cover(p)}<div class="card-inner"><h2>${p.name}</h2><p>${p.desc}</p>${tags(p.tags)}<div class="project-links">${ext(gh+'/'+p.name,i('github')+'查看源码')}<a href="${archivePath(posts.find(post=>post.project===p.name))}">${i('book')}阅读笔记</a></div></div></article>`).join('')}</div></section>`)
page('about/','关于我','我是 Kilsme，在哈尔滨学习数据科学与大数据技术。',`
<section class="wrap narrow listing about"><div class="panel">
<div class="portrait"><img src="/assets/avatar.jpg" width="104" height="104" alt="Kilsme 的 GitHub 头像"><div><h1>Hi, I'm Kilsme${spark}</h1><p>Time allows no backtracking.</p></div></div>
<div class="copy"><h2>关于我</h2><p>你好，我是 Kilsme，目前在哈尔滨读数据科学与大数据技术专业（2024–2028）。我喜欢写后端，也在探索怎么让 AI 智能体解决日常问题。</p>
<p>我主要写 Java，也在学习 Go。在 <a href="/posts/rpc-java/">RPC-java</a> 里，我从一次远程调用出发，研究服务发现、超时与熔断。在 <a href="/posts/travelscope/">TravelScope</a> 里，我关心模型如何选择景点，以及代码怎样检查一条路线能不能走完。</p>
<h2>关于这个博客</h2><p>这里收集我的项目拆解与学习笔记。每篇都附了 GitHub 入口，可以一边读，一边对照项目的实现。</p>
${tags(['Java','Go','Spring Boot','Spring AI','RAG','AI Agent'])}
<div class="about-links">${ext(gh,i('github')+' GitHub · Kilsme','pill solid')}<a class="pill" href="/projects/">${i('folder')}开源项目</a></div></div></div></section>`)
for(const p of posts){
 const related=posts.filter(x=>x!==p).sort((a,b)=>Number(b.project===p.project)-Number(a.project===p.project)||Number(b.category===p.category)-Number(a.category===p.category)).slice(0,2)
 page(archivePath(p).slice(1),p.title,p.summary,`
 <div class="wrap reading"><nav class="crumb" aria-label="当前位置"><a href="/">首页</a><span>/</span><a href="/archive/">文章归档</a><span>/</span>${p.project}</nav>
 <div class="reading-progress" aria-hidden="true"></div>
 <article class="panel post">
 <header>${badge(p)}<h1>${p.title}</h1><div class="post-info"><a href="/about/"><img src="/assets/avatar.jpg" width="28" height="28" alt="">Kilsme</a>${meta(p)}</div></header>
 ${cover(p,'lead-art')}<div class="copy">${articleText(p)}
 ${tags(p.tags)}<div class="source"><div>${i('github')}项目来源</div>${ext(url(p),'Kilsme / '+p.project+' / '+p.source.split('/').at(-1))}</div>
 </div></article>
 <section class="panel discussion" id="discussion" data-thread="${p.id}"></section>
 <h2 class="related">继续阅读</h2><div class="rows">${related.map(row).join('')}</div></div>`,'archive/')
}
writeFileSync('docs/.nojekyll','')
writeFileSync('docs/robots.txt',`User-agent: *\nAllow: /\nSitemap: ${origin}sitemap.xml\n`)
writeFileSync('docs/sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${links.map(link=>`  <url><loc>${link}</loc></url>`).join('\n')}
</urlset>
`)
writeFileSync('docs/404.html',`<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><title>页面未找到 · Kilsme 的博客</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><link rel="stylesheet" href="${css}">
<link rel="icon" href="/assets/avatar.jpg"></head><body>
<main><section class="wrap narrow listing"><div class="panel"><div class="portrait">
<img src="/assets/avatar.jpg" width="92" height="92" alt=""><div><h1>404</h1><p>没有找到这个页面</p></div></div>
<div class="copy"><p>链接可能有误，或者文章已移到其他位置。</p>
<div class="about-links"><a class="pill solid" href="/">回到首页</a><a class="pill" href="/archive/">浏览文章归档</a></div>
</div></div></section></main></body></html>`)
