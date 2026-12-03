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
  /** board game: every square explained: [emoji, name, what happens] */
  squares?: [string, string, string][];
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
      ['🔁', 'The one who got the box reads the next question — tap the card to go on. No scores, just play.'],
    ],
    drinks: [
      'Receiver: 2 sips. The two neighbours: 1 sip each.',
      'Thrown straight back to the person who threw it to you? Both chug!',
      'Every 10th question everyone toasts: question 10 = 1 sip, 20 = 2 sips …',
      'If the box opens and the snus falls out, the group decides who finishes their drink.',
    ],
    tip: 'You don’t need to add players — the app just gives you the questions.',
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
      ['🚫', 'Refuse? Tap “Refuse” — and drink 3.'],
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
      ['💥', 'BOOM! Whoever is holding the phone drinks. Tap for a new category.'],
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
    players: '2+ players',
    needs: 'Nothing',
    steps: [
      ['🍻', 'Everyone draws a card. The lowest card (Ace is lowest) takes the bus — all the cards stay on screen for a moment so everyone sees.'],
      ['🃏', 'The app lays out a pyramid of face-down cards: 5 rows.'],
      ['👆', 'Flip one card in each row, starting at the bottom.'],
      ['🤴', 'Face card (J, Q, K, A)? Drink and start again from the bottom.'],
      ['🏁', 'Get through all 5 rows to get off the bus. Next player!'],
    ],
    drinks: ['Bottom row = 1 sip, next = 2 … top row = 5 sips.', 'A tie for lowest? Those players draw again.'],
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
      ['🍾', 'The spinner taps Spin — the bottle points at someone (never the spinner).'],
      ['🃏', 'The one it points at gets a task: shots with someone, drinking buddies, toasts, sips to hand out …'],
      ['🍺', 'The penalty is shown under the task — won’t do it? Drink that instead.'],
      ['🔁', 'No buttons to press: the one the bottle picked just spins next.'],
    ],
    drinks: ['Won’t do the task = the penalty on the card (sips, a shot, or finish your glass).', 'Sips follow the 1x/2x/3x setting.'],
  },
  'higher-lower': {
    players: '2+ players in a circle',
    needs: 'Nothing — the app is the dealer',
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
    needs: '“Opus” by Eric Prydz and the sound on',
    steps: [
      ['🎵', 'Tap “Start the music” — the game starts the moment Opus starts. The drop comes at 3:44.'],
      ['🎲', 'Roll until you get a 6 — every throw tumbles for a couple of seconds, so no spamming …'],
      ['👈', '… then pass the die to the player on your left, who starts rolling at once.'],
      ['⚡', 'As the song builds, roll and pass faster and faster.'],
      ['💥', 'Holding a die when the main drop hits? You lose.'],
    ],
    drinks: [
      'Holding a die at the drop = the agreed penalty (set it before you start).',
      'A 6 on your very first roll: you choose who gets the die.',
    ],
    tip: 'One phone: pass the phone along with the die. In a group: the music plays on the host’s phone and everyone rolls on their own.',
  },
  'jul-mix': {
    players: '2+ players',
    needs: 'Christmas spirit',
    steps: [
      ['🎄', 'Read each card out loud — Christmas challenges, questions and votes.'],
      ['🎅', 'Santa: one player becomes Santa for a while. When a Santa card comes up, Santa hands out a penalty.'],
      ['🌀', 'Christmas chaos: now and then something happens to everyone at once.'],
    ],
    drinks: [
      'Fail a challenge = 2 sips.',
      'Santa’s penalty = 2 sips to a player Santa picks.',
    ],
  },
  'jul-quiz': {
    players: '2+ players',
    needs: 'Nothing',
    steps: [
      ['📣', 'The host (quiz master) holds the phone and reads the question on the card out loud to the player named on it.'],
      ['💬', 'The player answers out loud.'],
      ['🔄', 'Tap the card to flip it — the answer is on the back. Right or wrong, everyone can see.'],
      ['👉', 'Tap Next for the next question and the next player.'],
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
      ['✅', 'Tap “I’m ready” on your phone. When everyone is ready, the wheel spins by itself (European, one zero).'],
      ['💰', 'Winning bets are paid out straight away.'],
    ],
    drinks: ['Number: pays 35:1.', 'Dozen: pays 2:1.', 'Red/black, odd/even, 1–18/19–36: pays 1:1.', '0 loses every bet except a bet on 0.'],
  },
  'c-blackjack': {
    players: '1–7 players against the dealer (the app plays the dealer)',
    needs: 'Nothing — chips are virtual, one 52-card deck',
    steps: [
      ['🎯', 'You play only against the dealer, not each other: get closer to 21 than the dealer without going over. Picture cards = 10, Ace = 1 or 11, the rest = their number.'],
      ['🪙', 'Everyone bets on their own phone and taps Ready. When everyone is ready, the cards are dealt: two face up to each player, the dealer gets one face up and one face down (the hole card).'],
      ['👆', 'Everyone plays at the same time: Hit (another card), Stand, Double (double the bet, one last card) or Split a pair into two hands (a second bet of the same size).'],
      ['🛡️', 'Dealer shows an Ace? You may take insurance for half your bet. It pays 2:1 if the dealer has blackjack.'],
      ['🤵', 'When everyone is done, the dealer turns the hole card and must draw until 17 or more. Dealer over 21 = everyone still in wins.'],
    ],
    drinks: [
      'Win: paid 1:1. Blackjack (Ace + 10-card): paid 3:2.',
      'Push (same total): you get your bet back. Lose: the dealer takes your bet.',
      'Tips: stand on 12–16 when the dealer shows 2–6, hit when they show 7–Ace. Always split Aces and 8s, never 10s. Double on 10 or 11. Skip insurance — over time it loses.',
    ],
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
    needs: 'Nothing but your imagination',
    steps: [
      ['🕶️', '100 % anonymous: nobody — not even the host — can see who wrote which card.'],
      ['✍️', 'Writing round: everyone writes as many cards as they like on their own phone — dares, questions, rules, “drink if…”. The counter shows the deck growing.'],
      ['🃏', 'When everyone is done, the host taps Start. The cards are shuffled and show up one at a time on every phone.'],
      ['👉', 'Do what the card says. The host moves on to the next card.'],
    ],
    drinks: ['The cards decide — your cards, your rules.'],
    tip: 'Write about the people in the room for the biggest laughs — but keep it kind.',
  },
  board: {
    players: '2+ players: one phone passed around, or a group where everyone uses their own',
    needs: 'Just the app',
    steps: [
      ['🎲', 'Take turns rolling the die. Your pawn hops forward one square per pip.'],
      ['🟪', 'Do what the square you land on says (all the squares are explained below).'],
      ['🏁', 'You must hit the goal exactly: extra steps bounce you back. First to the goal wins.'],
      ['🤝', 'Drinking buddies stay together for the rest of the game: whenever one of you drinks, the other drinks the same. A new buddy replaces the old one.'],
      ['🗣️', 'No buttons for who drinks: the board says it, and you sort it out around the table. The only choice you tap is your drinking buddy.'],
    ],
    drinks: [
      'The squares decide: 1–3 sips at a time.',
      'Land on someone? They drink 1.',
      'When someone reaches the goal, everyone else drinks 2.',
      'Refuse a challenge: drink 3. Lose a category round: drink 2.',
      'Sips follow the 1x/2x/3x setting.',
    ],
    squares: [
      ['🚩', 'Start', 'Everyone starts here.'],
      ['🍺', 'Drink 2', 'You drink 2.'],
      ['🎯', 'Give 2', 'Hand out 2 sips: say out loud who gets them.'],
      ['🍻', 'Cheers', 'Everyone drinks 1.'],
      ['↔️', 'Neighbours', 'The players before and after you in the turn order drink 1.'],
      ['👯', 'Two of you drink', 'The app picks two players who drink 2 each. Everyone gets picked once before anyone is picked again.'],
      ['🤝', 'Drinking buddy', 'Pick a buddy: you both drink 1 now, and from then on you drink together.'],
      ['🔄', 'Swap places', 'Swap places with the leader. If you’re leading, swap with whoever is last.'],
      ['⭐', 'Challenge', 'Do the challenge on the screen. Refuse, and you drink 3.'],
      ['🧠', 'Category', 'You start: name something in the category, then go round the table. Whoever pauses too long or repeats one drinks 2.'],
      ['📜', 'Make a rule', 'Make a rule for the rest of the game (no names, no swearing…). Break it: drink 1.'],
      ['🎲', 'Roll again', 'Roll once more right away.'],
      ['🛑', 'Skip a turn', 'You sit out your next turn.'],
      ['🚀', 'Shortcut', 'Follow the green arrow forward.'],
      ['🛝', 'Slide', 'Follow the red arrow back, and drink 1.'],
      ['🏁', 'Goal', 'Hit it exactly to win. Everyone else drinks 2.'],
    ],
    tip: 'In a group everyone sees the board on their own phone, and you get a big DRINK! when it’s you.',
  },
};

