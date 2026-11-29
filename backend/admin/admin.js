const el=id=>document.getElementById(id)
const samples={
 projects:{title:'',slug:'',summary:'',description:'',techStack:[],category:'',featured:false,order:0,published:false},
 skills:{name:'',group:'Frontend',order:0},experience:{company:'',role:'',description:'',current:false,order:0},
 education:{institution:'',course:''},certificates:{title:'',issuer:'',published:false},profile:{name:''},messages:{},settings:{heroTitle:'',availability:false}
}
let section='projects',selected,rows=[],revision=0
function session(active){el('login').hidden=active;el('workspace').hidden=!active;el('logout').hidden=!active}
async function api(path,method='GET',body){
 const multipart=body instanceof FormData
 const r=await fetch('/api/'+path,{method,credentials:'same-origin',headers:multipart?{}:{'Content-Type':'application/json'},body:multipart?body:JSON.stringify(body)})
 const data=await r.json().catch(()=>({}))
 if(!r.ok){if(r.status===401)session(false);throw Error(data.errors?.map(e=>e.field+' '+e.message).join(', ')||data.message||'Request failed')}
 return data
}
function run(fn){return async event=>{event?.preventDefault();try{el('status').textContent='Working…';await fn(event);el('status').textContent='Ready'}catch(err){el('status').textContent=err.message}}}
function edit(row){
 selected=row?._id
 const value={...(row||samples[section])}
 for(const key of ['_id','__v','createdAt','updatedAt'])delete value[key]
 el('action').textContent=section==='settings'?'Edit settings':row?'Edit record':'Add record'
 el('record').value=JSON.stringify(value,null,2)
}
function button(title,fn){const b=document.createElement('button');b.type='button';b.textContent=title;b.onclick=run(fn);return b}
async function load(){
 const ticket=++revision
 el('list').replaceChildren();el('editor').hidden=true
 el('heading').textContent=section[0].toUpperCase()+section.slice(1)
 const data=await api(section==='settings'?'settings':'admin/'+section)
 if(ticket!==revision)return
 rows=Array.isArray(data)?data:[]
 el('editor').hidden=section==='messages'
 edit(section==='settings'?data:null)
 for(const row of rows){
  const article=document.createElement('article'),label=document.createElement('strong')
  label.textContent=row.title||row.name||row.company||row.institution||row._id
  article.append(label)
  if(section==='messages'){
   const text=document.createElement('p');text.textContent=row.email+' — '+row.message;article.append(text)
   if(!row.read)article.append(button('Mark read',async()=>{await api('admin/messages/'+row._id+'/read','PATCH');await load()}))
  }else article.append(button('Edit',()=>edit(row)))
  article.append(button('Delete',async()=>{if(confirm('Delete this record?')){await api('admin/'+section+'/'+row._id,'DELETE');await load()}}))
  el('list').append(article)
 }
 for(const b of document.querySelector('nav').children)b.setAttribute('aria-current',String(b.textContent===section))
}
for(const key of Object.keys(samples))document.querySelector('nav').append(button(key,async()=>{section=key;await load()}))
el('login').onsubmit=run(async()=>{await api('auth/login','POST',Object.fromEntries(new FormData(el('login'))));el('login').reset();session(true);await load()})
el('logout').onclick=run(async()=>{await api('auth/logout','POST');session(false)})
el('reset').onclick=run(()=>section==='settings'?load():edit(null))
el('editor').onsubmit=run(async()=>{const path='admin/'+section+(selected&&section!=='settings'?'/'+selected:'');await api(path,selected||section==='settings'?'PATCH':'POST',JSON.parse(el('record').value));await load()})
el('upload').onsubmit=run(async()=>{el('asset').textContent=JSON.stringify(await api('admin/uploads','POST',new FormData(el('upload'))));el('upload').reset()})
try{await api('auth/me');session(true);await load()}catch(err){el('status').textContent=err.message}
