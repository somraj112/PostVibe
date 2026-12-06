import { Avatar } from "@mui/material";
import { Link } from "react-router-dom";
import FollowButton from "../common/FollowButton";

const ProfileBar = ({ user, viewerId, isRefreshing }) => {
  const followers = user.followers ?? [];
  const isFollowing = followers.some((follower) => (follower?._id ?? follower) === viewerId);
  const profilePath = `/profile/threads/${user._id}`;

  return (
    <li className="pv-search-result">
      <Link className="pv-search-profile" to={profilePath}>
        <Avatar className="pv-avatar" src={user.profilePic} alt="">
          {user.userName?.trim().charAt(0).toUpperCase()}
        </Avatar>
        <span className="pv-search-identity">
          <strong>{user.userName}</strong>
          {user.username && <span className="pv-search-bio">@{user.username}</span>}
          {user.bio && <span className="pv-search-bio">{user.bio}</span>}
          <span className="pv-search-followers">
            {followers.length.toLocaleString()} {followers.length === 1 ? "follower" : "followers"}
          </span>
        </span>
      </Link>
      <FollowButton user={user} viewerId={viewerId} isFollowing={isFollowing} disabled={isRefreshing} />
    </li>
  );
};

export default ProfileBar;
