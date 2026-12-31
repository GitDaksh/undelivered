/* ===================== THE STORY ===================== */
let SAVE=null;const NAME=()=>SAVE?.name||'Wren';
/* skies for each part of the journey, from departure to arrival */
const SKY={
 title:{el:5.5,az:100,cov:.40,haze:3.4e-5,hh:380,sea:[.42,.7,.9],hz:1.25,wind:6},
 l1a:{el:5,az:99,cov:.36,haze:3.6e-5,hh:360,sea:[.40,.65,.9],hz:1.2,wind:6},l1b:{el:15,az:109,cov:.38,haze:2.8e-5,hh:460,sea:[.50,.75,1]},
 l2a:{el:18,az:113,cov:.42},l2b:{el:31,az:132,cov:.46,sea:[.75,.9,1]},
 l3a:{el:35,az:142,cov:.42,haze:2e-5},l3b:{el:47,az:176,cov:.40,haze:1.9e-5,sea:[.8,.9,1]},
 l4a:{el:40,az:214,cov:.44,haze:2.6e-5,sea:[1,1,1]},l4b:{el:15,az:251,cov:.42,haze:3.4e-5,hz:1.2,sea:[.9,.95,1]},
 h1a:{el:11,az:255,cov:.46,haze:3.4e-5,hz:1.25},h1b:{el:1.6,az:266,cov:.48,haze:3.8e-5,hz:1.35,sea:[.5,.7,.9]},
 l5a:{el:9,az:101,cov:.30,haze:1.7e-3,hh:120,hz:.55,sea:[.28,.5,.75],wind:2,foam:.95,base:1500,top:2100},l5b:{el:13,az:106,cov:.30,haze:1.25e-3,hh:120,hz:.6,sea:[.28,.5,.75],wind:2,foam:.95,base:1500,top:2100},
 l6a:{el:17,az:112,cov:.34,haze:3.4e-4,hh:150,hz:.8,sea:[.4,.65,.9],wind:4},l6b:{el:33,az:136,cov:.40,haze:3e-5,hh:420},
 l7a:{el:38,az:146,cov:.46},l7b:{el:50,az:182,cov:.52,base:980,top:1900,sea:[.9,1,1]},
 l8a:{el:44,az:210,cov:.54,sea:[1.4,1.1,1.1],wind:15,foam:.66},l8b:{el:27,az:240,cov:.56,sea:[1.6,1.15,1.1],wind:16,foam:.62,haze:3e-5},
 l9a:{el:17,az:250,cov:.62,base:640,top:1120,type:.35,sea:[1.2,1,1],haze:3e-5,hz:1.2,wind:10},l9b:{el:3.4,az:265,cov:.74,base:640,top:1040,type:.12,den:.040,haze:3.4e-5,hz:1.3,sea:[1,1,1],wind:9},
 g2a:{el:2.4,az:267,cov:.66,base:700,top:1150,type:.2,hz:1.3,haze:3.4e-5,wind:8},g2b:{el:-2.6,az:272,cov:.46,base:900,top:1400,type:.4,night:.6,star:.5,exp:1.75,ad:.80,sea:[.6,.8,.9],haze:3e-5,moon:[22,118]},
 l10a:{el:24,az:228,cov:.90,base:760,top:2000,type:.45,den:.05,haze:6e-5,hz:.7,sea:[2.0,1.25,1.15],foam:.50,wind:19,sat:.86,exp:1.15},l10b:{el:15,az:244,cov:.96,base:680,top:2100,type:.35,den:.055,haze:9e-5,hz:.6,sea:[2.5,1.3,1.2],foam:.44,wind:22,sat:.80,exp:1.1},
 l11a:{el:5,az:256,cov:1,base:560,top:2200,type:.3,den:.06,haze:1.2e-4,hz:.5,hh:900,sea:[3.2,1.4,1.2],foam:.36,wind:28,rain:.75,sat:.80,exp:1.15,night:1.1},l11b:{el:-3.5,az:266,cov:1,base:520,top:2200,type:.3,den:.06,haze:1.3e-4,hh:900,hz:.5,sea:[3.8,1.45,1.25],foam:.32,wind:32,rain:1,sat:.86,exp:1.7,night:3.4,moon:[38,150]},
 l12a:{el:-6,az:270,cov:1,base:520,top:2200,type:.3,den:.06,haze:1.25e-4,hh:900,sea:[3.8,1.45,1.25],foam:.32,wind:32,rain:1,sat:.84,exp:1.3,night:3.0,moon:[38,150]},l12b:{el:-9,az:274,cov:.92,base:560,top:2100,type:.35,den:.055,haze:9e-5,hh:900,sea:[2.8,1.3,1.2],foam:.42,wind:24,rain:.6,sat:.86,exp:1.25,night:2.2,moon:[38,150]},
 l13a:{el:-24,az:320,cov:.36,base:1300,top:2000,haze:1.8e-5,sea:[.7,.8,.9],night:1,star:1,moon:[34,206],exp:1.25,sat:1.05,glow:.6,wind:5,foam:.9},l13b:{el:-26,az:340,cov:.28,base:1400,top:2000,haze:1.8e-5,sea:[.22,.45,.7],night:1,star:1,moon:[30,214],exp:1.28,sat:1.05,glow:1,wind:3,foam:.95},
 enda:{el:-4.5,az:80,cov:.34,haze:3e-5,hh:260,sea:[.26,.5,.75],night:.5,star:.35,moon:[16,250],exp:1.22,wind:3,foam:.95,hz:1.2},endb:{el:3.4,az:90,cov:.38,haze:4e-5,hh:220,sea:[.22,.5,.75],exp:1.25,wind:3,foam:.95,hz:1.45},
 day:{el:30,az:140,cov:.44},noon:{el:52,az:180,cov:.42},gold:{el:9,az:256,cov:.46,haze:3.4e-5,hz:1.3},night:{el:-22,az:320,cov:.30,night:1,star:1,moon:[36,200],exp:1.02,ad:.60,glow:.6,sea:[.5,.7,.9]},storm:{el:12,az:240,cov:1,base:560,top:2200,type:.3,den:.06,haze:1.1e-4,hz:.5,sea:[3.2,1.4,1.2],foam:.36,wind:28,rain:.9,sat:.80,exp:1.15,night:.9}};
