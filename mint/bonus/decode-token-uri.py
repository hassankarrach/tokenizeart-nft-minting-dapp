#!/usr/bin/env python3
"""Decode a copied bonus tokenURI into JSON and SVG without network access."""
import base64
import binascii
import json
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


def decode(uri, prefix):
    if not isinstance(uri, str) or not uri.startswith(prefix):
        raise ValueError(f'Expected URI prefix: {prefix}')
    return base64.b64decode(uri[len(prefix):], validate=True)


def main():
    if sys.stdin.isatty():
        print('Paste the complete tokenURI(1), without Remix labels or quotes:', flush=True)
    uri = sys.stdin.read().strip() if not sys.stdin.isatty() else input().strip()
    metadata = json.loads(decode(uri, 'data:application/json;base64,'))
    if (not isinstance(metadata, dict) or metadata.get('artist') != 'hkarrach'
            or metadata.get('name') != '42 - On-chain Edition'):
        raise ValueError('Metadata does not match the bonus edition name and artist.')
    svg = decode(metadata.get('image'), 'data:image/svg+xml;base64,')
    element = ET.fromstring(svg)
    if element.tag != '{http://www.w3.org/2000/svg}svg':
        raise ValueError('The embedded image is not an SVG document.')
    output = ROOT / 'artifacts/bonus/decoded'
    output.mkdir(parents=True, exist_ok=True)
    (output / 'metadata.json').write_text(json.dumps(metadata, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    (output / 'artwork.svg').write_bytes(svg)
    print(f'Name: {metadata["name"]}\nArtist: {metadata["artist"]}\nComplete SVG: {len(svg)} bytes')
    print(f'Wrote {output / "metadata.json"}\nWrote {output / "artwork.svg"}')
    print('Decoded without network requests. Show the live tokenURI and ownerOf calls as evidence.')


if __name__ == '__main__':
    try:
        main()
    except (ValueError, binascii.Error, ET.ParseError) as error:
        print(f'Cannot decode bonus tokenURI: {error}', file=sys.stderr)
        sys.exit(1)
