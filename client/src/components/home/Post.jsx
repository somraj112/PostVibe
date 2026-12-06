import { Avatar } from "@mui/material";
import dayjs from "dayjs";
import { FaHeart } from "react-icons/fa6";
import { FiHeart, FiMessageCircle, FiMoreHorizontal, FiRepeat, FiShare } from "react-icons/fi";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import { useLikePostMutation, useRepostMutation } from "../../redux/service";
import { addPostId, toggleMyMenu } from "../../redux/slice";
import { getVideoPosterUrl } from "./videoPoster";
import MentionText from "../common/MentionText";
import "./Post.css";

const formatTime = (timestamp) => {
  const date = dayjs(timestamp);
  const minutes = Math.max(0, dayjs().diff(date, "minute"));
  if (minutes < 1) return "Now";
  if (minutes < 60) return `${minutes}m`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)}h`;
  if (minutes < 10080) return `${Math.floor(minutes / 1440)}d`;
  return date.format("DD MMM YYYY");
};

const Post = ({ e: post, isDetail = false }) => {
  const { myInfo, anchorE2, postId: menuPostId } = useSelector((state) => state.service);
  const dispatch = useDispatch();
  const postId = post?._id;
  const [likePost, { isLoading: isLiking }] = useLikePostMutation({
    fixedCacheKey: postId ? `like-${postId}` : undefined,
  });
  const [repost, { isLoading: isReposting }] = useRepostMutation({
    fixedCacheKey: postId ? `repost-${postId}` : undefined,
  });

  if (!postId) return null;

  const adminId = post.admin?._id ?? post.admin;
  const isOwner = Boolean(adminId && adminId === myInfo?._id);
  const author = isOwner ? myInfo : post.admin;
  const name = author?.userName || "Deleted user";
  const likes = post.likes ?? [];
  const likesCount = likes.length;
  const replyCount = post.comments?.length ?? 0;
  const isLiked = likes.some((item) => (item?._id ?? item) === myInfo?._id);
  const isReposted = myInfo?.reposts?.some((item) => (item?._id ?? item) === postId);
  const videoPoster = post.mediaType === "video" ? getVideoPosterUrl(post.media) : undefined;
  const postPath = `/post/${postId}`;
  const profilePath = adminId && `/profile/threads/${adminId}`;

  const toggleLike = async () => {
    try {
      await likePost({ id: postId, liked: !isLiked }).unwrap();
    } catch {
      toast.error("Couldn’t update your like. Try again.");
    }
  };

  const handleRepost = async () => {
    try {
      await repost(postId).unwrap();
      toast.success("Vibe reposted.");
    } catch (error) {
      toast.error(error?.data?.msg || "Couldn’t repost this Vibe. Try again.");
    }
  };

  const share = async () => {
    const url = new URL(postPath, window.location.origin).href;
    if (navigator.share) {
      try {
        await navigator.share({ title: "PostVibe", url });
        return;
      } catch (error) {
        if (error.name === "AbortError") return;
      }
    }

    try {
      await navigator.clipboard.writeText(url);
      toast.success("Vibe link copied.");
    } catch {
      toast.error("Couldn’t share this Vibe.");
    }
  };

  return (
    <article className="pv-post">
      <header className="pv-post-header">
        <Avatar className="pv-avatar pv-post-avatar" src={author?.profilePic} alt="">
          {name.trim().charAt(0).toUpperCase()}
        </Avatar>
        {profilePath ? (
          <Link className="pv-post-author" to={profilePath}>{name}</Link>
        ) : (
          <strong className="pv-post-author">{name}</strong>
        )}
        {post.createdAt && dayjs(post.createdAt).isValid() && (
          <time dateTime={post.createdAt} title={dayjs(post.createdAt).format("DD MMM YYYY, HH:mm")}>
            {formatTime(post.createdAt)}
          </time>
        )}
        {isOwner && (
          <button
            className="pv-icon-button pv-post-menu"
            type="button"
            aria-label="Post options"
            aria-haspopup="menu"
            aria-expanded={Boolean(anchorE2 && menuPostId === postId)}
            onClick={(event) => {
              dispatch(addPostId(postId));
              dispatch(toggleMyMenu(event.currentTarget));
            }}
          >
            <FiMoreHorizontal />
          </button>
        )}
      </header>
      <div className="pv-post-body">
        {post.text && (post.mentions?.length ? (
          <p className="pv-post-text">
            <MentionText text={post.text} mentions={post.mentions} postPath={isDetail ? undefined : postPath} />
          </p>
        ) : isDetail ? (
          <p className="pv-post-text">{post.text}</p>
        ) : (
          <Link className="pv-post-text" to={postPath}>{post.text}</Link>
        ))}
        {post.media && (post.mediaType === "video" ? (
          <video
            className="pv-post-video"
            src={post.media}
            controls
            playsInline
            poster={videoPoster}
            preload={videoPoster ? "none" : "metadata"}
            aria-label="Video attached to this Vibe"
          />
        ) : isDetail ? (
          <img className="pv-post-image" src={post.media} alt="Image attached to this Vibe" decoding="async" />
        ) : (
          <Link className="pv-post-media" to={postPath} aria-label="Open Vibe with image">
            <img className="pv-post-image" src={post.media} alt="" loading="lazy" decoding="async" />
          </Link>
        ))}
        <div className="pv-post-actions">
          <button
            className="pv-post-action"
            type="button"
            aria-label={`Like Vibe, ${likesCount} ${likesCount === 1 ? "like" : "likes"}`}
            aria-pressed={isLiked}
            disabled={isLiking}
            onClick={toggleLike}
          >
            {isLiked ? <FaHeart aria-hidden="true" /> : <FiHeart aria-hidden="true" />}
            <span aria-hidden="true">{likesCount}</span>
          </button>
          <Link
            className="pv-post-action"
            to={`${postPath}#comment`}
            aria-label={`Reply, ${replyCount} ${replyCount === 1 ? "reply" : "replies"}`}
          >
            <FiMessageCircle aria-hidden="true" />
            <span aria-hidden="true">{replyCount}</span>
          </Link>
          <button
            className={`pv-post-action${isReposted ? " pv-post-reposted" : ""}`}
            type="button"
            aria-label={isReposted ? "Vibe reposted" : "Repost Vibe"}
            disabled={isReposting || isReposted}
            onClick={handleRepost}
          >
            <FiRepeat aria-hidden="true" />
          </button>
          <button className="pv-post-action pv-post-share" type="button" aria-label="Share Vibe" onClick={share}>
            <FiShare aria-hidden="true" />
          </button>
        </div>
      </div>
    </article>
  );
};

export default Post;
