import type { Lang, ModeId } from '../game/types';

export interface GameRules {
  /** e.g. "3+ players" */
  players: string;
  /** what you need besides the phone */
  needs: string;
  /** illustrated steps: [emoji, text] */
  steps: [string, string][];
  /** who drinks and how much */
  drinks: string[];
  tip?: string;
}

export interface ClassicGame extends GameRules {
  id: string;
  emoji: string;
  name: string;
}

const EN: Record<ModeId, GameRules> = {
  snus: {
    players: '3+ players, sitting in a circle',
    needs: 'Something to throw: a snus box, a lighter or a cork',
    steps: [
      ['🗣️', 'The one holding the box reads the question out loud.'],
      ['🫳', 'Throw (or hand) the box to the person who fits the question best.'],
      ['👆', 'Tap who got the box in the app — the sips are counted automatically.'],
      ['🔁', 'The new holder reads the next question.'],
    ],
    drinks: [
      'Receiver: 2 sips. The two neighbours: 1 sip each.',
      'Thrown straight back to the person who threw it to you? Both chug!',
      'Every 10th question everyone toasts: question 10 = 1 sip, 20 = 2 sips …',
      'If the box opens and the snus falls out, the group decides who finishes their drink.',
    ],
    tip: 'Add players in the order you sit so the app knows who the neighbours are.',
  },
  mix: {
    players: '2+ players',
    needs: 'Nothing',
    steps: [
      ['📱', 'Put the phone in the middle or pass it around.'],
      ['🗣️', 'Read each card out loud and do what it says.'],
      ['🎲', 'Cards mix every game: questions, votes, challenges and rules.'],
      ['📜', 'New rules stay on screen until they are replaced.'],
    ],
    drinks: ['Every card says who drinks and how much.', 'Break an active rule = 1 sip.'],
  },
  'drink-if': {
    players: '2+ players',
    needs: 'Nothing',
    steps: [
      ['🗣️', 'Read the card out loud.'],
      ['🍻', 'Everyone it applies to drinks.'],
      ['👉', 'Swipe or tap for the next card.'],
    ],
    drinks: ['1 sip for everyone it applies to.', 'Lying is allowed — but everyone will know.'],
  },
  never: {
    players: '3+ players',
    needs: 'Nothing (or 5 fingers each)',
    steps: [
      ['🗣️', 'Read "Never have I ever …" out loud.'],
      ['🙋', 'Everyone who HAS done it drinks.'],
      ['✋', 'Optional: everyone holds up 5 fingers and folds one each time. First to 0 finishes their drink.'],
    ],
    drinks: ['1 sip if you have done it.', 'Tell the story? The others decide if you get to give out 2 sips.'],
  },
  'most-likely': {
    players: '3+ players',
    needs: 'Nothing',
    steps: [
      ['🗣️', 'Read the card out loud.'],
      ['3️⃣', 'Count to three together.'],
      ['👉', 'On three, everyone points at who fits best.'],
    ],
    drinks: ['1 sip for every finger pointing at you.', 'Everyone pointed at you? Finish your drink!'],
  },
  wyr: {
    players: '3+ players',
    needs: 'Nothing',
    steps: [
      ['🗣️', 'Read both options out loud.'],
      ['✌️', 'On three, everyone shows 1 finger (first option) or 2 (second).'],
      ['⚖️', 'Count the votes.'],
    ],
    drinks: ['The minority drinks 2 sips.', 'A tie? Everyone drinks 1 sip.'],
  },
  'truth-dare': {
    players: '2+ players',
    needs: 'Nothing',
    steps: [
      ['🔄', 'The app picks whose turn it is.'],
      ['🤫', 'Choose truth or 😈 dare.'],
      ['✅', 'Answer honestly or do the dare.'],
      ['🚫', 'Refuse? Tap "Refuse" and the sips are counted.'],
    ],
    drinks: ['Refuse = 3 sips.', 'Caught lying = 3 sips.'],
  },
  b2b: {
    players: '3+ players',
    needs: 'Two chairs',
    steps: [
      ['🪑', 'The two players on the card sit back to back so they can’t see each other.'],
      ['🗣️', 'Someone reads the question out loud.'],
      ['🙋', 'Both raise a hand if they think the answer is themselves.'],
      ['🔄', 'New pair every 4 questions.'],
    ],
    drinks: [
      'Both raised a hand (or neither)? Both drink 1 sip.',
      'Only one raised a hand? Everyone else drinks 1 sip.',
    ],
  },
  'hot-seat': {
    players: '2+ players',
    needs: 'Nothing',
    steps: [
      ['🔥', 'One player is in the hot seat.'],
      ['⏱️', 'Start the 30-second timer.'],
      ['🗣️', 'The others read all six questions, fast. Answer without thinking!'],
    ],
    drinks: ['Hesitate, skip or run out of time = 1 sip per question.'],
  },
  bomb: {
    players: '3+ players',
    needs: 'Nothing',
    steps: [
      ['🧠', 'Read the category.'],
      ['🔥', 'Light the fuse. Nobody knows when it explodes.'],
      ['📱', 'Say something in the category and pass the phone on — fast!'],
      ['💥', 'BOOM! Tap who was holding the phone.'],
    ],
    drinks: ['Holding the phone when it explodes = 3 sips.', 'Repeating something that was already said = 1 sip.'],
  },
  kings: {
    players: '3+ players',
    needs: 'An empty glass in the middle (the King’s Cup) — with real cards, lay them in an unbroken ring around it',
    steps: [
      ['🃏', 'Take turns drawing a card from the ring.'],
      ['📖', 'Every card has a rule — the app shows it.'],
      ['👑', 'Draw a King? Pour some of your drink into the King’s Cup.'],
      ['⭕', 'Break the ring (leave a gap between cards) and you drink the King’s Cup. Tap “I broke the ring”.'],
    ],
    drinks: ['The person who draws the 4th King drinks the King’s Cup.', 'Whoever breaks the ring drinks the King’s Cup.', 'Each card says who drinks.'],
  },
  bus: {
    players: '1+ players, one at a time',
    needs: 'Nothing',
    steps: [
      ['🃏', 'The app lays out a pyramid of face-down cards: 5 rows.'],
      ['👆', 'Flip one card in each row, starting at the bottom.'],
      ['🤴', 'Face card (J, Q, K, A)? Drink and start again from the bottom.'],
      ['🏁', 'Get through all 5 rows to get off the bus. Next player!'],
    ],
    drinks: ['Bottom row = 1 sip, next = 2 … top row = 5 sips.', 'Sips are counted automatically.'],
  },
  horse: {
    players: '2+ players',
    needs: 'Nothing',
    steps: [
      ['🐎', 'Everyone bets on a horse: ♠ ♥ ♦ or ♣. Tap a player to change their horse.'],
      ['🃏', 'Start the race. Every card drawn moves the horse of that suit one step.'],
      ['🏁', 'The first horse past the finish line wins.'],
    ],
    drinks: [
      'Losers drink 1 sip for every step their horse was behind (max 5).',
      'Players who bet on the winner give out 5 sips together.',
    ],
  },
  dice: {
    players: '3+ players, sitting in a circle',
    needs: 'Nothing — the app rolls two dice',
    steps: [
      ['🎲', 'Roll the dice. Keep rolling as long as something happens.'],
      ['😶', 'Nothing happened? Pass to the next player.'],
      ['3️⃣', 'The first to roll a 3 becomes the Three Man.'],
    ],
    drinks: [
      'Sum 7: the player to your left drinks.',
      'Sum 11: the player to your right drinks.',
      'Any 3: the Three Man drinks 1 sip per 3.',
      'Double: give out sips equal to one die.',
      'Sum 9: everyone toasts!',
    ],
  },
  'higher-lower': {
    players: '1+ players',
    needs: 'Nothing',
    steps: [
      ['🃏', 'Look at the card.'],
      ['⬆️', 'Guess whether the next card is higher or lower.'],
      ['🔁', 'Right? Keep going, or pass to the next player.'],
    ],
    drinks: ['Wrong guess = sips equal to your streak (min 1).', 'Same card = everyone drinks 1.'],
  },
  spin: {
    players: '2+ players',
    needs: 'Nothing',
    steps: [
      ['🍾', 'Tap spin — the bottle picks someone.'],
      ['🎯', 'They get a dare or a challenge.'],
    ],
    drinks: ['Refuse the task = 3 sips.'],
  },
  custom: {
    players: '2+ players',
    needs: 'Your own cards (write them first)',
    steps: [
      ['✍️', 'Write cards under "Your own cards". Use {p} and {p2} for player names.'],
      ['🃏', 'Play them like a normal card game.'],
    ],
    drinks: ['Your cards, your rules.'],
  },
};

