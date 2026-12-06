const User = require("../models/user-model");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const formidable = require("formidable");
const cloudinary = require("../config/cloudinary");
const { isObjectIdOrHexString } = require("mongoose");
const { OAuth2Client } = require("google-auth-library");
const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

exports.signin = async (req, res) => {
  try {
    const { userName, email, password } = req.body;
    if (!userName || !email || !password) {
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
    const user = new User({
      userName,
      email,
      password: hashedPassword,
    });
    const result = await user.save();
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
      user = await User.create({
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
    const userExists = await User.findById(id);
    if (!userExists) {
      return res.status(400).json({ msg: "User don`t Exist !" });
    }
    const requestedStatus = req.body?.following;
    const following = typeof requestedStatus === "boolean"
      ? requestedStatus
      : !userExists.followers.includes(req.user._id);
    const update = following
      ? { $addToSet: { followers: req.user._id } }
      : { $pull: { followers: req.user._id } };
    await User.updateOne({ _id: userExists._id }, update);
    return res.status(201).json({ msg: `${following ? "Following" : "Unfollowed"} ${userExists.userName}` });
  } catch (err) {
    res.status(400).json({ msg: "Error in followUser !", err: err.message });
  }
};

exports.updateProfile = async (req, res) => {
  try {
    const userExists = await User.findById(req.user._id);

    if (!userExists) {
      return res.status(404).json({ msg: "No such user!" });
    }

    const form = formidable({});

    form.parse(req, async (err, fields, files) => {
      try {
        if (err) {
          return res.status(400).json({
            msg: "Error in formidable!",
            err: err.message,
          });
        }

        // Update bio
        if (fields.text) {
          await User.findByIdAndUpdate(
            req.user._id,
            { bio: fields.text },
            { new: true },
          );
        }

        // Update profile picture
        if (files.media) {
          // Delete old image
          if (userExists.public_id) {
            await cloudinary.uploader.destroy(userExists.public_id);
          }

          // Upload new image
          const uploadedImage = await cloudinary.uploader.upload(
            files.media.filepath,
            {
              folder: "PostVibe/Profiles",
            },
          );

          await User.findByIdAndUpdate(
            req.user._id,
            {
              profilePic: uploadedImage.secure_url,
              public_id: uploadedImage.public_id,
            },
            { new: true },
          );
        }

        // Send response only after everything succeeds
        return res.status(200).json({
          msg: "Profile updated successfully!",
        });
      } catch (err) {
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

exports.searchUser = async (req, res) => {
  try {
    const { query } = req.params;
    const users = await User.find({
      $or: [
        { userName: { $regex: query, $options: "i" } },
        { email: { $regex: query, $options: "i" } },
      ],
    });
    res.status(200).json({ msg: "Searched !", users });
  } catch (err) {
    res.status(400).json({ msg: "Error in searchUser !", err: err.message });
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
