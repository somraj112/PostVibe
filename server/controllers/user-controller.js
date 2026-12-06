const User = require("../models/user-model");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const formidable = require("formidable");
const cloudinary = require("../config/cloudinary");
const { isObjectIdOrHexString } = require("mongoose");
const { OAuth2Client } = require("google-auth-library");
const { createUserWithUsername, isUsernameConflict, normalizeUsername } = require("../services/usernames");
const deleteAccount = require("../services/delete-account");
const Notification = require("../models/notification-model");
const { recordNotifications } = require("../services/notifications");
const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

exports.signin = async (req, res) => {
  try {
    const { userName, email, password } = req.body;
    if (typeof userName !== "string" || !userName.trim() || !email || !password) {
      return res
        .status(400)
        .json({ msg: "userName , email and password are required !" });
    }
    const userExists = await User.findOne({ email });
    if (userExists) {
      return res
        .status(400)
        .json({ msg: "User is already registerd ! Please Login ." });
    }
    const hashedPassword = await bcrypt.hash(password, 10);
    if (!hashedPassword) {
      return res.status(400).json({ msg: "Error in password hashing !" });
    }
    const result = await createUserWithUsername({
      userName,
      email,
      password: hashedPassword,
    });
    if (!result) {
      return res.status(400).json({ msg: "Error while saving user !" });
    }
    const accesToken = jwt.sign({ token: result._id }, process.env.JWT_SECRET, {
      expiresIn: "30d",
    });
    if (!accesToken) {
      return res.status(400).json({ msg: "Error while generating token !" });
    }
    res.cookie("token", accesToken, {
      maxAge: 1000 * 60 * 60 * 24 * 30,
      httpOnly: true,
      sameSite: "none",
      secure: true,
    });
    res
      .status(201)
      .json({ msg: `User Signed in successfully ! Hello ${result?.userName}` });
  } catch (err) {
    res.status(400).json({ msg: "Error in signin !", err: err.message });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ msg: "Email and Password are required !" });
    }
    const userExists = await User.findOne({ email });
    if (!userExists) {
      return res.status(400).json({ msg: "Please Signin first !" });
    }
    if (!userExists.password) {
      return res.status(400).json({
        msg: "This account uses Google Login. Please continue with Google.",
      });
    }
    const passwordMatched = await bcrypt.compare(password, userExists.password);
    if (!passwordMatched) {
      return res.status(400).json({ msg: "Incorrect credentials !" });
    }
    const accessToken = jwt.sign(
      { token: userExists._id },
      process.env.JWT_SECRET,
      { expiresIn: "30d" },
    );
    if (!accessToken) {
      return res.status(400).json({ msg: "Token not gemnerated in login !" });
    }
    res.cookie("token", accessToken, {
      maxAge: 1000 * 60 * 60 * 24 * 30,
      httpOnly: true,
      secure: true,
      sameSite: "none",
    });
    res.status(200).json({ msg: "User logged in succcessfully !" });
  } catch (err) {
    res.status(400).json({ msg: "Error in login !", err: err.message });
  }
};

exports.googleLogin = async (req, res) => {
  try {
    const { credential } = req.body;

    if (!credential) {
      return res.status(400).json({
        msg: "Google credential is required!",
      });
    }

    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();

    if (!payload) {
      return res.status(401).json({
        msg: "Invalid Google credential!",
      });
    }

    const { sub: googleId, email, name, picture, email_verified } = payload;

    if (!email || !email_verified) {
      return res.status(400).json({
        msg: "Google email could not be verified!",
      });
    }

    let user = await User.findOne({
      $or: [{ googleId }, { email }],
    });

    // Existing user
    if (user) {
      // Existing local account with same verified Google email
      if (!user.googleId) {
        user.googleId = googleId;
        user.authProvider = "google";

        if (picture && user.authProvider === "google") {
          user.profilePic = picture;
        }

        await user.save();
      }
    } else {
      // Create new Google user
      user = await createUserWithUsername({
        userName: name || email.split("@")[0],
        email,
        googleId,
        authProvider: "google",
        profilePic:
          picture ||
          "https://www.pngall.com/wp-content/uploads/5/User-Profile-PNG-Clipart.png",
      });
    }

    const accessToken = jwt.sign({ token: user._id }, process.env.JWT_SECRET, {
      expiresIn: "30d",
    });

    res.cookie("token", accessToken, {
      maxAge: 1000 * 60 * 60 * 24 * 30,
      httpOnly: true,
      secure: true,
      sameSite: "none",
    });

    return res.status(200).json({
      msg: `Welcome ${user.userName}!`,
    });
  } catch (err) {
    console.error("Google Login Error:", err);

    return res.status(401).json({
      msg: "Google authentication failed!",
      err: err.message,
    });
  }
};

