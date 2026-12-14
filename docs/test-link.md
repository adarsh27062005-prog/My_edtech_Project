# The private test link

- Host: Vercel free plan, project `curio-playtest`, https://curio-playtest.vercel.app
- Locked by `curio/src/proxy.ts`. The code is the project's `TEST_KEY` setting, with a copy in `tools/test-link-code.txt`
  on the developer's computer. It is never in this repository, which is public.
- The NCERT chapter text is uploaded from the computer with the app. It is not in the repository, so do **not**
  connect the Vercel project to GitHub: a build from GitHub would have no story text.
- To update the link after a change, in `curio/`: `vercel deploy --prod --yes --scope projects-5744`
- To change the code: replace `TEST_KEY` in Vercel and deploy again. Every old link stops working.
- Before a public release: get NCERT's permission or remove the text, then remove the lock and the `noindex` header.
