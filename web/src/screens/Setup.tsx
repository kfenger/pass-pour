import { useApp } from '../app-context';
import { modeMeta } from '../game/modes';
import { newSession } from '../game/engine';
import type { DrinkMode } from '../game/types';
import type { Level } from '../content/types';
import { Avatar, NavBar, Segmented } from '../ui/kit';
import { ChevronRight } from '../ui/icons';
import { sfx } from '../feedback';

const NO_LEVEL = new Set(['bomb', 'kings', 'higher-lower']);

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

      <h2 className="section-title">{t.setup.how}</h2>
      <div className="group">
        <div className="cell">
          <span className="cell-main" style={{ color: 'var(--text)' }}>{text.how}</span>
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

      {!NO_LEVEL.has(route.mode) && (
        <>
          <h2 className="section-title">{t.setup.intensity}</h2>
          <Segmented<Level> label={t.setup.intensity} value={Math.min(settings.level, adult ? 3 : 2) as Level} options={levels} onChange={setLevel} />
          <p className="footnote">{t.setup.levelHints[Math.min(settings.level, adult ? 3 : 2) - 1]}</p>
        </>
      )}

      <h2 className="section-title">{t.setup.drinkMode}</h2>
      <Segmented<DrinkMode>
        label={t.setup.drinkMode}
        value={settings.drink}
        options={(['sips', 'sober', 'points'] as DrinkMode[]).filter((d) => adult || d !== 'sips').map((d) => ({ value: d, label: t.setup.drinkModes[d].label }))}
        onChange={(drink) => setSettings({ drink })}
      />
      <p className="footnote">{t.setup.drinkModes[settings.drink].hint}</p>

      {route.mode === 'mix' && custom.length > 0 && <p className="footnote">✍️ {t.custom.inMix}</p>}

      <div className="spacer" />
      <div className="stack" style={{ marginTop: 28 }}>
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
