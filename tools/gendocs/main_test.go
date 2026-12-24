package main

import (
	"os"
	"path/filepath"
	"slices"
	"strings"
	"testing"
	"unicode/utf8"

	"github.com/spf13/cobra"

	"github.com/lartweib/dotai/internal/cli"
)

// A command has a page named after its path, and only a command a user can run has one: not a hidden command, not
// help. The tree is written out here, so a walk that skips a level, or a file name that changes, fails the test.
func TestOnePagePerRunnableCommand(t *testing.T) {
	run := func(*cobra.Command, []string) {}
	root := &cobra.Command{Use: "dotai", Short: "the root", Run: run}
	add := &cobra.Command{Use: "add <url>", Short: "add a pack", Run: run}
	pack := &cobra.Command{Use: "pack", Short: "work with packs"}
	list := &cobra.Command{Use: "list", Short: "list packs", Run: run}
	secret := &cobra.Command{Use: "secret", Short: "not for the docs", Hidden: true, Run: run}
	pack.AddCommand(list)
	root.AddCommand(add, pack, secret)

	pages := generate(root)
	var got []string
	for name := range pages {
		got = append(got, name)
	}
	slices.Sort(got)
	if want := []string{"add.md", "index.md", "pack-list.md", "pack.md"}; !slices.Equal(got, want) {
		t.Fatalf("pages = %v, want %v", got, want)
	}
	if !strings.Contains(pages["index.md"], "- [`dotai add`](/docs/reference/add/)") || !strings.Contains(pages["index.md"], "- [`dotai pack`](/docs/reference/pack/)") {
		t.Errorf("the index does not link its commands:\n%s", pages["index.md"])
	}
	if !strings.Contains(pages["pack-list.md"], "## See also\n\n- [`dotai pack`](/docs/reference/pack/)") {
		t.Errorf("a subcommand does not link its parent:\n%s", pages["pack-list.md"])
	}
	if got := commandPaths(root); !slices.Equal(got, []string{"dotai", "dotai add", "dotai pack", "dotai pack list"}) {
		t.Errorf("commandPaths = %v", got)
	}
	// Two runs write the same bytes: the site workflow compares them with what is committed.
	if again := generate(root); !slices.Equal(pagesList(pages), pagesList(again)) {
		t.Error("two runs wrote different pages")
	}
}

// A search engine shows the description under the page's link: every command page of the real CLI has one that is
// long enough to say something and short enough not to be cut.
func TestEveryPageHasASearchableDescription(t *testing.T) {
	for name, body := range generate(cli.DocsRoot(cli.Env{})) {
		_, rest, ok := strings.Cut(body, "\ndescription: \"")
		desc, _, _ := strings.Cut(rest, "\"\n")
		if n := utf8.RuneCountInString(desc); !ok || n < 70 || n > 155 {
			t.Errorf("%s: description has %d characters, want 70 to 155: %q", name, n, desc)
		}
	}
}

func pagesList(pages map[string]string) []string {
	var out []string
	for name, body := range pages {
		out = append(out, name+"\n"+body)
	}
	slices.Sort(out)
	return out
}

// The tool replaces and removes only what it wrote. A page of a command that is gone is dropped; a file that is not a
// generated page stays, and a generated page never overwrites one.
func TestWriteTouchesOnlyGeneratedPages(t *testing.T) {
	dir := t.TempDir()
	put := func(name, body string) {
		t.Helper()
		if err := os.WriteFile(filepath.Join(dir, name), []byte(body), 0o644); err != nil {
			t.Fatal(err)
		}
	}
	read := func(name string) string {
		t.Helper()
		b, err := os.ReadFile(filepath.Join(dir, name))
		if err != nil {
			return ""
		}
		return string(b)
	}
	page := func(title string) string { return "---\n" + marker + "\ntitle: \"" + title + "\"\n---\n" }
	put("gone.md", page("old"))
	put("notes.md", "# written by hand\n")
	put("note.txt", "not markdown\n")

	if err := write(dir, map[string]string{"add.md": page("add")}); err != nil {
		t.Fatal(err)
	}
	if read("gone.md") != "" {
		t.Error("the page of a removed command is still there")
	}
	if read("notes.md") != "# written by hand\n" || read("note.txt") != "not markdown\n" {
		t.Error("a file the tool did not write was changed or removed")
	}
	if read("add.md") != page("add") {
		t.Error("the new page was not written")
	}

	if err := write(dir, map[string]string{"notes.md": page("notes")}); err == nil {
		t.Fatal("a generated page overwrote a file written by hand")
	}
	if read("notes.md") != "# written by hand\n" {
		t.Error("the hand-written file changed")
	}
}

