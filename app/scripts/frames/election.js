
"use strict";
/*jslint browser: true, nomen: true*/
/*global define*/

define(["../model/log_entry"], function (LogEntry) {
    return function (frame) {
        var player = frame.player(),
            layout = frame.layout(),
            model = function() { return frame.model(); },
            node = function(id) { return frame.model().nodes.find(id); },
            cluster = function(value) { model().nodes.toArray().forEach(function(n) { n.cluster(value); }); },
            wait = function() { var self = this; model().controls.show(function() { self.stop(); }); },
            subtitle = function(s, pause) { model().subtitle = s + model().controls.html(); layout.invalidate(); if (pause === undefined) { model().controls.show(); }; };

        //------------------------------
        // Title
        //------------------------------
        frame.after(1, function() {
            model().nodeLabelVisible = true;
            model().clear();
            layout.invalidate();
        })
        .after(500, function () {
            frame.model().title = '<h2 style="visibility:visible">Fast Leader Election</h1>'
                                + '<br/>' + frame.model().controls.html();
            layout.invalidate();
        })
        .after(200, wait).indefinite()
        .after(500, function () {
            model().title = "";
            layout.invalidate();
        })

        //------------------------------
        // Live election: timeouts → votes → leader
        //------------------------------
        .after(300, function () {
            model().nodes.create("1").init();
            model().nodes.create("2").init();
            model().nodes.create("3").init();
            cluster(["1", "2", "3"]);
        })
        .after(1, function () {
            model().ensureExactCandidate("2");
            subtitle('<h2>No leader is in contact, so election timers run. When one fires, that server goes LOOKING and starts a new <em>epoch</em>...</h2>');
        })
        .after(1, function () {
            subtitle('<h2>...votes for itself...</h2>');
        })
        .after(model().defaultNetworkLatency * 0.25, function () {
            subtitle('<h2>...and <em>shares its vote</em> with the others. Each vote carries <code>(epoch, zxid, id)</code>.</h2>');
        })
        .after(model().defaultNetworkLatency * 0.5, function () {
            subtitle('<h2>Every server adopts the highest vote it has seen. All logs here are empty (0.0), so every vote matches — the first to speak wins. (Real ties break by server id.)</h2>');
        })
        .at(model(), "stateChange", function(event) {
            return (event.target.state() === "leader");
        })
        .after(1, function () {
            subtitle('<h2>With a <em>majority</em> behind one vote, S' + model().leader().id + ' becomes LEADING. Zab repeats these exchanges in rounds until a quorum agrees — one quorum means at most one leader per epoch.</h2>');
        })
        .after(model().defaultNetworkLatency, function () {
            subtitle('<h2>The leader keeps contact with short <em>heartbeat</em> messages (red). Followers that hear them stay FOLLOWING.</h2>');
        })
        .after(model().heartbeatTimeout * 2, function () {
            subtitle('<h2>This epoch continues until followers stop hearing heartbeats.</h2>', false);
        })
        .after(100, wait).indefinite()

        //------------------------------
        // Crash → re-election at a higher epoch
        //------------------------------
        .after(1, function () {
            subtitle('<h2>Let\'s crash the leader and watch a re-election.</h2>', false);
        })
        .after(100, wait).indefinite()
        .after(1, function () {
            subtitle('', false);
            model().leader().state("stopped");
        })
        .after(model().defaultNetworkLatency, function () {
            model().ensureSingleCandidate();
        })
        .at(model(), "stateChange", function(event) {
            return (event.target.state() === "leader");
        })
        .after(1, function () {
            subtitle('<h2>S' + model().leader().id + ' now leads at epoch ' + model().leader().currentTerm() + '. But <em>which</em> server is allowed to win? That is Zab\'s key rule — let\'s see it up close.</h2>', false);
        })
        .after(1, wait).indefinite()

        //------------------------------
        // Scripted: highest zxid always wins
        //------------------------------
        .after(1, function () {
            frame.snapshot();
            model().nodes.toArray().forEach(function (n) { n.state("stopped"); });
            model().nodes.removeAll();
            model().nodes.create("1");
            model().nodes.create("2");
            model().nodes.create("3");
            cluster(["1", "2", "3"]);
            // Divergent histories: zxids 1.4 / 1.5 / 1.3. S2's tail is uncommitted (red).
            node("1")._log.push(new LogEntry(model(), 1, 1, "SET /a 1"));
            node("1")._log.push(new LogEntry(model(), 2, 1, "SET /a 2"));
            node("1")._log.push(new LogEntry(model(), 3, 1, "SET /a 3"));
            node("1")._log.push(new LogEntry(model(), 4, 1, "SET /a 4"));
            node("1")._currentTerm = 1;
            node("1")._commitIndex = 4;
            node("2")._log.push(new LogEntry(model(), 1, 1, "SET /a 1"));
            node("2")._log.push(new LogEntry(model(), 2, 1, "SET /a 2"));
            node("2")._log.push(new LogEntry(model(), 3, 1, "SET /a 3"));
            node("2")._log.push(new LogEntry(model(), 4, 1, "SET /a 4"));
            node("2")._log.push(new LogEntry(model(), 5, 1, "SET /a 5"));
            node("2")._currentTerm = 1;
            node("2")._commitIndex = 4;
            node("3")._log.push(new LogEntry(model(), 1, 1, "SET /a 1"));
            node("3")._log.push(new LogEntry(model(), 2, 1, "SET /a 2"));
            node("3")._log.push(new LogEntry(model(), 3, 1, "SET /a 3"));
            node("3")._currentTerm = 1;
            node("3")._commitIndex = 3;
            layout.invalidate();
            subtitle('<h2>Three servers, three different histories. S2 is longest at <code>zxid 1.5</code> — but its last entry never committed (red). Who may lead?</h2>', false);
        })
        .after(100, wait).indefinite()
        .after(100, function () {
            frame.snapshot();
            subtitle('<h2>Everyone votes for the longest history it has seen: the maximum <code>(zxid, id)</code> wins.</h2>', false);
            model().send(node("1"), node("2"), {type: "VOTE"});
            model().send(node("1"), node("3"), {type: "VOTE"});
            model().send(node("2"), node("1"), {type: "VOTE"});
            model().send(node("2"), node("3"), {type: "VOTE"});
            model().send(node("3"), node("1"), {type: "VOTE"});
            model().send(node("3"), node("2"), {type: "VOTE"});
            layout.invalidate();
        })
        .after(model().defaultNetworkLatency * 1.5, function () {
            node("2")._state = "leader";
            node("1")._leaderId = "2";
            node("3")._leaderId = "2";
            layout.invalidate();
            subtitle('<h2>All votes converge on S2@1.5 — <em>including its uncommitted tail</em>. The new leader always holds the longest history, so a committed write (always on a majority) can never be lost.</h2>', false);
        })
        .after(100, wait).indefinite()

        //------------------------------
        // Scripted: a stale server can never win
        //------------------------------
        .after(100, function () {
            frame.snapshot();
            node("2")._state = "stopped";
            node("1")._leaderId = null;
            node("3")._leaderId = null;
            layout.invalidate();
            subtitle('<h2>Now S2 crashes for real. S3 (zxid 1.3) times out first and campaigns — watch its vote count.</h2>', false);
        })
        .after(100, wait).indefinite()
        .after(100, function () {
            node("3")._state = "candidate";
            node("3")._voteCount = 1;
            node("3")._currentTerm = 2;
            layout.invalidate();
            model().send(node("3"), node("1"), {type: "VOTE"});
            layout.invalidate();
            subtitle('<h2>S3 votes for itself and asks S1...</h2>', false);
        })
        .after(model().defaultNetworkLatency * 1.5, function () {
            subtitle('<h2>...but S1 refuses: its log (1.4) is longer than S3\'s (1.3). S3 is stuck at 1 vote — a stale server can never reach a majority.</h2>', false);
            layout.invalidate();
        })
        .after(100, wait).indefinite()
        .after(100, function () {
            frame.snapshot();
            model().send(node("1"), node("3"), {type: "VOTE"});
            layout.invalidate();
            subtitle('<h2>S1 campaigns instead. S3 grants it — 1.4 beats 1.3.</h2>', false);
        })
        .after(model().defaultNetworkLatency * 1.5, function () {
            node("1")._state = "leader";
            node("1")._currentTerm = 3;
            node("3")._state = "follower";
            node("3")._leaderId = "1";
            node("3")._votedFor = "1";
            layout.invalidate();
            subtitle('<h2>S1 leads. It held the highest zxid among live servers — every committed write survives every crash. That is the whole safety argument.</h2>', false);
        })
        .after(100, wait).indefinite()

        .then(function() {
            player.next();
        })

        player.play();
    };
});
