import { Avatar, Dialog, DialogTitle, useMediaQuery } from "@mui/material";
import { useState } from "react";
import { FiX } from "react-icons/fi";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import { useEditPostMutation, useSinglePostQuery } from "../../redux/service";
import { editPostModal } from "../../redux/slice";
import MentionInput from "../common/MentionInput";
import PostAttachment from "./PostAttachment";
import { appendPostAttachment } from "./postAttachmentUtils";
import "./AddPost.css";

const EditPostForm = ({ post, myInfo, save, isSaving }) => {
  const [text, setText] = useState(post.text ?? "");
  const [attachment, setAttachment] = useState(null);
  const [error, setError] = useState("");
  const canSave = Boolean(text.trim() || attachment || post.media);

  const submit = async (event) => {
    event.preventDefault();
    if (!canSave || isSaving) return;

    const data = new FormData();
    data.append("text", text.trim());
    appendPostAttachment(data, attachment);

    setError("");
    try {
      await save({ id: post._id, data });
    } catch (error) {
      setError(error?.data?.msg || "Couldn’t save your changes. Try again.");
    }
  };

  return (
    <form className="pv-composer-form" aria-busy={isSaving} onSubmit={submit}>
      <div className="pv-composer-identity">
        <Avatar className="pv-avatar" src={myInfo?.profilePic} alt="">
          {myInfo?.userName?.trim().charAt(0).toUpperCase()}
        </Avatar>
        <strong>{myInfo?.userName}</strong>
      </div>
      <MentionInput
        autoFocus
        rows={4}
        aria-label="Edit your Vibe"
        placeholder="Start a Vibe…"
        value={text}
        disabled={isSaving}
        onValueChange={setText}
      />
      {error && <p className="pv-composer-error" role="alert">{error}</p>}
      <PostAttachment
        attachment={attachment}
        onChange={(value) => {
          setAttachment(value);
          setError("");
        }}
        existing={post.media ? { url: post.media, type: post.mediaType } : null}
        disabled={isSaving}
      >
        <button className="pv-button pv-button-primary" type="submit" disabled={!canSave || isSaving}>
          {isSaving ? "Saving…" : "Save changes"}
        </button>
      </PostAttachment>
    </form>
  );
};

const EditPost = () => {
  const { openEditPostModal, myInfo, postId, darkMode } = useSelector((state) => state.service);
  const { currentData, isFetching } = useSinglePostQuery(postId, {
    skip: !postId || !openEditPostModal,
  });
  const [editPost, { isLoading }] = useEditPostMutation();
  const isMobile = useMediaQuery("(max-width:599px)");
  const dispatch = useDispatch();
  const post = currentData?.post;

  const close = () => {
    if (!isLoading) dispatch(editPostModal(false));
  };

  const save = async (params) => {
    await editPost(params).unwrap();
    dispatch(editPostModal(false));
    toast.success("Vibe updated.");
  };

  return (
    <Dialog
      open={openEditPostModal}
      onClose={close}
      fullScreen={isMobile}
      fullWidth
      maxWidth="sm"
      aria-labelledby="pv-edit-post-title"
      PaperProps={{
        className: "pv-composer",
        "data-pv-theme": darkMode ? "dark" : "light",
      }}
    >
      <div className="pv-composer-header">
        <DialogTitle id="pv-edit-post-title">Edit Vibe</DialogTitle>
        <button
          type="button"
          className="pv-icon-button"
          aria-label="Close editor"
          disabled={isLoading}
          onClick={close}
        >
          <FiX />
        </button>
      </div>
      {openEditPostModal && post ? (
        <EditPostForm key={post._id} post={post} myInfo={myInfo} save={save} isSaving={isLoading} />
      ) : (
        <p className="pv-status" role="status">{isFetching ? "Loading Vibe…" : "This Vibe is unavailable."}</p>
      )}
    </Dialog>
  );
};

export default EditPost;
