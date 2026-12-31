# Warda Mehmood | 3D portfolio

An interactive 3D portfolio for Warda Mehmood, UI/UX designer, software engineer and software engineering student. Every section is a small 3D scene that you can play with.

| Section | What you can do |
| --- | --- |
| Hero | Watch the avatar follow your pointer, and scroll to move the sun |
| About | Press a question and read the answer on a 3D badge, or drag and throw the badge |
| Skills | Press the keys of a 3D keyboard |
| Projects | Drive a bus around a small planet and turn over the project cards |
| Experience | Scroll to build a tower, one block for each internship |
| Achievements | Turn the trophy, flip the medals, throw confetti |
| Contact | Open the envelope and write a message |

## Tools and frameworks

| Tool | Used for |
| --- | --- |
| [React 19](https://react.dev) and TypeScript | Page, sections and state |
| [three.js](https://threejs.org) | Drawing 3D in the browser with WebGL |
| [React Three Fiber](https://r3f.docs.pmnd.rs) | Writing three.js scenes as React components |
| [drei](https://drei.docs.pmnd.rs) | Studio reflections on the trophy stage |
| GLSL | The shader that moves the avatar |
| CSS Modules | Layout, card flips and the opening animation |
| [Vite](https://vite.dev) | Development server and production build |

There is no animation library and no physics engine. The movement is written in the project itself.

## How the 3D is made

**Models.** There are no downloaded 3D models. The bus, planet, keyboard, trophy, tower and envelope are built in code from boxes, cylinders and spheres, outlines pushed into thick shapes, tubes along curves, and profiles spun around an axis. Fixed parts are merged into a few meshes, so the graphics card has less to draw.

**Avatar.** The avatar starts as a flat cartoon picture, cut into eight layers such as head, irises, eyelids, hair and body. Each layer has a depth map, which gives the flat picture some volume. The layers are baked into one mesh of about 7,000 points, and a vertex shader turns the head, moves the eyes and closes the eyelids.

**Lettering.** The keycaps, the badge and the road signs are drawn on a 2D canvas and used as textures.

**Light.** Each scene has a soft sky light and a main light that casts shadows. In the hero, the light changes with the position of the sun.

## How the animation works

| Animation | Technique |
| --- | --- |
| Avatar head and body | Damped springs follow the pointer: eyes first, then head, then shoulders |
| Badge on its strap | Rope simulation (Verlet integration) with gravity, stretch and spin |
| Keyboard keys | A spring for each key |
| Bus and planet | The planet turns under the bus, and a spring stops it at each project |
| Tower | Blocks fall with gravity, then squash and sway when they land |
| Confetti | Many paper pieces drawn together with instancing |
| Envelope | Springs open the flap and bring out the letter |

The scenes are updated on every frame with `useFrame`.

## Speed and accessibility

- The text loads first. The 3D code arrives later, in separate files.
- A 3D canvas exists only near its section, and draws only while it is on screen.
- Without WebGL, every section shows a flat version.
- If the visitor's system asks for reduced motion, the animation is reduced.

## Run it

You need [Node.js](https://nodejs.org) 22.12 or newer.

```sh
npm install
npm run dev      # development
npm run build    # type check and production build in dist/
npm run preview  # view the build
```

In development, `/?only=about` shows a single section.

## Deploy

Every push to `main` builds the site and publishes it on GitHub Pages, using the GitHub Actions workflow in `.github/workflows/deploy.yml`.

## Where things are

```text
src/
  content.ts     all text, facts and links
  avatar/        avatar mesh, shader and movement
  lib/           3D canvas, lazy loading and error guards
  sections/      one folder for each section
```

The contact form sends messages through [Web3Forms](https://web3forms.com). Put its access key in `formKey` in `src/content.ts`. Without a key, the form opens the visitor's own email app.
