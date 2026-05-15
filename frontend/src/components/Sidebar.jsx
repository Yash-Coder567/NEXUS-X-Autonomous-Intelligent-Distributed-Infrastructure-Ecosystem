import { NavLink } from 'react-router-dom';
import { motion } from 'framer-motion';

const links = [
  { to: '/', icon: '◈', label: 'Dashboard' },
  { to: '/topology', icon: '◉', label: 'Topology' },
  { to: '/routing', icon: '⟡', label: 'Routing' },
  { to: '/security', icon: '⛨', label: 'Security' },
  { to: '/ai', icon: '⟐', label: 'AI Insights' },
  { to: '/os', icon: '⚙', label: 'OS Simulator' },
  { to: '/blockchain', icon: '⬡', label: 'Blockchain' },
  { to: '/network', icon: '⬢', label: 'Network' },
  { to: '/analytics', icon: '◫', label: 'Analytics' },
];

export default function Sidebar() {
  return (
    <aside className="fixed left-0 top-0 h-screen w-56 glass border-r border-nexus-border z-50 flex flex-col">
      {/* Logo */}
      <div className="p-4 border-b border-nexus-border">
        <motion.h1
          className="text-xl font-bold neon-cyan tracking-wider"
          animate={{ textShadow: ['0 0 10px rgba(6,214,160,0.5)', '0 0 20px rgba(6,214,160,0.8)', '0 0 10px rgba(6,214,160,0.5)'] }}
          transition={{ duration: 2, repeat: Infinity }}
        >
          ◈ NEXUS-X
        </motion.h1>
        <p className="text-xs text-nexus-muted mt-1">Distributed Infrastructure</p>
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-4 overflow-y-auto">
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            className={({ isActive }) =>
              `flex items-center gap-3 px-4 py-2.5 mx-2 rounded-lg text-sm transition-all duration-200 ${
                isActive
                  ? 'bg-nexus-cyan/10 text-nexus-cyan glow-cyan'
                  : 'text-nexus-muted hover:text-nexus-text hover:bg-white/5'
              }`
            }
          >
            <span className="text-lg">{link.icon}</span>
            <span className="font-medium">{link.label}</span>
          </NavLink>
        ))}
      </nav>

      {/* Status */}
      <div className="p-4 border-t border-nexus-border">
        <div className="flex items-center gap-2 text-xs text-nexus-muted">
          <span className="w-2 h-2 rounded-full bg-nexus-cyan animate-pulse-glow"></span>
          System Operational
        </div>
      </div>
    </aside>
  );
}
