const mongoose = require("mongoose");
const mentionSchema = require("./mention-schema");

const commentSchema = new mongoose.Schema(
  {
    admin: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "user",
    },
    post: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "post",
    },
    text: {
      type: String,
    },
    mentions: [mentionSchema],
  },
  { timestamps: true }
);

module.exports = mongoose.model("comment", commentSchema);
