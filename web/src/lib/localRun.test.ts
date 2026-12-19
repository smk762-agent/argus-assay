/**
 * How the Makefile and docker-compose.yaml run assay and its mock on this machine, read as text: what each listens on
 * and which pages the mock takes writes from.
 */
import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

const makefile = readFileSync(new URL("../../../Makefile", import.meta.url), "utf8");
const compose = readFileSync(new URL("../../../docker-compose.yaml", import.meta.url), "utf8");

/**
 * Each address a `docker run` in the Makefile publishes on, however it is spelled: `-p x`, `-p=x`, `-px`,
 * `--publish x` or `--publish=x` (pack-argus-assay-f98582d771, pack-argus-assay-d7c14fb7f9, pack-argus-assay-a80cc565ac).
 */
function makePublished(text: string): string[] {
  return [...text.matchAll(/(?<![\w-])(?:-p(?:=|\s+)?|--publish(?:=|\s+))(\S+)/g)].map((m) => m[1]);
}

/**
 * Each entry of each `ports:` list in a compose file (comment lines between them skipped), quoted or not, with any
 * trailing comment dropped (pack-argus-assay-897a28032e). An entry this can't read comes back whole, so it fails the
 * address check rather than being skipped. Flow style, a comment on the key, and CRLF are not skipped
 * (pack-argus-assay-42ca0143fd).
 */
