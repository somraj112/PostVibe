const express = require("express");
const dotenv = require("dotenv");
const connectDB = require("./config/db");
const router = require("./routes");
const cookieParser = require("cookie-parser");
const cors = require("cors");
const { assignMissingUsernames } = require("./services/usernames");
const Notification = require("./models/notification-model");

dotenv.config();

const app = express();

const allowedOrigins = [
  "http://localhost:5173",
  process.env.CLIENT_URL,
];

const corsOptions = {
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error("Not allowed by CORS"));
    }
  },
  credentials: true,
};

app.use(cors(corsOptions));
app.options("*", cors(corsOptions));

app.use(express.json());
app.use(cookieParser());
app.use("/api", router);

const port = process.env.PORT || 8000;
connectDB()
  .then(assignMissingUsernames)
  .then(() => Notification.createIndexes())
  .then(() => app.listen(port, () => console.log(`App is listening on PORT : ${port}`)))
  .catch((error) => {
    console.error("Could not initialize PostVibe before startup.", error.message);
    process.exit(1);
  });
