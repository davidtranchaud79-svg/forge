
// Ultra v2.2 engine
let deferredPrompt=null;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredPrompt=e;document.getElementById('installBtn').style.display='inline-block'});
document.getElementById('installBtn').addEventListener('click',async()=>{if(!deferredPrompt)return;deferredPrompt.prompt();await deferredPrompt.userChoice;deferredPrompt=null;document.getElementById('installBtn').style.display='none';});

const MODULE_CATALOG=[
  {id:'stocks',name:'Stocks & Pertes'},
  {id:'inventaires',name:'Inventaires'},
  {id:'recettes',name:'Recettes'},
  {id:'reservations',name:'Réservations'},
  {id:'paiements',name:'Paiements (SumUp/Stripe)'},
  {id:'multilang',name:'Multi-langue'},
  {id:'roles',name:'Rôles & Accès'},
  {id:'reports',name:'Exports PDF'},
  {id:'scanner',name:'Scanner (EAN/QR)'}
];

const state={
  env:'dev',
  config:{name:'Nouvelle App',slug:'nouvelle-app',primary:'#5A0D0D',accent:'#C9A227',dataSource:'sheets',platform:'pwa',modules:['stocks','inventaires','roles','reports','scanner']},
  endpoints:{dev:{WEB_APP_URL:'', API_KEY:'', EMAIL:''}, staging:{WEB_APP_URL:'', API_KEY:'', EMAIL:''}, prod:{WEB_APP_URL:'', API_KEY:'', EMAIL:''}},
  blueprint:{pages:[],tables:{},actions:[], access:{}},
  plugins:[]
};

envSel.addEventListener('change',()=>{state.env=envSel.value; log('Env: '+state.env)});

function refreshModules(){
  const box=document.getElementById('moduleList'); box.innerHTML='';
  state.config.modules.forEach(m=>{
    const meta=MODULE_CATALOG.find(x=>x.id===m)||{name:m};
    const el=document.createElement('div'); el.className='chip'; el.innerHTML=`${meta.name}<span class="x" data-id="${m}">✕</span>`; box.appendChild(el);
  });
  box.querySelectorAll('.x').forEach(x=>x.addEventListener('click',()=>{const id=x.getAttribute('data-id'); state.config.modules=state.config.modules.filter(s=>s!==id); refreshModules();}));
}
document.getElementById('addModule').addEventListener('click',()=>{const rest=MODULE_CATALOG.filter(m=>!state.config.modules.includes(m.id)); if(!rest.length)return; state.config.modules.push(rest[0].id); refreshModules();});

function getConfigFromForm(){
  state.config.name=appName.value||'Nouvelle App';
  state.config.slug=(appSlug.value||state.config.name).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'');
  state.config.primary=appColor.value||'#5A0D0D'; state.config.accent=appAccent.value||'#C9A227';
  state.config.dataSource=dataSource.value||'sheets'; state.config.platform=platform.value||'pwa';
}
function setFormFromConfig(){ appName.value=state.config.name; appSlug.value=state.config.slug; appColor.value=state.config.primary; appAccent.value=state.config.accent; dataSource.value=state.config.dataSource; platform.value=state.config.platform; }

document.getElementById('loadPreset').addEventListener('click',()=>{
  try{ const raw=document.getElementById('preset-comp').textContent; const preset=JSON.parse(raw);
    state.config.modules=Array.from(new Set([...state.config.modules,...preset.modules])); state.blueprint=preset.blueprint;
    blueprint.value=JSON.stringify(state.blueprint,null,2); refreshModules(); renderCanvas(); log('Preset Compagnonnage chargé.');
  }catch(e){ log('Preset indisponible: '+e.message); }
});

function log(m){const el=document.getElementById('log'); el.textContent+=(m+'\n'); el.scrollTop=el.scrollHeight;}

function fill(str, extra){ return str
  .replace(/{{APP_NAME}}/g,state.config.name).replace(/{{APP_SLUG}}/g,state.config.slug)
  .replace(/{{PRIMARY_COLOR}}/g,state.config.primary).replace(/{{ACCENT_COLOR}}/g,state.config.accent)
  .replace(/{{DATA_SOURCE}}/g,state.config.dataSource).replace(/{{MODULES}}/g,state.config.modules.join(', '))
  .replace(/{{NAV_LINKS}}/g,extra.NAV_LINKS||'').replace(/{{FRONT_ROUTES}}/g,extra.FRONT_ROUTES||'')
  .replace(/{{FRONT_VIEWS}}/g,extra.FRONT_VIEWS||'').replace(/{{BACKEND_ROUTES}}/g,extra.BACKEND_ROUTES||'')
  .replace(/{{BACKEND_DASH}}/g,extra.BACKEND_DASH||'').replace(/{{BACKEND_MODULES}}/g,extra.BACKEND_MODULES||''); }

