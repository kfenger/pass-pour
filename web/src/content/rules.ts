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
  /** card-by-card rules (Ring of Fire): [card, title, what happens] */
  cards?: [string, string, string][];
  /** extra explained sections, e.g. "avoid arguments" */
  more?: { title: string; items: string[] }[];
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
    players: '3+ players, clockwise',
    needs: 'A big glass in the middle (the King’s Cup). With real cards: an ordinary 52-card deck, face down in a tight, unbroken ring around the glass.',
    steps: [
      ['🃏', 'Take turns clockwise: draw one card from the ring, show it to everyone and do what it says.'],
      ['🍺', 'Drink after the card’s action is done, before the next player draws.'],
      ['⭕', 'Leave a gap so two cards no longer touch = you broke the ring: 1–3 sips (set before you start).'],
      ['👑', 'Kings 1–3: pour a splash of your drink into the King’s Cup. The 4th King drinks the whole cup — game over.'],
    ],
    drinks: [
      'A Waterfall · 2 You (point at someone) · 3 Me · 4 Floor (or: girls drink) · 5 Thumb Master · 6 Guys drink · 7 Heaven',
      '8 Mate (drinks when you drink, until the next 8) · 9 Rhyme · 10 Categories · J Make a rule · Q Question Master (until the next Queen) · K King’s Cup',
      'The app tracks the Thumb Master, Question Master, mates and rules, and counts every sip.',
    ],
    tip: 'No toilet without a “toilet card” (agree on one — e.g. the 4 or 5). Keep the cup safe: don’t mix milky drinks with sour or spirits — or let the 4th King chug their own glass instead.',
    cards: [
      ['A', 'Waterfall', 'Everyone puts their glass to their mouth and starts drinking at the same time. The one who drew the Ace may stop whenever they like. The person to their left can’t stop before the drawer has stopped — and so on all the way round the table.'],
      ['2', 'You', 'Point at any player — they take a sip. (House rule: some play that a 2 can be split into two single sips for two people.)'],
      ['3', 'Me', 'You who drew the card take one sip.'],
      ['4', 'Floor / Girls', 'Variant A (Floor): everyone puts a hand on the floor (or on the table if you sit at a high table) — the last one drinks. Variant B (Girls): all the girls at the table drink. Agree on the variant before you start.'],
      ['5', 'Thumb Master', 'You are Thumb Master until the next 5 is drawn. At any time (even in the middle of someone else’s turn) you can quietly put your thumb on the edge of the table. Everyone who sees it must do the same — the last one drinks. Use it as often as you like until the next 5.'],
      ['6', 'Guys', 'All the guys at the table drink.'],
      ['7', 'Heaven', 'Everyone reaches one hand straight up the moment the card is shown. The last one drinks.'],
      ['8', 'Mate', 'Pick a “mate”. Every time you drink, your mate drinks the same — and the other way round (not for drinks from their own mate chain, unless you agree on chain reactions). Lasts until the next 8, or the rest of the game.'],
      ['9', 'Rhyme', 'Say a word (e.g. “chair”). Going clockwise, everyone says a new word that rhymes, without hesitating too long (max 3–5 seconds) or repeating a word. The first to fail drinks.'],
      ['10', 'Categories', 'Pick a category (e.g. car brands, cities or beers) and give the first example. Going clockwise until someone repeats a word, says something wrong or hesitates too long. The loser drinks.'],
      ['J', 'Make a rule', 'Invent a new rule that applies to everyone for the rest of the game. Whoever breaks it takes a penalty sip every time. Examples: no saying “yes”/“no”, no swearing, always drink with your left hand, or take an invisible “little man” off the rim of your glass before you drink.'],
      ['Q', 'Question Master', 'You are Question Master until the next Queen. If you ask someone a direct question and they answer with anything but a new question back (e.g. “What do you mean?”), they drink. (A popular counter: “F*** you, Question Master”.)'],
      ['K', 'King’s Cup', '1st, 2nd and 3rd King: pour a splash of your own drink into the glass in the middle. 4th King: the one who draws the last King drinks the whole middle glass — the game is over.'],
    ],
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
  spin: {
    players: '2+ players',
    needs: 'Nothing',
    steps: [
      ['🍾', 'Tap spin — the bottle picks someone.'],
      ['🎯', 'They get a dare or a challenge.'],
    ],
    drinks: ['Refuse the task = 3 sips.'],
  },
  'higher-lower': {
    players: '2+ players in a circle',
    needs: 'Nothing — the app is the dealer (a standard deck, no jokers)',
    steps: [
      ['🃏', 'The dealer puts one card face up. 2 is the lowest card, Ace the highest.'],
      ['⬆️', 'It’s your turn: predict whether the next card is higher (Up) or lower (Down).'],
      ['🂠', 'The next card is placed on top of the pile.'],
      ['✅', 'Right? You’re safe — the next player predicts against the new top card.'],
      ['🍺', 'Wrong? Drink one sip per card in the pile. The pile is cleared and a new starting card is dealt.'],
    ],
    drinks: [
      'A miss costs as many sips as there are cards in the pile (the new card included).',
      'Same value as the card before counts as a miss (double sips if you turned that on).',
      'Example: 5 → Up → 9 (safe, 2 cards). Down → Jack = miss, 3 cards → 3 sips.',
    ],
  },
  opus: {
    players: '3+ players in a circle',
    needs: 'A phone with the volume up — the app plays the real “Opus” by Eric Prydz from YouTube (or its own offline track, or your own speaker). 1 die up to 6 players, 2 dice for bigger groups (the app can be the dice).',
    steps: [
      ['🎵', 'Tap ▶ on the video (or “Start the music”) — the game starts the moment Opus starts.'],
      ['🎲', 'Roll until you get a 6 — every throw tumbles for a couple of seconds, so no spamming …'],
      ['👈', '… then pass the die to the player on your left, who starts rolling at once.'],
      ['⚡', 'As the song builds, roll and pass faster and faster.'],
      ['💥', 'Holding a die when the main drop hits? You lose.'],
    ],
    drinks: [
      'Holding a die at the drop = the agreed penalty (set it before you start).',
      'A 6 on your very first roll: you choose who gets the die.',
      'Ending up with both dice at once: 1 sip right away.',
    ],
    tip: 'With the built-in track the drop always hits exactly on time. Playing the real song? The drop differs between versions — set it before you start, or let the host tap “Drop!” the moment it hits.',
  },
  'jul-mix': {
    players: '2+ players',
    needs: 'Christmas spirit',
    steps: [
      ['🎄', 'Read each card out loud — Christmas challenges, questions and votes.'],
      ['🎅', 'Santa: one player becomes Santa for a while. When a Santa card comes up, Santa hands out a penalty.'],
      ['🎁', 'Win a challenge and you may get a gift to keep and use later.'],
      ['🌀', 'Christmas chaos: now and then something happens to everyone at once.'],
    ],
    drinks: [
      'Fail a challenge = 2 sips (counted when you tap “Failed”).',
      'Gifts: remove a penalty, give a penalty, skip a turn, or force someone to take a challenge.',
      'Santa’s penalty = 2 sips to a player Santa picks.',
    ],
  },
  'jul-quiz': {
    players: '2+ players',
    needs: 'Nothing',
    steps: [
      ['❓', 'The player whose turn it is answers the Christmas question.'],
      ['👀', 'Tap to reveal the answer.'],
      ['✅', 'Tap whether they were right.'],
    ],
    drinks: ['Wrong answer = 2 sips.', 'Right answer = give out 1 sip.'],
  },
  'jul-never': {
    players: '2+ players',
    needs: 'Nothing',
    steps: [
      ['🗣️', 'Read “Never have I ever …” out loud.'],
      ['🙋', 'Everyone who HAS done it drinks.'],
    ],
    drinks: ['1 sip if you have done it.'],
  },
  'jul-likely': {
    players: '3+ players',
    needs: 'Nothing',
    steps: [
      ['🗣️', 'Read the card out loud.'],
      ['3️⃣', 'Count to three.'],
      ['👉', 'Everyone points at who fits best.'],
    ],
    drinks: ['1 sip for every finger pointing at you.'],
  },
  horse: {
    players: '1+ players — best together, each on their own phone',
    needs: 'Nothing — chips are virtual',
    steps: [
      ['🐎', 'Pick a horse (♠ ♥ ♦ ♣) and how many chips to bet.'],
      ['🏁', 'The host starts the race. Every card drawn moves the horse of that suit one step.'],
      ['🏆', 'The first horse past the finish line wins.'],
    ],
    drinks: ['A winning horse pays 4× your stake.', 'Bets on the other horses are lost.'],
  },
  'c-roulette': {
    players: '1+ players — everyone bets at the same time on their own phone',
    needs: 'Nothing — chips are virtual',
    steps: [
      ['🪙', 'Pick a chip size and tap where to bet: a number, red/black, odd/even, 1–18/19–36 or a dozen.'],
      ['✅', 'Tap “I’m ready” on your phone. When everyone is ready, the wheel spins by itself (European, one zero). On one phone, just tap Spin.'],
      ['💰', 'Winning bets are paid out straight away.'],
    ],
    drinks: ['Number: pays 35:1.', 'Dozen: pays 2:1.', 'Red/black, odd/even, 1–18/19–36: pays 1:1.', '0 loses every bet except a bet on 0.'],
  },
  'c-blackjack': {
    players: '1–7 players against the dealer (the app)',
    needs: 'Nothing — chips are virtual',
    steps: [
      ['🪙', 'Everyone places a bet on their own phone, then the host deals.'],
      ['🂡', 'Get closer to 21 than the dealer without going over. Picture cards are 10, an Ace is 1 or 11.'],
      ['👆', 'On your turn: Hit (another card), Stand, or Double (double the bet, exactly one more card).'],
      ['🤵', 'The dealer draws until 17 or more.'],
    ],
    drinks: ['Win: paid 1:1.', 'Blackjack (Ace + 10-card): paid 3:2.', 'Same total as the dealer: you get your bet back.', 'Over 21 or under the dealer: you lose your bet.'],
  },
  'c-poker': {
    players: '2–10 players, each on their own phone',
    needs: 'Nothing — chips are virtual',
    steps: [
      ['🂠', 'Everyone gets two secret cards — only you see yours, on your own phone.'],
      ['🪙', 'Blinds 10/20 start the pot. Betting goes around: fold, check, call or raise.'],
      ['🃏', 'Five shared cards come out in three steps: the flop (3), the turn (1) and the river (1).'],
      ['🏆', 'The best five-card hand at the showdown wins the pot — or the last player left when everyone else folds.'],
    ],
    drinks: [
      'Hands from best to worst: straight flush, four of a kind, full house, flush, straight, three of a kind, two pair, pair, high card.',
      'All-in players can only win what they put in; the rest goes to a side pot.',
    ],
  },
  'c-updown': {
    players: '1+ players',
    needs: 'Nothing — chips are virtual',
    steps: [
      ['🪙', 'Everyone starts with 1,000 chips.'],
      ['🎯', 'Place your bet, then guess if the next card is higher or lower (2 lowest, Ace highest).'],
      ['💰', 'Win and you can take the chips — or risk them on Double or Nothing.'],
    ],
    drinks: ['Right = win your bet. Wrong or same card = lose your bet.', 'Casino events can pop up: Jackpot, Double Down, Lucky Seven, Bust and House Rules.'],
  },
  'c-highcard': {
    players: '2+ players',
    needs: 'Nothing — chips are virtual',
    steps: [
      ['🪙', 'Everyone pays the ante into the pot.'],
      ['🃏', 'Everyone gets one card.'],
      ['👑', 'The highest card takes the whole pot. A tie splits it.'],
    ],
    drinks: ['Ace is high, 2 is low.'],
  },
  'c-redblack': {
    players: '1+ players',
    needs: 'Nothing — chips are virtual',
    steps: [
      ['🪙', 'Place your bet.'],
      ['🟥', 'Pick red or black.'],
      ['💰', 'Right colour doubles your bet — then take it or go Double or Nothing.'],
    ],
    drinks: ['Right = win your bet. Wrong = lose your bet.'],
  },
  'c-oddeven': {
    players: '1+ players',
    needs: 'Nothing — chips are virtual',
    steps: [
      ['🪙', 'Place your bet.'],
      ['🎲', 'Pick odd or even, then two dice are rolled.'],
      ['💰', 'Right guess wins your bet. A total of 7 is Lucky Seven: triple payout!'],
    ],
    drinks: ['Right = win your bet. Wrong = lose your bet.'],
  },
  custom: {
    players: '2+ players in a group, each on their own phone',
    needs: 'A group (create or join a room)',
    steps: [
      ['📡', 'Create a room and let everyone join with the code.'],
      ['✍️', 'In the lobby, everyone writes cards in secret on their own phone — dares, questions, “drink if…”. Nobody can see who wrote what.'],
      ['🃏', 'The host picks “Own cards” and starts. The cards come up shuffled, completely anonymous.'],
    ],
    drinks: ['The cards decide — your cards, your rules.'],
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
      ['🌰', 'Velg nøtt (en utfordring du må gjøre) eller 🤫 sannhet.'],
      ['✅', 'Svar ærlig, eller knekk nøtta og gjør utfordringen.'],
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
    players: '3+ spillere, med klokka',
    needs: 'Et stort glass i midten (kongens beger). Med ekte kort: en vanlig kortstokk (52 kort), med bildesiden ned i en tett, sammenhengende ring rundt glasset.',
    steps: [
      ['🃏', 'Med klokka: trekk ett kort fra ringen, vis det til alle og gjør det kortet sier.'],
      ['🍺', 'Man drikker etter at kortets handling er ferdig, før neste spiller trekker.'],
      ['⭕', 'Blir det et gap så to kort ikke lenger berører hverandre, har du brutt ringen: 1–3 slurker (avtal før dere starter).'],
      ['👑', 'Konge 1–3: hell en skvett av drikken din i midtglasset. Den 4. kongen drikker hele glasset — spillet er over.'],
    ],
    drinks: [
      'Ess Fossefall · 2 Deg (pek på noen) · 3 Meg · 4 Gulv (eller: jentene drikker) · 5 Tommelmester · 6 Gutter drikker · 7 Himmel',
      '8 Drikkepartner (drikker når du drikker, til neste 8-er) · 9 Rim · 10 Kategori · Knekt Lag en regel · Dame Question Master (til neste dame) · Konge Kongens beger',
      'Appen holder styr på tommelmester, question master, partnere og regler, og teller alle slurkene.',
    ],
    tip: 'Ingen dobesøk uten «do-kort» (avtal hvilket, f.eks. 4 eller 5) — ellers straffeslurk. Trygt midtglass: ikke bland melkedrinker med surt eller sprit — eller la den 4. kongen chugge sitt eget glass i stedet.',
    cards: [
      ['A', 'Fossefall (Waterfall)', 'Alle setter glasset til munnen og begynner å drikke samtidig. Den som trakk esset kan stoppe når hen vil. Personen til venstre kan ikke stoppe før trekkeren har stoppet, og slik fortsetter det rundt hele bordet.'],
      ['2', 'Deg (You)', 'Pek på én valgfri spiller som må ta en slurk. (Husregel: noen spiller med at 2 kan deles ut som to enkelt-slurker til to personer.)'],
      ['3', 'Meg (Me)', 'Du som trakk kortet tar én slurk.'],
      ['4', 'Gulv / Jenter', 'Variant A (Floor): alle må ta hånden i gulvet (eller på bordplata hvis dere sitter ved høyt bord) — sistemann drikker. Variant B (Jenter): alle jentene rundt bordet drikker. Avtal variant før dere starter.'],
      ['5', 'Tommelmester (Thumb Master)', 'Du er tommelmester helt til neste 5-er trekkes. Når som helst (også midt i andres tur) kan du legge tommelen diskré på bordkanten. Alle som ser det må gjøre det samme — sistemann drikker. Du kan bruke dette så mange ganger du vil før neste 5-er.'],
      ['6', 'Gutter (Dicks)', 'Alle guttene rundt bordet drikker.'],
      ['7', 'Himmel (Heaven)', 'Alle rekker én hånd rett i været med én gang kortet vises. Sistemann drikker.'],
      ['8', 'Drikkepartner (Mate)', 'Velg én person som blir din «mate». Hver gang du må drikke, må din mate drikke samme mengde — og omvendt (gjelder ikke hvis den andre drikker på grunn av en egen mate-kjede, med mindre dere avtaler kjedereaksjon). Gjelder til neste 8-er trekkes, eller resten av spillet.'],
      ['9', 'Rim (Rhyme)', 'Den som trakk kortet sier et ord (f.eks. «stol»). Med klokka må hver spiller si et nytt ord som rimer, uten å nøle for lenge (maks 3–5 sekunder) eller gjenta et ord. Første som feiler, drikker.'],
      ['10', 'Kategori (Categories)', 'Den som trakk kortet velger en kategori (f.eks. bilmerker, norske byer eller ølmerker) og sier første eksempel. Med klokka til noen gjentar et ord, sier noe feil eller nøler for lenge. Taperen drikker.'],
      ['J', 'Lag en regel (Make a rule)', 'Finn på en ny regel som gjelder for alle resten av spillet. Den som bryter regelen tar en straffeslurk hver gang. Eksempler: forbudt å si «ja»/«nei», forbudt å banne, man må alltid drikke med venstre hånd, eller man må ta av en usynlig «lillemann» fra kanten av glasset før man drikker.'],
      ['Q', 'Question Master', 'Du er Question Master til neste dame trekkes. Stiller du noen et direkte spørsmål og de svarer med noe annet enn et nytt spørsmål tilbake (f.eks. «Hva mener du?»), må de drikke. (Et vanlig mottrekk er å svare «Fuck you, Question Master».)'],
      ['K', 'Kongens beger (King’s Cup)', '1., 2. og 3. konge: den som trekker heller en valgfri skvett av sin egen drikke opp i glasset i midten. 4. konge: den som trekker den siste kongen må drikke hele innholdet i midtglasset. Spillet er da slutt.'],
    ],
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
  spin: {
    players: '2+ spillere',
    needs: 'Ingenting',
    steps: [
      ['🍾', 'Trykk spinn — flaska velger noen.'],
      ['🎯', 'De får en utfordring.'],
    ],
    drinks: ['Nekter du oppgaven = 3 slurker.'],
  },
  'higher-lower': {
    players: '2+ spillere i en ring',
    needs: 'Ingenting — appen er dealer (en vanlig kortstokk uten jokere)',
    steps: [
      ['🃏', 'Dealeren legger ett kort med forsiden opp. 2 er lavest, ess er høyest.'],
      ['⬆️', 'Din tur: gjett om neste kort blir høyere (opp) eller lavere (ned).'],
      ['🂠', 'Neste kort legges oppå bunken.'],
      ['✅', 'Riktig? Du er trygg — neste spiller gjetter mot det nye øverste kortet.'],
      ['🍺', 'Feil? Drikk én slurk per kort i bunken. Bunken fjernes og et nytt startkort legges ut.'],
    ],
    drinks: [
      'Bommer du, drikker du like mange slurker som det er kort i bunken (det nye kortet medregnet).',
      'Samme verdi som kortet før teller som bom (dobbelt opp hvis dere har slått det på).',
      'Eksempel: 5 → opp → 9 (trygg, 2 kort). Ned → knekt = bom, 3 kort → 3 slurker.',
    ],
  },
  opus: {
    players: '3+ spillere i en ring',
    needs: 'En mobil med lyden på — appen spiller den ekte «Opus» av Eric Prydz fra YouTube (eller sitt eget spor uten nett, eller deres egen høyttaler). 1 terning opptil 6 spillere, 2 terninger for større grupper (appen kan være terningene).',
    steps: [
      ['🎵', 'Trykk ▶ på videoen (eller «Start musikken») — spillet starter i det Opus starter.'],
      ['🎲', 'Kast til du får 6 — hvert kast triller et par sekunder, så ingen spamming …'],
      ['👈', '… og send terningen til spilleren til venstre, som begynner å kaste med en gang.'],
      ['⚡', 'Når sangen bygger seg opp, kaster og sender dere fortere og fortere.'],
      ['💥', 'Holder du en terning når droppet kommer? Da taper du.'],
    ],
    drinks: [
      'Holder du en terning når droppet kommer = den avtalte straffen (velg den før dere starter).',
      'Får du 6 på aller første kast, velger du selv hvem som får terningen.',
      'Ender du opp med begge terningene samtidig: 1 slurk med en gang.',
    ],
    tip: 'Med det innebygde sporet treffer droppet alltid presist. Spiller dere den ekte sangen? Droppet kommer på ulike tidspunkt i ulike versjoner — still det inn før dere starter, eller la verten trykke «Drop!» akkurat når det kommer.',
  },
  'jul-mix': {
    players: '2+ spillere',
    needs: 'Julestemning',
    steps: [
      ['🎄', 'Les hvert kort høyt — juleutfordringer, spørsmål og avstemninger.'],
      ['🎅', 'Nissen: én spiller blir nisse en stund. Når et nissekort kommer, deler nissen ut en straff.'],
      ['🎁', 'Klarer du en utfordring, kan du få en gave du kan bruke senere.'],
      ['🌀', 'Julekaos: av og til skjer det noe med alle samtidig.'],
    ],
    drinks: [
      'Klarer du ikke utfordringen = 2 slurker (telles når dere trykker «Klarte ikke»).',
      'Gaver: fjern en straff, gi en straff, hopp over en tur, eller tving noen til å ta en utfordring.',
      'Nissens straff = 2 slurker til en spiller nissen velger.',
    ],
  },
  'jul-quiz': {
    players: '2+ spillere',
    needs: 'Ingenting',
    steps: [
      ['❓', 'Den som har tur, svarer på julespørsmålet.'],
      ['👀', 'Trykk for å vise svaret.'],
      ['✅', 'Trykk om svaret var riktig.'],
    ],
    drinks: ['Feil svar = 2 slurker.', 'Riktig svar = del ut 1 slurk.'],
  },
  'jul-never': {
    players: '2+ spillere',
    needs: 'Ingenting',
    steps: [
      ['🗣️', 'Les «Jeg har aldri …» høyt.'],
      ['🙋', 'Alle som HAR gjort det, drikker.'],
    ],
    drinks: ['1 slurk hvis du har gjort det.'],
  },
  'jul-likely': {
    players: '3+ spillere',
    needs: 'Ingenting',
    steps: [
      ['🗣️', 'Les kortet høyt.'],
      ['3️⃣', 'Tell til tre.'],
      ['👉', 'Alle peker på den som passer best.'],
    ],
    drinks: ['1 slurk for hver finger som peker på deg.'],
  },
  horse: {
    players: '1+ spillere — best sammen, hver på sin mobil',
    needs: 'Ingenting — sjetongene er virtuelle',
    steps: [
      ['🐎', 'Velg en hest (♠ ♥ ♦ ♣) og hvor mange sjetonger du satser.'],
      ['🏁', 'Verten starter løpet. Hvert kort som trekkes, flytter hesten i samme sort ett steg.'],
      ['🏆', 'Første hest over målstreken vinner.'],
    ],
    drinks: ['Vinnerhesten betaler 4× innsatsen.', 'Innsatser på de andre hestene er tapt.'],
  },
  'c-roulette': {
    players: '1+ spillere — alle satser samtidig på sin egen mobil',
    needs: 'Ingenting — sjetongene er virtuelle',
    steps: [
      ['🪙', 'Velg sjetongstørrelse og trykk der du vil satse: et tall, rødt/svart, odde/par, 1–18/19–36 eller et dusin.'],
      ['✅', 'Trykk «Jeg er klar» på mobilen din. Når alle er klare, spinner hjulet av seg selv (europeisk, én null). På én mobil trykker dere bare Spinn.'],
      ['💰', 'Vinnende innsatser betales ut med en gang.'],
    ],
    drinks: ['Tall: betaler 35:1.', 'Dusin: betaler 2:1.', 'Rødt/svart, odde/par, 1–18/19–36: betaler 1:1.', '0 taper alle innsatser unntatt innsats på 0.'],
  },
  'c-blackjack': {
    players: '1–7 spillere mot dealeren (appen)',
    needs: 'Ingenting — sjetongene er virtuelle',
    steps: [
      ['🪙', 'Alle satser på sin egen mobil, så deler verten ut.'],
      ['🂡', 'Kom nærmere 21 enn dealeren uten å gå over. Bildekort er 10, ess er 1 eller 11.'],
      ['👆', 'På din tur: Trekk (ett kort til), Stå, eller Doble (dobbel innsats, nøyaktig ett kort til).'],
      ['🤵', 'Dealeren trekker til 17 eller mer.'],
    ],
    drinks: ['Seier: betales 1:1.', 'Blackjack (ess + tierkort): betales 3:2.', 'Samme sum som dealeren: du får innsatsen tilbake.', 'Over 21 eller under dealeren: du taper innsatsen.'],
  },
  'c-poker': {
    players: '2–10 spillere, hver på sin mobil',
    needs: 'Ingenting — sjetongene er virtuelle',
    steps: [
      ['🂠', 'Alle får to hemmelige kort — bare du ser dine, på din egen mobil.'],
      ['🪙', 'Blinds 10/20 starter potten. Satsingen går rundt: kast, sjekk, syn eller høy.'],
      ['🃏', 'Fem felles kort kommer i tre steg: floppen (3), turn (1) og river (1).'],
      ['🏆', 'Beste femkortshånd på showdown vinner potten — eller sistemann igjen når alle andre har kastet.'],
    ],
    drinks: [
      'Hender fra best til dårligst: straight flush, fire like, hus, flush, straight, tre like, to par, par, høyeste kort.',
      'All in-spillere kan bare vinne det de selv har satset; resten går til en sidepott.',
    ],
  },
  'c-updown': {
    players: '1+ spillere',
    needs: 'Ingenting — sjetongene er virtuelle',
    steps: [
      ['🪙', 'Alle starter med 1000 sjetonger.'],
      ['🎯', 'Velg innsats, og gjett om neste kort er høyere eller lavere (2 lavest, ess høyest).'],
      ['💰', 'Vinner du, kan du ta gevinsten — eller risikere den på dobbelt eller ingenting.'],
    ],
    drinks: ['Riktig = vinn innsatsen. Feil eller samme kort = tap innsatsen.', 'Casinohendelser kan dukke opp: jackpot, dobbel innsats, lykkesyver, bust og husregler.'],
  },
  'c-highcard': {
    players: '2+ spillere',
    needs: 'Ingenting — sjetongene er virtuelle',
    steps: [
      ['🪙', 'Alle betaler inn i potten.'],
      ['🃏', 'Alle får ett kort.'],
      ['👑', 'Høyeste kort tar hele potten. Uavgjort deler potten.'],
    ],
    drinks: ['Ess er høyest, 2 er lavest.'],
  },
  'c-redblack': {
    players: '1+ spillere',
    needs: 'Ingenting — sjetongene er virtuelle',
    steps: [
      ['🪙', 'Velg innsats.'],
      ['🟥', 'Velg rødt eller svart.'],
      ['💰', 'Riktig farge dobler innsatsen — ta den eller gå for dobbelt eller ingenting.'],
    ],
    drinks: ['Riktig = vinn innsatsen. Feil = tap innsatsen.'],
  },
  'c-oddeven': {
    players: '1+ spillere',
    needs: 'Ingenting — sjetongene er virtuelle',
    steps: [
      ['🪙', 'Velg innsats.'],
      ['🎲', 'Velg oddetall eller partall, så kastes to terninger.'],
      ['💰', 'Riktig gjetning vinner innsatsen. Sum 7 er lykkesyver: tredobbel gevinst!'],
    ],
    drinks: ['Riktig = vinn innsatsen. Feil = tap innsatsen.'],
  },
  custom: {
    players: '2+ spillere i en gruppe, hver på sin mobil',
    needs: 'En gruppe (lag eller bli med i et rom)',
    steps: [
      ['📡', 'Lag et rom og la alle bli med med koden.'],
      ['✍️', 'I lobbyen skriver alle kort i hemmelighet på sin egen mobil — utfordringer, spørsmål, «drikk hvis…». Ingen kan se hvem som skrev hva.'],
      ['🃏', 'Verten velger «Egne kort» og starter. Kortene kommer i tilfeldig rekkefølge, helt anonymt.'],
    ],
    drinks: ['Kortene bestemmer — deres kort, deres regler.'],
  },
};

