const fs = require('fs');
const path = require('path');
const file = path.join(__dirname, '..', 'data.json');
function load() {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); }
  catch { return { users: [], resources: [], nextResourceId: 1 }; }
}
const state = load();
function save() { fs.writeFileSync(file, JSON.stringify(state, null, 2)); }
module.exports = { state, save };
