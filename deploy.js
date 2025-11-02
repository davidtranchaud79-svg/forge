
const dlog = (m)=>{ const el=document.getElementById('deployLog'); el.textContent += (m+'\n'); el.scrollTop=el.scrollHeight; };

async function deployFrontToGitHub(){
  dlog('Déploiement front → GitHub Pages...');
  const token=document.getElementById('ghToken').value.trim();
  const repo=document.getElementById('ghRepo').value.trim();
  if(!token||!repo){dlog('Token ou repo manquant.'); return;}
  try{
    const files=['index.html','styles.css','engine.js','canvas.js','assistant.js','deploy.js','templates.js','themes/themes.js','store/store.js','assets/js/scanner.js','manifest.json','service-worker.js'];
    const [owner,name]=repo.split('/'); const branch='gh-pages';
    async function putFile(path, content){
      const url=`https://api.github.com/repos/${owner}/${name}/contents/${path}`;
      const b64=btoa(unescape(encodeURIComponent(content)));
      const res = await fetch(url, { method:'PUT', headers:{'Authorization':'Bearer '+token,'Content-Type':'application/json'}, body: JSON.stringify({message:'deploy '+path, content:b64, branch}) });
      if(!res.ok) throw new Error('GitHub: '+res.status+' '+(await res.text()));
    }
    for(const f of files){ const r=await fetch(f); const txt=await r.text(); await putFile(f, txt); }
    await fetch(`https://api.github.com/repos/${owner}/${name}/pages`,{method:'POST',headers:{'Authorization':'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({source:{branch:'gh-pages',path:'/'}})});
    dlog('✅ Front poussé sur gh-pages.');
  }catch(e){ dlog('Erreur: '+e.message); }
}

async function deployBackendToAppsScript(){
  dlog('Déploiement backend → Apps Script...');
  const token=document.getElementById('gsToken').value.trim();
  let scriptId=document.getElementById('gsScriptId').value.trim();
  if(!token){dlog('Token Apps Script manquant.'); return;}
  async function api(url, method='GET', body=null){
    const r=await fetch(url,{method,headers:{'Authorization':'Bearer '+token,'Content-Type':'application/json'},body:body?JSON.stringify(body):null});
    const j=await r.json(); if(!r.ok){throw new Error(j.error&&j.error.message||('HTTP '+r.status));} return j;
  }
  try{
    if(!scriptId){ const proj=await api('https://script.googleapis.com/v1/projects','POST',{title:'ForgeBackend'}); scriptId=proj.scriptId; document.getElementById('gsScriptId').value=scriptId; dlog('Projet créé: '+scriptId); }
    const backend = window.TEMPLATES.backend;
    const files = [
      {name:'Code.gs', type:'SERVER_JS', source: backend['Code.gs'].replace('{{APP_NAME}}', (document.getElementById('appName').value||'Nouvelle App')) },
      {name:'bail_modele', type:'HTML', source: backend['bail_modele.html']},
      {name:'recu_fiscal', type:'HTML', source: backend['recu_fiscal.html']}
    ];
    await api(`https://script.googleapis.com/v1/projects/${scriptId}/content`,'PUT',{files});
    dlog('Code poussé.');
    const ver=await api(`https://script.googleapis.com/v1/projects/${scriptId}/versions`,'POST',{description:'deploy'});
    await api(`https://script.googleapis.com/v1/projects/${scriptId}/deployments`,'POST',{versionNumber:ver.versionNumber,manifestFileName:'appsscript',description:'web'});
    dlog('✅ Déploiement créé.');
  }catch(e){ dlog('Erreur: '+e.message); }
}

async function deployToNetlify(){
  dlog('Déploiement front → Netlify...');
  const token=document.getElementById('netlifyToken').value.trim();
  const site=document.getElementById('netlifySiteId').value.trim();
  if(!token||!site){ dlog('Token ou Site ID manquant.'); return; }
  try{
    const files=['index.html','styles.css','engine.js','canvas.js','assistant.js','deploy.js','templates.js','themes/themes.js','store/store.js','assets/js/scanner.js','manifest.json','service-worker.js'];
    const form = new FormData();
    files.forEach(async (f)=>{
      const res = await fetch(f); const blob = await res.blob(); form.append('files', blob, f);
    });
    await fetch(`https://api.netlify.com/api/v1/sites/${site}/deploys`,{method:'POST',headers:{'Authorization':'Bearer '+token},body:form});
    dlog('✅ Front envoyé à Netlify.');
  }catch(e){ dlog('Erreur: '+e.message); }
}

document.getElementById('deployFront').addEventListener('click', deployFrontToGitHub);
document.getElementById('deployBackend').addEventListener('click', deployBackendToAppsScript);
document.getElementById('deployNetlify').addEventListener('click', deployToNetlify);
