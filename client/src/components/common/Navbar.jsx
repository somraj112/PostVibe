import { FiArrowLeft, FiEdit, FiHome, FiSearch, FiUser } from "react-icons/fi";
import { useDispatch, useSelector } from "react-redux";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { addPostModal } from "../../redux/slice";

const Navbar = () => {
  const { myInfo } = useSelector((state) => state.service);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  return (
    <nav className="pv-nav" aria-label="Main navigation">
      {pathname.startsWith("/post/") && (
        <button
          type="button"
          className="pv-icon-button pv-nav-back"
          onClick={() => navigate(-1)}
          aria-label="Go back"
        >
          <FiArrowLeft />
        </button>
      )}
      <NavLink className="pv-icon-button" to="/" end aria-label="Home" title="Home">
        <FiHome />
      </NavLink>
      <NavLink className="pv-icon-button" to="/search" aria-label="Search" title="Search">
        <FiSearch />
      </NavLink>
      <button
        type="button"
        className="pv-icon-button"
        aria-label="Create a Vibe"
        title="Create a Vibe"
        onClick={() => dispatch(addPostModal(true))}
      >
        <FiEdit />
      </button>
      <NavLink
        className={`pv-icon-button${pathname.startsWith("/profile/") ? " pv-nav-section" : ""}`}
        to={`/profile/threads/${myInfo._id}`}
        aria-label="My profile"
        title="My profile"
      >
        <FiUser />
      </NavLink>
    </nav>
  );
};

export default Navbar;
