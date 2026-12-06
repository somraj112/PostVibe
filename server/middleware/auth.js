const User = require("../models/user-model");
const jwt = require("jsonwebtoken");

const authenticate = (includeActivity) => async (req, res, next) => {
  try {
    let token = req.cookies.token;

    if (!token && req.headers.authorization?.startsWith("Bearer ")) {
      token = req.headers.authorization.split(" ")[1];
    }

    if (!token) {
      return res.status(401).json({
        msg: "Authentication required",
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const query = User.findById(decoded.token);
    if (includeActivity) query.select("-password").populate("followers threads replies reposts");
    else query.select("_id");
    const user = await query;

    if (!user) {
      return res.status(404).json({
        msg: "User not found",
      });
    }

    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({
      msg: "Invalid or expired token",
    });
  }
};

module.exports = authenticate(true);
module.exports.lightweight = authenticate(false);
