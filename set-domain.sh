#!/bin/sh
# Usage: ./set-domain.sh https://steelshield.example.com
# Replaces the placeholder domain in index.html, robots.txt and sitemap.xml.
set -e
[ -z "$1" ] && { echo "Usage: $0 https://your-domain"; exit 1; }
D="${1%/}"
for f in index.html robots.txt sitemap.xml; do sed -i.bak "s|https://YOUR-DOMAIN|$D|g" "$f" && rm -f "$f.bak"; done
echo "Domain set to $D"