function composePublished(text: string): string[] {
  const norm = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  const out: string[] = [];
  for (const m of norm.matchAll(/^([ \t]*)ports:[ \t]*([^\n]*)$/gm)) {
    const indent = m[1].length;
    const inline = m[2].replace(/#.*$/, "").trim();
    // Flow style (`ports: ["0.0.0.0:1:1"]`) or any other inline value is unreadable, so the address
    // check fails instead of the port being skipped (pack-argus-assay-ca596923e2).
    if (inline) {
      out.push(inline);
      continue;
    }
    const lines = norm.slice((m.index ?? 0) + m[0].length + 1).split("\n");
    for (const line of lines) {
      if (line.trim() === "" || /^[ \t]*#/.test(line)) continue;
      if ((line.match(/^[ \t]*/)?.[0].length ?? 0) <= indent) break;
      const item = line.match(/^[ \t]*-[ \t]+(.*)$/);
      if (!item) {
        out.push(line.trim());
        continue;
      }
      const entry = item[1].match(/^(?:"([^"]*)"|'([^']*)'|([^\s"'#]+))\s*(?:#.*)?$/);
      out.push(entry ? (entry[1] ?? entry[2] ?? entry[3]) : item[1]);
    }
  }
  return out;
}

describe("running assay locally", () => {
  // pack-argus-assay-441a9876c6: `make dev` is the host's loopback, as the mock is; the LAN is DEV_HOST=0.0.0.0.
  it("publishes every port on an address, loopback unless DEV_HOST says otherwise", () => {
    const published = makePublished(makefile);
    expect(published.length).toBeGreaterThan(0);
    for (const p of published) expect(p, p).toMatch(/^(?:127\.0\.0\.1|\$\(DEV_HOST\)):/);
    expect(makefile).toMatch(/^DEV_HOST \?= 127\.0\.0\.1$/m);
    // `--hostname`, `--hostname=` and `-H` (with or without `=`) are the same flag. `-P` publishes every port.
    expect(makefile).not.toMatch(/(?:^|[\s=])(?:--hostname(?:=|\s+)|-H(?:=|\s+))0\.0\.0\.0\b/);
    expect(makefile).not.toMatch(/(?<![\w-])(?:-P|--publish-all)(?![\w-])/);
  });

  // pack-argus-assay-46f45e46b6: in compose too, so the mock (which checks no token) isn't on the LAN through the page.
  it("publishes the compose services on loopback unless WEB_HOST says otherwise", () => {
    const published = composePublished(compose);
    expect(published.length).toBeGreaterThan(1);
    for (const p of published) expect(p, p).toMatch(/^(?:127\.0\.0\.1|\$\{WEB_HOST:-127\.0\.0\.1\}):/);
  });

  // pack-argus-assay-f98582d771, pack-argus-assay-897a28032e: no spelling of a published port slips past the reader.
  it("reads every published port, however it is written", () => {
    expect(makePublished("$(call RUN,-p 127.0.0.1:1:1 -p=0.0.0.0:2:2 --publish 0.0.0.0:3:3 --publish=0.0.0.0:4:4 -p127.0.0.1:5:5 -e X)")).toEqual([
      "127.0.0.1:1:1",
      "0.0.0.0:2:2",
      "0.0.0.0:3:3",
      "0.0.0.0:4:4",
      "127.0.0.1:5:5",
    ]);
    expect(makePublished("--no-p x node -e 1")).toEqual([]);
    expect(makePublished("docker run -H 0.0.0.0 --hostname=0.0.0.0 -P")).toEqual([]);
    const yaml = [
      "services:",
      "  web:",
      "    ports:",
      "      # a comment line",
      '      - "127.0.0.1:1:1"  # web',
      "      - '0.0.0.0:2:2' # quoted once",
      "      - 0.0.0.0:3:3 # bare",
      "      - 0.0.0.0:4:4",
      "      - target: 5",
      "",
    ].join("\n");
    expect(composePublished(yaml)).toEqual(["127.0.0.1:1:1", "0.0.0.0:2:2", "0.0.0.0:3:3", "0.0.0.0:4:4", "target: 5"]);
    // pack-argus-assay-42ca0143fd: a flow list, a comment on the key, and CRLF are not skipped.
    expect(composePublished('services:\n  web:\n    ports: ["0.0.0.0:9:9"]\n')).toEqual(['["0.0.0.0:9:9"]']);
    expect(composePublished('services:\n  web:\n    ports:  # web\n      - "127.0.0.1:8:8"\n')).toEqual(["127.0.0.1:8:8"]);
    expect(composePublished('services:\r\n  web:\r\n    ports:\r\n      - "127.0.0.1:7:7"\r\n')).toEqual(["127.0.0.1:7:7"]);
  });

  // pack-argus-assay-c441300dcb: the mock's origins follow the port assay is served on, not a fixed 3108.
  it("lets the mock take writes from assay on the port it is served on", () => {
    expect(compose).toMatch(/MOCK_ORIGINS=\$\{MOCK_ORIGINS:-http:\/\/localhost:\$\{PORT:-3108\},http:\/\/127\.0\.0\.1:\$\{PORT:-3108\}\}/);
    expect(makefile).toMatch(/^export MOCK_ORIGINS \?= http:\/\/localhost:\$\(PORT\),http:\/\/127\.0\.0\.1:\$\(PORT\)$/m);
  });

  // pack-argus-assay-942548eea2: the page is told the tape's URL from TAPE_DIR, which `make pages` keeps under web/public/.
  it("serves the static demo's tape from where `make tape` wrote it", () => {
    expect(makefile).toMatch(/^TAPE_URL = \/\$\(patsubst web\/public\/%,%,\$\(TAPE_DIR\)\)$/m);
    expect(makefile).toMatch(/ifeq \(\$\(filter web\/public\/%,\$\(TAPE_DIR\)\),\)\n\$\(error TAPE_DIR must be under web\/public\//);
    expect(makefile).toMatch(/NEXT_PUBLIC_ASSAY_TAPE_URL=\$\(TAPE_URL\) /);
  });

  // pack-argus-assay-295b06478c: `make clean` must not rm -rf a path the caller points outside the repo.
  it("refuses to clean a path outside the repo", () => {
    expect(makefile).toMatch(
      /ifneq \(\$\(filter clean,\$\(MAKECMDGOALS\)\),\)\nifeq \(\$\(filter web\/public\/%,\$\(TAPE_DIR\)\),\)\n\$\(error TAPE_DIR must be under web\/public\/ for `make clean`/,
    );
    expect(makefile).toMatch(/\$\(error TAPE_DIR must not contain \.\. \(\$\(TAPE_DIR\)\)\)/);
    expect(makefile).toMatch(/\$\(error DRY_OUT must stay inside the repo, not \$\(DRY_OUT\)\)/);
    expect(makefile).toMatch(/\$\(error DRY_OUT must not contain \.\. \(\$\(DRY_OUT\)\)\)/);
  });

  it("does not turn the fixture mock on in the example env", () => {
    const env = readFileSync(new URL("../../../.env.example", import.meta.url), "utf8");
    expect(env).toMatch(/^COMPOSE_PROFILES=$/m);
  });
});
