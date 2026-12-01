
"use strict";
/*jslint browser: true, nomen: true*/
/*global define*/

define(["./title", "./intro", "./data", "./overview", "./election", "./sync", "./broadcast", "./conclusion"],
    function (title, intro, data, overview, election, sync, broadcast, conclusion) {
        return function (player) {
            player.frame("home", "Home", title);
            player.frame("intro", "What is Distributed Coordination?", intro);
            player.frame("data", "The Data Tree: znodes", data);
            player.frame("overview", "Zab Protocol Overview", overview);
            player.frame("election", "Fast Leader Election", election);
            player.frame("sync", "Recovery: Sync", sync);
            player.frame("broadcast", "Atomic Broadcast", broadcast);
            player.frame("conclusion", "Papers & Resources", conclusion);
        };
    });
