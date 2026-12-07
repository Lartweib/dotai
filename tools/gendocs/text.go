package main

import (
	"regexp"
	"strings"
	"unicode"
)

// The help text of a command is plain text: hard-wrapped, with flags, paths and
// <placeholders> written bare. This file turns it into Markdown that reads the
// way it does in a terminal: flags, paths and commands in code, so that a
// --flag stays two hyphens and a <placeholder> is not read as a tag, and the
// text split into paragraphs.

// Paragraphs longer than maxParagraph are split between sentences, in parts of
// at least minPart characters.
const (
	maxParagraph = 520
	minPart      = 240
)

// paragraphs reflows help text. A blank line ends a paragraph, and so does a
// line that ends a sentence when the next one starts a new one: the help text
// is wrapped by hand, and a sentence that ends a line is where the author moved
// on. What is still longer than maxParagraph is split between its sentences, so
// that no command page opens with a wall of text. The words are the author's.
func paragraphs(text string) []string {
	var out []string
	for _, block := range strings.Split(strings.TrimSpace(text), "\n\n") {
		var cur []string
		lines := strings.Split(block, "\n")
		flush := func() {
			if len(cur) > 0 {
				out = append(out, splitLong(strings.Join(cur, " "))...)
				cur = nil
			}
		}
		for i, line := range lines {
			line = strings.TrimSpace(line)
			if line == "" {
				continue
			}
			cur = append(cur, line)
			if i+1 < len(lines) && endsSentence(line) && startsSentence(strings.TrimSpace(lines[i+1])) {
				flush()
			}
		}
		flush()
	}
	return out
}

func endsSentence(line string) bool {
	return strings.HasSuffix(line, ".") || strings.HasSuffix(line, "?") || strings.HasSuffix(line, "!")
}

func startsSentence(line string) bool {
	for _, r := range line {
		return unicode.IsUpper(r)
	}
	return false
}

var sentenceEnd = regexp.MustCompile(`[.?!] [A-Z]`)

// splitLong breaks a paragraph that is too long at the first sentence end past
// minPart characters, and does the same with what is left.
func splitLong(p string) []string {
	var parts []string
	for len(p) > maxParagraph {
		cut := -1
		for _, m := range sentenceEnd.FindAllStringIndex(p, -1) {
			if m[0]+1 >= minPart {
				cut = m[0] + 1
				break
			}
		}
		if cut < 0 {
			break
		}
		parts = append(parts, p[:cut])
		p = strings.TrimSpace(p[cut:])
	}
	return append(parts, p)
}

// markdown escapes help text for Markdown and puts into code what is code:
// flags, paths, files, placeholders, URLs, variables and the commands named in
// commands. What is already between backticks stays as it is.
func markdown(s string, commands map[string]bool) string {
	parts := strings.Split(s, "`")
	// An odd number of backticks leaves the last one without a partner: it is a backtick in the text, not the start of a code span.
	unpaired := ""
	if len(parts)%2 == 0 {
		unpaired = "\\`" + codify(parts[len(parts)-1], commands)
		parts = parts[:len(parts)-1]
	}
	for i := 0; i < len(parts); i += 2 {
		orig := parts[i]
		parts[i] = codify(orig, commands)
		if i+1 < len(parts) || unpaired != "" { // the space before a backtick the author wrote is kept
			parts[i] += orig[len(strings.TrimRight(orig, " ")):]
		}
	}
	return blockStart(strings.Join(parts, "`") + unpaired)
}

// blockOpener is what turns a paragraph into something else when it starts one: a heading, a list item, a rule, a directive.
var blockOpener = regexp.MustCompile(`^(?:#{1,6}(?:\s|$)|[+-](?:\s|$)|-{3,}|:{3}|(\d{1,9})([.)])(?:\s|$))`)

