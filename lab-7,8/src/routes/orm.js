const express = require('express');
const { Category, Task, Tag, User, Profile } = require('../models');
const router = express.Router();
const { validateTask, validateId } = require('../validators/records');

router.get('/tasks', async (req, res, next) => {
  try {
    const tasks = await Task.findAll({ include: [{ model: Category }, { model: Tag }], order: [['createdAt', 'DESC']] });
    res.json(tasks);
  } catch (e) { next(e); }
});

router.post('/tasks', async (req, res, next) => {
  try {
    validateTask(req.body);
    const { title, description, status, dueDate, categoryId, tags = [] } = req.body;
    const task = await Task.create({ title, description, status, dueDate, categoryId: categoryId || null });
    if (tags.length) {
      const tagRecords = await Promise.all(tags.map(name => Tag.findOrCreate({ where: { name: name.trim() } }).then(([tag]) => tag)));
      await task.setTags(tagRecords);
    }
    res.status(201).json(await Task.findByPk(task.id, { include: [Category, Tag] }));
  } catch (e) { next(e); }
});

router.put('/tasks/:id', async (req, res, next) => {
  try {
    validateId(req.params.id); validateTask(req.body);
    const task = await Task.findByPk(req.params.id);
    if (!task) return res.status(404).json({ message: 'Тапсырма табылмады.' });
    const { tags, ...fields } = req.body;
    await task.update(fields);
    if (Array.isArray(tags)) {
      const tagRecords = await Promise.all(tags.map(name => Tag.findOrCreate({ where: { name: name.trim() } }).then(([tag]) => tag)));
      await task.setTags(tagRecords);
    }
    res.json(await Task.findByPk(task.id, { include: [Category, Tag] }));
  } catch (e) { next(e); }
});

router.delete('/tasks/:id', async (req, res, next) => {
  try {
    validateId(req.params.id);
    const task = await Task.findByPk(req.params.id);
    if (!task) return res.status(404).json({ message: 'Тапсырма табылмады.' });
    await task.destroy(); res.json({ message: 'Sequelize жазбасы жойылды.' });
  } catch (e) { next(e); }
});

router.get('/relations', async (req, res, next) => {
  try {
    const users = await User.findAll({ include: [Profile] });
    const categories = await Category.findAll({ include: [Task] });
    const tasks = await Task.findAll({ include: [Tag] });
    res.json({ oneToOne: users, oneToMany: categories, manyToMany: tasks });
  } catch (e) { next(e); }
});

router.get('/categories', async (req, res, next) => {
  try { res.json(await Category.findAll({ include: [Task], order: [['name', 'ASC']] })); }
  catch (e) { next(e); }
});

module.exports = router;
