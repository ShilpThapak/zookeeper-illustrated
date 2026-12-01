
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
            frame.model().title = '<h1 style="visibility:visible">ZooKeeper</h1>'
                        + '<h2 style="visibility:visible">Coordination through Zab: atomic broadcast for a shared data tree</h2>'
                        + '<br/>' + frame.model().controls.html();
            layout.invalidate();
        })
        .after(500, function () {
            frame.model().subtitle = '<p style="visibility:visible"><em>An interactive visualization of the ZooKeeper paper (MIT 6.824). Use the arrow keys or the Continue button.</em></p>';
            layout.invalidate();
            frame.model().controls.show();
        })


        .after(100, function () {
            player.next();
        })

        player.play();
    };
});
