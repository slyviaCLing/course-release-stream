import assert from "node:assert/strict";
import { parseReleaseRequest, toSse } from "./course_release_stream.js";

const request = parseReleaseRequest({ courseTitle: "TypeScript Basics", lessonCount: 4, releaseId: "lesson-cutover" });
assert.equal(request.lessonCount, 4);
assert.throws(() => parseReleaseRequest({ courseTitle: "", lessonCount: 0, releaseId: "" }));
assert.match(toSse({ type: "release", message: "ready" }), /^event: release\ndata:/);
console.log("release boundary checks passed");
