import { useState } from 'react';
import { CheckCircle2, Circle, Trash2, SquarePen, Check, X } from 'lucide-react';
import toast from 'react-hot-toast';
import MoneyAmount from './MoneyAmount.jsx';
import { useUpdateNoteMutation } from '../services/api.js';

export default function ChecklistItem({ note, onToggle, onDelete }) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(note.title);
  const [cost, setCost] = useState(String(note.cost));
  const [update, { isLoading }] = useUpdateNoteMutation();
  async function save() {
    if (!title.trim() || cost === '' || !Number.isFinite(Number(cost)) || Number(cost) < 0) return toast.error('Enter a valid title and amount.');
    try {
      await update({ id: note._id, title: title.trim(), description: note.description || '', cost: Number(cost) }).unwrap();
      setEditing(false);
      toast.success('Checklist item updated');
    } catch (error) { toast.error(error.data?.message || 'Could not update item'); }
  }
  function cancel() { setTitle(note.title); setCost(String(note.cost)); setEditing(false); }
  return (
    <div className={`note-row checklist-item ${note.isCompleted ? 'completed' : ''} ${editing ? 'is-editing' : ''}`}>
      <button className="check-button" onClick={onToggle} aria-label={note.isCompleted ? 'Mark pending' : 'Mark complete'}>{note.isCompleted ? <CheckCircle2 size={20}/> : <Circle size={20}/>}</button>
      {editing ? <>
        <input className="inline-note-title" aria-label="Checklist item title" value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} />
        <input className="inline-note-cost" aria-label="Checklist item amount" type="number" min="0" step="0.01" value={cost} onChange={(e) => setCost(e.target.value)} />
        <button className="icon-button subtle" disabled={isLoading} onClick={save} title="Save changes" aria-label="Save changes"><Check size={16}/></button>
        <button className="icon-button subtle" onClick={cancel} title="Cancel" aria-label="Cancel editing"><X size={16}/></button>
      </> : <>
        <div className="note-info"><strong>{note.title}</strong>{note.description && <span>{note.description}</span>}</div>
        <strong className="note-cost"><MoneyAmount value={note.cost}/></strong>
        <button className="icon-button subtle" onClick={() => setEditing(true)} title="Edit item" aria-label="Edit item"><SquarePen size={15}/></button>
        <button className="icon-button subtle" onClick={onDelete} title="Delete item" aria-label="Delete item"><Trash2 size={15}/></button>
      </>}
    </div>
  );
}
