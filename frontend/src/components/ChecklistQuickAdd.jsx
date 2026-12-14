import { useMemo, useState } from 'react';
import { Check, CheckCircle2, ClipboardList, Circle, Trash2, X } from 'lucide-react';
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
  return <div className={`quick-checklist-row saved ${note.isCompleted ? 'completed' : ''}`}>
    <input aria-label="Checklist title" value={title} maxLength={120} onChange={(event) => setTitle(event.target.value)} onBlur={saveChanges} onKeyDown={(event) => { if (event.key === 'Enter') event.currentTarget.blur(); }} />
    <input aria-label="Checklist amount" type="number" min="0" step="0.01" value={cost} onChange={(event) => setCost(event.target.value)} onBlur={saveChanges} onKeyDown={(event) => { if (event.key === 'Enter') event.currentTarget.blur(); }} />
    <button className="check-button" onClick={onToggle} aria-label={note.isCompleted ? 'Mark pending' : 'Record expense'} title={note.isCompleted ? 'Mark as pending' : 'Record expense'}>{note.isCompleted ? <CheckCircle2 size={19}/> : <Circle size={19}/>}</button>
    <button className="icon-button subtle" onClick={onDelete} title="Delete item" aria-label="Delete checklist item"><Trash2 size={15}/></button>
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

  const isEmpty = orderedNotes.length === 0;
  return <div className={`quick-checklist${isEmpty ? ' is-empty' : ''}`} aria-label="Cost checklist items">
    {isEmpty ? <div className="checklist-empty-deco" aria-hidden="true">
      <span className="checklist-empty-ring" />
      <span className="checklist-empty-ring ring-2" />
      <span className="checklist-empty-dot dot-1" />
      <span className="checklist-empty-dot dot-2" />
      <span className="checklist-empty-dot dot-3" />
      <span className="checklist-empty-icon"><ClipboardList size={20} /></span>
    </div> : <div className="quick-checklist-head"><span>Item</span><span>Amount</span><span /><span /></div>}
    {isEmpty && <div className="checklist-empty-hint"><strong>Start your cost list</strong><small>Type a bill or planned cost, then add it</small></div>}
    <div className="quick-checklist-row draft fixed-checklist-draft">
      <input aria-label="New checklist title" placeholder="e.g. Electricity bill" maxLength={120} value={draft.title} onChange={(event) => setDraft((current) => ({ ...current, title: event.target.value }))} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); document.getElementById('checklist-draft-amount')?.focus(); } }} />
      <input id="checklist-draft-amount" aria-label="New checklist amount" type="number" min="0" max="999999999999" step="0.01" placeholder="0.00" value={draft.cost} onChange={(event) => setDraft((current) => ({ ...current, cost: event.target.value }))} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); persist(); } }} />
      <button className="check-button" disabled={saving} onClick={() => persist()} aria-label="Add checklist item" title="Add checklist item"><Check size={19}/></button>
      <button className="icon-button subtle" disabled={saving || (!draft.title && !draft.cost)} onClick={() => setDraft(emptyDraft())} aria-label="Clear new checklist row" title="Clear input"><X size={15}/></button>
    </div>
    {orderedNotes.map((note) => <SavedChecklistRow key={note._id} note={note} onToggle={() => onToggle(note)} onDelete={() => onDelete(note)}/>)}
  </div>;
}
