"use client";

import React, { useEffect, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import { cn } from "@/lib/utils";

const SEARCH_DEBOUNCE_MS = 300;

interface SearchFieldProps {
  /** Current committed search term, so the box stays controlled across back/forward. */
  value: string;
  onCommit: (value: string) => void;
  className?: string;
}

/**
 * The committed search term is part of the posts query key, so keystrokes are
 * held locally and only pushed to the URL after a pause.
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
      className={cn("relative w-full", className)}
      onSubmit={(event) => {
        event.preventDefault();
        lastCommittedRef.current = input;
        onCommitRef.current(input);
        (document.activeElement as HTMLElement | null)?.blur();
      }}
    >
      <label htmlFor="app-search" className="sr-only">
        Search apps and games
      </label>
      <Search
        size={20}
        aria-hidden
        className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-neutral-500"
      />
      <input
        id="app-search"
        type="search"
        inputMode="search"
        enterKeyHint="search"
        autoComplete="off"
        spellCheck={false}
        placeholder="Search apps & games…"
        value={input}
        onChange={(event) => setInput(event.target.value)}
        className="h-14 w-full rounded-2xl border border-white/10 bg-white/[0.04] pl-12 pr-12 text-base text-white shadow-lg shadow-black/20 outline-none transition-colors placeholder:text-neutral-500 hover:border-white/20 focus:border-blue-400/70 focus:bg-white/[0.06] focus:ring-4 focus:ring-blue-500/15 [&::-webkit-search-cancel-button]:hidden"
      />
      {input && (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => setInput("")}
          className="absolute right-3 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full text-neutral-400 transition-colors hover:bg-white/10 hover:text-white"
        >
          <X size={18} />
        </button>
      )}
    </form>
  );
}
