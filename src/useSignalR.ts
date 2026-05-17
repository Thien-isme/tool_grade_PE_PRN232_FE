import { HubConnectionBuilder, HubConnection, LogLevel } from '@microsoft/signalr'
import { useEffect, useRef, useState } from 'react'

export interface GradingProgress {
  submissionId: number
  studentId: string
  status: string
  percent: number
  message?: string
}

export function useSignalR(onProgress: (p: GradingProgress) => void) {
  const connRef = useRef<HubConnection | null>(null)
  const [connected, setConnected] = useState(false)

  useEffect(() => {
    const conn = new HubConnectionBuilder()
      .withUrl('/hubs/grading')
      .withAutomaticReconnect()
      .configureLogging(LogLevel.Warning)
      .build()

    conn.on('GradingProgress', (data: GradingProgress) => onProgress(data))

    conn.start()
      .then(() => setConnected(true))
      .catch(err => console.warn('SignalR connection error:', err))

    connRef.current = conn

    return () => { conn.stop() }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return { connected }
}
