const User = require("../models/user-model");
const Post = require("../models/post-model");
const Comment = require("../models/comment-model");
const Notification = require("../models/notification-model");
const { recordNotifications, syncMentionNotifications } = require("../services/notifications");
const { resolveMentions } = require("../services/mentions");
const {
  mediaError,
  removePostMedia,
  uploadPostMedia,
  withPostForm,
} = require("../services/post-media");

exports.addPost = async (req, res) => {
  try {
    const newPost = await withPostForm(req, async (fields, attachment) => {
      const text = typeof fields.text === "string" ? fields.text : "";
      if (!text.trim() && !attachment) {
        throw mediaError(400, "Write something or attach an image or video.");
      }

      const media = attachment ? await uploadPostMedia(attachment) : {};
      try {
        return await Post.db.transaction(async (session) => {
          const actor = req.user._id;
          const mentions = await resolveMentions(text, [], session);
          const post = new Post({ text, mentions, admin: actor, ...media });
          const author = await User.updateOne({ _id: actor }, { $push: { threads: post._id } }, { session });
          if (!author.matchedCount) throw mediaError(404, "Account unavailable.");
          await post.save({ session });
          await syncMentionNotifications({ actor, post: post._id, mentions }, session);
          return post;
        });
      } catch (error) {
        await removePostMedia(media);
        throw error;
      }
    });

    return res.status(201).json({ msg: "Post created !", newPost });
  } catch (error) {
    return res.status(error.status || 400).json({
      msg: error.status ? error.message : "Couldn’t create the post.",
    });
  }
};

exports.allPost = async (req, res) => {
  try {
    const { page } = req.query;
    let pageNumber = page;
    if (!page || page === undefined) {
      pageNumber = 1;
    }
    const posts = await Post.find({})
      .sort({ createdAt: -1 })
      .skip((pageNumber - 1) * 10)
      .limit(10)
      .populate({ path: "admin", select: "-password" })
      .populate({ path: "likes", select: "-password" })
      .populate({
        path: "comments",
        populate: {
          path: "admin",
          model: "user",
        },
      });
    res.status(200).json({ msg: "Post Fetched !", posts });
  } catch (err) {
    res.status(400).json({ msg: "Error in allPost !", err: err.message });
  }
};

exports.deletePost = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id) {
      return res.status(400).json({ msg: "Id is required !" });
    }
    const postExists = await Post.findById(id);
    if (!postExists) {
      return res.status(400).json({ msg: "Post not found !" });
    }
    const userId = req.user._id.toString();
    const adminId = postExists.admin._id.toString();
    if (userId !== adminId) {
      return res
        .status(400)
        .json({ msg: "You are not authorized to delete this post !" });
    }
    const deletedPost = await Post.db.transaction(async (session) => {
      const post = await Post.findOneAndDelete({ _id: id, admin: req.user._id }, { session });
      if (!post) return null;
      const replies = { $in: post.comments };
      await Comment.deleteMany({ post: post._id }, { session });
      await User.updateMany(
        { $or: [{ threads: id }, { reposts: id }, { replies }] },
        { $pull: { threads: id, reposts: id, replies } },
        { session },
      );
      await Notification.deleteMany({ post: post._id }, { session });
      return post;
    });
    await removePostMedia(deletedPost);
    res.status(200).json({ msg: "Post deleted !" });
  } catch (err) {
    res.status(400).json({ msg: "Error in deletePost !", err: err.message });
  }
};

