# ZooKeeper, illustrated

Interactive visualization of ZooKeeper coordination through Zab — in the style of
[The Secret Lives of Data](https://thesecretlivesofdata.com/raft/).

**Live demo:** https://zookeeper-illustrated.vercel.app/

## Why

I'm working through MIT's Distributed Systems course (6.824) and felt ZooKeeper deserved
a visualization of its own — Raft has two great ones, Zab had none. So I built one:
znodes, sessions and watches, fast leader election, recovery, and atomic broadcast,
one idea per screen.

## Sources

- Protocol: [ZooKeeper paper (PDF, via MIT 6.824)](https://pdos.csail.mit.edu/6.824/papers/zookeeper.pdf)
  (Hunt et al., USENIX ATC 2010); election/sync details per Junqueira, Reed & Serafini's Zab (DSN 2011).
- Presentation: [The Secret Lives of Data](https://github.com/benbjohnson/thesecretlivesofdata)
  (© 2013 Ben Johnson, MIT License) — framework and interaction design adapted from there.

## Run locally

```bash
python3 -m http.server 8080
# → http://localhost:8080/
```

No build step; static files only.

## Layout

```
index.html          app shell
app/                chapters (frames), cluster model, D3 rendering
scripts/ styles/ fonts/
                    vendored SLoD playback stack (see Sources)
vercel.json         clean URLs
```
