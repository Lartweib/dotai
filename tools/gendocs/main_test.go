package main

import (
	"maps"
	"strings"
	"testing"

	"github.com/spf13/cobra"

	"github.com/lartweib/dotai/internal/cli"
)

// Every command a user can run has a page with a title and a description, and
// the pages do not change between two runs, which the site workflow relies on.
func TestEveryCommandHasAStablePage(t *testing.T) {
	pages := generate(cli.DocsRoot(cli.Env{}))
	again := generate(cli.DocsRoot(cli.Env{}))
	if !maps.Equal(pages, again) {
		t.Fatal("two runs wrote different pages")
	}

	want := map[string]bool{}
	var walk func(c *cobra.Command)
	walk = func(c *cobra.Command) {
		for _, sub := range c.Commands() {
			if sub.IsAvailableCommand() && sub.Name() != "help" {
				want[fileName(sub)] = true
				walk(sub)
			}
		}
	}
	root := cli.DocsRoot(cli.Env{})
	want[fileName(root)] = true
	walk(root)
	if len(want) < 10 {
		t.Fatalf("found %d commands: the tree walk is broken", len(want))
	}

	for name := range want {
		page, ok := pages[name]
		if !ok {
			t.Errorf("no page for %s", name)
			continue
		}
		if !strings.HasPrefix(page, "---\n") || !strings.Contains(page, "\ntitle: ") || !strings.Contains(page, "\ndescription: ") {
			t.Errorf("%s has no title and description", name)
		}
	}
	if len(pages) != len(want) {
		t.Errorf("%d pages for %d commands", len(pages), len(want))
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
