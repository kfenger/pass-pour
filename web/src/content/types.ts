/** 1 = chill (everyone), 2 = party, 3 = spicy (18+ only) */
export type Level = 1 | 2 | 3;

/** Prompts grouped by intensity level. */
export type Tiered = { 1: string[]; 2: string[]; 3: string[] };

export interface KingsRule {
  title: string;
  text: string;
}

export interface ContentPack {
  /** Statement completing "Drink if …" */
  drinkIf: Tiered;
  /** Snusboksen / "who" questions ("Who is the worst driver?") */
  who: Tiered;
  /** Statement completing "Never have I ever …" */
  neverHaveI: Tiered;
  /** Statement completing "Who's most likely …" */
  mostLikely: Tiered;
  /** "Option A | Option B" */
  wouldYouRather: Tiered;
  truth: Tiered;
  /** Dares. May contain {p2} (another player). */
  dare: Tiered;
  /** Quick questions for the Hot Seat round. */
  hotSeat: string[];
  /** Categories for the Bomb round ("Name a … "). */
  categories: string[];
  /**
   * Party Mix challenges. Placeholders:
   *  {p}  = the active player, {p2} = another random player,
   *  {n1}/{n2}/{n3} = a penalty of that size (rendered as sips/points/…)
   */
  challenges: Tiered;
  /** Lasting rules ("virus" cards) for Party Mix. {p} allowed. */
  rules: string[];
  /** Ring of Fire rules keyed by rank A,2..10,J,Q,K */
  kings: Record<string, KingsRule>;
}
