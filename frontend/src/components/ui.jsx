import { motion } from 'framer-motion';

export function Card({ children, className = '', glow = '', ...props }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className={`glass rounded-xl p-5 ${glow} ${className}`}
      {...props}
    >
      {children}
    </motion.div>
  );
}

export function StatCard({ label, value, icon, color = 'cyan', trend = null }) {
  const colors = {
    cyan: 'text-nexus-cyan border-nexus-cyan/20',
    blue: 'text-nexus-blue border-nexus-blue/20',
    purple: 'text-nexus-purple border-nexus-purple/20',
    pink: 'text-nexus-pink border-nexus-pink/20',
    amber: 'text-nexus-amber border-nexus-amber/20',
    red: 'text-nexus-red border-nexus-red/20',
  };
  return (
    <Card className={`border ${colors[color]}`}>
      <div className="flex items-center justify-between mb-2">
        <span className="text-nexus-muted text-xs uppercase tracking-wider">{label}</span>
        <span className="text-2xl">{icon}</span>
      </div>
      <div className={`text-3xl font-bold ${colors[color].split(' ')[0]}`}>{value}</div>
      {trend !== null && (
        <div className={`text-xs mt-1 ${trend >= 0 ? 'text-nexus-cyan' : 'text-nexus-red'}`}>
          {trend >= 0 ? '↑' : '↓'} {Math.abs(trend)}% from last period
        </div>
      )}
    </Card>
  );
}

export function Badge({ children, color = 'cyan', className = '' }) {
  const bg = {
    cyan: 'bg-nexus-cyan/15 text-nexus-cyan',
    blue: 'bg-nexus-blue/15 text-nexus-blue',
    purple: 'bg-nexus-purple/15 text-nexus-purple',
    pink: 'bg-nexus-pink/15 text-nexus-pink',
    amber: 'bg-nexus-amber/15 text-nexus-amber',
    red: 'bg-nexus-red/15 text-nexus-red',
    green: 'bg-green-500/15 text-green-400',
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${bg[color]} ${className}`}>
      {children}
    </span>
  );
}

export function PageHeader({ title, subtitle, children }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      className="flex items-center justify-between mb-6"
    >
      <div>
        <h1 className="text-2xl font-bold text-nexus-text">{title}</h1>
        {subtitle && <p className="text-nexus-muted text-sm mt-1">{subtitle}</p>}
      </div>
      {children && <div className="flex gap-2">{children}</div>}
    </motion.div>
  );
}

export function Button({ children, onClick, variant = 'primary', size = 'md', disabled = false, className = '' }) {
  const variants = {
    primary: 'bg-nexus-cyan/20 text-nexus-cyan border border-nexus-cyan/30 hover:bg-nexus-cyan/30',
    danger: 'bg-nexus-red/20 text-nexus-red border border-nexus-red/30 hover:bg-nexus-red/30',
    secondary: 'bg-white/5 text-nexus-muted border border-nexus-border hover:bg-white/10',
    purple: 'bg-nexus-purple/20 text-nexus-purple border border-nexus-purple/30 hover:bg-nexus-purple/30',
  };
  const sizes = { sm: 'px-3 py-1.5 text-xs', md: 'px-4 py-2 text-sm', lg: 'px-6 py-3 text-base' };
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`${variants[variant]} ${sizes[size]} rounded-lg font-medium transition-all duration-200 disabled:opacity-50 ${className}`}
    >
      {children}
    </button>
  );
}

export function Select({ value, onChange, options, className = '' }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={`bg-nexus-card border border-nexus-border text-nexus-text rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-nexus-cyan/50 ${className}`}
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>{o.label}</option>
      ))}
    </select>
  );
}
