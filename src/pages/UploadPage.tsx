import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useDropzone } from 'react-dropzone'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Upload, Plus, X, FileArchive, CheckCircle } from 'lucide-react'
import { getAssignments, createAssignment, uploadBatch } from '../api'

export default function UploadPage() {
  const nav = useNavigate()
  const qc = useQueryClient()

  const [newName, setNewName] = useState('')
  const [newJson, setNewJson] = useState('')
  const [jsonFile, setJsonFile] = useState<File | null>(null)
  const [selectedAssignment, setSelectedAssignment] = useState<number | ''>('')
  const [zips, setZips] = useState<File[]>([])
  const [showCreate, setShowCreate] = useState(false)
  const [uploadDone, setUploadDone] = useState(false)

  const { data: assignments = [] } = useQuery({ queryKey: ['assignments'], queryFn: getAssignments })

  const createMut = useMutation({
    mutationFn: (fd: FormData) => createAssignment(fd),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['assignments'] }); setShowCreate(false); setNewName(''); setNewJson('') }
  })

  const uploadMut = useMutation({
    mutationFn: (fd: FormData) => uploadBatch(fd),
    onSuccess: () => {
      setUploadDone(true)
      setTimeout(() => nav(`/results/${selectedAssignment}`), 1500)
    }
  })

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: { 'application/zip': ['.zip'] },
    onDrop: (accepted) => setZips(prev => [...prev, ...accepted])
  })

  const handleCreate = () => {
    if (!newName.trim()) return
    const fd = new FormData()
    fd.append('Name', newName)
    if (jsonFile) fd.append('TestCasesFile', jsonFile)
    else if (newJson) fd.append('TestCasesJson', newJson)
    createMut.mutate(fd)
  }

  const handleUpload = () => {
    if (!selectedAssignment || zips.length === 0) return
    const fd = new FormData()
    fd.append('AssignmentId', String(selectedAssignment))
    zips.forEach(z => fd.append('Files', z))
    uploadMut.mutate(fd)
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Upload Bài Nộp</h1>
          <p className="page-subtitle">Kéo thả nhiều file .zip cùng lúc để bắt đầu chấm</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowCreate(!showCreate)}>
          <Plus size={16} /> Tạo đợt chấm mới
        </button>
      </div>

      {/* Create assignment panel */}
      {showCreate && (
        <div className="card mb-4">
          <h2 className="font-bold mb-4" style={{ fontSize: 16 }}>Đợt chấm mới</h2>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <div className="form-group">
              <label className="form-label">Tên đợt chấm *</label>
              <input className="form-input" value={newName} onChange={e => setNewName(e.target.value)}
                placeholder="VD: CRUD Product API – PE SE..." />
            </div>
            <div className="form-group">
              <label className="form-label">File testcases.json</label>
              <input className="form-input" type="file" accept=".json"
                onChange={e => setJsonFile(e.target.files?.[0] ?? null)} />
            </div>
          </div>
          <div className="form-group mt-4">
            <label className="form-label">Hoặc paste JSON trực tiếp</label>
            <textarea className="form-input" rows={6} value={newJson} onChange={e => setNewJson(e.target.value)}
              placeholder='{"assignment":"...","test_cases":[...]}' style={{ resize: 'vertical', fontFamily: 'monospace', fontSize: 12 }} />
          </div>
          <div className="flex gap-2 mt-4">
            <button className="btn btn-primary" onClick={handleCreate} disabled={createMut.isPending || !newName}>
              {createMut.isPending ? <span className="spinner" /> : <CheckCircle size={16} />}
              Tạo đợt chấm
            </button>
            <button className="btn btn-ghost" onClick={() => setShowCreate(false)}>Huỷ</button>
          </div>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24, alignItems: 'start' }}>
        {/* Dropzone */}
        <div className="card">
          <h2 className="font-semibold mb-4" style={{ fontSize: 15 }}>File ZIP bài nộp</h2>
          <div {...getRootProps()} className={`dropzone ${isDragActive ? 'active' : ''}`}>
            <input {...getInputProps()} />
            <div className="dropzone-icon">
              <Upload size={24} />
            </div>
            <p className="font-semibold">Kéo thả file .zip vào đây</p>
            <p className="text-muted text-sm mt-4">hoặc click để chọn file (hỗ trợ nhiều file)</p>
            <p className="text-xs text-muted mt-4">Tên file = Student ID (VD: SE123456.zip)</p>
          </div>

          {zips.length > 0 && (
            <div className="mt-4">
              <p className="text-sm text-muted mb-2">{zips.length} file đã chọn:</p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 200, overflowY: 'auto' }}>
                {zips.map((z, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    background: 'var(--bg-surface)', padding: '8px 12px', borderRadius: 'var(--radius-sm)' }}>
                    <div className="flex items-center gap-2">
                      <FileArchive size={14} style={{ color: 'var(--accent)' }} />
                      <span style={{ fontSize: 13 }}>{z.name}</span>
                      <span className="text-xs text-muted">({(z.size / 1024).toFixed(0)} KB)</span>
                    </div>
                    <button className="btn btn-ghost btn-sm" onClick={() => setZips(prev => prev.filter((_, j) => j !== i))}>
                      <X size={14} />
                    </button>
                  </div>
                ))}
              </div>
              <button className="btn btn-ghost btn-sm mt-2" onClick={() => setZips([])}>Xoá tất cả</button>
            </div>
          )}
        </div>

        {/* Assignment selector + submit */}
        <div className="card">
          <h2 className="font-semibold mb-4" style={{ fontSize: 15 }}>Chọn đợt chấm</h2>
          <div className="form-group">
            <label className="form-label">Đợt chấm</label>
            <select className="form-input" value={selectedAssignment}
              onChange={e => setSelectedAssignment(Number(e.target.value) || '')}>
              <option value="">-- Chọn đợt chấm --</option>
              {assignments.map(a => (
                <option key={a.id} value={a.id}>{a.name} ({a.submissionCount} bài)</option>
              ))}
            </select>
          </div>

          {assignments.length === 0 && (
            <p className="text-muted text-sm mt-4">Chưa có đợt chấm nào. Tạo đợt chấm trước.</p>
          )}

          <div style={{ marginTop: 32, padding: 16, background: 'var(--bg-surface)', borderRadius: 'var(--radius)', border: '1px solid var(--border)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
              <span className="text-muted text-sm">File đã chọn</span>
              <span className="font-bold">{zips.length}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
              <span className="text-muted text-sm">Đợt chấm</span>
              <span className="font-bold">{selectedAssignment ? assignments.find(a => a.id === selectedAssignment)?.name : '—'}</span>
            </div>

            {uploadDone ? (
              <div className="flex items-center gap-2" style={{ color: 'var(--success)' }}>
                <CheckCircle size={20} /> <span className="font-semibold">Upload thành công! Đang chuyển trang...</span>
              </div>
            ) : (
              <button className="btn btn-primary w-full" disabled={!selectedAssignment || zips.length === 0 || uploadMut.isPending}
                onClick={handleUpload}>
                {uploadMut.isPending
                  ? <><span className="spinner" /> Đang upload...</>
                  : <><Upload size={16} /> Bắt đầu chấm ({zips.length} bài)</>}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
