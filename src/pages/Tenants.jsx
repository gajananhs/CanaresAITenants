import { useState } from 'react';
import { api } from '../api.js';
import { count, Dialog, Field, Form, Loaded, Page, Secret, Status, Table, useLoad } from '../ui.jsx';

const PLANS = ['free', 'pro', 'enterprise'];

function TenantFields({ tenant = {} }) {
  return (
    <>
      <Field label="Business name" name="name" defaultValue={tenant.name} required />
      <Field label="Contact person" name="contactName" defaultValue={tenant.contactName} />
      <Field label="Contact email" name="contactEmail" type="email" defaultValue={tenant.contactEmail} />
      <Field label="Contact phone" name="contactPhone" defaultValue={tenant.contactPhone} />
      <Field label="Plan">
        <select name="planId" defaultValue={tenant.planId || 'free'}>
          {PLANS.map((p) => <option key={p}>{p}</option>)}
        </select>
      </Field>
      <Field label="Notes">
        <textarea name="notes" rows="3" defaultValue={tenant.notes} />
      </Field>
    </>
  );
}

export function Tenants() {
  const state = useLoad('/tenants');
  const [adding, setAdding] = useState(false);
  const [account, setAccount] = useState(null);

  const create = async (v) => {
    const { ownerName, ownerEmail, ...tenant } = v;
    const owner = ownerEmail ? { name: ownerName || tenant.name, email: ownerEmail } : undefined;
    const made = await api('/tenants', { method: 'POST', body: { ...tenant, owner } });
    setAdding(false);
    if (made.account) setAccount({ email: made.account.user.email, password: made.account.password });
    state.reload();
  };

  return (
    <Page title="Tenants" actions={<button className="primary" onClick={() => setAdding(true)}>Add tenant</button>}>
      <Loaded state={state}>
        {({ tenants }) => (
          <Table
            head={['Business', 'Status', 'Plan', 'Accounts', 'Numbers']}
            empty="No tenants yet. Add the first customer business."
            rows={tenants.map((t) => ({
              key: t.id,
              cells: [
                <a href={`#/tenants/${t.id}`}>{t.name}</a>,
                <Status value={t.status} />,
                t.planId,
                t.userCount,
                t.numbers.join(', ') || <span className="muted">none</span>,
              ],
            }))}
          />
        )}
      </Loaded>
      {adding && (
        <Dialog title="Add tenant" onClose={() => setAdding(false)}>
          <Form submit="Add tenant" onSubmit={create}>
            <TenantFields />
            <fieldset>
              <legend>First account (optional)</legend>
              <Field label="Name" name="ownerName" />
              <Field label="Login email" name="ownerEmail" type="email" />
            </fieldset>
          </Form>
        </Dialog>
      )}
      {account && <Secret account={account} onClose={() => setAccount(null)} />}
    </Page>
  );
}

export function Tenant({ id }) {
  const state = useLoad(`/tenants/${id}`);
  const [dialog, setDialog] = useState(null);
  const [account, setAccount] = useState(null);
  const [error, setError] = useState(null);

  const patch = async (body) => {
    await api(`/tenants/${id}`, { method: 'PATCH', body });
    state.reload();
  };
  const attempt = (run) => run().then(() => setError(null), (err) => setError(err.message));

  return (
    <Loaded state={state}>
      {({ tenant, users, numbers, usage }) => (
        <Page
          title={tenant.name}
          actions={
            <>
              <button onClick={() => setDialog('edit')}>Edit</button>
              <button
                className={tenant.status === 'active' ? 'danger' : ''}
                onClick={() => {
                  const off = tenant.status === 'active';
                  if (off && !window.confirm(`Suspend ${tenant.name}? Its ${users.length} accounts are signed out and cannot sign in.`)) return;
                  attempt(() => patch({ status: off ? 'suspended' : 'active' }));
                }}
              >
                {tenant.status === 'active' ? 'Suspend' : 'Restore'}
              </button>
              <button className="primary" onClick={() => setDialog('user')}>Add account</button>
            </>
          }
        >
          {error && <p className="error" role="alert">{error}</p>}
          <p className="row">
            <Status value={tenant.status} />
            <span>{tenant.planId} plan</span>
            <span className="muted">{[tenant.contactName, tenant.contactEmail, tenant.contactPhone].filter(Boolean).join(', ')}</span>
          </p>
          {tenant.notes && <p className="muted">{tenant.notes}</p>}

          <h2>This month</h2>
          <p className="row usage">
            <span>{count(usage.calls)} calls</span>
            <span>{count(usage.callMinutes)} call minutes</span>
            <span>{count(usage.sms)} SMS</span>
            <span>{count(usage.whatsapp)} WhatsApp</span>
            <span>{count(usage.aiTokens)} AI tokens</span>
          </p>

          <h2>Accounts</h2>
          <Table
            head={['Name', 'Email', 'Status', 'Incoming calls and messages', '']}
            empty="No accounts yet."
            rows={users.map((u) => ({
              key: u.id,
              cells: [
                u.name,
                u.email,
                <Status value={u.status} />,
                tenant.ownerUserId === u.id ? (
                  'Receives them'
                ) : (
                  <button onClick={() => attempt(() => patch({ ownerUserId: u.id }))}>Send to this account</button>
                ),
                <a href={`#/logs/${u.id}`}>Logs</a>,
              ],
            }))}
          />

          <h2>Numbers</h2>
          <Table
            head={['Number', 'Provider', 'Used for']}
            empty="No numbers assigned. This tenant uses the shared numbers."
            rows={numbers.map((n) => ({ key: n.id, cells: [n.number, n.provider, n.uses.join(', ') || 'nothing yet'] }))}
          />
          <p><a href="#/numbers">Assign numbers</a></p>

          {dialog === 'edit' && (
            <Dialog title="Edit tenant" onClose={() => setDialog(null)}>
              <Form submit="Save changes" onSubmit={async (v) => { await patch(v); setDialog(null); }}>
                <TenantFields tenant={tenant} />
              </Form>
            </Dialog>
          )}
          {dialog === 'user' && (
            <Dialog title="Add account" onClose={() => setDialog(null)}>
              <Form
                submit="Add account"
                onSubmit={async (v) => {
                  const made = await api(`/tenants/${id}/users`, { method: 'POST', body: v });
                  setDialog(null);
                  setAccount({ email: made.user.email, password: made.password });
                  state.reload();
                }}
              >
                <Field label="Name" name="name" required />
                <Field label="Login email" name="email" type="email" required />
              </Form>
            </Dialog>
          )}
          {account && <Secret account={account} onClose={() => setAccount(null)} />}
        </Page>
      )}
    </Loaded>
  );
}
