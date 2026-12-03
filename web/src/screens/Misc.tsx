import { useState } from 'react';
import { ModeIcon } from '../ui/ModeIcon';
import { useApp } from '../app-context';
import { isCasino, modeMeta } from '../game/modes';
import { newSession } from '../game/engine';
import { LANGS } from '../i18n';
import { MAX_CARD, MAX_CUSTOM, cleanCard } from '../sanitize';
import { clearAll } from '../store';
import { Avatar, Cell, NavBar, Segmented, Sheet, Switch } from '../ui/kit';
import { LevelPicker } from '../ui/Level';
import { InstallSection } from '../ui/Install';
import { CLASSICS, type ClassicGame } from '../content/rules';
import { RulesBody } from '../ui/RulesSheet';
import { ClassicDemo } from '../ui/RulesDemo';
import { Plus, Trash } from '../ui/icons';
import type { Theme } from '../game/types';
import { sfx } from '../feedback';

/* ------------------------------ Age gate ------------------------------ */

export function AgeGate() {
  const { t, setAgeOk, setSettings } = useApp();
  return (
    <main className="gate">
      <img src="./icons/icon-192.png" alt="" width={104} height={104} />
      <h1 className="large-title">{t.age.title}</h1>
      <p>{t.age.body}</p>
      <div className="stack" style={{ width: '100%', maxWidth: 380, marginTop: 12 }}>
        <button className="btn btn-primary" onClick={() => setAgeOk('drinks')}>
          🍻 {t.age.confirm}
        </button>
      </div>
      <div className="row" style={{ marginTop: 8 }}>
        {LANGS.map((l) => (
          <button key={l.code} className="chip-btn" onClick={() => setSettings({ lang: l.code })}>
            {l.flag} {l.label}
          </button>
        ))}
      </div>
    </main>
  );
}

/* ------------------------------ Summary ------------------------------ */

export function Summary() {
  const { t, session, setSession, players, settings, goHome, replace } = useApp();
  if (!session) return null;
  const meta = modeMeta(session.mode);
  const casino = isCasino(session.mode);
  const showScores = (meta.scoring || casino) && players.length > 0;
  const [party, setParty] = useState(false);
  const ranked = players
    .map((p) => ({ ...p, score: session.scores[p.id] ?? 0 }))
    .sort((a, b) => (settings.drink === 'points' ? a.score - b.score : b.score - a.score));
  const minutes = Math.max(1, Math.round((Date.now() - session.startedAt) / 60000));
  const medals = ['🥇', '🥈', '🥉'];

  return (
    <main className="screen">
      <div style={{ textAlign: 'center', marginTop: 24 }}>
        <div style={{ fontSize: 64 }} aria-hidden="true"><ModeIcon id={session.mode} /></div>
        <h1 className="large-title">{t.game.results}</h1>
        <p className="subtitle">
          {t.modes[session.mode].name}
          {session.history.length > 0 && ` · ${t.game.cards(session.history.length)}`} · {t.game.minutes(minutes)}
        </p>
      </div>
      {showScores && (
        <>
          <h2 className="section-title">{casino ? `🪙 ${t.casino.leaderboard}` : t.game.winner(settings.drink)}</h2>
          <div className="podium">
            {ranked.map((p, i) => (
              <div className="cell" key={p.id}>
                <span className="rank">{medals[i] ?? i + 1}</span>
                <Avatar name={p.name} color={p.color} />
                <span className="cell-main cell-title">{p.name}</span>
                <span className="cell-value">
                  {p.score} {casino ? t.casino.chips : t.game.sipsLabel(settings.drink)}
                  {casino && party && i === ranked.length - 1 && ranked.length > 1 && ` · 🍺 ${t.penalty(settings.drink, 3)}`}
                  {casino && party && i === ranked.length - 2 && ranked.length > 2 && ` · 🍺 ${t.penalty(settings.drink, 2)}`}
                </span>
              </div>
            ))}
          </div>
        </>
      )}
      {casino && showScores && (
        <div className="group" style={{ marginTop: 12 }}>
          <Cell icon="🍺" iconBg="#FF9F0A" title={t.casino.partyPenalties} sub={t.casino.partyHint}>
            <Switch label={t.casino.partyPenalties} checked={party} onChange={setParty} />
          </Cell>
        </div>
      )}
      <div className="spacer" />
      <div className="stack" style={{ marginTop: 28 }}>
        <button
          className="btn btn-primary"
          onClick={() => {
            setSession(newSession(session.mode, players));
            replace({ name: 'play' });
          }}
        >
          🔄 {t.game.playAgain}
        </button>
        <button
          className="btn btn-secondary"
          onClick={() => {
            setSession(null);
            goHome();
          }}
        >
          {t.game.home}
        </button>
      </div>
    </main>
  );
}

/* ------------------------------ Settings ------------------------------ */