/* handwriting per sender */
const HAND={carlo:"'Homemade Apple',cursive",anton:"'La Belle Aurore',cursive",type:"'Special Elite',monospace",mother:"'Nothing You Could Do',cursive",edvard:"'Reenie Beanie',cursive",pim:"'Gochi Hand',cursive",elin:"'Caveat',cursive",mara:"'Homemade Apple',cursive"};
const SAND=[1750,-4125],BLUE=MILLS[2],SOSP=[-150,-6350];
const STORY=[
{id:'benedetta',day:1,kind:'moor',at:'orso',look:['l1a','l1b'],mood:'fly',to:['Benedetta Rossi','The yellow house at the end of the pier','Saint Orso'],clue:'Saint Orso is the crescent-shaped island to the east. Look for the church tower and tie up at the long stone pier.',
 hand:'carlo',letter:`Benny,

You were right about the boat, and I was right about everything else.

I've taken a room in Graywater, over the rope shop. It smells of tar. You'll say that's an improvement.

I'm sorry for what I said at the funeral. I was sad and you were nearest.

Write back and call me something terrible, so I'll know we're all right.

Carlo`,
 after:[`She reads it standing up. Then she sits down on a lobster pot and reads it again.`,`“Twenty-two years,” she says. “I thought he was too proud to write. He thought I was too proud to answer.”`,`She wipes her eyes with the back of her wrist. “Graywater. That's an hour by boat.”`,`She goes in to look for a pen.`],
 radio:[[4,'pim','Hello? Somebody\'s on Mara\'s frequency. Who is that?'],[11,'pim','…Right. Well. Nobody\'s used this channel since I was seven. I\'m Pim. Graywater harbour radio. I do the weather, the tides and the lost dogs.'],[23,'pim','If you\'re headed for Saint Orso, keep the sun ahead of you and a little to the left. You can\'t miss the church.'],[44,'pim','When you land, cut the engine, hold her nose just above level and let her sink. The water does the rest.']]},
{id:'ilse',day:1,kind:'drop',at:[BLUE.x,BLUE.z,BLUE.y],R:62,look:['l2a','l2b'],mood:'fly',to:['Miss Ilse Brandt','The mill with the blue sails','The Mills'],clue:'The Mills is the low golden island to the west, with balloons over it. There are five windmills. Only one has blue sails. Fly low past it and press E to drop the letter in the yard.',
 hand:'anton',letter:`Dear Miss Brandt,

I have now surveyed your lower field four times. There is nothing the matter with your lower field.

I am told a man should say a thing plainly. I would like to marry you.

If this is agreeable, hang something red from the top sail, and I will see it from the ridge on Sunday. If it is not, please ignore this letter and I will think of something else to measure.

Respectfully,
Anton Weil, County Surveyor`,
 after:[`I circle back. She is standing in the yard with the letter in both hands.`,`Then she goes inside, and comes out with a red tablecloth. It takes her some time to climb.`,`“He still walks that ridge on Sundays,” says Pim, on the radio. “Every Sunday. We've always wondered why.”`],
 radio:[[5,'pim','You actually delivered one? An actual letter?'],[13,'pim','Everyone here knows about Mara Vey. Best pilot in the islands. Then one October she just stopped. Locked the door. Nobody ever found out why.'],[30,'pim','Mind the balloons over the Mills. They have right of way, mostly because they can\'t steer.']]},
{id:'odile',day:1,kind:'moor',at:'candles',look:['l3a','l3b'],mood:'fly',to:['Odile Marchetti','The stilt house, Lantern Lagoon','Go in through the rock, not over it'],clue:'The Candles are the white cliffs in the south-east. A sea canyon opens on their north-west side, under a stone arch. Follow the water between the walls to the lagoon.',
 hand:'type',letter:`THE NATIONAL GALLERY

Dear Madame Marchetti,

The committee has met, and argued, and in the end agreed. We would like to hang all eleven of your harbour paintings in the spring exhibition. You would be the youngest painter we have ever shown.

We need only your answer, by the end of the month.

Yours in admiration,
P. Laurent, Curator`,
 after:[`She laughs so hard she has to hold on to the railing. “If this had come I'd have gone to the city, and got famous, and been miserable.”`,`There are paintings everywhere, stacked like firewood. All of them are the same cliff. Except one.`,`It is night. Black water, waves like rooftops. In the middle of it, a small red seaplane, coming down.`,`“That's her,” says Odile. “The night it stopped. I was up on the cliff and I thought, nobody lands in that. But there was a red light on the water, out by the sandbar, and she went straight for it.”`,`She lets me look for as long as I want.`],
 radio:[[6,'pim','The lagoon at the Candles? There\'s only one way in by water. My advice is don\'t sneeze.'],[60,'pim','If you\'d rather go over the top, nobody would blame you. It\'s a steep drop to the water, though.']]},
{id:'reyes',day:1,kind:'ship',look:['l4a','l4b'],mood:'calm',to:['Captain A. Reyes','S.S. Anselma','Wherever she is'],clue:'The Anselma steams in circles somewhere between the two big mountains. Look for her smoke on the horizon. Land on open water beside her and she will slow down for you.',
 hand:'type',letter:`THE VESPER LINE
Office of the Directors

Sir,

The company regrets to inform you that the Anselma is to be sold for scrap. You are to bring her in to Graywater at once and hand over the keys.

Your pension will begin on the first of the month.`,
 after:[`The captain reads it on the ladder, with one boot in the water.`,`“Huh,” he says. “Wondered why the pay stopped.” He folds it very small and drops it over the side. “Never arrived. You understand me?”`,`Then he looks at my plane for a while. “The night of the big blow, I logged a red flare. Off the sandbar, twenty to ten. I turned for it, but something got there first. Small and low, and going like a mad thing.”`,`He nods at the wing. “Same paint.”`],
 radio:[[7,'pim','The Anselma? She\'s been going round out there my whole life. I don\'t think anybody ever told her to stop.'],[34,'pim','Look for the smoke. And if you see whales, slow down. That\'s not a rule. You\'ll just be glad you did.']]},
{id:'home1',day:1,kind:'moor',at:'home',look:['h1a','h1b'],mood:'calm',title:'Go home before dark',to:['Marrow Cove','Home'],clue:'Marrow Cove is in the south-west. The boathouse lamp is lit.',
 after:[`I lay the letters that are left on Mara's kitchen table. Eight of them.`,`Her logbook is in the drawer with the good knives. Nineteen years, in pencil, every flight. I turn to the last page.`,`14 October. 21.40. Flare. Turning back.`,`After that there is nothing at all.`],night:1,
 radio:[[9,'pim','Four in a day. People are talking about it. Somebody came into the harbour office and asked if we were open.']]},
{id:'clare',day:2,kind:'moor',at:'abbey',look:['l5a','l5b'],mood:'calm',to:['Sister Clare','The abbey','Quiet Rock'],clue:'The fog came in overnight. Quiet Rock is north-east of home. They ring the bell in fog. Fly low and slow, listen, and turn until it is dead ahead.',
 hand:'mother',letter:`My Lucy,

Your father has taken your bed out to the barn and brought it back in again. Twice.

I am not writing to ask you to come home. I said I wouldn't. I am only writing to say the bed is here, and the dog still sleeps on it.

Wear your blue scarf.

Mother`,
 after:[`“I would have gone,” says the abbess, after a while. “That first winter, I'd have gone home for a great deal less than this.”`,`Above us the bell rings, for whoever else is out there.`,`“I have taught ninety children to read on this rock. I'd have missed all of it.” She puts the letter in her sleeve. “I'm glad it was late. And I'd have given anything to have it.”`,`“Which one is true?” I ask.`,`“Oh,” she says. “You'll find it's usually both.”`],
 radio:[[5,'pim','You\'re flying in this? I can\'t see the end of my own pier.'],[14,'pim','All right. Climb over it if you lose your nerve. It\'s only a hundred metres thick or so. But you\'ll want to be under it to find the rock.']]},
{id:'matteo',day:2,kind:'moor',at:'ember',look:['l6a','l6b'],mood:'fly',to:['Matteo Ferro','The schoolhouse, Ember Bay','URGENT'],clue:'Ember Bay is on the western foot of the volcano, across the strait to the east. Black sand, white houses.',
 hand:'type',letter:`ST. BRIGID'S HOSPITAL

Dear Mr Ferro,

Further to our conversation of the 2nd, we must apologise. Your results were exchanged with those of another patient.

There is nothing the matter with your heart. You may disregard the figure of two years.

Please do not take up smoking.

Dr H. Lund`,
 after:[`He reads it twice. He checks the date. Then he starts to laugh.`,`“They gave me two years,” he says. “Two years! So I told the girl in the bakery. I learned to sail. I shouted at the mayor. I had four children, in a hurry.”`,`He can hardly stand up. “I have been dying for twenty-two years, and it's the best thing that ever happened to me.”`,`He asks if he can keep the envelope as well. It says URGENT.`],
 radio:[[8,'pim','Fog\'s lifting. There she is. I do like it when I\'m right.'],[30,'pim','Can I ask you something? Why now? You could have left them in the bag.'],[41,'pim','…Sorry. None of my business. Wind\'s light from the south-west.']]},
{id:'voss',day:2,kind:'moor',at:'crater',look:['l7a','l7b'],mood:'fly',to:['Professor H. Voss','The raft on the crater lake','Old Smoke (mind the smoke)'],clue:'The lake is inside the volcano, 640 metres up. Start climbing early. The rim is lowest on the north-west side. Once you are over it, cut the engine and drop in.',
 hand:'edvard',letter:`Hanne,

I have been through your numbers again. All night, with a ruler. You are right. The mountain breathes every nineteen days, and I called you a fool in front of four hundred people.

On Friday I will say so in front of the same four hundred. Come and watch me eat it.

And then will you please come home. The house is very tidy and I hate it.

Edvard`,
 after:[`Professor Voss takes off her glasses, and puts them on again.`,`“He did say it,” she tells me. “It was in the journal. He stood up in front of all of them. And I thought, well, he might have told me himself.”`,`She looks at the water. “Someone told me he waited at the station that Friday. I thought they were being cruel.”`,`“Is he…?”`,`“Oh, he's alive. He keeps bees.” She is already looking for her coat. “How often does this post of yours run?”`],
 radio:[[6,'pim','You\'re going INTO the volcano. Of course you are.'],[26,'pim','There\'s good lift over the smoking vent on the south-east side, if you want a free ride up. It\'ll be bumpy.']]},
{id:'joss',day:2,kind:'moor',at:'wreck',look:['l8a','l8b'],mood:'calm',to:['J. Arden','(no address)','Follow the lanterns from the south point'],clue:'Someone has strung lantern buoys off the southern tip of the volcano island. Follow them, one after another, to the wreck on Corrin Rock.',
 hand:'type',letter:`THE MAGISTRATE'S COURT
Graywater

Mr Arden,

The harbour master's safe has been found, together with the harbour master's nephew.

All charges are withdrawn. The court apologises for its error.

You may go home.`,
 after:[`He holds it a long way from his face, like people do when they don't own glasses. Twenty-two years of beard.`,`“Go home,” he says. He says it again, as if he's trying on a coat.`,`“My girl will be nearly thirty.”`,`He looks past me, at the plane. “Is that thing safe?”`,`I tell him it's mostly safe.`,`He gets in.`],give:'joss',
 radio:[[6,'pim','There\'s nobody at Corrin Rock. Just the wreck. Has been since before I was born.'],[22,'pim','…Although. Somebody does keep those lanterns lit.']]},
{id:'sand',day:2,kind:'drop',at:[OBS.tx,OBS.tz,OBS.ty],R:17.5,ring:1,look:['l9a','l9b'],mood:'calm',to:['The Man Who Looks At Stars','On top of the mountain','(please climb carefully)'],clue:'The observatory is just under the summit of Highmost, 1,300 metres up and above the clouds. There is no water to land on. Fly slowly over the courtyard and press E to drop the letter inside the painted ring.',
 hand:'pim',letter:`Dear Sir,

My teacher says you find new stars. If you have a spare one please could you call it Biscuit. He was my dog.

My dad is away at the moment. I think he would like it too because he can see the stars from wherever he is.

Yours sincerely
Pim Arden, age 7

P.S. He was a brown dog if that helps`,
 after:[`The dome turns. From the balcony a lamp starts to blink, slowly, in Morse.`,`Pim reads it out as it comes. “To… Miss… P… Arden. Sorry for the delay.”`,`“There is one… low in the south… every October. Faint. Faithful. A little brown. It never had a name.”`,`“Biscuit… is entered… in the catalogue.”`,`After that the radio is quiet for a long time.`,`In the front seat, Joss has both hands over his face.`],
 radio:[[7,'joss','Who is that, on the wireless?'],[13,'you','That\'s Pim. Harbour radio.'],[19,'joss','…'],[24,'joss','She used to have a dog.'],[52,'pim','You\'ve gone quiet up there. Everything all right?']]},
{id:'graywater',day:2,kind:'moor',at:'gray',look:['g2a','g2b'],mood:'letter',title:'Take Joss home',to:['Pim Arden','Harbour radio','Graywater'],clue:'Graywater is on the south shore of Highmost, tucked behind the railway viaduct. The harbour lamps are lit.',
 after:[`She is smaller than her voice. She has come down to the pier with the headphones still round her neck.`,`Joss stands up on the float and can't make his legs go.`,`Neither of them says anything. The train goes over the viaduct, all lit up, and they both wait for it to pass.`,`“You're late,” says Pim.`,`“The post was slow,” he says.`,`And I go and look at some rope for a while. I give a man named Carlo a letter from his sister. The first line is not printable.`],night:1,
 radio:[[5,'pim','That was me. I wrote that. I was seven.'],[14,'pim','How did you… who else have you got in that bag?'],[24,'joss','Don\'t tell her. Let me. I just need a minute.']]},
{id:'signe',day:3,kind:'moor',at:'reach',look:['l10a','l10b'],mood:'calm',to:['Signe Dahl','The last house before the open sea','Far Reach'],clue:'Far Reach is on the west coast of Highmost. Keep the mountain on your right and follow the shore round. The weather is turning.',
 hand:'elin',letter:`Signe,

By the time you get this we'll be at the Light.

I'm taking the little one across tonight, in Father's boat, while it's calm. I know what you'll say. But Tomas hasn't met his own child yet, and I can't bear it one more day.

I've written to him as well, so he'll keep the lamp high. We have the blue blanket.

Come at Christmas!

Elin`,
 after:[`She doesn't cry. She sits on the step, puts the letter on her knee, and smooths it, over and over.`,`“They said she'd gone to the mainland. They said she'd left him. I said it too. I have been saying it for twenty-two years.”`,`Behind her the sky has gone the colour of slate.`,`“Somebody has to tell Tomas,” she says. “Go now. Before it closes in.”`,`Then she looks at me, for longer than people do.`,`“How old are you?” says Signe. But the wind takes it.`],
 radio:[[4,'pim','The harbour master kept everybody in all morning. He\'d have kept you in too, if I\'d told him.'],[12,'pim','Two letters left, and the one with no address. Then you\'re done, aren\'t you?'],[24,'pim','I burned breakfast. He ate it anyway. He says hello.'],[40,'pim','There\'s a big one coming in from the west. Get it delivered and get down somewhere.']]},
{id:'rescue',day:3,kind:'rescue',at:SOSP,look:['l11a','l11b'],mood:'storm',to:['Tomas Dahl','Keeper of the Light','Last Light'],clue:'Last Light is in the far north-east, beyond the mountain. Stay low, under the cloud, and look for the beam.',
 after:[`There are two of them, in a rowing boat built for a pond. The older one is bailing with a shoe.`,`I get the hatch open. I get hold of a sleeve, and then an arm. The letters go everywhere and I don't look to see where.`,`They're from Saint Orso. They wanted to see the whales.`,`Flare. Turning back.`,`I think I know now what I would have done. I think I'd have done exactly the same.`],give:'kids',
 radio:[[6,'pim','It\'s right on top of you. Stay low and keep your wings level.'],[34,'pim','Anybody on this channel, anybody at all. There\'s a red flare up, north of the mountain. I say again, a red flare.'],[42,'pim','There\'s no boat that can get there. The Anselma\'s two hours off.'],[50,'pim','…I know you\'ve got the letter. I know. But there\'s nobody else.']]},
{id:'tomas',day:3,kind:'moor',at:'light',look:['l12a','l12b'],mood:'storm',to:['Tomas Dahl','Keeper of the Light','Last Light'],clue:'Follow the beam. The cove is on the south side of the rock, out of the worst of it.',
 hand:'elin',letter:`My love,

I'm bringing our little one across tonight.

Keep the light on, and we'll find you.

E.`,
 after:[`He wraps the children in everything he owns, and makes them cocoa, and only then does he see the envelope. He knows the handwriting.`,`It is a very short letter. It takes him a long time.`,`“She was coming,” he says. Not to me.`,`The lamp goes round, and round.`,`“I thought she'd left. I kept it lit anyway. Every night. So she could see what she'd left.” His voice goes. “She was coming.”`,`Then he says, “There was a flare that night. I saw a flare.”`,`And I think, twenty to ten.`],
 radio:[[4,'kid','Are you the post?'],[9,'you','Yes.'],[13,'kid','You\'re very wet, for the post.'],[24,'pim','You\'ve got them? You\'ve got them both? …Oh, thank God. The Light\'s your nearest. Look for the beam.']]},
{id:'mara',day:3,kind:'spot',at:SAND,look:['l13a','l13b'],mood:'night',to:[()=>NAME(),'','Read it where I found you'],clue:'It was at the bottom of the bag, in Mara\'s handwriting. The storm has blown itself out. The sandbar is south-west of the Light. Land beside it.',
 hand:'mara',letter:()=>`${NAME()},

If you're reading this, you've done what I couldn't, and you know most of it by now.

I saw the flare at twenty to ten. I had eleven letters in the bag and I turned back. There was a rowing boat on this sandbar, on its side, and nobody in it but you. You were wrapped in a blue blanket and you were furious.

I looked for her until the fuel was gone. I want you to know that. I looked until it was light.

I meant to do the rest of the round in the morning. But I'd seen the one for the Light. I held it up to the lamp and read it through the paper. And I looked at you, asleep in the flour drawer, and I knew whose you were.

If I delivered that one, I'd lose you. If I delivered the others, somebody would ask about that one. So I locked the door.

I've had twenty-two years I wasn't owed. They were the best years anybody ever had. I would do it again, and I have been sorry every single day.

There is one delivery left. It's the only one that ever mattered.

Go home, little gull. He left the light on.

Mara`,
 after:[`The tide is coming in. It lights up blue where it touches the sand.`,`Under the letter, at the very bottom of the bag, there is a blanket.`],
 radio:[[8,'pim','The kids are asleep. Their mother\'s coming over on the first boat.'],[20,'pim','That\'s all of them, then. All twelve.'],[28,'you','There\'s one more.']]},
{id:'end',day:4,kind:'moor',at:'light',look:['enda','endb'],mood:'letter',title:'The last delivery',plane:'petrel',to:['Tomas Dahl','Keeper of the Light','Contents: one child. Twenty-two years late.'],clue:'You can see it from here.',
 after:[`He's at the end of the pier when I tie up. I have been practising all the way across, and it all goes.`,`“Delivery,” I say. “Sorry it's late.”`,`I give him the blanket.`,`He looks at it for a long time. Then he looks at me.`,`“What did she call you?”`,()=>`“${NAME()}.”`,()=>`“${NAME()},” he says. He says it again, to hear how it sounds in the wind. “That's a good name. That's a good name.”`,`Behind him, up on the rock, the lamp goes round one more time.`,`And then, for the first time in twenty-two years, the light goes out.`],
 radio:[]}];
