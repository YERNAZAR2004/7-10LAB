const express = require('express');
const { pool } = require('../config/mysql');
const router = express.Router();
const { validateTask, validateId } = require('../validators/records');

router.get('/tasks', async (req, res, next) => {
  try {
    const [rows] = await pool.execute(`SELECT t.id, t.title, t.description, t.status, t.due_date, t.created_at,
      c.name AS category_name FROM tasks t LEFT JOIN categories c ON c.id=t.category_id ORDER BY t.created_at DESC`);
    res.json(rows);
  } catch (e) { next(e); }
});

router.post('/tasks', async (req, res, next) => {
  try {
    validateTask(req.body);
    const { title, description = '', status = 'Жоспарда', categoryId = null, dueDate = null } = req.body;
    const [result] = await pool.execute(
      'INSERT INTO tasks (title, description, status, category_id, due_date, created_at, updated_at) VALUES (?, ?, ?, ?, ?, NOW(), NOW())',
      [title.trim(), description, status, categoryId || null, dueDate || null]
    );
    const [rows] = await pool.execute('SELECT * FROM tasks WHERE id = ?', [result.insertId]);
    res.status(201).json(rows[0]);
  } catch (e) { next(e); }
});

router.put('/tasks/:id', async (req, res, next) => {
  try {
    validateId(req.params.id); validateTask(req.body);
    const { title, description = '', status = 'Жоспарда', categoryId = null, dueDate = null } = req.body;
    const [result] = await pool.execute(
      'UPDATE tasks SET title=?, description=?, status=?, category_id=?, due_date=?, updated_at=NOW() WHERE id=?',
      [title, description, status, categoryId || null, dueDate || null, req.params.id]
    );
    if (!result.affectedRows) return res.status(404).json({ message: 'Тапсырма табылмады.' });
    res.json({ message: 'MySQL жазбасы жаңартылды.' });
  } catch (e) { next(e); }
});

router.delete('/tasks/:id', async (req, res, next) => {
  try {
    validateId(req.params.id);
    const [result] = await pool.execute('DELETE FROM tasks WHERE id=?', [req.params.id]);
    if (!result.affectedRows) return res.status(404).json({ message: 'Тапсырма табылмады.' });
    res.json({ message: 'MySQL жазбасы жойылды.' });
  } catch (e) { next(e); }
});

router.get('/categories', async (req, res, next) => {
  try { const [rows] = await pool.execute('SELECT * FROM categories ORDER BY name'); res.json(rows); }
  catch (e) { next(e); }
});

module.exports = router;