const NO: Record<ModeId, GameRules> = {
  snus: {
    players: '3+ spillere i en ring',
    needs: 'Noe å kaste: en snusboks, en lighter eller en kork',
    steps: [
      ['🗣️', 'Den som har boksen, leser spørsmålet høyt.'],
      ['🫳', 'Kast (eller gi) boksen til den som passer best til spørsmålet.'],
      ['👆', 'Trykk på hvem som fikk boksen i appen — slurkene telles automatisk.'],
      ['🔁', 'Den nye som har boksen, leser neste spørsmål.'],
    ],
    drinks: [
      'Mottakeren: 2 slurker. De to ved siden av: 1 slurk hver.',
      'Kastes boksen rett tilbake til den som kastet til deg? Begge chugger!',
      'Hvert 10. spørsmål skåler alle: spørsmål 10 = 1 slurk, 20 = 2 slurker …',
      'Åpner boksen seg og snusen detter ut, bestemmer gruppa hvem som tømmer glasset.',
    ],
    tip: 'Legg inn spillerne i den rekkefølgen dere sitter, så vet appen hvem som er naboer.',
  },
  mix: {
    players: '2+ spillere',
    needs: 'Ingenting',
    steps: [
      ['📱', 'Legg mobilen midt på bordet eller send den rundt.'],
      ['🗣️', 'Les hvert kort høyt og gjør det som står.'],
      ['🎲', 'Kortene blander alle spillene: spørsmål, avstemninger, utfordringer og regler.'],
      ['📜', 'Nye regler blir stående på skjermen til de byttes ut.'],
    ],
    drinks: ['Hvert kort sier hvem som drikker og hvor mye.', 'Bryter du en aktiv regel = 1 slurk.'],
  },
  'drink-if': {
    players: '2+ spillere',
    needs: 'Ingenting',
    steps: [
      ['🗣️', 'Les kortet høyt.'],
      ['🍻', 'Alle det gjelder, drikker.'],
      ['👉', 'Sveip eller trykk for neste kort.'],
    ],
    drinks: ['1 slurk til alle det gjelder.', 'Lov å lyve — men alle vet det.'],
  },
  never: {
    players: '3+ spillere',
    needs: 'Ingenting (eller 5 fingre hver)',
    steps: [
      ['🗣️', 'Les «Jeg har aldri …» høyt.'],
      ['🙋', 'Alle som HAR gjort det, drikker.'],
      ['✋', 'Valgfritt: alle holder opp 5 fingre og bøyer én hver gang. Første til 0 tømmer glasset.'],
    ],
    drinks: ['1 slurk hvis du har gjort det.', 'Forteller du historien? De andre bestemmer om du får dele ut 2 slurker.'],
  },
  'most-likely': {
    players: '3+ spillere',
    needs: 'Ingenting',
    steps: [
      ['🗣️', 'Les kortet høyt.'],
      ['3️⃣', 'Tell til tre sammen.'],
      ['👉', 'På tre peker alle på den som passer best.'],
    ],
    drinks: ['1 slurk for hver finger som peker på deg.', 'Pekte alle på deg? Tøm glasset!'],
  },
  wyr: {
    players: '3+ spillere',
    needs: 'Ingenting',
    steps: [
      ['🗣️', 'Les begge alternativene høyt.'],
      ['✌️', 'På tre viser alle 1 finger (første) eller 2 (andre).'],
      ['⚖️', 'Tell stemmene.'],
    ],
    drinks: ['Mindretallet drikker 2 slurker.', 'Uavgjort? Alle drikker 1 slurk.'],
  },
  'truth-dare': {
    players: '2+ spillere',
    needs: 'Ingenting',
    steps: [
      ['🔄', 'Appen velger hvem sin tur det er.'],
      ['🤫', 'Velg sannhet eller 😈 utfordring.'],
      ['✅', 'Svar ærlig eller gjør utfordringen.'],
      ['🚫', 'Nekter du? Trykk «Nekter» så telles slurkene.'],
    ],
    drinks: ['Nekter = 3 slurker.', 'Tatt i å lyve = 3 slurker.'],
  },
  b2b: {
    players: '3+ spillere',
    needs: 'To stoler',
    steps: [
      ['🪑', 'De to på kortet sitter rygg mot rygg så de ikke ser hverandre.'],
      ['🗣️', 'Noen leser spørsmålet høyt.'],
      ['🙋', 'Begge rekker opp hånda hvis de tror svaret er seg selv.'],
      ['🔄', 'Nytt par hvert 4. spørsmål.'],
    ],
    drinks: ['Begge (eller ingen) rakk opp hånda? Begge drikker 1 slurk.', 'Bare én rakk opp hånda? Alle andre drikker 1 slurk.'],
  },
  'hot-seat': {
    players: '2+ spillere',
    needs: 'Ingenting',
    steps: [
      ['🔥', 'Én spiller sitter i den varme stolen.'],
      ['⏱️', 'Start 30-sekunders-klokka.'],
      ['🗣️', 'De andre leser alle seks spørsmålene fort. Svar uten å tenke!'],
    ],
    drinks: ['Nøler, hopper over eller går tom for tid = 1 slurk per spørsmål.'],
  },
  bomb: {
    players: '3+ spillere',
    needs: 'Ingenting',
    steps: [
      ['🧠', 'Les kategorien.'],
      ['🔥', 'Tenn lunta. Ingen vet når den smeller.'],
      ['📱', 'Si noe i kategorien og send mobilen videre — fort!'],
      ['💥', 'BOOM! Trykk på hvem som holdt mobilen.'],
    ],
    drinks: ['Holder du mobilen når den smeller = 3 slurker.', 'Gjentar du noe som allerede er sagt = 1 slurk.'],
  },
  kings: {
    players: '3+ spillere',
    needs: 'Et tomt glass i midten (kongens beger) — med ekte kort legger dere dem i en hel ring rundt det',
    steps: [
      ['🃏', 'Trekk et kort fra ringen hver etter tur.'],
      ['📖', 'Hvert kort har en regel — appen viser den.'],
      ['👑', 'Trekker du en konge? Hell litt av drikken din i kongens beger.'],
      ['⭕', 'Bryter du ringen (det blir et hull mellom kortene), drikker du kongens beger. Trykk «Jeg brøt ringen».'],
    ],
    drinks: ['Den som trekker den 4. kongen, drikker kongens beger.', 'Den som bryter ringen, drikker kongens beger.', 'Hvert kort sier hvem som drikker.'],
  },
  bus: {
    players: '1+ spillere, én om gangen',
    needs: 'Ingenting',
    steps: [
      ['🃏', 'Appen legger ut en pyramide med kort opp ned: 5 rader.'],
      ['👆', 'Snu ett kort i hver rad, nedenfra og opp.'],
      ['🤴', 'Bildekort (J, Q, K, A)? Drikk og start på nytt nederst.'],
      ['🏁', 'Kommer du gjennom alle 5 radene, er du av bussen. Neste spiller!'],
    ],
    drinks: ['Nederste rad = 1 slurk, neste = 2 … øverste = 5 slurker.', 'Slurkene telles automatisk.'],
  },
  horse: {
    players: '2+ spillere',
    needs: 'Ingenting',
    steps: [
      ['🐎', 'Alle satser på en hest: ♠ ♥ ♦ eller ♣. Trykk på en spiller for å bytte hest.'],
      ['🃏', 'Start løpet. Hvert kort som trekkes, flytter hesten i samme sort ett steg.'],
      ['🏁', 'Første hest over målstreken vinner.'],
    ],
    drinks: ['Taperne drikker 1 slurk per steg hesten deres lå bak (maks 5).', 'De som satset på vinneren, deler ut 5 slurker sammen.'],
  },
  dice: {
    players: '3+ spillere i en ring',
    needs: 'Ingenting — appen kaster to terninger',
    steps: [
      ['🎲', 'Kast terningene. Fortsett å kaste så lenge noe skjer.'],
      ['😶', 'Skjedde ingenting? Send videre til neste.'],
      ['3️⃣', 'Den første som slår en 3-er, blir Tre-mannen.'],
    ],
    drinks: [
      'Sum 7: spilleren til venstre drikker.',
      'Sum 11: spilleren til høyre drikker.',
      'Hver 3-er: Tre-mannen drikker 1 slurk per 3-er.',
      'Like terninger: del ut like mange slurker som én terning viser.',
      'Sum 9: alle skåler!',
    ],
  },
  'higher-lower': {
    players: '1+ spillere',
    needs: 'Ingenting',
    steps: [
      ['🃏', 'Se på kortet.'],
      ['⬆️', 'Gjett om neste kort er høyere eller lavere.'],
      ['🔁', 'Riktig? Fortsett, eller send til neste spiller.'],
    ],
    drinks: ['Feil = like mange slurker som rekken din (minst 1).', 'Samme kort = alle drikker 1.'],
  },
  spin: {
    players: '2+ spillere',
    needs: 'Ingenting',
    steps: [
      ['🍾', 'Trykk spinn — flaska velger noen.'],
      ['🎯', 'De får en utfordring.'],
    ],
    drinks: ['Nekter du oppgaven = 3 slurker.'],
  },
  custom: {
    players: '2+ spillere',
    needs: 'Egne kort (skriv dem først)',
    steps: [
      ['✍️', 'Skriv kort under «Egne kort». Bruk {p} og {p2} for spillernavn.'],
      ['🃏', 'Spill dem som et vanlig kortspill.'],
    ],
    drinks: ['Deres kort, deres regler.'],
  },
};

