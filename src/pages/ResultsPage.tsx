import { useState, useCallback } from 'react'
import { useParams } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { RefreshCw, Download, Eye } from 'lucide-react'
import { getResults, getAssignment } from '../api'
import { useSignalR, type GradingProgress } from '../useSignalR'
import ResultDetailModal from '../components/ResultDetailModal'

const statusClass = (s: string) => {
  const map: Record<string, string> = {
    Pending: 'badge-pending', Running: 'badge-running',
    Done: 'badge-done', Failed: 'badge-failed', Timeout: 'badge-timeout'
  }
  return 'badge ' + (map[s] ?? 'badge-pending')
}

const scoreColor = (score?: number) => {
  if (score == null) return 'var(--text-muted)'
  if (score >= 80) return 'var(--success)'
  if (score >= 50) return 'var(--warning)'
  return 'var(--error)'
}

export default function ResultsPage() {
  const { assignmentId } = useParams<{ assignmentId: string }>()
  const id = Number(assignmentId)
  const qc = useQueryClient()

  const [liveProgress, setLiveProgress] = useState<Record<number, GradingProgress>>({})
  const [selectedSubmission, setSelectedSubmission] = useState<number | null>(null)

  const { data: assignment } = useQuery({ queryKey: ['assignment', id], queryFn: () => getAssignment(id) })
  const { data: submissions = [], refetch } = useQuery({
    queryKey: ['results', id], queryFn: () => getResults(id),
    refetchInterval: 5000
  })

  const onProgress = useCallback((p: GradingProgress) => {
    setLiveProgress(prev => ({ ...prev, [p.submissionId]: p }))
    if (p.status === 'Done' || p.status === 'Failed' || p.status === 'Timeout') {
      setTimeout(() => qc.invalidateQueries({ queryKey: ['results', id] }), 500)
    }
  }, [id, qc])

  const { connected } = useSignalR(onProgress)

  const pending = submissions.filter(s => s.status === 'Pending' || s.status === 'Running').length
  const done    = submissions.filter(s => s.status === 'Done').length
  const failed  = submissions.filter(s => s.status === 'Failed' || s.status === 'Timeout').length
  const avg     = submissions.filter(s => s.totalScore != null).reduce((a, b, _, arr) => a + (b.totalScore ?? 0) / arr.length, 0)

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">{assignment?.name ?? 'Kết quả chấm'}</h1>
          <p className="page-subtitle">{submissions.length} bài nộp</p>
        </div>
        <div className="flex gap-2 items-center">
          {connected
            ? <span style={{ fontSize: 12, color: 'var(--success)', display: 'flex', alignItems: 'center', gap: 6 }}>
                <span className="pulse-dot" /> Live
              </span>
            : <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Offline</span>}
          <button className="btn btn-secondary btn-sm" onClick={() => refetch()}><RefreshCw size={14} /> Làm mới</button>
          <a className="btn btn-secondary btn-sm" href={`/api/assignments/${id}/export?format=excel`} target="_blank" rel="noreferrer">
            <Download size={14} /> Excel
          </a>
          <a className="btn btn-secondary btn-sm" href={`/api/assignments/${id}/export?format=pdf`} target="_blank" rel="noreferrer">
            <Download size={14} /> PDF
          </a>
        </div>
      </div>

      {/* Stats */}
      <div className="stat-grid mb-4">
        <div className="stat-card">
          <div className="stat-value">{submissions.length}</div>
          <div className="stat-label">Tổng bài nộp</div>
        </div>
        <div className="stat-card">
          <div className="stat-value" style={{ color: 'var(--info)' }}>{pending}</div>
          <div className="stat-label">Đang chấm</div>
        </div>
        <div className="stat-card">
          <div className="stat-value" style={{ color: 'var(--success)' }}>{done}</div>
          <div className="stat-label">Hoàn thành</div>
        </div>
        <div className="stat-card">
          <div className="stat-value" style={{ color: 'var(--error)' }}>{failed}</div>
          <div className="stat-label">Thất bại / Timeout</div>
        </div>
        <div className="stat-card">
          <div className="stat-value" style={{ color: 'var(--accent)' }}>{avg.toFixed(1)}</div>
          <div className="stat-label">Điểm TB</div>
        </div>
      </div>

      {/* Table */}
      <div className="card" style={{ padding: 0 }}>
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Student ID</th>
                <th>Trạng thái</th>
                <th>Build /30</th>
                <th>Test /50</th>
                <th>Analysis /20</th>
                <th style={{ fontWeight: 700 }}>Tổng /100</th>
                <th>Tiến độ</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {submissions.map((sub, i) => {
                const live = liveProgress[sub.id]
                const displayStatus = live?.status ?? sub.status
                const percent = live?.percent

                return (
                  <tr key={sub.id} onClick={() => sub.status === 'Done' && setSelectedSubmission(sub.id)}>
                    <td style={{ color: 'var(--text-muted)' }}>{i + 1}</td>
                    <td className="font-semibold">{sub.studentId}</td>
                    <td><span className={statusClass(displayStatus)}>{displayStatus}</span></td>
                    <td>{sub.buildScore ?? '—'}</td>
                    <td>{sub.testScore ?? '—'}</td>
                    <td>{sub.analysisScore ?? '—'}</td>
                    <td>
                      <span style={{ color: scoreColor(sub.totalScore), fontWeight: 800, fontSize: 16 }}>
                        {sub.totalScore ?? '—'}
                      </span>
                    </td>
                    <td style={{ minWidth: 120 }}>
                      {percent != null && percent < 100
                        ? <div className="progress-bar"><div className="progress-fill" style={{ width: `${percent}%` }} /></div>
                        : sub.status === 'Done' ? <div className="progress-bar"><div className="progress-fill" style={{ width: '100%' }} /></div>
                        : null}
                      {live?.message && <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>{live.message}</div>}
                    </td>
                    <td>
                      {sub.status === 'Done' && (
                        <button className="btn btn-ghost btn-sm" onClick={e => { e.stopPropagation(); setSelectedSubmission(sub.id) }}>
                          <Eye size={14} />
                        </button>
                      )}
                    </td>
                  </tr>
                )
              })}
              {submissions.length === 0 && (
                <tr><td colSpan={9} style={{ textAlign: 'center', padding: '48px', color: 'var(--text-muted)' }}>
                  Chưa có bài nộp nào
                </td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selectedSubmission && (
        <ResultDetailModal submissionId={selectedSubmission} onClose={() => setSelectedSubmission(null)} />
      )}
    </div>
  )
}
