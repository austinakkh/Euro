import { useEffect, useId, useMemo, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";

import "../../styles/searchable-select.css";

export interface SearchableOption {
  value: string;
  label: string;
  searchText?: string;
}

type Props = {
  options: SearchableOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  ariaLabel: string;
};

export default function SearchableSelect({
  options,
  value,
  onChange,
  placeholder = "",
  disabled = false,
  ariaLabel,
}: Props) {
  const listId = useId();

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  const selected = options.find(
    (option) => option.value === value
  );

  const filteredOptions = useMemo(() => {
  const search = query.trim().toLowerCase();

  if (!search) return options;

  const normalize = (text: string) =>
    text
      .normalize("NFC")
      .toLowerCase()
      .replace(/\s+/g, "");

  return options.filter((option) =>
    normalize(
      `${option.label} ${option.searchText ?? ""}`
    ).includes(normalize(search))
  );
}, [options, query]);

  function openDropdown() {
    setQuery("");
    setActiveIndex(0);
    setOpen(true);
  }

  function selectOption(option: SearchableOption) {
    onChange(option.value);
    setOpen(false);
    setQuery("");
    setActiveIndex(0);
  }

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (
        !containerRef.current?.contains(
          event.target as Node
        )
      ) {
        setOpen(false);
        setQuery("");
      }
    }

    document.addEventListener(
      "mousedown",
      handleOutsideClick
    );

    return () => {
      document.removeEventListener(
        "mousedown",
        handleOutsideClick
      );
    };
  }, []);

  useEffect(() => {
    if (!open) return;

    listRef.current
      ?.querySelector('[data-active="true"]')
      ?.scrollIntoView({
        block: "nearest",
      });
  }, [activeIndex, open]);

  return (
    <div
      className="searchable-select"
      ref={containerRef}
      onBlur={(event) => {
        if (
          !event.currentTarget.contains(
            event.relatedTarget
          )
        ) {
          setOpen(false);
          setQuery("");
        }
      }}
    >
      <div className="searchable-select-field">
        <input
          ref={inputRef}
          type="text"
          role="combobox"
          aria-label={ariaLabel}
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={
            open && filteredOptions[activeIndex]
              ? `${listId}-${activeIndex}`
              : undefined
          }
          autoComplete="off"
          disabled={disabled}
          placeholder={placeholder}
          value={open ? query : selected?.label ?? ""}
          onChange={(event) => {
            setQuery(event.target.value);
            setActiveIndex(0);
            setOpen(true);
          }}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown") {
              event.preventDefault();

              if (!open) {
                openDropdown();
                return;
              }

              setActiveIndex((current) =>
                Math.min(
                  current + 1,
                  Math.max(0, filteredOptions.length - 1)
                )
              );
            }

            if (event.key === "ArrowUp") {
              event.preventDefault();

              setActiveIndex((current) =>
                Math.max(0, current - 1)
              );
            }

            if (event.key === "Enter" && open) {
              event.preventDefault();

              const option = filteredOptions[activeIndex];

              if (option) selectOption(option);
            }

            if (event.key === "Escape" && open) {
              event.preventDefault();
              event.stopPropagation();

              setOpen(false);
              setQuery("");
            }
          }}
        />

        <button
          type="button"
          tabIndex={-1}
          disabled={disabled}
          aria-label="Toggle dropdown"
          onMouseDown={(event) =>
            event.preventDefault()
          }
          onClick={() => {
            if (open) {
              setOpen(false);
              setQuery("");
            } else {
              inputRef.current?.focus();
              openDropdown();
            }
          }}
        >
          <ChevronDown size={16} />
        </button>
      </div>

      {open && !disabled && (
        <div
          id={listId}
          role="listbox"
          ref={listRef}
          className="searchable-select-options"
        >
          {filteredOptions.map((option, index) => (
            <div
              id={`${listId}-${index}`}
              key={option.value}
              role="option"
              aria-selected={option.value === value}
              data-active={index === activeIndex}
              className={
                index === activeIndex
                  ? "searchable-option active"
                  : "searchable-option"
              }
              onMouseDown={(event) =>
                event.preventDefault()
              }
              onMouseEnter={() =>
                setActiveIndex(index)
              }
              onClick={() => selectOption(option)}
            >
              {option.label}
            </div>
          ))}

          {filteredOptions.length === 0 && (
            <div className="searchable-no-results">
              No results found.
            </div>
          )}
        </div>
      )}
    </div>
  );
}