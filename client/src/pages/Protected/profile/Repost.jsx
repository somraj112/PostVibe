import { useOutletContext } from "react-router-dom";
import Post from "../../../components/home/Post";

const Repost = () => {
  const { user } = useOutletContext();
  const reposts = (user.reposts ?? []).filter(Boolean);

  if (!reposts.length) return <p className="pv-status pv-profile-empty">No reposts yet.</p>;

  return (
    <div className="pv-feed-list">
      {reposts.map((post) => (
        <div className="pv-feed-entry" key={post._id}>
          <Post e={post} />
        </div>
      ))}
    </div>
  );
};

export default Repost;
