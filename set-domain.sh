#!/bin/sh
# Usage: ./set-domain.sh https://steelshield.example.com
# Replaces the placeholder domain in index.html, robots.txt and sitemap.xml.
set -e
[ -z "$1" ] && { echo "Usage: $0 https://karakasilgin.github.io/steelshield"; exit 1; }
D="${1%/}"
for f in index.html robots.txt sitemap.xml; do sed -i.bak "s|https://karakasilgin.github.io/steelshield|$D|g" "$f" && rm -f "$f.bak"; done
echo "Domain set to $D"
