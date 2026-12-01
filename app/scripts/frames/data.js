
"use strict";
/*jslint browser: true, nomen: true*/
/*global define*/

define([], function () {
    var TREE = '<pre style="text-align:left;display:inline-block;font-size:13px;line-height:1.5;background:#f5f5f5;border:1px solid #ddd;border-radius:6px;padding:10px 16px;">'
        + '/                          <span style="color:#999">the shared tree</span>\n'
        + '├── app/config = 7         <span style="color:#999">persistent znode + version</span>\n'
        + '├── workers/               <span style="color:#999">group membership</span>\n'
        + '│   └── w-0000001 ⚡       <span style="color:#999">ephemeral — dies with its session</span>\n'
        + '└── locks/                \n'
        + '    └── lock-0000000007 🔢  <span style="color:#999">sequential — server appends a counter</span></pre>';

    return function (frame) {
        var player = frame.player(),
            layout = frame.layout(),
            model = function() { return frame.model(); },
            node = function(id) { return frame.model().nodes.find(id); },
            wait = function() { var self = this; model().controls.show(function() { player.play(); self.stop(); }); },
            subtitle = function(s, pause) { model().subtitle = s + model().controls.html(); layout.invalidate(); if (pause === undefined) { model().controls.show(); }; };

        frame.after(1, function() {
            model().nodeLabelVisible = false;
            model().clear();
            model().nodes.create("1");
            model().nodes.create("2");
            model().nodes.create("3");
            layout.invalidate();
        })

        .after(800, function () {
            subtitle('<h2>ZooKeeper looks like a tiny filesystem. Everything is a <em>znode</em>: a path with data and a version.</h2>', false);
        })
        .after(100, wait).indefinite()
        .after(100, function () {
            frame.snapshot();
            subtitle('<h2>Here is a typical tree:</h2><br/>' + TREE, false);
        })
        .after(100, wait).indefinite()

        .after(100, function () {
            frame.snapshot();
            subtitle('<h2>Znodes come in flavors. <em>Persistent</em> nodes stay until deleted — good for configuration.</h2><br/>' + TREE, false);
        })
        .after(100, wait).indefinite()
        .after(100, function () {
            frame.snapshot();
            node("1")._value = "7";
            layout.invalidate();
            subtitle('<h2><em>Ephemeral</em> nodes (⚡) live exactly as long as the client session — crash, and they vanish. That is how others detect failures and track group membership.</h2>', false);
        })
        .after(100, wait).indefinite()
        .after(100, function () {
            frame.snapshot();
            subtitle('<h2><em>Sequential</em> nodes (🔢) get a counter appended by the server: <code>lock-0000000007</code>. The lowest number wins — a fair queue with no extra coordination.</h2>', false);
        })
        .after(100, wait).indefinite()

        .after(100, function () {
            frame.snapshot();
            model().clients.create("X");
            layout.invalidate();
            subtitle('<h2>Clients don\'t poll. They set a <em>watch</em>: a one-shot trigger — "tell me once when this znode changes". The server guarantees the notification arrives <em>before</em> the client can see the new state.</h2>', false);
        })
        .after(100, wait).indefinite()

        .after(100, function () {
            frame.snapshot();
            subtitle('<h2>Clients hold a <em>session</em> (a heartbeat lease). Requests from one client execute in <em>FIFO order</em>, and every write is <em>linearizable</em>. Reads are served locally — fast — and a client can call <em>sync</em> before reading to see the very latest write.</h2>', false);
        })
        .after(100, wait).indefinite()

        .after(300, function () {
            frame.snapshot();
            player.next();
        })

        player.play();
    };
});
