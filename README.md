# Kiln City

A calorie and nutrient tracker for Indian food, played as a game: good days bring power back to a ruined city.

Live app: https://kiln-city.vercel.app

## Credits

**Idea, concept and direction: Satyam.** The idea is entirely his: an Indian food tracker with photo calories, nutrient gaps and personal goals, played as a game about rebuilding a ruined city. He also set the requirements and game rules and chose the design.

**Made with AI.** The code, story text, artwork, sounds and food-data corrections were produced by Claude, an AI by Anthropic, using Claude Code, under his direction. Photo estimates in the app use Google Gemini.

## License

Copyright (c) 2026 Satyam. All rights reserved. You may not copy, reuse or republish this project without written permission. See [LICENSE](LICENSE) and [THIRD_PARTY.md](THIRD_PARTY.md).

## Run it

- iPhone: install Expo Go, join the same Wi-Fi as this computer, run `./phone.sh` and scan the QR code.
- Browser: `./phone.sh --web`

Docker must be running.

## Test it

- `npm test` checks search, nutrients and suggestions
- `npm run test:db` checks targets, XP, levels, streaks, awards and access rules. It resets the local database.
- `npm run typecheck`

## Where things are

- `src/app` screens, `src/components`, `src/lib`
- `supabase/migrations/*_schema.sql` tables, targets and all game rules, calculated on the server
- `supabase/migrations/*_config.sql` XP values, quests, bosses, districts and awards
- `supabase/functions/scan` photo estimates with Gemini (free tier)
- `data` builds the food database from the Indian Nutrient Databank and USDA FoodData Central

## Put it online

1. Create a Supabase project, then `npx supabase link` and `npx supabase db push`.
2. `npx supabase secrets set GEMINI_API_KEY=...` and `npx supabase functions deploy scan`
3. Put the project's URL and publishable key in `.env.local`.
4. `npx eas-cli@latest build -p ios` needs an Apple Developer account.

## Data

To rebuild the food database, save the databank from https://www.anuvaad.org.in/indian-nutrient-databank/ as `data/indb.xlsx`.

Vijayakumar et al. 2024, Indian Nutrient Databank. The download page calls it open access but states no licence, so ask Anuvaad before selling this app. USDA data is public domain. Open Food Facts is ODbL and needs attribution. Targets follow ICMR-NIN 2020.
