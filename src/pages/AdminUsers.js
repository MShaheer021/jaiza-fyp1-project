import { useCallback, useMemo, useState } from 'react';
import { FiEdit3, FiEye, FiRefreshCw, FiSearch, FiShield, FiTrash2, FiUserCheck, FiUserX } from 'react-icons/fi';
import { useApp } from '../context/AppContext';
import Button from '../components/common/Button';
import { tx } from '../i18n';
import styles from './AdminPage.module.css';
const roleLabels = {
  user: 'General user',
  owner: 'Business owner',
  moderator: 'Moderator',
  admin: 'Admin'
};
const formatDate = date => {
  if (!date) return 'Not recorded';
  const parsed = new Date(date);
  return Number.isNaN(parsed.getTime()) ? 'Not recorded' : parsed.toLocaleDateString();
};
const inLastThirtyDays = date => {
  if (!date) return false;
  const parsed = new Date(date);
  return !Number.isNaN(parsed.getTime()) && Date.now() - parsed.getTime() <= 30 * 24 * 60 * 60 * 1000;
};
export default function AdminUsers() {
  const {
    users,
    setUsers,
    reviews,
    businesses,
    showToast,
    language
  } = useApp();
  const L = text => tx(language, text);
  const [query, setQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedId, setSelectedId] = useState(null);
  const reviewsFor = useCallback(user => reviews.filter(review => review.reviewer === user.name), [reviews]);
  const flaggedFor = useCallback(user => reviewsFor(user).filter(review => review.aiFlag && review.aiFlag !== 'Safe'), [reviewsFor]);
  const trustScore = useCallback(user => {
    if (typeof user.trustScore === 'number') return user.trustScore;
    const userReviews = reviewsFor(user);
    if (!userReviews.length) return user.verified ? 92 : 85;
    const avgDuplicate = Math.round(userReviews.reduce((sum, review) => sum + (review.duplicateScore || 0), 0) / userReviews.length);
    const flaggedPenalty = flaggedFor(user).length * 8;
    return Math.max(20, 100 - avgDuplicate - flaggedPenalty);
  }, [flaggedFor, reviewsFor]);
  const savedBusinessesFor = user => {
    const ids = user.savedBusinesses || user.favourites || [];
    if (ids.length) return businesses.filter(business => ids.includes(business.id));
    if (user.role === 'owner') return businesses.filter(business => business.verified).slice(0, 2);
    return businesses.slice(0, 2);
  };
  const recentActivityFor = user => {
    const reviewItems = reviewsFor(user).slice(-3).map(review => ({
      label: `Submitted a ${review.rating || 0}-star review`,
      meta: formatDate(review.createdAt)
    }));
    const noteItems = (user.notes || []).slice(-2).map(note => ({
      label: `Admin note: ${note.text}`,
      meta: formatDate(note.at)
    }));
    return [{
      label: `Last login ${formatDate(user.lastLoginAt)}`,
      meta: user.status || 'active'
    }, ...reviewItems, ...noteItems].slice(0, 5);
  };
  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return users.filter(user => {
      const role = user.role || 'user';
      const status = user.status || 'active';
      const searchable = [user.name, user.email, role, status, user.verified ? 'verified' : 'unverified'].join(' ').toLowerCase();
      if (term && !searchable.includes(term)) return false;
      if (roleFilter !== 'all' && role !== roleFilter) return false;
      if (statusFilter === 'verified') return !!user.verified;
      if (statusFilter !== 'all' && status !== statusFilter) return false;
      return true;
    });
  }, [users, query, roleFilter, statusFilter]);
  const metrics = useMemo(() => {
    const highRisk = users.filter(user => trustScore(user) < 60 || flaggedFor(user).length >= 2).length;
    return [['Total users', users.length], ['New this month', users.filter(user => inLastThirtyDays(user.createdAt)).length], ['Suspended users', users.filter(user => user.status === 'suspended').length], ['Verified owners', users.filter(user => user.role === 'owner' && user.verified).length], ['High-risk accounts', highRisk]];
  }, [users, flaggedFor, trustScore]);
  const selected = users.find(user => user.id === selectedId);
  const updateUser = (id, patch, message = 'User updated successfully.') => {
    setUsers(users.map(user => user.id === id ? {
      ...user,
      ...patch
    } : user));
    showToast(message, 'success');
  };
  const toggleSuspend = user => updateUser(user.id, {
    status: user.status === 'suspended' ? 'active' : 'suspended',
    lastModeratedAt: new Date().toISOString()
  }, user.status === 'suspended' ? 'Account reactivated successfully.' : 'Account suspended successfully.');
  const deactivateUser = user => updateUser(user.id, {
    status: 'deactivated',
    lastModeratedAt: new Date().toISOString()
  }, 'Account deactivated successfully.');
  const toggleVerify = user => updateUser(user.id, {
    verified: !user.verified
  }, user.verified ? 'Account marked unverified.' : 'Account verified successfully.');
  const changeRole = (user, role) => updateUser(user.id, {
    role
  }, `Role changed to ${roleLabels[role] || role}.`);
  const resetTrust = user => updateUser(user.id, {
    trustScore: 100,
    trustResetAt: new Date().toISOString()
  }, 'Trust score reset successfully.');
  const removeUser = user => {
    if (!window.confirm(`Delete ${user.name || 'this account'}? This removes the account from Local Storage.`)) {
      showToast('Delete account cancelled.', 'error');
      return;
    }
    setUsers(users.filter(item => item.id !== user.id));
    setSelectedId(null);
    showToast('Account deleted successfully.', 'success');
  };
  const addNote = (user, text) => updateUser(user.id, {
    notes: [...(user.notes || []), {
      id: Date.now(),
      text,
      at: new Date().toISOString(),
      by: 'Admin'
    }]
  }, 'Internal note added successfully.');
  return <section className={styles.userPage}>
      <div className={styles.userCards}>
        {metrics.map(([label, value]) => <article key={label}><strong>{value}</strong><span>{label}</span></article>)}
      </div>

      <div className={styles.userToolbar}>
        <label className={styles.userSearch}>
          <FiSearch />
          <input value={query} onChange={event => setQuery(event.target.value)} placeholder={L('Search name, email, role, or status')} />
        </label>
        <select value={roleFilter} onChange={event => setRoleFilter(event.target.value)}>
          <option value="all">{L('All roles')}</option>
          <option value="user">{L('General user')}</option>
          <option value="owner">{L('Business owner')}</option>
          <option value="moderator">{L('Moderator')}</option>
          <option value="admin">{L('Admin')}</option>
        </select>
        <select value={statusFilter} onChange={event => setStatusFilter(event.target.value)}>
          <option value="all">{L('All status')}</option>
          <option value="active">{L('Active')}</option>
          <option value="suspended">{L('Suspended')}</option>
          <option value="verified">{L('Verified')}</option>
          <option value="deactivated">{L('Deactivated')}</option>
        </select>
      </div>

      <div className={styles.userTable}>
        <table>
          <thead>
            <tr>
              <th>{L('User')}</th>
              <th>{L('Role')}</th>
              <th>{L('Status')}</th>
              <th>{L('Reviews')}</th>
              <th>{L('Flagged')}</th>
              <th>{L('Trust')}</th>
              <th>{L('Verified')}</th>
              <th>{L('Last Login')}</th>
              <th>{L('Actions')}</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length ? filtered.map(user => {
            const flagged = flaggedFor(user).length;
            const trust = trustScore(user);
            return <tr key={user.id}>
                  <td>
                    <strong>{user.name || 'Unnamed user'}</strong>
                    <small>{user.email}</small>
                    <small>Created {formatDate(user.createdAt)}</small>
                  </td>
                  <td>
                    <select value={user.role || 'user'} onChange={event => changeRole(user, event.target.value)}>
                      {Object.entries(roleLabels).map(([role, label]) => <option value={role} key={role}>{label}</option>)}
                    </select>
                  </td>
                  <td><span className={styles.userPill}>{user.status || 'active'}</span></td>
                  <td>{reviewsFor(user).length}</td>
                  <td className={flagged ? styles.risk : ''}>{flagged}</td>
                  <td className={trust < 60 ? styles.risk : ''}>{trust}</td>
                  <td>{user.verified ? 'Yes' : 'No'}</td>
                  <td>{formatDate(user.lastLoginAt)}</td>
                  <td>
                    <div className={styles.userActions}>
                      <button onClick={() => setSelectedId(user.id)} title="View profile details"><FiEye /></button>
                      <button onClick={() => toggleSuspend(user)} title={user.status === 'suspended' ? 'Reactivate account' : 'Suspend account'}>{user.status === 'suspended' ? <FiUserCheck /> : <FiUserX />}</button>
                      <button onClick={() => toggleVerify(user)} title="Mark account verified"><FiShield /></button>
                      <button onClick={() => resetTrust(user)} title="Reset trust score"><FiRefreshCw /></button>
                      <button onClick={() => deactivateUser(user)} title="Deactivate fake account"><FiEdit3 /></button>
                      <button onClick={() => removeUser(user)} title="Delete account"><FiTrash2 /></button>
                    </div>
                  </td>
                </tr>;
          }) : <tr><td colSpan="9">No users match the current filters.</td></tr>}
          </tbody>
        </table>
      </div>

      {selected && <div className={styles.userModalBackdrop} onClick={() => setSelectedId(null)}>
          <section className={styles.userModal} onClick={event => event.stopPropagation()}>
            <header>
              <div>
                <h2>{selected.name}</h2>
                <p>{selected.email}</p>
              </div>
              <button onClick={() => setSelectedId(null)}>Close</button>
            </header>

            <div className={styles.userProfileGrid}>
              <ProfileMetric label="Role" value={roleLabels[selected.role || 'user']} />
              <ProfileMetric label="Status" value={selected.status || 'active'} />
              <ProfileMetric label="Submitted reviews" value={reviewsFor(selected).length} />
              <ProfileMetric label="Flagged history" value={flaggedFor(selected).length} />
              <ProfileMetric label="Trust score" value={trustScore(selected)} />
              <ProfileMetric label="Verified" value={selected.verified ? 'Yes' : 'No'} />
              <ProfileMetric label="Created" value={formatDate(selected.createdAt)} />
              <ProfileMetric label="Last login" value={formatDate(selected.lastLoginAt)} />
            </div>

            <div className={styles.userModalActions}>
              <Button onClick={() => toggleSuspend(selected)}>{selected.status === 'suspended' ? 'Reactivate' : 'Suspend'}</Button>
              <Button variant="outline" onClick={() => toggleVerify(selected)}>{selected.verified ? 'Unverify' : 'Mark Verified'}</Button>
              <Button variant="ghost" onClick={() => resetTrust(selected)}>Reset Trust</Button>
              <Button variant="danger" onClick={() => removeUser(selected)}>Delete Fake</Button>
            </div>

            <div className={styles.userDetailColumns}>
              <DetailList title="Flagged-Review History" items={flaggedFor(selected).map(review => ({
            label: review.aiFlag,
            meta: `${review.businessId} - ${formatDate(review.createdAt)}`
          }))} empty="No flagged reviews." />
              <DetailList title="Saved Businesses" items={savedBusinessesFor(selected).map(business => ({
            label: business.name,
            meta: business.category
          }))} empty="No saved businesses." />
              <DetailList title="Recent Activity" items={recentActivityFor(selected)} empty="No recent activity." />
            </div>

            <div className={styles.notePanel}>
              <h3>Internal Admin Notes</h3>
              <NoteForm onAdd={text => addNote(selected, text)} />
              {(selected.notes || []).length ? selected.notes.map(note => <article key={note.id}>
                  <small>{note.by || 'Admin'} - {new Date(note.at).toLocaleString()}</small>
                  <p>{note.text}</p>
                </article>) : <p>No internal notes yet.</p>}
            </div>
          </section>
        </div>}
    </section>;
}
function ProfileMetric({
  label,
  value
}) {
  return <article><span>{label}</span><strong>{value}</strong></article>;
}
function DetailList({
  title,
  items,
  empty
}) {
  return <article>
      <h3>{title}</h3>
      {items.length ? items.map((item, index) => <div key={`${item.label}-${index}`}>
          <strong>{item.label}</strong>
          <small>{item.meta}</small>
        </div>) : <p>{empty}</p>}
    </article>;
}
function NoteForm({
  onAdd
}) {
  const [text, setText] = useState('');
  return <div className={styles.noteForm}>
      <input value={text} onChange={event => setText(event.target.value)} placeholder="Add an internal note" />
      <Button onClick={() => {
      if (!text.trim()) return;
      onAdd(text.trim());
      setText('');
    }}>Add Note</Button>
    </div>;
}
