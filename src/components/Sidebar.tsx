import { Link, useLocation } from 'react-router-dom'
import { LayoutDashboard, Upload, ClipboardList, Settings } from 'lucide-react'

const navItems = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/upload', icon: Upload, label: 'Upload' },
]

export default function Sidebar() {
  const loc = useLocation()

  return (
    <nav className="sidebar">
      <div className="sidebar-logo">⚡ AutoGrader</div>
      {navItems.map(item => (
        <Link key={item.to} to={item.to}
          className={`nav-item ${loc.pathname === item.to || (item.to !== '/' && loc.pathname.startsWith(item.to)) ? 'active' : ''}`}>
          <item.icon size={18} />
          {item.label}
        </Link>
      ))}
      <div style={{ flex: 1 }} />
      <a href="/hangfire" target="_blank" rel="noreferrer" className="nav-item" style={{ fontSize: 12 }}>
        <Settings size={16} /> Hangfire Dashboard
      </a>
      <a href="/swagger" target="_blank" rel="noreferrer" className="nav-item" style={{ fontSize: 12 }}>
        <ClipboardList size={16} /> API Swagger
      </a>
    </nav>
  )
}
