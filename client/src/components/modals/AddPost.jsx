import { Avatar, Dialog, DialogTitle, useMediaQuery } from "@mui/material";
import { useState } from "react";
import { FiX } from "react-icons/fi";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import { useAddPostMutation } from "../../redux/service";
import { addPostModal } from "../../redux/slice";
import MentionInput from "../common/MentionInput";
import PostAttachment from "./PostAttachment";
import { appendPostAttachment } from "./postAttachmentUtils";
import "./AddPost.css";

const AddPost = () => {
  const { openAddPostModal, myInfo, darkMode } = useSelector((state) => state.service);
  const [addPost, { isLoading }] = useAddPostMutation();
  const isMobile = useMediaQuery("(max-width:599px)");
  const dispatch = useDispatch();
  const [text, setText] = useState("");
  const [attachment, setAttachment] = useState(null);
  const [error, setError] = useState("");
  const canPost = Boolean(text.trim() || attachment);

  const close = () => {
    if (!isLoading) {
      setError("");
      dispatch(addPostModal(false));
    }
  };

  const publish = async (event) => {
    event.preventDefault();
    if (!canPost || isLoading) return;

    const data = new FormData();
    if (text.trim()) data.append("text", text.trim());
    appendPostAttachment(data, attachment);

    setError("");
    try {
      await addPost(data).unwrap();
      setText("");
      setAttachment(null);
      dispatch(addPostModal(false));
      toast.success("Vibe posted.");
    } catch (error) {
      setError(error?.data?.msg || "Couldn’t publish your Vibe. Your draft is still here. Try again.");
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
        <MentionInput
          autoFocus
          rows={4}
          aria-label="Write your Vibe"
          placeholder="Start a Vibe…"
          value={text}
          disabled={isLoading}
          onValueChange={setText}
        />
        {error && <p className="pv-composer-error" role="alert">{error}</p>}
        <PostAttachment
          attachment={attachment}
          onChange={(value) => {
            setAttachment(value);
            setError("");
          }}
          disabled={isLoading}
        >
          <button className="pv-button pv-button-primary" disabled={!canPost || isLoading} type="submit">
            {isLoading ? "Posting…" : "Post"}
          </button>
        </PostAttachment>
      </form>
    </Dialog>
  );
};

export default AddPost;
