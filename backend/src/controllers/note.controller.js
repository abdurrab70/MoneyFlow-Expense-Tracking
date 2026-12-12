import { asyncHandler } from '../utils/asyncHandler.js';
import * as noteService from '../services/note.service.js';

export const listNotes = asyncHandler(async (req, res) => {
  const notes = await noteService.listUserNotes(req.user._id);
  res.json({ success: true, notes });
});

export const createNote = asyncHandler(async (req, res) => {
  const note = await noteService.createUserNote(req.user._id, req.body);
  res.status(201).json({ success: true, note });
});

export const updateNote = asyncHandler(async (req, res) => {
  const note = await noteService.updateUserNote(req.user._id, req.params.id, req.body);
  res.json({ success: true, note });
});

export const setNoteCompletion = asyncHandler(async (req, res) => {
  const note = await noteService.setNoteCompletion(req.user._id, req.params.id, req.body.isCompleted);
  res.json({ success: true, note });
});

export const deleteNote = asyncHandler(async (req, res) => {
  await noteService.deleteUserNote(req.user._id, req.params.id);
  res.json({ success: true, message: 'Note deleted.' });
});

export const clearNotes = asyncHandler(async (req, res) => {
  await noteService.clearUserNotes(req.user._id);
  res.json({ success: true, message: 'Checklist cleared. Existing expenses were kept.' });
});
