
"use strict";
/*jslint browser: true, nomen: true*/
/*global define*/

define(["../model/log_entry"], function (LogEntry) {
    return function (frame) {
        var player = frame.player(),
            layout = frame.layout(),
            model = function() { return frame.model(); },
            client = function(id) { return frame.model().clients.find(id); },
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
            layout.invalidate();
        })

        .after(800, function () {
            subtitle('<h2><em>Zab</em> is the atomic broadcast protocol that keeps every ZooKeeper replica in agreement.</h2>', false);
        })
        .after(100, wait).indefinite()
        .after(100, function () {
            frame.snapshot();
            subtitle('<h2>It runs in three phases: <em>election</em>, then <em>discovery + sync</em>, then <em>broadcast</em>.</h2>', false);
        })
        .after(100, wait).indefinite()


        .after(100, function () {
            frame.snapshot();
            model().zoom([node("2")]);
            subtitle('<h2>A server is in one of 3 states:</h2>', false);
        })
        .after(100, wait).indefinite()
        .after(100, function () {
            frame.snapshot();
            node("2")._state = "follower";
            layout.invalidate();
            subtitle('<h2>The <em>FOLLOWING</em> state,</h2>', false);
        })
        .after(100, wait).indefinite()
        .after(100, function () {
            frame.snapshot();
            node("2")._state = "candidate";
            layout.invalidate();
            subtitle('<h2>the <em>LOOKING</em> state (looking for a leader),</h2>', false);
        })
        .after(100, wait).indefinite()
        .after(100, function () {
            frame.snapshot();
            node("2")._state = "leader";
            layout.invalidate();
            subtitle('<h2>or the <em>LEADING</em> state.</h2>', false);
        })
        .after(100, wait).indefinite()

        .after(300, function () {
            frame.snapshot();
            model().zoom(null);
            node("2")._state = "follower";
            layout.invalidate();
            subtitle('<h2>Every write is stamped with a <em>zxid</em> — <code>epoch.counter</code> — shown under each server. Higher zxid means longer, newer history.</h2>', false);
        })
        .after(100, wait).indefinite()


        .after(100, function () {
            frame.snapshot();
            node("1")._state = "leader";
            node("1")._currentTerm = 1;
            node("2")._currentTerm = 1;
            node("3")._currentTerm = 1;
            node("2")._leaderId = "1";
            node("3")._leaderId = "1";
            layout.invalidate();
            subtitle('<h2>All changes go through the leader. Here S1 is LEADING in epoch 1.</h2>', false);
        })
        .after(100, wait).indefinite()
        .after(100, function () {
            frame.snapshot();
            subtitle('<h2>A client sends a write (<code>SET /cfg 7</code>) to the leader. On the wire it travels as a short command:</h2>', false);
            model().clients.create("X");
            layout.invalidate();
        })
        .after(100, wait).indefinite()
        .after(100, function () {
            client("X")._value = "SET 7";
            layout.invalidate();
            model().send(client("X"), node("1"), null, function () {
                node("1")._log.push(new LogEntry(model(), 1, 1, "SET 7"));
                layout.invalidate();
            });
            layout.invalidate();
        })
        .after(L(), function () {
            subtitle('<h2>The leader stamps it <em>zxid 1.1</em> and <em>PROPOSEs</em> it to the followers, in order, over FIFO links.</h2>');
            model().send(node("1"), node("2"), {type: "PROPOSE"}, function () {
                node("2")._log.push(new LogEntry(model(), 1, 1, "SET 7"));
                layout.invalidate();
            });
            model().send(node("1"), node("3"), {type: "PROPOSE"}, function () {
                node("3")._log.push(new LogEntry(model(), 1, 1, "SET 7"));
                layout.invalidate();
            });
            layout.invalidate();
        })
        .after(L(), function () {
            subtitle('<h2>Each follower persists the proposal and <em>ACKs</em> it. Red entries are proposed but not yet committed.</h2>');
            model().send(node("2"), node("1"), {type: "ACK"});
            model().send(node("3"), node("1"), {type: "ACK"});
            layout.invalidate();
        })
        .after(L(), function () {
            node("1").commitIndex(1);
            layout.invalidate();
            subtitle('<h2>Once a <em>majority</em> (here 2 of 3) has it, the leader <em>COMMITs</em> — the entry turns black — and answers the client.</h2>');
            model().send(node("1"), client("X"), null);
            layout.invalidate();
        })
        .after(L(), function () {
            model().send(node("1"), node("2"), {type: "COMMIT"}, function () {
                node("2").commitIndex(1);
                layout.invalidate();
            });
            model().send(node("1"), node("3"), {type: "COMMIT"}, function () {
                node("3").commitIndex(1);
                layout.invalidate();
            });
            subtitle('<h2>Followers apply the commit in exact zxid order — never skipping. The cluster now agrees.</h2>');
            layout.invalidate();
        })
        .after(L(), wait).indefinite()

        .after(100, function () {
            frame.snapshot();
            subtitle('<h2>Because only the leader assigns zxids, concurrent writes from any client land in <em>one global order</em>: 1.1, 1.2, 1.3… Zab broadcasts; it never lets two servers disagree.</h2>', false);
        })
        .after(100, wait).indefinite()

        .after(300, function () {
            frame.snapshot();
            player.next();
        })

        player.play();
    };
});
