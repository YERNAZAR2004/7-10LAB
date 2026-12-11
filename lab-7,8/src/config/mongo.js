const mongoose = require('mongoose');

async function connectMongo() {
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI .env файлында көрсетілмеген');
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('✓ MongoDB қосылды');
}

module.exports = { connectMongo };
