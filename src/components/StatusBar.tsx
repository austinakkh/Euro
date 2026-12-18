
export default function StatusBar() {
  return (
    <footer className="status-bar">
      <div className="status-left">
        <span className="status-indicator" />
        <span>Ready</span>
      </div>

      <div className="status-right">
        <span>Database: Not connected</span>
        <span className="status-separator" />
        <span>Version 0.1.0</span>
      </div>
    </footer>
  );
}
