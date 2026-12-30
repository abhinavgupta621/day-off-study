// Everything written down: landscapes, their stations, and what the notebook says.
const BIOMES = {
  wheat: {
    m:.25,h:.45,w:0,tree:.13,house:.05,kinds:['poplar','round'],prop:'bale',fence:.5,
    land:['#a9ad72','#d0a94e','#dfb24c','#a98a3e'],
    stations:['Goldenrow','Marrowby','Long Acre Halt','Chaffinch','Barley St Anne'],
    lines:['Wheat to the edge of everything. The wind goes over it like a hand over a cat.',
      'Bales set down at random, as if someone had been called in to supper.',
      'So flat here that a poplar counts as an event.',
      'A whole field cut except for one strip in the middle. Something nesting, I hope.']},
  coast: {
    m:.12,h:.5,w:1,tree:.05,house:.07,kinds:['round'],prop:'stone',fence:.2,
    land:['#8fa08c','#86a067','#8fa45e','#77804c'],
    stations:['Ottermouth','Quillan Sands','Saltby-by-Sea','Low Candle','Gannet Head'],
    lines:['The sea, all at once, with no announcement.',
      'We ran so close to the water that I stopped being able to see the land we were on.',
      'Everyone on this side of the carriage has stopped reading.',
      'The horizon is perfectly level. After all those hills it looks like a decision.']},
  meadow: {
    m:.3,h:.9,w:0,tree:.3,house:.07,kinds:['round','round','poplar'],prop:'sheep',fence:.9,
    land:['#7fa287','#79a25c','#83ad55','#587f3d'],
    stations:['Ashwater','Nether Pell','Tansy Green','Cowslip Halt','Ewe Bridge'],
    lines:['Sheep, all facing the same way, like an audience.',
      'Hedges have divided this valley into more greens than there are names for.',
      'A gate standing open and nothing on either side of it.',
      'Hills the shape of somebody asleep under a blanket.']},
  forest: {
    m:.45,h:.8,w:0,tree:.95,house:.01,kinds:['pine','pine','pine','round'],prop:'',fence:0,
    land:['#5d8279','#41694f','#3b6545','#2c4a30'],
    stations:['Deepwood','Wren Hollow','Tamsel Halt','Blackpine','Undermoss'],
    lines:['Trees, then trees, then for half a second a long straight ride with light at the end, then trees.',
      'The forest comes right up to the line to have a look at us.',
      'I tried to count the pines and got to forty before I started counting the gaps.',
      'It feels later in here than it is.']},
  lake: {
    m:.95,h:.6,w:1,tree:.4,house:.05,kinds:['pine','round'],prop:'',fence:.1,
    land:['#64859a','#5f8a69','#5e8a58','#476a44'],
    stations:['Mirrormere','St Orrin','Farside','Heron Quay','Two Boats'],
    lines:['A lake with mountains standing round it, like people round a table.',
      'Water so still the train seemed rude.',
      'Somebody has swum here this morning. I cannot prove it, but it has that look.',
      'The far shore keeps pace with us. The near one does not even try.']},
  town: {
    m:.2,h:.35,w:0,tree:.16,house:.96,kinds:['round','poplar'],prop:'',fence:.6,
    land:['#8b9aa0','#8e9880','#87966b','#6a7450'],
    stations:['Morrow Central','Tanner’s Yard','Castle Oster','Clockmakers’ Row','Vessel Street'],
    lines:['The backs of houses, which are always more honest than the fronts.',
      'Someone at a kitchen sink looked up. We knew each other for about a second.',
      'Every one of those windows is the middle of somebody’s story.',
      'Rooftops like a shelf of books nobody has straightened.']},
  moor: {
    m:.35,h:1,w:0,tree:.03,house:.008,kinds:['round'],prop:'stone',fence:.05,
    land:['#857f9b','#8a6b86','#876576','#5d5143'],
    stations:['Cold Harrow','Lapwing','Nine Stones','Bleakhope','Wether Top'],
    lines:['Heather for miles, and hardly a thing taller than a sheep.',
      'Some of these stones have been about to fall since before there were clocks.',
      'The moor looks empty until you look at it, and then it looks at you.',
      'One path, one bend in it, nobody on it.']},
  mountain: {
    m:1.35,h:1.15,w:0,tree:.5,house:.03,kinds:['pine'],prop:'stone',fence:0,
    land:['#6e87a3','#6b8878','#668355','#4c6140'],
    stations:['High Pell','Eaglestairs','Thinair','Sallow Pass','Kettle Summit'],
    lines:['The mountains have hardly moved in an hour. We have done all the work.',
      'Snow up there that has never been stepped in.',
      'The engine has dropped its voice for the climb.',
      'My ears have popped twice. The tea has not noticed.']},
  orchard: {
    m:.3,h:.6,w:0,tree:.62,house:.05,kinds:['blossom','blossom','blossom','round'],prop:'sheep',fence:.8,
    land:['#93a88c','#8cae68','#96ba66','#658a45'],
    stations:['Pippin Halt','Mayblossom','Cider Magna','Little Quince','Bee Lane'],
    lines:['Blossom. I had forgotten it was allowed to be that much.',
      'The orchard opens and closes as we pass, like someone riffling a deck of cards.',
      'Sheep under the trees, doing the mowing.',
      'So much pink that the woman opposite laughed out loud, then looked embarrassed.']},
  snow: {
    m:1.05,h:.8,w:0,tree:.42,house:.04,kinds:['snowpine'],prop:'',fence:.5,
    land:['#b9cbdd','#dbe6ee','#edf3f6','#d3dfe8'],
    stations:['Whitehalt','Candlemas','Fenrick-under-Snow','Mittens Cross','Hush'],
    lines:['Snow has simplified everything to about four lines.',
      'One set of footprints going out across the field, none coming back. I have decided there is another road.',
      'Even the rails have gone quiet.',
      'The pines are holding their snow very carefully, like waiters.']}
};

