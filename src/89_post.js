/* ===================== POSTCARDS: how the far corners of the map find you ===================== */
const CARDS=[
 {k:'meridian',w:'Odette Quill',r:'the Meridian Times, Port Meridian',t:'I have a newspaper, a city, and a photographer who’s afraid of heights. Come and see me. Bring a camera and no thumbs.'},
 {k:'zero',w:'Dr Runa Lind',r:'Station Zero, the Ice Coast',t:'Staff: four. Penguins: many. Dry socks: none. Please advise.'},
 {k:'tamarua',w:'Teo, ten',r:'Tamarua, the Deep Green',t:'We had a kite race and something happened to the kites. All of them. Come and look up.'},
 {k:'kesh',w:'Professor Amina Sadiq',r:'Kesh Landing, the Red Country',t:'Nineteen years in this desert, and I’ve found three things I can’t reach. You have wings. I have biscuits.'},
 {k:'harrow',w:'Tilly Halloran, nine',r:'Harrow Sands Fire Brigade',t:'We have cows and we have fires. Mostly cows. Please come quick, but not because of the cows.'},
 {k:'moon',w:'Isla Quick',r:'Moon Bay, the Shallows',t:'My great-great-grandfather hid something and left three riddles. I’m good at riddles. I’m bad at boats.'},
 {k:'cinder',w:'Pell',r:'Cinder Cay, the Burning Isles',t:'Is your aeroplane fireproof? I’m asking for a volcano.'},
 {k:'hollow',w:'Silas Crow',r:'Hollow Reef, the Graveyard',t:'Come in daylight. Mind the ships. They aren’t where the chart says.'},
 {k:'halley',w:'Ottoline Frost',r:'Cape Halley',t:'Lost: four pieces of rocket. Found: one kettle. Reward.'},
 {k:'listen',w:'Bram',r:'the Listening Sea',t:'One of my dishes has started humming. I think something is humming back.'}];
const cardsOpen=()=>(SAVE?.card||[]).filter(k=>!SAVE.vis[k]);
/* one arrives now and then when you tie up, never more than three waiting */
function postcard(){if(!SAVE||MS||busy||RACE||mode!='fly'||!F.moored||(SAVE.step<2&&!SAVE.done)||cardsOpen().length>2||SAVE.t-SAVE.cardT<170)return;const c=CARDS.find(c=>!SAVE.card.includes(c.k)&&!SAVE.vis[c.k]);if(!c)return;SAVE.card.push(c.k);SAVE.cardT=SAVE.t;SFX.paper();toast(`A postcard from ${HARB[c.k].n}`,'Press E to read it. It comes with a free ride',6.5);once('card',()=>say('pim','Postcard for you, from somewhere past the edge of my map. The airship people say the stamp on it covers your first ride there.'));store()}
const cardHTML=k=>cardsOpen().filter(q=>q!=k).map(q=>{const c=CARDS.find(c=>c.k==q),a=HARB[k].moor,m=HARB[q].moor;return`<div class="item who"><h3>${esc(c.w)}<small>Postcard from ${esc(c.r)}</small></h3><p>“${esc(c.t)}”</p><div class="two"><button class="btn" data-x="trip" data-i="${q}">Take the airship, free</button><button class="btn ghost" data-x="way" data-i="${q}">Fly there, ${(Math.hypot(a.x-m.x,a.z-m.z)/1000).toFixed(0)} km</button></div></div>`}).join('');