export function SettingsScreen() {
  const { t, settings, setSettings, confirm } = useApp();
  return (
    <main className="screen">
      <NavBar />
      <h1 className="large-title">{t.settings.title}</h1>

      <h2 className="section-title">{t.setup.intensity}</h2>
      <LevelPicker />

      <h2 className="section-title">{t.settings.language}</h2>
      <Segmented label={t.settings.language} value={settings.lang} options={LANGS.map((l) => ({ value: l.code, label: `${l.flag} ${l.label}` }))} onChange={(lang) => setSettings({ lang })} />

      <h2 className="section-title">{t.settings.theme}</h2>
      <Segmented<Theme>
        label={t.settings.theme}
        value={settings.theme}
        options={(['system', 'dark', 'light'] as Theme[]).map((v) => ({ value: v, label: t.settings.themes[v] }))}
        onChange={(theme) => setSettings({ theme })}
      />

      <h2 className="section-title">{t.common.settings}</h2>
      <div className="group">
        <Cell icon="🔊" iconBg="#FF375F" title={t.settings.sound}>
          <Switch label={t.settings.sound} checked={settings.sound} onChange={(sound) => setSettings({ sound })} />
        </Cell>
        {settings.sound && (
          <Cell icon="🔕" iconBg="#8E8E93" title={t.settings.soundSilent} sub={t.settings.soundSilentSub}>
            <Switch label={t.settings.soundSilent} checked={settings.soundSilent} onChange={(soundSilent) => setSettings({ soundSilent })} />
          </Cell>
        )}
        <Cell icon="📳" iconBg="#5E5CE6" title={t.settings.haptics}>
          <Switch label={t.settings.haptics} checked={settings.haptics} onChange={(haptics) => setSettings({ haptics })} />
        </Cell>
        <Cell
          icon="💧"
          iconBg="#0A84FF"
          title={t.settings.water}
          sub={t.settings.waterEvery(settings.waterEvery)}
          onClick={() => {
            const steps = [0, 10, 15, 25];
            setSettings({ waterEvery: steps[(steps.indexOf(settings.waterEvery) + 1) % steps.length] });
          }}
          chevron
        />
      </div>

      <InstallSection />

      <h2 className="section-title">{t.settings.privacy}</h2>
      <div className="group">
        <div className="cell">
          <span className="cell-main cell-sub" style={{ fontSize: 15 }}>
            🔒 {t.settings.privacyText}
          </span>
        </div>
      </div>

      <div className="stack" style={{ marginTop: 26 }}>
        <button
          className="btn btn-danger"
          onClick={async () => {
            if (await confirm({ title: t.settings.reset, body: t.settings.resetConfirm, ok: t.common.remove, destructive: true })) {
              clearAll();
              location.reload();
            }
          }}
        >
          {t.settings.reset}
        </button>
      </div>
      <p className="footnote" style={{ textAlign: 'center', marginTop: 18 }}>
        {t.settings.responsible}
        <br />
        {t.settings.version} {__APP_VERSION__}
      </p>
    </main>
  );
}

/* ------------------------------ Custom cards ------------------------------ */

export function CustomCards() {
  const { t, custom, setCustom, push } = useApp();
  const [text, setText] = useState('');
  const add = () => {
    const c = cleanCard(text);
    if (!c || custom.length >= MAX_CUSTOM) return;
    setCustom([c, ...custom]);
    setText('');
    sfx.tap();
  };
  return (
    <main className="screen">
      <NavBar />
      <h1 className="large-title">{t.custom.title}</h1>
      <p className="subtitle">{t.custom.hint}</p>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault();
          add();
        }}
      >
        <textarea
          className="text-field"
          value={text}
          maxLength={MAX_CARD}
          onChange={(e) => setText(e.target.value)}
          placeholder={t.custom.placeholder}
          aria-label={t.custom.placeholder}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              add();
            }
          }}
        />
        <button className="btn btn-tinted" type="submit" disabled={!cleanCard(text)}>
          <Plus width={20} height={20} /> {t.common.add}
        </button>
      </form>
      <div style={{ marginTop: 16 }}>
        {custom.length === 0 ? (
          <div className="empty">✍️ {t.custom.empty}</div>
        ) : (
          <div className="group">
            {custom.map((c, i) => (
              <div className="cell" key={`${i}-${c}`}>
                <span className="cell-main" style={{ fontSize: 16 }}>{c}</span>
                <button className="delete-btn" onClick={() => setCustom(custom.filter((_, j) => j !== i))} aria-label={t.common.remove}>
                  <Trash width={20} height={20} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
      <p className="footnote">{t.custom.inMix}</p>
      <div className="spacer" />
      {custom.length > 0 && (
        <button className="btn btn-primary" style={{ marginTop: 24 }} onClick={() => push({ name: 'setup', mode: 'custom' })}>
          {t.custom.playDeck}
        </button>
      )}
    </main>
  );
}

/* ------------------------------ Classic games rulebook ------------------------------ */

export function Classics() {
  const { t, settings } = useApp();
  const [open, setOpen] = useState<ClassicGame | null>(null);
  const games = CLASSICS[settings.lang];
  return (
    <main className="screen">
      <NavBar />
      <h1 className="large-title">📖 {t.rules.classics}</h1>
      <p className="subtitle">{t.rules.classicsSub}</p>
      <div className="group">
        {games.map((g) => (
          <Cell key={g.id} icon={g.emoji} iconBg="var(--fill)" title={g.name} sub={g.needs} onClick={() => setOpen(g)} chevron />
        ))}
      </div>
      {open && (
        <Sheet title={open.name} onClose={() => setOpen(null)}>
          <div className="rules-hero" style={{ ['--tile' as string]: '#3A3A3C' }}>
            <span className="rules-hero-emoji" aria-hidden="true">{open.emoji}</span>
            <div className="rules-hero-name">{open.name}</div>
          </div>
          <ClassicDemo id={open.id} />
          <RulesBody rules={open} color="#FF7A45" />
        </Sheet>
      )}
    </main>
  );
}
