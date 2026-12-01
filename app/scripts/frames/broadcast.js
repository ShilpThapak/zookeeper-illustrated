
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
            cluster = function(value) { model().nodes.toArray().forEach(function(n) { n.cluster(value); }); },
            wait = function() { var self = this; model().controls.show(function() { player.play(); self.stop(); }); },
            subtitle = function(s, pause) { model().subtitle = s + model().controls.html(); layout.invalidate(); if (pause === undefined) { model().controls.show(); }; },
            clear = function() { subtitle('', false); },
            L = function() { return model().defaultNetworkLatency; },
            removeAllNodes = function() { model().nodes.toArray().forEach(function(n) { n.state("stopped"); }); model().nodes.removeAll(); };

        function seedCommitted(id, upto) {
            var i;
            for (i = 1; i <= upto; i += 1) {
                node(id)._log.push(new LogEntry(model(), i, 1, "SET /a " + i));
                node(id).commitIndex(i);
            }
            node(id)._currentTerm = 2;
        }

        function broadcast(cmd, idx, term, done) {
            var acks = 1;
            node("1")._log.push(new LogEntry(model(), idx, term, cmd));
            layout.invalidate();
            model().send(node("1"), node("2"), {type: "PROPOSE"}, function () {
                node("2")._log.push(new LogEntry(model(), idx, term, cmd));
                layout.invalidate();
                model().send(node("2"), node("1"), {type: "ACK"}, function () {
                    acks += 1;
                    if (acks === 2) {
                        node("1").commitIndex(idx);
                        layout.invalidate();
                        model().send(node("1"), client("X"), null, function () {
                            client("X").dispatchChangeEvent("recv");
                        });
                        model().send(node("1"), node("2"), {type: "COMMIT"}, function () {
                            node("2").commitIndex(idx);
                            layout.invalidate();
                        });
                        model().send(node("1"), node("3"), {type: "COMMIT"}, function () {
                            node("3").commitIndex(idx);
                            layout.invalidate();
                        });
                        if (done) { done(); }
                    }
                });
            });
            model().send(node("1"), node("3"), {type: "PROPOSE"}, function () {
                node("3")._log.push(new LogEntry(model(), idx, term, cmd));
                layout.invalidate();
                model().send(node("3"), node("1"), {type: "ACK"}, function () {
                    acks += 1;
                    if (acks === 2) {
                        node("1").commitIndex(idx);
                        layout.invalidate();
                        model().send(node("1"), client("X"), null, function () {
                            client("X").dispatchChangeEvent("recv");
                        });
                        model().send(node("1"), node("2"), {type: "COMMIT"}, function () {
                            node("2").commitIndex(idx);
                            layout.invalidate();
                        });
                        model().send(node("1"), node("3"), {type: "COMMIT"}, function () {
                            node("3").commitIndex(idx);
                            layout.invalidate();
                        });
                        if (done) { done(); }
                    }
                });
            });
            layout.invalidate();
        }

        //------------------------------
        // Title
        //------------------------------
        frame.after(0, function() {
            model().nodeLabelVisible = true;
            model().clear();
            layout.invalidate();
        })
        .after(500, function () {
            frame.model().title = '<h2 style="visibility:visible">Atomic Broadcast</h1>'
                                + '<br/>' + frame.model().controls.html();
            layout.invalidate();
        })
        .after(200, wait).indefinite()
        .after(500, function () {
            model().title = "";
            layout.invalidate();
        })

        //------------------------------
        // Cluster Initialization (post-sync state)
        //------------------------------
        .after(300, function () {
            model().nodes.create("1");
            model().nodes.create("2");
            model().nodes.create("3");
            cluster(["1", "2", "3"]);
            layout.invalidate();
        })
        .after(300, function () {
            seedCommitted("1", 5);
            seedCommitted("2", 5);
            seedCommitted("3", 5);
            node("1")._state = "leader";
            node("2")._leaderId = "1";
            node("3")._leaderId = "1";
            layout.invalidate();
        })


        //------------------------------
        // Single proposal walkthrough
        //------------------------------
        .then(function () {
            subtitle('<h2>Synced and LEADING at epoch 2, S1 now takes writes. Every proposal gets the next zxid: 2.6, 2.7…</h2>', false);
        })
        .then(wait).indefinite()
        .then(function () {
            model().clients.create("X");
            subtitle('<h2>A client sends a write (<code>SET /cfg 7</code>) to the leader.</h2>', false);
        })
        .then(wait).indefinite()
        .then(function () {
            client("X")._value = "SET 7";
            layout.invalidate();
            model().send(client("X"), node("1"), null, function () {
                broadcast("SET 7", 6, 2);
            });
            layout.invalidate();
        })
        .after(L(), function() {
            subtitle('<h2>S1 stamps <em>zxid 2.6</em> and <em>PROPOSEs</em> it (red). Followers persist it — red means proposed, not yet committed.</h2>');
        })
        .at(model(), "commitIndexChange", function (event) {
            return (event.target === node("1"));
        })
        .after(L() * 0.25, function() {
            subtitle('<h2>Two ACKs + itself = a majority. S1 <em>COMMITs</em> 2.6 (black), answers the client, and broadcasts <em>COMMIT</em> (blue).</h2>');
        })
        .after(1, clear)
        .at(model(), "recv", function () {})
        .after(L(), function() {
            subtitle('<h2>Followers apply 2.6 in order. Now a second write (<code>ADD /cnt 2</code>) — concurrent clients still land in one global sequence.</h2>', false);
            client("X")._value = "ADD 2";
            layout.invalidate();
            model().send(client("X"), node("1"), null, function () {
                broadcast("ADD 2", 7, 2);
            });
            layout.invalidate();
        })
        .after(L() * 3.5, function() {
            subtitle('<h2>2.7 commits after 2.6 — total order, no gaps, no disagreement. That ordered stream is Zab\'s whole job.</h2>', false);
        })
        .after(1, wait).indefinite()


        //------------------------------
        // Network Partition (live)
        //------------------------------
        .after(1, function () {
            removeAllNodes();
            model().nodes.create("1");
            model().nodes.create("2");
            model().nodes.create("3");
            model().nodes.create("4");
            model().nodes.create("5");
            layout.invalidate();
        })
        .after(500, function () {
            node("1").init();
            node("2").init();
            node("3").init();
            node("4").init();
            node("5").init();
            cluster(["1", "2", "3", "4", "5"]);
            model().resetToNextTerm();
            node("2").state("leader");
        })
        .after(1, function () {
            subtitle('<h2>Zab stays consistent even under a network partition. Five servers, S2 leading.</h2>', false);
        })
        .after(1, wait).indefinite()
        .after(1, function () {
            subtitle('<h2>Let\'s cut {S1, S2} off from {S3, S4, S5}.</h2>', false);
        })
        .after(1, wait).indefinite()
        .after(1, function () {
            model().latency("1", "3", 0).latency("1", "4", 0).latency("1", "5", 0);
            model().latency("2", "3", 0).latency("2", "4", 0).latency("2", "5", 0);
            model().ensureExactCandidate("3");
        })
        .after(L() * 0.5, function () {
            var p = model().partitions.create("-");
            p.x1 = Math.min.apply(null, model().nodes.toArray().map(function(n) { return n.x; }));
            p.x2 = Math.max.apply(null, model().nodes.toArray().map(function(n) { return n.x; }));
            p.y1 = p.y2 = Math.round(node("2").y + node("3").y) / 2;
            layout.invalidate();
        })
        .at(model(), "stateChange", function(event) {
            return (event.target.state() === "leader" && event.target.id !== "2");
        })
        .after(1, function () {
            subtitle('<h2>The majority side elects its own leader at a higher epoch. Two leaders — but in different epochs, so no split brain.</h2>', false);
        })
        .after(1, wait).indefinite()
        .after(1, function () {
            model().clients.create("Y");
            subtitle('<h2>A client writes to fenced-off S2…</h2>', false);
        })
        .after(1, wait).indefinite()
        .after(1, function () {
            client("Y").send(node("2"), "SET 3");
            subtitle('<h2>S2 proposes it, but only S1 ACKs — no majority, so 2.x stays red and uncommitted forever.</h2>', false);
        })
        .after(1, wait).indefinite()
        .after(1, function () {
            var leader = model().leader(["3", "4", "5"]);
            client("X").send(leader, "SET 8");
            subtitle('<h2>Meanwhile a write to S' + leader.id + ' reaches a majority and commits. Progress needs only 3 of 5.</h2>', false);
        })
        .after(1, wait).indefinite()
        .after(1, function () {
            subtitle('<h2>Now heal the partition.</h2>', false);
        })
        .after(1, wait).indefinite()
        .after(1, function () {
            model().partitions.removeAll();
            layout.invalidate();
        })
        .after(200, function () {
            model().resetLatencies();
        })
        .at(model(), "stateChange", function(event) {
            return (event.target.id === "2" && event.target.state() === "follower");
        })
        .after(1, function () {
            subtitle('<h2>S2 sees the higher epoch and steps down.</h2>');
        })
        .after(1, function () {
            subtitle('<h2>S1 and S2 <em>TRUNC</em> their uncommitted tail and copy the true leader\'s history. One order again.</h2>');
        })
        .after(1, wait).indefinite()
        .after(1, function () {
            subtitle('<h2>Minority writes never commit; majority writes never lost. That is Zab\'s broadcast guarantee.</h2>', false);
        })
        .after(1, wait).indefinite()

        .then(function() {
            player.next();
        })

        player.play();
    };
});
