import { Avatar, Dialog, DialogContent, DialogTitle, Stack, TextField, useMediaQuery } from "@mui/material";
import { useEffect, useRef, useState } from "react";
import { FiX } from "react-icons/fi";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import { useUpdateProfileMutation } from "../../redux/service";
import { editProfileModal } from "../../redux/slice";
import "./AddPost.css";

const EditProfile = () => {
  const { openEditProfileModal, myInfo, darkMode } = useSelector((state) => state.service);
  const isMobile = useMediaQuery("(max-width: 699px)");
  const dispatch = useDispatch();
  const fileInput = useRef();
  const [picture, setPicture] = useState(null);
  const [preview, setPreview] = useState("");
  const [draft, setDraft] = useState({});
  const [error, setError] = useState(null);
  const [updateProfile, { isLoading }] = useUpdateProfileMutation();

  const valueFor = (field) => draft[field] ?? myInfo?.[field] ?? "";

  const changeField = (field) => (event) => {
    const { value } = event.target;
    setDraft((current) => ({ ...current, [field]: value }));
    if (error?.field === field) setError(null);
  };

  useEffect(() => {
    if (!picture) {
      setPreview("");
      return;
    }
    const url = URL.createObjectURL(picture);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [picture]);

  const close = () => {
    dispatch(editProfileModal(false));
    setPicture(null);
    setDraft({});
    setError(null);
  };

  const save = async (event) => {
    event.preventDefault();
    setError(null);
    const data = new FormData();
    const normalizedUsername = valueFor("username").trim().toLowerCase();
    if (draft.username !== undefined && normalizedUsername !== myInfo?.username) {
      if (!/^[a-z0-9_]{3,30}$/.test(normalizedUsername)) {
        setError({ field: "username", message: "Use 3–30 letters, numbers, or underscores." });
        return;
      }
      data.append("username", normalizedUsername);
    }
    if (draft.bio !== undefined && draft.bio !== (myInfo?.bio ?? "")) data.append("text", draft.bio);
    const profileFields = ["userName", "location", "website"].filter((field) =>
      draft[field] !== undefined && draft[field].trim() !== (myInfo?.[field] ?? ""),
    );
    for (const field of profileFields) data.append(field, draft[field].trim());
    if (picture) data.append("media", picture);
    if (data.keys().next().done) {
      close();
      return;
    }

    try {
      const result = await updateProfile(data).unwrap();
      if (data.has("username") && result.username !== normalizedUsername) {
        setError({ field: "username", message: "Couldn’t save your username. Try again shortly." });
        return;
      }
      if (profileFields.some((field) => typeof result.profileFields?.[field] !== "string")) {
        setError({ message: "Couldn’t save all your profile changes. Try again shortly." });
        return;
      }
      toast.success(result.msg);
      close();
    } catch (failure) {
      setError({
        field: failure.data?.field ?? (data.has("username") && failure.status === 409 ? "username" : null),
        message: failure.data?.msg || "Couldn’t update your profile. Try again.",
      });
    }
  };

  return (
    <Dialog
      open={openEditProfileModal}
      onClose={isLoading ? undefined : close}
      fullWidth
      fullScreen={isMobile}
      aria-labelledby="pv-edit-profile-title"
      PaperProps={{ className: "pv-composer", "data-pv-theme": darkMode ? "dark" : "light" }}
    >
      <div className="pv-composer-header">
        <DialogTitle id="pv-edit-profile-title">Edit profile</DialogTitle>
        <button className="pv-icon-button" type="button" aria-label="Close" disabled={isLoading} onClick={close}>
          <FiX aria-hidden="true" />
        </button>
      </div>
      <DialogContent component="form" className="pv-composer-form" onSubmit={save} aria-busy={isLoading}>
        <Stack spacing={2} sx={{
          "& .MuiInputBase-root": { color: "var(--pv-text)" },
          "& .MuiInputLabel-root:not(.Mui-error), & .MuiFormHelperText-root:not(.Mui-error)": { color: "var(--pv-muted)" },
          "& .MuiOutlinedInput-root:not(.Mui-error) .MuiOutlinedInput-notchedOutline": { borderColor: "var(--pv-control-line)" },
          "& .MuiInputBase-input.Mui-disabled": { WebkitTextFillColor: "var(--pv-muted)" },
        }}>
          <Stack alignItems="center" spacing={1}>
            <Avatar className="pv-avatar" src={preview || myInfo?.profilePic} alt="" sx={{ width: 96, height: 96 }} />
            <button className="pv-button pv-button-outline" type="button" disabled={isLoading} onClick={() => fileInput.current.click()}>
              Change photo
            </button>
            <input
              type="file"
              hidden
              accept="image/*"
              ref={fileInput}
              onChange={(event) => setPicture(event.target.files[0] ?? null)}
            />
          </Stack>
          <TextField
            label="Display name"
            value={valueFor("userName")}
            onChange={changeField("userName")}
            required
            disabled={isLoading}
            error={error?.field === "userName"}
            helperText={error?.field === "userName" ? error.message : undefined}
            inputProps={{ maxLength: 80, autoComplete: "name" }}
          />
          <TextField
            label="Username"
            value={valueFor("username")}
            onChange={changeField("username")}
            disabled={isLoading}
            error={error?.field === "username"}
            helperText={error?.field === "username" ? error.message : "3–30 letters, numbers, or underscores."}
            autoComplete="off"
            inputProps={{ autoCapitalize: "none", spellCheck: false }}
          />
          <TextField label="Email" value={myInfo?.email ?? ""} disabled />
          <TextField label="Bio" value={valueFor("bio")} onChange={changeField("bio")} disabled={isLoading} multiline />
          <TextField
            label="Location"
            value={valueFor("location")}
            onChange={changeField("location")}
            disabled={isLoading}
            error={error?.field === "location"}
            helperText={error?.field === "location" ? error.message : undefined}
            inputProps={{ maxLength: 100 }}
          />
          <TextField
            label="Website"
            type="url"
            value={valueFor("website")}
            onChange={changeField("website")}
            disabled={isLoading}
            error={error?.field === "website"}
            helperText={error?.field === "website" ? error.message : undefined}
            inputProps={{ maxLength: 2048, autoComplete: "url" }}
          />
          {error && !error.field && <p role="alert">{error.message}</p>}
          <button className="pv-button pv-button-primary" type="submit" disabled={isLoading}>
            {isLoading ? "Saving…" : "Save changes"}
          </button>
        </Stack>
      </DialogContent>
    </Dialog>
  );
};

export default EditProfile;
