// Forge Ultra v2.4 — Backend Apps Script (CORS + OPTIONS)
var ALLOWED_ORIGIN = "https://davidtranchaud79-svg.github.io";
var TZ = 'Europe/Brussels';

function _json(o){ return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function cors(resp){ return resp.setHeader('Access-Control-Allow-Origin', ALLOWED_ORIGIN).setHeader('Access-Control-Allow-Methods','GET, POST, OPTIONS').setHeader('Access-Control-Allow-Headers','Content-Type'); }
function doOptions(e){ return cors(ContentService.createTextOutput('')); }
function doPost(e){ return doGet(e); }

function doGet(e){
  var a = (e.parameter && e.parameter.action) || 'ping';
  try {
    if (a==='ping') return cors(_json({ok:true,app:'Forge Ultra v2.4'}));
    if (a==='dashboard') return cors(_json(getDashboardData_()));
    if (a==='recordLoss') return cors(_json(recordLoss_(JSON.parse(e.parameter.payload||'{}'))));
    if (a==='ensureMonthly') { ensureMonthlySheets_(); return cors(_json({ok:true})); }
    if (a==='recordReservation') return cors(_json(recordReservation_(JSON.parse(e.parameter.payload||'{}'))));
    if (a==='logPayment') return cors(_json(logPayment_(JSON.parse(e.parameter.payload||'{}'))));
    return cors(_json({ok:false,error:'unknown action'}));
  } catch(err) {
    return cors(_json({ok:false,error:String(err)}));
  }
}

function getDashboardData_(){
  return { ok:true, ts:(new Date()).toISOString(), mois: Utilities.formatDate(new Date(), TZ, 'yyyy-MM'), stock_value: 0.00 };
}
function recordLoss_(p){ return { ok:true, payload:p }; }
function recordReservation_(p){ return { ok:true, payload:p }; }
function logPayment_(p){ return { ok:true, payload:p }; }
function ensureMonthlySheets_(){ return true; }
