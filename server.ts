import cors from "cors";
import Database from "better-sqlite3";
import express from "express";

const db = new Database("fieldlog-server.db");
db.exec(`
  CREATE TABLE IF NOT EXISTS reports (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    note TEXT NOT NULL,
    status TEXT NOT NULL,
    updated_at INTEGER NOT NULL,
    deleted INTEGER NOT NULL DEFAULT 0
  );
`);

type ServerReport = {
  id: string;
  title: string;
  note: string;
  status: "Open" | "Done";
  updated_at: number;
  deleted: number;
};

const app = express();
app.use(cors());
app.use(express.json());

// The phone sends its changes and the time of its last sync.
// The server saves newer changes and replies with anything the phone is missing.
app.post("/sync", (req, res) => {
  const { changes, since } = req.body as { changes: ServerReport[]; since: number };

  const upsert = db.prepare(`
    INSERT INTO reports (id, title, note, status, updated_at, deleted)
    VALUES (@id, @title, @note, @status, @updated_at, @deleted)
    ON CONFLICT(id) DO UPDATE SET
      title = excluded.title,
      note = excluded.note,
      status = excluded.status,
      updated_at = excluded.updated_at,
      deleted = excluded.deleted
    WHERE excluded.updated_at > reports.updated_at
  `);

  const applyChanges = db.transaction((items: ServerReport[]) => {
    for (const item of items) upsert.run(item);
  });
  applyChanges(changes ?? []);

  const newer = db
    .prepare("SELECT * FROM reports WHERE updated_at > ?")
    .all(since ?? 0);

  res.json({ reports: newer, serverTime: Date.now() });
});

app.get("/health", (_req, res) => {
  res.json({ ok: true });
});

app.listen(3000, "0.0.0.0", () => {
  console.log("FieldLog server running on port 3000");
});