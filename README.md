# Vehicle Parking Fee Calculator

A responsive, installable parking fee calculator with a shared Supabase parking history. It has no sign-in or account creation.

## Features

- Calculate parking duration, started hours, and estimated fee.
- Treat an exit time earlier than the entry time as the next day.
- Save vehicle label, entry/exit timestamps, rates, and fee to Supabase.
- Show the shared parking history with Previous/Next pagination.
- Calculate while offline; saving and loading shared records requires internet.
- Install as a PWA on supported browsers and devices.

The sample rate rule is: first started hour uses the first-hour rate; every following started hour uses the extra-hour rate. Default values are ₱40 and ₱20. Confirm your instructor's required rules before changing these defaults.

## Connect the shared database

1. Open the Supabase project you want this app to use.
2. Copy that project's **Project URL** and **Publishable key** into `supabase-config.js`. The Publishable key is for browser code; never use a Secret or `service_role` key.
3. In Supabase **SQL Editor → New query**, paste all of `supabase_schema.sql` and run it once. It creates the `parking_records` table and its access rules.
4. Open the app through VS Code Live Server or its published HTTPS GitHub Pages URL. Enter a calculation while online; it should appear under **Parking history**.

## Shared data notice

Because this version has no login, all visitors to the app use the same history. Anyone who can open the app can read the saved records and add more. Do not enter sensitive real plate or customer information in this public demo. The database rules allow public reading and adding, but not editing or deleting records.

## Files

- `index.html`, `style.css`, `app.js` — web/PWA interface and calculator
- `supabase-config.js` — Project URL and Publishable key
- `supabase_schema.sql` — shared parking table and database permissions
- `manifest.json`, `service-worker.js`, icons — installation and offline app shell
- `vehicle_parking_fee_calculator.py` — standalone Python command-line version; it does not connect to the web database