document.getElementById('applyBlueprint').addEventListener('click',()=>{
  try{ state.blueprint=JSON.parse(blueprint.value||'{}'); renderCanvas(); log('Blueprint appliqué.'); }catch(e){ log('Blueprint invalide: '+e.message); }
});
document.getElementById('prettyBlueprint').addEventListener('click',()=>{ try{ const obj=JSON.parse(blueprint.value||'{}'); blueprint.value=JSON.stringify(obj,null,2); }catch(e){} });

function buildBackendZip(){
  getConfigFromForm();
  const z=new ZipBuilder(); const T=window.TEMPLATES;
  let routes=[],dash=[],code=[];
  state.config.modules.forEach(m=>{const mod=T.modules.backend[m]; if(!mod)return; if(mod.routes)routes.push(mod.routes); if(mod.dash)dash.push(mod.dash); if(mod.code)code.push(mod.code);});
  Object.entries(T.backend).forEach(([n,c])=> z.addFile(n, fill(c,{BACKEND_ROUTES:routes.join('\n  '),BACKEND_DASH:dash.join('\n  '),BACKEND_MODULES:code.join('\n')})) );
  Object.entries(T.csv).forEach(([n,c])=> z.addFile('csv/'+n,c));
  // PDF templates bundled
  z.addFile('bail_modele.html', window.TEMPLATES.backend['bail_modele.html']);
  z.addFile('recu_fiscal.html', window.TEMPLATES.backend['recu_fiscal.html']);
  z.addFile('blueprint.json', JSON.stringify(state.blueprint,null,2));
  z.download(state.config.slug+'-backend.zip'); log('Backend généré.');
}
function buildFrontZip(){
  getConfigFromForm();
  const z=new ZipBuilder(); const T=window.TEMPLATES;
  let nav=[],routes=[],views=[];
  state.config.modules.forEach(m=>{const mod=T.modules.front[m]; if(!mod)return; if(mod.nav)nav.push(mod.nav); if(mod.route)routes.push(mod.route); if(mod.view)views.push(mod.view);});
  Object.entries(T.front).forEach(([n,c])=> z.addFile(n, fill(c,{NAV_LINKS:nav.join('\n'),FRONT_ROUTES:routes.join(' '),FRONT_VIEWS:views.join('\n')})) );
  z.addFile('blueprint.json', JSON.stringify(state.blueprint,null,2));
  // include env config
  z.addFile('env.json', JSON.stringify(state.endpoints,null,2));
  z.download(state.config.slug+'-front.zip'); log('Front généré.');
}
document.getElementById('genBackend').addEventListener('click',buildBackendZip);
document.getElementById('genFront').addEventListener('click',buildFrontZip);

// Store
function refreshStore(){
  const list=document.getElementById('storeList'); list.innerHTML='';
  (window.PLUGIN_STORE||[]).forEach(p=>{
    const div=document.createElement('div'); div.className='item';
    div.innerHTML=`<span>${p.name}</span><button class="ghost" data-id="${p.id}">Ajouter</button>`;
    list.appendChild(div);
  });
  list.querySelectorAll('button').forEach(b=> b.addEventListener('click',()=>applyPlugin(b.getAttribute('data-id')) ));
}
function applyPlugin(id){
  const p=(window.PLUGIN_STORE||[]).find(x=>x.id===id); if(!p) return;
  state.config.modules=Array.from(new Set([...(state.config.modules||[]), ...(p.modules||[])]));
  // naive merge
  state.blueprint.pages=[...(state.blueprint.pages||[]), ...((p.blueprint&&p.blueprint.pages)||[])];
  state.blueprint.tables=Object.assign({}, state.blueprint.tables||{}, (p.blueprint&&p.blueprint.tables)||{});
  blueprint.value=JSON.stringify(state.blueprint,null,2); refreshModules(); renderCanvas(); log('Plugin '+p.name+' appliqué.');
}

// init
window.addEventListener('DOMContentLoaded',()=>{
  refreshModules(); setFormFromConfig(); blueprint.value=JSON.stringify(state.blueprint,null,2);
  refreshStore();
});
