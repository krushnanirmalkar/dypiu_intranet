import React from 'react';

export interface UniOneNavbarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onOpenChat: () => void;
  onOpenProfile: () => void;
  userInitial: string;
  fullName: string;
}

export const UniOneNavbar: React.FC<UniOneNavbarProps> = ({
  searchQuery,
  onSearchChange,
  onOpenChat,
  onOpenProfile,
  userInitial,
  fullName
}) => {
  return (
    <header className="ui-topbar" aria-label="UniOne navigation bar">
      <div className="ui-navbar-brand-search">
        <img
          src="/dypiu-official-logo.png"
          alt="D Y Patil International University"
          className="ui-topbar-logo"
        />

        <label className="ui-squared-search">
          <svg
            className="ui-search-icon"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.5-3.5" />
          </svg>
          <input
            type="search"
            className="ui-search-input"
            placeholder="Search UniOne"
            aria-label="Search UniOne"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
          />
        </label>
      </div>

      <div className="ui-navbar-actions">
        <button
          type="button"
          className="ui-navbar-btn"
          aria-label="Appearance"
          title="Appearance"
        >
          <svg
            width="17"
            height="17"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
          </svg>
        </button>

        <button
          type="button"
          className="ui-navbar-btn"
          onClick={onOpenChat}
          aria-label="Messages"
          title="Messages"
        >
          <svg
            width="17"
            height="17"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
          </svg>
        </button>

        <button
          type="button"
          className="ui-avatar-btn"
          onClick={onOpenProfile}
          aria-label={`Open profile for ${fullName}`}
          title={fullName}
        >
          {userInitial}
        </button>
      </div>
    </header>
  );
};
