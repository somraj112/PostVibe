export function getVideoPosterUrl(mediaUrl) {
  try {
    const url = new URL(mediaUrl);
    const deliveryPath = /^\/[^/]+\/video\/upload\//;
    const videoExtension = /\.(mp4|m4v|mov|webm)$/i;
    if (
      url.protocol !== "https:" ||
      url.hostname !== "res.cloudinary.com" ||
      !deliveryPath.test(url.pathname) ||
      !videoExtension.test(url.pathname)
    ) {
      return undefined;
    }

    // Cloudinary returns a frame from the middle when an image format is requested.
    url.pathname = url.pathname
      .replace(deliveryPath, "$&c_limit,w_960,q_auto/")
      .replace(videoExtension, ".jpg");
    return url.href;
  } catch {
    return undefined;
  }
}
