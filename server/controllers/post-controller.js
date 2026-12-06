const User = require("../models/user-model");
const Post = require("../models/post-model");
const Comment = require("../models/comment-model");
const { resolveMentions } = require("../services/mentions");
const {
  mediaError,
  removePostMedia,
  uploadPostMedia,
  withPostForm,
} = require("../services/post-media");
const mongoose = require("mongoose");

exports.addPost = async (req, res) => {
  try {
    const newPost = await withPostForm(req, async (fields, attachment) => {
      const text = typeof fields.text === "string" ? fields.text : "";
      if (!text.trim() && !attachment) {
        throw mediaError(400, "Write something or attach an image or video.");
      }

      const mentions = await resolveMentions(text);
      const media = attachment ? await uploadPostMedia(attachment) : {};
      const post = new Post({ text, mentions, admin: req.user._id, ...media });

      try {
        await post.save();
      } catch (error) {
        await removePostMedia(media);
        throw error;
      }

      try {
        await User.findByIdAndUpdate(req.user._id, { $push: { threads: post._id } });
      } catch (error) {
        await Post.deleteOne({ _id: post._id });
        await removePostMedia(media);
        throw error;
      }
      return post;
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
    await Comment.deleteMany({ _id: { $in: postExists.comments } });
    await User.updateMany(
      {
        $or: [{ threads: id }, { reposts: id }, { replies: id }],
      },
      {
        $pull: {
          threads: id,
          reposts: id,
          replies: id,
        },
      },
      { new: true }
    );
    const deletedPost = await Post.findByIdAndDelete(id);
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
    const post = await Post.findById(id);
    if (!post) {
      return res.status(400).json({ msg: "No such Post !" });
    }
    if (post.likes.includes(req.user._id)) {
      await Post.findByIdAndUpdate(
        id,
        { $pull: { likes: req.user._id } },
        { new: true }
      );
      return res.status(201).json({ msg: "Post unliked !" });
    }
    await Post.findByIdAndUpdate(
      id,
      { $push: { likes: req.user._id } },
      { new: true }
    );
    return res.status(201).json({ msg: "Post liked !" });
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
    const post = await Post.findById(id);
    if (!post) {
      return res.status(400).json({ msg: "No such post !" });
    }
    const newId = new mongoose.Types.ObjectId(id);
    if (req.user.reposts.includes(newId)) {
      return res.status(400).json({ msg: "This post is already reposted !" });
    }
    await User.findByIdAndUpdate(
      req.user._id,
      {
        $push: { reposts: post._id },
      },
      { new: true }
    );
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
        fieldsToUpdate.mentions = await resolveMentions(fields.text, postExists.mentions);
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
        updated = await Post.findOneAndUpdate(match, { $set: fieldsToUpdate }, { new: true });
        if (!updated) {
          throw mediaError(409, "The post changed while you were editing it. Reload and try again.");
        }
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
