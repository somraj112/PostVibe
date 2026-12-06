import { Avatar } from "@mui/material";
import { useState } from "react";
import { Helmet } from "react-helmet-async";
import { FiLink, FiMapPin } from "react-icons/fi";
import { useDispatch, useSelector } from "react-redux";
import { Link, NavLink, Outlet, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import { useFollowUserMutation, useUserDetailsQuery } from "../../../redux/service";
import { editProfileModal } from "../../../redux/slice";
import ProfileConnections from "./ProfileConnections";
import "./Profile.css";

const tabs = [
  { route: "threads", label: "Vibes" },
  { route: "replies", label: "Replies" },
  { route: "reposts", label: "Reposts" },
];

const ProfileLayout = () => {
  const { id } = useParams();
  const { myInfo } = useSelector((state) => state.service);
  const dispatch = useDispatch();
  const [connections, setConnections] = useState(null);
  const { currentData, isFetching, isError, refetch } = useUserDetailsQuery(id, { skip: !id });
  const [followUser, { isLoading: isFollowingRequest }] = useFollowUserMutation();
  const user = currentData?.user;

  if (!user) {
    if (isFetching) {
      return (
        <div className="pv-page pv-feed-skeleton" role="status" aria-label="Loading profile">
          <span /><span /><span />
        </div>
      );
    }

    return (
      <section className="pv-page pv-profile-empty">
        <h1 className="pv-page-title">{isError ? "Couldn’t load this profile" : "Profile unavailable"}</h1>
        {isError ? (
          <button className="pv-button pv-button-outline" type="button" onClick={refetch}>Try again</button>
        ) : (
          <Link className="pv-button pv-button-outline" to="/search">Find people</Link>
        )}
      </section>
    );
  }

  const isOwnProfile = user._id === myInfo?._id;
  const website = /^https?:\/\//i.test(user.website ?? "") ? user.website : null;
  const followers = user.followers ?? [];
  const followingCount = currentData.followingCount;
  const isFollowing = followers.some((follower) => (follower?._id ?? follower) === myInfo?._id);

  const handleFollow = async () => {
    try {
      await followUser({ id: user._id, viewerId: myInfo?._id }).unwrap();
    } catch {
      toast.error("Couldn’t update your follow status. Try again.");
    }
  };

  return (
    <section className="pv-page pv-profile" aria-labelledby="pv-profile-name">
      <Helmet><title>{user.userName + " | PostVibe"}</title></Helmet>
      <div className="pv-profile-header">
        <div className="pv-profile-cover" aria-hidden="true" />
        <div className="pv-profile-identity">
          <Avatar className="pv-avatar pv-profile-avatar" src={user.profilePic} alt="">
            {user.userName?.trim().charAt(0).toUpperCase()}
          </Avatar>
          <div className="pv-profile-details">
            <h1 id="pv-profile-name">{user.userName}</h1>
            {user.username && <p className="pv-profile-username">@{user.username}</p>}
            {user.bio && <p className="pv-profile-bio">{user.bio}</p>}
            {(user.location || website) && (
              <ul className="pv-profile-metadata" aria-label="Profile details">
                {user.location && <li><FiMapPin aria-hidden="true" /> <span>{user.location}</span></li>}
                {website && (
                  <li>
                    <FiLink aria-hidden="true" />
                    <a href={website} target="_blank" rel="noopener noreferrer">
                      {website.replace(/^https?:\/\//i, "")}
                    </a>
                  </li>
                )}
              </ul>
            )}
            <div className="pv-profile-connections">
              <button type="button" aria-haspopup="dialog" onClick={() => setConnections({ id, kind: "followers" })}>
                <strong>{followers.length.toLocaleString()}</strong> {followers.length === 1 ? "follower" : "followers"}
              </button>
              <button type="button" aria-haspopup="dialog" onClick={() => setConnections({ id, kind: "following" })}>
                {followingCount != null && <><strong>{followingCount.toLocaleString()}</strong>{" "}</>}following
              </button>
            </div>
          </div>
          {isOwnProfile ? (
            <button
              className="pv-button pv-button-outline pv-profile-action"
              type="button"
              onClick={() => dispatch(editProfileModal(true))}
            >
              Edit profile
            </button>
          ) : (
            <button
              className={`pv-button pv-button-${isFollowing ? "outline" : "primary"} pv-profile-action`}
              type="button"
              disabled={isFollowingRequest || isFetching}
              onClick={handleFollow}
            >
              {isFollowing ? "Unfollow" : "Follow"}
            </button>
          )}
        </div>
        <nav className="pv-profile-tabs" aria-label="Profile activity">
          {tabs.map(({ route, label }) => (
            <NavLink key={route} to={`/profile/${route}/${user._id}`}>{label}</NavLink>
          ))}
        </nav>
      </div>
      <Outlet context={{ user, isOwnProfile }} />
      {connections?.id === id && (
        <ProfileConnections {...connections} onClose={() => setConnections(null)} />
      )}
    </section>
  );
};

export default ProfileLayout;