const CLASSICS_EN: ClassicGame[] = [
  {
    id: 'kings', emoji: '👑', name: 'Ring of Fire (King’s Cup)', players: '3+ players, clockwise', needs: 'An ordinary deck of cards (52, no jokers) and a big glass in the middle',
    steps: [
      ['🃏', 'Setup: shuffle and lay the cards face down in a tight, unbroken circle around the middle glass. Each card overlaps the next so the ring holds together.'],
      ['🔁', 'Turns: going clockwise, each player draws one card, shows it to everyone and does what it says (see every card below).'],
      ['⭕', 'Breaking the ring: if a gap appears so two cards no longer touch when you draw, you broke the ring. Penalty: usually 1–3 sips (agree beforehand).'],
      ['👑', 'The end: the game is over when the 4th King is drawn and the middle glass has been emptied.'],
    ],
    drinks: ['The card decides who drinks — every card is explained below.', 'You drink after the card’s action is finished, before the next player draws.', 'Breaking the ring: 1–3 sips (agree before you start).'],
    cards: [
      ['A', 'Waterfall', 'Everyone puts their glass to their mouth and starts drinking at the same time. The one who drew the Ace may stop whenever they like. The person to their left can’t stop before the drawer has stopped — and so on all the way round the table.'],
      ['2', 'You', 'Point at any player — they take a sip. (House rule: some play that a 2 can be split into two single sips for two people.)'],
      ['3', 'Me', 'You who drew the card take one sip.'],
      ['4', 'Floor / Girls', 'Variant A (Floor): everyone puts a hand on the floor (or on the table if you sit at a high table) — the last one drinks. Variant B (Girls): all the girls at the table drink. Agree on the variant before you start.'],
      ['5', 'Thumb Master', 'You are Thumb Master until the next 5 is drawn. At any time (even in the middle of someone else’s turn) you can quietly put your thumb on the edge of the table. Everyone who sees it must do the same — the last one drinks. Use it as often as you like until the next 5.'],
      ['6', 'Guys', 'All the guys at the table drink.'],
      ['7', 'Heaven', 'Everyone reaches one hand straight up the moment the card is shown. The last one drinks.'],
      ['8', 'Mate', 'Pick a “mate”. Every time you drink, your mate drinks the same — and the other way round (not for drinks from their own mate chain, unless you agree on chain reactions). Lasts until the next 8, or the rest of the game.'],
      ['9', 'Rhyme', 'Say a word (e.g. “chair”). Going clockwise, everyone says a new word that rhymes, without hesitating too long (max 3–5 seconds) or repeating a word. The first to fail drinks.'],
      ['10', 'Categories', 'Pick a category (e.g. car brands, cities or beers) and give the first example. Going clockwise until someone repeats a word, says something wrong or hesitates too long. The loser drinks.'],
      ['J', 'Make a rule', 'Invent a new rule that applies to everyone for the rest of the game. Whoever breaks it takes a penalty sip every time. Examples: no saying “yes”/“no”, no swearing, always drink with your left hand, or take an invisible “little man” off the rim of your glass before you drink.'],
      ['Q', 'Question Master', 'You are Question Master until the next Queen. If you ask someone a direct question and they answer with anything but a new question back (e.g. “What do you mean?”), they drink. (A popular counter: “F*** you, Question Master”.)'],
      ['K', 'King’s Cup', '1st, 2nd and 3rd King: pour a splash of your own drink into the glass in the middle. 4th King: the one who draws the last King drinks the whole middle glass — the game is over.'],
    ],
    more: [
      {
        title: 'Avoid arguments',
        items: [
          'When do you drink? After the card’s action is finished, before the next player draws.',
          'Toilet breaks: by default you can’t go to the toilet without a “toilet card” (some use the 4 or 5 for this). Go without permission and you take a penalty sip.',
          'Safety: use drinks that won’t curdle or be dangerous to mix in the middle glass (no milky drinks with sour or spirits) — or swap the 4th King rule for chugging your own glass instead.',
        ],
      },
    ],
  },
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
    id: 'icing', emoji: '🧊', name: 'Icing', players: 'Everyone, all night', needs: 'A bottle of Smirnoff Ice (or similar)',
    steps: [['🙈', 'Hide a bottle where a friend will find it.'], ['🤥', 'Trick them into finding it.']],
    drinks: ['Find the bottle? Drink it — on one knee.'],
  },
];

