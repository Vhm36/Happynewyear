# Happy New Year — React

A responsive New Year greeting page built with React and Vite.

## Features
- Animated canvas fireworks.
- Real-time countdown to a selected milestone.
- Add, select, and delete milestones.
- Add and remove greeting messages.
- Upload photos for a responsive gallery and open them in a lightbox.
- Choose local audio, play/pause, and adjust volume.
- Milestones and wishes are saved in browser localStorage.

## Run locally

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
npm run preview
```

Photo and audio files are selected locally in the browser and are not uploaded to a server. They are temporary for the current page session. Milestones and wishes remain in the same browser through localStorage.