const INTRO=[`Mara Vey flew the mail for nineteen years.`,`Then one night in October she came home, locked the boathouse, and never flew again. She never told anybody why.`,`She raised me instead.`,`She died this spring. This morning I opened the boathouse.`,`One seaplane, under a tarpaulin. One mailbag, on the seat.`,`Twelve letters. Twenty-two years late.`];
const DAYS={1:['Day one','The easy ones'],2:['Day two','Usually both'],3:['Day three','Turning back'],4:['Morning','The last delivery']};
/* places worth finding */
const PLACES=[['The Lady of the Lamp',-2610,4835,260],['The Old Columns',-7872,2874,260],['Fort Corvane',1859,-8493,300],['The Graywater Viaduct',-6600,-2650,260],['Old Smoke',6250,-375,520],['The Burning Vent',7437,525,330],['The Hidden Falls',4371,6331,230],['The First Arch',2095,5040,110],['The Needle’s Eye',5560,4560,90],['Whistling Arch',-6900,5000,90],['The Far Arch',3050,7560,90],['The Wreck of the Corrin',7690,1960,240],['The Sandbar',1750,-4125,240],['Quiet Rock',-3128,2141,240],['The Five Mills',-7480,700,420],['The Summit',-5385,-5605,320],['The Waterspout',8300,7300,900],['Last Light',5890,-7602,300],
 ['Port Meridian',-13150,-500,900],['The Great Bridge',-12450,595,300],['The Meridian Clock',-13050,-60,160],['The Stone Keepers',-11900,150,420],['The Big Wheel',-12650,1330,200],['Highwater Dam',-16800,-2262,320],['Castle Harrow',CITY.castle[0],CITY.castle[1],320],
 ['The Long Fjord',-2300,-15200,420],['The Glacier',1300,-16600,420],['The Halcyon',1020,-16330,140],['The Ice Arch',5600,-11750,220],['Station Zero',8180,-13620,320],['The Stave Church',-2030,-14350,200],
 ['The Temple Door',16700,-2905,190],['The Sleeping King',14550,5500,320],['The Star Crater',17500,-5000,460],['The Old Aqueduct',13960,-2230,240],['The Oasis of Nur',15200,2600,460],['The Dunes',15400,4600,500],
 ['The Stepped Pyramid',PYR.x,PYR.z,300],['The Old Mother',MOTHER.x,MOTHER.z,300],['The Thousand Teeth',7700,14500,900],['The Shrine',TEETH.shrine[0],TEETH.shrine[1],220],['The River Gorge',500,14600,300],['The Blue Hole',12380,16520,360],['The Great Atoll',12600,16300,1000],['The Galleon',-5730,15640,240],
 ['The Dead Ships',14300,-13400,700],['Platform Nine',RIG.x,RIG.z,300],['The Sea Forts',FORTS.x,FORTS.z,300],['The Turbines',-14900,-10900,600],['The Listening Dishes',-14900,-14500,360],
 ['The Burning Crater',VOLC[0].x,VOLC[0].z,420],['Cape Halley',PAD.x,PAD.z,480],['The Floating Market',MARKET.x,MARKET.z,300],['The Salt Pans',MARKET.pans?MARKET.pans[0]:-13500,MARKET.pans?MARKET.pans[1]:12900,300]];