exports.likePost = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id) {
      return res.status(400).json({ msg: "Id is required !" });
    }
    const actor = req.user._id;
    const liked = await Post.db.transaction(async (session) => {
      const post = await Post.findById(id).select("admin likes").session(session);
      if (!post) return null;

      const like = typeof req.body?.liked === "boolean" ? req.body.liked : !post.likes.includes(actor);
      const update = like ? { $addToSet: { likes: actor } } : { $pull: { likes: actor } };
      const change = await Post.updateOne({ _id: post._id, likes: like ? { $ne: actor } : actor }, update, { session });
      if (like && change.modifiedCount) {
        await recordNotifications([{ kind: "like", actor, recipient: post.admin, post: post._id }], session);
      } else if (!like) {
        await Notification.deleteOne({ kind: "like", actor, subject: post._id }, { session });
      }
      return like;
    });
    if (liked === null) return res.status(400).json({ msg: "No such Post !" });
    return res.status(201).json({ msg: liked ? "Post liked !" : "Post unliked !" });
  } catch (err) {
    res.status(400).json({ msg: "Error in likePost !", err: err.message });
  }
};

exports.repost = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id) {
      return res.status(400).json({ msg: "Id is needed !" });
    }
    const actor = req.user._id;
    const reposted = await Post.db.transaction(async (session) => {
      const post = await Post.findById(id).select("admin").session(session);
      if (!post) return null;
      const change = await User.updateOne({ _id: actor, reposts: { $ne: post._id } }, { $addToSet: { reposts: post._id } }, { session });
      if (!change.modifiedCount) return false;
      await recordNotifications([{ kind: "repost", actor, recipient: post.admin, post: post._id }], session);
      return true;
    });
    if (reposted === null) return res.status(400).json({ msg: "No such Post !" });
    if (!reposted) return res.status(400).json({ msg: "This post is already reposted !" });
    res.status(201).json({ msg: "Reposted !" });
  } catch (err) {
    res.status(400).json({ msg: "Error in repost !", err: err.message });
  }
};

exports.singlePost = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id) {
      return res.status(400).json({ msg: "Id is required !" });
    }
    const post = await Post.findById(id)
      .populate({
        path: "admin",
        select: "-password",
      })
      .populate({ path: "likes",select:'-password' })
      .populate({
        path: "comments",
        populate: {
          path: "admin",
        },
      });
    res.status(200).json({ msg: "Post Fetched !", post });
  } catch (err) {
    res.status(400).json({ msg: "Error in singlePost !", err: err.message });
  }
};

exports.editPost = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id) {
      return res.status(400).json({ msg: "Id is required !" });
    }
    const postExists = await Post.findById(id);
    if (!postExists) {
      return res.status(400).json({ msg: "Post not found !" });
    }
    if (postExists.admin.toString() !== req.user._id.toString()) {
      return res.status(400).json({ msg: "You are not authorized to edit this post !" });
    }

    const updatedPost = await withPostForm(req, async (fields, attachment) => {
      const fieldsToUpdate = {};
      if (typeof fields.text === "string") {
        fieldsToUpdate.text = fields.text;
      }
      if (!attachment && !postExists.media && !((fieldsToUpdate.text ?? postExists.text)?.trim())) {
        throw mediaError(400, "Write something or attach an image or video.");
      }

      const media = attachment ? await uploadPostMedia(attachment) : null;
      const match = { _id: id, admin: req.user._id };
      if (media) {
        match.public_id = postExists.public_id ?? null;
        Object.assign(fieldsToUpdate, media);
      }

      let updated;
      try {
        updated = await Post.db.transaction(async (session) => {
          const current = await Post.findOne(match).session(session);
          if (!current) throw mediaError(409, "The post changed while you were editing it. Reload and try again.");
          const changes = { ...fieldsToUpdate };
          if (changes.text !== undefined) {
            changes.mentions = await resolveMentions(changes.text, current.mentions, session);
          }
          const result = await Post.findOneAndUpdate(match, { $set: changes }, { new: true, session });
          if (changes.mentions) {
            await syncMentionNotifications({ actor: req.user._id, post: current._id, previous: current.mentions, mentions: changes.mentions }, session);
          }
          return result;
        });
      } catch (error) {
        await removePostMedia(media);
        throw error;
      }
      if (media) await removePostMedia(postExists);
      return updated;
    });

    return res.status(200).json({ msg: "Post Updated !", updatedPost });
  } catch (error) {
    return res.status(error.status || 400).json({
      msg: error.status ? error.message : "Couldn’t update the post.",
    });
  }
};
