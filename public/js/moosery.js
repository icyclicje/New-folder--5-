// New Folder 5: things to read while you wait, and things the Mivimoose says.

const FACTS = [
  'Moose are the biggest deer in the world.',
  'A bull moose drops his antlers every winter and grows a new pair by the end of summer.',
  'Antlers are bone, and among the fastest-growing tissue of any mammal.',
  'The flap of skin under a moose\'s chin is called a bell.',
  'Moose can close their nostrils to graze on plants at the bottom of a lake.',
  'Moose are strong swimmers and can keep it up for miles.',
  'In Britain a moose is called an elk. An American elk is something else.',
  'The word "moose" comes from an Algonquian language, so there was never a "meese".',
  'A grown moose can run at about 35 miles an hour.',
  'Moose have no upper front teeth. They tear twigs off instead of biting them clean.',
  'A moose calf can outrun a person before it\'s a week old.',
  'Moose mostly live alone, so a campfire is a big night out for one.',
  'Moose often kneel to reach short grass, because their legs are so long.',
  'Moose would rather be cold. On a mild summer day they go and stand in a lake.',
];
let order = [];
/** A moose fact, without repeats until all of them have had a turn. */
export function mooseFact() {
  if (!order.length) order = FACTS.map((f) => [Math.random(), f]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  return order.pop();
}

const LINES = {
  golden: ['Holy moose!', 'Moo-sterpiece!', 'Antlerific!', 'Now that\'s a rack!'],
  deepwoods: ['Way out there!', 'Nobody says that one!', 'Well, moose me.', 'Fancy hooves!'],
  streak: ['Unstoppa-moose!', 'You\'re on a trot!', 'Again?!'],
  shave: ['Phew!', 'I nearly popped!', 'Cutting it fine!'],
  taken: ['Been there.', 'Old tracks.', 'Somebody had that.'],
  unknown: ['Hmph.', 'Nope.', '*snort*', 'Not that one.'],
};
const pick = (list) => list[Math.floor(Math.random() * list.length)];
export const mooseLine = (mood) => (LINES[mood] ? pick(LINES[mood]) : '');
