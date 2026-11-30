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
    needs: '“Opus” by Eric Prydz on a speaker. 1 die up to 6 players, 2 dice for bigger groups (the app can be the dice).',
    steps: [
      ['🎵', 'Start the song and tap Start in the app at the same moment.'],
      ['🎲', 'Roll until you get a 6 …'],
      ['👈', '… then pass the die to the player on your left, who starts rolling at once.'],
      ['⚡', 'As the song builds, roll and pass faster and faster.'],
      ['💥', 'Holding a die when the main drop hits? You lose.'],
    ],
    drinks: [
      'Holding a die at the drop = the agreed penalty (set it before you start).',
      'A 6 on your very first roll: you choose who gets the die.',
      'Dropped the die on the floor: 1 sip before you continue.',
      'Ending up with both dice at once: 1 sip right away.',
    ],
    tip: 'The drop time differs between versions of the song. Set it before you start — or let the host tap “Drop!” the moment it hits.',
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
      ['🎡', 'When everyone is ready, the host spins the wheel (European, one zero).'],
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
  borsen: {
    players: '3–10 players, each on their own phone',
    needs: 'A shared screen (TV or laptop) for the market + everyone’s phone',
    steps: [
      ['📺', 'The host opens the game on the big screen. Everyone joins with the room code on their phone.'],
      ['🤫', 'Each round, everyone gets secret tips on their phone. Some are real insider info, some are false rumours. One player is the Insider.'],
      ['🗣️', 'Talk, bluff and work out who is telling the truth.'],
      ['📊', 'Buy and sell stocks on your phone before the timer runs out.'],
      ['📈', 'The big screen reveals what really happened. Portfolios are updated.'],
      ['🏆', 'After the last round, the richest player wins.'],
    ],
    drinks: [
      'Market crash: your portfolio lost value → 1–2 sips.',
      'Profit: your portfolio grew → give 1–2 sips to someone.',
      'Fooled: you bought a stock someone talked up and it crashed → tap “I got fooled” and drink.',
      'Caught insider: if the group votes out the Insider, the Insider drinks extra.',
      'Bankrupt: under 10% of your starting cash → an extra penalty.',
      'Winner: hands out a final penalty to someone.',
    ],
    tip: 'All penalties can be adjusted before the game starts.',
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
    needs: '«Opus» av Eric Prydz på en høyttaler. 1 terning opptil 6 spillere, 2 terninger for større grupper (appen kan være terningene).',
    steps: [
      ['🎵', 'Start sangen og trykk Start i appen samtidig.'],
      ['🎲', 'Kast til du får 6 …'],
      ['👈', '… og send terningen til spilleren til venstre, som begynner å kaste med en gang.'],
      ['⚡', 'Når sangen bygger seg opp, kaster og sender dere fortere og fortere.'],
      ['💥', 'Holder du en terning når droppet kommer? Da taper du.'],
    ],
    drinks: [
      'Holder du en terning når droppet kommer = den avtalte straffen (velg den før dere starter).',
      'Får du 6 på aller første kast, velger du selv hvem som får terningen.',
      'Mister du terningen på gulvet: 1 slurk før du fortsetter.',
      'Ender du opp med begge terningene samtidig: 1 slurk med en gang.',
    ],
    tip: 'Droppet kommer på ulike tidspunkt i ulike versjoner av sangen. Still det inn før dere starter — eller la verten trykke «Drop!» akkurat når det kommer.',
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
      ['🎡', 'Når alle er klare, spinner verten hjulet (europeisk, én null).'],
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
  borsen: {
    players: '3–10 spillere, hver på sin mobil',
    needs: 'En felles skjerm (TV eller PC) for markedet + alles mobiler',
    steps: [
      ['📺', 'Verten åpner spillet på storskjermen. Alle blir med med romkoden på mobilen.'],
      ['🤫', 'Hver runde får alle hemmelige tips på mobilen. Noen er ekte innsideinfo, noen er falske rykter. Én spiller er innsideren.'],
      ['🗣️', 'Snakk, bløff og finn ut hvem som snakker sant.'],
      ['📊', 'Kjøp og selg aksjer på mobilen før tiden går ut.'],
      ['📈', 'Storskjermen viser hva som faktisk skjedde. Porteføljene oppdateres.'],
      ['🏆', 'Etter siste runde vinner den rikeste.'],
    ],
    drinks: [
      'Krakk: porteføljen din tapte verdi → 1–2 slurker.',
      'Gevinst: porteføljen din vokste → del ut 1–2 slurker.',
      'Lurt: du kjøpte en aksje noen snakket opp, og den krasjet → trykk «Jeg ble lurt» og drikk.',
      'Avslørt innsider: stemmer gruppa ut innsideren, drikker innsideren ekstra.',
      'Konkurs: under 10 % av startkapitalen → en ekstra straff.',
      'Vinneren: deler ut en siste straff til noen.',
    ],
    tip: 'Alle straffene kan justeres før spillet starter.',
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
    id: 'icing', emoji: '🧊', name: 'Icing', players: 'Alle, hele kvelden', needs: 'En flaske Smirnoff Ice (eller lignende)',
    steps: [['🙈', 'Gjem en flaske der en venn kommer til å finne den.'], ['🤥', 'Lur dem til å finne den.']],
    drinks: ['Finner du flaska? Drikk den — på ett kne.'],
  },
];

export const RULES: Record<Lang, Record<ModeId, GameRules>> = { en: EN, no: NO };
export const CLASSICS: Record<Lang, ClassicGame[]> = { en: CLASSICS_EN, no: CLASSICS_NO };