/* Mara's photographs: where she stood, where she looked, what she wrote on the back */
const PHOTOS=[
 {t:'“Market day. Benedetta says I fly too low.”',p:[-1960,62,4020],l:[-1080,16,4080],k:'day'},
 {t:'“Home. I never get tired of coming round this corner.”',p:[-4700,60,4900],l:[-5380,14,5600],k:'gold'},
 {t:'“The Lady. They say she’s waiting for somebody. Aren’t we all.”',p:[-2830,46,5010],l:[-2610,38,4835],k:'gold'},
 {t:'“Through the arch! Twice! Don’t tell the Post Office.”',p:[1850,40,4925],l:[2100,40,5040],k:'day'},
 {t:'“Balloon day at the Mills. Ilse brought plums.”',p:[-7000,205,1150],l:[-7560,110,520],k:'day'},
 {t:'“The night express. I raced it. I won.”',p:[-6250,70,-2150],l:[-6950,40,-2920],k:'gold'},
 {t:'“Sister Clare waves every single time.”',p:[-2930,70,2420],l:[-3128,48,2141],k:'day'},
 {t:'“Smoke’s in a temper today.”',p:[6900,640,1150],l:[7437,400,525],k:'day'},
 {t:'“Falls behind the lagoon. Found it by accident. Best kind of finding.”',p:[4100,60,6060],l:[4371,60,6331],k:'noon'},
 {t:'“Columns. Two thousand years old and still somebody’s picnic spot.”',p:[-7990,150,3080],l:[-7872,112,2874],k:'gold'},
 {t:'“The top of everything. It was so quiet I could hear my watch.”',p:[-5900,1400,-5250],l:[-5620,1318,-5574],k:'noon'},
 {t:'“The Light, from the south. He always flashes twice for me.”',p:[6110,52,-7250],l:[5890,58,-7602],k:'gold'}];
