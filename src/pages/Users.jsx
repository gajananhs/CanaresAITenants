import { useState } from 'react';
import { api } from '../api.js';
import { Loaded, Page, Secret, Status, Table, useLoad } from '../ui.jsx';

export function Users() {
  const users = useLoad('/users');
  const tenants = useLoad('/tenants');
  const [search, setSearch] = useState('');
  const [account, setAccount] = useState(null);
  const [error, setError] = useState(null);

  const change = async (run) => {
    setError(null);
    try {
      await run();
      users.reload();
    } catch (err) {
      setError(err.message);
    }
  };
  const patch = (u, body) => change(() => api(`/users/${u.id}`, { method: 'PATCH', body }));

  return (
    <Page title="Users" actions={<input type="search" aria-label="Search users" placeholder="Search name or email" value={search} onChange={(e) => setSearch(e.target.value)} />}>
      {error && <p className="error" role="alert">{error}</p>}
      <Loaded state={users}>
        {(d) => (
          <Table
            head={['Name', 'Email', 'Role', 'Tenant', 'Status', 'Actions']}
            empty="No accounts match."
            rows={d.users
              .filter((u) => `${u.name} ${u.email}`.toLowerCase().includes(search.toLowerCase()))
              .map((u) => ({
                key: u.id,
                cells: [
                  u.name,
                  u.email,
                  u.role.replace('_', ' '),
                  <select aria-label={`Tenant of ${u.name}`} value={u.tenantId || ''} onChange={(e) => patch(u, { tenantId: e.target.value || null })}>
                    <option value="">No tenant</option>
                    {tenants.data?.tenants.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                  </select>,
                  <Status value={u.status} />,
                  <span className="row">
                    <a href={`#/logs/${u.id}`}>Logs</a>
                    {u.role !== 'super_admin' && (
                      <>
                        <button onClick={() => patch(u, { status: u.status === 'active' ? 'suspended' : 'active' })}>
                          {u.status === 'active' ? 'Suspend' : 'Restore'}
                        </button>
                        <button
                          onClick={() => {
                            if (!window.confirm(`Reset the password for ${u.email}? They are signed out everywhere.`)) return;
                            change(async () => {
                              const r = await api(`/users/${u.id}/password`, { method: 'POST' });
                              setAccount({ email: u.email, password: r.password });
                            });
                          }}
                        >
                          Reset password
                        </button>
                      </>
                    )}
                  </span>,
                ],
              }))}
          />
        )}
      </Loaded>
      {account && <Secret account={account} onClose={() => setAccount(null)} />}
    </Page>
  );
}