const CLASSICS_EN: ClassicGame[] = [
  {
    id: 'beerpong', emoji: '🏓', name: 'Beer Pong', players: '2 teams', needs: '20 cups, 2 ping pong balls, a long table',
    steps: [['🔺', 'Each team sets up 10 cups in a triangle at its end of the table, filled a little.'], ['🏓', 'Take turns throwing a ball at the other team’s cups.'], ['🏆', 'First team to clear all the other team’s cups wins.']],
    drinks: ['Ball lands in a cup: the other team drinks it and removes the cup.', 'Losing team finishes the remaining cups.'],
  },
  {
    id: 'flipcup', emoji: '🥤', name: 'Flip Cup', players: '2 teams in a row', needs: 'One plastic cup per player',
    steps: [['🥤', 'Everyone has a cup with a little drink in it.'], ['🍺', 'The first player on each team drinks, puts the cup on the table edge and flips it with one finger until it lands upside down.'], ['➡️', 'Then the next player goes. Relay race!']],
    drinks: ['Losing team takes 2 sips each.'],
  },
  {
    id: 'thumb', emoji: '👍', name: 'The Thumb Game', players: 'Everyone, all night', needs: 'A table',
    steps: [['👍', 'At any time, someone quietly puts their thumb on the table edge.'], ['👀', 'Everyone who notices does the same.'], ['⏱️', 'The loser can start the next round after 10 minutes.']],
    drinks: ['Last one to notice finishes their drink (or takes 5 sips).'],
  },
  {
    id: 'president', emoji: '🕶️', name: 'Take Cover, President!', players: 'Everyone, all night', needs: 'Nothing',
    steps: [['☝️', 'Someone quietly puts a finger to their ear like a security agent.'], ['👀', 'Everyone who notices copies.'], ['🛡️', 'When only one is left, everyone shouts "Take cover, President!" and dives to the floor.']],
    drinks: ['The surprised president takes 5 sips.'],
  },
  {
    id: 'thunderstruck', emoji: '⚡', name: 'Thunderstruck', players: 'A circle', needs: 'Thunderstruck by AC/DC',
    steps: [['🎵', 'Play the song. The first person starts drinking at the first "thunder".'], ['⚡', 'At every "thunder", the drinking passes to the next person.']],
    drinks: ['You drink until the next "thunder". It gets fast!'],
  },
  {
    id: 'rattlin', emoji: '🎻', name: 'Rattlin’ Bog', players: 'A circle', needs: 'The Irish folk song "Rattlin’ Bog"',
    steps: [['🎵', 'Play the song. One person drinks during each verse.'], ['👏', 'The others sing along and clap.'], ['➡️', 'Next verse, next person. The verses get longer!']],
    drinks: ['Drink through your whole verse.'],
  },
  {
    id: 'buzz', emoji: '🐝', name: 'Buzz', players: 'A circle', needs: 'Nothing',
    steps: [['🔢', 'Count upwards around the circle: 1, 2, 3 …'], ['🐝', 'Say "Buzz" instead of any number with a 7 or that is in the 7 times table.'], ['🔁', 'Start again from 1 after a mistake.']],
    drinks: ['Wrong number or too slow = 2 sips.'],
  },
  {
    id: 'twentyone', emoji: '2️⃣1️⃣', name: '21', players: 'A circle', needs: 'Nothing',
    steps: [['🔢', 'Count to 21 around the circle. Each person says 1, 2 or 3 numbers.'], ['✍️', 'Whoever says 21 makes a new rule, e.g. "say quack instead of 7".'], ['🔁', 'Start again. The rules pile up!']],
    drinks: ['Break a rule or say a wrong number = 2 sips.'],
  },
  {
    id: 'coin', emoji: '🪙', name: 'Cardboard Coin', players: '3+', needs: 'A big piece of cardboard, a coin and a pen',
    steps: [['🪙', 'Take turns flicking a coin onto the cardboard.'], ['✍️', 'Lands on an empty space? Draw a circle there and write a task or a number of sips.'], ['🎯', 'Lands in a circle? Do what it says.']],
    drinks: ['Miss the cardboard = max sips (agree on max 4–5).'],
  },
  {
    id: 'icing', emoji: '🧊', name: 'Icing', players: 'Everyone, all night', needs: 'A bottle of Smirnoff Ice (or similar)',
    steps: [['🙈', 'Hide a bottle where a friend will find it.'], ['🤥', 'Trick them into finding it.']],
    drinks: ['Find the bottle? Drink it — on one knee.'],
  },
];

