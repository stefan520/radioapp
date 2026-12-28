# Stueradio

<!-- impeccable:product-schema 1 -->

## Platform

web

## Product Purpose

A Danish radio PWA with station playback, now-playing metadata, album artwork,
Aakirkeby weather, a clock, and a private photo frame.

Weather refreshes every ten minutes while visible, on reconnection, and when
returning to the app after a minute. The latest successful forecast remains
visible on temporary failures, with its timestamp and retry state. Failed
requests retry after 5, 15, and then every 60 seconds.

## Operating Context

The user confirms the primary context: a tablet in the living room, combining
radio, weather, and photos. Mobile and desktop layouts must also work.

## Capabilities and Constraints

The app remembers the last station and audible volume. If a stream drops, it
reconnects until the listener pauses. Seasonal stations appear only in their
months; Retro-Radio JUL shows in November and December. A sleep timer turns the
radio off after 30 or 60 minutes, fading during the last minute. The lock screen
and headsets can play, pause, and change station.

Vanilla JavaScript and CSS, with a Bun server and Docker packaging. Photos stay
in browser IndexedDB. Streams, weather, metadata, and artwork need network
access; the installed shell supports offline loading. Users can save up to
three shared Google Photos album links in browser localStorage. The server
reads public album pages without Google login; it keeps only a short-lived
in-memory cache. The frame mixes still photos, checks for updates every ten
minutes while visible, and preserves the last successful slideshow on refresh
errors. Local photos remain a separate source and stay in IndexedDB. Shared
albums require network access; their unofficial integration can change when
Google changes its pages. The navigation button Se diashow starts an immersive
slideshow; there is no photo preview on the home screen. It also starts after
fifteen seconds of inactivity with images available. Horizontal swipes move
between photos; a tap returns to the app. Radio playback continues. Activation waits while
settings are open. Screen Wake Lock is enabled by default with a saved opt-out
and a visible status, subject to browser and device support. Preserve existing
stations and features. Interface copy is Danish.

## Brand Commitments

The user requests a complete redesign while preserving the retro character and
existing icons. Keep the Stueradio name, station identities, and app icon.

The user selected A · Valnød from the retro radio prototypes: a horizontal
walnut cabinet with the fabric speaker to the left of the green display.