const CLASSICS_NO: ClassicGame[] = [
  {
    id: 'kings', emoji: '👑', name: 'Ring of Fire (King’s Cup)', players: '3+ spillere, med klokka', needs: 'En vanlig kortstokk (52 kort, uten jokere) og et stort glass i midten',
    steps: [
      ['🃏', 'Oppsett: stokk kortene og legg dem med bildesiden ned i en tett, sammenhengende sirkel rundt midtglasset. Hvert kort skal overlappe neste slik at ringen henger sammen.'],
      ['🔁', 'Tur: spillerne trekker ett kort hver etter tur med klokka, viser det til alle og utfører oppgaven (se alle kortene under).'],
      ['⭕', 'Bryte ringen: oppstår det et gap slik at to kort ikke lenger berører hverandre når du trekker, har du brutt ringen. Straffen er vanligvis 1–3 slurker (avtal på forhånd).'],
      ['👑', 'Slutt: spillet er over når den fjerde kongen trekkes og midtglasset er tømt.'],
    ],
    drinks: ['Kortet bestemmer hvem som drikker — alle kortene er forklart under.', 'Man drikker etter at kortets handling er ferdig, før neste spiller trekker.', 'Bryte ringen: 1–3 slurker (avtal før dere starter).'],
    cards: [
      ['A', 'Fossefall (Waterfall)', 'Alle setter glasset til munnen og begynner å drikke samtidig. Den som trakk esset kan stoppe når hen vil. Personen til venstre kan ikke stoppe før trekkeren har stoppet, og slik fortsetter det rundt hele bordet.'],
      ['2', 'Deg (You)', 'Pek på én valgfri spiller som må ta en slurk. (Husregel: noen spiller med at 2 kan deles ut som to enkelt-slurker til to personer.)'],
      ['3', 'Meg (Me)', 'Du som trakk kortet tar én slurk.'],
      ['4', 'Gulv / Jenter', 'Variant A (Floor): alle må ta hånden i gulvet (eller på bordplata hvis dere sitter ved høyt bord) — sistemann drikker. Variant B (Jenter): alle jentene rundt bordet drikker. Avtal variant før dere starter.'],
      ['5', 'Tommelmester (Thumb Master)', 'Du er tommelmester helt til neste 5-er trekkes. Når som helst (også midt i andres tur) kan du legge tommelen diskré på bordkanten. Alle som ser det må gjøre det samme — sistemann drikker. Du kan bruke dette så mange ganger du vil før neste 5-er.'],
      ['6', 'Gutter (Dicks)', 'Alle guttene rundt bordet drikker.'],
      ['7', 'Himmel (Heaven)', 'Alle rekker én hånd rett i været med én gang kortet vises. Sistemann drikker.'],
      ['8', 'Drikkepartner (Mate)', 'Velg én person som blir din «mate». Hver gang du må drikke, må din mate drikke samme mengde — og omvendt (gjelder ikke hvis den andre drikker på grunn av en egen mate-kjede, med mindre dere avtaler kjedereaksjon). Gjelder til neste 8-er trekkes, eller resten av spillet.'],
      ['9', 'Rim (Rhyme)', 'Den som trakk kortet sier et ord (f.eks. «stol»). Med klokka må hver spiller si et nytt ord som rimer, uten å nøle for lenge (maks 3–5 sekunder) eller gjenta et ord. Første som feiler, drikker.'],
      ['10', 'Kategori (Categories)', 'Den som trakk kortet velger en kategori (f.eks. bilmerker, norske byer eller ølmerker) og sier første eksempel. Med klokka til noen gjentar et ord, sier noe feil eller nøler for lenge. Taperen drikker.'],
      ['J', 'Lag en regel (Make a rule)', 'Finn på en ny regel som gjelder for alle resten av spillet. Den som bryter regelen tar en straffeslurk hver gang. Eksempler: forbudt å si «ja»/«nei», forbudt å banne, man må alltid drikke med venstre hånd, eller man må ta av en usynlig «lillemann» fra kanten av glasset før man drikker.'],
      ['Q', 'Question Master', 'Du er Question Master til neste dame trekkes. Stiller du noen et direkte spørsmål og de svarer med noe annet enn et nytt spørsmål tilbake (f.eks. «Hva mener du?»), må de drikke. (Et vanlig mottrekk er å svare «Fuck you, Question Master».)'],
      ['K', 'Kongens beger (King’s Cup)', '1., 2. og 3. konge: den som trekker heller en valgfri skvett av sin egen drikke opp i glasset i midten. 4. konge: den som trekker den siste kongen må drikke hele innholdet i midtglasset. Spillet er da slutt.'],
    ],
    more: [
      {
        title: 'Viktige presiseringer for å unngå krangling',
        items: [
          'Når drikker man? Man drikker etter at kortets handling er ferdig, før neste spiller trekker.',
          'Toalettpause: som standard er det ikke lov å gå på do uten et «do-kort» (noen bruker 4 eller 5 til dette). Går man uten lov, vanker det straffeslurk.',
          'Sikkerhet og trivsel: bruk helst drikke som ikke skiller seg eller blir farlig å blande i midtglasset (unngå melkebaserte drinker sammen med surt/sprit), eller bytt ut regelen for 4. konge med å chugge eget glass i stedet for midtglasset.',
        ],
      },
    ],
  },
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
    id: 'icing', emoji: '🧊', name: 'Icing', players: 'Alle, hele kvelden', needs: 'En flaske Smirnoff Ice (eller lignende)',
    steps: [['🙈', 'Gjem en flaske der en venn kommer til å finne den.'], ['🤥', 'Lur dem til å finne den.']],
    drinks: ['Finner du flaska? Drikk den — på ett kne.'],
  },
];

export const RULES: Record<Lang, Record<ModeId, GameRules>> = { en: EN, no: NO };
export const CLASSICS: Record<Lang, ClassicGame[]> = { en: CLASSICS_EN, no: CLASSICS_NO };
