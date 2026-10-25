#!/usr/bin/env python3
"""Serve this collection through a local HTTPS CID-subdomain gateway.

Forwards the original Pinata metadata/image bytes; never rewrites metadata.
No wallet access, blockchain writes, local image substitution, or general proxy.
See local-nft-gateway.md for certificate setup and MetaMask instructions.
"""
import argparse
import hashlib
import json
import re
import ssl
import threading
import urllib.error
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
METADATA_CID = 'bafybeia33nhwz2g4fut2iatgrsdzgbcg7pg5qh7ow7ry7gsp4aoq2s4ylu'
IMAGE_CID = 'bafybeigubjamznw3cys7nnwrq5sclsxo73n6im3vf6ax4lwpkambolapju'
UPSTREAM = 'https://beige-joint-horse-902.mypinata.cloud/ipfs/'
MAX_BYTES = 24 * 1024 * 1024
_cache = {}
_lock = threading.Lock()


def content_type(cid, path):
    pattern = r'/(10|[1-9])\.json' if cid == METADATA_CID else r'/images/(10|[1-9])\.png'
    if cid not in (METADATA_CID, IMAGE_CID) or not re.fullmatch(pattern, path):
        raise ValueError('Only this collection\'s original metadata and images are served.')
    return 'application/json' if cid == METADATA_CID else 'image/png'


def retrieve(cid, path):
    kind = content_type(cid, path)
    key = (cid, path)
    with _lock:
        cached = _cache.get(key)
    if cached is not None:
        return kind, cached
    request = urllib.request.Request(UPSTREAM + cid + path, headers={
        'User-Agent': 'Art42-Local-Gateway/1.0',
        'Accept': kind,
    })
    with urllib.request.urlopen(request, timeout=20) as response:
        body = response.read(MAX_BYTES + 1)
    if len(body) > MAX_BYTES:
        raise ValueError('Upstream response exceeds the collection size limit.')
    token_id = int(re.search(r'(\d+)\.', path).group(1))
    if kind == 'application/json':
        data = json.loads(body)
        expected = f'ipfs://{IMAGE_CID}/images/{token_id}.png'
        if (data.get('image') != expected or data.get('artist') != 'hkarrach'
                or '42' not in data.get('name', '')):
            raise ValueError('Upstream response does not match the expected NFT metadata.')
    else:
        catalog = json.loads((ROOT / 'assets/collection.json').read_text())
        expected_hash = next(item['artwork_sha256'] for item in catalog['items']
                             if item['token_id'] == token_id)
        if not body.startswith(b'\x89PNG\r\n\x1a\n') or hashlib.sha256(body).hexdigest() != expected_hash:
            raise ValueError('Upstream image does not match the original artwork SHA-256.')
    with _lock:
        _cache[key] = body
    print(f'Fetched original {cid}{path}: {len(body)} bytes', flush=True)
    return kind, body


class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        self.respond()

    def do_HEAD(self):
        self.respond(head=True)

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS')
        self.end_headers()

    def respond(self, head=False):
        host = urlsplit('https://' + self.headers.get('Host', '')).hostname
        allowed = {f'{cid}.ipfs.localhost': cid for cid in (METADATA_CID, IMAGE_CID)}
        if host not in allowed:
            self.send_error(404, 'Use an exact collection CID.ipfs.localhost URL.')
            return
        url = urlsplit(self.path)
        if url.query or url.fragment:
            self.send_error(400, 'Query parameters are not supported.')
            return
        try:
            content_type(allowed[host], url.path)
        except ValueError as error:
            self.send_error(404, str(error))
            return
        try:
            kind, body = retrieve(allowed[host], url.path)
        except Exception as error:
            print(f'Upstream failed: {type(error).__name__}: {error}', flush=True)
            self.send_error(502, 'Pinata retrieval failed; no replacement content was served.')
            return
        self.send_response(200)
        self.send_header('Content-Type', kind)
        self.send_header('Content-Length', str(len(body)))
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Cache-Control', 'public, max-age=3600')
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.end_headers()
        if not head:
            self.wfile.write(body)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--cert', type=Path, default=ROOT / '.tools/nft-gateway/cert.pem')
    parser.add_argument('--key', type=Path, default=ROOT / '.tools/nft-gateway/key.pem')
    parser.add_argument('--port', type=int, default=9443)
    parser.add_argument('--check', action='store_true', help='Check original token #6 upstream bytes, then exit.')
    args = parser.parse_args()
    if args.check:
        try:
            retrieve(METADATA_CID, '/6.json')
            retrieve(IMAGE_CID, '/images/6.png')
        except Exception as error:
            parser.exit(1, f'FAIL: {error}\nNo wallet settings changed.\n')
        print('PASS: original metadata and full artwork retrieved; artwork SHA-256 matches.')
        return
    if not args.cert.is_file() or not args.key.is_file():
        parser.error('Create the local certificate first; see documentation/local-nft-gateway.md.')
    context = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
    context.minimum_version = ssl.TLSVersion.TLSv1_2
    context.load_cert_chain(args.cert, args.key)
    server = ThreadingHTTPServer(('127.0.0.1', args.port), Handler)
    server.socket = context.wrap_socket(server.socket, server_side=True)
    print(f'Local HTTPS gateway listening on 127.0.0.1:{args.port}', flush=True)
    print(f'MetaMask gateway URL after HTTPS checks pass: https://localhost:{args.port}', flush=True)
    print('Original Pinata bytes only. Stop with Ctrl+C.', flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == '__main__':
    main()
