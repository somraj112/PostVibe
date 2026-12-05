import { TbMessageCircleBolt } from "react-icons/tb";
import { useSelector } from "react-redux";
import "./Loading.css";

const Loading = ({ fullScreen = false, label = "Loading…" }) => {
  const darkMode = useSelector((state) => state.service.darkMode);

  return (
    <div
      className={fullScreen ? "pv-loader pv-loader--screen" : "pv-loader"}
      data-pv-theme={darkMode ? "dark" : "light"}
      role="status"
    >
      {fullScreen && (
        <div className="pv-loader-brand" aria-hidden="true">
          <TbMessageCircleBolt focusable="false" />
          PostVibe
        </div>
      )}
      <div className="pv-loader-scene" aria-hidden="true">
        <div className="pv-loader-ride">
          <img className="pv-loader-cyclist" src="/girl.png" width="476" height="539" alt="" />
        </div>
        <img className="pv-loader-leaf pv-loader-leaf--one" src="/leaf_01.png" alt="" />
        <img className="pv-loader-leaf pv-loader-leaf--two" src="/leaf_02.png" alt="" />
        <img className="pv-loader-leaf pv-loader-leaf--three" src="/leaf_03.png" alt="" />
      </div>
      <span className="pv-loader-label">{label}</span>
      <span className="pv-loader-dot" aria-hidden="true" />
    </div>
  );
};

export default Loading;
