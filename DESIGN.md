---
name: Stueradio
description: A warm Scandinavian living-room radio with tactile controls.
colors:
  paper: "#eee9dc"
  surface: "#f8f5ec"
  ink: "#30382c"
  muted: "#5d6152"
  line: "#d4d1c1"
  green: "#263e34"
  cream: "#efe4c5"
  accent: "#a4472c"
  wood: "#674432"
  play-ink: "#fff3dc"
  play-hover: "#853720"
  station: "#f4f0e5"
  station-hover: "#e2e2d3"
  station-selected: "#dfe4d6"
  weather: "#e0e4d5"
  controls: "#e6dcc3"
typography:
  display:
    fontFamily: "Georgia, serif"
    fontSize: "3.25rem"
    fontWeight: 400
    lineHeight: 1.03
    letterSpacing: "-.035em"
  headline:
    fontFamily: "Georgia, serif"
    fontSize: "2.4rem"
    fontWeight: 400
    lineHeight: 1.15
    letterSpacing: "-.035em"
  title:
    fontFamily: "Georgia, serif"
    fontSize: "1.4rem"
    fontWeight: 400
    lineHeight: 1.2
    letterSpacing: "-.025em"
  body:
    fontFamily: '"Segoe UI", sans-serif'
    fontSize: ".88rem"
  label:
    fontFamily: '"Segoe UI", sans-serif'
    fontSize: ".75rem"
rounded:
  frame: "3px"
  control: "6px"
  station: "7px"
  panel: "10px"
  radio: "20px"
  round: "50%"
spacing:
  compact: "8px"
  regular: "16px"
  section: "24px"
  columns: "32px"
components:
  button-play:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.play-ink}"
    rounded: "{rounded.round}"
    size: "64px"
  button-play-hover:
    backgroundColor: "{colors.play-hover}"
  button-icon:
    rounded: "{rounded.control}"
    size: "44px"
  button-station:
    backgroundColor: "{colors.station}"
    rounded: "{rounded.station}"
    padding: "11px 4px 9px"
  button-station-hover:
    backgroundColor: "{colors.station-hover}"
  button-station-selected:
    backgroundColor: "{colors.station-selected}"
  navigation-link:
    textColor: "{colors.muted}"
    rounded: "{rounded.control}"
    padding: "8px 15px"
  weather-panel:
    backgroundColor: "{colors.weather}"
    rounded: "{rounded.panel}"
    padding: "21px 20px 16px"
  settings-select:
    backgroundColor: "{colors.paper}"
    padding: "6px"
---

# Design System: Stueradio

## Overview

**Creative North Star: "Scandinavian radio atelier"**

The user selected A ? Valn?d. For prototype comparisons, see [the design choice](docs/retro-radio-choice.md).

A quiet, tactile radio for a tablet in the living room. Warm paper surrounds a pine-green display, walnut enclosure, cream controls, and restrained oxide accents. Serif headings carry the retro character; familiar sans-serif controls support everyday use.

**Key Characteristics:**

- Material depth concentrated in the radio and photo frame.
- Large station names, direct station selection, and visible playback feedback.
- Preserved station identities, Unicode function icons, weather icons, and PWA icon.

This records the implemented system. `src/styles.css` remains authoritative for exact selectors, one-off treatments, and responsive overrides.

## Colors

### Primary

Pine green anchors the display, selected controls, and volume input. Oxide identifies the main play action, keyboard focus, and small brand details. Cream supplies readable display text.

### Neutral

Warm paper is the page and installed PWA background/theme color. Surface supports secondary areas; ink and muted support text; line separates sections. Walnut encloses the receiver. Weather uses a soft sage fill; the controls use warmer cream.

Station-brand colors remain attached to their existing identities.

**The Continuity Rule.** Preserve existing station identities and icons when extending the interface.

## Typography

Georgia supplies station names, page headings, section headings, and the wordmark. Segoe UI with a sans-serif fallback supplies controls and information. The root size is (16px); no font download is required.

The frontmatter records the default display, headline, title, body, and label roles. Responsive rules adjust the large headings. Metadata uses (1.4rem) for the wrapping track title and (1.1rem) for the artist; the clock uses (1.7rem) with tabular numbers. Small supporting labels stay at (.75rem).

## Layout

