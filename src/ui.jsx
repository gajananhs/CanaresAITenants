import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from './api.js';

export const when = (v) =>
  v ? new Date(v).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '';
export const money = (amount, currency = 'INR') =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency, maximumFractionDigits: 2 }).format(amount || 0);
export const count = (n) => new Intl.NumberFormat('en-IN').format(n || 0);

export function useLoad(path) {
  const [state, setState] = useState({ data: null, error: null, loading: true });
  const latest = useRef(0);
  const load = useCallback(async () => {
    const turn = ++latest.current;
    setState((s) => ({ ...s, loading: true }));
    try {
      const data = await api(path);
      if (turn === latest.current) setState({ data, error: null, loading: false });
    } catch (err) {
      if (turn === latest.current) setState({ data: null, error: err.message, loading: false });
    }
  }, [path]);
  useEffect(() => {
    setState({ data: null, error: null, loading: true });
    load();
  }, [load]);
  return { ...state, reload: load };
}

export function Page({ title, actions, children }) {
  return (
    <main>
      <header className="page">
        <h1>{title}</h1>
        <div className="row">{actions}</div>
      </header>
      {children}
    </main>
  );
}

export function Loaded({ state, children }) {
  if (state.error) {
    return (
      <p className="error" role="alert">
        {state.error} <button onClick={state.reload}>Try again</button>
      </p>
    );
  }
  if (!state.data) return <p className="muted">Loading…</p>;
  return children(state.data);
}

export function Table({ head, rows, empty }) {
  if (!rows.length) return <p className="empty">{empty}</p>;
  return (
    <div className="table">
      <table>
        <thead>
          <tr>{head.map((h) => <th key={h}>{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.key}>{row.cells.map((c, i) => <td key={i} data-label={head[i]}>{c}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export const Status = ({ value }) => <span className={`status ${value}`}>{value}</span>;

export function Dialog({ title, onClose, children }) {
  const ref = useRef(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog ref={ref} onClose={onClose}>
      <header className="row between">
        <h2>{title}</h2>
        <button type="button" onClick={onClose}>Close</button>
      </header>
      {children}
    </dialog>
  );
}

/** A form that shows the server's error beside its button and cannot be sent twice. */
export function Form({ submit, onSubmit, children }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError(null);
        try {
          await onSubmit(Object.fromEntries(new FormData(e.target)));
        } catch (err) {
          setError(err.message);
        } finally {
          setBusy(false);
        }
      }}
    >
      {children}
      {error && <p className="error" role="alert">{error}</p>}
      <button className="primary" disabled={busy}>{busy ? 'Saving…' : submit}</button>
    </form>
  );
}

export function Field({ label, children, ...props }) {
  return (
    <label>
      {label}
      {children ?? <input {...props} />}
    </label>
  );
}

export function Secret({ account, onClose }) {
  return (
    <Dialog title="Sign-in details" onClose={onClose}>
      <p>Pass these on now. The password is not shown again.</p>
      <pre>{`${account.email}\n${account.password}`}</pre>
      <button className="primary" onClick={() => navigator.clipboard.writeText(`${account.email}\n${account.password}`)}>
        Copy
      </button>
    </Dialog>
  );
}