exports.userDetails = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id) {
      return res.status(400).json({ msg: "id is required !" });
    }
    const user = await User.findById(id)
      .select("-password")
      .populate("followers", "_id")
      .populate({
        path: "threads",
        populate: [{ path: "likes" }, { path: "comments" }, { path: "admin" }],
      })
      .populate({ path: "replies", populate: { path: "admin" } })
      .populate({
        path: "reposts",
        populate: [{ path: "likes" }, { path: "comments" }, { path: "admin" }],
      });
    const followingCount = user ? await User.countDocuments({ followers: user._id }) : 0;
    res.status(200).json({ msg: "User Details Fetched !", user, followingCount });
  } catch (err) {
    res.status(400).json({ msg: "Error in userDetails !", err: err.message });
  }
};

exports.userConnections = async (req, res) => {
  const { id, kind } = req.params;
  if (!isObjectIdOrHexString(id) || !["followers", "following"].includes(kind)) {
    return res.status(400).json({ msg: "Invalid profile or connection type." });
  }

  try {
    const user = await User.findById(id).select("followers").lean();
    if (!user) {
      return res.status(404).json({ msg: "Profile unavailable." });
    }

    const filter = kind === "followers" ? { _id: { $in: user.followers } } : { followers: user._id };
    const users = await User.find(filter, {
      userName: 1,
      username: 1,
      profilePic: 1,
      followers: { $elemMatch: { $eq: req.user._id } },
    }).sort({ userName: 1, _id: 1 }).lean();

    return res.json({
      users: users.map(({ followers, ...account }) => ({
        ...account,
        isFollowing: Boolean(followers?.length),
      })),
    });
  } catch {
    return res.status(500).json({ msg: "Couldn’t load these accounts." });
  }
};

exports.followUser = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id) {
      return res.status(400).json({ msg: "Id is required !" });
    }
    if (req.user._id.equals(id)) {
      return res.status(400).json({ msg: "You can’t follow your own account." });
    }
    const actor = req.user._id;
    const result = await User.db.transaction(async (session) => {
      const user = await User.findById(id).select("userName followers").session(session);
      if (!user) return null;

      const following = typeof req.body?.following === "boolean"
        ? req.body.following : !user.followers.includes(actor);
      const update = following ? { $addToSet: { followers: actor } } : { $pull: { followers: actor } };
      const change = await User.updateOne({ _id: user._id, followers: following ? { $ne: actor } : actor }, update, { session });
      if (following && change.modifiedCount) {
        await recordNotifications([{ kind: "follow", actor, recipient: user._id }], session);
      } else if (!following) {
        await Notification.deleteOne({ kind: "follow", actor, recipient: user._id, subject: user._id }, { session });
      }
      return { msg: `${following ? "Following" : "Unfollowed"} ${user.userName}` };
    });
    if (!result) return res.status(400).json({ msg: "User don`t Exist !" });
    return res.status(201).json(result);
  } catch (err) {
    res.status(400).json({ msg: "Error in followUser !", err: err.message });
  }
};

