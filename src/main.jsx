import '@fontsource/ibm-plex-sans/400.css';
import '@fontsource/ibm-plex-sans/500.css';
import '@fontsource/ibm-plex-sans/600.css';
import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { signedIn, signIn, signOut, whenSignedOut } from './api.js';
import { Billing } from './pages/Billing.jsx';
import { Logs } from './pages/Logs.jsx';
import { Numbers } from './pages/Numbers.jsx';
import { Overview } from './pages/Overview.jsx';
import { Tenant, Tenants } from './pages/Tenants.jsx';
import { Users } from './pages/Users.jsx';
import './styles.css';
import { Field, Form } from './ui.jsx';

const SECTIONS = { overview: 'Overview', tenants: 'Tenants', users: 'Users', numbers: 'Numbers', billing: 'Billing', logs: 'Logs' };
const PAGES = { overview: Overview, tenants: Tenants, users: Users, numbers: Numbers, billing: Billing, logs: Logs };

const route = () => window.location.hash.replace(/^#\/?/, '').split('/');

function App() {
  const [on, setOn] = useState(signedIn());
  const [[section, id], setRoute] = useState(route());
  useEffect(() => {
    whenSignedOut(() => setOn(false));
    const change = () => setRoute(route());
    window.addEventListener('hashchange', change);
    return () => window.removeEventListener('hashchange', change);
  }, []);

  if (!on) {
    return (
      <div className="signin">
        <h1>CanaresAI Superadmin</h1>
        <Form submit="Sign in" onSubmit={async (v) => { await signIn(v.email, v.password); setOn(true); }}>
          <Field label="Email" name="email" type="email" autoComplete="username" required />
          <Field label="Password" name="password" type="password" autoComplete="current-password" required />
        </Form>
      </div>
    );
  }
  const current = PAGES[section] ? section : 'overview';
  const Current = current === 'tenants' && id ? Tenant : PAGES[current];
  return (
    <div className="shell">
      <nav aria-label="Sections">
        <strong>CanaresAI</strong>
        {Object.entries(SECTIONS).map(([key, name]) => (
          <a key={key} href={`#/${key}`} aria-current={key === current ? 'page' : undefined}>{name}</a>
        ))}
        <button onClick={signOut}>Sign out</button>
      </nav>
      <Current key={id || current} id={id} />
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App />);
