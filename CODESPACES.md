# Codespaces quick start

This repository is configured to install dependencies and start the browser game automatically when a Codespace is created or resumed.

- Create a Codespace from the `main` branch.
- Wait for the `3000` forwarded port to open in a browser.
- If the browser does not open, use the Ports panel and open port `3000`.
- To let friends join, change port `3000` visibility to `Public` and share the forwarded URL.

If automatic startup did not happen, open the integrated terminal **inside GitHub Codespaces** and run:

```bash
npm run dev
```

No local Node.js or Rust installation is required.
