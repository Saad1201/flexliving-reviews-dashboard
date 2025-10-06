# Flex Living - Reviews Dashboard

## Overview
A full-stack mocked Reviews Dashboard to help managers assess per-property performance, filter and approve reviews, and display approved reviews on a property page.

## Tech Stack
- Backend: Node.js, Express
- Frontend: React (CRA), React Router, Axios

## Getting Started

### Prerequisites
- Node.js 18+

### Install

From project root, in two terminals:

Backend
```bash
cd backend
npm install
npm run dev
```

Frontend
```bash
cd frontend
npm install
npm start
```

The frontend proxy forwards API calls to `http://localhost:5000`.

## API

### GET `/api/reviews/hostaway`
Returns normalized reviews grouped by listing with stats.

Query params (all optional):
- `ratingMin`, `ratingMax`: numeric filters on `rating`
- `type`: `guest-to-host` | `host-to-guest`
- `status`: e.g., `published`
- `channel`: `hostaway` (reserved for future multi-channel)
- `startDate`, `endDate`: ISO date filters
- `approved`: `true` | `false`
- `listingName`: exact listing name

Response shape:
```json
{
  "listings": [
    {
      "listingId": 1001,
      "listingName": "Shoreditch Heights - Apt 29",
      "reviews": [
        {
          "id": 8454,
          "type": "guest-to-host",
          "status": "published",
          "rating": 4.8,
          "categories": {"cleanliness": 9},
          "submittedAt": "2023-05-12T15:20:00.000Z",
          "guestName": "Alex Johnson",
          "listingId": 1001,
          "listingName": "Shoreditch Heights - Apt 29",
          "publicReview": "Great location...",
          "channel": "hostaway",
          "approved": true
        }
      ],
      "stats": {
        "totalReviews": 2,
        "avgRating": 4.35,
        "byType": {"guest-to-host": 2},
        "byChannel": {"hostaway": 2}
      }
    }
  ],
  "totalReviews": 5,
  "meta": {"generatedAt": "...", "source": "mock:hostaway"}
}
```

### POST `/api/reviews/approve/:id`
Marks a review as approved (in-memory).

### POST `/api/reviews/unapprove/:id`
Unmarks a review (in-memory).

### GET `/api/reviews/approved`
Returns all approved review IDs.

## Frontend

- `Dashboard` shows listings, stats, filters (rating min/max, type, approved) and allows approving reviews via a checkbox.
- `Property` page at `/property/:name` shows only approved reviews for that listing, mirroring a simplified property detail layout.

## Hostaway Integration (Mocked)
- Mock data resides in `backend/data/hostawayReviews.json` using the provided response shape.
- Backend normalizes data: consistent dates (ISO), derived `categories` map, grouping by listing, and per-listing stats.

## Google Reviews (Exploration)
- Feasible via Google Places API (`Place Details` + `reviews`). Requires a Google Cloud project and API key.
- Considerations:
  - Billing enabled and quotas.
  - Reviews have usage and display policies; caching rules may apply.
  - Matching property to a `place_id` reliably (address/name normalization).
- For this assessment, not implemented; would add a server endpoint to fetch/cached reviews by `place_id` and merge channels.

## Notes and Decisions
- Approval state kept in memory for simplicity; can be swapped to Redis/DB.
- Filters applied server-side for consistent stats; client issues a single query string.
- Route shape leaves room for multi-channel aggregation in future.
