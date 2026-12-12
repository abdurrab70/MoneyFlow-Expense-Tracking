export default function StatCard({ label, value, icon: Icon, tone = 'green', hint }) {
  return (
    <div className="panel stat-card">
      <div className="stat-top"><span className="muted">{label}</span><span className={`stat-icon ${tone}`}><Icon size={18}/></span></div>
      <strong className="stat-value">{value}</strong>
      {hint && <span className="muted stat-hint">{hint}</span>}
    </div>
  );
}
