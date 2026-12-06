const mongoose = require("mongoose");
const mentionSchema = require("./mention-schema");

const postSchema = new mongoose.Schema(
  {
    admin: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "user",
    },
    text: {
      type: String,
    },
    mentions: [mentionSchema],
    media: {
      type: String,
    },
    mediaType: {
      type: String,
      enum: ["image", "video"],
    },
    public_id: {
      type: String,
    },
    likes: [{ type: mongoose.Schema.Types.ObjectId, ref: "user" }],
    comments: [{ type: mongoose.Schema.Types.ObjectId, ref: "comment" }],
  },
  { timestamps: true }
);

module.exports = mongoose.model("post", postSchema);
