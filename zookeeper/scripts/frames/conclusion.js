
"use strict";
/*jslint browser: true, nomen: true*/
/*global define*/

define([], function () {
    return function (frame) {
        var player = frame.player(),
            layout = frame.layout();

        frame.after(1, function() {
            frame.model().clear();
            layout.invalidate();
        })

        .after(500, function () {
            frame.model().title = '<h1 style="visibility:visible">The End</h1>'
                        + '<br/>' + frame.model().controls.html();
            layout.invalidate();
        })
        .after(500, function () {
            frame.model().controls.show();
        })

        .after(500, function () {
            frame.model().title = '<h2 style="visibility:visible">Read the papers behind this visualization:</h2>'
                        + '<h3 style="visibility:visible"><a href="https://pdos.csail.mit.edu/6.824/papers/zookeeper.pdf">ZooKeeper: Wait-free coordination for Internet-scale systems (USENIX ATC 2010)</a></h3>'
                        + '<h3 style="visibility:visible"><a href="https://pdos.csail.mit.edu/6.824/papers/zookeeper.pdf">The ZooKeeper paper, via MIT 6.824</a> — data model, guarantees, Zab broadcast, fuzzy snapshots</h3>'
                        + '<h3 style="visibility:visible">Junqueira, Reed &amp; Serafini — <em>Zab: High-performance broadcast for primary-backup systems</em> (DSN 2011) — election, discovery, sync</h3>'
                        + '<h3 style="visibility:visible"><a href="../playground.html">Try the Zab playground →</a> kill the leader mid-broadcast and see who can win</h3>'
                        + '<br/>' + frame.model().controls.html();
            layout.invalidate();
        })

        player.play();
    };
});
