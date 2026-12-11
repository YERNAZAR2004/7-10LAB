const mongoose = require('mongoose');

const noteSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 120 },
  category: { type: String, default: 'Жалпы', trim: true },
  content: { type: String, default: '', maxlength: 2000 },
  priority: { type: String, enum: ['Төмен', 'Орташа', 'Жоғары'], default: 'Орташа' },
  completed: { type: Boolean, default: false }
}, { timestamps: true });

module.exports = mongoose.model('Note', noteSchema);
