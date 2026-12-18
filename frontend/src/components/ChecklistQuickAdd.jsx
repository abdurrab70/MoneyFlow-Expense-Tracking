import { useMemo, useState } from 'react';
import { Plus, CheckCircle2, Circle, Trash2, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAddNoteMutation, useUpdateNoteMutation } from '../services/api.js';

const emptyDraft = () => ({ title: '', cost: '' });

function SavedChecklistRow({ note, onToggle, onDelete }) {
  const [title, setTitle] = useState(note.title);
  const [cost, setCost] = useState(String(note.cost));
  const [update, { isLoading }] = useUpdateNoteMutation();
  async function saveChanges() {
    if (!title.trim() || cost === '' || !Number.isFinite(Number(cost)) || Number(cost) < 0) {
      toast.error('Enter a valid title and amount.'); setTitle(note.title); setCost(String(note.cost)); return;
    }
    if (title.trim() === note.title && Number(cost) === note.cost) return;
    try { await update({ id: note._id, title: title.trim(), description: note.description || '', cost: Number(cost) }).unwrap(); }
    catch (error) { toast.error(error.data?.message || 'Could not update checklist item'); setTitle(note.title); setCost(String(note.cost)); }
  }
  return <div className={`!relative !grid !min-w-0 !grid-cols-[minmax(0,1fr)_minmax(76px,.52fr)_28px_28px] !items-center !gap-1.5 !py-0 last:!border-b-0 max-[420px]:!grid-cols-[minmax(0,1fr)_64px_24px_24px] ${note.isCompleted ? 'completed' : ''}`}>
    <input className="!h-[34px] !w-full !min-w-0 !border !border-solid !border-[#414957] !bg-[#323845] !px-2 !py-[5px] !text-xs !text-[#D8DEE9] placeholder:!text-[#A0A9B8] focus:!border-[#90D5FF] focus:!outline-none max-[420px]:!px-1.5 max-[420px]:!text-[11px]" aria-label="Checklist title" value={title} maxLength={120} onChange={(event) => setTitle(event.target.value)} onBlur={saveChanges} onKeyDown={(event) => { if (event.key === 'Enter') event.currentTarget.blur(); }} />
    <input className="!h-[34px] !w-full !min-w-0 !border !border-solid !border-[#414957] !bg-[#323845] !px-2 !py-[5px] !text-xs !text-[#D8DEE9] focus:!border-[#90D5FF] focus:!outline-none max-[420px]:!px-1.5 max-[420px]:!text-[11px]" aria-label="Checklist amount" type="number" min="0" step="0.01" value={cost} onChange={(event) => setCost(event.target.value)} onBlur={saveChanges} onKeyDown={(event) => { if (event.key === 'Enter') event.currentTarget.blur(); }} />
    <button className="!grid !h-8 !w-8 !shrink-0 !place-items-center !border !border-solid !border-[#414957] !bg-[#90D5FF] !text-[#22262E] hover:!bg-[#A9DFFF] hover:!border-[#A9DFFF]" onClick={onToggle} aria-label={note.isCompleted ? 'Mark pending' : 'Record expense'} title={note.isCompleted ? 'Mark as pending' : 'Record expense'}>{note.isCompleted ? <CheckCircle2 size={19}/> : <Circle size={19}/>}</button>
    <button className="!grid !h-8 !w-8 !shrink-0 !place-items-center !border !border-solid !border-[#414957] !bg-[#323845] !text-[#A0A9B8] hover:!text-[#D8DEE9]" onClick={onDelete} title="Delete item" aria-label="Delete checklist item"><Trash2 size={15}/></button>
    {isLoading && <span className="quick-row-saving">Saving…</span>}
  </div>;
}

