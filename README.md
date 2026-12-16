# FieldLog Server

A small sync API for [FieldLog](https://github.com/YOUR-USERNAME/fieldlog), an offline-first field reporting app. It stores reports in SQLite and lets the mobile app upload its changes and download newer ones.

## Tech stack

Node.js, Express, TypeScript and SQLite (better-sqlite3).

## Running it

```bash
npm install
npm start
```

The server listens on port 3000 and creates a `fieldlog-server.db` file on first run.

## API

### `POST /sync`

The app sends its unsynced changes and the time of its last sync. The server saves the changes that are newer than what it has and replies with everything the app is missing.

Request:

```json
{
  "since": 0,
  "changes": [
    {
      "id": "1734300000000-ab12cd34",
      "title": "Leaking pipe",
      "note": "Under the kitchen sink",
      "status": "Open",
      "updated_at": 1734300000000,
      "deleted": 0
    }
  ]
}
```

Response:

```json
{
  "reports": [],
  "serverTime": 1734300005000
}
```

### `GET /health`

Returns `{ "ok": true }`. Useful for checking that the server is reachable.

## How conflicts are handled

Each report has an `updated_at` timestamp. If the same report arrives from two devices, the newer one wins. Deleted reports are kept with `deleted = 1` so that other devices learn about the deletion.

## Limitations

- No authentication, so it is meant for local development and demos.
- Photos are not synced, only text fields.
- Conflicts are resolved by timestamp only.
