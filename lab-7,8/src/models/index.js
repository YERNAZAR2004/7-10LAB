const { Sequelize, DataTypes } = require('sequelize');

const sequelize = new Sequelize(
  process.env.MYSQL_DATABASE || 'datahub_lab7',
  process.env.MYSQL_USER || 'root',
  process.env.MYSQL_PASSWORD || '',
  {
    host: process.env.MYSQL_HOST || '127.0.0.1',
    port: Number(process.env.MYSQL_PORT || 3306),
    dialect: 'mysql',
    logging: false,
    pool: { max: 10, min: 0, acquire: 30000, idle: 10000 }
  }
);

const Category = sequelize.define('Category', {
  name: { type: DataTypes.STRING(80), allowNull: false, unique: true },
  color: { type: DataTypes.STRING(20), allowNull: false, defaultValue: '#7c6cf2' }
}, { tableName: 'categories', underscored: true });

const Task = sequelize.define('Task', {
  title: { type: DataTypes.STRING(150), allowNull: false },
  description: { type: DataTypes.TEXT, allowNull: true },
  status: { type: DataTypes.ENUM('Жоспарда', 'Орындалуда', 'Аяқталды'), defaultValue: 'Жоспарда' },
  dueDate: { type: DataTypes.DATEONLY, allowNull: true, field: 'due_date' }
}, { tableName: 'tasks', underscored: true });

const Tag = sequelize.define('Tag', {
  name: { type: DataTypes.STRING(50), allowNull: false, unique: true }
}, { tableName: 'tags', underscored: true });

const User = sequelize.define('User', {
  name: { type: DataTypes.STRING(100), allowNull: false },
  email: { type: DataTypes.STRING(150), allowNull: false, unique: true }
}, { tableName: 'users', underscored: true });
const Profile = sequelize.define('Profile', {
  bio: { type: DataTypes.TEXT, allowNull: true },
  position: { type: DataTypes.STRING(80), allowNull: true }
}, { tableName: 'profiles', underscored: true });

// One-to-Many: бір санатта бірнеше тапсырма болуы мүмкін.
Category.hasMany(Task, { foreignKey: { name: 'categoryId', field: 'category_id' }, onDelete: 'SET NULL' });
Task.belongsTo(Category, { foreignKey: { name: 'categoryId', field: 'category_id' } });

// Many-to-Many: бір тапсырмада бірнеше тег, бір тег бірнеше тапсырмада болады.
Task.belongsToMany(Tag, { through: 'task_tags', foreignKey: 'task_id', otherKey: 'tag_id' });
Tag.belongsToMany(Task, { through: 'task_tags', foreignKey: 'tag_id', otherKey: 'task_id' });

// One-to-One: әр пайдаланушының бір профилі болады.
User.hasOne(Profile, { foreignKey: { name: 'userId', field: 'user_id' }, onDelete: 'CASCADE' });
Profile.belongsTo(User, { foreignKey: { name: 'userId', field: 'user_id' } });

module.exports = { sequelize, Category, Task, Tag, User, Profile };