const NO: Record<ModeId, GameRules> = {
  snus: {
    players: '3+ spillere i en ring',
    needs: 'Noe å kaste: en snusboks, en lighter eller en kork',
    steps: [
      ['🗣️', 'Den som har boksen, leser spørsmålet høyt.'],
      ['🫳', 'Kast (eller gi) boksen til den som passer best til spørsmålet.'],
      ['🔁', 'Den som fikk boksen leser neste spørsmål — trykk på kortet for å gå videre. Ingen poeng, bare spill.'],
    ],
    drinks: [
      'Mottakeren: 2 slurker. De to ved siden av: 1 slurk hver.',
      'Kastes boksen rett tilbake til den som kastet til deg? Begge chugger!',
      'Hvert 10. spørsmål skåler alle: spørsmål 10 = 1 slurk, 20 = 2 slurker …',
      'Åpner boksen seg og snusen detter ut, bestemmer gruppa hvem som tømmer glasset.',
    ],
    tip: 'Dere trenger ikke legge inn spillere — appen gir dere bare spørsmålene.',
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
      ['🚫', 'Nekter du? Trykk «Nekter» — og drikk 3.'],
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
      ['💥', 'BOOM! Den som holder mobilen drikker. Trykk for ny kategori.'],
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
    players: '2+ spillere',
    needs: 'Ingenting',
    steps: [
      ['🍻', 'Alle trekker et kort. Laveste kort (ess er lavest) tar bussen — kortene blir liggende på skjermen en liten stund så alle ser.'],
      ['🃏', 'Appen legger ut en pyramide med kort opp ned: 5 rader.'],
      ['👆', 'Snu ett kort i hver rad, nedenfra og opp.'],
      ['🤴', 'Bildekort (J, Q, K, A)? Drikk og start på nytt nederst.'],
      ['🏁', 'Kommer du gjennom alle 5 radene, er du av bussen. Neste spiller!'],
    ],
    drinks: ['Nederste rad = 1 slurk, neste = 2 … øverste = 5 slurker.', 'Likt laveste kort? De trekker på nytt.'],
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
      ['🍾', 'Den som spinner trykker Spinn — flaska peker på noen (aldri den som spant).'],
      ['🃏', 'Den flaska peker på får en oppgave: shots med noen, drikkebuddyer, skåler, slurker å dele ut …'],
      ['🍺', 'Straffen står under oppgaven — vil du ikke? Drikk den i stedet.'],
      ['🔁', 'Ingen knapper å trykke: den flaska valgte spinner bare neste gang.'],
    ],
    drinks: ['Vil du ikke gjøre oppgaven = straffen på kortet (slurker, en shot eller tøm glasset).', 'Slurker følger 1x/2x/3x-innstillingen.'],
  },
  'higher-lower': {
    players: '2+ spillere i en ring',
    needs: 'Ingenting — appen er dealer',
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
    needs: '«Opus» av Eric Prydz og lyden på',
    steps: [
      ['🎵', 'Trykk «Start musikken» — spillet starter i det Opus starter. Droppet kommer 3:44.'],
      ['🎲', 'Kast til du får 6 — hvert kast triller et par sekunder, så ingen spamming …'],
      ['👈', '… og send terningen til spilleren til venstre, som begynner å kaste med en gang.'],
      ['⚡', 'Når sangen bygger seg opp, kaster og sender dere fortere og fortere.'],
      ['💥', 'Holder du en terning når droppet kommer? Da taper du.'],
    ],
    drinks: [
      'Holder du en terning når droppet kommer = den avtalte straffen (velg den før dere starter).',
      'Får du 6 på aller første kast, velger du selv hvem som får terningen.',
    ],
    tip: 'Én mobil: send mobilen rundt sammen med terningen. I gruppe: musikken spilles på vertens mobil, og alle kaster på sin egen.',
  },
  'jul-mix': {
    players: '2+ spillere',
    needs: 'Julestemning',
    steps: [
      ['🎄', 'Les hvert kort høyt — juleutfordringer, spørsmål og avstemninger.'],
      ['🎅', 'Nissen: én spiller blir nisse en stund. Når et nissekort kommer, deler nissen ut en straff.'],
      ['🌀', 'Julekaos: av og til skjer det noe med alle samtidig.'],
    ],
    drinks: [
      'Klarer du ikke utfordringen = 2 slurker.',
      'Nissens straff = 2 slurker til en spiller nissen velger.',
    ],
  },
  'jul-quiz': {
    players: '2+ spillere',
    needs: 'Ingenting',
    steps: [
      ['📣', 'Verten (quizmasteren) holder mobilen og leser spørsmålet på kortet høyt for spilleren som står på det.'],
      ['💬', 'Spilleren svarer høyt.'],
      ['🔄', 'Trykk på kortet for å snu det — svaret står på baksiden. Riktig eller feil ser alle.'],
      ['👉', 'Trykk Neste for neste spørsmål og neste spiller.'],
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
      ['✅', 'Trykk «Jeg er klar» på mobilen din. Når alle er klare, spinner hjulet av seg selv (europeisk, én null).'],
      ['💰', 'Vinnende innsatser betales ut med en gang.'],
    ],
    drinks: ['Tall: betaler 35:1.', 'Dusin: betaler 2:1.', 'Rødt/svart, odde/par, 1–18/19–36: betaler 1:1.', '0 taper alle innsatser unntatt innsats på 0.'],
  },
  'c-blackjack': {
    players: '1–7 spillere mot dealeren (appen er dealer)',
    needs: 'Ingenting — sjetongene er virtuelle, én kortstokk med 52 kort',
    steps: [
      ['🎯', 'Dere spiller bare mot dealeren, ikke mot hverandre: kom nærmere 21 enn dealeren uten å gå over. Bildekort = 10, ess = 1 eller 11, resten = tallet.'],
      ['🪙', 'Alle satser på sin egen mobil og trykker Klar. Når alle er klare, deles kortene ut: to med billedsiden opp til hver spiller, dealeren får ett opp og ett med baksiden opp (hullkortet).'],
      ['👆', 'Alle spiller samtidig: Trekk (ett kort til), Stå, Doble (dobbel innsats, ett siste kort) eller Splitt et par til to hender (en ny innsats like stor).'],
      ['🛡️', 'Viser dealeren ess? Du kan forsikre deg for halve innsatsen. Forsikringen betaler 2:1 hvis dealeren har blackjack.'],
      ['🤵', 'Når alle er ferdige, snur dealeren hullkortet og må trekke til 17 eller mer. Går dealeren over 21, vinner alle som fortsatt er med.'],
    ],
    drinks: [
      'Seier: betales 1:1. Blackjack (ess + tierkort): betales 3:2.',
      'Uavgjort: du får innsatsen tilbake. Tap: dealeren tar innsatsen.',
      'Tips: stå på 12–16 når dealeren viser 2–6, trekk når dealeren viser 7–ess. Splitt alltid ess og 8-ere, aldri tiere. Doble på 10 eller 11. Dropp forsikring — over tid taper den.',
    ],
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
    needs: 'Bare fantasien',
    steps: [
      ['🕶️', '100 % anonymt: ingen — heller ikke verten — kan se hvem som skrev hvilket kort.'],
      ['✍️', 'Skriverunde: alle skriver så mange kort de vil på sin egen mobil — utfordringer, spørsmål, regler, «drikk hvis…». Telleren viser bunken vokse.'],
      ['🃏', 'Når alle er ferdige, trykker verten Start. Kortene stokkes og kommer opp ett og ett på alle mobilene.'],
      ['👉', 'Gjør det kortet sier. Verten går videre til neste kort.'],
    ],
    drinks: ['Kortene bestemmer — deres kort, deres regler.'],
    tip: 'Skriv om folka i rommet for de største latterkulene — men hold det snilt.',
  },
  board: {
    players: '2+ spillere: én mobil som går rundt, eller en gruppe der alle bruker sin egen',
    needs: 'Bare appen',
    steps: [
      ['🎲', 'Kast terningen etter tur. Brikken hopper ett felt frem per øye.'],
      ['🟪', 'Gjør det feltet du lander på sier (alle feltene er forklart nedenfor).'],
      ['🏁', 'Du må treffe mål nøyaktig: ekstra steg spretter deg tilbake. Først i mål vinner.'],
      ['🤝', 'Drikkekompiser holder sammen resten av spillet: når den ene drikker, drikker den andre like mye. En ny kompis erstatter den gamle.'],
      ['🗣️', 'Ingen knapper for hvem som drikker: brettet sier det, og dere ordner det rundt bordet. Det eneste dere trykker på er valg av drikkekompis.'],
    ],
    drinks: [
      'Feltene bestemmer: 1–3 slurker om gangen.',
      'Lander du på noen? De drikker 1.',
      'Når noen kommer i mål, drikker alle andre 2.',
      'Nekter du en utfordring: drikk 3. Taper du en kategorirunde: drikk 2.',
      'Slurkene følger 1x/2x/3x-innstillingen.',
    ],
    squares: [
      ['🚩', 'Start', 'Alle starter her.'],
      ['🍺', 'Drikk 2', 'Du drikker 2.'],
      ['🎯', 'Del ut 2', 'Del ut 2 slurker: si høyt hvem som får dem.'],
      ['🍻', 'Skål', 'Alle drikker 1.'],
      ['↔️', 'Naboene', 'De som er før og etter deg i rekkefølgen drikker 1.'],
      ['👯', 'To av dere drikker', 'Appen trekker to spillere som drikker 2 hver. Alle blir trukket én gang før noen blir trukket igjen.'],
      ['🤝', 'Drikkekompis', 'Velg en kompis: dere drikker 1 hver nå, og fra da av drikker dere sammen.'],
      ['🔄', 'Bytt plass', 'Bytt plass med den som leder. Leder du selv, bytter du med den som er sist.'],
      ['⭐', 'Utfordring', 'Gjør utfordringen på skjermen. Nekter du, drikker du 3.'],
      ['🧠', 'Kategori', 'Du starter: si noe i kategorien, så går det rundt bordet. Den som stopper opp eller gjentar noe, drikker 2.'],
      ['📜', 'Lag en regel', 'Lag en regel resten av spillet (ingen navn, ingen banning …). Bryter du den: drikk 1.'],
      ['🎲', 'Kast igjen', 'Kast én gang til med en gang.'],
      ['🛑', 'Stå over', 'Du står over neste tur.'],
      ['🚀', 'Snarvei', 'Følg den grønne pilen frem.'],
      ['🛝', 'Sklie', 'Følg den røde pilen tilbake, og drikk 1.'],
      ['🏁', 'Mål', 'Treff nøyaktig for å vinne. Alle andre drikker 2.'],
    ],
    tip: 'I en gruppe ser alle brettet på sin egen mobil, og du får en stor DRIKK! når det er deg.',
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
  {
    id: 'edge', emoji: '🥃', name: 'The Long Finger', players: 'Everyone, all night', needs: 'A table with drinks on it',
    steps: [
      ['🛟', 'An all-night rule against spills: a drink must never stand too close to the table edge.'],
      ['📏', 'The test: anyone who spots a drink near the edge lays their middle finger flat on the table, pointing in towards the drink. The rest of the hand stays off the table: the other fingers and the thumb bend down over the edge, and the knuckles stop at the table edge. No stretching.'],
      ['👉', 'If the middle finger reaches the drink, it stood too close: push it in with the finger until the hand is right up against the edge. It goes no further than the fingertip reaches.'],
      ['😇', 'If the finger doesn’t reach, the drink was safe. The owner was good and nothing happens.'],
      ['✋', 'Once the hand is on the table, the owner may not touch the drink. Glasses, cans and bottles all count.'],
    ],
    drinks: ['Finger reaches the drink → the owner takes 1 sip (and the drink is now safe).', 'Finger doesn’t reach → nothing happens.'],
    tip: 'Spilled anyway? The owner wipes it up and finishes what is left.',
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
  {
    id: 'edge', emoji: '🥃', name: 'Langfingeren', players: 'Alle, hele kvelden', needs: 'Et bord med drikke på',
    steps: [
      ['🛟', 'En regel hele kvelden mot søl: ingen drikke skal stå for nær bordkanten.'],
      ['📏', 'Testen: den som ser en drikke nær kanten, legger langfingeren flatt på bordet og peker inn mot drikken. Resten av hånden blir utenfor bordet: de andre fingrene og tommelen bøyes ned over kanten, og knokene stopper mot bordkanten. Ingen strekking.'],
      ['👉', 'Når langfingeren når frem til drikken, sto den for nær: skyv den inn med fingeren til hånden står helt inntil kanten. Lenger enn fingertuppen når, kommer den ikke.'],
      ['😇', 'Når ikke fingeren frem, sto drikken trygt. Eieren har vært flink, og ingenting skjer.'],
      ['✋', 'Når hånden ligger på bordet, får ikke eieren røre drikken. Glass, bokser og flasker gjelder alle.'],
    ],
    drinks: ['Fingeren når drikken → eieren tar 1 slurk (og drikken står nå trygt).', 'Fingeren når ikke frem → ingenting skjer.'],
    tip: 'Søl likevel? Eieren tørker opp og drikker opp resten.',
  },
];

export const RULES: Record<Lang, Record<ModeId, GameRules>> = { en: EN, no: NO };
export const CLASSICS: Record<Lang, ClassicGame[]> = { en: CLASSICS_EN, no: CLASSICS_NO };
