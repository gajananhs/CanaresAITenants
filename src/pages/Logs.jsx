import { useState } from 'react';
import { Loaded, Page, Status, Table, useLoad, when } from '../ui.jsx';

export function Logs({ id }) {
  const users = useLoad('/users');
  const [userId, setUser] = useState(id || '');
  const [tab, setTab] = useState('activity');
  const person = (uid) => users.data?.users.find((u) => u.id === uid)?.email || uid;
  const tabs = [['activity', 'Requests'], ...(userId ? [['records', 'Calls and messages']] : []), ['sessions', 'Signed in'], ['audit', 'Sign-ins and changes']];

  return (
    <Page
      title="Logs"
      actions={
        <select aria-label="Account" value={userId} onChange={(e) => { setUser(e.target.value); if (!e.target.value && tab === 'records') setTab('activity'); }}>
          <option value="">All accounts</option>
          {users.data?.users.map((u) => <option key={u.id} value={u.id}>{u.email}</option>)}
        </select>
      }
    >
      <div className="tabs" role="tablist">
        {tabs.map(([key, label]) => (
          <button key={key} role="tab" aria-selected={tab === key} onClick={() => setTab(key)}>{label}</button>
        ))}
      </div>
      {tab === 'activity' && <Activity userId={userId} person={person} />}
      {tab === 'records' && userId && <Records userId={userId} />}
      {tab === 'sessions' && <Sessions userId={userId} person={person} />}
      {tab === 'audit' && <Audit userId={userId} person={person} />}
    </Page>
  );
}

function Activity({ userId, person }) {
  const [page, setPage] = useState(1);
  const [failed, setFailed] = useState(false);
  const state = useLoad(`/logs/activity?userId=${userId}&page=${page}&failed=${failed}`);
  return (
    <>
      <div className="row between">
        <label className="check"><input type="checkbox" checked={failed} onChange={(e) => { setFailed(e.target.checked); setPage(1); }} /> Only failed requests</label>
        <button onClick={state.reload}>Refresh</button>
      </div>
      <Loaded state={state}>
        {(d) => (
          <>
            <Table
              head={['Time', 'Account', 'Request', 'Result', 'Took', 'From']}
              empty="Nothing recorded."
              rows={d.rows.map((r) => ({
                key: r._id,
                cells: [when(r.createdAt), person(r.userId), `${r.method} ${r.path.replace('/api/v1', '')}`, <span className={r.status >= 400 ? 'bad' : ''}>{r.status}</span>, `${r.durationMs} ms`, r.ipAddress],
              }))}
            />
            <div className="row">
              <button disabled={page === 1} onClick={() => setPage(page - 1)}>Newer</button>
              <button disabled={!d.more} onClick={() => setPage(page + 1)}>Older</button>
            </div>
          </>
        )}
      </Loaded>
    </>
  );
}

function Records({ userId }) {
  const state = useLoad(`/users/${userId}/records`);
  const contact = (name, list) => (
    <section>
      <h2>{name}</h2>
      <Table
        head={['Time', 'Direction', 'Number', 'Status']}
        empty={`No ${name} yet.`}
        rows={list.map((r, i) => ({ key: i, cells: [when(r.at), r.direction, r.number, r.error ? `${r.status}: ${r.error}` : r.status] }))}
      />
    </section>
  );
  return (
    <Loaded state={state}>
      {(d) => (
        <>
          {contact('Calls', d.calls)}
          {contact('SMS', d.sms)}
          {contact('WhatsApp messages', d.whatsapp)}
          <section>
            <h2>Reminders</h2>
            <Table head={['Created', 'Title', 'Due', 'Status']} empty="No reminders yet." rows={d.reminders.map((r, i) => ({ key: i, cells: [when(r.at), r.title, when(r.due), r.status] }))} />
          </section>
        </>
      )}
    </Loaded>
  );
}

function Sessions({ userId, person }) {
  const state = useLoad('/logs/sessions');
  return (
    <Loaded state={state}>
      {(d) => (
        <Table
          head={['Account', 'Signed in', 'Last seen', 'From', 'Device']}
          empty="Nobody is signed in."
          rows={d.sessions.filter((s) => !userId || s.userId === userId).map((s) => ({
            key: s.id,
            cells: [person(s.userId), when(s.signedInAt), when(s.lastSeenAt), s.ipAddress, <span className="muted">{s.userAgent}</span>],
          }))}
        />
      )}
    </Loaded>
  );
}

function Audit({ userId, person }) {
  const state = useLoad('/logs/audit');
  return (
    <Loaded state={state}>
      {(d) => (
        <Table
          head={['Time', 'Who', 'Action', 'On', 'From']}
          empty="Nothing recorded."
          rows={d.logs.filter((l) => !userId || l.actorUserId === userId).map((l) => ({
            key: l._id,
            cells: [when(l.createdAt), person(l.actorUserId), <Status value={l.action} />, l.targetType, l.ipAddress],
          }))}
        />
      )}
    </Loaded>
  );
}
