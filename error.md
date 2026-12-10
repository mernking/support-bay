signup and login page is nothing like other page the ui ux is terible.

the auth api is giving error, Server error
There is a problem with the server configuration.

Check the server logs for more information.
nt. Learn more: https://nextjs.org/docs/messages/missing-data-scroll-behavior
[auth][error] MissingSecret: Please define a `secret`. Read more at https://errors.authjs.dev#missingsecret
    at assertConfig (/home/david/.zcode/workspace/draft-dd69e17c-6975-4b51-b151-b5768dfe6859/.next/dev/server/chunks/0zhm_@auth_core_1_aaf7ce4ygl8._.js:3855:16)
    at Auth (/home/david/.zcode/workspace/draft-dd69e17c-6975-4b51-b151-b5768dfe6859/.next/dev/server/chunks/0zhm_@auth_core_1_aaf7ce4ygl8._.js:308:264)
    at process.processTicksAndRejections (node:internal/process/task_queues:104:5)
    at async AppRouteRouteModule.renderToResponse (/home/david/.zcode/workspace/draft-dd69e17c-6975-4b51-b151-b5768dfe6859/node_modules/.pnpm/next@16.5.0_@babel+core@7.29.17_@types+node@20.19.43_react-dom@19.3.1_react@19.3.1__react@19.3.1/node_modules/next/dist/compiled/next-server/app-route-turbo.runtime.dev.js:5:30789)
    at async AppRouteRouteModule.executeRequest (/home/david/.zcode/workspace/draft-dd69e17c-6975-4b51-b151-b5768dfe6859/node_modules/.pnpm/next@16.5.0_@babel+core@7.29.17_@types+node@20.19.43_react-dom@19.3.1_react@19.3.1__react@19.3.1/node_modules/next/dist/compiled/next-server/app-route-turbo.runtime.dev.js:5:35964)
 GET /api/auth/providers 500 in 846ms (next.js: 823ms, application-code: 23ms)
[browser] ClientFetchError: There was a problem with the server configuration. Check the server logs for more information.. Read more at https://errors.authjs.dev#autherror
    at async submit (src/app/login/page.tsx:14:17)
  12 |   async function submit(e: React.FormEvent) {
  13 |     e.preventDefault();
> 14 |     const res = await signIn("credentials", { emai...
     |                 ^
  15 |     if (res?.error) setError("Invalid credentials");
  16 |     else router.push("/dashboard");
  17 |   } (src/app/login/page.tsx:14:17)
[auth][error] MissingSecret: Please define a `secret`. Read more at https://errors.authjs.dev#missingsecret
    at assertConfig (/home/david/.zcode/workspace/draft-dd69e17c-6975-4b51-b151-b5768dfe6859/.next/dev/server/chunks/0zhm_@auth_core_1_aaf7ce4ygl8._.js:3855:16)
    at Auth (/home/david/.zcode/workspace/draft-dd69e17c-6975-4b51-b151-b5768dfe6859/.next/dev/server/chunks/0zhm_@auth_core_1_aaf7ce4ygl8._.js:308:264)
    at async AppRouteRouteModule.renderToResponse (/home/david/.zcode/workspace/draft-dd69e17c-6975-4b51-b151-b5768dfe6859/node_modules/.pnpm/next@16.5.0_@babel+core@7.29.17_@types+node@20.19.43_react-dom@19.3.1_react@19.3.1__react@19.3.1/node_modules/next/dist/compiled/next-server/app-route-turbo.runtime.dev.js:5:30789)
    at async AppRouteRouteModule.executeRequest (/home/david/.zcode/workspace/draft-dd69e17c-6975-4b51-b151-b5768dfe6859/node_modules/.pnpm/next@16.5.0_@babel+core@7.29.17_@types+node@20.19.43_react-dom@19.3.1_react@19.3.1__react@19.3.1/node_modules/next/dist/compiled/next-server/app-route-turbo.runtime.dev.js:5:35964)
 GET /api/auth/error 500 in 54ms (next.js: 18ms, application-code: 35ms)