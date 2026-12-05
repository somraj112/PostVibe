import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import ProfileBar from "../../components/search/ProfileBar";
import SearchInput from "../../components/search/SearchInput";
import { useSearchUsersQuery } from "../../redux/service";
import "./Search.css";

const Search = () => {
  const [input, setInput] = useState("");
  const [submitted, setSubmitted] = useState("");
  const query = input.trim();
  const viewerId = useSelector((state) => state.service.myInfo?._id);
  const { currentData, isFetching, isError, refetch } = useSearchUsersQuery(submitted, {
    skip: !submitted,
  });

  useEffect(() => {
    if (!query || query === submitted) return;

    const timer = window.setTimeout(() => setSubmitted(query), 300);
    return () => window.clearTimeout(timer);
  }, [query, submitted]);

  const handleChange = (value) => {
    setInput(value);
    if (!value.trim()) setSubmitted("");
  };

  const handleSubmit = () => {
    if (query && query === submitted && isError) {
      refetch();
    } else {
      setSubmitted(query);
    }
  };

  const isCurrent = query === submitted;
  const users = isCurrent ? currentData?.users : undefined;
  const isLoading = query && (!isCurrent || (isFetching && !users));

  return (
    <section className="pv-page" aria-labelledby="pv-search-title">
      <h1 id="pv-search-title" className="pv-page-title">Search</h1>
      <SearchInput value={input} onChange={handleChange} onSubmit={handleSubmit} />
      {!query && <p className="pv-search-status pv-status">Search for people by name or username.</p>}
      {isLoading && <p className="pv-search-status pv-status" role="status">Finding people…</p>}
      {!isLoading && query && isCurrent && isError && (
        <div className="pv-search-status pv-status">
          <p role="alert">Couldn’t load search results.</p>
          <button className="pv-button pv-button-outline" type="button" onClick={refetch}>Try again</button>
        </div>
      )}
      {!isLoading && !isError && users?.length === 0 && (
        <p className="pv-search-status pv-status" role="status">No people found for “{submitted}”.</p>
      )}
      {users?.length > 0 && (
        <section className="pv-search-people" aria-labelledby="pv-search-people-title">
          <h2 id="pv-search-people-title">People</h2>
          <ul className="pv-search-results">
            {users.map((user) => (
              <ProfileBar user={user} viewerId={viewerId} isRefreshing={isFetching} key={user._id} />
            ))}
          </ul>
        </section>
      )}
    </section>
  );
};

export default Search;
