import { Avatar, Dialog, DialogContent, DialogTitle } from "@mui/material";
import { FiX } from "react-icons/fi";
import { useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { useUserConnectionsQuery } from "../../../redux/service";

const ProfileConnections = ({ id, kind, onClose }) => {
  const darkMode = useSelector((state) => state.service.darkMode);
  const { currentData, isFetching, isError, refetch } = useUserConnectionsQuery({ id, kind }, {
    refetchOnMountOrArgChange: true,
  });
  const users = currentData?.users ?? [];
  const isFollowers = kind === "followers";

  return (
    <Dialog
      open
      onClose={onClose}
      fullWidth
      maxWidth="xs"
      aria-labelledby="pv-connections-title"
      PaperProps={{ className: "pv-connections-dialog", "data-pv-theme": darkMode ? "dark" : "light" }}
    >
      <div className="pv-connections-header">
        <DialogTitle id="pv-connections-title">{isFollowers ? "Followers" : "Following"}</DialogTitle>
        <button className="pv-icon-button" type="button" aria-label="Close" onClick={onClose} autoFocus>
          <FiX aria-hidden="true" />
        </button>
      </div>
      <DialogContent>
        {isFetching && !currentData ? (
          <p role="status">Loading accounts…</p>
        ) : isError ? (
          <div role="status">
            <p>Couldn’t load these accounts.</p>
            <button className="pv-button pv-button-outline" type="button" onClick={refetch}>Try again</button>
          </div>
        ) : users.length === 0 ? (
          <p>{isFollowers ? "No followers yet." : "This account isn’t following anyone yet."}</p>
        ) : (
          <ul className="pv-connections-list">
            {users.map((user) => (
              <li key={user._id}>
                <Link to={`/profile/threads/${user._id}`} onClick={onClose}>
                  <Avatar className="pv-avatar" src={user.profilePic} alt="">
                    {user.userName?.trim().charAt(0).toUpperCase()}
                  </Avatar>
                  <span>{user.userName}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default ProfileConnections;
