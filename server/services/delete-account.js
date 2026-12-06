const User = require("../models/user-model");
const Post = require("../models/post-model");
const Comment = require("../models/comment-model");
const Notification = require("../models/notification-model");
const { removePostMedia } = require("./post-media");

async function deleteAccount(userId) {
  const assets = await User.db.transaction(async (session) => {
    const user = await User.findByIdAndDelete(userId, { session }).select("public_id").lean();
    if (!user) return [];

    const posts = await Post.find({ admin: userId }, "public_id mediaType", { session }).lean();
    const postIds = posts.map(({ _id }) => _id);
    const replyFilter = { $or: [{ admin: userId }, { post: { $in: postIds } }] };
    const replies = await Comment.find(replyFilter, "_id", { session }).lean();
    const replyIds = replies.map(({ _id }) => _id);

    await Comment.deleteMany(replyFilter, { session });
    await Post.deleteMany({ admin: userId }, { session });
    await Notification.deleteMany({
      $or: [{ recipient: userId }, { actor: userId }, { post: { $in: postIds } }, { reply: { $in: replyIds } }],
    }, { session });

    const postReferences = {
      likes: userId,
      comments: { $in: replyIds },
      mentions: { userId },
    };
    await Post.updateMany(
      { $or: [{ likes: userId }, { comments: postReferences.comments }, { "mentions.userId": userId }] },
      { $pull: postReferences },
      { session },
    );
    await Comment.updateMany({ "mentions.userId": userId }, { $pull: { mentions: { userId } } }, { session });

    const userReferences = { followers: userId, reposts: { $in: postIds }, replies: { $in: replyIds } };
    await User.updateMany(
      { $or: [{ followers: userId }, { reposts: userReferences.reposts }, { replies: userReferences.replies }] },
      { $pull: userReferences },
      { session },
    );

    return [user, ...posts].filter(({ public_id }) => public_id);
  });

  // The transaction can retry. Only remove uploaded files after it commits.
  for (let index = 0; index < assets.length; index += 5) {
    await Promise.all(assets.slice(index, index + 5).map(removePostMedia));
  }
}

module.exports = deleteAccount;