// blockStart keeps a paragraph that begins like Markdown syntax a paragraph: "# not a heading", "- not a list",
// "1. not a list", "::: not a directive". The character that makes it syntax is escaped, as in "1\." or "\:::".
func blockStart(s string) string {
	m := blockOpener.FindStringSubmatchIndex(s)
	if m == nil {
		return s
	}
	if m[2] >= 0 { // a number: escape its dot or bracket
		return s[:m[4]] + `\` + s[m[4]:]
	}
	return `\` + s
}

// piece is a run of text, in code or not.
type piece struct {
	text string
	code bool
}

func codify(s string, commands map[string]bool) string {
	words := strings.Split(s, " ")
	var ps []piece
	for i := 0; i < len(words); i++ {
		lead, core, tail := splitWord(words[i])
		// "the dotai version" is the product's version, not the command.
		if core == "dotai" && !(i > 0 && (words[i-1] == "the" || words[i-1] == "a")) {
			// The longest run of words that names a command, as "dotai pack update".
			path, n := core, 0
			for j := i + 1; j < len(words); j++ {
				_, c, t := splitWord(words[j])
				next := path + " " + c
				if c == "" || !commands[next] {
					break
				}
				path, n = next, j-i
				if t != "" {
					break
				}
			}
			if n > 0 {
				_, _, t := splitWord(words[i+n])
				ps = append(ps, piece{lead, false}, piece{path, true}, piece{t + " ", false})
				i += n
				continue
			}
		}
		if core != "" && isCode(core) {
			ps = append(ps, piece{lead, false}, piece{core, true}, piece{tail + " ", false})
			continue
		}
		ps = append(ps, piece{words[i] + " ", false})
	}
	var clean []piece
	for _, p := range ps {
		if p.text != "" {
			clean = append(clean, p)
		}
	}
	// "dotai pack add --dir <path>" is one thing: join a command or a flag with the flag or
	// placeholder that follows it, when only a space lies between them.
	var merged []piece
	for i := 0; i < len(clean); i++ {
		p := clean[i]
		for i+2 < len(clean) && clean[i+1].text == " " && clean[i+2].code && joins(p.text, clean[i+2].text) {
			p = piece{p.text + " " + clean[i+2].text, true}
			i += 2
		}
		merged = append(merged, p)
	}
	var b strings.Builder
	for _, p := range merged {
		if p.code {
			b.WriteString("`" + p.text + "`")
		} else {
			b.WriteString(escape(p.text))
		}
	}
	return strings.TrimRight(b.String(), " ")
}

// joins reports whether code b belongs to code a: a flag takes its placeholder, and a
// command takes its flags and placeholders.
func joins(a, b string) bool {
	switch {
	case strings.HasPrefix(a, "--"):
		return strings.HasPrefix(b, "<")
	case strings.HasPrefix(a, "dotai"):
		return strings.HasPrefix(b, "--") || strings.HasPrefix(b, "<")
	}
	return false
}

// splitWord splits a word into its leading punctuation, its core and its
// trailing punctuation, so that "(--yes)," is a flag in brackets and a comma.
func splitWord(w string) (lead, core, tail string) {
	const open = "(\"'["
	const closing = ".,;:!?)\"']"
	i := 0
	for i < len(w) && strings.IndexByte(open, w[i]) >= 0 {
		i++
	}
	j := len(w)
	for j > i && strings.IndexByte(closing, w[j-1]) >= 0 {
		j--
	}
	return w[:i], w[i:j], w[j:]
}

var (
	envName     = regexp.MustCompile(`^\$?[A-Z][A-Z0-9]*_[A-Z0-9_]*\*?(=\S*)?$`)
	versionTag  = regexp.MustCompile(`^v[A-Z]\.[A-Z]\.[A-Z]$`)
	hiddenName  = regexp.MustCompile(`^\.[A-Za-z][\w.\-]*(/[\w.\-<>]*)*/?$`)
	fileLike    = regexp.MustCompile(`^[\w.\-]+\.(json|jsonc|yaml|yml|md|sh|ps1|exe)$`)
	flagName    = regexp.MustCompile(`^--[a-z][a-z0-9_-]*(=\S*)?$`)
	pathName    = regexp.MustCompile(`^(\./|/)[\w.\-<>/:]*$|^[\w\-]+(\.[\w\-]+)+/[\w.\-<>/:]*$`)
	urlOrRemote = regexp.MustCompile(`^([a-z]+://|git@)`)
	placeholder = regexp.MustCompile(`<[^<>]+>`)
)

// isCode reports whether a word of help text is a flag, a path, a file, a
// placeholder, a URL, a variable or a version tag.
func isCode(w string) bool {
	switch {
	case flagName.MatchString(w), envName.MatchString(w), versionTag.MatchString(w):
		return true
	case urlOrRemote.MatchString(w), placeholder.MatchString(w), strings.Contains(w, "${"):
		return true
	case strings.HasPrefix(w, "~/"), hiddenName.MatchString(w), fileLike.MatchString(w), pathName.MatchString(w):
		return true
	}
	return false
}

// entity is what Markdown would read as a character reference: "&amp;", "&#35;", "&copy;".
var entity = regexp.MustCompile(`^&#?[A-Za-z0-9]+;`)

// escape makes prose safe in Markdown with backslashes, never entities, so that
// a copy keeps the text. A backslash is escaped, so that what follows it is not;
// an ampersand only where it would start a character reference; an underscore
// only where it could open or close emphasis (not inside a word).
func escape(s string) string {
	rs := []rune(s)
	var b strings.Builder
	for i, r := range rs {
		switch r {
		case '*', '<', '>', '[', ']', '|', '\\':
			b.WriteByte('\\')
		case '&':
			if entity.MatchString(string(rs[i:])) {
				b.WriteByte('\\')
			}
		case '_':
			inWord := i > 0 && i+1 < len(rs) && isWordRune(rs[i-1]) && isWordRune(rs[i+1])
			if !inWord {
				b.WriteByte('\\')
			}
		}
		b.WriteRune(r)
	}
	return b.String()
}

func isWordRune(r rune) bool { return unicode.IsLetter(r) || unicode.IsDigit(r) }

// sentence capitalises the first letter and ends a flag's usage with a full
// stop: cobra writes it as a lower-case fragment, which a list of flags reads
// better as a sentence.
func sentence(s string) string {
	s = strings.TrimSpace(s)
	if s == "" {
		return s
	}
	if r := []rune(s); unicode.IsLower(r[0]) {
		r[0] = unicode.ToUpper(r[0])
		s = string(r)
	}
	if !strings.ContainsAny(s[len(s)-1:], ".:!?") {
		s += "."
	}
	return s
}