The page has a maximum width of (1480px) and horizontal padding of (4%). The header reaches (1600px). The default home grid is `minmax(0, 1fr) minmax(360px, .65fr)` with a (32px) gap. Station buttons use six equal columns.

- At widths up to (1150px), page padding becomes (3%), the right column becomes (360px), and the column gap becomes (24px).
- At widths up to (850px), the main layout stacks and weather/photos form two columns.
- At widths up to (580px), navigation wraps, weather/photos stack, the decorative speaker hides, controls wrap, and stations use four columns. Page padding becomes (5%).
- At widths up to (360px), stations use three columns.
- At widths from (1500px), display and photo minimum heights increase.
- At widths from (851px) with height up to (850px), a compact landscape treatment reduces vertical padding, radio display height, and photo height.

Keep grid children shrinkable and long station names wrappable. Radio controls lead the reading and keyboard order.

## Elevation & Depth

Depth expresses physical objects: the walnut radio casts a soft shadow, the speaker uses inset shading and a fine perforation pattern, and the photo has a shallow paper-frame shadow. Station buttons and weather rely primarily on borders and tonal fills. Exact shadows live in the sidecar.

## Shapes

The enclosure is gently rounded; its display/control insert shares smaller joined corners. Station buttons are softly rectangular. Album art and photo frames have tighter corners. The play control, live indicator, and selected-station dot are circular. Preserve the tuner scale and speaker perforations as radio-specific details.

The selected radio uses a (14px) walnut surround with (20px) corners, a branding strip, a (35%) left speaker, and a green display at least (310px) high on landscape tablets. Its cream control strip uses joined (9px) bottom corners. Mobile uses a (9px) surround, (15px) corners, hides the speaker and wraps volume beneath playback controls.

## Components

- **Playback controls:** oxide circular play control (64px), reduced to (56px) on mobile. Hover darkens the fill; press moves it down (1px). Previous/next and mute use transparent backgrounds with warm hover fills.
- **Station buttons:** icon-only cream buttons with a (72px) minimum height. Hover changes fill and border; selection adds a green border, sage fill, and corner dot. Keep each station's existing mark and accessible name; omit visible labels and the station-section heading.
- **Navigation and icon buttons:** navigation has a tonal active state. Default icon buttons are (44px) square; mobile header buttons are (38px) wide and (44px) high. Preserve Unicode glyphs and accessible Danish names.
- **Weather:** a horizontally scrollable forecast in three-hour intervals for the next 24 hours, with larger weather text, current conditions first, arrow navigation, rain probabilities, and a compact tomorrow summary. Keep the sage panel, divided footer, and inline retry state.
- **Photos:** the navigation button Se diashow opens the slideshow. There is no home-screen photo preview. Source selection, uploads, and album links live in settings; empty slideshow requests open album setup. Remote albums refresh every ten minutes.
- **Screensaver:** a fixed dark (#171a15) surface contains the photo with a small line below: clock, date, and current weather. Photos within 12% of the screen shape fill it; others stay uncropped over a blurred copy. The close button, count, and return hint sit at the top and fade after five seconds. Weather older than two hours hides here. It starts through navigation or after fifteen idle seconds with available photos; settings and empty sources suppress automatic activation. Horizontal swipes of at least 50px move forward/backward; a tap with less than 12px movement closes it. Short drags, vertical gestures, and cancelled gestures do not close it. Manual activation requests native fullscreen. Background controls are inert while active; focus returns on exit. Gestures restart the slide interval.
- **Screen wake lock:** enabled by default through a saved checkbox in settings. Its status reports support and acquisition; visibility changes and later touches attempt reacquisition. Denied requests leave the app usable.
- **Inputs:** settings use a native select with a bordered paper background; volume uses a slim track and green thumb. Settings expand inline.
- **Keyboard and motion:** buttons, links, inputs, and selects receive an oxide outline (3px) offset (5px). A skip link appears on focus. Reduced motion disables transitions/animations and smooth scrolling. Default station/play transitions last (160ms); the tuner needle moves over (220ms) with ease-out.

## Do's and Don'ts

- Do preserve the retro materials, existing Unicode/weather icons, station identities, and app icon as requested by the user.
- Do keep interface copy and accessible action names in Danish.
- Do keep playback state and station selection visible alongside the tuner movement.
- Do retain visible keyboard focus and the reduced-motion override.
- Don't replace the radio, weather, or photo functions with decorative placeholders.
