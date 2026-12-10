const mongoose = require("mongoose");

const machineSchema = new mongoose.Schema({
  name: { type: String, required: true },
  price: { type: Number, required: true },
  pin: { type: String, required: true },
});

module.exports = mongoose.model("Machine", machineSchema);
