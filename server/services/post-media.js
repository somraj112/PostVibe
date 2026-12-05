const { mkdtemp, rm } = require("node:fs/promises");
const { tmpdir } = require("node:os");
const { join } = require("node:path");
const formidable = require("formidable");
const cloudinary = require("../config/cloudinary");

const MAX_VIDEO_BYTES = 20_000_000;
const VIDEO_LIMIT_MESSAGE = "Videos must be 20 MB or smaller.";
const VIDEO_FILE = /\.(mp4|m4v|mov|webm)$/i;
const VIDEO_TYPES = new Set(["video/mp4", "video/x-m4v", "video/quicktime", "video/webm"]);

function mediaError(status, message) {
  return Object.assign(new Error(message), { status });
}

function isVideo(field, file) {
  return field === "video" || file.mimetype?.startsWith("video/") ||
    VIDEO_FILE.test(file.originalFilename || "");
}

async function withPostForm(req, handleForm) {
  const uploadDir = await mkdtemp(join(tmpdir(), "postvibe-post-"));
  try {
    const form = formidable({ uploadDir, multiples: true, keepExtensions: true });
    let containsVideo = false;
    form.on("fileBegin", (field, file) => {
      if (isVideo(field, file)) {
        containsVideo = true;
        form.options.maxFileSize = MAX_VIDEO_BYTES;
      }
    });

    const { fields, files } = await new Promise((resolve, reject) => {
      form.parse(req, (error, fields, files) => {
        if (error) {
          const message = error.httpCode === 413 && containsVideo
            ? VIDEO_LIMIT_MESSAGE
            : "Couldn’t read the post attachment.";
          reject(mediaError(error.httpCode || 400, message));
        } else {
          resolve({ fields, files });
        }
      });
    });

    const attachments = Object.entries(files).flatMap(([field, files]) =>
      [files].flat().map((file) => ({ field, file })),
    );
    if (attachments.length > 1) {
      throw mediaError(400, "Attach one image or video per post.");
    }

    const attachment = attachments[0];
    if (attachment && !["media", "video"].includes(attachment.field)) {
      throw mediaError(400, "The post attachment field is invalid.");
    }
    return await handleForm(fields, attachment);
  } finally {
    await rm(uploadDir, { recursive: true, force: true }).catch((error) =>
      console.error("Couldn’t remove temporary post files:", error.message),
    );
  }
}

async function removePostMedia(post) {
  if (!post?.public_id) return;

  try {
    await cloudinary.uploader.destroy(post.public_id, {
      resource_type: post.mediaType === "video" ? "video" : "image",
      invalidate: true,
    });
  } catch (error) {
    console.error("Couldn’t remove post media:", error.message);
  }
}

async function uploadPostMedia({ field, file }) {
  const video = isVideo(field, file);
  if (video && file.size > MAX_VIDEO_BYTES) {
    throw mediaError(413, VIDEO_LIMIT_MESSAGE);
  }
  if (video && !VIDEO_TYPES.has(file.mimetype) && !VIDEO_FILE.test(file.originalFilename || "")) {
    throw mediaError(415, "Choose an MP4, MOV, or WebM video.");
  }

  const mediaType = video ? "video" : "image";
  const options = { folder: "PostVibe/Posts", resource_type: mediaType };
  if (video) {
    options.transformation = [{ fetch_format: "mp4", video_codec: "h264", audio_codec: "aac" }];
    options.allowed_formats = ["mp4", "m4v", "mov", "webm"];
  }

  let result;
  try {
    result = await cloudinary.uploader.upload(file.filepath, options);
  } catch (error) {
    if (video && [400, 415, 422].includes(error.http_code)) {
      throw mediaError(415, "This video couldn’t be processed. Try an MP4, MOV, or WebM file.");
    }
    throw mediaError(502, `Couldn’t upload the ${mediaType}. Try again.`);
  }

  const media = { media: result.secure_url, public_id: result.public_id, mediaType };
  if (!media.media || !media.public_id) {
    await removePostMedia(media);
    throw mediaError(502, `Couldn’t upload the ${mediaType}. Try again.`);
  }
  if (video && !(result.width > 0 && result.height > 0)) {
    await removePostMedia(media);
    throw mediaError(415, "Choose a file with a video track.");
  }
  return media;
}

module.exports = { MAX_VIDEO_BYTES, mediaError, removePostMedia, uploadPostMedia, withPostForm };
