function statusTier(status) {
  if (status >= 200 && status < 300) return 'good';
  if (status >= 300 && status < 400) return 'warn';
  return 'bad';
}

function speedTier(ms) {
  if (ms < 800) return 'good';
  if (ms < 2000) return 'warn';
  return 'bad';
}

function altTier(missing) {
  if (missing === 0) return 'good';
  if (missing <= 3) return 'warn';
  return 'bad';
}

/**
 * @param {{ report: import('../types').AuditReport }} props
 */
export function ReportCard({ report }) {
  const metrics = [
    { label: 'HTTP Status', value: report.httpStatus, tier: statusTier(report.httpStatus) },
    { label: 'Response Time', value: `${report.responseTimeMs} ms`, tier: speedTier(report.responseTimeMs) },
    { label: 'H1 Count', value: report.h1Count, tier: report.h1Count === 1 ? 'good' : 'warn' },
    {
      label: 'Images Missing Alt',
      value: `${report.imagesMissingAlt} / ${report.imageCount}`,
      tier: altTier(report.imagesMissingAlt),
    },
    { label: 'Approx. Word Count', value: report.approximateWordCount, tier: 'neutral' },
  ];

  return (
    <section className="report">
      <div className="report-url">{report.url}</div>

      {report.warning && <div className="report-warning">⚠ {report.warning}</div>}

      <div className="metric-grid">
        {metrics.map((m) => (
          <div className="metric" key={m.label}>
            <div className="metric-label">{m.label}</div>
            <div className={`metric-value metric-value--${m.tier}`}>{m.value}</div>
          </div>
        ))}
      </div>

      <div className="detail-row">
        <div className="detail-label">Page Title</div>
        <div className="detail-value">
          {report.pageTitle || <em>Not found</em>}
        </div>
      </div>
      <div className="detail-row">
        <div className="detail-label">Meta Description</div>
        <div className="detail-value">
          {report.metaDescription || <em>Not found</em>}
        </div>
      </div>
    </section>
  );
}
