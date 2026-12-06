import { Avatar, Menu, MenuItem } from "@mui/material";
import dayjs from "dayjs";
import { useState } from "react";
import { FiMoreHorizontal } from "react-icons/fi";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import { useDeleteCommentMutation } from "../../../redux/service";
import { addCommentId, addCommentText, editCommentModal } from "../../../redux/slice";
import MentionText from "../../common/MentionText";

const Comments = ({ e: reply, postId }) => {
  const viewerId = useSelector((state) => state.service.myInfo?._id);
  const [anchor, setAnchor] = useState(null);
  const [deleteComment, { isLoading }] = useDeleteCommentMutation();
  const dispatch = useDispatch();
  const author = reply.admin;
  const name = author?.userName || "Deleted user";
  const isOwner = author?._id === viewerId;

  const remove = async () => {
    setAnchor(null);
    try {
      await deleteComment({ postId, id: reply._id }).unwrap();
      toast.success("Reply deleted.");
    } catch (error) {
      toast.error(error?.data?.msg || "Couldn’t delete the reply. Try again.");
    }
  };

  return (
    <article className="pv-comment">
      <Avatar className="pv-avatar" src={author?.profilePic} alt="">
        {name.trim().charAt(0).toUpperCase()}
      </Avatar>
      <div className="pv-comment-text">
        <strong>{name}</strong>
        <p>{reply.text && <MentionText text={reply.text} mentions={reply.mentions} />}</p>
      </div>
      {reply.createdAt && dayjs(reply.createdAt).isValid() && (
        <time dateTime={reply.createdAt}>{dayjs(reply.createdAt).format("DD MMM YYYY")}</time>
      )}
      {isOwner && (
        <>
          <button
            className="pv-icon-button"
            type="button"
            aria-label="Reply options"
            aria-haspopup="menu"
            aria-expanded={Boolean(anchor)}
            disabled={isLoading}
            onClick={(event) => setAnchor(event.currentTarget)}
          >
            <FiMoreHorizontal />
          </button>
          <Menu anchorEl={anchor} open={Boolean(anchor)} onClose={() => setAnchor(null)}>
            <MenuItem onClick={() => {
              setAnchor(null);
              dispatch(addCommentId(reply._id));
              dispatch(addCommentText(reply.text));
              dispatch(editCommentModal(true));
            }}>
              Edit
            </MenuItem>
            <MenuItem onClick={remove}>Delete</MenuItem>
          </Menu>
        </>
      )}
    </article>
  );
};

export default Comments;
