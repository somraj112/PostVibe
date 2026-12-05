import { Box } from "@mui/material";
import { useSelector } from "react-redux";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import Error from "./pages/Error";
import Home from "./pages/Protected/Home";
import ProtectedLayout from "./pages/Protected/ProtectedLayout";
import Register from "./pages/Register";
import { useMyInfoQuery } from "./redux/service";
import Loading from "./components/common/Loading";
import { lazy, useEffect, useState } from "react";

const ProfileLayout = lazy(() => import("./pages/Protected/profile/ProfileLayout"));

const Replies = lazy(() => import("./pages/Protected/profile/Replies"));

const Repost = lazy(() => import("./pages/Protected/profile/Repost"));

const Threads = lazy(() => import("./pages/Protected/profile/Threads"));

const Search = lazy(() => import("./pages/Protected/Search"));

const SinglePost = lazy(() => import("./pages/Protected/SinglePost"));

const App = () => {
  const { darkMode, myInfo } = useSelector((state) => state.service);

  const [hasSession, setHasSession] = useState(
    localStorage.getItem("hasSession") === "true",
  );

  useEffect(() => {
    const updateSession = () => {
      setHasSession(localStorage.getItem("hasSession") === "true");
    };

    window.addEventListener("session-change", updateSession);

    return () => {
      window.removeEventListener("session-change", updateSession);
    };
  }, []);

  const { isLoading, isFetching } = useMyInfoQuery(undefined, {
    skip: !hasSession,
    refetchOnFocus: false,
    refetchOnReconnect: false,
    refetchOnMountOrArgChange: true,
  });

  if (hasSession && !myInfo && (isLoading || isFetching)) {
    return <Loading fullScreen />;
  }
  return (
    <Box minHeight="100vh" className={darkMode ? "mode" : ""}>
      <BrowserRouter
        future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      >
        <Routes>
          {!myInfo && !isLoading && <Route path="/*" element={<Register />} />}

          {myInfo && (
            <Route path="/" element={<ProtectedLayout />}>
              <Route index element={<Home />} />
              <Route path="post/:id" element={<SinglePost />} />
              <Route path="search" element={<Search />} />
              <Route path="profile" element={<ProfileLayout />}>
                <Route path="threads/:id" element={<Threads />} />
                <Route path="replies/:id" element={<Replies />} />
                <Route path="reposts/:id" element={<Repost />} />
              </Route>
            </Route>
          )}

          <Route path="*" element={<Error />} />
        </Routes>
      </BrowserRouter>
    </Box>
  );
};

export default App;
