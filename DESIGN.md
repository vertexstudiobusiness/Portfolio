# Vertex Studio · design and verification

## What the site needs to do

Someone comparing prices can jump from the hero or header directly to website packages. Someone evaluating the studio can inspect both projects, open a story or visit a live site before picking a plan. An undecided customer can explore the planner, a booking, shopping or team app prototype, or a template. All three paths end in an enquiry with a visible service choice.

The original agency homepage already had a ribbed WebGL sculpture, three environments, a separate introductory scene, a planner, an app configurator and detailed service prices. Two points added friction. The intro covered navigation on arrival, and a script changed the pricing link to a planner link after load. Deep links, page titles, the Google verification tag, structured data, service options and the Web3Forms destination are preserved. The project stories at /work/ and the five pricing guides remain independent HTML documents.

The separate VertexStudio-Templates checkout contains the directory, 16 built demos and their authoring projects. Its desktop workstation, ivory and olive palette, category filters, search, ordering, favourites, reduced motion and no-script links support a different task. Four existing WebP previews link into that catalogue. The two sites can still be deployed independently. Refresh the four copies in compact/ if the corresponding demo designs change.

## Reference study

The public showcase repositories document private builds through screenshots, notes and pseudocode. The observations below are based on published material. No reference models, footage or implementation were imported.

| Reference | What makes it work | Decision here |
| --- | --- | --- |
| [Dhamtari Roadways](https://github.com/alagappan567/bus-3d-ticket-booking-website-showcase) | A sunset silhouette and oversized coach name remain distinct from the compact booking UI. GSAP moves the camera along a physical route from showroom to seat. React Three Fiber and shared state link the choice to booking. | Give the model its own lit stage. Keep prices and links outside its hit area. Let the selected service follow the visitor into the form. |
| [Roost](https://github.com/alagappan567/shoe-showcase) | A boot stands against a bright disc in a field of editorial type. The selected shoe continues through an exploded view, packaging and a walk. Three.js and GSAP handle staging, with Rapier for the finale. | Repeat one family of glass forms in the planner and pricing. Animated details settle before the visitor compares text. Avoid adding a physics dependency for decorative motion. |
| [Bayline](https://github.com/alagappan567/bayline-showcase) | A dark showroom uses reflected lights and bays to orient visitors. Changing paint, races and airflow demonstrations share a visual language with the opening architecture. The build uses Three.js, GSAP and selective asset loading. | Reuse one canvas in the expanded viewer and change its finish in place. Load the optional introductory scene on demand. |
| [Alagappan SP](https://github.com/alagappan567) | A graphic SVG profile mark ties together distinct product worlds. The profile itself is a directory of work, with the detailed interaction designs in individual showcases. | A circular folded V and a gold glint connect the header, favicon and intro. Let the client projects retain their own art direction. |
| [Walk-In](https://github.com/Motionsites-AI/walk-in-skill) | The six examples link camera position and interface cues. The bakery uses object controls while a gallery corridor brings individual work into view. A single timeline makes travel reversible. | Native scrolling turns the mesh, sweeps a reflection and moves the orbits. Avoid pinned sections and decoded movie frames so keyboard users and direct links can skip ahead. |
| [Cinetic](https://github.com/Leonxlnx/cinetic) | Its launch film folds many frames into one mark. The skill describes timing, holds, visual hierarchy and review of transitions. | Let the header, headline and model arrive in sequence. Keep headings legible at rest, pause automatic changes during inspection and avoid sound or a film runtime. |

## Implementation sequence and trade-offs

1. **Identity and navigation.** Warm paper, emerald glass and champagne accents separate the light opening from darker work sections. Manrope handles comparison copy. The local Instrument Serif italic subset carries the human accent in the headline. Both font licences are included. The small-screen layout stacks the model below the actions and reflows the navigation into a native dialog.
2. **Light and movement.** The custom WebGL 2 shader in sculpture.js projects light onto a closed fluted mesh. GSAP drives the desktop twist. On touch screens a lighter transform handles arrival. The renderer limits pixel density, adapts resolution and stops when out of view. Optional replay imports passage.js on demand. The original still images handle unavailable graphics and reduced motion. The scene buttons continue to change the still. Background blur is decorative. Browsers without scroll timelines retain the content and section reveals.
3. **Browsing and comparison.** atelier.css defines the shared surface and lighting treatment. motion.js orchestrates section reveals. Prices and feature lists stay put. Compact website comparison keeps four rows for scope, design, revisions and support. Full lists are the default. Each service link selects an existing form option. projects.js handles the planner, app options and choice summary. site.js validates and submits, preserving the answers on failed delivery.
4. **Release checks.** Serve the repository root with `python -m http.server 8111 --bind 127.0.0.1`. In a second terminal with Python Playwright and Chromium available, run `python tools/check.py`. Tests intercept the enquiry endpoint and simulate failure and success. No live enquiry is sent. For a supported Playwright browser build, pass its engine name as the first argument.

## Verification boundary

Chromium was exercised at widths from 320 to 1920 CSS pixels including landscape phones. The suite checks page overflow, image decoding, local anchors, service bindings, dialogs, keyboard FAQ controls, validation, retry and form reset. It also exercises the software WebGL path, a missing context, a motion preference change and the offscreen draw pause. A separate axe-core 4.10.3 scan covered the seven pages at 360 and 1440 pixels using WCAG A/AA tags through 2.2. Automated coverage does not replace screen-reader or device testing.

Both Render hosts refused access from the development network. Verification used local checkouts. Firefox and WebKit browser downloads were blocked. After publication, check the production URLs, verify the four external demo destinations and test touch input on iOS Safari and Android. Use an authorised test enquiry to confirm inbox delivery.