exports.updateProfile = async (req, res) => {
  try {
    const form = formidable({});

    form.parse(req, async (err, fields, files) => {
      let uploadedImage;
      let previousUser;
      try {
        if (err) {
          return res.status(400).json({
            msg: "Error in formidable!",
            err: err.message,
          });
        }

        const updates = {};
        if (typeof fields.text === "string") {
          updates.bio = fields.text;
        }

        if (fields.userName !== undefined) {
          const displayName = typeof fields.userName === "string" ? fields.userName.trim() : "";
          if (!displayName || displayName.length > 80) {
            return res.status(400).json({ field: "userName", msg: "Enter a display name of 1–80 characters." });
          }
          updates.userName = displayName;
        }

        if (fields.location !== undefined) {
          if (typeof fields.location !== "string" || fields.location.trim().length > 100) {
            return res.status(400).json({ field: "location", msg: "Enter a location of up to 100 characters." });
          }
          updates.location = fields.location.trim();
        }

        if (fields.website !== undefined) {
          updates.website = normalizeProfileWebsite(fields.website);
          if (updates.website === null) {
            return res.status(400).json({ field: "website", msg: "Enter a website URL starting with https:// or http://." });
          }
        }

        if (fields.username !== undefined) {
          updates.username = normalizeUsername(fields.username);
          if (!updates.username) {
            return res.status(400).json({ field: "username", msg: "Use 3–30 letters, numbers, or underscores for your username." });
          }
          if (await User.exists({ username: updates.username, _id: { $ne: req.user._id } })) {
            return res.status(409).json({ field: "username", msg: "That username is already taken." });
          }
        }

        if (files.media) {
          uploadedImage = await cloudinary.uploader.upload(files.media.filepath, { folder: "PostVibe/Profiles" });
          updates.profilePic = uploadedImage.secure_url;
          updates.public_id = uploadedImage.public_id;
        }

        previousUser = await User.findByIdAndUpdate(req.user._id, { $set: updates }, { runValidators: true })
          .select("username public_id");
        if (!previousUser) {
          if (uploadedImage) await removeProfileImage(uploadedImage.public_id);
          return res.status(404).json({ msg: "Profile unavailable." });
        }
        if (uploadedImage && previousUser.public_id && previousUser.public_id !== uploadedImage.public_id) {
          await removeProfileImage(previousUser.public_id);
        }
        return res.status(200).json({
          msg: "Profile updated successfully!",
          username: updates.username ?? previousUser.username,
          profileFields: { userName: updates.userName, location: updates.location, website: updates.website },
        });
      } catch (err) {
        if (uploadedImage && !previousUser) await removeProfileImage(uploadedImage.public_id);
        if (isUsernameConflict(err)) {
          return res.status(409).json({ field: "username", msg: "That username is already taken." });
        }
        return res.status(400).json({
          msg: "Error updating profile!",
          err: err.message,
        });
      }
    });
  } catch (err) {
    return res.status(500).json({
      msg: "Error in updateProfile!",
      err: err.message,
    });
  }
};

const normalizeProfileWebsite = (value) => {
  if (typeof value !== "string") return null;
  const website = value.trim();
  if (!website) return "";
  if (website.length > 2048 || !/^https?:\/\//i.test(website)) return null;

  try {
    const url = new URL(website);
    return url.username || url.password || url.href.length > 2048 ? null : url.href;
  } catch {
    return null;
  }
};

const removeProfileImage = async (publicId) => {
  try {
    await cloudinary.uploader.destroy(publicId);
  } catch (error) {
    console.error("Could not remove profile image.", error.message);
  }
};

exports.searchUser = async (req, res) => {
  try {
    const { query } = req.params;
    const usernameQuery = { username: { $regex: query.startsWith("@") ? `^${query.slice(1)}` : query, $options: "i" } };
    const filter = query.startsWith("@") ? usernameQuery : {
      $or: [usernameQuery, { userName: { $regex: query, $options: "i" } }, { email: { $regex: query, $options: "i" } }],
    };
    const users = await User.find(filter).select("userName username bio profilePic followers");
    res.status(200).json({ msg: "Searched !", users });
  } catch (err) {
    res.status(400).json({ msg: "Error in searchUser !", err: err.message });
  }
};

exports.suggestMentions = async (req, res) => {
  const prefix = req.query.prefix ?? "";
  if (typeof prefix !== "string" || !/^[a-z0-9_]{0,30}$/i.test(prefix)) {
    return res.status(400).json({ msg: "Invalid username prefix." });
  }

  try {
    const username = prefix.toLowerCase();
    const users = await User.find({
      username: { $type: "string", $gte: username, $lt: `${username}\x7f` },
    }).select("username userName profilePic").sort({ username: 1 }).limit(6).lean();
    return res.json({ users });
  } catch {
    return res.status(500).json({ msg: "Couldn’t load mention suggestions." });
  }
};

exports.logout = async (req, res) => {
  try {
    res.cookie("token", "", {
      path: "/",
      expires: new Date(0),
      httpOnly: true,
      sameSite: "none",
      secure: true,
    });

    res.status(201).json({ msg: "You logged out !" });
  } catch (err) {
    res.status(400).json({ msg: "Error in logout" });
  }
};

exports.myInfo = async (req, res) => {
  try {
    res.status(200).json({ me: req.user });
  } catch (err) {
    res.status(400).json({ msg: "Error in myInfo !" });
  }
};

exports.deleteMyAccount = async (req, res) => {
  if (req.body?.confirmation !== "DELETE") {
    return res.status(400).json({ msg: 'Type "DELETE" to confirm account deletion.' });
  }

  try {
    await deleteAccount(req.user._id);
    res.clearCookie("token", { path: "/", httpOnly: true, sameSite: "none", secure: true });
    return res.status(200).json({ msg: "Your PostVibe account was deleted." });
  } catch (error) {
    console.error("Could not delete account:", error.message);
    return res.status(500).json({ msg: "Couldn’t delete your account. Please try again." });
  }
};
