
window.PLUGIN_STORE=[
  {id:'hotel-basic', name:'Module Hôtel (basic)', modules:['reservations','paiements','reports'], blueprint:{pages:[{type:'form',title:'Check-in',target:'Checkins',fields:['date','client','chambre','nuit']},{type:'table',title:'Planning',target:'Reservations'}],tables:{Checkins:{fields:['date','client','chambre','nuit']}}}},
  {id:'crm', name:'Module CRM', modules:[], blueprint:{pages:[{type:'form',title:'Nouveau client',target:'Clients',fields:['nom','email','tel']},{type:'table',title:'Clients',target:'Clients'}],tables:{Clients:{fields:['nom','email','tel']}}}}
];
