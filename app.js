// Forge Ultra v2.4 — front minimal et robuste
// 0) PWA install
let deferredPrompt=null;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredPrompt=e;document.getElementById('installBtn').style.display='inline-block'});
document.getElementById('installBtn').addEventListener('click',async()=>{if(!deferredPrompt)return;deferredPrompt.prompt();await deferredPrompt.userChoice;deferredPrompt=null;document.getElementById('installBtn').style.display='none';});

// 1) State global — toujours initialisé avant tout
window.state = window.state || {
  config: { name:'Joy Manager', slug:'joy-manager', primary:'#5A0D0D', accent:'#C9A227', modules:['stocks','inventaires','reservations','paiements'] },
  blueprint: { pages: [] }
};

const CONFIG = {
  WEB_APP_URL: "https://script.google.com/macros/s/AKfycbwahDLwLBmd6OFyeeMdeoqL4lsTQedZmfciZgy6Ef-f9Ctk2qLSalZkRIA5JraLd5pb/exec",
  EMAIL: "",
  API_KEY: ""
};

// 2) Helpers UI
const $=s=>document.querySelector(s);
const log=(m)=>{ const el=$('#log'); el.textContent += (m+"\n"); el.scrollTop=el.scrollHeight; };
const logAI=(m)=>{ const el=$('#aiLog'); el.textContent += (m+"\n"); el.scrollTop=el.scrollHeight; };

// 3) Modules chips
function refreshModules(){
  const box=$('#moduleList'); box.innerHTML='';
  state.config.modules.forEach(id=>{
    const el=document.createElement('div'); el.className='chip'; el.innerHTML = id + " <span class='x' data-id='"+id+"'>✕</span>";
    box.appendChild(el);
  });
  box.querySelectorAll('.x').forEach(x=>x.addEventListener('click',()=>{
    const id=x.getAttribute('data-id'); state.config.modules=state.config.modules.filter(m=>m!==id); refreshModules();
  }));
}
$('#addModule').addEventListener('click',()=>{
  const C=['stocks','inventaires','reservations','paiements','roles','reports'];
  const next=C.find(m=>!state.config.modules.includes(m)); if(!next) return;
  state.config.modules.push(next); refreshModules();
});

// 4) Canvas
const canvasEl=$('#canvas');
function renderCanvas(){
  const bp=state.blueprint; canvasEl.innerHTML='';
  (bp.pages||[]).forEach((pg,idx)=>{
    const card=document.createElement('div'); card.className='card';
    card.innerHTML = `<h3>${pg.title||('Page '+(idx+1))}</h3><div class='muted'>${pg.type||'page'}</div><hr><pre class='code'>${JSON.stringify(pg,null,2)}</pre>`;
    canvasEl.appendChild(card);
  });
}
function pushPage(type){
  const pg={type, title: type==='dashboard'?'Dashboard':'Nouvelle page', blocks:[]};
  state.blueprint.pages = state.blueprint.pages || []; state.blueprint.pages.push(pg);
  $('#blueprint').value = JSON.stringify(state.blueprint,null,2);
  renderCanvas();
}
$('#addForm').addEventListener('click',()=>pushPage('form'));
$('#addTable').addEventListener('click',()=>pushPage('table'));
$('#addDash').addEventListener('click',()=>pushPage('dashboard'));
$('#clearCanvas').addEventListener('click',()=>{ state.blueprint.pages=[]; $('#blueprint').value=JSON.stringify(state.blueprint,null,2); renderCanvas(); });

// 5) Assistant
function parseBrief(t){
  t=(t||'').toLowerCase();
  const mods=new Set(['roles','reports']);
  if(/stock|perte|inventaire|denr|mati/.test(t)){mods.add('stocks'); mods.add('inventaires');}
  if(/r[ée]servation|banquet|chambre|booking|planning/.test(t)) mods.add('reservations');
  if(/paiement|sumup|stripe|encaissement|caisse/.test(t)) mods.add('paiements');
  const pages=[];
  if(mods.has('reservations')) pages.push({type:'form',title:'Réservations',target:'Reservations',fields:['date','nom','email','type','nb','commentaire']});
  if(mods.has('stocks')) pages.push({type:'form',title:'Pertes',target:'Pertes',fields:['date','produit','qte','unite','motif','zone','prix']});
  if(mods.has('inventaires')) pages.push({type:'dashboard',title:'Inventaires',kpis:['valeur_stock','nb_zones']});
  pages.push({type:'table',title:'Mouvements',target:'Mouvements'});
  return { modules: Array.from(mods), pages };
}
$('#analyze').addEventListener('click',()=>{
  $('#aiLog').textContent='';
  const b=$('#brief').value;
  if(!b.trim()) return logAI('Écris un brief 😉');
  const out=parseBrief(b);
  state.config.modules = Array.from(new Set([...(state.config.modules||[]), ...out.modules]));
  state.blueprint.pages = out.pages;
  $('#blueprint').value = JSON.stringify(state.blueprint,null,2);
  renderCanvas();
  logAI('• Modules: '+state.config.modules.join(', '));
  logAI('• Pages: '+out.pages.map(p=>p.title).join(' / '));
});
$('#apply').addEventListener('click',()=>{
  state.config.name = $('#appName').value;
  state.config.slug = ($('#appSlug').value||state.config.name).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'');
  state.config.primary = $('#appColor').value; state.config.accent = $('#appAccent').value;
  logAI('✅ Appliqué. Génère tes ZIP !');
});
$('#pretty').addEventListener('click',()=>{ try{ const o=JSON.parse($('#blueprint').value||'{}'); $('#blueprint').value=JSON.stringify(o,null,2); }catch(e){} });
$('#applyBp').addEventListener('click',()=>{ try{ state.blueprint=JSON.parse($('#blueprint').value||'{}'); renderCanvas(); log('Blueprint appliqué.'); }catch(e){ log('Blueprint invalide: '+e.message); } });

// 6) API quick test util (optionnel)
async function api(action,payload){
  const u=new URL(CONFIG.WEB_APP_URL);
  u.searchParams.set('action', action);
  if (CONFIG.API_KEY) u.searchParams.set('key', CONFIG.API_KEY);
  if (CONFIG.EMAIL) u.searchParams.set('email', CONFIG.EMAIL);
  if (payload) u.searchParams.set('payload', JSON.stringify(payload));
  const r = await fetch(u);
  if (!r.ok) throw new Error('API '+r.status);
  return r.json();
}

// Init
window.addEventListener('DOMContentLoaded',()=>{ refreshModules(); $('#blueprint').value = JSON.stringify(state.blueprint,null,2); renderCanvas(); });
