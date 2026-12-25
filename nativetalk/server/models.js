import mongoose from 'mongoose';

export const User = mongoose.model('User', new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true, select: false },
  native: String,
  learning: String,
}));

const messageSchema = new mongoose.Schema({
  room: { type: String, index: true },
  from: String,
  text: { type: String, maxlength: 2000 },
}, { timestamps: true });

export const Message = mongoose.model('Message', messageSchema);
