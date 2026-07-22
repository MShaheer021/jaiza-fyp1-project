import { useCallback, useMemo, useState } from 'react';
import { FiBarChart2, FiCalendar, FiDownload, FiEye, FiFileText, FiFilter, FiPrinter } from 'react-icons/fi';
import { useApp } from '../context/AppContext';
import Button from '../components/common/Button';
import { tx } from '../i18n';
import styles from './AdminPage.module.css';
const systemSearches = [{
  id: 's1',
  query: 'restaurant gulberg',
  category: 'Food',
  city: 'Lahore',
  location: 'Gulberg III',
  radius: '1 km',
  searches: 148
}, {
  id: 's2',
  query: 'salon near me',
  category: 'Beauty & Spas',
  city: 'Lahore',
  location: 'Gulberg II',
  radius: '2 km',
  searches: 94
}, {
  id: 's3',
  query: 'electrician',
  category: 'Home Services',
  city: 'Lahore',
  location: 'Garden Town',
  radius: '3 km',
  searches: 83
}, {
  id: 's4',
  query: 'home tutor dha',
  category: 'Education',
  city: 'Lahore',
  location: 'DHA Phase 4',
  radius: '5 km',
  searches: 71
}, {
  id: 's5',
  query: 'plumber model town',
  category: 'Home Services',
  city: 'Lahore',
  location: 'Model Town',
  radius: '2 km',
  searches: 66
}];
const getCity = item => item.city || (item.address || '').split(',').pop()?.trim() || 'Lahore';
const inRange = (dateStr, startDate, endDate) => {
  if (!dateStr) return true;
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return true;
  const value = date.toISOString().split('T')[0];
  return value >= startDate && value <= endDate;
};
const countBy = (items, getter) => items.reduce((acc, item) => {
  const key = getter(item) || 'Unspecified';
  acc[key] = (acc[key] || 0) + 1;
  return acc;
}, {});
const topEntries = (object, limit = 5) => Object.entries(object).map(([label, value]) => ({
  label,
  value
})).sort((a, b) => b.value - a.value).slice(0, limit);
const escapeCsv = value => `"${String(value ?? '').replace(/"/g, '""')}"`;
export default function AdminReports() {
  const {
    users,
    reviews,
    businesses,
    claims,
    showToast,
    language
  } = useApp();
  const L = text => tx(language, text);
  const [startDate, setStartDate] = useState(() => {
    const d = new Date();
    d.setMonth(d.getMonth() - 1);
    return d.toISOString().split('T')[0];
  });
  const [endDate, setEndDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [cityFilter, setCityFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [detail, setDetail] = useState(null);
  const businessById = useMemo(() => Object.fromEntries(businesses.map(b => [b.id, b])), [businesses]);
  const cities = useMemo(() => Array.from(new Set([...businesses.map(getCity), ...claims.map(getCity), ...users.map(u => u.city || 'Lahore')])).sort(), [businesses, claims, users]);
  const categories = useMemo(() => Array.from(new Set([...businesses.map(b => b.category).filter(Boolean), ...systemSearches.map(s => s.category)])).sort(), [businesses]);
  const matchesFilters = useCallback((item, kind) => {
    const itemCity = kind === 'review' ? getCity(businessById[item.businessId] || {}) : getCity(item);
    const itemCategory = kind === 'review' ? businessById[item.businessId]?.category : item.category;
    const itemStatus = kind === 'business' ? item.verified ? 'verified' : 'unverified' : item.status || 'active';
    if (cityFilter !== 'all' && itemCity !== cityFilter) return false;
    if (categoryFilter !== 'all' && itemCategory !== categoryFilter) return false;
    if (statusFilter !== 'all' && itemStatus !== statusFilter) return false;
    return true;
  }, [businessById, cityFilter, categoryFilter, statusFilter]);
  const filteredUsers = useMemo(() => users.filter(u => inRange(u.createdAt, startDate, endDate) && matchesFilters(u, 'user')), [users, startDate, endDate, matchesFilters]);
  const filteredReviews = useMemo(() => reviews.filter(r => inRange(r.createdAt, startDate, endDate) && matchesFilters(r, 'review')), [reviews, startDate, endDate, matchesFilters]);
  const filteredBusinesses = useMemo(() => businesses.filter(b => matchesFilters(b, 'business')), [businesses, matchesFilters]);
  const filteredClaims = useMemo(() => claims.filter(c => inRange(c.submittedAt, startDate, endDate) && matchesFilters(c, 'claim')), [claims, startDate, endDate, matchesFilters]);
  const filteredSearches = useMemo(() => systemSearches.filter(s => (cityFilter === 'all' || s.city === cityFilter) && (categoryFilter === 'all' || s.category === categoryFilter)), [cityFilter, categoryFilter]);
  const userStats = useMemo(() => {
    const monthCounts = countBy(filteredUsers, u => (u.createdAt || '2026-07-01').slice(0, 7));
    const roleCounts = countBy(filteredUsers, u => u.role || 'user');
    const topReviewers = users.map(u => ({
      name: u.name,
      role: u.role || 'user',
      reviews: reviews.filter(r => r.reviewer === u.name).length
    })).sort((a, b) => b.reviews - a.reviews).slice(0, 5);
    return {
      newUsers: filteredUsers.length,
      activeUsers: filteredUsers.filter(u => (u.status || 'active') === 'active').length,
      suspended: filteredUsers.filter(u => u.status === 'suspended').length,
      roleCounts: topEntries(roleCounts),
      monthCounts: topEntries(monthCounts, 6),
      topReviewers
    };
  }, [filteredUsers, users, reviews]);
  const reviewStats = useMemo(() => {
    const byCategory = countBy(filteredReviews, r => businessById[r.businessId]?.category);
    const byBusiness = countBy(filteredReviews, r => businessById[r.businessId]?.name || r.businessId);
    const average = filteredReviews.length ? (filteredReviews.reduce((sum, r) => sum + (r.rating || 0), 0) / filteredReviews.length).toFixed(1) : '0.0';
    return {
      total: filteredReviews.length,
      approved: filteredReviews.filter(r => r.status === 'approved').length,
      pending: filteredReviews.filter(r => r.status === 'pending').length,
      quarantined: filteredReviews.filter(r => r.status === 'quarantined').length,
      rejected: filteredReviews.filter(r => r.status === 'rejected').length,
      aiFlagged: filteredReviews.filter(r => r.aiFlag && r.aiFlag !== 'Safe').length,
      duplicates: filteredReviews.filter(r => (r.duplicateScore || 0) > 70).length,
      average,
      byCategory: topEntries(byCategory),
      topBusinesses: topEntries(byBusiness)
    };
  }, [filteredReviews, businessById]);
  const businessStats = useMemo(() => {
    const byCategory = countBy(filteredBusinesses, b => b.category);
    const byArea = countBy(filteredBusinesses, b => b.area || getCity(b));
    const complaintCounts = filteredBusinesses.map(b => ({
      name: b.name,
      value: reviews.filter(r => r.businessId === b.id && (r.rating || 0) <= 2).length
    })).sort((a, b) => b.value - a.value).slice(0, 5);
    return {
      total: filteredBusinesses.length,
      verified: filteredBusinesses.filter(b => b.verified).length,
      pendingClaims: filteredClaims.filter(c => c.status === 'pending').length,
      rejectedClaims: filteredClaims.filter(c => c.status === 'rejected').length,
      byCategory: topEntries(byCategory),
      byArea: topEntries(byArea),
      mostViewed: [...filteredBusinesses].sort((a, b) => (b.reviews || 0) - (a.reviews || 0)).slice(0, 5),
      topRated: [...filteredBusinesses].sort((a, b) => (b.rating || 0) - (a.rating || 0)).slice(0, 5),
      complaints: complaintCounts
    };
  }, [filteredBusinesses, filteredClaims, reviews]);
  const systemStats = useMemo(() => {
    const totalSearches = filteredSearches.reduce((sum, item) => sum + item.searches, 0);
    const pendingReviewAges = filteredReviews.filter(r => r.status === 'pending' && r.createdAt).map(r => Math.max(1, Math.round((Date.now() - new Date(r.createdAt).getTime()) / 3600000)));
    const pendingClaimAges = filteredClaims.filter(c => c.status === 'pending' && c.submittedAt).map(c => Math.max(1, Math.round((Date.now() - new Date(c.submittedAt).getTime()) / 3600000)));
    return {
      moderationWorkload: filteredReviews.filter(r => ['pending', 'quarantined'].includes(r.status)).length,
      avgClaimTime: pendingClaimAges.length ? Math.round(pendingClaimAges.reduce((a, b) => a + b, 0) / pendingClaimAges.length) : 0,
      avgReviewTime: pendingReviewAges.length ? Math.round(pendingReviewAges.reduce((a, b) => a + b, 0) / pendingReviewAges.length) : 0,
      totalSearches,
      categories: topEntries(countBy(filteredSearches, s => s.category)),
      radius: topEntries(countBy(filteredSearches, s => s.radius)),
      locations: topEntries(countBy(filteredSearches, s => s.location))
    };
  }, [filteredReviews, filteredClaims, filteredSearches]);
  const reportRows = [['New user registrations', userStats.newUsers], ['Active users', userStats.activeUsers], ['User growth by month', userStats.monthCounts.map(m => `${m.label}: ${m.value}`).join('; ')], ['Users by role', userStats.roleCounts.map(r => `${r.label}: ${r.value}`).join('; ')], ['Suspended accounts', userStats.suspended], ['Most active reviewers', userStats.topReviewers.map(r => `${r.name}: ${r.reviews}`).join('; ')], ['Total reviews', reviewStats.total], ['Approved reviews', reviewStats.approved], ['Pending reviews', reviewStats.pending], ['Quarantined reviews', reviewStats.quarantined], ['Rejected reviews', reviewStats.rejected], ['Reviews flagged by AI', reviewStats.aiFlagged], ['Duplicate reviews detected', reviewStats.duplicates], ['Average review rating', reviewStats.average], ['Total listed businesses', businessStats.total], ['Verified businesses', businessStats.verified], ['Pending business claims', businessStats.pendingClaims], ['Rejected claims', businessStats.rejectedClaims], ['Moderation workload', systemStats.moderationWorkload], ['Average claim approval time', `${systemStats.avgClaimTime}h`], ['Average review decision time', `${systemStats.avgReviewTime}h`], ['Search activity', systemStats.totalSearches]];
  const exportCSV = () => {
    const rows = [['Jaiza Admin Reports', `${startDate} to ${endDate}`], ['City', cityFilter], ['Category', categoryFilter], ['Status', statusFilter], [], ['Metric', 'Value'], ...reportRows];
    const blob = new Blob([rows.map(row => row.map(escapeCsv).join(',')).join('\n')], {
      type: 'text/csv'
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `jaiza-admin-reports-${Date.now()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    showToast('CSV report exported successfully.', 'success');
  };
  const downloadSummary = () => {
    const content = [
      'Jaiza Simple Report Summary',
      `${startDate} to ${endDate}`,
      `City: ${cityFilter}`,
      `Category: ${categoryFilter}`,
      `Status: ${statusFilter}`,
      '',
      ...reportRows.map(([label, value]) => `${label}: ${value}`),
    ].join('\n');
    const blob = new Blob([content], {
      type: 'text/plain'
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `jaiza-simple-report-${Date.now()}.txt`;
    link.click();
    URL.revokeObjectURL(url);
    showToast('Simple report summary downloaded.', 'success');
  };
  const openDetails = (title, columns, rows) => {
    setDetail({
      title,
      columns,
      rows
    });
    showToast(`${title} opened.`, 'success');
  };
  return <section className={styles.reportsPage}>
      <div className={styles.reportIntro}>
        <div>
          <p><FiBarChart2 /> {L('Platform activity, moderation performance, and business discovery statistics.')}</p>
          <h2>{L('Reports')}</h2>
        </div>
        <div className={styles.reportActions}>
          <Button variant="success" onClick={exportCSV}><FiDownload /> {L('Export CSV')}</Button>
          <Button variant="outline" onClick={() => { window.print(); showToast('Print dialog opened.', 'success'); }}><FiPrinter /> {L('Print')}</Button>
          <Button variant="ghost" onClick={downloadSummary}><FiFileText /> {L('Summary')}</Button>
        </div>
      </div>

      <div className={styles.reportFilters}>
        <label><FiCalendar /> {L('Start date')}<input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} /></label>
        <label><FiCalendar /> {L('End date')}<input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} /></label>
        <label><FiFilter /> {L('City')}<select value={cityFilter} onChange={e => setCityFilter(e.target.value)}><option value="all">{L('All cities')}</option>{cities.map(city => <option key={city}>{city}</option>)}</select></label>
        <label>{L('Category')}<select value={categoryFilter} onChange={e => setCategoryFilter(e.target.value)}><option value="all">{L('All categories')}</option>{categories.map(category => <option key={category}>{category}</option>)}</select></label>
        <label>{L('Status')}<select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
          {['all', 'active', 'suspended', 'approved', 'pending', 'quarantined', 'rejected', 'verified', 'unverified'].map(status => <option value={status} key={status}>{L(status)}</option>)}
        </select></label>
      </div>

      <ReportSection title="User Reports" cards={[['New Registrations', userStats.newUsers], ['Active Users', userStats.activeUsers], ['Suspended Accounts', userStats.suspended], ['Most Active Reviewers', userStats.topReviewers.filter(r => r.reviews > 0).length]]} onDetails={() => openDetails('User Records', ['Name', 'Email', 'Role', 'Status', 'City'], filteredUsers.map(u => [u.name, u.email, u.role || 'user', u.status || 'active', u.city || 'Lahore']))}>
        <BarList title="User Growth by Month" items={userStats.monthCounts} />
        <BarList title="Users by Role" items={userStats.roleCounts} />
        <SimpleList title="Most Active Reviewers" items={userStats.topReviewers.map(r => ({
        label: r.name,
        value: `${r.reviews} reviews`
      }))} />
      </ReportSection>

      <ReportSection title="Review Reports" cards={[['Total Reviews', reviewStats.total], ['Approved', reviewStats.approved], ['Pending', reviewStats.pending], ['Quarantined', reviewStats.quarantined], ['Rejected', reviewStats.rejected], ['AI Flagged', reviewStats.aiFlagged], ['Duplicates', reviewStats.duplicates], ['Avg Rating', reviewStats.average]]} onDetails={() => openDetails('Review Records', ['Business', 'Reviewer', 'Rating', 'AI Flag', 'Status'], filteredReviews.map(r => [businessById[r.businessId]?.name || r.businessId, r.reviewer, r.rating, r.aiFlag, r.status]))}>
        <BarList title="Reviews by Category" items={reviewStats.byCategory} />
        <BarList title="Most Reviewed Businesses" items={reviewStats.topBusinesses} />
      </ReportSection>

      <ReportSection title="Business Reports" cards={[['Total Listed', businessStats.total], ['Verified Businesses', businessStats.verified], ['Pending Claims', businessStats.pendingClaims], ['Rejected Claims', businessStats.rejectedClaims]]} onDetails={() => openDetails('Business Records', ['Business', 'Category', 'Area', 'Rating', 'Verified'], filteredBusinesses.map(b => [b.name, b.category, b.area || getCity(b), b.rating, b.verified ? 'yes' : 'no']))}>
        <BarList title="Businesses by Category" items={businessStats.byCategory} />
        <BarList title="Businesses by City or Area" items={businessStats.byArea} />
        <SimpleList title="Most Viewed Businesses" items={businessStats.mostViewed.map(b => ({
        label: b.name,
        value: `${b.reviews || 0} views`
      }))} />
        <SimpleList title="Highest-Rated Businesses" items={businessStats.topRated.map(b => ({
        label: b.name,
        value: `${b.rating || 0} rating`
      }))} />
        <SimpleList title="Businesses with Most Complaints" items={businessStats.complaints.map(b => ({
        label: b.name,
        value: `${b.value} complaints`
      }))} />
      </ReportSection>

      <ReportSection title="System Reports" cards={[['Moderation Workload', systemStats.moderationWorkload], ['Avg Claim Approval', `${systemStats.avgClaimTime}h`], ['Avg Review Decision', `${systemStats.avgReviewTime}h`], ['Search Activity', systemStats.totalSearches.toLocaleString()]]} onDetails={() => openDetails('Search Activity Records', ['Query', 'Category', 'Location', 'Radius', 'Searches'], filteredSearches.map(s => [s.query, s.category, s.location, s.radius, s.searches]))}>
        <BarList title="Most Searched Categories" items={systemStats.categories} />
        <BarList title="Most Selected Radius" items={systemStats.radius} />
        <BarList title="Frequently Searched Locations" items={systemStats.locations} />
      </ReportSection>

      {detail && <section className={styles.detailPanel}>
          <div>
            <h2>{detail.title}</h2>
            <button onClick={() => setDetail(null)}>Close</button>
          </div>
          <div className={styles.tableWrap}>
            <table>
              <thead><tr>{detail.columns.map(column => <th key={column}>{column}</th>)}</tr></thead>
              <tbody>
                {detail.rows.length ? detail.rows.map((row, index) => <tr key={index}>{row.map((cell, cellIndex) => <td key={cellIndex}>{cell}</td>)}</tr>) : <tr><td colSpan={detail.columns.length}>No records match the current filters.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>}
    </section>;
}
function ReportSection({
  title,
  cards,
  children,
  onDetails
}) {
  return <section className={styles.reportSection}>
      <div className={styles.reportSectionHeader}>
        <h2>{title}</h2>
        <Button variant="outline" onClick={onDetails}><FiEye /> View Records</Button>
      </div>
      <div className={styles.reportCards}>
        {cards.map(([label, value]) => <article key={label}>
            <strong>{value}</strong>
            <span>{label}</span>
          </article>)}
      </div>
      <div className={styles.reportGrid}>{children}</div>
    </section>;
}
function BarList({
  title,
  items
}) {
  const max = Math.max(...items.map(item => Number(item.value) || 0), 1);
  return <article className={styles.reportPanel}>
      <h3>{title}</h3>
      {items.length ? items.map(item => <div className={styles.barRow} key={item.label}>
          <div><span>{item.label}</span><strong>{item.value}</strong></div>
          <i><b style={{
          width: `${Math.max(8, (Number(item.value) || 0) / max * 100)}%`
        }} /></i>
        </div>) : <p>No data for the current filters.</p>}
    </article>;
}
function SimpleList({
  title,
  items
}) {
  return <article className={styles.reportPanel}>
      <h3>{title}</h3>
      {items.length ? items.map(item => <div className={styles.simpleReportRow} key={item.label}>
          <span>{item.label}</span>
          <strong>{item.value}</strong>
        </div>) : <p>No data for the current filters.</p>}
    </article>;
}
