import { useState } from "react";
import { useSelector } from "react-redux";
import Input from "../../components/home/Input";
import Post from "../../components/home/Post";
import { useAllPostQuery } from "../../redux/service";

// The existing feed endpoint returns ten posts per page.
const PAGE_SIZE = 10;

const Home = () => {
  const [page, setPage] = useState(1);
  const { currentData, isFetching, isError, refetch } = useAllPostQuery(page);
  const { allPosts } = useSelector((state) => state.service);
  const isInitialLoad = isFetching && allPosts.length === 0;
  const hasMore = currentData?.posts.length === PAGE_SIZE;

  return (
    <section className="pv-page pv-feed" aria-labelledby="pv-home-title">
      <h1 id="pv-home-title" className="pv-page-title">Home</h1>
      <Input />

      {isInitialLoad ? (
        <div className="pv-feed-list" role="status" aria-label="Loading the feed">
          {[0, 1].map((item) => (
            <div className="pv-feed-skeleton" key={item} aria-hidden="true">
              <span />
              <span />
              <span />
            </div>
          ))}
        </div>
      ) : (
        <div className="pv-feed-list">
          {allPosts.map((post) => (
            <div className="pv-feed-entry" key={post._id}>
              <Post e={post} />
            </div>
          ))}
        </div>
      )}

      {isError ? (
        <div className="pv-status">
          <p role="alert">{allPosts.length > 0 ? "Couldn’t load more Vibes." : "Couldn’t load the feed."}</p>
          <button type="button" className="pv-button pv-button-outline" onClick={refetch}>
            Try again
          </button>
        </div>
      ) : (
        <>
          {!isFetching && allPosts.length === 0 && <p className="pv-status">No Vibes yet.</p>}
          {!isInitialLoad && (hasMore || isFetching) && (
            <div className="pv-feed-more">
              <button
                className="pv-button pv-button-outline"
                type="button"
                disabled={isFetching}
                onClick={() => setPage((previous) => previous + 1)}
              >
                {isFetching ? "Loading Vibes…" : "Load more"}
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
};

export default Home;
