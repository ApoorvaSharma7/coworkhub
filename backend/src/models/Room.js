const mongoose = require('mongoose');

const roomSchema = new mongoose.Schema({
  workspaceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Workspace', required: true },
  name: { type: String, required: true },
  type: { type: String, enum: ['desk', 'meeting_room'], required: true },
  capacity: { type: Number, required: true },
  pricePerHour: { type: Number, required: true },
  isAvailable: { type: Boolean, default: true }
}, { timestamps: true });

module.exports = mongoose.model('Room', roomSchema);
