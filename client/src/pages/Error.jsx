import { useEffect, useRef } from "react";
import { Helmet } from "react-helmet-async";
import { FiArrowLeft, FiSearch } from "react-icons/fi";
import { TbMessageCircleBolt } from "react-icons/tb";
import { Link } from "react-router-dom";
import "./Error.css";

const Error = ({ darkMode, signedIn }) => {
  const heading = useRef(null);

  useEffect(() => {
    heading.current?.focus();
  }, []);

  return (
    <main
      className="pv-missing"
      data-pv-theme={darkMode ? "dark" : "light"}
      aria-labelledby="pv-missing-title"
    >
      <Helmet>
        <title>Page not found | PostVibe</title>
        <meta name="robots" content="noindex" />
      </Helmet>

      <div className="pv-missing-inner">
        <Link className="pv-brand pv-missing-brand" to="/" replace>
          <TbMessageCircleBolt aria-hidden="true" />
          PostVibe
        </Link>

        <div className="pv-missing-layout">
          <div className="pv-missing-copy">
            <p className="pv-missing-code">404</p>
            <h1 id="pv-missing-title" tabIndex={-1} ref={heading}>
              Looks like a wrong turn.
            </h1>
            <p className="pv-missing-description">
              We couldn’t find that page. The link may have moved or expired.
            </p>
            <nav className="pv-missing-actions" aria-label="Find your way back">
              <Link className="pv-button pv-button-primary" to="/" replace>
                <FiArrowLeft aria-hidden="true" />
                {signedIn ? "Back to the feed" : "Back to PostVibe"}
              </Link>
              {signedIn && (
                <Link className="pv-button pv-button-outline" to="/search" replace>
                  <FiSearch aria-hidden="true" />
                  Search people
                </Link>
              )}
            </nav>
          </div>

          <div className="pv-missing-scene" aria-hidden="true">
            <div className="pv-missing-sign">
              <span />
            </div>
            <img className="pv-missing-cyclist" src="/girl.png" width="476" height="539" alt="" />
            <img className="pv-missing-leaf pv-missing-leaf--one" src="/leaf_01.png" alt="" />
            <img className="pv-missing-leaf pv-missing-leaf--two" src="/leaf_02.png" alt="" />
            <img className="pv-missing-leaf pv-missing-leaf--three" src="/leaf_03.png" alt="" />
          </div>
        </div>
      </div>
    </main>
  );
};

export default Error;
