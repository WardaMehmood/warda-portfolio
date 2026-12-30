# Warda Mehmood, portfolio

An interactive 3D portfolio. Every section has its own small world:

| Section | What you can do |
| --- | --- |
| Hero | Watch the avatar follow your pointer, and scroll to move the sun |
| About | Press a question and read the answer on a 3D badge, or throw the badge |
| Skills | Press the keys of a 3D keyboard |
| Projects | Drive a bus around a small planet and turn over the project cards |
| Experience | Scroll to build a tower, one block for each internship |
| Achievements | Turn the trophy, flip the medals, throw confetti |
| Contact | Open the envelope and write a message |

The text loads first and the 3D follows. Without WebGL, every section shows a flat version.

## Built with

React, TypeScript, Vite, three.js and React Three Fiber.

## Run it

```sh
npm install
npm run dev      # development
npm run build    # production build in dist/
npm run preview  # view the build
```

Facts and links are in `src/content.ts`. Each section is in its own folder in `src/sections/`.
