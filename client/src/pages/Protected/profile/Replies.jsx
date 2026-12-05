import { useOutletContext } from "react-router-dom";
import Comments from "../../../components/home/post/Comments";

const Replies = () => {
  const { user } = useOutletContext();
  const replies = (user.replies ?? []).filter(Boolean);

  if (!replies.length) return <p className="pv-status pv-profile-empty">No replies yet.</p>;

  return (
    <div className="pv-feed-list">
      {replies.map((reply) => (
        <div key={reply._id} className="pv-feed-entry pv-profile-reply">
          <Comments e={reply} postId={reply.post} />
        </div>
      ))}
    </div>
  );
};

export default Replies;
