"use client";

import React, { useEffect, useRef, useState } from "react";
import { SearchBox } from "@fluentui/react-components";
import { cn } from "@/lib/utils";

const SEARCH_DEBOUNCE_MS = 300;

interface SearchFieldProps {
  /** Current committed search term, so the box stays controlled across back/forward. */
  value: string;
  onCommit: (value: string) => void;
  className?: string;
}

/**
 * Fluent <SearchBox>. The committed search term is part of the posts query
 * key, so keystrokes are held locally and only pushed to the URL after a
 * pause.
 */
export function SearchField({ value, onCommit, className }: SearchFieldProps) {
  const [input, setInput] = useState(value);
  const lastCommittedRef = useRef(value);
  const onCommitRef = useRef(onCommit);

  // Assigned in an effect, not during render: refs must not be written while
  // rendering.
  useEffect(() => {
    onCommitRef.current = onCommit;
  }, [onCommit]);

  useEffect(() => {
    if (value !== lastCommittedRef.current) {
      lastCommittedRef.current = value;
      setInput(value);
    }
  }, [value]);

  useEffect(() => {
    if (input === lastCommittedRef.current) return;

    const timer = setTimeout(() => {
      lastCommittedRef.current = input;
      onCommitRef.current(input);
    }, SEARCH_DEBOUNCE_MS);

    return () => clearTimeout(timer);
  }, [input]);

  return (
    <form
      role="search"
      className={cn("w-full", className)}
      onSubmit={(event) => {
        event.preventDefault();
        lastCommittedRef.current = input;
        onCommitRef.current(input);
        (document.activeElement as HTMLElement | null)?.blur();
      }}
    >
      <SearchBox
        id="app-search"
        size="large"
        appearance="outline"
        aria-label="Search apps and games"
        placeholder="Search apps and games"
        autoComplete="off"
        spellCheck={false}
        enterKeyHint="search"
        value={input}
        onChange={(_, data) => setInput(data.value)}
        className="w-full"
        style={{ maxWidth: "none" }}
      />
    </form>
  );
}
