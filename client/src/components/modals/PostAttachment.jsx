import { useEffect, useRef, useState } from "react";
import { FiImage, FiVideo, FiX } from "react-icons/fi";
import { toast } from "react-toastify";
import { validatePostAttachment } from "./postAttachmentUtils";

const PostAttachment = ({ attachment, onChange, existing, disabled, children }) => {
  const imageInput = useRef(null);
  const videoInput = useRef(null);
  const [preview, setPreview] = useState(null);
  const [failedPreview, setFailedPreview] = useState(null);
  const file = attachment?.file;

  useEffect(() => {
    if (!file) return;

    const url = URL.createObjectURL(file);
    setPreview({ file, url });
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const select = (type, event) => {
    const nextFile = event.target.files?.[0];
    event.target.value = "";
    if (!nextFile) return;

    const validation = validatePostAttachment(nextFile, type);
    if (validation) {
      toast.error(validation);
      return;
    }

    setFailedPreview(null);
    onChange({ file: nextFile, type });
  };

  const source = attachment ? (preview?.file === file ? preview.url : null) : existing?.url;
  const isVideo = (attachment?.type ?? existing?.type) === "video";
  const cannotPreview = isVideo && source && failedPreview === source;

  return (
    <>
      {source && (
        <figure className="pv-composer-preview">
          {isVideo ? (
            <video
              src={source}
              controls
              playsInline
              preload="metadata"
              aria-label="Video preview"
              onError={() => setFailedPreview(source)}
            />
          ) : (
            <img src={source} alt="Post image preview" />
          )}
          {attachment && (
            <>
              <figcaption>{file.name}</figcaption>
              <button
                type="button"
                className="pv-icon-button"
                aria-label={isVideo ? "Remove video" : "Remove image"}
                disabled={disabled}
                onClick={() => onChange(null)}
              >
                <FiX />
              </button>
            </>
          )}
        </figure>
      )}
      {cannotPreview && attachment && (
        <p className="pv-composer-hint">Your browser can’t preview this file. You can still upload it.</p>
      )}
      <div className="pv-composer-actions">
        <div className="pv-composer-attachment-actions">
          <input hidden ref={imageInput} type="file" accept="image/*" onChange={(event) => select("image", event)} />
          <input
            hidden
            ref={videoInput}
            type="file"
            accept=".mp4,.m4v,.mov,.webm,video/mp4,video/x-m4v,video/quicktime,video/webm"
            onChange={(event) => select("video", event)}
          />
          <button
            className="pv-button pv-button-outline"
            type="button"
            disabled={disabled}
            onClick={() => imageInput.current?.click()}
          >
            <FiImage aria-hidden="true" /> {attachment?.type === "image" ? "Change image" : "Add image"}
          </button>
          <button
            className="pv-button pv-button-outline"
            type="button"
            disabled={disabled}
            onClick={() => videoInput.current?.click()}
          >
            <FiVideo aria-hidden="true" /> {attachment?.type === "video" ? "Change video" : "Add video"}
          </button>
        </div>
        {children}
      </div>
    </>
  );
};

export default PostAttachment;
