import { execFileSync } from "node:child_process"
import { existsSync, readFileSync } from "node:fs"
import { join, posix } from "node:path"

import { describe, expect, it } from "vitest"

// PCP's own modules: run.sh copies this file to where they are.
import { imageRepository } from "../services/definition"
import { readRepo } from "./documents"
import { findPersonalData } from "./personal-data"

const root = process.env.COMMON_ROOT!
const paths = execFileSync(
  "git",
  ["ls-files", "-z", "--cached", "--others", "--exclude-standard"],
  { cwd: root, encoding: "utf8" },
)
  .split("\0")
  .filter((path) => path && existsSync(join(root, path)))
const files = Object.fromEntries(
  paths.map((path) => [path, readFileSync(join(root, path), "utf8")]),
)
const { items, problems } = await readRepo(files)

describe("PCP", () => {
  it("reads every item", () => {
    expect(items.length).toBeGreaterThan(0)
    expect(problems).toEqual([])
  })

  it("finds no secret in any file", () => {
    // Where it is, never what it is: a log is public.
    const found = (secret: boolean) =>
      findPersonalData(files)
        .filter(({ kind }) => (kind === "token") === secret)
        .flatMap(({ label, locations }) =>
          locations.map(({ path, line }) => `${path}:${line}: ${label}`),
        )
    const personal = found(false)

    // Advice only: a path inside a container or an example address is a hit.
    if (personal.length > 0) {
      console.warn(
        `Not a failure, for a person to look at:\n${personal.join("\n")}`,
      )
    }

    expect(found(true)).toEqual([])
  })
})

describe("README.md", () => {
  const links = [...files["README.md"]!.matchAll(/\]\(([^)\s]+)\)/g)]
    .map((match) => match[1]!)
    .filter((link) => !/^([a-z][a-z0-9+.-]*:|#)/i.test(link))
    .map((link) => posix.normalize(link.replace(/[?#].*$/, "")))

  it("links to every item", () => {
    const missing = items
      .map(({ kind, name }) =>
        kind === "service" ? `services/${name}.yaml` : `${kind}s/${name}/`,
      )
      .filter((path) => !links.includes(path))
    expect(missing).toEqual([])
  })

  it("links to no file that is not there", () => {
    const broken = links.filter(
      (link) =>
        !paths.some(
          (path) =>
            path === link || path.startsWith(`${link.replace(/\/$/, "")}/`),
        ),
    )
    expect(broken).toEqual([])
  })
})

const MANIFESTS = [
  "application/vnd.oci.image.index.v1+json",
  "application/vnd.oci.image.manifest.v1+json",
  "application/vnd.docker.distribution.manifest.list.v2+json",
  "application/vnd.docker.distribution.manifest.v2+json",
].join(", ")

/** A registry's answer for an image's manifest, with an anonymous token. */
async function manifestStatus(image: string): Promise<number> {
  const repository = imageRepository(image)
  const reference = image.slice(repository.length + 1) || "latest"
  const [first, ...rest] = repository.split("/")
  const named = rest.length > 0 && /[.:]|^localhost$/.test(first!)
  const host = named ? first! : "docker.io"
  const path = named ? rest.join("/") : repository
  // Docker Hub's official images are under library/.
  const url =
    host === "docker.io"
      ? `https://registry-1.docker.io/v2/${path.includes("/") ? path : `library/${path}`}/manifests/${reference}`
      : `https://${host}/v2/${path}/manifests/${reference}`
  const ask = (headers: Record<string, string> = {}) =>
    fetch(url, {
      method: "HEAD",
      headers: { accept: MANIFESTS, ...headers },
      signal: AbortSignal.timeout(15_000),
    })
  const answer = await ask()
  const challenge = answer.headers.get("www-authenticate") ?? ""

  if (answer.status !== 401 || !/^bearer /i.test(challenge)) {
    return answer.status
  }

  const { realm, ...query } = Object.fromEntries(
    [...challenge.matchAll(/(\w+)="([^"]*)"/g)].map((m) => [m[1], m[2]]),
  )
  const login = await fetch(`${realm}?${new URLSearchParams(query)}`, {
    signal: AbortSignal.timeout(15_000),
  })

  if (!login.ok) {
    return login.status
  }

  const { token, access_token } = await login.json()
  return (await ask({ authorization: `Bearer ${token ?? access_token}` }))
    .status
}

describe("the registry has", () => {
  const images = items
    .flatMap((item) =>
      item.kind === "service"
        ? [item.definition.image, item.definition.source]
        : [],
    )
    .filter((image) => image !== undefined)

  it.concurrent.each(images)(
    "%s",
    { retry: 2, timeout: 60_000 },
    async (image) => {
      expect(await manifestStatus(image)).toBe(200)
    },
  )
})
