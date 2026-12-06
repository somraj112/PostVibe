import { Avatar } from "@mui/material";
import { useEffect, useId, useRef, useState } from "react";
import { useMentionSuggestionsQuery } from "../../redux/service";
import "./Mentions.css";

const getMention = (field) => {
  const { value, selectionStart, selectionEnd } = field;
  if (selectionStart !== selectionEnd) return null;

  const match = value.slice(0, selectionStart).match(/(?:^|[\s([{,;:!?"'“‘])@([a-z0-9_]{0,30})$/i);
  if (!match) return null;

  const suffix = value.slice(selectionStart).match(/^[a-z0-9_]*/i)[0];
  return { start: selectionStart - match[1].length - 1, end: selectionStart + suffix.length, prefix: match[1].toLowerCase() };
};

const MentionInput = ({ as: Field = "textarea", inputRef, value, onValueChange, disabled, ...props }) => {
  const localRef = useRef(null);
  const fieldRef = inputRef ?? localRef;
  const listId = useId();
  const [mention, setMention] = useState(null);
  const [dismissed, setDismissed] = useState("");
  const [debouncedPrefix, setDebouncedPrefix] = useState(null);
  const [active, setActive] = useState(0);
  const mentionKey = mention ? `${mention.start}:${mention.end}:${mention.prefix}` : "";
  const prefix = !disabled && mentionKey && dismissed !== mentionKey ? mention.prefix : null;

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedPrefix(prefix), prefix ? 140 : 0);
    return () => window.clearTimeout(timer);
  }, [prefix]);

  const { currentData, isError } = useMentionSuggestionsQuery(debouncedPrefix, {
    skip: prefix === null || prefix !== debouncedPrefix,
  });
  const results = prefix !== null && prefix === debouncedPrefix ? currentData?.users ?? [] : [];
  const activeIndex = Math.min(active, results.length - 1);

  const updateMention = (field) => {
    const next = getMention(field);
    if (mention?.start !== next?.start || mention?.prefix !== next?.prefix) setActive(0);
    setMention(next);
  };

  const choose = (username) => {
    const field = fieldRef.current;
    const after = value.slice(mention.end);
    const inserted = `@${username}${after ? "" : " "}`;
    const cursor = mention.start + inserted.length;
    onValueChange(value.slice(0, mention.start) + inserted + after);
    setDismissed(`${mention.start}:${cursor}:${username}`);
    setMention(null);
    window.requestAnimationFrame(() => {
      if (fieldRef.current !== field) return;
      field.focus();
      field.setSelectionRange(cursor, cursor);
    });
  };

  const handleKey = (event) => {
    if (prefix === null || event.nativeEvent.isComposing) return;
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      setDismissed(mentionKey);
      return;
    }
    if (!results.length) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const direction = event.key === "ArrowDown" ? 1 : -1;
      setActive((activeIndex + direction + results.length) % results.length);
    } else if (event.key === "Enter") {
      event.preventDefault();
      choose(results[activeIndex].username);
    }
  };

  return (
    <div className="pv-mention-input">
      <Field
        {...props}
        ref={fieldRef}
        disabled={disabled}
        value={value}
        aria-autocomplete="list"
        aria-controls={results.length ? listId : undefined}
        aria-activedescendant={activeIndex >= 0 ? `${listId}-${activeIndex}` : undefined}
        onBlur={() => setMention(null)}
        onFocus={(event) => updateMention(event.currentTarget)}
        onSelect={(event) => updateMention(event.currentTarget)}
        onKeyDown={handleKey}
        onChange={(event) => {
          onValueChange(event.target.value);
          setDismissed("");
          updateMention(event.currentTarget);
        }}
      />
      {results.length > 0 && (
        <ul className="pv-mention-options" id={listId} role="listbox" aria-label="Mention suggestions">
          {results.map((user, index) => (
            <li
              key={user._id}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={activeIndex === index}
              onPointerDown={(event) => event.preventDefault()}
              onClick={() => choose(user.username)}
            >
              <Avatar className="pv-avatar" src={user.profilePic} alt="">{user.userName?.charAt(0)}</Avatar>
              <span><strong>{user.userName}</strong><small>@{user.username}</small></span>
            </li>
          ))}
        </ul>
      )}
      {prefix !== null && prefix === debouncedPrefix && (currentData || isError) && (
        <span className="pv-mention-status" role="status">
          {isError ? "Mention suggestions unavailable." : results.length ? `${results.length} mention suggestions.` : "No matching usernames."}
        </span>
      )}
    </div>
  );
};

export default MentionInput;
