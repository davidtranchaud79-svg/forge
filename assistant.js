
const aiLog=document.getElementById('aiLog');
function logAI(m){aiLog.textContent+=(m+'\n'); aiLog.scrollTop=aiLog.scrollHeight;}
function parseBrief(t){ t=(t||'').toLowerCase(); const mods=new Set(['roles','reports']); const add=m=>mods.add(m);
if(/stock|perte|inventaire|denrées|matières/.test(t)){add('stocks');add('inventaires');}
if(/inventaire|zone|valorisation|rotation/.test(t)) add('inventaires');
if(/recette|menu|fiche technique|co[uû]t/.test(t)) add('recettes');
if(/réservation|banquet|chambre|booking|planning/.test(t)) add('reservations');
if(/paiement|sumup|stripe|encaissement|caisse/.test(t)) add('paiements');
if(/scanner|ean|qr|code/.test(t)) add('scanner');
const nameMatch=t.match(/app[:\s]+([\w\s'’-]{4,})/i); const name=nameMatch?nameMatch[1].trim():'Nouvelle App';
const slug=name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'');
const pages=[]; if(mods.has('reservations')) pages.push({type:'form',title:'Réservations',target:'Reservations',fields:['date','nom','email','type','nb','commentaire']});
if(mods.has('stocks')) pages.push({type:'form',title:'Pertes',target:'Pertes',fields:['date','produit','qte','unite','motif','zone','prix']});
if(mods.has('inventaires')) pages.push({type:'dashboard',title:'Inventaires',kpis:['valeur_stock','nb_zones']});
if(mods.has('paiements')) pages.push({type:'form',title:'Paiements',target:'Payments',fields:['operation','amount','currency','ref']});
if(mods.has('scanner')) pages.push({type:'page',title:'Scanner',widget:'barcode'});
pages.push({type:'table',title:'Mouvements',target:'Mouvements'});
const access={ pages:{ 'Réservations':{read:'user',write:'user'}, 'Pertes':{read:'editor',write:'editor'}, 'Paiements':{read:'editor',write:'editor'} } };
return {config:{name: name, slug, primary:'#5A0D0D',accent:'#C9A227',dataSource:'sheets',platform:'pwa',modules:Array.from(mods)}, blueprint:{pages,tables:{},actions:[],access} };
}
document.getElementById('analyze').addEventListener('click',()=>{
  aiLog.textContent=''; const brief=document.getElementById('brief').value;
  if(!brief.trim()){ logAI('Écris un brief 😉'); return; }
  const out=parseBrief(brief); window.state.config=Object.assign(window.state.config,out.config); window.state.blueprint=out.blueprint;
  logAI('• Nom: '+out.config.name); logAI('• Modules: '+out.config.modules.join(', ')); logAI('• Pages: '+out.blueprint.pages.map(p=>p.title).join(' / '));
  blueprint.value=JSON.stringify(window.state.blueprint,null,2); renderCanvas();
});
document.getElementById('apply').addEventListener('click',()=>{
  appName.value=window.state.config.name; appSlug.value=window.state.config.slug; appColor.value=window.state.config.primary; appAccent.value=window.state.config.accent;
  logAI('✅ Appliqué. Génère tes ZIP !');
});
