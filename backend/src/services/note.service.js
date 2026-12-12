import mongoose from 'mongoose';
import Note from '../models/Note.js';
import Transaction from '../models/Transaction.js';
import { AppError } from '../utils/appError.js';
import { assertMoney } from '../utils/finance.js';

export async function listUserNotes(userId) {
  return Note.find({ user: userId }).sort({ isCompleted: 1, createdAt: -1 }).lean();
}

export async function createUserNote(userId, input) {
  const [note] = await Note.create([{
    user: userId,
    title: input.title.trim(),
    description: input.description?.trim() || '',
    cost: input.cost === undefined ? 0 : assertMoney(input.cost, { allowZero: true, field: 'cost' }),
  }]);
  return note;
}

export async function updateUserNote(userId, noteId, input) {
  const session = await mongoose.startSession();
  let updated;
  try {
    await session.withTransaction(async () => {
      const note = await Note.findOne({ _id: noteId, user: userId }).session(session);
      if (!note) throw new AppError('Note not found.', 404, 'NOTE_NOT_FOUND');

      if (input.title !== undefined) note.title = input.title.trim();
      if (input.description !== undefined) note.description = input.description.trim();
      if (input.cost !== undefined) note.cost = assertMoney(input.cost, { allowZero: true, field: 'cost' });

      if (note.isCompleted && (input.title !== undefined || input.description !== undefined || input.cost !== undefined || input.date !== undefined || input.paymentMethod !== undefined)) {
        if (note.cost === 0) {
          if (note.linkedTransaction) {
            const deleted = await Transaction.deleteOne({ _id: note.linkedTransaction, user: userId, sourceNote: note._id, type: 'expense' }, { session });
            if (deleted.deletedCount !== 1) throw new AppError('Linked checklist expense could not be verified.', 409, 'NOTE_EXPENSE_LINK_INVALID');
          }
          note.linkedTransaction = null;
        } else if (note.linkedTransaction) {
          const result = await Transaction.updateOne(
            { _id: note.linkedTransaction, user: userId, sourceNote: note._id, type: 'expense' },
            { $set: { category: note.title, amount: note.cost, description: `${note.title}${note.description ? ` — ${note.description}` : ''}`, ...(input.date !== undefined ? { date: new Date(input.date) } : {}), ...(input.paymentMethod !== undefined ? { paymentMethod: input.paymentMethod } : {}) } },
            { session, runValidators: true },
          );
          if (result.matchedCount !== 1) throw new AppError('Linked checklist expense could not be verified.', 409, 'NOTE_EXPENSE_LINK_INVALID');
        } else {
          const [expense] = await Transaction.create([{
            user: userId, type: 'expense', amount: note.cost, category: note.title,
            description: `${note.title}${note.description ? ` — ${note.description}` : ''}`, date: note.completedAt || new Date(),
            paymentMethod: 'Other', sourceNote: note._id,
          }], { session });
          note.linkedTransaction = expense._id;
        }
      }

      await note.save({ session });
      updated = note;
    });
  } finally {
    await session.endSession();
  }
  return updated;
}

export async function setNoteCompletion(userId, noteId, isCompleted) {
  const session = await mongoose.startSession();
  let updated;
  try {
    await session.withTransaction(async () => {
      const note = await Note.findOne({ _id: noteId, user: userId }).session(session);
      if (!note) throw new AppError('Note not found.', 404, 'NOTE_NOT_FOUND');

      // This is a desired-state operation, not a blind toggle: retries are idempotent.
      if (note.isCompleted === isCompleted) {
        updated = note;
        return;
      }

      if (isCompleted) {
        if (note.cost > 0) {
          const [expense] = await Transaction.create([{
            user: userId,
            type: 'expense',
            amount: assertMoney(note.cost, { field: 'cost' }),
            category: note.title,
            description: `${note.title}${note.description ? ` — ${note.description}` : ''}`,
            date: new Date(),
            paymentMethod: 'Other',
            sourceNote: note._id,
          }], { session });
          note.linkedTransaction = expense._id;
        }
        note.isCompleted = true;
        note.completedAt = new Date();
      } else {
        if (note.linkedTransaction) {
          const deleted = await Transaction.deleteOne({
            _id: note.linkedTransaction,
            user: userId,
            sourceNote: note._id,
            type: 'expense',
          }, { session });
          if (deleted.deletedCount !== 1) {
            throw new AppError('Linked checklist expense could not be verified; no changes were applied.', 409, 'NOTE_EXPENSE_LINK_INVALID');
          }
        }
        note.linkedTransaction = null;
        note.isCompleted = false;
        note.completedAt = null;
      }
      await note.save({ session });
      updated = note;
    });
  } catch (error) {
    if (error?.code === 11000) throw new AppError('This checklist item already has a linked expense. Refresh and try again.', 409, 'DUPLICATE_NOTE_EXPENSE');
    throw error;
  } finally {
    await session.endSession();
  }
  return updated;
}

export async function deleteUserNote(userId, noteId) {
  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      const note = await Note.findOne({ _id: noteId, user: userId }).session(session);
      if (!note) throw new AppError('Note not found.', 404, 'NOTE_NOT_FOUND');
      // A recorded checklist expense becomes a normal, independent expense.
      if (note.linkedTransaction) {
        const unlinked = await Transaction.updateOne(
          { _id: note.linkedTransaction, user: userId, sourceNote: note._id, type: 'expense' },
          { $set: { sourceNote: null } },
          { session },
        );
        if (unlinked.matchedCount !== 1) throw new AppError('Linked checklist expense could not be verified.', 409, 'NOTE_EXPENSE_LINK_INVALID');
      }
      await Note.deleteOne({ _id: note._id, user: userId }, { session });
    });
  } finally {
    await session.endSession();
  }
}

export async function clearUserNotes(userId) {
  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      const notes = await Note.find({ user: userId, linkedTransaction: { $ne: null } }).select('_id linkedTransaction').session(session).lean();
      if (notes.length) {
        const ids = notes.map((note) => note._id);
        await Transaction.updateMany(
          { user: userId, sourceNote: { $in: ids }, type: 'expense' },
          { $set: { sourceNote: null } },
          { session },
        );
      }
      await Note.deleteMany({ user: userId }, { session });
    });
  } finally {
    await session.endSession();
  }
}
