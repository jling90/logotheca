# CLI Tools Skill

**Available Tools**: `rg` (ripgrep) and `jq` for code search and JSON processing

## Overview

This skill documents powerful CLI tools available in the development environment for efficient code searching and JSON manipulation.

---

## ripgrep (`rg`)

**Purpose**: Blazingly fast code search tool that replaces `grep` for all searching tasks.

**Why use rg over grep**:
- ✅ Faster than grep (uses parallelism and mmap)
- ✅ Respects `.gitignore` by default
- ✅ Better regex support
- ✅ Colored output
- ✅ Supports file type filtering
- ✅ Can replace matches (print only, doesn't modify files)

### Common Usage Patterns

#### 1. Basic Search

```bash
# Search for a pattern across all files
rg "function generateAuthUrl"

# Case-insensitive search
rg -i "oauth"

# Search with line numbers (enabled by default)
rg -n "import.*zod"
```

#### 2. File Type Filtering

```bash
# Search only TypeScript files
rg --type ts "interface Session"

# Search only test files
rg --glob "*.test.ts" "describe.*OAuth"

# Search with multiple globs
rg --glob "*.{ts,tsx}" "export.*Router"

# Exclude pattern
rg --glob "!*.test.ts" "TODO"
```

#### 3. Context Lines

```bash
# Show 3 lines before and after each match
rg -C 3 "exchangeCodeForTokens"

# Show 5 lines after match
rg -A 5 "export function"

# Show 2 lines before match
rg -B 2 "throw new Error"
```

#### 4. Output Modes

```bash
# Show only filenames (no match content)
rg -l "clearSessionFromCookies"

# Show only match content (not whole line)
rg -o "did:plc:[a-z0-9]+"

# Count matches per file
rg -c "async function"
```

#### 5. Search and Replace (Display Only)

**IMPORTANT**: `rg --replace` **does NOT modify files**. It only prints the replacement result.

```bash
# Show what replacements would look like
rg "async \(\) => \(" --replace "() => Promise.resolve(" tests/

# With capture groups
rg "const (\w+) = await fetch" --replace "const $1 = fetch"

# Literal $ requires $$
rg "price" --replace "$$10"
```

**To actually modify files**, pipe rg output to other tools or use `sed`/`perl`:

```bash
# Using sed for in-place replacement
sed -i 's/old/new/g' filename.ts

# Using rg with xargs and sed
rg -l "pattern" | xargs sed -i 's/old/new/g'
```

#### 6. Multiline Patterns

```bash
# Match across multiple lines
rg -U "interface.*\{[\s\S]*?\}" --multiline

# Match function definitions spanning lines
rg -U "export async function.*\n.*Promise" --multiline
```

### Real Examples from Logotheca

```bash
# Find all OAuth-related functions
rg "function.*[Oo]auth" src/lib/atproto/

# Find all Zod schemas
rg "z\.object\(" --type ts

# Find all TODO comments, excluding test files
rg "TODO:" --glob "!*.test.ts"

# Count uses of eslint-disable (for lint audit)
rg -c "eslint-disable"

# Find all async functions without await
rg "async.*\{[\s\S]*?throw" src/server/services/

# Search for JSON parsing that needs Zod schemas
rg "JSON\.parse" --type ts --glob "!*.test.ts"
```

---

## jq

**Purpose**: Command-line JSON processor for parsing, filtering, and transforming JSON data.

### Common Usage Patterns

#### 1. Pretty-Print JSON

```bash
# Format JSON file
jq '.' package.json

# Format JSON from curl
curl https://api.example.com/data | jq '.'

# Compact output (no pretty-print)
jq -c '.' data.json
```

#### 2. Extract Fields

```bash
# Get a single field
jq '.version' package.json

# Get nested field
jq '.scripts.build' package.json

# Get array element
jq '.dependencies | keys[0]' package.json
```

#### 3. Filter and Map

```bash
# Filter array
jq '.[] | select(.status == "active")' users.json

# Map array (transform each element)
jq '[.[] | {name: .name, id: .id}]' users.json

# Get keys
jq 'keys' package.json
```

#### 4. Combine with Other Tools

```bash
# Check OAuth token expiry from response
curl -s https://oauth-server/token | jq '.expires_in'

# Extract DID from AT Protocol response
curl -s https://pds.example.com/xrpc/... | jq '.did'

# Parse Next.js build output
next build --json | jq '.warnings'
```

### Real Examples from Logotheca

```bash
# Check installed dependencies
jq '.dependencies' package.json

# Get all script names
jq '.scripts | keys' package.json

# Check TypeScript compiler options
jq '.compilerOptions.strict' tsconfig.json

# Extract version for tagging
jq -r '.version' package.json

# Check if package is private
jq '.private' package.json

# Parse Drizzle migration metadata
jq '.tables' drizzle/meta/_journal.json

# Debug OAuth token response (in tests)
echo '{"access_token":"...","expires_in":3600}' | jq '.'
```

---

## Skill Guidelines

### When to Use These Tools

**Use `rg` for**:
- All code searching (replace grep entirely)
- Finding function/class definitions
- Locating imports
- Auditing patterns (eslint-disable, TODO, console.log)
- Checking for specific error patterns

**Use `jq` for**:
- Parsing package.json, tsconfig.json
- Debugging API responses (curl + jq)
- Extracting configuration values
- Validating JSON structure

### Performance Tips

**ripgrep**:
- Default behavior is already fast (respects .gitignore)
- Use `--type` instead of `--glob` when possible (faster)
- Use `-l` (files-with-matches) when you only need filenames
- Use `--files` to list files without searching

**jq**:
- Use `-r` (raw output) for strings without quotes
- Use `-c` (compact) for one-line JSON output
- Pipe multiple jq commands instead of complex filters

---

## Common Pitfalls

### ripgrep

❌ **DON'T** use grep/grep commands - use rg instead
❌ **DON'T** expect rg --replace to modify files (it only prints)
❌ **DON'T** forget to escape special regex characters

✅ **DO** use rg for all searches
✅ **DO** use rg -l when you only need filenames
✅ **DO** combine rg with xargs for bulk operations

### jq

❌ **DON'T** forget quotes around jq filter expressions
❌ **DON'T** try to modify JSON in place (jq is read-only)
❌ **DON'T** use jq for non-JSON data

✅ **DO** use jq -r for raw string output
✅ **DO** pipe jq output to other commands for modification
✅ **DO** test complex jq filters incrementally

---

## Integration with Claude Code Workflow

1. **Code Search**: Always prefer `rg` over `Grep` tool when searching multiple files
2. **File Discovery**: Use `rg --files` instead of `find` for listing files
3. **JSON Parsing**: Use `jq` to extract data from JSON files/API responses
4. **Bulk Operations**: Combine `rg -l` with `xargs` and `sed` for refactoring

**Example Workflow**:
```bash
# 1. Find all files with pattern
rg -l "async.*no.*await" src/

# 2. Extract specific lines with context
rg -B 2 -A 2 "async function.*\{" src/server/services/

# 3. Verify JSON configuration
jq '.compilerOptions.strict' tsconfig.json

# 4. Apply fixes (using sed)
rg -l "pattern" | xargs sed -i 's/old/new/g'
```
