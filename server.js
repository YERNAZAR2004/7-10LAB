require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const mysql = require('mysql2/promise');
const { Sequelize, DataTypes } = require('sequelize');

const app = express();
app.use(express.json());

// MongoDB + Mongoose: schema және model
const productSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  price: { type: Number, required: true, min: 0 },
  category: { type: String, default: 'General', trim: true }
}, { timestamps: true });
const MongoProduct = mongoose.model('Product', productSchema);

// MySQL connection pool — әр сұранысқа жаңа connection ашпайды
const pool = mysql.createPool({
  host: process.env.MYSQL_HOST || '127.0.0.1',
  port: Number(process.env.MYSQL_PORT || 3306),
  user: process.env.MYSQL_USER || 'root',
  password: process.env.MYSQL_PASSWORD || '',
  database: process.env.MYSQL_DATABASE || 'lab7_db',
  waitForConnections: true, connectionLimit: 10, queueLimit: 0
});

// Sequelize ORM және екі модель арасындағы байланыс
const sequelize = new Sequelize(
  process.env.MYSQL_DATABASE || 'lab7_db',
  process.env.MYSQL_USER || 'root',
  process.env.MYSQL_PASSWORD || '',
  { host: process.env.MYSQL_HOST || '127.0.0.1',
    port: Number(process.env.MYSQL_PORT || 3306), dialect: 'mysql', logging: false }
);
const Category = sequelize.define('Category', {
  name: { type: DataTypes.STRING(100), allowNull: false, unique: true }
});
const SequelizeProduct = sequelize.define('SequelizeProduct', {
  name: { type: DataTypes.STRING(150), allowNull: false },
  price: { type: DataTypes.DECIMAL(10, 2), allowNull: false }
});
Category.hasMany(SequelizeProduct, { foreignKey: 'categoryId' });
SequelizeProduct.belongsTo(Category, { foreignKey: 'categoryId' });

app.get('/health', (_req, res) => res.json({ status: 'ok', service: 'lab-7' }));

// MongoDB CRUD
app.get('/api/mongo/products', async (_req, res, next) => {
  try { res.json(await MongoProduct.find().sort({ createdAt: -1 })); } catch (e) { next(e); }
});
app.post('/api/mongo/products', async (req, res, next) => {
  try { const item = await MongoProduct.create(req.body); res.status(201).json(item); } catch (e) { next(e); }
});
app.put('/api/mongo/products/:id', async (req, res, next) => {
  try {
    const item = await MongoProduct.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!item) return res.status(404).json({ message: 'Product not found' });
    res.json(item);
  } catch (e) { next(e); }
});
app.delete('/api/mongo/products/:id', async (req, res, next) => {
  try {
    const item = await MongoProduct.findByIdAndDelete(req.params.id);
    if (!item) return res.status(404).json({ message: 'Product not found' });
    res.json({ message: 'Deleted', id: item.id });
  } catch (e) { next(e); }
});

// mysql2: SQL, parameterized queries және Promise/async-await
app.get('/api/mysql/products', async (_req, res, next) => {
  try { const [rows] = await pool.execute('SELECT * FROM products ORDER BY id DESC'); res.json(rows); } catch (e) { next(e); }
});
app.post('/api/mysql/products', async (req, res, next) => {
  try {
    const { name, price, category = 'General' } = req.body;
    const [result] = await pool.execute('INSERT INTO products (name, price, category) VALUES (?, ?, ?)', [name, price, category]);
    res.status(201).json({ id: result.insertId, name, price, category });
  } catch (e) { next(e); }
});

// Sequelize ORM CRUD + association
app.get('/api/sequelize/products', async (_req, res, next) => {
  try { res.json(await SequelizeProduct.findAll({ include: Category })); } catch (e) { next(e); }
});
app.post('/api/sequelize/categories', async (req, res, next) => {
  try { res.status(201).json(await Category.create({ name: req.body.name })); } catch (e) { next(e); }
});
app.post('/api/sequelize/products', async (req, res, next) => {
  try {
    const item = await SequelizeProduct.create({ name: req.body.name, price: req.body.price, categoryId: req.body.categoryId || null });
    res.status(201).json(item);
  } catch (e) { next(e); }
});

app.use((err, _req, res, _next) => {
  console.error(err);
  if (err.name === 'ValidationError') return res.status(400).json({ message: err.message });
  res.status(500).json({ message: 'Database/server error', detail: err.message });
});

async function start() {
  // Mongo қосылымы
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/lab7_db');
  // MySQL-ді тексеріп, кестені дайындау
  await pool.query(`CREATE TABLE IF NOT EXISTS products (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    price DECIMAL(10,2) NOT NULL,
    category VARCHAR(100) DEFAULT 'General'
  )`);
  // Sequelize кестелерін модельдерден синхрондау
  await sequelize.authenticate();
  await sequelize.sync();
  const port = process.env.PORT || 3007;
  app.listen(port, () => console.log(`Lab 7 server: http://localhost:${port}`));
}
start().catch(err => { console.error('Startup/DB connection failed:', err.message); process.exit(1); });
