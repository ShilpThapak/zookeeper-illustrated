
"use strict";
/*jslint browser: true, nomen: true*/
/*global define*/

define(["../model/log_entry"], function (LogEntry) {
    function entries(model, n, divergent) {
        var log = [], i;
        for (i = 1; i <= n; i += 1) {
            log.push(new LogEntry(model, i, 1, "SET /a " + i));
        }
        if (divergent) {
            log.push(new LogEntry(model, 3, 2, "SET /x 9"));
        }
        return log;
    }

    return function (frame) {
        var player = frame.player(),
            layout = frame.layout(),
            model = function() { return frame.model(); },
            node = function(id) { return frame.model().nodes.find(id); },
            wait = function() { var self = this; model().controls.show(function() { player.play(); self.stop(); }); },
            subtitle = function(s, pause) { model().subtitle = s + model().controls.html(); layout.invalidate(); if (pause === undefined) { model().controls.show(); }; },
            L = function() { return model().defaultNetworkLatency; };

        frame.after(1, function() {
            model().nodeLabelVisible = true;
            model().clear();
            model().nodes.create("1");
            model().nodes.create("2");
            model().nodes.create("3");
            model().nodes.create("4");
            node("1")._log = entries(model(), 3);
            node("1")._currentTerm = 1;
            node("1")._commitIndex = 3;
            node("2")._log = entries(model(), 5);
            node("2")._currentTerm = 2;
            node("2")._commitIndex = 3;
            node("3")._log = entries(model(), 2, true);
            node("3")._currentTerm = 1;
            node("3")._commitIndex = 2;
            node("4")._currentTerm = 1;
            layout.invalidate();
        })

        .after(500, function () {
            frame.model().title = '<h2 style="visibility:visible">Recovery: Discovery + Sync</h1>'
                                + '<br/>' + frame.model().controls.html();
            layout.invalidate();
        })
        .after(200, wait).indefinite()
        .after(500, function () {
            model().title = "";
            layout.invalidate();
        })

        .after(300, function () {
            frame.snapshot();
            subtitle('<h2>A new leader cannot take writes yet. First it must bring every follower to its own history. S2 won the election (zxid 1.5) — but the followers disagree with it.</h2>', false);
        })
        .after(100, wait).indefinite()
        .after(100, function () {
            frame.snapshot();
            node("2")._state = "leader";
            node("1")._leaderId = "2";
            node("3")._leaderId = "2";
            node("4")._leaderId = "2";
            layout.invalidate();
            subtitle('<h2>S2 announces itself with <em>NEWLEADER</em> and collects histories. S1 has 1.3, S3 has a strange (2,3), S4 has nothing.</h2>', false);
            model().send(node("2"), node("1"), {type: "NEWLEADER"});
            model().send(node("2"), node("3"), {type: "NEWLEADER"});
            model().send(node("2"), node("4"), {type: "NEWLEADER"});
            layout.invalidate();
        })
        .after(L(), function () {
            model().send(node("1"), node("2"), {type: "UPTODATE"});
            model().send(node("3"), node("2"), {type: "UPTODATE"});
            model().send(node("4"), node("2"), {type: "UPTODATE"});
            layout.invalidate();
        })
        .after(L(), wait).indefinite()

        .after(100, function () {
            frame.snapshot();
            subtitle('<h2>S1 is only missing the tail, so it gets a <em>DIFF</em>: just the missing proposals.</h2>', false);
            model().send(node("2"), node("1"), {type: "SYNC"}, function () {
                node("1")._log.push(new LogEntry(model(), 4, 1, "SET /a 4"));
                node("1")._log.push(new LogEntry(model(), 5, 1, "SET /a 5"));
                layout.invalidate();
            });
            layout.invalidate();
        })
        .after(L(), wait).indefinite()
        .after(100, function () {
            frame.snapshot();
            subtitle('<h2>S3 kept an <em>uncommitted</em> entry (2,3) from the dead leader. S2 <em>TRUNCs</em> it — watch the red entry vanish — then DIFFs the missing three.</h2>', false);
            model().send(node("2"), node("3"), {type: "SYNC"}, function () {
                node("3")._log = entries(model(), 5);
                node("3")._commitIndex = 3;
                node("3")._currentTerm = 2;
                layout.invalidate();
            });
            layout.invalidate();
        })
        .after(L(), wait).indefinite()
        .after(100, function () {
            frame.snapshot();
            subtitle('<h2>S4 is far behind, so it takes a <em>SNAP</em>: the full history at once.</h2>', false);
            model().send(node("2"), node("4"), {type: "SYNC"}, function () {
                node("4")._log = entries(model(), 5);
                node("4")._commitIndex = 3;
                node("4")._currentTerm = 2;
                layout.invalidate();
            });
            layout.invalidate();
        })
        .after(L(), wait).indefinite()

        .after(100, function () {
            frame.snapshot();
            subtitle('<h2>Every history now matches the leader. S2 sends <em>UPTODATE</em> — "you may accept writes" — and broadcast begins.</h2>', false);
            model().send(node("2"), node("1"), {type: "UPTODATE"});
            model().send(node("2"), node("3"), {type: "UPTODATE"});
            model().send(node("2"), node("4"), {type: "UPTODATE"});
            layout.invalidate();
        })
        .after(L(), wait).indefinite()

        .then(function() {
            player.next();
        })

        player.play();
    };
});
