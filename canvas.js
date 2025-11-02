
const canvasEl=document.getElementById('canvas');
function renderCanvas(){ const bp=window.state.blueprint; canvasEl.innerHTML=''; (bp.pages||[]).forEach((pg,idx)=>{const card=document.createElement('div');card.className='card';card.innerHTML=`<h3>${pg.title||('Page '+(idx+1))}</h3><div class="muted">${pg.type||'page'}</div><hr><pre class="code">${JSON.stringify(pg,null,2)}</pre>`;canvasEl.appendChild(card);});}
function pushPage(type){const pg={type,title:type==='dashboard'?'Dashboard':'Nouvelle page',blocks:[]}; window.state.blueprint.pages=(window.state.blueprint.pages||[]); window.state.blueprint.pages.push(pg); blueprint.value=JSON.stringify(window.state.blueprint,null,2); renderCanvas();}
document.getElementById('addForm').addEventListener('click',()=>pushPage('form'));
document.getElementById('addTable').addEventListener('click',()=>pushPage('table'));
document.getElementById('addDash').addEventListener('click',()=>pushPage('dashboard'));
document.getElementById('clearCanvas').addEventListener('click',()=>{window.state.blueprint.pages=[]; blueprint.value=JSON.stringify(window.state.blueprint,null,2); renderCanvas();});
window.renderCanvas=renderCanvas;
