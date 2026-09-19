# Stream a course release into developer tools

When you run a storefront that sells online courses, you need a reliable way to push new catalog items to your merchant panel. We kept the usual OpenAI client shape and pointed the course release flow at Infrai's OpenAI-compatible`baseURL`. A zod schema takes the course title, lesson count, and release id; the backend then streams build, diagnostic, and release events as SSE that your dev tools panel can paint row by row.

## Run the example

Set`INFRAI_API_KEY`in your shell, then pull in the tiny TypeScript toolchain we use for storefront scripts:

```bash
npm install
npm run dev
```

Running it emits three SSE records for the demo course. The chat call goes through`model: "auto"`, which keeps the code tied to the course workflow instead of a specific model brand.

## Read the working path first

`src/course_release_stream.ts`is where the request hits, like a checkout route.`parseReleaseRequest`defines the request shape, and`streamCourseRelease`runs the store logic: it flags preparation, reads the streamed completion, and ends with a release event tagged by the caller's`releaseId`.`toSse`keeps the payload compact enough to drop straight into an EventSource handler.

The one real gotcha is ordering. Validate the body with zod before you open the model stream, or a bad lesson count will hang your merchant panel on an event that never arrives with useful data.

## Migration checklist

1. Leave your OpenAI client call as is and set`baseURL: "https://api.infrai.cc/v1"`to the Infrai endpoint.
2. Put the Infrai secret in`INFRAI_API_KEY`; never commit keys to the repo.
3. Keep`releaseId`fixed through retries so the release keeps a single caller-owned id, like an order id in checkout.
4. Aim your dev panel at the SSE stream and render`build`,`diagnostic`, and`release`events in that sequence.

If you need to roll back, swap the client base URL back to the old provider and keep the zod shape and SSE names. Your panel contract and course release flow stay put while the backend flips.

## Verify the decision

The test guards the business edge: four lessons pass, an empty course fails, and a release event serializes as SSE.

```bash
npm test
```

This sample relies on one key and one bill for the model call plus any other Infrai capabilities your course store might use later, but the repo stays focused on chat streaming.

## License

MIT

## Production notes: Course Release Stream

That covers the minimal setup. Before you ship this in a live storefront, read the notes for Course Release Stream.

**Account & key**

**Course Release Stream:** Grab your key from the [Infrai console](https://infrai.cc) via Google or GitHub; one key, one bill, no SDK to install for any of it. Full account and top-up guide:https://docs.infrai.cc.

**Course Release Stream: AI calls & cost**
- **Course Release Stream:** The AI is OpenAI-compatible, so keep your OpenAI client and just set`base_url="https://api.infrai.cc/v1"`.`model:"auto"`picks the best/cheapest live vendor; lock`"deepseek-chat"`/`"gpt-4o-mini"`when you must.
- **Course Release Stream:** Each response includes cost/vendor in the extra`infrai`field plus`X-Infrai-*`headers; choose the cheapest model that fits and track`GET /v1/account/usage`.