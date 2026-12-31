# Parmanu Docs

[Read the documentation](https://parmanu-lang.github.io/docs/).

The Angular site builds two editions from the [compiler repository](https://github.com/parmanu-lang/parmanu). The development snapshot and prerelease tag are pinned in build.mjs. Update the development revision after checking the quickstart against a new compiler. Keep the prerelease tied to its original sources.

## Local development

Use Node.js 24 and a full compiler checkout including tags. Set PARMANU_ROOT to the path of that checkout. With Microsoft Edge installed, run the following commands.

```sh
npm ci
npm run build
npm test
```

Set BROWSER to chrome to test in Google Chrome. Serve dist with a static HTTP server to preview. Set SITE to the deployed URL with a trailing slash to repeat the browser tests against production.

## Publishing

The development standard library page reads public `@api` comments in native/expressions.pr and the tested text example at the pinned revision. Update the expected function count in test.mjs when adding an API. The original prerelease predates these comments and has its own overview.

The example API page reads the documented billing.total function from each edition of examples/shop. Its extractor handles that tutorial signature, parameters, result and optional deprecation guidance. It is scoped to this example.

Run `npm run publish:pages` to build, test and copy the site to docs/. Review and commit the updated files with the source changes. GitHub Pages serves docs/ from main after each push. Hash routes preserve deep links on static hosting. Keep the version selector, data filenames and browser tests in sync when adding editions. Use the Deprecated label for superseded workflows and distinguish language design from compiler support.
