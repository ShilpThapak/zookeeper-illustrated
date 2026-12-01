# ZooKeeper, illustrated

An interactive visualization of **ZooKeeper coordination through Zab** — in the style of
[The Secret Lives of Data](https://thesecretlivesofdata.com/raft/).
Eight guided chapters: coordination → znodes → Zab overview → fast leader election →
recovery/sync → atomic broadcast → papers.

A companion playground repo (interactive cluster in the style of
[raft.github.io](https://raft.github.io/)) lives separately.

## Protocol sources (content ground truth)

- [ZooKeeper: Wait-free coordination for Internet-scale systems (PDF, via MIT 6.824)](https://pdos.csail.mit.edu/6.824/papers/zookeeper.pdf) —
  Hunt et al., USENIX ATC 2010. Data model (znodes, ephemeral/sequential, versions),
  sessions, watches, FIFO client order, linearizable writes, local reads + `sync`,
  Zab broadcast (proposals, majority-ack commits, zxids, in-order delivery), fuzzy snapshots.
- Junqueira, Reed & Serafini — *Zab: High-performance broadcast for primary-backup systems*
  (DSN 2011) — fast leader election on max `(zxid, id)`, discovery, `DIFF` / `TRUNC` / `SNAP` sync.

## Inspiration & credits

- Interaction design, layout, and the playback framework (`scripts/`, `styles/`, `fonts/`)
  are adapted **directly** from
  [benbjohnson/thesecretlivesofdata](https://github.com/benbjohnson/thesecretlivesofdata)
  (Copyright © 2013 Ben Johnson, MIT License). All Zab content, frames, and text are original
  to this repo and grounded in the papers above.
- Playground-style interaction is inspired by [raft.github.io](https://raft.github.io/)
  (RaftScope: servers on the left, logs on the right).

## Run locally

```bash
python3 -m http.server 8080
# → http://localhost:8080/zookeeper/
```

No build step. Pure static files (RequireJS + D3 + jQuery, vendored under `scripts/`).

## Deploy on Vercel

Static-only, zero config:

1. Push this repo to GitHub.
2. Vercel → Add New Project → Import the repo. Framework preset: **Other**.
   Build command: none. Output directory: repo root (default).
3. `vercel.json` enables clean URLs (`/zookeeper` instead of `/zookeeper/index.html`).

Or via CLI: `npx vercel --prod` from the repo root.

## Layout

```
index.html            landing page
vercel.json           clean URLs on Vercel
zookeeper/            the visualization (SLoD-style app)
  index.html          frame shell
  zookeeper.css       app styles
  scripts/
    index.js          player wiring
    init.js           chapter order
    frames/           title, intro, data (znodes), overview,
                      election, sync, broadcast, conclusion
    model/            cluster model (servers, zxids, messages)
    layout/           D3 rendering (servers, logs, message dots)
scripts/ styles/ fonts/   vendored SLoD playback stack (see credits)
css/                  landing-page styles
```
