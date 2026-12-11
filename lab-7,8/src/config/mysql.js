const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: process.env.MYSQL_HOST || '127.0.0.1',
  port: Number(process.env.MYSQL_PORT || 3306),
  user: process.env.MYSQL_USER || 'root',
  password: process.env.MYSQL_PASSWORD || '',
  database: process.env.MYSQL_DATABASE || 'datahub_lab7',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

async function connectMySQL() {
  const connection = await pool.getConnection();
  await connection.ping();
  connection.release();
  console.log('✓ MySQL connection pool дайын');
}

module.exports = { pool, connectMySQL };
