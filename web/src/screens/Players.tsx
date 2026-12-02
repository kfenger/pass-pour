import { useState } from 'react';
import { useApp } from '../app-context';
import { PLAYER_COLORS } from '../game/modes';
import { cryptoRng, shuffle, uid } from '../game/random';
import { MAX_NAME, MAX_PLAYERS, cleanName } from '../sanitize';
import { Avatar, NavBar } from '../ui/kit';
import { Plus, Shuffle, Trash } from '../ui/icons';
import { sfx } from '../feedback';

export function Players() {
  const { t, players, setPlayers, route, replace, confirm } = useApp();
  const [name, setName] = useState('');
  const then = route.name === 'players' ? route.then : undefined;

  const add = () => {
    const n = cleanName(name);
    if (!n || players.length >= MAX_PLAYERS) return;
    const used = new Set(players.map((p) => p.color));
    const color = PLAYER_COLORS.findIndex((_, i) => !used.has(i));
    setPlayers([...players, { id: uid(), name: n, color: color === -1 ? players.length % PLAYER_COLORS.length : color }]);
    setName('');
    sfx.tap();
  };

  return (
    <main className="screen players-screen">
      <NavBar
        right={
          players.length > 1 && (
            <button className="icon-btn" onClick={() => setPlayers(shuffle(cryptoRng, players))} aria-label={t.players.shuffle}>
              <Shuffle />
            </button>
          )
        }
      />
      <h1 className="large-title">{t.players.title}</h1>
      <p className="subtitle">{t.players.hint}</p>

      <form
        className="row"
        onSubmit={(e) => {
          e.preventDefault();
          add();
        }}
      >
        <input
          className="text-field"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={t.players.placeholder}
          maxLength={MAX_NAME}
          autoComplete="off"
          autoCapitalize="words"
          enterKeyHint="done"
          aria-label={t.players.placeholder}
        />
        <button className="btn btn-primary" style={{ width: 54, padding: 0 }} type="submit" disabled={!cleanName(name) || players.length >= MAX_PLAYERS} aria-label={t.common.add}>
          <Plus width={24} height={24} />
        </button>
      </form>

      <div style={{ marginTop: 16 }}>
        {players.length === 0 ? (
          <div className="empty">👥 {t.players.empty}</div>
        ) : (
          <div className="group">
            {players.map((p) => (
              <div className="cell" key={p.id}>
                <Avatar name={p.name} color={p.color} />
                <span className="cell-main cell-title">{p.name}</span>
                <button className="delete-btn" onClick={() => setPlayers(players.filter((x) => x.id !== p.id))} aria-label={`${t.common.remove} ${p.name}`}>
                  <Trash width={20} height={20} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
      <p className="footnote">
        {players.length}/{MAX_PLAYERS}
      </p>

      <div className="spacer" />
      <div className="stack" style={{ marginTop: 24 }}>
        {then ? (
          <button className="btn btn-primary" onClick={() => replace({ name: 'setup', mode: then })}>
            {t.common.continue}
          </button>
        ) : null}
        {players.length > 0 && (
          <button
            className="btn btn-danger"
            onClick={async () => {
              if (await confirm({ title: t.players.clear, ok: t.common.remove, destructive: true })) setPlayers([]);
            }}
          >
            {t.players.clear}
          </button>
        )}
      </div>
    </main>
  );
}
