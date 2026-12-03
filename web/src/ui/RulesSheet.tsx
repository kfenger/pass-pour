import { useApp } from '../app-context';
import { ModeIcon } from './ModeIcon';
import { RULES, type GameRules } from '../content/rules';
import { modeMeta } from '../game/modes';
import type { ModeId } from '../game/types';
import { Sheet } from './kit';
import { RulesDemo } from './RulesDemo';

/** Clean, illustrated rules for one game. */
export function RulesBody({ rules, color }: { rules: GameRules; color: string }) {
  const { t, settings } = useApp();
  return (
    <div className="rules">
      <div className="rules-facts">
        <div className="fact">
          <span aria-hidden="true">👥</span>
          <div>
            <div className="fact-label">{t.rules.players}</div>
            <div>{rules.players}</div>
          </div>
        </div>
        <div className="fact">
          <span aria-hidden="true">🧰</span>
          <div>
            <div className="fact-label">{t.rules.needs}</div>
            <div>{rules.needs}</div>
          </div>
        </div>
      </div>

      <h3 className="rules-h">{t.rules.steps}</h3>
      <ol className="rules-steps">
        {rules.steps.map(([icon, text], i) => (
          <li key={i}>
            <span className="step-icon" style={{ background: `color-mix(in srgb, ${color} 22%, transparent)` }} aria-hidden="true">
              {icon}
            </span>
            <span className="step-num" style={{ background: color }} aria-hidden="true">
              {i + 1}
            </span>
            <span className="step-text">{text}</span>
          </li>
        ))}
      </ol>

      <h3 className="rules-h">
        {settings.drink === 'points' ? '⭐' : '🍻'} {t.rules.drinks}
      </h3>
      <ul className="rules-drinks">
        {rules.drinks.map((d, i) => (
          <li key={i}>{d}</li>
        ))}
      </ul>

      {rules.cards && (
        <>
          <h3 className="rules-h">🃏 {t.rules.cards}</h3>
          <ul className="rules-cards">
            {rules.cards.map(([card, title, text]) => (
              <li key={card}>
                <span className={`rc-card${card === 'K' || card === 'Q' || card === 'J' || card === 'A' ? ' face' : ''}`} aria-hidden="true">
                  {card}
                </span>
                <div>
                  <b>{title}</b>
                  <p>{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
      {rules.squares && (
        <>
          <h3 className="rules-h">🟪 {t.rules.squares}</h3>
          <ul className="rules-cards rules-squares">
            {rules.squares.map(([icon, title, text]) => (
              <li key={title}>
                <span className="rc-card rc-square" aria-hidden="true">{icon}</span>
                <div>
                  <b>{title}</b>
                  <p>{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
      {rules.more?.map((m) => (
        <div key={m.title}>
          <h3 className="rules-h">⚖️ {m.title}</h3>
          <ul className="rules-drinks">
            {m.items.map((x, i) => (
              <li key={i}>{x}</li>
            ))}
          </ul>
        </div>
      ))}
      {rules.tip && (
        <div className="rules-tip">
          <b>💡 {t.rules.tip}:</b> {rules.tip}
        </div>
      )}
      {settings.drink === 'points' && <div className="rules-tip">🥤 {t.rules.pointsNote}</div>}
    </div>
  );
}

export function RulesSheet({ mode, onClose }: { mode: ModeId; onClose: () => void }) {
  const { t, settings } = useApp();
  const meta = modeMeta(mode);
  return (
    <Sheet title={t.rules.title} onClose={onClose}>
      <div className="rules-hero" style={{ ['--tile' as string]: meta.color }}>
        <span className="rules-hero-emoji" aria-hidden="true"><ModeIcon id={mode} /></span>
        <div>
          <div className="rules-hero-name">{t.modes[mode].name}</div>
          <div className="rules-hero-blurb">{t.modes[mode].blurb}</div>
        </div>
      </div>
      <RulesDemo mode={mode} />
      <RulesBody rules={RULES[settings.lang][mode]} color={meta.color} />
    </Sheet>
  );
}
