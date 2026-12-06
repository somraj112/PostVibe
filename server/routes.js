const express = require("express");
const {
  signin,
  login,
  googleLogin,
  userDetails,
  userConnections,
  followUser,
  updateProfile,
  searchUser,
  suggestMentions,
  logout,
  myInfo,
  deleteMyAccount,
} = require("./controllers/user-controller");
const auth = require("./middleware/auth");
const { listNotifications, unreadNotifications, markNotificationsRead } = require("./controllers/notification-controller");
const { MAX_VIDEO_BYTES } = require("./services/post-media");
const {
  addPost,
  allPost,
  deletePost,
  likePost,
  repost,
  singlePost,
  editPost,
} = require("./controllers/post-controller");
const {
  addComment,
  deleteComment,
  editComment,
} = require("./controllers/comment-controller");

const router = express.Router();

router.post("/signin", signin);
router.post("/login", login);
router.post("/google", googleLogin);

router.get("/health", async (req, res) => {
  res.set("Cache-Control", "no-store");

  res.status(200).json({
    status: "ok",
    postVideoMaxBytes: MAX_VIDEO_BYTES,
    timestamp: new Date().toISOString(),
  });
});

router.get("/user/:id", auth, userDetails);
router.get("/user/:id/connections/:kind", auth, userConnections);
router.put("/user/follow/:id", auth, followUser);
router.put("/update", auth, updateProfile);
router.get("/users/search/:query", auth, searchUser);
router.get("/users/mentions", auth, suggestMentions);
router.post("/logout", logout);
router.get("/me", auth, myInfo);
router.delete("/me", auth, deleteMyAccount);

router.get("/notifications", auth.lightweight, listNotifications);
router.get("/notifications/unread", auth.lightweight, unreadNotifications);
router.put("/notifications/read", auth.lightweight, markNotificationsRead);
router.put("/notifications/:id/read", auth.lightweight, markNotificationsRead);

router.post("/post", auth, addPost);
router.get("/post", auth, allPost);
router.delete("/post/:id", auth, deletePost);
router.put("/post/like/:id", auth, likePost);
router.put("/repost/:id", auth, repost);
router.get("/post/:id", auth, singlePost);
router.put("/post/:id", auth, editPost);

router.post("/comment/:id", auth, addComment);
router.put("/comment/:id", auth, editComment);
router.delete("/comment/:postId/:id", auth, deleteComment);

module.exports = router;
