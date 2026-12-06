import { Avatar, Dialog, DialogContent, DialogTitle } from "@mui/material";
import dayjs from "dayjs";
import { useState } from "react";
import { FiArrowRight, FiAtSign, FiBell, FiHeart, FiMessageCircle, FiRepeat, FiUserPlus, FiX } from "react-icons/fi";
import { useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import { useMarkNotificationsReadMutation, useNotificationsQuery, useUnreadNotificationsQuery } from "../../redux/service";
import "./Notifications.css";

const activity = {
  mention: { icon: FiAtSign, text: (reply) => reply ? "mentioned you in a reply." : "mentioned you in a post." },
  follow: { icon: FiUserPlus, text: () => "followed you." },
  like: { icon: FiHeart, text: () => "liked your post." },
  comment: { icon: FiMessageCircle, text: () => "commented on your post." },
  repost: { icon: FiRepeat, text: () => "reposted your post." },
};

const formatTime = (createdAt) => {
  const date = dayjs(createdAt);
  const minutes = Math.max(0, dayjs().diff(date, "minute"));
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)}h ago`;
  return date.format("MMM D, YYYY");
};

const NotificationRow = ({ item, onOpen }) => {
  const { actor, kind, post, reply, readAt, createdAt } = item;
  const entry = activity[kind];
  if (!actor || !entry) return null;
  const Icon = entry.icon;
  const profilePath = `/profile/threads/${actor._id}`;
  const postPath = post && `/post/${post}${reply ? `#reply-${reply}` : ""}`;

  return (
    <li className={`pv-notice${readAt ? "" : " pv-notice-unread"}`}>
      <Link className="pv-notice-avatar" to={profilePath} aria-label={`View ${actor.userName}’s profile`} onClick={() => onOpen(item)}>
        <Avatar className="pv-avatar" src={actor.profilePic} alt="">{actor.userName?.[0]?.toUpperCase()}</Avatar>
        <Icon className="pv-notice-kind" aria-hidden="true" />
      </Link>
      <div className="pv-notice-message">
        <p>
          {!readAt && <span className="pv-notice-sr">Unread. </span>}
          <Link to={profilePath} onClick={() => onOpen(item)}>{actor.userName}</Link> {entry.text(reply)}
        </p>
        <time dateTime={createdAt}>{formatTime(createdAt)}</time>
      </div>
      {postPath && (
        <Link className="pv-icon-button pv-notice-post" to={postPath} aria-label={reply ? "Open reply" : "Open post"} onClick={() => onOpen(item)}>
          <FiArrowRight aria-hidden="true" />
        </Link>
      )}
    </li>
  );
};

const NotificationInbox = ({ viewerId, darkMode, count, onClose }) => {
  const [pages, setPages] = useState([null]);
  const before = pages.at(-1);
  const { currentData, isFetching, isError, refetch } = useNotificationsQuery({ viewerId, before }, {
    refetchOnMountOrArgChange: true,
    pollingInterval: before ? 0 : 30_000,
  });
  const [markRead, { isLoading: isMarking }] = useMarkNotificationsReadMutation();
  const items = currentData?.notifications ?? [];

  const openNotification = (item) => {
    if (!item.readAt) markRead({ viewerId, id: item._id }).unwrap().catch(() => toast.error("Couldn’t mark the notification as read."));
    onClose();
  };

  const markAll = async () => {
    try {
      await markRead({ viewerId }).unwrap();
    } catch {
      toast.error("Couldn’t mark notifications as read. Try again.");
    }
  };

  return (
    <Dialog
      open
      onClose={onClose}
      fullWidth
      maxWidth="xs"
      aria-labelledby="pv-notifications-title"
      PaperProps={{ className: "pv-notifications-dialog", "data-pv-theme": darkMode ? "dark" : "light" }}
    >
      <div className="pv-notifications-header">
        <DialogTitle id="pv-notifications-title">Notifications</DialogTitle>
        <button className="pv-icon-button" type="button" onClick={onClose} aria-label="Close notifications" autoFocus>
          <FiX aria-hidden="true" />
        </button>
      </div>
      <DialogContent className="pv-notifications-content" aria-busy={isFetching}>
        {(count > 0 || items.some((item) => !item.readAt)) && (
          <div className="pv-notifications-toolbar">
            <button className="pv-button pv-button-outline" type="button" disabled={isMarking} onClick={markAll}>Mark all as read</button>
          </div>
        )}
        {isError && (
          <div className="pv-status" role="status">
            <p>Couldn’t load notifications.</p>
            <button className="pv-button pv-button-outline" type="button" onClick={refetch}>Try again</button>
          </div>
        )}
        {!currentData && !isError && <p className="pv-status" role="status">Loading notifications…</p>}
        {currentData && !isError && !items.length && (
          <p className="pv-status">{before ? "No more notifications." : "You’re all caught up."}</p>
        )}
        {items.length > 0 && (
          <ul className="pv-notice-list">
            {items.map((item) => <NotificationRow key={item._id} item={item} onOpen={openNotification} />)}
          </ul>
        )}
        {(before || currentData?.next) && (
          <nav className="pv-notifications-paging" aria-label="Notification pages">
            {before && <button className="pv-button pv-button-outline" type="button" onClick={() => setPages(pages.slice(0, -1))}>Newer</button>}
            {currentData?.next && <button className="pv-button pv-button-outline" type="button" onClick={() => setPages([...pages, currentData.next])}>Older</button>}
          </nav>
        )}
      </DialogContent>
    </Dialog>
  );
};

const Notifications = () => {
  const { myInfo, darkMode } = useSelector((state) => state.service);
  const viewerId = myInfo?._id;
  const [open, setOpen] = useState(false);
  const { currentData, refetch } = useUnreadNotificationsQuery(viewerId, {
    skip: !viewerId, pollingInterval: 30_000, refetchOnMountOrArgChange: true,
  });
  const count = currentData?.count ?? 0;

  return (
    <>
      <button
        className="pv-icon-button pv-notifications-bell"
        type="button"
        aria-label={count ? `Notifications (${count} unread)` : "Notifications"}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => { setOpen(true); void refetch(); }}
      >
        <FiBell aria-hidden="true" />
        {count > 0 && <span className="pv-notifications-badge" aria-hidden="true">{count > 99 ? "99+" : count}</span>}
      </button>
      {open && <NotificationInbox viewerId={viewerId} darkMode={darkMode} count={count} onClose={() => setOpen(false)} />}
    </>
  );
};

export default Notifications;
