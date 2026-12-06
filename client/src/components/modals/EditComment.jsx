import {
  Button,
  Dialog,
  DialogContent,
  DialogTitle,
  Stack,
  useMediaQuery,
} from "@mui/material";
import { useEffect, useState } from "react";
import { FiX } from "react-icons/fi";
import { useDispatch, useSelector } from "react-redux";
import { editCommentModal } from "../../redux/slice";
import { useEditCommentMutation } from "../../redux/service";
import Loading from "../common/Loading";
import MentionInput from "../common/MentionInput";
import { Bounce, toast } from "react-toastify";
import "./AddPost.css";

const EditComment = () => {
  const { openEditCommentModal, commentId, commentText, darkMode } = useSelector(
    (state) => state.service
  );

  const [editComment, editCommentData] = useEditCommentMutation();

  const _700 = useMediaQuery("(min-width:700px)");

  const [text, setText] = useState("");

  const dispatch = useDispatch();

  const handleClose = () => {
    if (!editCommentData.isLoading) dispatch(editCommentModal(false));
  };

  const handleEdit = async () => {
    await editComment({ id: commentId, text });
  };

  useEffect(() => {
    if (openEditCommentModal) {
      setText(commentText ?? "");
    }
  }, [openEditCommentModal, commentId, commentText]);

  useEffect(() => {
    if (editCommentData.isSuccess) {
      dispatch(editCommentModal(false));
      toast.success(editCommentData.data.msg, {
        position: "top-center",
        autoClose: 2500,
        hideProgressBar: false,
        closeOnClick: true,
        pauseOnHover: true,
        draggable: true,
        theme: "colored",
        transition: Bounce,
      });
    }
    if (editCommentData.isError) {
      toast.error(editCommentData.error.data.msg, {
        position: "top-center",
        autoClose: 2500,
        hideProgressBar: false,
        closeOnClick: true,
        pauseOnHover: true,
        draggable: true,
        theme: "colored",
        transition: Bounce,
      });
    }
  }, [editCommentData.isSuccess, editCommentData.isError, dispatch]);

  return (
    <>
      <Dialog
        open={openEditCommentModal}
        onClose={handleClose}
        fullWidth
        fullScreen={_700 ? false : true}
        aria-labelledby="pv-edit-comment-title"
        PaperProps={{ "data-pv-theme": darkMode ? "dark" : "light" }}
      >
        <div className="pv-composer-header">
          <DialogTitle id="pv-edit-comment-title">Edit Comment</DialogTitle>
          <button
            type="button"
            className="pv-icon-button"
            aria-label="Cancel comment edit"
            disabled={editCommentData.isLoading}
            onClick={handleClose}
          >
            <FiX aria-hidden="true" />
          </button>
        </div>
        {editCommentData?.isLoading ? (
          <Stack height={"20vh"}>
            <Loading label="Saving comment…" />
          </Stack>
        ) : (
          <>
            <DialogContent>
              <Stack gap={2}>
                <MentionInput
                  className="pv-edit-comment-input"
                  aria-label="Edit reply"
                  rows={3}
                  value={text}
                  onValueChange={setText}
                />
                <Button
                  variant="contained"
                  sx={{
                    bgcolor: darkMode ? "var(--pv-accent)" : "black",
                    color: darkMode ? "var(--pv-on-accent)" : "white",
                    ":hover": { bgcolor: darkMode ? "var(--pv-accent-hover)" : "gray" },
                  }}
                  onClick={handleEdit}
                >
                  Update
                </Button>
              </Stack>
            </DialogContent>
          </>
        )}
      </Dialog>
    </>
  );
};

export default EditComment;
