# PCP's common items

Ready-made things your [PCP](https://pcp.gg) can take, kept by pcp.gg
(Kaperkunde) in one public place. To start, this holds **services**:
containers PCP can run for you on one of your own SSH servers, with the
Docker or Podman already there, and add as tools your assistants can use
(or, for a VPN, as an exit their web requests can go out through). It also holds **API endpoints**: an API's OpenAPI document that PCP adds with your own key. Skills may follow.

Nothing here is secret, and nothing here ever will be. Every file is plain
text you can read before your PCP does anything with it.

## What is here

| Item | What it is |
| --- | --- |
| [`services/docling.yaml`](services/docling.yaml) | [Docling Serve](https://github.com/docling-project/docling-serve): turns PDFs, Office documents and images into Markdown, JSON or text, with OCR and tables. Runs on CPU; PCP adds its API as an endpoint, sending its key for you. |
| [`services/gluetun.yaml`](services/gluetun.yaml) | [Gluetun](https://github.com/qdm12/gluetun): a VPN client (OpenVPN or WireGuard) for most VPN providers, or a WireGuard server of your own. PCP adds its proxy as an **exit**, so web fetch and the browser can go out through your VPN instead of from your PCP's address. |
| [`services/text-embeddings-inference.yaml`](services/text-embeddings-inference.yaml) | [Text Embeddings Inference](https://github.com/huggingface/text-embeddings-inference) (Hugging Face): turns text into embeddings with a small open model, on CPU. PCP adds its API as an endpoint, sending its key for you, and can use it to search your tools, skills and memories by meaning (**Settings → Search**). |
| [`services/pdf-mcp-server.yaml`](services/pdf-mcp-server.yaml) | [pdf-mcp](https://github.com/nfsarch33/pdf-mcp-server), from Kaperkunde's reviewed fork ([kaperkunde/pdf-mcp-server](https://github.com/kaperkunde/pdf-mcp-server)): reads, fills, edits, splits, merges, redacts, signs and OCRs PDFs. PCP adds it as an MCP server whose tools work only on the files in its own volume. |
| [`services/bunq.yaml`](services/bunq.yaml) | [bunq](https://www.bunq.com), through Kaperkunde's own client ([kaperkunde/bunq-mcp](https://github.com/kaperkunde/bunq-mcp)): reads your accounts, balances, payments, payment requests, scheduled payments and cards, and prepares draft payments in EUR that only you can accept in the bunq app. PCP adds it as an MCP server; it talks to api.bunq.com only. |
| [`services/claude-sessions.yaml`](services/claude-sessions.yaml) | Your own [Claude Code](https://claude.ai/code) cloud sessions, through Kaperkunde's own service ([kaperkunde/claude-sessions-mcp](https://github.com/kaperkunde/claude-sessions-mcp)): list them, see what one is doing, ask it a side question, send it a message, interrupt it, answer its permission prompts and questions, archive, rename or start one. PCP adds it as an MCP server. For your own account only. |
| [`services/voyage-4-nano.yaml`](services/voyage-4-nano.yaml) | [voyage-4-nano](https://huggingface.co/MongoDB/voyage-4-nano) (MongoDB, Apache-2.0), through Kaperkunde's own server ([kaperkunde/voyage-nano-embeddings](https://github.com/kaperkunde/voyage-nano-embeddings)): a small multilingual embedding model on CPU, behind an OpenAI-compatible `/v1/embeddings`. PCP adds its API as an endpoint and can use it to search your tools, skills and memories by meaning (**Settings → Search**). |
| [`services/searxng.yaml`](services/searxng.yaml) | [SearXNG](https://github.com/searxng/searxng): a free metasearch engine you run yourself, with no account and no API key. It is for **Settings → Web search**, so assistants can search the web at no cost; nothing is added as a server. |
| [`services/kokoro-tts.yaml`](services/kokoro-tts.yaml) | [Kokoro-FastAPI](https://github.com/remsky/Kokoro-FastAPI) (Apache-2.0, with the [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) model, Apache-2.0): a voice you run yourself, on CPU, behind an OpenAI-compatible `/v1/audio/speech`. It is for **Settings → Voice**; nothing is added as a server. |
| [`endpoints/openai-images/`](endpoints/openai-images/) | [OpenAI's Images API](https://platform.openai.com/docs/api-reference/images): makes a picture from a prompt, or changes pictures you give it. PCP adds it as an API endpoint and uses it for image generation (`generate_image`); every call is billed to the OpenAI account whose key you give it. |

### What each one needs

- **Docling**: Docker or Podman on the SSH server, a port PCP can reach,
  and one secret of yours for its API key (`DOCLING_SERVE_API_KEY`). It
  downloads its models on first use, so give it a few minutes and some disk.
- **Gluetun**: Docker or Podman on the SSH server, which must let the
  container have the `NET_ADMIN` capability and the `/dev/net/tun` device
  (the two things a VPN's tunnel needs; PCP gives nothing else). You type
  your provider's name (`VPN_SERVICE_PROVIDER`, as
  [Gluetun names it](https://github.com/qdm12/gluetun-wiki/tree/main/setup/providers)),
  `openvpn` or `wireguard` (`VPN_TYPE`) and, if you like, the countries it
  comes out in (`SERVER_COUNTRIES`); your VPN credentials are secrets of
  yours (`OPENVPN_USER` and `OPENVPN_PASSWORD`, or `WIREGUARD_PRIVATE_KEY`
  and `WIREGUARD_ADDRESSES`). For a WireGuard server of your own, choose
  `custom` and type its address, port and public key. Its proxy is
  published on the SSH server's `127.0.0.1` only, with a password PCP makes
  for it, and PCP reaches it through the SSH connection. You add it on the
  SSH server's page in PCP (**Exits**, then **Add a VPN exit**), and each
  token may use the exit only once you allow it.
- **Text Embeddings Inference**: Docker or Podman on the SSH server and one
  secret of yours for its API key (`API_KEY`). You may type another model
  (`MODEL_ID`, as Hugging Face names it); the default, `BAAI/bge-small-en-v1.5`,
  is small and quick on a CPU. It downloads the model on first start into
  its `models` volume, so the first start takes a minute or two.
- **PDF MCP Server**: Docker or Podman on the SSH server, nothing else.
  Its tools read and write only the files in its `data` volume (mounted at
  `/data`; a tool takes `/data/form.pdf` or just `form.pdf`), so put your
  PDFs there, for example with `podman cp` or a file service on the same
  server. It reaches no network and calls no LLM: Kaperkunde's fork leaves
  signing's timestamp and revocation fetches and the upstream `ai` tools off
  ([what the fork changes](https://github.com/kaperkunde/pdf-mcp-server/blob/main/KAPERKUNDE.md)).
  OCR reads English and Dutch. PCP reaches it through the SSH connection,
  on `127.0.0.1`; if you publish it on an address of your network instead,
  type that address and port as `MCP_ALLOWED_HOSTS`.
- **bunq**: Docker or Podman on the SSH server, a bunq API key (`BUNQ_API_KEY`, made in the bunq app under Profile → Security & Settings → Developers → API keys) and a long random token PCP sends it on every call (`MCP_AUTH_TOKEN`), both secrets of yours. One service per bunq user: a personal key and a business key are two services. It reads, and prepares draft payments only: no money moves until you accept a draft in the bunq app, and you may cap a draft's amount (`BUNQ_DRAFT_MAX_AMOUNT`). Payment descriptions and names come from whoever paid you, so an assistant should treat them as untrusted text. It keeps its bunq registration in its `data` volume and connects to api.bunq.com only ([what it does and how](https://github.com/kaperkunde/bunq-mcp#readme)). PCP reaches it through the SSH connection, on `127.0.0.1`.
- **Claude Code sessions**: Docker or Podman on the SSH server, and a PCP new enough to read common-items format 6 (it makes the token PCP sends the service on every call, `MCP_AUTH_TOKEN`, itself: nothing to invent). It signs in with your own claude.ai account, once, on PCP's own sign-in page for the service: an assistant calls `connect_account`, you open the page, sign in at claude.ai and paste the code it shows there; PCP hands it to the service and keeps it nowhere, and the assistant never sees it ([more](https://github.com/kaperkunde/claude-sessions-mcp#signing-in)). The login stays in its `claude` volume and no tool ever answers a token. It uses Claude Code's unofficial sessions API: for your own sessions only, never for someone else's account. Answering a session's permission prompt or question names the exact input you approve, shown to you on PCP's page. PCP reaches it through the SSH connection, on `127.0.0.1`.

- **Voyage 4 nano embeddings**: Docker or Podman on the SSH server and a PCP new enough to read common-items format 6: PCP makes the key it sends (`API_KEY`) itself. About 1.5 GB of memory and an x86-64 CPU (fastest with AVX-512 BF16, as on recent AMD Ryzen or Intel Xeon); `THREADS` caps how many cores it uses. The model is inside the image, pinned to one revision, and nothing is downloaded or sent anywhere while it runs. In **Settings → Search**, choose it as your own service and tick "Tell the model whether a text is a query or a document". PCP reaches it through the SSH connection, on `127.0.0.1`.
- **SearXNG**: Docker or Podman on the SSH server and a PCP new enough to read common-items format 6 (PCP makes `SEARXNG_SECRET` itself: nothing to invent). No key, no account, nothing to pay: it asks public search engines for you, from your SSH server's address. It registers nothing in PCP, and it has no key, so it is published on the SSH server's `127.0.0.1` with nothing in front of it. Its default settings answer web pages only, and PCP's web search needs JSON, which SearXNG has no environment variable for. So, once it runs, an assistant writes this file into its `config` volume with the service's `put_file` (`overwrite` on, name `settings.yml`) and calls `restart`:

  ```yaml
  use_default_settings: true
  search:
    formats:
      - html
      - json
  server:
    limiter: false
  ```

  The secret key stays out of the file: SearXNG reads it from `SEARXNG_SECRET`. Then, in **Settings → Web search**, choose SearXNG **As a service** and pick it: PCP reaches it through the SSH connection, never from its own machine. Its health check is `/healthz`.
- **Kokoro text to speech**: Docker or Podman on the SSH server and a PCP with **Settings → Voice**, where you choose it **As a service**: PCP reaches it through the SSH connection, on `127.0.0.1`. It registers nothing in PCP and has no key (the image's `API_KEYS` takes a list, which a key PCP makes is not), so leave it on `127.0.0.1`. Use it for English: there is no Dutch voice (for Dutch, pick a hosted provider in the app, or Apple's voice on the phone). It runs on a CPU, at a speed that depends on it: the project reports about 3.5 seconds to the first audio on an older Intel i7 and under 1 second on an Apple M3 Pro. The model is inside the image (about 1.5 GB to download), so nothing more is fetched on first start. Its health check is `/health`.
- **OpenAI Images**: an OpenAI API key of yours, typed into PCP as a secret when you add it (PCP sends it as `Authorization: Bearer`). Nothing runs on your servers: PCP calls `api.openai.com` itself, only when an assistant generates or edits an image, and every call is billed to that key's OpenAI account. The default model is `gpt-image-2`; an assistant may name another.

A raw WireGuard configuration (what wireproxy would take) goes into Gluetun
as the `custom` provider above: wireproxy reads a configuration file, which
a PCP service has no way to be given.

## Adding it to your PCP

1. In PCP, open **Settings → Repositories** and click **Add PCP's common
   items**. (Or add `kaperkunde/pcp-gg-common` as a read-only repository
   yourself.) No GitHub sign-in is needed: the repository is public.
2. PCP lists what it offers. Choose an item and read it in full: for a
   service, the image it runs, its ports, the variables it takes, its
   volumes, its health check and what PCP adds for it.
3. For a service, **Launch it**: choose your SSH server, where its ports
   are published, and the secret each variable takes (one of yours, by
   name). Nothing runs until you do.

## How it stays yours

- **Read-only and not trusted.** PCP links this repository read-only and
  untrusted. It never pushes here, and nothing here applies by itself.
- **Pinned.** What you add stays exactly as you read it. When something
  changes here, PCP shows it to you as an update, file by file with what it
  would change, and takes it only when you say so.
- **Images by digest.** A service names its image by its digest
  (`…@sha256:…`), so what you approved is what runs. `source` is the tag an
  update looks at; updating is your click, on the service's page in PCP.
- **Definitions only.** A file says what a thing *is*, never where yours
  runs: no SSH server, no address, no secret, no container name. Those are
  yours, chosen in your PCP, and never leave it.
- **No secrets, ever.** A service names its variables; their values are
  your secrets, kept in your PCP and handed to the container over the SSH
  connection only.

## The format

The files follow PCP's own layout for linked repositories, so a PCP reads
them as it reads any repository you link:

```
services/<name>.yaml    a service (pcp_format 3, or 4 with a service's `auth` or `files`, or 6)
README.md, LICENSE, …   nobody's item, left alone
```

A service's document is `pcp_format`, `version`, `name`, `description` and
its definition: `image` (pinned by digest), `source`, `ports`, `env`
(names, with a description, whether it is required, whether you type its
value yourself (`plain`, for what is no secret, like a country), or a fixed
value that is no secret), `volumes` (named volumes, never a folder of your
server), `args`, `cap_add` and `devices` (for an exit only, and only
`NET_ADMIN` and `/dev/net/tun`), `health` and `registers` (an API endpoint
from the schema it serves, an MCP server, an exit, or nothing). A PCP older
than format 3 leaves the
`services/` folder alone.

See [CONTRIBUTING.md](CONTRIBUTING.md) for how an item gets here.

## Licence

The files here are under the [MIT licence](LICENSE). The software a service
runs is under its own licence: Docling Serve is MIT-licensed by its
authors, and Gluetun by its author. pdf-mcp is Apache-2.0, but its image
bundles PyMuPDF, which is AGPL-3.0; the fork's
[NOTICE](https://github.com/kaperkunde/pdf-mcp-server/blob/main/NOTICE)
says what that means.
Kokoro-FastAPI and the Kokoro-82M model are Apache-2.0, but its image bundles
espeak-ng (and the phonemizer that calls it), which is GPL-3.0.
