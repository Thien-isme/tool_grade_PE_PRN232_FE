import { useQuery } from '@tanstack/react-query'
import { X, CheckCircle2, XCircle, AlertTriangle } from 'lucide-react'
import { getSubmissionStatus, type AnalysisReport } from '../api'

interface Props {
  submissionId: number
  onClose: () => void
}

function ScoreBar({ label, score, max, color }: { label: string; score: number; max: number; color: string }) {
  const pct = Math.round((score / max) * 100)
  return (
    <div style={{ marginBottom: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
        <span style={{ fontSize: 13, fontWeight: 500 }}>{label}</span>
        <span style={{ fontWeight: 700, color }}>{score}/{max}</span>
      </div>
      <div className="progress-bar">
        <div className="progress-fill" style={{ width: `${pct}%`, background: color }} />
      </div>
    </div>
  )
}

export default function ResultDetailModal({ submissionId, onClose }: Props) {
  const { data, isLoading } = useQuery({
    queryKey: ['submission', submissionId],
    queryFn: () => getSubmissionStatus(submissionId)
  })

  const result = data?.result
  let analysis: AnalysisReport | null = null
  try { analysis = result?.analysisReportJson ? JSON.parse(result.analysisReportJson) : null } catch {}

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2 style={{ fontSize: 18, fontWeight: 700 }}>{data?.studentId ?? 'Chi tiết kết quả'}</h2>
            <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>Submission #{submissionId}</p>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={onClose}><X size={18} /></button>
        </div>

        <div className="modal-body">
          {isLoading && <div className="flex items-center justify-center" style={{ padding: 48 }}><span className="spinner" /></div>}

          {result && (
            <>
              {/* Total score ring */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 24, marginBottom: 28,
                padding: 20, background: 'var(--bg-surface)', borderRadius: 'var(--radius)', border: '1px solid var(--border)' }}>
                <div style={{ position: 'relative', width: 90, height: 90, flexShrink: 0 }}>
                  <svg width="90" height="90" style={{ transform: 'rotate(-90deg)' }}>
                    <circle cx="45" cy="45" r="38" fill="none" stroke="var(--border)" strokeWidth="6" />
                    <circle cx="45" cy="45" r="38" fill="none"
                      stroke={result.totalScore >= 80 ? 'var(--success)' : result.totalScore >= 50 ? 'var(--warning)' : 'var(--error)'}
                      strokeWidth="6" strokeLinecap="round"
                      strokeDasharray={`${2 * Math.PI * 38 * result.totalScore / 100} ${2 * Math.PI * 38}`} />
                  </svg>
                  <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 22, fontWeight: 800 }}>{result.totalScore}</div>
                </div>
                <div style={{ flex: 1 }}>
                  <ScoreBar label="Build Checker" score={result.buildScore} max={30} color="var(--primary-light)" />
                  <ScoreBar label="API Test Runner" score={result.testScore} max={50} color="var(--accent)" />
                  <ScoreBar label="Code Analyzer" score={result.analysisScore} max={20} color="var(--success)" />
                </div>
              </div>

              {/* Analysis detail */}
              {analysis && (
                <div style={{ marginBottom: 20 }}>
                  <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 12 }}>Code Analysis Detail</h3>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 12 }}>
                    {[
                      { label: 'Project Structure', score: analysis.projectStructureScore, max: 5 },
                      { label: 'Naming Convention', score: analysis.namingConventionScore, max: 5 },
                      { label: 'EF Core Usage', score: analysis.efCoreUsageScore, max: 8 },
                      { label: 'Best Practices', score: analysis.bestPracticesScore, max: 2 },
                    ].map(item => (
                      <div key={item.label} style={{ padding: '10px 14px', background: 'var(--bg-surface)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                          <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{item.label}</span>
                          <span style={{ fontWeight: 700, fontSize: 14 }}>{item.score}/{item.max}</span>
                        </div>
                        <div className="progress-bar">
                          <div className="progress-fill" style={{ width: `${(item.score / item.max) * 100}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* EF Core details */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8, marginBottom: 12 }}>
                    {[
                      { label: 'DbContext', ok: analysis.efCoreDetails.hasDbContext },
                      { label: 'DbSet<T>', ok: analysis.efCoreDetails.dbSetCount > 0 },
                      { label: 'Async queries', ok: analysis.efCoreDetails.usesAsyncQueries },
                      { label: 'Migrations', ok: analysis.efCoreDetails.hasMigrations },
                    ].map(item => (
                      <div key={item.label} style={{ padding: '8px 12px', background: 'var(--bg-surface)', borderRadius: 'var(--radius-sm)',
                        border: `1px solid ${item.ok ? 'rgba(34,197,94,0.3)' : 'var(--border)'}`,
                        display: 'flex', alignItems: 'center', gap: 6 }}>
                        {item.ok ? <CheckCircle2 size={14} style={{ color: 'var(--success)' }} /> : <XCircle size={14} style={{ color: 'var(--error)' }} />}
                        <span style={{ fontSize: 12 }}>{item.label}</span>
                      </div>
                    ))}
                  </div>

                  {analysis.namingViolations.length > 0 && (
                    <div style={{ marginBottom: 10 }}>
                      <p style={{ fontSize: 13, fontWeight: 600, marginBottom: 6, color: 'var(--warning)' }}>
                        <AlertTriangle size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                        Naming violations ({analysis.namingViolations.length})
                      </p>
                      <div style={{ maxHeight: 120, overflowY: 'auto', background: 'var(--bg-base)', borderRadius: 'var(--radius-sm)', padding: '8px 12px' }}>
                        {analysis.namingViolations.map((v, i) => <div key={i} style={{ fontSize: 12, color: 'var(--text-secondary)', padding: '2px 0' }}>• {v}</div>)}
                      </div>
                    </div>
                  )}

                  {analysis.bestPracticeIssues.length > 0 && (
                    <div style={{ marginBottom: 10 }}>
                      <p style={{ fontSize: 13, fontWeight: 600, marginBottom: 6, color: 'var(--error)' }}>
                        <XCircle size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                        Best practice issues
                      </p>
                      <div style={{ background: 'var(--bg-base)', borderRadius: 'var(--radius-sm)', padding: '8px 12px' }}>
                        {analysis.bestPracticeIssues.map((v, i) => <div key={i} style={{ fontSize: 12, color: 'var(--text-secondary)', padding: '2px 0' }}>• {v}</div>)}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Logs */}
              <details style={{ marginBottom: 12 }}>
                <summary style={{ cursor: 'pointer', fontSize: 13, fontWeight: 600, marginBottom: 8 }}>Build Log</summary>
                <div className="log-viewer">{result.buildLog || '(empty)'}</div>
              </details>
              <details>
                <summary style={{ cursor: 'pointer', fontSize: 13, fontWeight: 600, marginBottom: 8 }}>Test Log</summary>
                <div className="log-viewer">{result.testLog || '(empty)'}</div>
              </details>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
