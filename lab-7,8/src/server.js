require('dotenv').config();
const express = require('express');
const path = require('path');
const cors = require('cors');
const { connectMongo } = require('./config/mongo');
const { connectMySQL } = require('./config/mysql');
const { sequelize, Category, Task, Tag, User, Profile } = require('./models');
const errorHandler = require('./middleware/errorHandler');
const notFound = require('./middleware/notFound');
const rateLimit = require('./middleware/rateLimit');

const app = express();
app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use('/api', rateLimit({ windowMs: 60_000, max: 120 }));
app.use(express.static(path.join(__dirname, '..', 'public')));

app.get('/api/health', async (req, res) => {
  const mongoose = require('mongoose');
  let mysql = false;
  try { await sequelize.authenticate(); mysql = true; } catch {}
  res.json({ mongo: mongoose.connection.readyState === 1, mysql, app: 'online' });
});
app.use('/api/notes', require('./routes/notes'));
app.use('/api/sql', require('./routes/sql'));
app.use('/api/orm', require('./routes/orm'));
app.use('/api/lab8', require('./routes/lab8'));
app.use(notFound);
app.use(errorHandler);

async function seed() {
  const defaults = [
    { name: 'Жұмыс', color: '#7868e6' },
    { name: 'Оқу', color: '#1ca78a' },
    { name: 'Жеке', color: '#e59b43' }
  ];
  for (const item of defaults) await Category.findOrCreate({ where: { name: item.name }, defaults: item });
  const user = await User.findOrCreate({ where: { email: 'admin@datahub.local' }, defaults: { name: 'DataHub Admin', email: 'admin@datahub.local' } });
  await Profile.findOrCreate({ where: { userId: user[0].id }, defaults: { userId: user[0].id, position: 'Administrator', bio: 'DataHub демонстрациялық пайдаланушы профилі.' } });
  const count = await Task.count();
  if (!count) {
    const work = await Category.findOne({ where: { name: 'Жұмыс' } });
    const study = await Category.findOne({ where: { name: 'Оқу' } });
    const first = await Task.create({ title: 'Деректер қорын байланыстыру', description: 'MySQL және Sequelize байланысын тексеру', status: 'Орындалуда', categoryId: work.id });
    const second = await Task.create({ title: 'MongoDB CRUD операцияларын тексеру', description: 'Құжаттарды қосу, оқу, жаңарту және жою', status: 'Жоспарда', categoryId: study.id });
    const tag = await Tag.findOrCreate({ where: { name: 'Зертхана' } });
    await first.addTag(tag[0]); await second.addTag(tag[0]);
  }
}

const PORT = process.env.PORT || 3000;
(async () => {
  try {
    await connectMongo();
    await connectMySQL();
    await sequelize.authenticate();
    await sequelize.sync();
    await seed();
    app.listen(PORT, () => console.log(`\nDataHub іске қосылды: http://localhost:${PORT}\n`));
  } catch (error) {
    console.error('\nҚосылу қатесі:', error.message);
    console.error('MongoDB және MySQL іске қосылғанын, .env параметрлерін тексеріңіз.');
    process.exit(1);
  }
})();