export default function ChecklistQuickAdd({ notes = [], onToggle, onDelete }) {
  // Keep one permanent draft row. Typing never creates/remounts another input row.
  const [draft, setDraft] = useState(emptyDraft);
  const [addNote] = useAddNoteMutation();
  const [saving, setSaving] = useState(false);
  const orderedNotes = useMemo(() => [...notes].sort((a, b) => new Date(a.createdAt || 0) - new Date(b.createdAt || 0)), [notes]);

  async function persist() {
    if (saving) return;
    if (!draft.title.trim() || draft.cost === '' || !Number.isFinite(Number(draft.cost)) || Number(draft.cost) <= 0) {
      toast.error('Add an item title and a valid amount first.'); return;
    }
    setSaving(true);
    try {
      await addNote({ title: draft.title.trim(), cost: Number(draft.cost) }).unwrap();
      setDraft(emptyDraft());
      toast.success('Checklist item saved');
    } catch (error) { toast.error(error.data?.message || 'Could not save checklist item'); }
    finally { setSaving(false); }
  }

  return <div className="!my-px !flex !min-w-0 !flex-col !border-0 !outline-none !bg-transparent !p-0 !shadow-none" id="checklist-items" aria-label="Cost checklist items">
    <div className="!grid !grid-cols-[minmax(0,1fr)_minmax(76px,.52fr)_28px_28px] !items-center !gap-2 !px-0 !py-px !text-[10px] !font-semibold !text-[#A0A9B8] max-[420px]:!grid-cols-[minmax(0,1fr)_64px_24px_24px]"><span>Item</span><span>Amount</span><span /><span /></div>
    <div className="!grid !min-w-0 !grid-cols-[minmax(0,1fr)_minmax(76px,.52fr)_28px_28px] !items-center !gap-1.5 !border-0 !py-0 max-[420px]:!grid-cols-[minmax(0,1fr)_64px_24px_24px]">
      <input className="!h-[34px] !w-full !min-w-0 !border !border-solid !border-[#414957] !bg-[#323845] !px-2 !py-[5px] !text-xs !text-[#D8DEE9] placeholder:!text-[#A0A9B8] focus:!border-[#90D5FF] focus:!outline-none max-[420px]:!px-1.5 max-[420px]:!text-[11px]" aria-label="New checklist title" placeholder="e.g. Electricity bill" maxLength={120} value={draft.title} onChange={(event) => setDraft((current) => ({ ...current, title: event.target.value }))} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); document.getElementById('checklist-draft-amount')?.focus(); } }} />
      <input className="!h-[34px] !w-full !min-w-0 !border !border-solid !border-[#414957] !bg-[#323845] !px-2 !py-[5px] !text-xs !text-[#D8DEE9] placeholder:!text-[#A0A9B8] focus:!border-[#90D5FF] focus:!outline-none max-[420px]:!px-1.5 max-[420px]:!text-[11px]" id="checklist-draft-amount" aria-label="New checklist amount" type="number" min="0" max="999999999999" step="0.01" placeholder="0.00" value={draft.cost} onChange={(event) => setDraft((current) => ({ ...current, cost: event.target.value }))} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); persist(); } }} />
      <button className="!grid !h-8 !w-8 !shrink-0 !place-items-center !border !border-solid !border-[#414957] !bg-[#90D5FF] !text-[#22262E] hover:!bg-[#A9DFFF] hover:!border-[#A9DFFF] disabled:!opacity-50" disabled={saving} onClick={() => persist()} aria-label="Add checklist item" title="Add checklist item"><Plus size={18} strokeWidth={2.6}/></button>
      <button className="!grid !h-8 !w-8 !shrink-0 !place-items-center !border !border-solid !border-[#414957] !bg-[#323845] !text-[#A0A9B8] hover:!text-[#D8DEE9] disabled:!opacity-50" disabled={saving || (!draft.title && !draft.cost)} onClick={() => setDraft(emptyDraft())} aria-label="Clear new checklist row" title="Clear input"><X size={15}/></button>
    </div>
    {orderedNotes.map((note) => <SavedChecklistRow key={note._id} note={note} onToggle={() => onToggle(note)} onDelete={() => onDelete(note)}/>)}
  </div>;
}
