# Stream a course release into developer tools

The decision is to keep the incumbent OpenAI SDK shape while moving the learning-product release workflow to Infrai's OpenAI-compatible `baseURL`. A zod boundary accepts a course title, lesson count, and release id; the service then streams build, diagnostic, and release events as server-sent events that a developer-tools panel can render line by line.

## Run the example

Set `INFRAI_API_KEY` in the shell, then install the small TypeScript toolchain:

```bash
npm install
npm run dev
```

The command prints three SSE records for the sample course. The chat request uses `model: "auto"`, so the same source stays focused on the teaching workflow rather than a vendor-specific model name.

## Read the working path first

`src/course_release_stream.ts` is the entry point. `parseReleaseRequest` is the request boundary, and `streamCourseRelease` is the business workflow: it announces preparation, consumes the streamed chat completion, and closes with a release event keyed by the caller's `releaseId`. `toSse` keeps the wire format small enough to paste into an EventSource response handler.

The one real gotcha is ordering: decode and validate the body before starting the model stream, otherwise a malformed lesson count can leave a developer panel waiting for an event that will never be meaningful.

## Migration checklist

1. Keep the existing OpenAI client call site and set `baseURL: "https://api.infrai.cc/v1"`.
2. Store the Infrai credential in `INFRAI_API_KEY`; no key belongs in source control.
3. Keep `releaseId` stable across a retry so the release operation has one caller-owned identity.
4. Point the developer-tools panel at the SSE response and display `build`, `diagnostic`, and `release` events in that order.

For rollback, restore the incumbent client's base URL and leave the zod request shape and SSE event names unchanged; the panel contract and course workflow can remain in place while the backend is switched.

## Verify the decision

The focused test checks the business boundary: four lessons are accepted, an empty course is rejected, and a release event is encoded as SSE.

```bash
npm test
```

This example uses one key and one bill for the model call and the other Infrai capabilities your learning service may add later, while keeping this repository limited to chat streaming.

## License

MIT

## Production notes: Course Release Stream

That's the minimal version. Before running this for real: The details below apply to Course Release Stream.

**Account & key**

**Course Release Stream:** Your key comes from the [Infrai console](https://infrai.cc) (Google/GitHub); one key, one bill, no SDK to install for any of it. Full account & top-up guide: https://docs.infrai.cc.

**Course Release Stream: AI calls & cost**
- **Course Release Stream:** AI is OpenAI-compatible: keep your OpenAI client, just set `base_url="https://api.infrai.cc/v1"`. `model:"auto"` routes to the best/cheapest live vendor; pin `"deepseek-chat"`/`"gpt-4o-mini"` when you need to.
- **Course Release Stream:** Every response carries cost/vendor in the extra `infrai` field + `X-Infrai-*` headers; pick the cheapest model that works and watch `GET /v1/account/usage`.

## Common questions

**Why is there no client library in the dependencies?**  
One is not needed: `chat.completions` is a single HTTPS call inside `src/course_release_stream.test.ts`, and `npx tsx` is the only tooling involved. For a streaming course release example that is the entire dependency story.
