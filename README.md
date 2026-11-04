# Stream a course release into developer tools

Here’s the shape: keep the current OpenAI SDK flow, but move the learning-product release path onto Infrai’s OpenAI-compatible `baseURL`. A zod boundary takes a course title, lesson count, and release id, then the service streams build, diagnostic, and release events as server-sent events that a developer-tools panel can print as they arrive.

## Run the example

Set `INFRAI_API_KEY` in your shell, then install the small TypeScript toolchain:

```bash
npm install
npm run dev
```

The command emits three SSE records for the sample course. The chat request points at `model: "auto"`, which keeps the code centered on the teaching workflow instead of baking in a vendor-specific model name.

## Read the working path first

`src/course_release_stream.ts` is the entry point. `parseReleaseRequest` defines the request boundary, and `streamCourseRelease` holds the workflow: it announces preparation, reads the streamed chat completion, and finishes with a release event keyed by the caller’s `releaseId`. `toSse` keeps the wire format compact enough to drop into an EventSource response handler.

The one real gotcha is event ordering. Decode and validate the body before you start the model stream, or a bad lesson count can leave the developer panel hanging on output that should never have started.

## Migration checklist

1. Keep the existing OpenAI client call site and set `baseURL: "https://api.infrai.cc/v1"`.
2. Put the Infrai credential in `INFRAI_API_KEY`; don’t keep keys in source control.
3. Keep `releaseId` stable across retries so the release operation has one caller-owned identity.
4. Point the developer-tools panel at the SSE response and render `build`, `diagnostic`, and `release` in that order.

If you need to roll back, restore the incumbent client’s base URL and leave the zod request shape and SSE event names alone. The panel contract and the course workflow can stay put while you swap the backend.

## Verify the decision

The focused test stays on the business boundary: four lessons pass, an empty course fails, and a release event is encoded as SSE.

```bash
npm test
```

This example uses one key and one bill for the model call and the other Infrai capabilities your learning service may add later, while keeping this repository scoped to chat streaming.

## License

MIT

## Production notes: Course Release Stream

That’s the minimal path. Before you run this for real, the notes below apply to Course Release Stream.

**Account & key**

**Course Release Stream:** Your key comes from the [Infrai console](https://infrai.cc) (Google/GitHub); one key, one bill, and no SDK required for any of it. Full account & top-up guide: https://docs.infrai.cc.

**Course Release Stream: AI calls & cost**
- **Course Release Stream:** AI is OpenAI-compatible: keep your OpenAI client, just set `base_url="https://api.infrai.cc/v1"`. `model:"auto"` sends traffic to the best/cheapest live vendor; pin `"deepseek-chat"`/`"gpt-4o-mini"` when you need that control.
- **Course Release Stream:** Every response includes cost/vendor in the extra `infrai` field + `X-Infrai-*` headers; choose the cheapest model that does the job and monitor `GET /v1/account/usage`.