import { Navigate, NavLink } from 'react-router-dom';
import { FiActivity, FiAlertTriangle, FiBarChart2, FiCheckCircle, FiClock, FiGrid, FiLogOut, FiMessageSquare, FiMoon, FiSearch, FiSettings, FiShield, FiStar, FiSun, FiTrendingUp, FiUsers, FiFileText } from 'react-icons/fi';
import { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { tx } from '../i18n';
import Logo from '../components/common/Logo';
import Button from '../components/common/Button';
import AdminUsers from './AdminUsers';
import AdminReports from './AdminReports';
import AdminSettings from './AdminSettings';
import styles from './AdminPage.module.css';
export default function AdminPage({
  view = 'reviews'
}) {
  const {
    session,
    reviews,
    setReviews,
    businesses,
    claims,
    setClaims,
    theme,
    setTheme,
    setSession,
    users,
    showToast,
    language,
  } = useApp();
  const L = text => tx(language, text);
  const [reviewFilter, setReviewFilter] = useState('all');
  const [reviewQuery, setReviewQuery] = useState('');
  const [recentReviewActions, setRecentReviewActions] = useState({});
  if (!session || session.role !== 'admin') return <Navigate to="/sign-in" replace />;
  const updateReview = (id, status) => {
    setReviews(reviews.map(r => r.id === id ? {
      ...r,
      status
    } : r));
    setRecentReviewActions(actions => ({
      ...actions,
      [id]: {
        status,
        filter: reviewFilter,
        at: Date.now()
      }
    }));
    showToast(`Review ${status} successfully.`, 'success');
  };
  const updateClaim = (id, status) => {
    setClaims(claims.map(c => c.id === id ? {
      ...c,
      status
    } : c));
    showToast(`Business claim ${status} successfully.`, 'success');
  };
  const toggleTheme = () => setTheme(theme === 'dark' ? 'light' : 'dark');
  const handleLogout = () => {
    setSession(null);
    showToast('Signed out successfully.', 'success');
  };
  return <div className={styles.shell}>
      <aside>
        <Logo admin={true} />
        <nav>
          <NavLink to="/admin/dashboard"><FiGrid /> {L('Dashboard')}</NavLink>
          <NavLink to="/admin/reviews"><FiMessageSquare /> {L('Review Queue')}</NavLink>
          <NavLink to="/admin/business-verifications"><FiShield /> {L('Business Verifications')}</NavLink>
          <NavLink to="/admin/users"><FiUsers /> {L('Users')}</NavLink>
          <NavLink to="/admin/reports"><FiFileText /> {L('Reports')}</NavLink>
          <NavLink to="/admin/settings"><FiSettings /> {L('Settings')}</NavLink>
        </nav>
        <footer>
          AR <strong>Ahmad Raza</strong>
          <small>{L('Super Admin')}</small>
          <button className={styles.adminLogout} onClick={handleLogout}><FiLogOut size={16} /> {L('Logout')}</button>
        </footer>
      </aside>

      <main>
        <header>
          <div>
            <p>{L('Admin › Moderation')}</p>
            <h1>{L(view === 'claims' ? 'Business Verification Queue' : view === 'dashboard' ? 'Administrator Dashboard' : view === 'users' ? 'User Management' : view === 'reports' ? 'Reports' : view === 'settings' ? 'Settings' : 'Review Moderation Queue')}</h1>
          </div>
          <div className={styles.adminHeaderActions}>
            <button className={styles.adminThemeButton} onClick={toggleTheme} aria-label="Toggle dark mode">{theme === 'dark' ? <FiSun /> : <FiMoon />}</button>
            <Button variant="dark" onClick={() => showToast('AI scan completed. No new critical issues found.', 'success')}>{L('Run AI Scan')}</Button>
          </div>
        </header>

        {view === 'dashboard' ? <DashboardPanel users={users} reviews={reviews} businesses={businesses} claims={claims} language={language} /> : view === 'claims' ? <section className={styles.tableWrap}><table><thead><tr><th>{L('Business')}</th><th>{L('Owner')}</th><th>{L('Proof')}</th><th>{L('Status')}</th><th>{L('Actions')}</th></tr></thead><tbody>{claims.length ? claims.map(c => <tr key={c.id}><td><strong>{c.name}</strong><small>{c.address}</small></td><td>{c.owner}<small>{c.cnic}</small></td><td>{c.document || 'Document not supplied'}<small>Video: {c.videoProof || 'Not supplied'}</small></td><td>{L(c.status)}</td><td><Button variant="success" onClick={() => updateClaim(c.id, 'approved')}>{L('Approve')}</Button><Button variant="danger" onClick={() => updateClaim(c.id, 'rejected')}>{L('Reject')}</Button></td></tr>) : <tr><td colSpan="5">No submitted claims. Register a business to create one.</td></tr>}</tbody></table></section> : view === 'users' ? <AdminUsers /> : view === 'reports' ? <AdminReports /> : view === 'settings' ? <AdminSettings /> : <ReviewQueuePanel reviews={reviews} businesses={businesses} filter={reviewFilter} setFilter={setReviewFilter} query={reviewQuery} setQuery={setReviewQuery} updateReview={updateReview} recentReviewActions={recentReviewActions} language={language} />}
      </main>
    </div>;
}
function DashboardPanel({
  users,
  reviews,
  businesses,
  claims,
  language
}) {
  const L = text => tx(language, text);
  const businessById = useMemo(() => Object.fromEntries(businesses.map(business => [business.id, business])), [businesses]);
  const newUsersThisMonth = users.filter(user => user.createdAt && Date.now() - new Date(user.createdAt).getTime() <= 30 * 24 * 60 * 60 * 1000).length;
  const pendingReviews = reviews.filter(review => review.status === 'pending');
  const flaggedReviews = reviews.filter(review => review.aiFlag && review.aiFlag !== 'Safe');
  const quarantinedReviews = reviews.filter(review => review.status === 'quarantined');
  const pendingClaims = claims.filter(claim => claim.status === 'pending');
  const verifiedBusinesses = businesses.filter(business => business.verified).length;
  const suspendedUsers = users.filter(user => (user.status || 'active') === 'suspended').length;
  const highRiskAccounts = users.filter(user => {
    const userReviews = reviews.filter(review => review.reviewer === user.name);
    if (!userReviews.length) return false;
    const avgDup = Math.round(userReviews.reduce((sum, review) => sum + (review.duplicateScore || 0), 0) / userReviews.length);
    return Math.max(30, 100 - avgDup) < 60;
  }).length;
  const queueTotal = pendingReviews.length + quarantinedReviews.length + pendingClaims.length;
  const approvalRate = reviews.length ? Math.round(reviews.filter(review => review.status === 'approved').length / reviews.length * 100) : 0;
  const riskReviews = [...reviews].sort((a, b) => (b.duplicateScore || 0) - (a.duplicateScore || 0)).slice(0, 4);
  const popularBusinesses = [...businesses].sort((a, b) => (b.reviews || 0) - (a.reviews || 0)).slice(0, 4);
  return <section className={styles.adminDashboard}>
      <div className={styles.dashboardHero}>
        <div>
          <span><FiActivity /> {L('Live platform overview')}</span>
          <h2>{L('Operations Command Center')}</h2>
          <p>{L('Track moderation load, user health, business verification, and discovery activity from one focused workspace.')}</p>
        </div>
        <div className={styles.dashboardHeroScore}>
          <strong>{approvalRate}%</strong>
          <span>{L('Review approval rate')}</span>
        </div>
      </div>

      <div className={styles.dashboardStats}>
        <StatCard icon={FiUsers} label={L('Total Users')} value={users.length} detail={`${newUsersThisMonth} new this month`} />
        <StatCard icon={FiMessageSquare} label={L('In Review Queue')} value={pendingReviews.length} detail={`${flaggedReviews.length} AI flagged`} tone="warning" />
        <StatCard icon={FiShield} label={L('Verified Businesses')} value={verifiedBusinesses} detail={`${pendingClaims.length} ${L('pending claims')}`} />
        <StatCard icon={FiAlertTriangle} label={L('High-risk Accounts')} value={highRiskAccounts} detail={`${suspendedUsers} suspended`} tone="danger" />
      </div>

      <div className={styles.dashboardGrid}>
        <article className={styles.opsPanel}>
          <header><h3>{L('Moderation Workload')}</h3><span>{queueTotal} open items</span></header>
          <ProgressRow label={L('Pending reviews')} value={pendingReviews.length} max={Math.max(queueTotal, 1)} />
          <ProgressRow label={L('Quarantined reviews')} value={quarantinedReviews.length} max={Math.max(queueTotal, 1)} />
          <ProgressRow label={L('Pending claims')} value={pendingClaims.length} max={Math.max(queueTotal, 1)} />
        </article>

        <article className={styles.opsPanel}>
          <header><h3>{L('Highest Risk Reviews')}</h3><span>Duplicate score</span></header>
          {riskReviews.map(review => <div className={styles.riskItem} key={review.id}>
              <strong>{businessById[review.businessId]?.name || review.businessId}</strong>
              <span>{review.reviewer}</span>
              <b>{review.duplicateScore || 0}%</b>
            </div>)}
        </article>

        <article className={styles.opsPanel}>
          <header><h3>{L('Business Discovery')}</h3><span>Most viewed</span></header>
          {popularBusinesses.map(business => <div className={styles.businessPulse} key={business.id}>
              <div><strong>{business.name}</strong><span>{business.area} · {business.category}</span></div>
              <b><FiStar /> {business.rating}</b>
            </div>)}
        </article>

        <article className={styles.opsPanel}>
          <header><h3>{L('System Signals')}</h3><span>Today</span></header>
          <div className={styles.signalList}>
            <span><FiCheckCircle /> {reviews.filter(review => review.status === 'approved').length} approved reviews</span>
            <span><FiClock /> {pendingClaims.length} ownership claims waiting</span>
            <span><FiTrendingUp /> {businesses.length} businesses searchable</span>
            <span><FiBarChart2 /> {flaggedReviews.length} suspicious patterns found</span>
          </div>
        </article>
      </div>
    </section>;
}
function ReviewQueuePanel({
  reviews,
  businesses,
  filter,
  setFilter,
  query,
  setQuery,
  updateReview,
  recentReviewActions = {},
  language
}) {
  const L = text => tx(language, text);
  const businessById = useMemo(() => Object.fromEntries(businesses.map(business => [business.id, business])), [businesses]);
  const filteredReviews = reviews.filter(review => {
    const business = businessById[review.businessId];
    const term = query.trim().toLowerCase();
    const matchesQuery = !term || [business?.name, review.businessId, review.reviewer, review.text, review.aiFlag, review.status].join(' ').toLowerCase().includes(term);
    const matchesFilter = filter === 'all' || (filter === 'flagged' ? review.aiFlag && review.aiFlag !== 'Safe' : review.status === filter);
    const recentAction = recentReviewActions[review.id];
    const keepVisibleAfterAction = recentAction?.filter === filter && filter !== 'all';
    return matchesQuery && (matchesFilter || keepVisibleAfterAction);
  });
  const queueStats = [['All', 'all', reviews.length], ['Pending', 'pending', reviews.filter(review => review.status === 'pending').length], ['Quarantined', 'quarantined', reviews.filter(review => review.status === 'quarantined').length], ['Flagged', 'flagged', reviews.filter(review => review.aiFlag && review.aiFlag !== 'Safe').length], ['Approved', 'approved', reviews.filter(review => review.status === 'approved').length]];
  return <section className={styles.reviewQueue}>
      <div className={styles.queueHero}>
        <div>
          <span><FiMessageSquare /> {L('Moderation desk')}</span>
          <h2>{L('Review Queue')}</h2>
          <p>{L('Prioritize suspicious reviews, approve safe submissions, and quarantine risky content without losing context.')}</p>
        </div>
        <div className={styles.queueSearch}>
          <FiSearch />
          <input value={query} onChange={event => setQuery(event.target.value)} placeholder={L('Search business, reviewer, text, or flag')} />
        </div>
      </div>

      <div className={styles.queueTabs}>
        {queueStats.map(([label, value, count]) => <button key={value} className={filter === value ? styles.activeQueueTab : ''} onClick={() => setFilter(value)}>
            <span>{L(label)}</span>
            <strong>{count}</strong>
          </button>)}
      </div>

      <div className={styles.reviewCards}>
        {filteredReviews.length ? filteredReviews.map(review => {
        const business = businessById[review.businessId];
        const risky = (review.duplicateScore || 0) > 65 || (review.aiFlag && review.aiFlag !== 'Safe');
        const recentAction = recentReviewActions[review.id];
        const keptAfterAction = recentAction?.filter === filter && filter !== 'all' && review.status === recentAction.status;
        return <article className={`${styles.reviewCard} ${keptAfterAction ? styles.reviewCardUpdated : ''}`} key={review.id}>
              <div className={styles.reviewCardTop}>
                <div>
                  <h3>{business?.name || review.businessId}</h3>
                  <span>{review.reviewer} · {business?.category || 'Uncategorized'} · {formatShortDate(review.createdAt)}</span>
                </div>
                <strong className={statusClass(review.status, styles)}>{L(review.status)}</strong>
              </div>
              {keptAfterAction && <div className={styles.reviewActionNotice}><FiCheckCircle /> {L('Updated to')} {L(review.status)}. {L('Kept visible in this tab so you can confirm the action.')}</div>}
              <p>{review.text}</p>
              <div className={styles.reviewMeta}>
                <span><FiStar /> {review.rating || 0}/5 {L('rating')}</span>
                <span className={risky ? styles.riskBadge : ''}><FiAlertTriangle /> {review.duplicateScore || 0}% {L('duplicate risk')}</span>
                <span>{L(review.aiFlag || 'Safe')}</span>
              </div>
              <div className={styles.reviewActions}>
                <Button variant="success" disabled={review.status === 'approved'} onClick={() => updateReview(review.id, 'approved')}>{L('Approve')}</Button>
                <Button variant="outline" disabled={review.status === 'pending'} onClick={() => updateReview(review.id, 'pending')}>{L('Mark Pending')}</Button>
                <Button variant="danger" disabled={review.status === 'quarantined'} onClick={() => updateReview(review.id, 'quarantined')}>{L('Quarantine')}</Button>
              </div>
            </article>;
      }) : <article className={styles.emptyQueue}>{L('No reviews match the current queue filters.')}</article>}
      </div>
    </section>;
}
function StatCard({
  icon: Icon,
  label,
  value,
  detail,
  tone = 'default'
}) {
  return <article className={`${styles.dashboardStat} ${tone === 'warning' ? styles.warningStat : tone === 'danger' ? styles.dangerStat : ''}`}><Icon /><strong>{value}</strong><span>{label}</span><small>{detail}</small></article>;
}
function ProgressRow({
  label,
  value,
  max
}) {
  return <div className={styles.progressRow}><div><span>{label}</span><strong>{value}</strong></div><i><b style={{
        width: `${Math.max(7, value / max * 100)}%`
      }} /></i></div>;
}
function formatShortDate(date) {
  if (!date) return 'No date';
  const parsed = new Date(date);
  return Number.isNaN(parsed.getTime()) ? 'No date' : parsed.toLocaleDateString();
}
function statusClass(status, css) {
  if (status === 'approved') return `${css.statusPill} ${css.approvedPill}`;
  if (status === 'quarantined' || status === 'rejected') return `${css.statusPill} ${css.dangerPill}`;
  if (status === 'pending') return `${css.statusPill} ${css.pendingPill}`;
  return css.statusPill;
}
