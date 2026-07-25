import { useState } from 'react';

/**
 * @param {{ onSubmit: (url: string) => void, isLoading: boolean }} props
 */
export function AuditForm({ onSubmit, isLoading }) {
  const [url, setUrl] = useState('');

  function handleSubmit(e) {
    e.preventDefault();
    const trimmed = url.trim();
    if (!trimmed) return;
    onSubmit(trimmed);
  }

  return (
    <form className="audit-form" onSubmit={handleSubmit}>
      <input
        type="text"
        value={url}
        onChange={(e) => setUrl(e.target.value)}
        placeholder="https://example.com"
        aria-label="URL to audit"
        disabled={isLoading}
        autoComplete="off"
        spellCheck={false}
      />
      <button type="submit" disabled={isLoading || !url.trim()}>
        {isLoading ? 'Scanning…' : 'Audit'}
      </button>
    </form>
  );
}
