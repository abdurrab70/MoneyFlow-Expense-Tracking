import { useState } from 'react';
import toast from 'react-hot-toast';
import Modal from './Modal.jsx';
import { useAddNoteMutation, useUpdateNoteMutation } from '../services/api.js';

export default function NoteForm({ onClose, note = null }) {
  const editing = Boolean(note);
  const [add, { isLoading: adding }] = useAddNoteMutation();
  const [update, { isLoading: updating }] = useUpdateNoteMutation();
  const [form, setForm] = useState({ title: note?.title || '', description: note?.description || '', cost: note?.cost ?? '0' });
  const isLoading = adding || updating;

  async function submit(event) {
    event.preventDefault();
    const payload = { ...form, cost: Number(form.cost) };
    try {
      if (editing) await update({ id: note._id, ...payload }).unwrap();
      else await add(payload).unwrap();
      toast.success(editing ? 'Checklist item updated' : 'Checklist item added');
      onClose();
    } catch (error) {
      toast.error(error.data?.message || 'Could not save checklist item');
    }
  }

  return (
    <Modal title={editing ? 'Edit checklist item' : 'New checklist item'} onClose={onClose}>
      <form className="form-stack" onSubmit={submit}>
        <label>What do you need to do?<input autoFocus required maxLength="120" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder="e.g. Pay electricity bill" /></label>
        <label>Estimated cost<input type="number" min="0" max="999999999999" step="0.01" value={form.cost} onChange={(event) => setForm({ ...form, cost: event.target.value })} /></label>
        <label>Details (optional)<textarea rows="3" maxLength="300" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="Add a short note" /></label>
        {note?.isCompleted && <p className="form-hint">This item is completed. Saving changes will also update its linked expense without creating a duplicate.</p>}
        {!note?.isCompleted && <p className="form-hint">When checked, this cost is recorded as an expense. Unchecking reverses that linked expense.</p>}
        <button className="primary-button" disabled={isLoading}>{isLoading ? 'Saving…' : editing ? 'Save changes' : 'Add to checklist'}</button>
      </form>
    </Modal>
  );
}
