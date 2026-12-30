import { count, Loaded, Page, useLoad } from '../ui.jsx';

export function Overview() {
  const state = useLoad('/overview');
  return (
    <Page title="Overview" actions={<button onClick={state.reload}>Refresh</button>}>
      <Loaded state={state}>
        {(d) => (
          <dl className="figures">
            {[
              ['Tenants', d.tenants, d.suspendedTenants ? `${d.suspendedTenants} suspended` : 'all active', 'tenants'],
              ['User accounts', d.users, 'across the platform', 'users'],
              ['Phone numbers', d.numbers, `${d.freeNumbers} not assigned`, 'numbers'],
              ['Active now', d.activeNow, 'accounts in the last 15 minutes', 'logs'],
              ['Server errors', d.errorsNow, 'in the last 15 minutes', 'logs'],
            ].map(([label, value, note, to]) => (
              <a key={label} href={`#/${to}`}>
                <dt>{label}</dt>
                <dd>{count(value)}</dd>
                <small>{note}</small>
              </a>
            ))}
          </dl>
        )}
      </Loaded>
    </Page>
  );
}
