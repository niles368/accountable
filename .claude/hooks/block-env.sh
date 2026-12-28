#!/bin/bash
# Project-local PreToolUse hook: block any edit/write to .env files.
# Reads the tool-invocation JSON from stdin, extracts tool_name + file_path,
# and exits non-zero (blocking) when the target is .env or .env.*.

set -euo pipefail

input="$(cat)"

tool_name="$(printf '%s' "$input" | grep -o '"tool_name":"[^"]*"' | head -1 | cut -d'"' -f4)"
file_path="$(printf '%s' "$input" | grep -o '"file_path":"[^"]*"' | head -1 | cut -d'"' -f4)"

basename="$(basename -- "$file_path")"

if [ -n "$file_path" ] && printf '%s' "$basename" | grep -qE '^\.env(\..+)?$'; then
    case "$tool_name" in
        Edit|Write|NotebookEdit)
            echo "BLOCKED: $tool_name on .env files is not allowed (.env / .env.*)" >&2
            exit 1
            ;;
    esac
fi

exit 0
