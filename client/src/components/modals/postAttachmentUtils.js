const MAX_VIDEO_BYTES = 20_000_000;
const VIDEO_FILE = /\.(mp4|m4v|mov|webm)$/i;
const VIDEO_TYPES = new Set(["video/mp4", "video/x-m4v", "video/quicktime", "video/webm"]);

export function validatePostAttachment(file, type) {
  if (type === "video") {
    if (!VIDEO_TYPES.has(file.type) && !VIDEO_FILE.test(file.name)) {
      return "Choose an MP4, MOV, or WebM video.";
    }
    if (file.size > MAX_VIDEO_BYTES) {
      return "Videos must be 20 MB or smaller.";
    }
  } else if ((file.type && !file.type.startsWith("image/")) || VIDEO_FILE.test(file.name)) {
    return "Choose an image or use Add video.";
  }
  return "";
}

export function appendPostAttachment(data, attachment) {
  if (attachment) {
    data.append(attachment.type === "video" ? "video" : "media", attachment.file);
  }
}
