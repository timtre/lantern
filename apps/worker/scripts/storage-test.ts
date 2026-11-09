import { getObjectText, putObject } from "@lantern/storage";

const key = "test/hello.md";
await putObject(key, "# Hello\n\nThis came back from MinIO.", "text/markdown");
console.log(await getObjectText(key));
