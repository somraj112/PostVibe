import { FiMenu, FiMoon, FiSun } from "react-icons/fi";
import { TbMessageCircleBolt } from "react-icons/tb";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { toggleColorMode, toggleMainMenu } from "../../redux/slice";
import Navbar from "./Navbar";
import Notifications from "./Notifications";

const Header = () => {
  const { anchorE1, darkMode } = useSelector((state) => state.service);
  const dispatch = useDispatch();

  return (
    <header className="pv-header">
      <div className="pv-header-inner">
        <Link className="pv-brand" to="/">
          <TbMessageCircleBolt aria-hidden="true" />
          PostVibe
        </Link>
        <Navbar />
        <div className="pv-header-tools">
          <Notifications />
          <button
            className="pv-icon-button"
            type="button"
            aria-label={darkMode ? "Use light mode" : "Use dark mode"}
            onClick={() => dispatch(toggleColorMode())}
          >
            {darkMode ? <FiSun /> : <FiMoon />}
          </button>
          <button
            className="pv-icon-button"
            type="button"
            aria-label="Account menu"
            aria-haspopup="menu"
            aria-expanded={Boolean(anchorE1)}
            onClick={(event) => dispatch(toggleMainMenu(event.currentTarget))}
          >
            <FiMenu />
          </button>
        </div>
      </div>
    </header>
  );
};

export default Header;
