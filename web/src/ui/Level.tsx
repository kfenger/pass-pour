import { useState } from 'react';
import { useApp } from '../app-context';
import type { Level } from '../content/types';
import { Segmented } from './kit';

export const LEVEL_EMOJI = ['😌', '🎉', '🌶️'] as const;

/** Calm / Party / Spicy — the card level. Spicy asks for a confirmation. */
export function LevelPicker({ value, onChange }: { value?: Level; onChange?: (l: Level) => void }) {
  const { t, settings, setSettings, confirm, ageOk } = useApp();
  const adult = ageOk === 'drinks';
  const cur = Math.min(value ?? settings.level, adult ? 3 : 2) as Level;
  const set = async (level: Level) => {
    if (level === 3 && cur !== 3 && !(await confirm({ title: '🌶️ 18+', body: t.setup.spicyConfirm, ok: t.common.yes, cancel: t.common.no }))) return;
    if (onChange) onChange(level);
    else setSettings({ level });
  };
  return (
    <>
      <Segmented<Level>
        label={t.setup.intensity}
        value={cur}
        options={([1, 2, 3] as Level[]).filter((l) => l < 3 || adult).map((l) => ({ value: l, label: `${LEVEL_EMOJI[l - 1]} ${t.setup.levels[l - 1]}` }))}
        onChange={(l) => void set(l)}
      />
      <p className="footnote">{t.setup.levelHints[cur - 1]}</p>
    </>
  );
}

/** A short note: which level is on, with a tap to change it. */
export function LevelNote({ value, onChange, readOnly }: { value?: Level; onChange?: (l: Level) => void; readOnly?: boolean }) {
  const { t, settings } = useApp();
  const [open, setOpen] = useState(false);
  const cur = (value ?? settings.level) as Level;
  return (
    <div className="level-note">
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <span>
          {LEVEL_EMOJI[cur - 1]} {t.setup.intensity}: <b>{t.setup.levels[cur - 1]}</b>
          <span className="level-hint"> · {t.setup.levelHints[cur - 1]}</span>
        </span>
        {!readOnly && (
          <button className="link-btn" onClick={() => setOpen(!open)} aria-expanded={open}>
            {open ? t.common.done : t.setup.change}
          </button>
        )}
      </div>
      {open && !readOnly && (
        <div style={{ marginTop: 8 }}>
          <LevelPicker value={value} onChange={onChange} />
        </div>
      )}
    </div>
  );
}
