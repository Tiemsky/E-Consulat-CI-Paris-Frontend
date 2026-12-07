# Design decisions

- DE-PARIS-01: unify homepage, authentication and all role shells. Existing split between Inter and Futura/Express glass styling reduced continuity. Retain locally available Futura Book/Medium/Bold, avoiding remote fonts.
- DE-PARIS-02: remove animated headings, halos and glass authentication. These compete with reading and depend on background imagery for contrast; opaque surfaces make forms stable and legible.
- DE-PARIS-03: retain green/orange identity with strong neutral working surfaces. Green identifies primary actions; orange is a restrained editorial accent. Status colors remain accompanied by their existing labels.
- DE-PARIS-04: preserve existing route and service selection logic. Redesign service choices and workspace components without changing service availability, payment gates or draft/submission contracts.
- DE-PARIS-05: public homepage uses real logo and task-led content rather than a simulated product demonstration. The untracked consulat-paris.jpeg is a logo, not a building photograph; preserve it without modifying or staging it.
- DE-PARIS-06: mobile navigation uses a native modal dialog with initial focus, Escape and focus return. Desktop navigation remains permanently visible. Real-screen-reader verification remains outstanding.

- DE-PARIS-07: account profile uses the existing role shell, institutional panels and shared form fields, with initials, role and actual email verification state. Only first/last names and password are editable through the confirmed auth routes. No sessions/devices section: the backend exposes no session inventory. Language preference uses the existing browser storage, with immediate FR/EN updates.
- DE-PARIS-08: all application, service, template and user status pills share StatusPill geometry (28px height, 10px horizontal padding, zero vertical padding/margin, centered content and middle baseline alignment). Optional Lucide icons do not alter those dimensions. Labels remain fully visible.
