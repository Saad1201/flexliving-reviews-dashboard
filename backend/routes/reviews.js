const express = require('express');
const path = require('path');
const fs = require('fs');

const router = express.Router();

// Simple in-memory store for approvals (can be replaced later)
const approvedReviewIds = new Set();

function readMockHostawayData() {
  const dataPath = path.join(__dirname, '..', 'data', 'hostawayReviews.json');
  const raw = fs.readFileSync(dataPath, 'utf8');
  const parsed = JSON.parse(raw);
  return parsed;
}

function toIsoString(dateLike) {
  // Hostaway example: "2020-08-21 22:45:14" -> ISO
  if (!dateLike) return null;
  const replaced = String(dateLike).replace(' ', 'T') + 'Z';
  const d = new Date(replaced);
  return isNaN(d.getTime()) ? null : d.toISOString();
}

function normalizeHostawayResponse(apiResponse) {
  // Expected structure similar to provided example
  const items = Array.isArray(apiResponse?.result) ? apiResponse.result : [];
  const channel = 'hostaway';

  const listingsByName = new Map();

  const normalizedReviews = items.map((r) => {
    const categories = Array.isArray(r.reviewCategory)
      ? r.reviewCategory.reduce((acc, c) => {
          if (c && c.category) acc[c.category] = c.rating ?? null;
          return acc;
        }, {})
      : {};

    const normalized = {
      id: r.id,
      type: r.type || null,
      status: r.status || null,
      rating: r.rating ?? null,
      categories,
      submittedAt: toIsoString(r.submittedAt),
      guestName: r.guestName || null,
      listingId: r.listingId || null,
      listingName: r.listingName || 'Unknown Listing',
      publicReview: r.publicReview || null,
      channel,
      approved: approvedReviewIds.has(r.id),
    };

    if (!listingsByName.has(normalized.listingName)) {
      listingsByName.set(normalized.listingName, {
        listingId: normalized.listingId,
        listingName: normalized.listingName,
        reviews: [],
      });
    }
    listingsByName.get(normalized.listingName).reviews.push(normalized);
    return normalized;
  });

  // Compute per-listing stats
  const listings = Array.from(listingsByName.values()).map((l) => {
    const ratings = l.reviews.map((r) => (typeof r.rating === 'number' ? r.rating : null)).filter((v) => v !== null);
    const avgRating = ratings.length ? ratings.reduce((a, b) => a + b, 0) / ratings.length : null;
    const byType = l.reviews.reduce((acc, r) => {
      acc[r.type] = (acc[r.type] || 0) + 1;
      return acc;
    }, {});
    const byChannel = l.reviews.reduce((acc, r) => {
      acc[r.channel] = (acc[r.channel] || 0) + 1;
      return acc;
    }, {});
    return {
      ...l,
      stats: {
        totalReviews: l.reviews.length,
        avgRating,
        byType,
        byChannel,
      },
    };
  });

  return {
    listings,
    totalReviews: normalizedReviews.length,
    meta: {
      generatedAt: new Date().toISOString(),
      source: 'mock:hostaway',
    },
  };
}

function applyFilters(payload, query) {
  const {
    ratingMin,
    ratingMax,
    type,
    status,
    channel,
    startDate,
    endDate,
    approved,
    listingName,
    category,
    categoryMin,
  } = query;

  const min = ratingMin !== undefined ? Number(ratingMin) : undefined;
  const max = ratingMax !== undefined ? Number(ratingMax) : undefined;
  const start = startDate ? new Date(startDate) : undefined;
  const end = endDate ? new Date(endDate) : undefined;
  const approvedBool = approved === undefined ? undefined : approved === 'true';

  const filteredListings = payload.listings
    .filter((l) => (listingName ? l.listingName === listingName : true))
    .map((l) => {
      const reviews = l.reviews.filter((r) => {
        if (type && r.type !== type) return false;
        if (status && r.status !== status) return false;
        if (channel && r.channel !== channel) return false;
        if (approvedBool !== undefined && r.approved !== approvedBool) return false;

        if (min !== undefined && !(typeof r.rating === 'number' && r.rating >= min)) return false;
        if (max !== undefined && !(typeof r.rating === 'number' && r.rating <= max)) return false;

        if (category) {
          const catRating = r.categories ? r.categories[category] : undefined;
          if (categoryMin !== undefined && categoryMin !== null && categoryMin !== '') {
            const cmin = Number(categoryMin);
            if (!(typeof catRating === 'number' && catRating >= cmin)) return false;
          } else {
            if (catRating === undefined) return false;
          }
        }

        if (start || end) {
          const ts = r.submittedAt ? new Date(r.submittedAt) : undefined;
          if (!ts || (start && ts < start) || (end && ts > end)) return false;
        }
        return true;
      });

      const ratings = reviews.map((rv) => (typeof rv.rating === 'number' ? rv.rating : null)).filter((v) => v !== null);
      const avgRating = ratings.length ? ratings.reduce((a, b) => a + b, 0) / ratings.length : null;
      const byType = reviews.reduce((acc, r) => {
        acc[r.type] = (acc[r.type] || 0) + 1;
        return acc;
      }, {});
      const byChannel = reviews.reduce((acc, r) => {
        acc[r.channel] = (acc[r.channel] || 0) + 1;
        return acc;
      }, {});

      return {
        listingId: l.listingId,
        listingName: l.listingName,
        reviews,
        stats: {
          totalReviews: reviews.length,
          avgRating,
          byType,
          byChannel,
        },
      };
    })
    .filter((l) => l.reviews.length > 0 || !(
      ratingMin !== undefined || ratingMax !== undefined || type || status || channel || startDate || endDate || approved !== undefined || listingName
    ));

  return {
    ...payload,
    listings: filteredListings,
    totalReviews: filteredListings.reduce((acc, l) => acc + l.reviews.length, 0),
  };
}

router.get('/hostaway', (req, res) => {
  try {
    const raw = readMockHostawayData();
    const normalized = normalizeHostawayResponse(raw);
    const filtered = applyFilters(normalized, req.query || {});
    res.json(filtered);
  } catch (err) {
    console.error('Failed to get hostaway reviews', err);
    res.status(500).json({ status: 'error', message: 'Failed to load reviews' });
  }
});

// Approve a review id
router.post('/approve/:id', (req, res) => {
  const id = Number(req.params.id);
  if (Number.isNaN(id)) return res.status(400).json({ message: 'Invalid id' });
  approvedReviewIds.add(id);
  res.json({ approved: true, id });
});

// Unapprove a review id
router.post('/unapprove/:id', (req, res) => {
  const id = Number(req.params.id);
  if (Number.isNaN(id)) return res.status(400).json({ message: 'Invalid id' });
  approvedReviewIds.delete(id);
  res.json({ approved: false, id });
});

// Get all approved ids
router.get('/approved', (req, res) => {
  res.json({ approvedIds: Array.from(approvedReviewIds) });
});

module.exports = router;


