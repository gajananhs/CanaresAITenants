import { useState } from 'react';
import { api } from '../api.js';
import { Dialog, Field, Form, Loaded, Page, Table, useLoad } from '../ui.jsx';

const USES = {
  twilio: [['voice', 'Calls'], ['sms', 'SMS'], ['whatsapp', 'WhatsApp']],
  plivo: [['forwarding', 'Call forwarding'], ['voice', 'Direct calls']],
};

function Assign({ row, tenants, users, onDone, onClose }) {
  const [tenantId, setTenant] = useState(row.tenantId || '');
  return (
    <Dialog title={row.number} onClose={onClose}>
      <Form
        submit="Save assignment"
        onSubmit={async (v) => {
          const uses = USES[row.provider].map(([key]) => key).filter((key) => v[key]);
          if (tenantId && !uses.length) throw new Error('Choose at least one use for this number.');
          const res = await api(`/numbers/${row.id}`, {
            method: 'PATCH',
            body: { tenantId: tenantId || null, userId: v.userId || null, uses, connect: Boolean(v.connect) },
          });
          onDone(res.connectError ? `Saved, but the provider was not updated: ${res.connectError}` : res.connected ? 'Saved. The provider now sends this number to your server.' : 'Saved.');
        }}
      >
        <Field label="Tenant">
          <select value={tenantId} onChange={(e) => setTenant(e.target.value)}>
            <option value="">Not assigned</option>
            {tenants.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </Field>
        {tenantId && (
          <>
            <Field label="Receiving account">
              <select name="userId" defaultValue={row.userId || ''} key={tenantId}>
                <option value="">The tenant’s default account</option>
                {users.filter((u) => u.tenantId === tenantId).map((u) => <option key={u.id} value={u.id}>{u.name} ({u.email})</option>)}
              </select>
            </Field>
            <fieldset>
              <legend>Use this number for</legend>
              {USES[row.provider].map(([key, label]) => (
                <label key={key} className="check">
                  <input type="checkbox" name={key} defaultChecked={row.uses.includes(key)} /> {label}
                </label>
              ))}
            </fieldset>
            <label className="check">
              <input type="checkbox" name="connect" defaultChecked /> Point the number at this server with the provider
            </label>
            {row.provider === 'twilio' && <p className="muted">WhatsApp also needs this number registered as a WhatsApp sender in the Twilio console.</p>}
          </>
        )}
      </Form>
    </Dialog>
  );
}

export function Numbers() {
  const numbers = useLoad('/numbers');
  const tenants = useLoad('/tenants');
  const users = useLoad('/users');
  const [open, setOpen] = useState(null);
  const [adding, setAdding] = useState(false);
  const [note, setNote] = useState(null);
  const [busy, setBusy] = useState(false);

  const tenantName = (id) => tenants.data?.tenants.find((t) => t.id === id)?.name;

  const sync = async () => {
    setBusy(true);
    setNote(null);
    try {
      const r = await api('/numbers/sync', { method: 'POST' });
      setNote(r.errors.length ? r.errors.join('. ') : `${r.added} new numbers found.`);
      numbers.reload();
    } catch (err) {
      setNote(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Page
      title="Numbers"
      actions={
        <>
          <button onClick={() => setAdding(true)}>Add by hand</button>
          <button className="primary" onClick={sync} disabled={busy}>{busy ? 'Fetching…' : 'Fetch from Twilio and Plivo'}</button>
        </>
      }
    >
      {note && <p role="status" className="note">{note}</p>}
      <Loaded state={numbers}>
        {(d) => (
          <Table
            head={['Number', 'Provider', 'Tenant', 'Used for', '']}
            empty="No numbers listed. Fetch them from Twilio and Plivo."
            rows={d.numbers.map((n) => ({
              key: n.id,
              cells: [
                <span className="number">{n.number}</span>,
                n.provider,
                tenantName(n.tenantId) || <span className="muted">not assigned</span>,
                USES[n.provider].filter(([k]) => n.uses.includes(k)).map(([, l]) => l).join(', '),
                <button onClick={() => setOpen(n)}>Assign</button>,
              ],
            }))}
          />
        )}
      </Loaded>
      {open && (
        <Assign
          row={open}
          tenants={tenants.data?.tenants || []}
          users={users.data?.users || []}
          onClose={() => setOpen(null)}
          onDone={(message) => { setOpen(null); setNote(message); numbers.reload(); }}
        />
      )}
      {adding && (
        <Dialog title="Add a number" onClose={() => setAdding(false)}>
          <Form submit="Add number" onSubmit={async (v) => { await api('/numbers', { method: 'POST', body: v }); setAdding(false); numbers.reload(); }}>
            <Field label="Number with country code" name="number" placeholder="+919812345678" required />
            <Field label="Provider">
              <select name="provider"><option value="twilio">Twilio</option><option value="plivo">Plivo</option></select>
            </Field>
            <Field label="Label" name="label" />
          </Form>
        </Dialog>
      )}
    </Page>
  );
}
