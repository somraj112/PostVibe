import { useRef } from "react";
import { FiSearch, FiX } from "react-icons/fi";

const SearchInput = ({ value, onChange, onSubmit }) => {
  const inputRef = useRef(null);

  const clear = () => {
    onChange("");
    inputRef.current?.focus();
  };

  return (
    <form
      className="pv-search-form"
      role="search"
      aria-label="Find people"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <button className="pv-icon-button" type="submit" aria-label="Submit search">
        <FiSearch />
      </button>
      <input
        ref={inputRef}
        type="search"
        aria-label="Search for people"
        placeholder="Search for people"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      {value && (
        <button className="pv-icon-button" type="button" aria-label="Clear search" onClick={clear}>
          <FiX />
        </button>
      )}
    </form>
  );
};

export default SearchInput;
