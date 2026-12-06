import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import Post from "../../components/home/Post";
import Comments from "../../components/home/post/Comments";
import MentionInput from "../../components/common/MentionInput";
import { useAddCommentMutation, useSinglePostQuery } from "../../redux/service";
import "./SinglePost.css";

const SinglePost = () => {
  const { id } = useParams();
  const { hash } = useLocation();
  const [comment, setComment] = useState("");
  const input = useRef(null);
  const { currentData, isFetching, isError, refetch } = useSinglePostQuery(id);
  const [addComment, { isLoading }] = useAddCommentMutation();
  const post = currentData?.post;
  const focusedReply = post?.comments?.some((reply) => hash === `#reply-${reply._id}`);

  useEffect(() => {
    if (hash !== "#comment" || !post?._id) return;
    input.current?.focus();
  }, [hash, post?._id]);

  useEffect(() => {
    if (focusedReply) document.getElementById(hash.slice(1))?.scrollIntoView({ block: "start" });
  }, [focusedReply, hash]);

  const submit = async (event) => {
    event.preventDefault();
    if (!comment.trim() || isLoading) return;
    try {
      await addComment({ id, text: comment.trim() }).unwrap();
      setComment("");
    } catch {
      toast.error("Couldn’t send your reply. Try again.");
    }
  };

  return (
    <section className="pv-page pv-vibe" aria-labelledby="pv-vibe-title">
      <h1 className="pv-page-title" id="pv-vibe-title">Vibe</h1>
      {post ? (
        <>
          <Post e={post} isDetail />
          <form className="pv-reply-form" onSubmit={submit}>
            <MentionInput
              as="input"
              id="comment"
              inputRef={input}
              type="text"
              aria-label="Write a reply"
              placeholder="Write a reply…"
              value={comment}
              onValueChange={setComment}
              disabled={isLoading}
            />
            <button className="pv-button pv-button-primary" type="submit" disabled={isLoading || !comment.trim()}>
              {isLoading ? "Sending…" : "Reply"}
            </button>
          </form>
          {post.comments?.length > 0 && (
            <div className="pv-feed-list" aria-label="Replies">
              {post.comments.map((reply) => (
                <div key={reply._id} id={`reply-${reply._id}`} className="pv-feed-entry pv-reply-entry">
                  <Comments e={reply} postId={id} />
                </div>
              ))}
            </div>
          )}
        </>
      ) : isFetching ? (
        <div className="pv-feed-skeleton" role="status" aria-label="Loading Vibe">
          <span /><span /><span />
        </div>
      ) : (
        <div className="pv-status">
          <p>{isError ? "Couldn’t load this Vibe." : "This Vibe is unavailable."}</p>
          {isError ? (
            <button className="pv-button pv-button-outline" type="button" onClick={refetch}>Try again</button>
          ) : (
            <Link className="pv-button pv-button-outline" to="/">Back to the feed</Link>
          )}
        </div>
      )}
    </section>
  );
};

export default SinglePost;