// Help text is plain text. Whatever it holds, Markdown must show it as written: these are the characters and the
// line starts that Markdown would read as syntax, and what must stay as it is.
func TestProseIsEscaped(t *testing.T) {
	for _, c := range []struct{ in, want string }{
		{`copy C:\Users\me`, `copy C:\\Users\\me`},
		{`fish & chips, AT&amp; T`, `fish & chips, AT\&amp; T`},
		{`use _name_ and snake_case`, `use \_name\_ and snake_case`},
		{`# not a heading`, `\# not a heading`},
		{`- not a list`, `\- not a list`},
		{`+ not a list`, `\+ not a list`},
		{`1. not a list`, `1\. not a list`},
		{`2) not a list`, `2\) not a list`},
		{`::: not a directive`, `\::: not a directive`},
		{`--- not a rule`, `\--- not a rule`},
		{`1.5 seconds, -v and #1 stay as they are`, `1.5 seconds, -v and #1 stay as they are`},
		{"a ` b --flag", "a \\` b `--flag`"},
		{"two `spans` and `a_b --x` stay code", "two `spans` and `a_b --x` stay code"},
		{`*bold* a<b c>d [link] a|b`, `\*bold\* a\<b c\>d \[link\] a\|b`},
	} {
		if got := markdown(c.in, nil); got != c.want {
			t.Errorf("markdown(%q) = %q, want %q", c.in, got, c.want)
		}
	}
}

// A flag in a help text stays two hyphens and a <placeholder> stays visible: both are set in
// code, so Markdown cannot turn the one into an en dash or the other into a tag, and a URL
// that holds a placeholder is not made a link. A line that ends a sentence starts a paragraph.
func TestHelpTextRendersAsCode(t *testing.T) {
	root := &cobra.Command{Use: "dotai"}
	add := &cobra.Command{
		Use:   "add <url>",
		Short: "Add a pack from <url>",
		Long: "Fetch the pack at https://github.com/<owner>/<repo>, at --ref, a tag or a branch.\n" +
			"A branch can move: run dotai add again to follow it.\n",
		Run: func(*cobra.Command, []string) {},
	}
	add.Flags().String("ref", "", "tag, branch or `<ref>` to fetch")
	root.AddCommand(add)

	page := generate(root)["add.md"]
	for _, want := range []string{
		"`--ref`",
		"`https://github.com/<owner>/<repo>`",
		"`dotai add`",
		"at `--ref`, a tag or a branch.\n\nA branch can move",
	} {
		if !strings.Contains(page, want) {
			t.Errorf("page lacks %q:\n%s", want, page)
		}
	}
	for _, bad := range []string{"&lt;", "&gt;", "<!--"} {
		if strings.Contains(page, bad) {
			t.Errorf("page holds %q:\n%s", bad, page)
		}
	}
	// Outside code, no word starts with two hyphens and no angle bracket is left bare.
	var prose strings.Builder
	for i, part := range strings.Split(strings.SplitN(page, "\n---\n", 2)[1], "`") {
		if i%2 == 0 {
			prose.WriteString(part)
		}
	}
	for _, bad := range []string{" --", "(--", "<owner>", "https://"} {
		if strings.Contains(prose.String(), bad) {
			t.Errorf("%q is outside code:\n%s", bad, page)
		}
	}
}
