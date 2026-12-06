const User = require("../models/user-model");
const Post = require("../models/post-model");
const Comment = require("../models/comment-model");
const Notification = require("../models/notification-model");
const { resolveMentions } = require("../services/mentions");
const { recordNotifications, syncMentionNotifications } = require("../services/notifications");

exports.addComment = async (req, res) => {
  try {
    const { id } = req.params;
    const { text } = req.body;
    if (!id) {
      return res.status(400).json({ msg: "id is required !" });
    }
    if (typeof text !== "string" || !text.trim()) {
      return res.status(400).json({ msg: "No comment is added !" });
    }
    const actor = req.user._id;
    const added = await Comment.db.transaction(async (session) => {
      const post = await Post.findById(id).select("admin").session(session);
      if (!post) return false;
      const mentions = await resolveMentions(text, [], session);
      const reply = new Comment({ text, mentions, admin: actor, post: post._id });
      const author = await User.updateOne({ _id: actor }, { $push: { replies: reply._id } }, { session });
      if (!author.matchedCount) return false;

      await reply.save({ session });
      await Post.updateOne({ _id: post._id }, { $push: { comments: reply._id } }, { session });
      await recordNotifications([{ kind: "comment", actor, recipient: post.admin, post: post._id, reply: reply._id }], session);
      await syncMentionNotifications({ actor, post: post._id, reply: reply._id, mentions, skipRecipient: post.admin }, session);
      return true;
    });
    if (!added) return res.status(400).json({ msg: "The post or account is unavailable." });
    res.status(201).json({ msg: "Commented !" });
  } catch (err) {
    res.status(400).json({ msg: "Error in addComment !", err: err.message });
  }
};

exports.deleteComment = async (req, res) => {
  try {
    const { postId, id } = req.params;
    if (!postId || !id) {
      return res.status(400).json({ msg: "Error in deleteComment !" });
    }
    const deletion = await Comment.db.transaction(async (session) => {
      const post = await Post.findById(postId).select("comments").session(session);
      if (!post) return { status: 400, msg: "No such post !" };
      const reply = await Comment.findById(id).select("admin").session(session);
      if (!reply) return { status: 400, msg: "No such comment !" };
      if (!post.comments.some((commentId) => commentId.equals(reply._id))) {
        return { status: 201, msg: "This post does not include the comment !" };
      }
      if (!reply.admin.equals(req.user._id)) {
        return { status: 400, msg: "You are not authorized to delete the comment !" };
      }
      await Post.updateOne({ _id: post._id }, { $pull: { comments: reply._id } }, { session });
      await User.updateOne({ _id: req.user._id }, { $pull: { replies: reply._id } }, { session });
      await Comment.deleteOne({ _id: reply._id }, { session });
      await Notification.deleteMany({ reply: reply._id }, { session });
      return { status: 200, msg: "Comment deleted !" };
    });
    return res.status(deletion.status).json({ msg: deletion.msg });
  } catch (err) {
    res.status(400).json({ msg: "Error in deleteComment", err: err.message });
  }
};

exports.editComment = async (req, res) => {
  try {
    const { id } = req.params;
    const { text } = req.body;
    if (!id) {
      return res.status(400).json({ msg: "Id is required !" });
    }
    if (typeof text !== "string" || !text.trim()) {
      return res.status(400).json({ msg: "No text to update !" });
    }

    const actor = req.user._id;
    const errorMessage = await Comment.db.transaction(async (session) => {
      const reply = await Comment.findById(id).session(session);
      if (!reply) return "Comment not found !";
      if (!reply.admin.equals(actor)) return "You are not authorized to edit this comment !";
      const post = await Post.findById(reply.post).select("admin").session(session);
      if (!post) return "Post not found !";

      const previous = reply.mentions;
      const mentions = await resolveMentions(text, previous, session);
      reply.text = text;
      reply.mentions = mentions;
      await reply.save({ session });
      await syncMentionNotifications({ actor, post: post._id, reply: reply._id, previous, mentions, skipRecipient: post.admin }, session);
      return null;
    });
    if (errorMessage) return res.status(400).json({ msg: errorMessage });
    res.status(200).json({ msg: "Comment updated !" });
  } catch (err) {
    res.status(400).json({ msg: "Error in editComment !", err: err.message });
  }
};
