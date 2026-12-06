import { Dialog, DialogContent, DialogTitle } from "@mui/material";
import { useState } from "react";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { serviceApi, useDeleteMyAccountMutation } from "../../redux/service";
import { logout } from "../../redux/slice";

const CONFIRMATION = "DELETE";

const DeleteAccountDialog = ({ darkMode, onClose }) => {
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState(null);
  const [deleteAccount, { isLoading }] = useDeleteMyAccountMutation();
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const submit = async (event) => {
    event.preventDefault();
    if (confirmation !== CONFIRMATION || isLoading) return;
    setError(null);

    try {
      const result = await deleteAccount(confirmation).unwrap();
      localStorage.removeItem("token");
      localStorage.removeItem("hasSession");
      navigate("/", { replace: true });
      dispatch(logout());
      dispatch(serviceApi.util.resetApiState());
      window.dispatchEvent(new Event("session-change"));
      toast.success(result.msg);
    } catch (failure) {
      setError(failure.data?.msg || "Couldn’t delete your account. Please try again.");
    }
  };

  return (
    <Dialog
      open
      fullWidth
      maxWidth="xs"
      aria-labelledby="pv-delete-account-title"
      aria-describedby="pv-delete-account-description"
      onClose={isLoading ? undefined : onClose}
      PaperProps={{ role: "alertdialog", className: "pv-delete-account-dialog", "data-pv-theme": darkMode ? "dark" : "light" }}
    >
      <DialogTitle id="pv-delete-account-title">Delete my account</DialogTitle>
      <DialogContent component="form" onSubmit={submit} className="pv-delete-account-form" aria-busy={isLoading}>
        <p id="pv-delete-account-description">
          This permanently deletes your account, posts, and replies and signs you out.
        </p>
        <label htmlFor="pv-delete-confirmation">Type <strong>{CONFIRMATION}</strong> to confirm.</label>
        <input
          id="pv-delete-confirmation"
          value={confirmation}
          onChange={(event) => setConfirmation(event.target.value)}
          disabled={isLoading}
          autoComplete="off"
          spellCheck={false}
        />
        {error && <p role="alert">{error}</p>}
        <div className="pv-delete-account-actions">
          <button className="pv-button pv-button-outline" onClick={onClose} disabled={isLoading} type="button" autoFocus>Cancel</button>
          <button className="pv-button pv-delete-account-submit" disabled={confirmation !== CONFIRMATION || isLoading} type="submit">
            {isLoading ? "Deleting…" : "Delete account"}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default DeleteAccountDialog;
