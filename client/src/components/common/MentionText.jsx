import { Fragment } from "react";
import { Link } from "react-router-dom";
import "./Mentions.css";

const MentionText = ({ text, mentions = [], postPath }) => {
  const accounts = new Map(mentions.map(({ username, userId }) => [username, userId]));
  const pattern = /((?:^|[\s([{,;:!?"'“‘])@[a-z0-9_]{3,30})(?![a-z0-9_@])/gi;
  const parts = text.split(pattern);

  return parts.map((part, index) => {
    const at = index % 2 ? part.indexOf("@") : -1;
    const userId = at >= 0 ? accounts.get(part.slice(at + 1).toLowerCase()) : null;
    if (userId) {
      return (
        <Fragment key={index}>
          {part.slice(0, at)}
          <Link className="pv-mention-link" to={`/profile/threads/${userId}`}>{part.slice(at)}</Link>
        </Fragment>
      );
    }
    return postPath && part.trim() ? <Link key={index} to={postPath}>{part}</Link> : part;
  });
};

export default MentionText;
