import { useApp } from '../app-context';
import { modeMeta } from '../game/modes';
import { newSession } from '../game/engine';
import { RULES } from '../content/rules';
import { RulesBody } from '../ui/RulesSheet';
import { RulesDemo } from '../ui/RulesDemo';
import type { Level } from '../content/types';
import { Avatar, Cell, NavBar, Segmented, Switch } from '../ui/kit';
import { ChevronRight } from '../ui/icons';
import { sfx } from '../feedback';

/** Games whose cards come in intensity levels. */
const LEVELED = new Set(['snus', 'mix', 'drink-if', 'never', 'most-likely', 'wyr', 'truth-dare', 'b2b', 'hot-seat', 'spin']);
/** Fest card games whose penalties scale with the penalty-size setting. */
const SCALED = new Set(['mix', 'drink-if', 'truth-dare', 'spin', 'custom']);

const mmss = (sec: number) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;

function Stepper({ value, onChange, min, max, step = 1, format = String, label }: { value: number; onChange: (v: number) => void; min: number; max: number; step?: number; format?: (v: number) => string; label: string }) {
  return (
    <div className="stepper" role="group" aria-label={label}>
      <button className="icon-btn" onClick={() => onChange(Math.max(min, value - step))} disabled={value <= min} aria-label="−">
        −
      </button>
      <b>{format(value)}</b>
      <button className="icon-btn" onClick={() => onChange(Math.min(max, value + step))} disabled={value >= max} aria-label="+">
        +
      </button>
    </div>
  );
}