const CLASSICS_NO: ClassicGame[] = [
  {
    id: 'beerpong', emoji: '🏓', name: 'Beerpong', players: '2 lag', needs: '20 kopper, 2 pingpongballer, et langt bord',
    steps: [['🔺', 'Hvert lag setter opp 10 kopper i en trekant på sin ende av bordet, med litt drikke i.'], ['🏓', 'Ta tur til å kaste ballen mot det andre lagets kopper.'], ['🏆', 'Laget som først fjerner alle motstanderens kopper, vinner.']],
    drinks: ['Treffer ballen en kopp: motstanderlaget drikker den og fjerner koppen.', 'Taperlaget drikker resten av koppene.'],
  },
  {
    id: 'flipcup', emoji: '🥤', name: 'Flip Cup', players: '2 lag på rekke', needs: 'En plastkopp per spiller',
    steps: [['🥤', 'Alle har en kopp med litt drikke i.'], ['🍺', 'Første på hvert lag drikker, setter koppen på bordkanten og vipper den med én finger til den lander opp ned.'], ['➡️', 'Så er det nestemann. Stafett!']],
    drinks: ['Taperlaget tar 2 slurker hver.'],
  },
  {
    id: 'thumb', emoji: '👍', name: 'Tommelen', players: 'Alle, hele kvelden', needs: 'Et bord',
    steps: [['👍', 'Når som helst legger noen diskré tommelen på bordkanten.'], ['👀', 'Alle som legger merke til det, gjør det samme.'], ['⏱️', 'Taperen kan starte neste runde etter 10 minutter.']],
    drinks: ['Sistemann tømmer glasset (eller tar 5 slurker).'],
  },
  {
    id: 'president', emoji: '🕶️', name: 'Søk dekning, president!', players: 'Alle, hele kvelden', needs: 'Ingenting',
    steps: [['☝️', 'Noen legger diskré en finger mot øret som en sikkerhetsagent.'], ['👀', 'Alle som legger merke til det, gjør det samme.'], ['🛡️', 'Når bare én er igjen, roper alle «Søk dekning, president!» og kaster seg ned.']],
    drinks: ['Den overraskede presidenten tar 5 slurker.'],
  },
  {
    id: 'thunderstruck', emoji: '⚡', name: 'Thunderstruck', players: 'En ring', needs: '«Thunderstruck» av AC/DC',
    steps: [['🎵', 'Spill sangen. Førstemann begynner å drikke ved første «thunder».'], ['⚡', 'Ved hver «thunder» går drikkingen videre til neste.']],
    drinks: ['Du drikker til neste «thunder». Det går fort!'],
  },
  {
    id: 'rattlin', emoji: '🎻', name: 'Rattlin’ Bog', players: 'En ring', needs: 'Den irske folkesangen «Rattlin’ Bog»',
    steps: [['🎵', 'Spill sangen. Én person drikker under hvert vers.'], ['👏', 'De andre synger med og klapper.'], ['➡️', 'Nytt vers, ny person. Versene blir lengre!']],
    drinks: ['Drikk gjennom hele verset ditt.'],
  },
  {
    id: 'buzz', emoji: '🐝', name: 'Buzz', players: 'En ring', needs: 'Ingenting',
    steps: [['🔢', 'Tell oppover rundt ringen: 1, 2, 3 …'], ['🐝', 'Si «Buzz» i stedet for tall med 7 i eller som er i 7-gangen.'], ['🔁', 'Start på 1 igjen etter en feil.']],
    drinks: ['Feil tall eller for treg = 2 slurker.'],
  },
  {
    id: 'twentyone', emoji: '2️⃣1️⃣', name: '21', players: 'En ring', needs: 'Ingenting',
    steps: [['🔢', 'Tell til 21 rundt ringen. Hver sier 1, 2 eller 3 tall.'], ['✍️', 'Den som sier 21, lager en ny regel, f.eks. «si kvakk i stedet for 7».'], ['🔁', 'Start på nytt. Reglene hoper seg opp!']],
    drinks: ['Bryter du en regel eller sier feil tall = 2 slurker.'],
  },
  {
    id: 'coin', emoji: '🪙', name: 'Cardboard Coin', players: '3+', needs: 'En stor papp-plate, en mynt og en penn',
    steps: [['🪙', 'Ta tur til å flippe en mynt opp på pappen.'], ['✍️', 'Lander den på et tomt felt? Tegn en sirkel og skriv en oppgave eller antall slurker.'], ['🎯', 'Lander den i en sirkel? Gjør det som står.']],
    drinks: ['Bommer du på pappen = maks slurker (avtal maks 4–5).'],
  },
  {
    id: 'icing', emoji: '🧊', name: 'Icing', players: 'Alle, hele kvelden', needs: 'En flaske Smirnoff Ice (eller lignende)',
    steps: [['🙈', 'Gjem en flaske der en venn kommer til å finne den.'], ['🤥', 'Lur dem til å finne den.']],
    drinks: ['Finner du flaska? Drikk den — på ett kne.'],
  },
];

export const RULES: Record<Lang, Record<ModeId, GameRules>> = { en: EN, no: NO };
export const CLASSICS: Record<Lang, ClassicGame[]> = { en: CLASSICS_EN, no: CLASSICS_NO };
