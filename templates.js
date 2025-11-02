
window.TEMPLATES={
  backend:{
    'Code.gs': `const TZ='Europe/Brussels';
function _ss(){return SpreadsheetApp.getActiveSpreadsheet();}
function _getSheet(n,c){let s=_ss().getSheetByName(n); if(!s&&c) s=_ss().insertSheet(n); return s;}
function _json(d){return ContentService.createTextOutput(JSON.stringify(d)).setMimeType(ContentService.MimeType.JSON)}
function cors(o){return o.setHeader('Access-Control-Allow-Origin','*')}
function doGet(e){const a=(e.parameter&&e.parameter.action)||'ping'; try{
  if(a==='ping')return cors(_json({ok:true,app:'{{APP_NAME}}'}));
  if(a==='dashboard'){_enforceRole_(e,'user'); return cors(_json(getDashboardData()));}
  if(a==='genBailPDF')return genBailPDF(e);
  if(a==='genRecuPDF')return genRecuPDF(e);
  if(a==='recordReservation'){_enforceRole_(e,'user'); return cors(_json(recordReservation(JSON.parse(e.parameter.payload||'{}'))));}
  if(a==='recordLoss'){_enforceRole_(e,'editor'); return cors(_json(recordLoss(JSON.parse(e.parameter.payload||'{}'))));}
  if(a==='ensureMonthly'){_enforceRole_(e,'editor'); ensureMonthlySheets_(); return cors(_json({ok:true}));}
  if(a==='logPayment'){_enforceRole_(e,'editor'); return cors(_json(logPayment(JSON.parse(e.parameter.payload||'{}'))));}
  if(a==='role')return cors(_json({ok:true,role:_getRole_(e.parameter.email||'')}));
  return cors(_json({ok:false,error:'unknown action'}));
} catch(err){return cors(_json({ok:false,error:String(err)})}}
function getDashboardData(){let out={ok:true,ts:new Date().toISOString()}; out.stock_value=computeStock_(); out.mois=Utilities.formatDate(new Date(),TZ,'yyyy-MM'); return out;}

// ===== ACL =====
function _getRole_(email){const sh=_getSheet('Users_Roles');if(!sh||sh.getLastRow()<2) return 'admin';const rows=sh.getRange(2,1,sh.getLastRow()-1,3).getValues();const f=rows.find(r=>String(r[0]).toLowerCase()===String(email).toLowerCase());return f?String(f[2]||'user'):'user';}
function _enforceRole_(e,need){const email=(e&&e.parameter&&e.parameter.email)||'';const role=_getRole_(email);const map={user:1,editor:2,admin:3}; if((map[role]||1)<(map[need]||1)) throw 'forbidden';}

// ===== PDF Engine =====
function _renderTemplate_(name, data){ const html = HtmlService.createTemplateFromFile(name); Object.keys(data||{}).forEach(k=> html[k]=data[k]); const out = html.evaluate().setSandboxMode(HtmlService.SandboxMode.IFRAME).getContent(); const blob = Utilities.newBlob(out, 'text/html', name+'.html'); return blob; }
function htmlToPdf_(blob){ const tmp = DriveApp.createFile(blob); const pdf = tmp.getAs('application/pdf'); const saved = DriveApp.getRootFolder().createFile(pdf); tmp.setTrashed(true); return {fileId: saved.getId(), name: saved.getName()}; }
function genBailPDF(e){ _enforceRole_(e,'editor'); const payload=JSON.parse(e.parameter.payload||'{}'); const blob=_renderTemplate_('bail_modele', payload); return cors(_json(htmlToPdf_(blob))); }
function genRecuPDF(e){ _enforceRole_(e,'editor'); const payload=JSON.parse(e.parameter.payload||'{}'); const blob=_renderTemplate_('recu_fiscal', payload); return cors(_json(htmlToPdf_(blob))); }

// ===== Modules =====
function computeStock_(){const s=_getSheet('Stock_Courant');let t=0;if(s&&s.getLastRow()>1){const rows=s.getRange(2,1,s.getLastRow()-1,s.getLastColumn()).getValues();rows.forEach(r=>t+=(Number(r[2])||0)*(Number(r[3])||0));}return Number(t.toFixed(2));}
function recordLoss(p){const ym=Utilities.formatDate(new Date(),TZ,'yyyy-MM');const sh=_getSheet('Pertes_'+ym,true);if(sh.getLastRow()===0)sh.appendRow(['date','user','produit','qte','unite','motif','zone','prix']);sh.appendRow([p.date||Utilities.formatDate(new Date(),TZ,'yyyy-MM-dd'),p.user||'',p.produit||'',Number(p.qte)||0,p.unite||'',p.motif||'',p.zone||'',Number(p.prix)||0]);return {ok:true};}
function ensureMonthlySheets_(){const ym=Utilities.formatDate(new Date(),TZ,'yyyy-MM');const z=_getSheet('Zones');const zones=z?z.getRange(2,1,Math.max(0,z.getLastRow()-1),1).getValues().flat().filter(Boolean):['Général'];zones.forEach(v=>{const n=('Inventaire_'+ym+'_'+v).slice(0,99);const sh=_getSheet(n,true);if(sh.getLastRow()===0)sh.appendRow(['mois','zone','produit','unite','qte']);});}
function recordReservation(p){const sh=_getSheet('Reservations',true);if(sh.getLastRow()===0)sh.appendRow(['date','nom','email','type','nb','commentaire']);sh.appendRow([p.date||new Date(),p.nom||'',p.email||'',p.type||'banquet',Number(p.nb)||0,p.commentaire||'']);return {ok:true};}
function logPayment(p){const sh=_getSheet('Payments',true);if(sh.getLastRow()===0)sh.appendRow(['ts','operation','amount','currency','ref','provider']);sh.appendRow([new Date(),p.operation||'',Number(p.amount)||0,p.currency||'EUR',p.ref||'',p.provider||'manual']);return {ok:true};}

// ===== Templates PDF fournis =====
`,
    'bail_modele.html': `<!doctype html><html><head><meta charset="utf-8"><style>body{font-family:Arial;margin:24px}h1{font-size:20px}table{width:100%;border-collapse:collapse;margin-top:12px}td{padding:6px;border:1px solid #ddd}</style></head><body><h1>Bail de logement</h1><p>Nom: <?= nom ?><br>Adresse: <?= adresse ?><br>Période: <?= date_debut ?> → <?= date_fin ?></p><table><tr><td>Loyer</td><td><?= loyer ?> €</td></tr><tr><td>Caution</td><td><?= caution ?> €</td></tr></table><p style="margin-top:40px">Signature: _____________________</p></body></html>`,
    'recu_fiscal.html': `<!doctype html><html><head><meta charset="utf-8"><style>body{font-family:Arial;margin:24px}h1{font-size:20px}</style></head><body><h1>Reçu fiscal</h1><p>Bénéficiaire: <?= nom ?><br>Montant: <?= montant ?> €<br>Date: <?= date ?></p><p>Association: Union Compagnonnique</p><p>Signature: _____________________</p></body></html>`,
    'README.md': `# {{APP_NAME}} — Backend\nModules: {{MODULES}}\nData: {{DATA_SOURCE}}\nACL: Users_Roles (email,nom,role[user|editor|admin])\nPDF: bail_modele.html, recu_fiscal.html\nPaiements: logPayment(provider: 'sumup'|'stripe'|'manual')\n`
  },
  front:{
    'index.html': `<!doctype html><html lang='fr'><head><meta charset='utf-8'><meta name='viewport' content='width=device-width, initial-scale=1'><title>{{APP_NAME}}</title><link rel='manifest' href='manifest.json'><meta name='theme-color' content='{{PRIMARY_COLOR}}'><link rel='stylesheet' href='styles.css'></head><body><header><button id='menuBtn' aria-label='Menu'>&#9776;</button><h1>{{APP_NAME}}</h1><div class='badge'>{{APP_SLUG}}</div><select id='role' title='Rôle'><option>user</option><option>editor</option><option>admin</option></select></header><nav id='sideMenu' class='closed'><a href='#/dashboard'>Dashboard</a>{{NAV_LINKS}}<a href='#/admin'>Admin</a></nav><main id='app'></main><footer><small>© {{APP_NAME}}</small></footer><script src='config.js'></script><script src='app.js'></script><script>if('serviceWorker'in navigator){addEventListener('load',()=>navigator.serviceWorker.register('service-worker.js'))}</script></body></html>`,
    'styles.css': `:root{--primary:{{PRIMARY_COLOR}};--accent:{{ACCENT_COLOR}};--bg:#FFF8E7;--text:#1d1d1f;--card:#fff;--muted:#666}*{box-sizing:border-box}body{margin:0;font-family:system-ui,Segoe UI,Roboto,Arial;background:var(--bg);color:var(--text)}header{display:flex;align-items:center;gap:12px;padding:10px 16px;background:var(--primary);color:#fff;position:sticky;top:0;z-index:10}header h1{font-size:18px;margin:0}.badge{margin-left:auto;background:var(--accent);color:#000;padding:4px 8px;border-radius:8px;font-weight:600}#menuBtn{background:transparent;border:none;color:#fff;font-size:22px;cursor:pointer}nav{position:fixed;top:52px;left:0;width:240px;height:calc(100% - 52px);background:#2b1a1a;color:#fff;transform:translateX(-100%);transition:.2s;display:flex;flex-direction:column;padding:12px;gap:6px}nav.open{transform:translateX(0)}nav a{color:#fff;text-decoration:none;padding:10px;border-radius:8px}nav a:hover{background:rgba(255,255,255,.08)}main{padding:16px;max-width:1000px;margin:0 auto}.card{background:var(--card);border-radius:14px;box-shadow:0 2px 10px rgba(0,0,0,.05);padding:14px;margin:12px 0}.row{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px}.metric{padding:18px;border-left:5px solid var(--accent);background:var(--card);border-radius:10px}.btn{background:var(--primary);color:#fff;border:none;padding:10px 14px;border-radius:10px;cursor:pointer}.btn.secondary{background:var(--accent);color:#000}table{width:100%;border-collapse:collapse}th,td{padding:8px;border-bottom:1px solid #eee}th{text-align:left;color:#666;font-weight:600}.notice{font-size:12px;color:#666}`,
    'service-worker.js': `const CACHE='{{APP_SLUG}}-v1';const ASSETS=['/','/index.html','/styles.css','/app.js','/config.js','/manifest.json'];self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS))));self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(ASSETS.includes(u.pathname))e.respondWith(caches.match(e.request));else e.respondWith(fetch(e.request).catch(()=>caches.match('/index.html')))});`,
    'manifest.json': `{"name":"{{APP_NAME}}","short_name":"{{APP_SLUG}}","start_url":"/","display":"standalone","background_color":"#FFF8E7","theme_color":"{{PRIMARY_COLOR}}","icons":[]}`,
    'config.js': `// Multi-env; la Forge écrira dans env.json à la génération
const CONFIG={ WEB_APP_URL:'https://script.google.com/macros/s/TON_ID/exec', API_KEY:'', EMAIL:'' };`,
    'app.js': `const $=s=>document.querySelector(s);const app=$('#app');const side=$('#sideMenu');$('#menuBtn').addEventListener('click',()=>side.classList.toggle('open'));addEventListener('hashchange',render);addEventListener('DOMContentLoaded',render);
async function api(a,p){const u=new URL(CONFIG.WEB_APP_URL);u.searchParams.set('action',a);if(CONFIG.API_KEY)u.searchParams.set('key',CONFIG.API_KEY);if(CONFIG.EMAIL)u.searchParams.set('email',CONFIG.EMAIL);if(p)u.searchParams.set('payload',JSON.stringify(p));const r=await fetch(u);if(!r.ok)throw new Error('API '+r.status);return r.json();}
function metric(t,v){return \`<div class='metric'><div style='font-size:12px;color:#666'>\${t}</div><div style='font-size:26px;font-weight:700'>\${v}</div></div>\`;}

async function viewDashboard(){try{const d=await api('dashboard');return \`<div class='row'>\${metric('Valeur stock',((d.stock_value||0).toFixed?d.stock_value.toFixed(2):d.stock_value||'-')+' €')}\${metric('Mois',d.mois||'')}</div>\`;}catch(e){return '<div class="card">Dashboard KO: '+e.message+'</div>';}};

// Views injected by modules
{{FRONT_VIEWS}}

async function render(){
  const r=location.hash||'#/dashboard'; side.classList.remove('open');
  const roleSel=document.getElementById('role'); const role=roleSel?roleSel.value:'user';
  if(r.startsWith('#/dashboard')) app.innerHTML=await viewDashboard();
  {{FRONT_ROUTES}}
  else app.innerHTML='<div class="card">Route inconnue</div>';
  if(role==='user'){document.querySelectorAll("a[href='#/paiements'],a[href='#/admin']").forEach(a=>a.style.display='none');}
}`
  },
  csv:{
    'Produits.csv':"produit,unite,prix,famille,seuil_min,dlc,ean\n",
    'Stock_Courant.csv':"produit,unite,quantite,prix,zone,famille\n",
    'Mouvements.csv':"timestamp,user,type,code,produit,qte,unite,motif,zone,prix\n",
    'Zones.csv':"zone\nGénéral\n",
    'Users_Roles.csv':"email,nom,role\nchef@joy.fr,Chef,admin\nuser@joy.fr,Utilisateur,user\n"
  },
  modules:{
    backend:{
      stocks:{routes:"",dash:"",code:""},
      inventaires:{routes:"",dash:"",code:""},
      recettes:{routes:"",dash:"",code:""},
      reservations:{routes:"",dash:"",code:""},
      paiements:{routes:"",dash:"",code:""},
      multilang:{routes:"",dash:"",code:""},
      roles:{routes:"",dash:"",code:""},
      reports:{routes:"",dash:"",code:""},
      scanner:{routes:"",dash:"",code:""}
    },
    front:{
      stocks:{nav:"<a href='#/saisies'>Saisies</a>",route:"else if(r.startsWith('#/saisies')){ app.innerHTML=viewSaisies(); wireSaisies&&wireSaisies(); }",view:"function viewSaisies(){return `<div class='card'><h3>Saisir une perte</h3><div class='row'><div><label>Produit</label><input id='p_produit'></div><div><label>Qté</label><input id='p_qte' type='number' step='0.01' value='1'></div><div><label>Unité</label><input id='p_unite'></div><div><label>Prix</label><input id='p_prix' type='number' step='0.01' value='0'></div><div><label>Zone</label><input id='p_zone'></div><div><label>Motif</label><input id='p_motif'></div></div><p><button class='btn' id='btnLoss'>Enregistrer</button></p><div id='msg'></div></div>`;}\nfunction wireSaisies(){const g=id=>document.getElementById(id).value;document.getElementById('btnLoss').addEventListener('click',async()=>{document.getElementById('msg').textContent='Envoi...';try{const payload={date:new Date().toISOString().slice(0,10),user:'Utilisateur',produit:g('p_produit'),qte:parseFloat(g('p_qte')||'0')||0,unite:g('p_unite'),motif:g('p_motif'),zone:g('p_zone'),prix:parseFloat(g('p_prix')||'0')||0};const r=await api('recordLoss',payload);document.getElementById('msg').textContent=r.ok?'OK':'Erreur';}catch(e){document.getElementById('msg').textContent=e.message;}});}\n"},
      inventaires:{nav:"<a href='#/inventaires'>Inventaires</a>",route:"else if(r.startsWith('#/inventaires')){ app.innerHTML=viewInventaires(); wireInv&&wireInv(); }",view:"function viewInventaires(){const ym=new Date().toISOString().slice(0,7);return `<div class='card'><h3>Inventaires</h3><p><button class='btn secondary' id='btnEnsure'>Créer feuilles (${ym})</button> <button class='btn secondary' id='btnPDF'>Exporter PDF (${ym})</button></p><div id='i_msg' class='notice'></div></div>`;}\nfunction wireInv(){document.getElementById('btnEnsure').addEventListener('click',async()=>{i_msg.textContent='Création...';try{const r=await api('ensureMonthly');i_msg.textContent=r.ok?'OK':'Erreur';}catch(e){i_msg.textContent=e.message;}});document.getElementById('btnPDF').addEventListener('click',async()=>{i_msg.textContent='PDF...';try{const ym=new Date().toISOString().slice(0,7);const r=await api('genInvPDF',{month:ym});i_msg.textContent=r.ok?('PDF: '+r.name):'Erreur';}catch(e){i_msg.textContent=e.message;}});}\n"},
      reservations:{nav:"<a href='#/reservations'>Réservations</a>",route:"else if(r.startsWith('#/reservations')){ app.innerHTML=viewReservations(); wireReservations&&wireReservations(); }",view:"function viewReservations(){return `<div class='card'><h3>Réservations</h3><div class='row'><div><label>Nom</label><input id='rv_nom'></div><div><label>Email</label><input id='rv_mail'></div><div><label>Type</label><input id='rv_type' placeholder='banquet'></div><div><label>Nb</label><input id='rv_nb' type='number' value='10'></div></div><p><button class='btn' id='btnRes'>Enregistrer</button></p><div id='rv_msg' class='notice'></div></div>`;}\nfunction wireReservations(){document.getElementById('btnRes').addEventListener('click',async()=>{rv_msg.textContent='...';try{const payload={nom:rv_nom.value,email:rv_mail.value,type:rv_type.value,nb:parseInt(rv_nb.value||'0')||0};const r=await api('recordReservation',payload);rv_msg.textContent=r.ok?'OK':'Erreur';}catch(e){rv_msg.textContent=e.message;}});}\n"},
      paiements:{nav:"<a href='#/paiements'>Paiements</a>",route:"else if(r.startsWith('#/paiements')){ app.innerHTML=viewPay(); wirePay&&wirePay(); }",view:"function viewPay(){return `<div class='card'><h3>Paiements</h3><div class='row'><div><label>Opération</label><input id='op'></div><div><label>Montant</label><input id='amt' type='number' step='0.01' value='0'></div><div><label>Ref</label><input id='ref'></div><div><label>Provider</label><select id='prov'><option value='manual'>manuel</option><option value='sumup'>sumup</option><option value='stripe'>stripe</option></select></div></div><p><button class='btn' id='btnLog'>Log</button></p><div id='p_msg' class='notice'></div></div>`;}\nfunction wirePay(){document.getElementById('btnLog').addEventListener('click',async()=>{p_msg.textContent='...';try{const r=await api('logPayment',{operation:op.value,amount:parseFloat(amt.value||'0')||0,ref:ref.value,currency:'EUR',provider:prov.value});p_msg.textContent=r.ok?'OK':'Erreur';}catch(e){p_msg.textContent=e.message;}});}\n"},
      scanner:{nav:"<a href='#/scanner'>Scanner</a>",route:"else if(r.startsWith('#/scanner')){ app.innerHTML=viewScan(); wireScan&&wireScan(); }",view:"function viewScan(){return `<div class='card'><h3>Scanner</h3><video id='vid' playsinline style='width:100%;max-height:280px;border-radius:10px'></video><p><button class='btn' id='btnScan'>Démarrer</button></p><div id='scanMsg' class='notice'></div></div>`;}\nfunction wireScan(){document.getElementById('btnScan').addEventListener('click',async()=>{scanMsg.textContent='...';try{await startScanner(document.getElementById('vid'), code=>{scanMsg.textContent='Code: '+code;});}catch(e){scanMsg.textContent=e.message;}});}"
    }
  }
};
