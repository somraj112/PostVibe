import { Menu, MenuItem } from "@mui/material";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { toggleMainMenu, logout } from "../../redux/slice";
import { useLogoutMeMutation } from "../../redux/service";
import { useEffect, useState } from "react";
import { FiLogOut, FiTrash2, FiUser } from "react-icons/fi";
import { Bounce, toast } from "react-toastify";
import DeleteAccountDialog from "./DeleteAccountDialog";
import "./MainMenu.css";

const MainMenu = () => {
  const { anchorE1, myInfo, darkMode } = useSelector((state) => state.service);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  const [logoutMe, logoutMeData] = useLogoutMeMutation();

  const dispatch = useDispatch();


  const handleClose = () => {
    dispatch(toggleMainMenu(null));
  };


  const handleLogout = async () => {
    handleClose();
    setTimeout(async () => {
      await logoutMe();
    }, 100);
  };

  useEffect(() => {
    if (logoutMeData.isSuccess) {
      localStorage.removeItem("token");
      toast.warning(logoutMeData.data.msg, {
        position: "top-center",
        autoClose: 2500,
        hideProgressBar: false,
        closeOnClick: true,
        pauseOnHover: true,
        draggable: true,
        theme: "colored",
        transition: Bounce,
      });
      dispatch(logout());
    }
    if (logoutMeData.isError) {
      toast.error(logoutMeData.error.data.msg, {
        position: "top-center",
        autoClose: 2500,
        hideProgressBar: false,
        closeOnClick: true,
        pauseOnHover: true,
        draggable: true,
        theme: "colored",
        transition: Bounce,
      });
    }
  }, [logoutMeData.isSuccess, logoutMeData.isError]);

  return (
    <>
      <Menu
        anchorEl={anchorE1}
        open={anchorE1 !== null ? true : false}
        onClose={handleClose}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
        PaperProps={{ className: "pv-account-menu", "data-pv-theme": darkMode ? "dark" : "light" }}
      >
        <MenuItem component={Link} to={`/profile/threads/${myInfo?._id}`} onClick={handleClose}>
          <FiUser aria-hidden="true" /> My Profile
        </MenuItem>
        <MenuItem onClick={handleLogout}><FiLogOut aria-hidden="true" /> Logout</MenuItem>
        <MenuItem className="pv-account-delete" onClick={() => {
          handleClose();
          setIsDeleteOpen(true);
        }}>
          <FiTrash2 aria-hidden="true" /> Delete my account
        </MenuItem>
      </Menu>
      {isDeleteOpen && <DeleteAccountDialog darkMode={darkMode} onClose={() => setIsDeleteOpen(false)} />}
    </>
  );
};

export default MainMenu;
