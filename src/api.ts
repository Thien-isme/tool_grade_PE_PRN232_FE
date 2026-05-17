import axios from 'axios'

const api = axios.create({ baseURL: '/api' })

export default api

// ── Types ──────────────────────────────────────────────
export interface Assignment {
  id: number
  name: string
  testCasesJson: string
  createdAt: string
  submissionCount: number
}

export interface Submission {
  id: number
  studentId: string
  status: 'Pending' | 'Running' | 'Done' | 'Failed' | 'Timeout'
  submittedAt: string
  buildScore?: number
  testScore?: number
  analysisScore?: number
  totalScore?: number
  gradedAt?: string
}

export interface GradingResultDetail {
  buildScore: number
  testScore: number
  analysisScore: number
  totalScore: number
  buildLog: string
  testLog: string
  analysisReportJson: string
  gradedAt: string
}

export interface SubmissionStatus {
  id: number
  studentId: string
  status: string
  submittedAt: string
  result?: GradingResultDetail
}

export interface AnalysisReport {
  studentId: string
  projectStructureScore: number
  namingConventionScore: number
  efCoreUsageScore: number
  bestPracticesScore: number
  namingViolations: string[]
  bestPracticeIssues: string[]
  efCoreDetails: {
    hasDbContext: boolean
    dbSetCount: number
    usesAsyncQueries: boolean
    hasMigrations: boolean
    score: number
  }
  structureDetails: {
    hasControllerLayer: boolean
    hasModelLayer: boolean
    hasRepositoryLayer: boolean
    score: number
  }
  totalScore: number
}

// ── API functions ──────────────────────────────────────
export const getAssignments = () => api.get<Assignment[]>('/assignments').then(r => r.data)
export const getAssignment = (id: number) => api.get<Assignment>(`/assignments/${id}`).then(r => r.data)
export const createAssignment = (data: FormData) => api.post<Assignment>('/assignments', data).then(r => r.data)
export const getResults = (assignmentId: number) => api.get<Submission[]>(`/assignments/${assignmentId}/results`).then(r => r.data)
export const getSubmissionStatus = (id: number) => api.get<SubmissionStatus>(`/submissions/${id}/status`).then(r => r.data)
export const uploadBatch = (data: FormData) => api.post('/submissions/batch', data, {
  headers: { 'Content-Type': 'multipart/form-data' }
}).then(r => r.data)
