# ZEX World

A first playable browser prototype of Zemary X Neighborhood. Walk or drive around five houses, visit your home, open the live ZEX System site on the phone, and find the plot reserved for a future stadium. This is a visual first pass, not the final neighborhood: the larger world, other cities and countries, stadium, match experience and Firestore integration are not implemented yet. The new neighborhood center is a visual-only square; its shops are closed and cannot yet be used.

The prototype begins enlarging the walkable neighborhood; its detailed layout remains unfinished until roadmap point #4. It now explores a more urban Zemary X with neutral streets, layered modern houses with small gardens, a public square, decorative storefronts and a distant skyline. Walk east (toward the right side of the street) to find the square. Its clock follows Cairo civil time on the device (including daylight saving), with sunrise fixed at 06:00 and sunset at 18:00 year-round. At night the moon provides soft shadows, and visible streetlights, porch lamps, shop lights and the home interior provide local lighting. All fixtures keep a lightweight visible glow and pool of light at night, including from a distance. Every fixture also has a fixed point light that illuminates the scene regardless of where the visitor stands. These point lights do not cast their own shadows and can leak through walls; the larger number of simultaneous lights may cost more performance, especially on phones. Night lighting and mobile performance still need visual review on real devices.

Movement uses simplified ground-level collisions for buildings, furniture, trunks, poles, planters, benches and the parked car; the car also checks its footprint. This is not a full physics simulation: some small decorative details are not solid, and there is no gravity, impact response or destructible objects. If there is no clear space to exit the car, move it before exiting. Third-person camera clipping is reduced around registered scene geometry. Test the entrance, driving and camera on the target device.

## Run locally

Requires Node.js 20.19+ or 22.12+.

```sh
npm install
npm run dev
```

Open the address printed by Vite in a browser. For a phone on the same network, use the printed network address if your computer's firewall allows it. The website inside the phone needs an internet connection.

## Visitor

Choose a temporary display name on the welcome screen. It appears above the visitor in third-person view; names reset on reload and opening the help screen lets you choose another for the current visit. There are no accounts or Firestore identity integration yet. The fixed default visitor has the agreed stylized human shape and casual outfit; appearance customization comes later.

## Controls

- **Walk:** W/A/S/D or arrow keys. Click the 3D world and move the mouse to look; press Escape to release the mouse.
- **Car:** Approach it and press E to enter or exit. W/S accelerate and reverse; A/D steer.
- **Views:** V or the Change view button switches between first- and third-person.
- **World clock:** Click the clock at the top (press Escape first if the mouse is captured). Drag the time slider, enter an exact time, or choose a preset to preview. Preview continues at one game minute per real minute. Choose **Return to Cairo time** to go live; a reload also resets the temporary preview. The device clock must be accurate for live Cairo time.
- **Phone:** P or the Phone button opens ZEX System. Close it with the X or Escape.
- **Touch:** Rotate your phone to landscape for the clearest layout. Move with the left joystick and drag the world to look. Use VIEW to change camera; ENTER or EXIT appears when you can use the car. The phone button opens ZEX System.
- **Controller:** Left stick moves/steers, right stick looks, A (Xbox) / Cross (PlayStation) interacts, B / Circle changes view, and Y / Triangle opens or closes the phone. Controller support varies by browser and device.

The phone embeds `https://zex-system.web.app/` directly. It requires the external site's embedding policy to continue allowing it. An external-link fallback is provided. ZEX World does not connect directly to Firestore or write to ZEX System.

## Production / Vercel

`npm test` runs visitor, movement-collision, walking-animation and Cairo-time lighting checks. `npm run build` generates the static site in `dist/`. On Vercel, import the repository and use the Vite framework preset (build command `npm run build`, output directory `dist`). No Firebase credentials or environment variables are needed for this prototype. Test on your target mobile devices and controllers before publishing.
