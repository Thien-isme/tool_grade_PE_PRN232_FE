import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { ChevronRight, Download } from 'lucide-react'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from 'recharts'
import { getAssignments, getResults } from '../api'



const COLORS = ['#6366f1', '#22d3ee', '#22c55e', '#f59e0b', '#ef4444']

export default function DashboardPage() {
  const nav = useNavigate()
  const { data: assignments = [] } = useQuery({ queryKey: ['assignments'], queryFn: getAssignments })

  const latest = assignments[0]
  const { data: results = [] } = useQuery({
    queryKey: ['results', latest?.id],
    queryFn: () => getResults(latest!.id),
    enabled: !!latest
  })

  const done = results.filter(r => r.status === 'Done')

  const scoreDistribution = (() => {
    const bins = [
      { range: '0–20', count: 0 }, { range: '21–40', count: 0 }, { range: '41–60', count: 0 },
      { range: '61–80', count: 0 }, { range: '81–100', count: 0 }
    ]
    done.forEach(r => {
      const s = r.totalScore ?? 0
      if (s <= 20) bins[0].count++
      else if (s <= 40) bins[1].count++
      else if (s <= 60) bins[2].count++
      else if (s <= 80) bins[3].count++
      else bins[4].count++
    })
    return bins
  })()

  const pieData = [
    { name: 'Done', value: results.filter(r => r.status === 'Done').length },
    { name: 'Failed', value: results.filter(r => r.status === 'Failed').length },
    { name: 'Timeout', value: results.filter(r => r.status === 'Timeout').length },
    { name: 'Running', value: results.filter(r => r.status === 'Running').length },
    { name: 'Pending', value: results.filter(r => r.status === 'Pending').length },
  ].filter(d => d.value > 0)

  const avgBuild    = done.length ? done.reduce((a, b) => a + (b.buildScore ?? 0), 0) / done.length : 0
  const avgTest     = done.length ? done.reduce((a, b) => a + (b.testScore ?? 0), 0) / done.length : 0
  const avgAnalysis = done.length ? done.reduce((a, b) => a + (b.analysisScore ?? 0), 0) / done.length : 0

  const criteriaData = [
    { name: 'Build /30', avg: +avgBuild.toFixed(1), max: 30 },
    { name: 'Test /50', avg: +avgTest.toFixed(1), max: 50 },
    { name: 'Analysis /20', avg: +avgAnalysis.toFixed(1), max: 20 },
  ]

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Thống kê tổng quan kết quả chấm</p>
        </div>
      </div>

      {/* Assignment list */}
      <h2 className="font-semibold mb-3" style={{ fontSize: 15 }}>Đợt chấm</h2>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 28 }}>
        {assignments.length === 0 && <p className="text-muted text-sm">Chưa có đợt chấm nào.</p>}
        {assignments.map(a => (
          <div key={a.id} className="card" style={{ padding: '16px 20px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}
            onClick={() => nav(`/results/${a.id}`)}>
            <div>
              <div className="font-semibold">{a.name}</div>
              <div className="text-muted text-sm">{a.submissionCount} bài nộp · {new Date(a.createdAt).toLocaleDateString('vi-VN')}</div>
            </div>
            <div className="flex items-center gap-3">
              <a href={`/api/assignments/${a.id}/export?format=excel`} target="_blank" rel="noreferrer"
                className="btn btn-secondary btn-sm" onClick={e => e.stopPropagation()}>
                <Download size={13} /> Excel
              </a>
              <ChevronRight size={18} style={{ color: 'var(--text-muted)' }} />
            </div>
          </div>
        ))}
      </div>

      {latest && done.length > 0 && (
        <>
          <h2 className="font-semibold mb-3" style={{ fontSize: 15 }}>
            Thống kê: {latest.name}
          </h2>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 20 }}>
            {/* Score distribution */}
            <div className="card">
              <p className="font-semibold mb-4" style={{ fontSize: 14 }}>Phân phối điểm</p>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={scoreDistribution}>
                  <XAxis dataKey="range" tick={{ fill: '#94a3b8', fontSize: 12 }} />
                  <YAxis tick={{ fill: '#94a3b8', fontSize: 12 }} allowDecimals={false} />
                  <Tooltip contentStyle={{ background: '#1a2236', border: '1px solid #1e293b', borderRadius: 8, color: '#f1f5f9' }} />
                  <Bar dataKey="count" fill="var(--primary)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Pass/Fail pie */}
            <div className="card">
              <p className="font-semibold mb-4" style={{ fontSize: 14 }}>Tỷ lệ trạng thái</p>
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" innerRadius={55} outerRadius={85}
                    dataKey="value" nameKey="name" paddingAngle={3}>
                    {pieData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip contentStyle={{ background: '#1a2236', border: '1px solid #1e293b', borderRadius: 8 }} />
                  <Legend wrapperStyle={{ fontSize: 12, color: '#94a3b8' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Avg per criteria */}
          <div className="card">
            <p className="font-semibold mb-4" style={{ fontSize: 14 }}>Điểm TB từng tiêu chí ({done.length} bài đã chấm)</p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
              {criteriaData.map(c => {
                const pct = Math.round((c.avg / c.max) * 100)
                return (
                  <div key={c.name} style={{ padding: 16, background: 'var(--bg-surface)', borderRadius: 'var(--radius)', border: '1px solid var(--border)' }}>
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-sm font-semibold">{c.name}</span>
                      <span className="font-bold" style={{ fontSize: 20 }}>{c.avg}</span>
                    </div>
                    <div className="progress-bar">
                      <div className="progress-fill" style={{ width: `${pct}%` }} />
                    </div>
                    <p className="text-xs text-muted mt-2">{pct}% điểm tối đa</p>
                  </div>
                )
              })}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