/* air races: gates as x, y, z ; the hoops turn to face the route */
const RACES=[
 {n:'Harbour Loop',at:'orso',g:[[-2050,40,4150],[-2560,45,4480],[-3000,45,4980],[-3560,50,4680],[-3760,45,3900],[-3600,40,3000],[-3540,45,2250],[-3128,60,1720],[-2720,45,2200],[-2760,40,2950],[-2640,42,3560],[-2150,36,3960]],k:[46,56,67]},
 {n:'The Needle’s Eye',at:'candles',g:[[3560,40,5785],[3260,38,5540],[2965,38,5520],[2600,38,5310],[2095,32,5040],[1530,42,4880],[1020,45,5330],[860,48,6000],[960,45,6800],[1400,42,7480],[2200,36,7780],[3050,27,7560]],k:[46,56,66]},
 {n:'The Balloon Run',at:'gray',up:34,g:[[-6300,50,-1500],[-6480,80,-800],[-6850,110,-180],[-7300,60,300],[-7720,60,780],[-7850,60,1420],[-7640,50,2060],[-7300,50,2620],[-7330,50,3230],[-7800,55,3560],[-8370,70,3260],[-7872,150,2874]],k:[44,54,65]},
 {n:'Old Smoke Climb',at:'ember',up:40,g:[[3300,60,300],[3450,150,-600],[4100,300,-1400],[4850,480,-1800],[5450,640,-1500],[5760,720,-960],[6250,900,-375],[6780,960,-10],[7437,740,525],[7900,440,1300],[7650,190,2300],[7000,70,3150],[6000,50,3000]],k:[40,49,58]}];
for(const r of RACES){if(r.up)for(let q=0;q<9;q++)r.g.forEach((a,i)=>{a[1]=Math.max(a[1],landH(a[0],a[2])+r.up);const b=r.g[i+1];if(!b)return;for(let k=1;k<20;k++){const t=k/20,e=landH(lerp(a[0],b[0],t),lerp(a[2],b[2],t))+r.up*.62-lerp(a[1],b[1],t);if(e>0){a[1]+=e*(1-t)*1.15;b[1]+=e*t*1.15}}});let L=0;r.g.forEach((a,i)=>{const b=r.g[i+1];if(b)L+=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])});r.par=r.k.map(v=>Math.round(L/v))}
/* parcels */
const CARGO=['a crate of lemons','a sewing machine','two sacks of post','a wedding cake','a box of live crabs','a cello','medicine for the clinic','a grandfather clock','seed potatoes','a very angry goose','new spectacles','a barrel of olives','school books','a birthday kite','candles for the abbey','a gramophone','someone’s forgotten hat','engine parts'];
