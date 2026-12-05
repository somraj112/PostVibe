import { useDispatch } from "react-redux";
import { useOutletContext } from "react-router-dom";
import Post from "../../../components/home/Post";
import { addPostModal } from "../../../redux/slice";

const Threads = () => {
  const { user, isOwnProfile } = useOutletContext();
  const dispatch = useDispatch();
  const threads = (user.threads ?? []).filter(Boolean);

  if (!threads.length) {
    return (
      <div className="pv-status pv-profile-empty">
        <p>No Vibes yet.</p>
        {isOwnProfile && (
          <button
            className="pv-button pv-button-primary"
            type="button"
            onClick={() => dispatch(addPostModal(true))}
          >
            Write your first Vibe
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="pv-feed-list">
      {threads.map((post) => (
        <div className="pv-feed-entry" key={post._id}>
          <Post e={post} />
        </div>
      ))}
    </div>
  );
};

export default Threads;
