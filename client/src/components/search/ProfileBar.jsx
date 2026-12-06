import { Avatar } from "@mui/material";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import { useFollowUserMutation } from "../../redux/service";

const ProfileBar = ({ user, viewerId, isRefreshing }) => {
  const [followUser, { isLoading }] = useFollowUserMutation();
  const followers = user.followers ?? [];
  const isFollowing = followers.some((follower) => (follower?._id ?? follower) === viewerId);
  const profilePath = `/profile/threads/${user._id}`;

  const handleFollow = async () => {
    try {
      await followUser({ id: user._id, viewerId }).unwrap();
    } catch {
      toast.error("Couldn’t update your follow status. Try again.");
    }
  };

  return (
    <li className="pv-search-result">
      <Link className="pv-search-profile" to={profilePath}>
        <Avatar className="pv-avatar" src={user.profilePic} alt="">
          {user.userName?.trim().charAt(0).toUpperCase()}
        </Avatar>
        <span className="pv-search-identity">
          <strong>{user.userName}</strong>
          {user.bio && <span className="pv-search-bio">{user.bio}</span>}
          <span className="pv-search-followers">
            {followers.length.toLocaleString()} {followers.length === 1 ? "follower" : "followers"}
          </span>
        </span>
      </Link>
      {user._id !== viewerId && (
        <button
          className={`pv-button pv-button-${isFollowing ? "outline" : "primary"}`}
          type="button"
          aria-label={`${isFollowing ? "Unfollow" : "Follow"} ${user.userName}`}
          disabled={isLoading || isRefreshing}
          onClick={handleFollow}
        >
          {isFollowing ? "Unfollow" : "Follow"}
        </button>
      )}
    </li>
  );
};

export default ProfileBar;
