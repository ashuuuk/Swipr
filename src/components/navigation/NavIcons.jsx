export function DeckIcon({ active }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect
        x="7.5"
        y="4"
        width="12"
        height="15"
        rx="3"
        stroke="currentColor"
        strokeWidth="1.8"
        opacity="0.5"
      />
      <rect
        x="4.5"
        y="6.5"
        width="12"
        height="15"
        rx="3"
        fill={active ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="1.85"
      />
    </svg>
  );
}

export function ExploreIcon({ active }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect
        x="4"
        y="4"
        width="7"
        height="7"
        rx="2"
        fill={active ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <rect
        x="13"
        y="4"
        width="7"
        height="7"
        rx="2"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <rect
        x="4"
        y="13"
        width="7"
        height="7"
        rx="2"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <path
        d="M16.5 13.5L19.5 16.5L16.5 19.5L13.5 16.5L16.5 13.5Z"
        fill={active ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function LikesIcon({ active }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 20.2C12 20.2 4.5 15.2 4.5 9.6C4.5 6.9 6.6 4.8 9.2 4.8C10.8 4.8 11.7 5.7 12 6.4C12.3 5.7 13.2 4.8 14.8 4.8C17.4 4.8 19.5 6.9 19.5 9.6C19.5 15.2 12 20.2 12 20.2Z"
        fill={active ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="1.85"
        strokeLinejoin="round"
      />
      {!active && (
        <path
          d="M8.5 8.8C8.9 7.9 9.7 7.4 10.6 7.4"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}

export function ChatsIcon({ active }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M9 5.5H17.5C18.9 5.5 20 6.6 20 8V13.5C20 14.9 18.9 16 17.5 16H16V18.5L13.2 16H9"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.55"
      />
      <path
        d="M6.5 8.5H13.5C14.9 8.5 16 9.6 16 11V15.5C16 16.9 14.9 18 13.5 18H9.2L6 20.5V18H6.5C5.1 18 4 16.9 4 15.5V11C4 9.6 5.1 8.5 6.5 8.5Z"
        fill={active ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ProfileIcon({ active }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect
        x="4"
        y="4"
        width="16"
        height="16"
        rx="5"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <circle
        cx="12"
        cy="10"
        r="2.4"
        fill={active ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="1.7"
      />
      <path
        d="M7.8 17.4C8.6 15.3 10.1 14.3 12 14.3C13.9 14.3 15.4 15.3 16.2 17.4"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}
