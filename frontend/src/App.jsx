import { useState } from 'react';
import { PulseHeader } from './components/PulseHeader';
import { AuditForm } from './components/AuditForm';
import { ReportCard } from './components/ReportCard';
import './App.css';

/** Checks whether a parsed JSON response is the backend's error shape. */
function isAuditError(data) {
  return typeof data === 'object' && data !== null && 'error' in data && 'message' in data;
}

export default function App() {
  const [report, setReport] = useState(null);
  const [errorMessage, setErrorMessage] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [pulseState, setPulseState] = useState('idle'); // idle | scanning | good | warn | bad

  async function handleAudit(url) {
    setIsLoading(true);
    setErrorMessage(null);
    setReport(null);
    setPulseState('scanning');

    try {
      const res = await fetch('/api/audit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url }),
      });

      const data = await res.json();

      if (!res.ok || isAuditError(data)) {
        const message = isAuditError(data) ? data.message : 'Something went wrong while auditing that URL.';
        setErrorMessage(message);
        setPulseState('bad');
        return;
      }

      setReport(data);

      if (data.warning) setPulseState('warn');
      else if (data.imagesMissingAlt > 3 || data.responseTimeMs > 2000) setPulseState('warn');
      else setPulseState('good');
    } catch {
      setErrorMessage('Could not reach the server. Please try again.');
      setPulseState('bad');
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="app">
      <div className="wrap">
        <header>
          <PulseHeader state={pulseState} />
          <h1>Page Pulse</h1>
          <p className="subtitle">Paste a URL. Get an instant vitals check on the page behind it.</p>
        </header>

        <AuditForm onSubmit={handleAudit} isLoading={isLoading} />

        {errorMessage && <div className="error-banner">✕ {errorMessage}</div>}

        {report && <ReportCard report={report} />}
      </div>

      <footer>
        Built for{' '}
        <a href="https://digitalheroesco.com" target="_blank" rel="noopener noreferrer">
          Digital Heroes Co Training Task
        </a>
      </footer>
    </div>
  );
}
