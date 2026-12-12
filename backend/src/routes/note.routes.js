import { Router } from 'express';
import { protect } from '../middleware/auth.middleware.js';
import { validateRequest } from '../middleware/validate.middleware.js';
import { listNotes, createNote, updateNote, setNoteCompletion, deleteNote, clearNotes } from '../controllers/note.controller.js';
import { createNoteValidator, updateNoteValidator, toggleNoteValidator, idParamValidator } from '../validators/finance.validators.js';

const router = Router();
router.use(protect);
router.get('/', listNotes);
router.post('/', createNoteValidator, validateRequest, createNote);
router.patch('/:id', updateNoteValidator, validateRequest, updateNote);
// Send { "isCompleted": true|false }; desired-state requests are idempotent.
router.patch('/:id/toggle', toggleNoteValidator, validateRequest, setNoteCompletion);
router.delete('/', clearNotes);
router.delete('/:id', idParamValidator, validateRequest, deleteNote);
export default router;
