import SymbolicChecker from './components/SymbolicChecker';
import ExcelUploader from './components/ExcelUploader';
import './index.css';
import './App.css';


function App() {
  return (
    <div className="container">
      <header style={{ textAlign: 'center', marginBottom: '40px' }}>
        <h1 style={{ fontSize: '2rem', marginBottom: '8px' }}>DSZaak Technical Demo</h1>
        <p style={{ color: 'var(--text-muted)', margin: 0 }}>
          Full-Stack Prototype: Symbolic Math & Data Pipelines
        </p>
      </header>
      
      <main>
        <SymbolicChecker />
        <ExcelUploader />
      </main>
    </div>
  );
}

export default App;