require('dotenv').config();
const bcrypt = require('bcryptjs');
const { state, save } = require('./store');
(async () => {
  const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (!ADMIN_NAME || !ADMIN_EMAIL || !ADMIN_PASSWORD) throw new Error('.env ішінде ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD толтырыңыз');
  if (ADMIN_PASSWORD.length < 8) throw new Error('Admin password кемінде 8 таңба болуы керек');
  const email = ADMIN_EMAIL.toLowerCase();
  const existing = state.users.find(u => u.email === email);
  const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 12);
  if (existing) { existing.name = ADMIN_NAME; existing.passwordHash = passwordHash; existing.role = 'admin'; }
  else state.users.push({ id: Date.now().toString(), name: ADMIN_NAME, email, passwordHash, role: 'admin' });
  save();
  console.log('Admin пайдаланушысы дайын:', email);
})().catch(err => { console.error(err.message); process.exit(1); });
