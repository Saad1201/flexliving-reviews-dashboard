# Flex Living - Reviews Dashboard (Backend)

Overview

Express API providing normalized reviews from mocked Hostaway data and in-memory approval endpoints.

Run

```bash
npm install
npm run dev
```

Routes

- GET `/api/reviews/hostaway` with optional filters: `ratingMin`, `ratingMax`, `type`, `status`, `channel`, `startDate`, `endDate`, `approved`, `listingName`.
- POST `/api/reviews/approve/:id`
- POST `/api/reviews/unapprove/:id`
- GET `/api/reviews/approved`

Data source: `backend/data/hostawayReviews.json`.
