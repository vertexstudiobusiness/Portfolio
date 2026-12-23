# Vertex Studio

[Vertex Studio](https://vertexstudio.onrender.com/) designs websites, online stores and mobile apps for businesses in India. This repository contains the studio’s public portfolio, interactive project planner and pricing guides.

- [Explore the 3D portfolio](https://vertexstudio.onrender.com/work/) for UNIXARK Creation and Living World.
- [Compare website packages](https://vertexstudio.onrender.com/#up-plans) or [estimate a project](https://vertexstudio.onrender.com/#planner).
- [Contact Vertex Studio](https://vertexstudio.onrender.com/#contact) for a quote.

## Local development

Serve the repository root with a static HTTP server. No build step is required.

```sh
python3 -m http.server 3000
```

Open [localhost:3000](http://localhost:3000/). The full site uses WebGL and motion effects. Static artwork and HTML keep the portfolio and pricing available when those effects are unavailable.

## Publishing

Publish the repository root so each directory’s `index.html` resolves at its public URL. Keep the canonical URLs and [sitemap](https://vertexstudio.onrender.com/sitemap.xml) in sync when adding pages. Preserve the Google verification file and the homepage verification tag across deployments.
