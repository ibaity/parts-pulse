import { useEffect, useRef, useState } from 'react';
import { Input } from '@/components/ui/input';
import { Loader2, Check, Pencil } from 'lucide-react';

// A number edited in place (minimum, order quantity): click it, type, Enter (or leaving the field) saves, Escape cancels.
export default function NumberEditor({ value, onSave, title, label, buttonClassName, size = 'md' }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [saving, setSaving] = useState(false);
  const inputRef = useRef(null);
  const savingRef = useRef(false);

  useEffect(() => { if (editing) inputRef.current?.select(); }, [editing]);

  const start = (e) => {
    e.stopPropagation();
    setDraft(value === null || value === undefined ? '' : String(value));
    setEditing(true);
  };
  const save = async () => {
    if (savingRef.current) return; // Enter disables the field, which can fire blur → save a second time
    const next = Number(draft);
    if (draft.trim() === '' || !Number.isFinite(next) || next < 0 || next === Number(value)) {
      setEditing(false);
      return;
    }
    savingRef.current = true;
    setSaving(true);
    const ok = await onSave(Math.round(next));
    savingRef.current = false;
    setSaving(false);
    if (ok) setEditing(false);
  };

  if (editing) {
    return (
      <span className="inline-flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
        <Input
          ref={inputRef}
          type="number"
          min={0}
          step={1}
          inputMode="numeric"
          value={draft}
          disabled={saving}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') save();
            if (e.key === 'Escape') setEditing(false);
          }}
          onBlur={save}
          className={`${size === 'sm' ? 'h-10 md:h-8 w-20' : 'h-10 md:h-8 w-16'} px-2 text-right tabular-nums`}
          aria-label={label}
        />
        {saving
          ? <Loader2 className="w-3.5 h-3.5 animate-spin text-muted-foreground" />
          : <button onMouseDown={(e) => e.preventDefault()} onClick={save} className="p-1 rounded hover:bg-primary/10 text-primary" aria-label={`Save ${label.toLowerCase()}`}><Check className="w-3.5 h-3.5" /></button>}
      </span>
    );
  }
  return (
    <button
      onClick={start}
      className={buttonClassName || 'group inline-flex items-center gap-1 px-2 py-2 md:px-1.5 md:py-0.5 -mr-1.5 rounded hover:bg-muted tabular-nums'}
      title={title}
      aria-label={`Edit ${label.toLowerCase()}`}
    >
      <Pencil className="w-3 h-3 opacity-60 md:opacity-0 md:group-hover:opacity-60 group-focus-visible:opacity-60 transition-opacity shrink-0" />
      {value ?? '—'}
    </button>
  );
}
