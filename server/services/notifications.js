const Notification = require("../models/notification-model");

async function recordNotifications(events, session) {
  const operations = events.filter(({ recipient, actor }) => recipient && String(recipient) !== String(actor))
    .map(({ recipient, actor, kind, post, reply }) => ({
      updateOne: {
        filter: { recipient, actor, kind, subject: reply ?? post ?? recipient },
        update: { $setOnInsert: { post, reply, readAt: null, createdAt: new Date() } },
        upsert: true,
      },
    }));

  if (operations.length) await Notification.bulkWrite(operations, { session });
}

async function syncMentionNotifications({ actor, post, reply, previous = [], mentions, skipRecipient }, session) {
  const recipients = new Map(mentions.map(({ userId }) => [String(userId), userId]));
  const existing = new Map(previous.map(({ userId }) => [String(userId), userId]));
  const removed = [...existing].filter(([id]) => !recipients.has(id)).map(([, userId]) => userId);
  if (removed.length) {
    await Notification.deleteMany({ kind: "mention", actor, subject: reply ?? post, recipient: { $in: removed } }, { session });
  }

  const added = [...recipients].filter(([id]) => !existing.has(id) && id !== String(skipRecipient));
  await recordNotifications(added.map(([, recipient]) => ({ kind: "mention", actor, recipient, post, reply })), session);
}

module.exports = { recordNotifications, syncMentionNotifications };