const WEATHER_LINES = {
  rain:['Rain. The drops race each other along the glass, and I always back the wrong one.',
    'Good rain, the kind that makes the inside of a train the best place there is.',
    'Still raining. Nobody in here minds at all.'],
  snowing:['It is snowing sideways, though really that is us.','Big slow flakes, taking their time.'],
  fog:['Mist has rubbed out the middle distance.','Fog. The world is being delivered about a field at a time.']
};
const HOUR_LINES = [
  [0,4.5,['Nobody else awake, I think, except the driver. I hope the driver.','More stars than seems necessary.','I am the only one still up. It feels like looking after something.']],
  [4.5,7,['The sky is beginning to have opinions.','First light. The cold comes off the window in a sheet.','Morning arrived from the far end and worked its way over.']],
  [7,11,['Good clean morning light on everything.','Somebody down the carriage has opened an orange.']],
  [11,16,['The long flat middle of the day.','I have read the same page four times and do not mind.','Lunch was a cheese sandwich and a view.']],
  [16,18.3,['The light has gone to honey.','That hour when everything looks like a photograph of itself.']],
  [18.3,20.6,['The sun is going, and taking its time about it.','For a minute the whole carriage was orange, even the ticket inspector.','Dusk. The glass is starting to show me my own face.']],
  [20.6,24,['Dark now. The window is half view and half mirror.','The carriage has gone quiet, the way a house does.']]
];

const WAKING = ['Woke with the pattern of the seat on my cheek.','Dreamed I was on a train.','Someone had put a coat over me. Nobody will admit to it.',
  'Woke to a completely different country, or at least different hedges.','My tea had been moved an inch to the left, for safety.','I had been using the timetable as a pillow.',
  'Woke because the rhythm changed, and then it changed back.','I believe I was talking. Everyone is being very kind about it.'];
const SIGHT_NAMES = {fox:'A fox',heron:'A heron',balloon:'A balloon',waver:'A waving child',horse:'A white horse',stag:'A stag',sail:'A red sail',lighthouse:'A lighthouse',whale:'A whale',kite:'A kite',bonfire:'A bonfire',scarecrow:'A scarecrow',phonebox:'A telephone box',piano:'A piano',laundry:'Washing',windmill:'A windmill',snowman:'A snowman',tent:'A lit tent',cyclist:'The cyclist'};
// [first time, second time]
const SIGHT_LINES = {
  fox:['A fox sat in the open and watched the whole train go by, as if checking us off a list.','Another fox. Or the same one, and it knows a short cut.'],
  heron:['A heron, standing in the shallows like an umbrella somebody forgot.','A second heron, equally disappointed in us.'],
  balloon:['A hot-air balloon. The only thing out there going slower than we are.','Another balloon. There must be a festival, or an escape.'],
  waver:['A child by the fence waved at the train. I waved back too late, and have been thinking about it since.','A child waving. I was ready this time.'],
  horse:['One white horse in a field, with the air of having been painted there.','A white horse again. It did not look up.'],
  stag:['A stag, out in the open. We both kept still, though I was doing forty miles an hour.','Another stag, better antlers, same expression.'],
  sail:['A small boat with a red sail, leaning into it.','Red sail, wide water. Somebody else is having a good day.'],
  lighthouse:['A lighthouse. I want to know what they have for breakfast.','Another lighthouse, passing the word along.'],
  whale:['A whale. A WHALE. I looked round for someone to tell, and they were all asleep.','Another tail, far out. I did not wake anyone this time either.'],
  kite:['Somebody flying a kite, or being held down by one.','A kite, very high, on a very patient string.'],
  bonfire:['A bonfire in a field and people round it, faces lit, one of them clearly at the good part of a story.','Another fire. I could nearly smell it through the glass.'],
  scarecrow:['A scarecrow in a better coat than mine. A crow sat on its arm.','A scarecrow. The crow had made itself at home on this one too.'],
  phonebox:['A red telephone box in the middle of nowhere at all, with its light on. I am fairly sure it was ringing.','Another telephone box. Whoever is calling is persistent.'],
  piano:['There was an upright piano in a field. No road, no house. The lid was up.','A second piano. I have questions for this county.'],
  laundry:['A line of washing going full tilt in the wind: shirts, one enormous pair of trousers, a flag of some kind.','More washing. The trousers have friends.'],
  windmill:['A windmill, turning with great seriousness.','Another windmill, waving the last one on.'],
  snowman:['A snowman facing the railway. Someone wanted him to have something to look at.','A snowman in a real scarf. A sacrifice was made.'],
  tent:['One small tent, lit from inside like a paper lantern.','Another lit tent. Somebody in there is on their last chapter.'],
  cyclist:['A cyclist raced us along the lane, head down, scarf flying. For a moment I think she was winning.','The cyclist again! Or her sister. We are still slightly ahead.']
};
