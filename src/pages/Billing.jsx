import { useState } from 'react';
import { api } from '../api.js';
import { count, Dialog, Field, Form, Loaded, money, Page, Table, useLoad } from '../ui.jsx';

function Provider({ name, data, console: link, children }) {
  return (
    <section>
      <header className="row between">
        <h2>{name}</h2>
        <a href={link} target="_blank" rel="noreferrer">Open console</a>
      </header>
      {!data.configured || data.note ? (
        <p className="muted">{data.note}</p>
      ) : data.error ? (
        <p className="error">{data.error}</p>
      ) : (
        <>
          <p className="total">
            {money(data.total, data.currency)} <small>used</small>
            {data.balance != null && <span>{money(data.balance, data.currency)} <small>balance left</small></span>}
          </p>
          {data.partial && <p className="muted">Only the newest records were added up; the console has the full total.</p>}
          <Table
            head={['Item', 'Usage', 'Amount']}
            empty="No charges in this month."
            rows={data.items.map((i) => ({ key: i.name, cells: [i.name, i.usage, money(i.amount, data.currency)] }))}
          />
        </>
      )}
      {children}
    </section>
  );
}

export function Billing() {
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const state = useLoad(`/billing?month=${month}`);
  const [editing, setEditing] = useState(null);

  const save = async (v) => {
    const body = { ...v, amount: Number(v.amount), paid: Boolean(v.paid) };
    await api(editing._id ? `/billing/bills/${editing._id}` : '/billing/bills', { method: editing._id ? 'PATCH' : 'POST', body });
    setEditing(null);
    state.reload();
  };

  return (
    <Page title="Billing" actions={<input type="month" aria-label="Month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} />}>
      <Loaded state={state}>
        {(d) => (
          <>
            <Provider name="Twilio" data={d.twilio} console="https://console.twilio.com/us1/billing/manage-billing/billing-overview" />
            <Provider name="Plivo" data={d.plivo} console="https://console.plivo.com/accounts/billing/" />
            <Provider
              name="Redis"
              data={d.redis.configured ? d.redis : { configured: false, note: d.redis.note }}
              console="https://console.upstash.com/account/billing"
            >
              {d.redis.live && (
                <p className="muted">Now: {d.redis.live.memoryUsed} memory, {count(d.redis.live.commands)} commands since restart, {d.redis.live.clients} connections.</p>
              )}
            </Provider>

            <section>
              <header className="row between">
                <h2>Gemini and Groq</h2>
                <a href="https://aistudio.google.com/usage" target="_blank" rel="noreferrer">Open Google AI Studio</a>
              </header>
              <p className="muted">API keys give no billing figures, so this is the usage this app recorded. Enter the bill below.</p>
              <Table
                head={['Provider', 'Model', 'Requests', 'Tokens']}
                empty="No AI usage recorded in this month."
                rows={d.ai.map((r) => ({ key: r.provider + r.model, cells: [r.provider, r.model, count(r.requests), count(r.tokens)] }))}
              />
            </section>

            <section>
              <header className="row between">
                <h2>Other bills</h2>
                <button onClick={() => setEditing({ month, currency: 'INR' })}>Add bill</button>
              </header>
              <Table
                head={['Service', 'Amount', 'Paid', 'Note', '']}
                empty="Add Gemini, Render, MongoDB, Resend or Expo charges here."
                rows={d.manual.map((b) => ({
                  key: b._id,
                  cells: [
                    b.service,
                    money(b.amount, b.currency),
                    b.paid ? 'Paid' : 'Not paid',
                    b.note,
                    <span className="row">
                      <button onClick={() => setEditing(b)}>Edit</button>
                      <button
                        className="danger"
                        onClick={async () => {
                          if (!window.confirm(`Delete the ${b.service} bill for ${b.month}?`)) return;
                          await api(`/billing/bills/${b._id}`, { method: 'DELETE' }).catch((e) => window.alert(e.message));
                          state.reload();
                        }}
                      >
                        Delete
                      </button>
                    </span>,
                  ],
                }))}
              />
            </section>

            <section>
              <h2>Received from subscriptions</h2>
              <p className="total">
                {Object.keys(d.received).length
                  ? Object.entries(d.received).map(([currency, amount]) => <span key={currency}>{money(amount, currency)}</span>)
                  : money(0)}
              </p>
            </section>
          </>
        )}
      </Loaded>
      {editing && (
        <Dialog title={editing._id ? 'Edit bill' : 'Add bill'} onClose={() => setEditing(null)}>
          <Form submit="Save bill" onSubmit={save}>
            <Field label="Service" name="service" defaultValue={editing.service} list="services" required />
            <datalist id="services">{['Gemini API', 'Groq', 'Render', 'MongoDB Atlas', 'Resend', 'Expo EAS'].map((s) => <option key={s} value={s} />)}</datalist>
            <Field label="Month" name="month" type="month" defaultValue={editing.month} required />
            <Field label="Amount" name="amount" type="number" min="0" step="0.01" defaultValue={editing.amount} required />
            <Field label="Currency">
              <select name="currency" defaultValue={editing.currency}><option>INR</option><option>USD</option></select>
            </Field>
            <Field label="Note" name="note" defaultValue={editing.note} />
            <label className="check"><input type="checkbox" name="paid" defaultChecked={editing.paid} /> Paid</label>
          </Form>
        </Dialog>
      )}
    </Page>
  );
}
