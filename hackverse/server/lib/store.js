// A very small database: everything lives in memory and is saved to one JSON file.
// Each request handler reads and changes `db` synchronously, so there are no race conditions.
// To move to MongoDB/SQL later, replace the array operations in routes/ with queries.
import fs from 'node:fs';
import path from 'node:path';

const empty = () => ({
  meta: {}, users: [], hackathons: [], registrations: [], teams: [], invites: [], submissions: [],
  evaluations: [], announcements: [], notifications: [], messages: [], certificates: [],
});

export function createStore(file) {
  const memory = file === ':memory:';
  let db = null;
  let isNew = true;
  if (!memory) {
    try {
      db = { ...empty(), ...JSON.parse(fs.readFileSync(file, 'utf8')) };
      isNew = false;
    } catch (e) {
      if (e.code !== 'ENOENT') throw new Error(`Could not read the database file ${file}: ${e.message}`);
    }
  }
  if (!db) db = empty();

  let timer = null;
  const write = () => {
    timer = null;
    if (memory) return;
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const tmp = `${file}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(db));
    fs.renameSync(tmp, file); // write to a temp file first so a crash never leaves a half-written database
  };
  return {
    db,
    isNew,
    save() { if (memory || timer) return; timer = setTimeout(write, 120); timer.unref?.(); },
    flush() { if (timer) clearTimeout(timer); write(); },
  };
}
