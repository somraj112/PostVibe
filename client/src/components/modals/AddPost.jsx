import { Avatar, Dialog, DialogTitle, useMediaQuery } from "@mui/material";
import { useEffect, useRef, useState } from "react";
import { FiImage, FiX } from "react-icons/fi";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import { useAddPostMutation } from "../../redux/service";
import { addPostModal } from "../../redux/slice";
import "./AddPost.css";

const AddPost = () => {
  const { openAddPostModal, myInfo, darkMode } = useSelector((state) => state.service);
  const [addPost, { isLoading }] = useAddPostMutation();
  const isMobile = useMediaQuery("(max-width:599px)");
  const dispatch = useDispatch();
  const fileInput = useRef(null);
  const [text, setText] = useState("");
  const [media, setMedia] = useState(null);
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState("");
  const canPost = Boolean(text.trim() || media);

  useEffect(() => {
    if (!media || !openAddPostModal) return;

    const url = URL.createObjectURL(media);
    setPreview({ media, url });

    return () => URL.revokeObjectURL(url);
  }, [media, openAddPostModal]);

  const close = () => {
    if (!isLoading) {
      setError("");
      setPreview(null);
      dispatch(addPostModal(false));
    }
  };

  const selectMedia = (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (file.type && !file.type.startsWith("image/")) {
      setError("Choose an image to attach to your Vibe.");
      return;
    }

    setMedia(file);
    setError("");
  };

  const publish = async (event) => {
    event.preventDefault();
    if (!canPost || isLoading) return;

    const data = new FormData();
    if (text.trim()) data.append("text", text.trim());
    if (media) data.append("media", media);

    setError("");
    try {
      await addPost(data).unwrap();
      setText("");
      setMedia(null);
      setPreview(null);
      dispatch(addPostModal(false));
      toast.success("Vibe posted.");
    } catch {
      setError("Couldn’t publish your Vibe. Your draft is still here. Try again.");
    }
  };

  return (
    <Dialog
      open={openAddPostModal}
      onClose={close}
      fullScreen={isMobile}
      fullWidth
      maxWidth="sm"
      aria-labelledby="pv-composer-title"
      PaperProps={{
        className: "pv-composer",
        "data-pv-theme": darkMode ? "dark" : "light",
      }}
    >
      <div className="pv-composer-header">
        <DialogTitle id="pv-composer-title">New Vibe</DialogTitle>
        <button
          type="button"
          className="pv-icon-button"
          aria-label="Close composer"
          disabled={isLoading}
          onClick={close}
        >
          <FiX />
        </button>
      </div>
      <form className="pv-composer-form" aria-busy={isLoading} onSubmit={publish}>
        <div className="pv-composer-identity">
          <Avatar className="pv-avatar" src={myInfo?.profilePic} alt="">
            {myInfo?.userName?.trim().charAt(0).toUpperCase()}
          </Avatar>
          <strong>{myInfo?.userName}</strong>
        </div>
        <textarea
          autoFocus
          rows={4}
          aria-label="Write your Vibe"
          placeholder="Start a Vibe…"
          value={text}
          disabled={isLoading}
          onChange={(event) => setText(event.target.value)}
        />
        {preview && preview.media === media && (
          <figure className="pv-composer-preview">
            <img src={preview.url} alt="Selected image preview" />
            <button
              type="button"
              className="pv-icon-button"
              aria-label="Remove image"
              disabled={isLoading}
              onClick={() => {
                setMedia(null);
                setPreview(null);
              }}
            >
              <FiX />
            </button>
          </figure>
        )}
        {error && <p className="pv-composer-error" role="alert">{error}</p>}
        <div className="pv-composer-actions">
          <input hidden ref={fileInput} type="file" accept="image/*" onChange={selectMedia} />
          <button
            className="pv-button pv-button-outline"
            type="button"
            disabled={isLoading}
            onClick={() => fileInput.current?.click()}
          >
            <FiImage aria-hidden="true" /> {media ? "Change image" : "Add image"}
          </button>
          <button className="pv-button pv-button-primary" disabled={!canPost || isLoading} type="submit">
            {isLoading ? "Posting…" : "Post"}
          </button>
        </div>
      </form>
    </Dialog>
  );
};

export default AddPost;
