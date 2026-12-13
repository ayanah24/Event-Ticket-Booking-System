# Test and coverage report

Run date: 2026-12-13.

## Backend

Command: `npm run test:coverage` from `backend/`.

```text
Test Suites: 17 passed, 17 total
Tests:       114 passed, 114 total
Snapshots:   0 total
All files:   90.36% Stmts | 73.38% Branch | 98.38% Funcs | 90.22% Lines
```

## Frontend

Command: `npm test -- --coverage` from `backend/frontend/`.

```text
Test Files  10 passed (10)
Tests       30 passed (30)
Coverage    73.36% statements | 73.74% branches | 68.18% functions | 73.36% lines
```

Vitest wrote coverage artifacts to `backend/frontend/coverage/`. Its console summary printed test totals; coverage percentages above were calculated from the generated `coverage-final.json` report (covered/total statements 223/304, branches 132/179, functions 60/88; lines follow statement mapping 223/304).
