import React, { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { useParams, Link } from 'react-router-dom';

export default function PropertyPage() {
  const { name } = useParams();
  const decodedName = useMemo(() => decodeURIComponent(name), [name]);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    async function fetchData() {
      setLoading(true);
      setError(null);
      try {
        const res = await axios.get(`/api/reviews/hostaway?listingName=${encodeURIComponent(decodedName)}&approved=true`);
        if (!cancelled) setData(res.data);
      } catch (e) {
        if (!cancelled) setError(e);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    fetchData();
    return () => { cancelled = true; };
  }, [decodedName]);

  const listing = data?.listings?.[0];

  return (
    <div className="container">
      <div style={{ marginBottom: 12 }}>
        <Link to="/">← Back to dashboard</Link>
      </div>
      {loading && <div>Loading...</div>}
      {error && <div>Error loading property</div>}
      {listing && (
        <div>
          <h2 style={{ marginTop: 0 }}>{listing.listingName}</h2>
          <div className="subtle" style={{ marginBottom: 12 }}>
            {listing.stats.totalReviews} approved reviews
            {typeof listing.stats.avgRating === 'number' ? ` • avg ${listing.stats.avgRating.toFixed(2)}` : ''}
          </div>
          <div className="grid">
            {listing.reviews.map((r) => (
              <div key={r.id} className="card">
                <div className="review-top">
                  <div>
                    <strong>{r.guestName || 'Guest'}</strong> {r.rating !== null ? <span className="pill">{r.rating}</span> : ''}
                    <div className="review-meta">{r.submittedAt?.slice(0, 10)}</div>
                  </div>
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
      )}
      {!loading && !error && !listing && <div>No approved reviews yet.</div>}
    </div>
  );
}


