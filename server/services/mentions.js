const User = require("../models/user-model");

const resolveMentions = async (text, previous = [], session) => {
  const pattern = /(?:^|[\s([{,;:!?"'“‘])@([a-z0-9_]{3,30})(?![a-z0-9_@])/gi;
  const usernames = [...new Set(Array.from(text.matchAll(pattern), (match) => match[1].toLowerCase()))];
  if (!usernames.length) return [];

  // Keep existing links attached to the same account after it changes usernames.
  const accounts = new Map(previous.map(({ username, userId }) => [username, userId]));
  const unresolved = usernames.filter((username) => !accounts.has(username));
  if (unresolved.length) {
    const users = await User.find({ username: { $in: unresolved, $type: "string" } }).select("username").session(session ?? null).lean();
    users.forEach(({ username, _id }) => accounts.set(username, _id));
  }

  return usernames.filter((username) => accounts.has(username)).map((username) => ({
    username,
    userId: accounts.get(username),
  }));
};

module.exports = { resolveMentions };
