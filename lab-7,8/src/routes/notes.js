const express = require('express');
const Note = require('../models/Note');
const router = express.Router();
const { validateMongo, validateId } = require('../validators/records');

router.get('/', async (req, res, next) => {
  try {
    const { q, category } = req.query;
    const filter = {};
    if (q) filter.$or = [{ title: { $regex: q, $options: 'i' } }, { content: { $regex: q, $options: 'i' } }];
    if (category) filter.category = category;
    res.json(await Note.find(filter).sort({ createdAt: -1 }).lean());
  } catch (e) { next(e); }
});

router.post('/', async (req, res, next) => {
  try {
    validateMongo(req.body);
    const { title, category, content, priority } = req.body;
    res.status(201).json(await Note.create({ title, category, content, priority }));
  } catch (e) { next(e); }
});

router.put('/:id', async (req, res, next) => {
  try {
    validateId(req.params.id, 'mongo'); validateMongo(req.body);
    const note = await Note.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!note) return res.status(404).json({ message: 'Жазба табылмады.' });
    res.json(note);
  } catch (e) { next(e); }
});

router.delete('/:id', async (req, res, next) => {
  try {
    validateId(req.params.id, 'mongo');
    const note = await Note.findByIdAndDelete(req.params.id);
    if (!note) return res.status(404).json({ message: 'Жазба табылмады.' });
    res.json({ message: 'Жазба жойылды.' });
  } catch (e) { next(e); }
});

module.exports = router;
