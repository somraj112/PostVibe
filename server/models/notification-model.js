const { Schema, model } = require("mongoose");

const notificationSchema = new Schema({
  recipient: { type: Schema.Types.ObjectId, ref: "user", required: true },
  actor: { type: Schema.Types.ObjectId, ref: "user", required: true },
  kind: { type: String, enum: ["mention", "follow", "like", "comment", "repost"], required: true },
  subject: { type: Schema.Types.ObjectId, required: true },
  post: { type: Schema.Types.ObjectId, ref: "post" },
  reply: { type: Schema.Types.ObjectId, ref: "comment" },
  readAt: { type: Date, default: null },
  createdAt: { type: Date, default: Date.now },
}, { versionKey: false });

notificationSchema.index({ recipient: 1, actor: 1, kind: 1, subject: 1 }, { unique: true });
notificationSchema.index({ recipient: 1, _id: -1 });
notificationSchema.index({ recipient: 1, readAt: 1 });
notificationSchema.index({ actor: 1 });
notificationSchema.index({ post: 1 });
notificationSchema.index({ reply: 1 });

module.exports = model("notification", notificationSchema);
