import { Suspense } from "react";
import { useSelector } from "react-redux";
import { Outlet } from "react-router-dom";
import Header from "../../components/common/Header";
import AddPost from "../../components/modals/AddPost";
import EditProfile from "../../components/modals/EditProfile";
import MainMenu from "../../components/menu/MainMenu";
import MyMenu from "../../components/menu/MyMenu";
import EditPost from "../../components/modals/EditPost";
import EditComment from "../../components/modals/EditComment";
import "./ProtectedLayout.css";

const ProtectedLayout = () => {
  const { darkMode } = useSelector((state) => state.service);

  return (
    <div className="pv-shell" data-pv-theme={darkMode ? "dark" : "light"}>
      <Header />
      <AddPost />
      <EditProfile />
      <MainMenu />
      <MyMenu />
      <EditPost />
      <EditComment />
      <main className="pv-main">
        <Suspense fallback={<p className="pv-page pv-status" role="status">Loading page…</p>}>
          <Outlet />
        </Suspense>
      </main>
    </div>
  );
};

export default ProtectedLayout;
