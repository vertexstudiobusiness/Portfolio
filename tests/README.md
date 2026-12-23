# Testing the agency site

Serve the repository root with `python -m http.server 8020`. Use a separate terminal with Python Playwright and its browsers installed. Chromium tests use the system Chromium binary when present.

```sh
python tests/agency.py chromium
python tests/agency.py firefox
python tests/agency.py webkit
python tests/glass.py
```

The agency tests intercept the Web3Forms endpoint before loading the page. They simulate a failed request and a successful retry without sending an email. Keep the intercept in place and use fictional test data. Each browser checks responsive layouts, navigation, package choices, form validation and the static hero. The graphics test exercises WebGL2 in Chromium using SwiftShader, including context loss. It counts draw calls to check for offscreen work.

The site has no build step. The hero uses motion.css for layout, motion.js for the user's motion preference, and sculpture.js for the optional WebGL2 canvas. The still in compact/glass.webp is a transparent capture of the default mesh at rest. If the shader changes, capture the canvas at 960 × 960 after the initial turn settles, with a transparent background and no pointer hover. Keep the CSS shadow separate.

Use a real phone to evaluate drag feel, device heat and battery use. Live Web3Forms delivery requires a separate inbox check.
