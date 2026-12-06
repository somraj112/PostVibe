import { toast } from "react-toastify";
import { useFollowUserMutation } from "../../redux/service";

const FollowButton = ({ user, viewerId, isFollowing, disabled = false }) => {
  const [followUser, { isLoading }] = useFollowUserMutation();
  const label = isFollowing ? "Unfollow" : "Follow";

  if (!viewerId || user._id === viewerId || typeof isFollowing !== "boolean") return null;

  const handleFollow = async () => {
    try {
      await followUser({ id: user._id, viewerId, following: !isFollowing }).unwrap();
    } catch {
      toast.error("Couldn’t update your follow status. Try again.");
    }
  };

  return (
    <button
      className={`pv-button pv-button-${isFollowing ? "outline" : "primary"}`}
      type="button"
      aria-label={`${label} ${user.userName}`}
      disabled={disabled || isLoading}
      onClick={handleFollow}
    >
      {label}
    </button>
  );
};

export default FollowButton;
