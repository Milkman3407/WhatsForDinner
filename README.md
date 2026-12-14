# What's for Dinner?

A dinner wheel and shared cookbook for two. Spin for dinner, check off ingredients, or open **Our cookbook** to browse dishes and switch meals on or off. Every included meal gets an equal chance on each spin, so repeats are possible.

## Plan the week

- Tap or click the wheel itself (or focus it and press Enter or Space) and choose **Add to week** or **Spin again**. You can also open a meal in the cookbook and add it directly.
- Open **My week** to see Monday through Sunday. Use the arrows to change weeks. Tap an empty day to spin specifically for that day. Re-spinning keeps the chosen day.
- Pick an occupied day when adding a dinner to replace it, or use **×** beside a dinner to remove it. Both ask for confirmation. Turning a meal off on the wheel leaves scheduled dinners intact.
- Tap a planned dinner to jump to its ingredients in **Prep list**. Each date has its own checkmarks, separate from the cookbook. Removing or replacing a dinner clears its prep progress.
- **Copy week** copies a text menu. **Copy list** includes all ingredients grouped by day. Paste either into a message to share it.

Plans are saved per browser on this site. They do not sync between devices. Clearing site data also clears saved plans.

## Publish on GitHub Pages

1. Push the site files to the root of the `main` branch of `Milkman3407/WhatsForDinner`.
2. In GitHub, open **Settings → Pages**. Under **Build and deployment**, choose **Deploy from a branch**.
3. Select **main** and **/ (root)**, then **Save**.
4. Wait for the Pages deployment to finish in **Actions**. Open the address shown in **Settings → Pages**. The expected address is `https://milkman3407.github.io/WhatsForDinner/`.

Subsequent commits to main publish automatically. Treat the menu and artwork as public. No account is needed to spin on a public site.

## Add your own dinners

Open [meals.json](./meals.json) on GitHub and click the pencil icon. Add a comma after the last meal's closing brace, then paste a new entry before the final `]`.

```json
{
  "id": "chicken-tacos",
  "name": "Chicken Tacos",
  "emoji": "🌮",
  "ingredients": ["½ lb chicken breast", "6 tortillas", "1 tbsp taco seasoning", "½ cup salsa"]
}
```

- Give each meal a unique, stable ID using lowercase letters, digits and hyphens. Short names fit best on the wheel. The full name appears in the cookbook and result.
- Include at least one ingredient. The starter portions are for two.
- Optionally put your own square SVG, PNG or WebP in `art/` and add a field like `"art": "chicken-tacos.svg",` before the ingredients. Use lowercase letters, digits and hyphens in the filename. Without artwork the wheel uses your emoji or a tomato.
- To remove a meal, delete its entire object and adjust the surrounding commas. JSON requires double quotes and no trailing commas. An empty collection is `[]`.
- Commit to main and refresh the page after deployment. If the menu fails to load, check for missing commas, duplicate IDs or empty ingredients.

The menu is shared. Switches and checkmarks stay in the current browser until you change them or clear site data. Use **Include all** in the cookbook or **Clear checks** in a meal to reset them. Private browsing or blocked storage may limit persistence.

## Run locally

From the repository root, run `python3 -m http.server 8000 --bind 127.0.0.1` and open `http://127.0.0.1:8000/`. Use HTTP so the browser can fetch the menu. No package installation or build is required.

To check an edit, run `python3 -m json.tool meals.json > /dev/null` and reload the page. Check that the new dish appears in the cookbook, switch off the other meals and spin. Verify the result and ingredients, then choose **Include all**. With more than 20 meals the wheel hides names for space, and above 48 it shows colored slices only.

The bundled Fraunces and DM Sans fonts are distributed under the SIL Open Font License. See the licenses in `fonts/`.
