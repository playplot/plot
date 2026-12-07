// A text field that offers people to @mention as you type, like X. Escape closes the list.
import { useRef, useState, type InputHTMLAttributes, type KeyboardEvent } from 'react';
import { accountHandle, castOf } from '@alter/core';
import { world } from './store';
import { nameOf } from './ui';
import { t } from './i18n';

type Props = Omit<InputHTMLAttributes<HTMLInputElement & HTMLTextAreaElement>, 'value' | 'onChange'> & {
  value: string;
  onChange: (v: string) => void;
  multiline?: boolean;
};

export function MentionField({ value, onChange, multiline, onKeyDown, ...rest }: Props) {
  const ref = useRef<HTMLInputElement & HTMLTextAreaElement>(null);
  const [options, setOptions] = useState<{ ids: number[]; start: number } | null>(null);
  const look = (text: string, caret: number) => {
    const before = text.slice(0, caret),
      match = before.match(/(?:^|\s)@([\p{L}\p{N}_.]*)$/u);
    if (!match) return setOptions(null);
    const s = world(),
      q = match[1].toLowerCase();
    const ids = castOf(s)
      .map((_, i) => i)
      .filter((a) => accountHandle(s, a).startsWith(q) || nameOf(a).toLowerCase().startsWith(q))
      .slice(0, 5);
    setOptions(ids.length ? { ids, start: before.lastIndexOf('@') } : null);
  };
  const pick = (a: number) => {
    const field = ref.current;
    if (!field || !options) return;
    const caret = field.selectionStart ?? value.length,
      tag = '@' + accountHandle(world(), a) + ' ';
    const next = value.slice(0, options.start) + tag + value.slice(caret);
    onChange(next);
    setOptions(null);
    requestAnimationFrame(() => {
      field.focus();
      field.setSelectionRange(options.start + tag.length, options.start + tag.length);
    });
  };
  const common = {
    ...rest,
    ref,
    dir: 'auto',
    value,
    onChange: (e: { target: HTMLInputElement | HTMLTextAreaElement }) => {
      onChange(e.target.value);
      look(e.target.value, e.target.selectionStart ?? e.target.value.length);
    },
    onKeyDown: (e: KeyboardEvent<HTMLInputElement & HTMLTextAreaElement>) => {
      if (e.key === 'Escape' && options) {
        e.preventDefault();
        e.stopPropagation();
        return setOptions(null);
      }
      onKeyDown?.(e);
    },
  };
  return (
    <>
      {multiline ? <textarea {...common} /> : <input autoComplete="off" {...common} />}
      {options && (
        <div className="mention-options" aria-label={t('Mention someone')}>
          {options.ids.map((a) => (
            <button type="button" className="mention-choice" key={a} onClick={() => pick(a)}>
              {nameOf(a)} <small>@{accountHandle(world(), a)}</small>
            </button>
          ))}
        </div>
      )}
    </>
  );
}
