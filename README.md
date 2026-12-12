# Jitapps

Twenty local-first browser apps, each in a folder at the repository root. Open
`index.html` for the suite launcher, or go straight to an app folder.

## Run locally

Clone with submodules so the shared browser runtime and local relay are present:

```sh
git clone --recurse-submodules https://github.com/BDUG/jitapps.git
cd jitapps
python3 rabbithole/server/server.py --static-root .
```

Open `http://127.0.0.1:8000/`. The shared runtime, relay, SDKs, desktop shell,
and development tools live in the [`rabbithole`](https://github.com/BDUG/rabbithole)
submodule.

## Apps

| Folder | App |
| --- | --- |
| [`automatextiX`](automatextiX/) | Visual workflows and automation |
| [`cncfiX`](cncfiX/) | CNCF landscape diagrams |
| [`codeiX`](codeiX/) | Code editing and browser coding agent |
| [`colabriX`](colabriX/) | Collaborative whiteboards |
| [`designiX`](designiX/) | Graphic design |
| [`formiX`](formiX/) | Formula notebooks |
| [`graphiX`](graphiX/) | SVG graphics |
| [`markiX`](markiX/) | Markdown and reStructuredText editing |
| [`mergiX`](mergiX/) | File comparison and merging |
| [`mindiX`](mindiX/) | Mind maps |
| [`muxiX`](muxiX/) | Agent task boards |
| [`photiX`](photiX/) | Image editing |
| [`presentiX`](presentiX/) | Presentation editing |
| [`projectiX`](projectiX/) | Project planning |
| [`reportiX`](reportiX/) | Research and reports |
| [`sheetiX`](sheetiX/) | Spreadsheets |
| [`shelliX`](shelliX/) | AI-assisted shell workspace |
| [`sketchiX`](sketchiX/) | Diagrams and sketches |
| [`textiX`](textiX/) | Document editing |
| [`vidiX`](vidiX/) | Video and motion editing |
