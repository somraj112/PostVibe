const { Schema } = require("mongoose");

module.exports = new Schema({
  username: { type: String, required: true },
  userId: { type: Schema.Types.ObjectId, ref: "user", required: true },
}, { _id: false });
