import { Avatar } from "@mui/material";
import { useDispatch, useSelector } from "react-redux";
import { addPostModal } from "../../redux/slice";

const Input = () => {
  const { myInfo } = useSelector((state) => state.service);
  const dispatch = useDispatch();

  return (
    <button
      className="pv-quick-compose"
      type="button"
      aria-label="Start a new Vibe"
      onClick={() => dispatch(addPostModal(true))}
    >
      <Avatar
        className="pv-avatar"
        src={myInfo?.profilePic}
        alt=""
        aria-hidden="true"
      >
        {myInfo?.userName?.trim().charAt(0).toUpperCase()}
      </Avatar>
      <span className="pv-quick-compose-text">Start a Vibe…</span>
      <span className="pv-button pv-button-primary">New Vibe</span>
    </button>
  );
};

export default Input;
