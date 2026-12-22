const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  phone: { type: String, required: true, unique: true, match: /^[0-9]{10}$/ },
  password: { type: String, required: true }, // stores the hash only
  role: { type: String, enum: ["farmer", "owner"], required: true },
});

module.exports = mongoose.model("User", userSchema);
