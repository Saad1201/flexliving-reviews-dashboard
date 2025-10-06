import React, { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';

function useHostawayReviews(query) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    async function fetchData() {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams(query).toString();
        const res = await axios.get(`/api/reviews/hostaway${params ? `?${params}` : ''}`);
        if (!cancelled) setData(res.data);
      } catch (e) {
        if (!cancelled) setError(e);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    fetchData();
    return () => { cancelled = true; };
  }, [JSON.stringify(query)]);

  return { data, loading, error };
}

export default function DashboardPage() {
  const [filters, setFilters] = useState({ ratingMin: '', ratingMax: '', type: '', approved: '', search: '', sort: 'recent', startDate: '', endDate: '', category: '', categoryMin: '' });
  const query = useMemo(() => {
    const q = {};
    if (filters.ratingMin) q.ratingMin = filters.ratingMin;
    if (filters.ratingMax) q.ratingMax = filters.ratingMax;
    if (filters.type) q.type = filters.type;
    if (filters.approved) q.approved = filters.approved;
    if (filters.startDate) q.startDate = filters.startDate;
    if (filters.endDate) q.endDate = filters.endDate;
    if (filters.category) q.category = filters.category;
    if (filters.categoryMin) q.categoryMin = filters.categoryMin;
    return q;
  }, [filters]);

  const { data, loading, error } = useHostawayReviews(query);

  const categories = useMemo(() => {
    if (!data) return [];
    const set = new Set();
    data.listings.forEach((l) => l.reviews.forEach((r) => {
      if (r.categories) Object.keys(r.categories).forEach((k) => set.add(k));
    }));
    return Array.from(set);
  }, [data]);

  async function approve(id, value) {
    try {
      if (value) await axios.post(`/api/reviews/approve/${id}`);
      else await axios.post(`/api/reviews/unapprove/${id}`);
      // force refresh by toggling a noop filter
      setFilters((f) => ({ ...f }));
    } catch (e) {
      // noop, could add toast
    }
  }

  const filteredBySearch = useMemo(() => {
    if (!data || !filters.search) return data;
    const term = filters.search.toLowerCase();
    const clone = { ...data, listings: data.listings.map((l) => ({ ...l })) };
    clone.listings = clone.listings.map((l) => ({
      ...l,
      reviews: l.reviews.filter((r) => {
        return (
          (r.publicReview && r.publicReview.toLowerCase().includes(term)) ||
          (r.guestName && r.guestName.toLowerCase().includes(term)) ||
          (l.listingName && l.listingName.toLowerCase().includes(term))
        );
      })
    }));
    return clone;
  }, [data, filters.search]);

  const dataToShow = useMemo(() => {
    const base = filteredBySearch || data;
    if (!base) return base;
    if (filters.sort === 'rating-desc') {
      return { ...base, listings: base.listings.map((l) => ({ ...l, reviews: [...l.reviews].sort((a,b) => (b.rating ?? -Infinity) - (a.rating ?? -Infinity)) })) };
    }
    if (filters.sort === 'rating-asc') {
      return { ...base, listings: base.listings.map((l) => ({ ...l, reviews: [...l.reviews].sort((a,b) => (a.rating ?? Infinity) - (b.rating ?? Infinity)) })) };
    }
    // recent
    return { ...base, listings: base.listings.map((l) => ({ ...l, reviews: [...l.reviews].sort((a,b) => new Date(b.submittedAt || 0) - new Date(a.submittedAt || 0)) })) };
  }, [filteredBySearch, data, filters.sort]);

  return (
    <div className="container">
      <h2 style={{ marginTop: 0 }}>Reviews Dashboard</h2>
      {dataToShow && (
        <div className="grid responsive" style={{ margin: '12px 0 16px' }}>
          <div className="card">
            <div className="subtle">Total Reviews</div>
            <div style={{ fontSize: 28, fontWeight: 700 }}>{dataToShow.totalReviews}</div>
          </div>
          <div className="card">
            <div className="subtle">Average Rating</div>
            <div style={{ fontSize: 28, fontWeight: 700 }}>
              {(() => {
                const all = dataToShow.listings.flatMap((l) => l.reviews.map((r) => r.rating).filter((v) => typeof v === 'number'));
                if (!all.length) return '—';
                const avg = all.reduce((a,b) => a+b, 0) / all.length;
                return avg.toFixed(2);
              })()}
            </div>
          </div>
          <div className="card">
            <div className="subtle">Approved</div>
            <div style={{ fontSize: 28, fontWeight: 700 }}>
              {(() => {
                const all = dataToShow.listings.flatMap((l) => l.reviews);
                if (!all.length) return '—';
                const approved = all.filter((r) => r.approved).length;
                const pct = Math.round((approved / all.length) * 100);
                return `${approved} (${pct}%)`;
              })()}
            </div>
          </div>
        </div>
      )}
      <div className="toolbar">
        <input className="input" placeholder="Search by text, guest, listing" value={filters.search} onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))} style={{ flex: 1, minWidth: 220 }} />
        <input className="input" placeholder="Min rating" value={filters.ratingMin} onChange={(e) => setFilters((f) => ({ ...f, ratingMin: e.target.value }))} />
        <input className="input" placeholder="Max rating" value={filters.ratingMax} onChange={(e) => setFilters((f) => ({ ...f, ratingMax: e.target.value }))} />
        <select className="select" value={filters.type} onChange={(e) => setFilters((f) => ({ ...f, type: e.target.value }))}>
          <option value="">All types</option>
          <option value="guest-to-host">guest-to-host</option>
          <option value="host-to-guest">host-to-guest</option>
        </select>
        <select className="select" value={filters.approved} onChange={(e) => setFilters((f) => ({ ...f, approved: e.target.value }))}>
          <option value="">All</option>
          <option value="true">Approved</option>
          <option value="false">Not Approved</option>
        </select>
        <input className="input" type="date" value={filters.startDate} onChange={(e) => setFilters((f) => ({ ...f, startDate: e.target.value }))} />
        <input className="input" type="date" value={filters.endDate} onChange={(e) => setFilters((f) => ({ ...f, endDate: e.target.value }))} />
        <select className="select" value={filters.category} onChange={(e) => setFilters((f) => ({ ...f, category: e.target.value }))}>
          <option value="">Any category</option>
          {categories.map((c) => (<option key={c} value={c}>{c}</option>))}
        </select>
        <input className="input" placeholder="Category min" value={filters.categoryMin} onChange={(e) => setFilters((f) => ({ ...f, categoryMin: e.target.value }))} />
        <select className="select" value={filters.sort} onChange={(e) => setFilters((f) => ({ ...f, sort: e.target.value }))}>
          <option value="recent">Most recent</option>
          <option value="rating-desc">Rating: High to Low</option>
          <option value="rating-asc">Rating: Low to High</option>
        </select>
      </div>

      {loading && <div style={{ marginTop: 12 }}>Loading...</div>}
      {error && <div style={{ marginTop: 12 }}>Error loading reviews</div>}

      {dataToShow && (
        <div className="grid responsive" style={{ marginTop: 16 }}>
          {dataToShow.listings.map((listing) => (
            <div key={listing.listingName} className="card">
              <div className="card-header">
                <div>
                  <h3 style={{ margin: 0 }}>{listing.listingName}</h3>
                  <div className="subtle">
                    {listing.stats.totalReviews} reviews{typeof listing.stats.avgRating === 'number' ? ` • avg ${listing.stats.avgRating.toFixed(2)}` : ''}
                  </div>
                </div>
                <Link to={`/property/${encodeURIComponent(listing.listingName)}`}>Open property</Link>
              </div>
              <div className="reviews" style={{ marginTop: 12 }}>
                {listing.reviews.map((r) => (
                  <div key={r.id} className="review">
                    <div className="review-top">
                      <div>
                        <strong>{r.guestName || 'Guest'}</strong> {r.rating !== null ? <span className="pill">{r.rating}</span> : ''}
                        <div className="review-meta">{r.submittedAt?.slice(0, 10)}</div>
                      </div>
                      <label style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                        <input type="checkbox" checked={r.approved} onChange={(e) => approve(r.id, e.target.checked)} /> Approved
                      </label>
                    </div>
                    {r.publicReview && <div style={{ marginTop: 6 }}>{r.publicReview}</div>}
                    {r.categories && (
                      <div style={{ marginTop: 6, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        {Object.entries(r.categories).map(([k, v]) => (
                          <span key={k} className="chip">
                            {k}: {v}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}


