const User = require("../models/user-model");

const isUsernameConflict = (error) => error?.code === 11000 && error.keyPattern?.username === 1;

const normalizeUsername = (value) => {
  if (typeof value !== "string") return null;
  const username = value.trim().toLowerCase();
  return User.schema.path("username").options.match.test(username) ? username : null;
};

const withAvailableUsername = async (displayName, save) => {
  const slug = displayName.toLowerCase().replace(/[^a-z0-9_]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 30);
  const base = slug.length >= 3 ? slug : `user${slug ? `_${slug}` : ""}`;

  for (let attempt = 1; ; attempt += 1) {
    const suffix = attempt === 1 ? "" : `_${attempt}`;
    try {
      return await save(`${base.slice(0, 30 - suffix.length)}${suffix}`);
    } catch (error) {
      if (!isUsernameConflict(error)) throw error;
    }
  }
};

const createUserWithUsername = (fields) => withAvailableUsername(fields.userName, (username) =>
  User.create({ ...fields, username }),
);

const assignMissingUsernames = async () => {
  await User.createIndexes();

  const missingUsername = { username: null };
  const users = User.find(missingUsername).select("userName").sort({ _id: 1 }).lean().cursor();
  for await (const user of users) {
    await withAvailableUsername(user.userName ?? "", (username) =>
      User.updateOne({ _id: user._id, ...missingUsername }, { $set: { username } }),
    );
  }
};

module.exports = { assignMissingUsernames, createUserWithUsername, isUsernameConflict, normalizeUsername };
