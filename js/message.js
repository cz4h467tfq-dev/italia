// Lalo: everything personal is here. Change the words, save, done.
export const TO = 'Talia';
export const FROM = 'Lalo';

// The back of the postcard. It is signed with FROM.
export const CARD = 'Last minutetalia strikes again';

// One line per house, shown when she lights it (left to right around the square).
export const HOUSES = [
  'A nervous puppy lives here. He asked if you’re nice. Everyone said yes.',
  'Someone here started their homework at 11:58. You two would get along.',
  'This was the history museum. It’s closed forever. You’re welcome.',
  'This house is for the stray cats. Rent is one head bump.',
  'Dr. Talia’s clinic. The animals have already chosen their vet.',
  'Still wrapping presents in here. It’s fine, there’s a whole minute left.',
  'They leave this light on for anyone who’s running late.',
];
export const ALL_LIT = 'Every light in town is on. They were waiting for you.';

// The tour: what to press, what the hand says, and what happens. Houses are added in the middle.
export const TOUR = {
  hello: 'Hi Talia. This little town is yours. Press the globe.',
  back: 'Welcome back, Talia. We stopped right here.',
  tree: ['Press the tree.', 'And just like that, it’s Christmas night.'],
  cat: ['See the plaster on his ear? Press the cat.', 'Panettone, first patient of Dr. Talia. He’s feeling much better.'],
  bell: ['The clock says 11:59. Press the bell.', 'Last minutetalia strikes again.'],
  vespa: ['Someone’s waiting for that present. Press the scooter.', 'One present, arriving at the last possible minute.'],
  snowman: ['What’s under his hat? Press the snowman.', 'Nothing under the hat. He just likes doing that.'],
  shake: ['Last one. Put your finger on the globe and swipe fast, left and right.', 'It’s snowing on the whole town.'],
  house: ['The town is dark. Press this house to wake it up.', 'Now this one.', 'And this one.', 'Keep going. Press this one.', 'Now the one with the paw on it.', 'Almost there. This one.', 'Last house. Press it.'],
  miss: 'Almost. Press right where the hand is.',
  nudge: 'Right here, Talia. Press where the hand is.',
  auto: 'I’ll do this one for you.',
};

// The quiet moment after the fireworks.
export const ENDING = ['You’re going to be a wonderful vet, Talia.', 'Even if you arrive at the last minute.'];

// Tombola: the Italian Christmas number game. Every number has a traditional Neapolitan meaning.
// The first two always come out in this order, the rest are shuffled.
export const TOMBOLA = [
  [25, 'Natale', 'Christmas', 'Of course it came out first.'],
  [1, "L’Italia", 'Italy', 'Five sixths of it is your name.'],
  [3, "’A gatta", 'The cat', 'Your first patient. He lives in the globe.'],
  [10, "’E fasule", 'The beans', 'Small luck still counts as luck.'],
  [19, "’A resata", 'Laughter', 'You are owed one long, embarrassing laugh before New Year.'],
  [20, "’A festa", 'The party', 'Arrive late, leave with leftovers.'],
  [22, "’O pazzo", 'The madman', 'Say yes to the silly plan.'],
  [35, "L’aucelluzzo", 'The little bird', 'He heard there’s going to be a vet in town.'],
  [50, "’O ppane", 'Bread', 'Second helpings are not a question this week.'],
  [55, "’A musica", 'Music', 'Your song comes on tonight. Turn it up.'],
  [72, "’A maraviglia", 'Amazement', 'Something is about to surprise you.'],
  [82, "’A tavula ’mbandita", 'The laid table', 'Sit next to the dessert.'],
  [83, "’O maletiempo", 'Bad weather', 'Perfect. Blanket, film, no apologies.'],
  [90, "’A paura", 'Fear', 'Deadlines should be scared of you, for once.'],
];
