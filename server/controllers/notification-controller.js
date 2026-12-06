const { isObjectIdOrHexString } = require("mongoose");
const Notification = require("../models/notification-model");

const PAGE_SIZE = 20;

exports.listNotifications = async (req, res) => {
  const { before } = req.query;
  if (before !== undefined && !isObjectIdOrHexString(before)) {
    return res.status(400).json({ msg: "Invalid notification page." });
  }

  try {
    const filter = { recipient: req.user._id };
    if (before) filter._id = { $lt: before };
    const records = await Notification.find(filter)
      .select("kind actor post reply readAt createdAt")
      .sort({ _id: -1 })
      .limit(PAGE_SIZE + 1)
      .populate("actor", "userName username profilePic")
      .lean();
    const notifications = records.slice(0, PAGE_SIZE);
    return res.json({ notifications, next: records.length > PAGE_SIZE ? notifications.at(-1)._id : null });
  } catch {
    return res.status(500).json({ msg: "Couldn’t load notifications." });
  }
};

exports.unreadNotifications = async (req, res) => {
  try {
    const count = await Notification.countDocuments({ recipient: req.user._id, readAt: null });
    return res.json({ count });
  } catch {
    return res.status(500).json({ msg: "Couldn’t load the unread count." });
  }
};

exports.markNotificationsRead = async (req, res) => {
  const { id } = req.params;
  if (id !== undefined && !isObjectIdOrHexString(id)) {
    return res.status(400).json({ msg: "Invalid notification." });
  }

  try {
    const filter = { recipient: req.user._id, readAt: null };
    if (id) filter._id = id;
    await Notification.updateMany(filter, { $set: { readAt: new Date() } });
    return res.status(204).end();
  } catch {
    return res.status(500).json({ msg: "Couldn’t mark notifications as read." });
  }
};