export function Setup() {
  const { t, route, settings, setSettings, players, push, replace, setSession, confirm, custom, ageOk } = useApp();
  if (route.name !== 'setup') return null;
  const meta = modeMeta(route.mode);
  const text = t.modes[route.mode];
  const missing = Math.max(0, meta.min - players.length);
  const needsCustom = route.mode === 'custom' && custom.length === 0;
  const adult = ageOk === 'drinks';

  const levels: { value: Level; label: string }[] = [
    { value: 1, label: t.setup.levels[0] },
    { value: 2, label: t.setup.levels[1] },
    ...(adult ? [{ value: 3 as Level, label: t.setup.levels[2] }] : []),
  ];

  const setLevel = async (level: Level) => {
    if (level === 3 && settings.level !== 3) {
      if (!(await confirm({ title: '🌶️ 18+', body: t.setup.spicyConfirm, ok: t.common.yes, cancel: t.common.no }))) return;
    }
    setSettings({ level });
  };

  const start = () => {
    sfx.success();
    setSession(newSession(route.mode, players));
    replace({ name: 'play' });
  };

  return (
    <main className="screen">
      <NavBar />
      <div className="row" style={{ gap: 14, margin: '8px 0 6px' }}>
        <span
          className="cell-icon"
          style={{ width: 64, height: 64, borderRadius: 18, fontSize: 34, background: meta.color, boxShadow: `0 10px 26px color-mix(in srgb, ${meta.color} 40%, transparent)` }}
          aria-hidden="true"
        >
          {meta.emoji}
        </span>
        <div>
          <h1 className="large-title" style={{ margin: 0 }}>{text.name}</h1>
          <div className="brand-sub">{text.blurb}</div>
        </div>
      </div>


      <h2 className="section-title">{t.common.players}</h2>
      <div className="group">
        <button className="cell" onClick={() => push({ name: 'players' })}>
          <span className="cell-main">
            {players.length === 0 ? (
              <div className="cell-title">{t.home.playersChip(0)}</div>
            ) : (
              <div className="row" style={{ gap: 4, flexWrap: 'wrap' }}>
                {players.slice(0, 10).map((p) => (
                  <Avatar key={p.id} name={p.name} color={p.color} size={30} />
                ))}
                {players.length > 10 && <span className="cell-sub">+{players.length - 10}</span>}
              </div>
            )}
          </span>
          <span className="cell-value">{players.length || ''}</span>
          <ChevronRight className="chev" />
        </button>
      </div>
      {missing > 0 && <p className="footnote" style={{ color: 'var(--danger)' }}>{t.players.min(meta.min)}</p>}

      {LEVELED.has(route.mode) && (
        <>
          <h2 className="section-title">{t.setup.intensity}</h2>
          <Segmented<Level> label={t.setup.intensity} value={Math.min(settings.level, adult ? 3 : 2) as Level} options={levels} onChange={setLevel} />
          <p className="footnote">{t.setup.levelHints[Math.min(settings.level, adult ? 3 : 2) - 1]}</p>
        </>
      )}

      <h2 className="section-title">{t.rules.title}</h2>
      {SCALED.has(route.mode) && (
        <>
          <h2 className="section-title">{t.penaltyScale.title}</h2>
          <Segmented<0.5 | 1 | 2>
            label={t.penaltyScale.title}
            value={settings.penaltyScale}
            options={([0.5, 1, 2] as const).map((v, i) => ({ value: v, label: t.penaltyScale.options[i] }))}
            onChange={(penaltyScale) => setSettings({ penaltyScale })}
          />
        </>
      )}

      {route.mode === 'higher-lower' && (
        <>
          <h2 className="section-title">⚙️ {t.common.settings}</h2>
          <div className="group">
            <Cell title={t.ud.sameDouble} sub={t.ud.sameDoubleSub}>
              <Switch label={t.ud.sameDouble} checked={settings.sameDouble} onChange={(sameDouble) => setSettings({ sameDouble })} />
            </Cell>
          </div>
        </>
      )}

      {route.mode === 'opus' && (
        <>
          <h2 className="section-title">⚙️ {t.common.settings}</h2>
          <div className="group">
            <Cell title={t.opus.penalty} sub={t.penalty(settings.drink, settings.opusPenalty)}>
              <Stepper label={t.opus.penalty} value={settings.opusPenalty} min={1} max={10} onChange={(opusPenalty) => setSettings({ opusPenalty })} />
            </Cell>
            <Cell title={t.opus.dropAt} sub={settings.opusMusic ? undefined : t.opus.dropHint}>
              <Stepper label={t.opus.dropAt} value={settings.opusDrop} min={20} max={900} step={5} format={mmss} onChange={(opusDrop) => setSettings({ opusDrop })} />
            </Cell>
          </div>
          <div style={{ marginTop: 10 }}>
            <Segmented<'app' | 'own'>
              label={t.opus.music}
              value={settings.opusMusic ? 'app' : 'own'}
              options={[
                { value: 'app', label: t.opus.musicApp },
                { value: 'own', label: t.opus.musicOwn },
              ]}
              onChange={(v) => setSettings({ opusMusic: v === 'app' })}
            />
            <p className="footnote" style={{ marginTop: 6 }}>{t.opus.musicSub}</p>
          </div>
          <div style={{ marginTop: 10 }}>
            <Segmented<0 | 1 | 2>
              label={t.opus.dice}
              value={settings.opusDice}
              options={[
                { value: 0, label: `🎲 ${t.opus.diceAuto}` },
                { value: 1, label: '🎲 1' },
                { value: 2, label: '🎲🎲 2' },
              ]}
              onChange={(opusDice) => setSettings({ opusDice })}
            />
          </div>
        </>
      )}

      <RulesDemo mode={route.mode} />
      <RulesBody rules={RULES[settings.lang][route.mode]} color={meta.color} />

      {route.mode === 'mix' && custom.length > 0 && <p className="footnote">✍️ {t.custom.inMix}</p>}

      <div className="spacer" />
      <div className="stack sticky-cta">
        {needsCustom ? (
          <button className="btn btn-primary" onClick={() => replace({ name: 'custom' })}>
            ✍️ {t.home.customDeck}
          </button>
        ) : missing > 0 ? (
          <button className="btn btn-primary" onClick={() => push({ name: 'players', then: route.mode })}>
            {t.home.playersChip(0)}
          </button>
        ) : (
          <button className="btn btn-primary" onClick={start}>
            {t.setup.start}
          </button>
        )}
      </div>
    </main>
  );
}
